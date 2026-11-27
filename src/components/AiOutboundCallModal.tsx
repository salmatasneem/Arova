import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  OutboundCallApiError,
  fetchOutboundVoiceCallStatus,
  initiateOutboundVoiceCall,
  terminateOutboundVoiceCall,
} from "../services/apiClient.ts";
import { BrowserVoiceTestPanel } from "./BrowserVoiceTestPanel.tsx";

export type AiOutboundCallStatus =
  | "ready"
  | "initiating"
  | "calling"
  | "connected"
  | "ended"
  | "failed";

interface AiOutboundCallModalProps {
  open: boolean;
  onClose: () => void;
  twilioConfigured?: boolean;
  missingEnvVars?: string[];
}

interface CountryCodeOption {
  iso: string;
  label: string;
  dialCode: string;
  placeholder: string;
}

const COUNTRY_CODES: CountryCodeOption[] = [
  { iso: "US", label: "United States / Canada", dialCode: "+1", placeholder: "415 555 0199" },
  { iso: "IN", label: "India", dialCode: "+91", placeholder: "98765 43210" },
  { iso: "GB", label: "United Kingdom", dialCode: "+44", placeholder: "7700 900123" },
  { iso: "AU", label: "Australia", dialCode: "+61", placeholder: "412 345 678" },
  { iso: "SG", label: "Singapore", dialCode: "+65", placeholder: "8123 4567" },
  { iso: "AE", label: "United Arab Emirates", dialCode: "+971", placeholder: "50 123 4567" },
  { iso: "DE", label: "Germany", dialCode: "+49", placeholder: "151 23456789" },
  { iso: "FR", label: "France", dialCode: "+33", placeholder: "6 12 34 56 78" },
  { iso: "JP", label: "Japan", dialCode: "+81", placeholder: "90 1234 5678" },
  { iso: "BR", label: "Brazil", dialCode: "+55", placeholder: "11 91234 5678" },
];

const CALL_STATUS_META: Array<{
  key: AiOutboundCallStatus;
  label: string;
}> = [
  { key: "ready", label: "Ready to call" },
  { key: "initiating", label: "Initiating call" },
  { key: "calling", label: "Calling" },
  { key: "connected", label: "Connected" },
  { key: "ended", label: "Call ended" },
  { key: "failed", label: "Call failed" },
];

const VOICE_BAR_HEIGHTS = [14, 24, 34, 20, 38, 28, 18, 32, 22, 14];

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AiOutboundCallModal({
  open,
  onClose,
  twilioConfigured = false,
  missingEnvVars = [],
}: AiOutboundCallModalProps) {
  const [countryCode, setCountryCode] = useState<string>("+1");
  const [phoneInput, setPhoneInput] = useState<string>("");
  const [status, setStatus] = useState<AiOutboundCallStatus>("ready");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [missingConfigVars, setMissingConfigVars] = useState<string[]>(missingEnvVars);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [modalMode, setModalMode] = useState<"browser" | "phone">(
    twilioConfigured ? "phone" : "browser"
  );

  useEffect(() => {
    setMissingConfigVars(missingEnvVars);
  }, [missingEnvVars]);

  useEffect(() => {
    if (open && !twilioConfigured && !isCallInFlight) {
      setModalMode("browser");
    }
  }, [open, twilioConfigured]);

  const selectedCountry = useMemo(
    () => COUNTRY_CODES.find((c) => c.dialCode === countryCode) ?? COUNTRY_CODES[0],
    [countryCode]
  );

  const cleanNationalDigits = useMemo(() => phoneInput.replace(/\D/g, ""), [phoneInput]);
  const e164Preview = useMemo(
    () => `${countryCode}${cleanNationalDigits}`,
    [countryCode, cleanNationalDigits]
  );

  const isCallInFlight =
    status === "initiating" || status === "calling" || status === "connected";

  // Duration timer ONLY runs when status reaches a genuine "connected" state.
  useEffect(() => {
    if (status !== "connected") return;
    const timer = setInterval(() => {
      setDurationSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  // Poll backend for genuine Twilio call status updates while call is in progress.
  useEffect(() => {
    if (!open || !activeCallId || !isCallInFlight) return;
    let active = true;

    const syncStatus = async () => {
      try {
        const latest = await fetchOutboundVoiceCallStatus(activeCallId);
        if (!active) return;
        setStatus(latest.status);
        if (typeof latest.durationSec === "number" && latest.durationSec > 0) {
          setDurationSeconds((prev) => Math.max(prev, latest.durationSec));
        }
        if (latest.errorMessage) {
          setStatusMessage(latest.errorMessage);
        } else if (latest.status === "ended") {
          setStatusMessage("Call completed.");
        }
      } catch {
        // Keep current state across transient network blips
      }
    };

    const interval = setInterval(() => void syncStatus(), 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [open, activeCallId, isCallInFlight]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const validatePhone = (): boolean => {
    const totalDigits = e164Preview.replace(/\D/g, "").length;
    if (!cleanNationalDigits) {
      setValidationError("Enter a mobile number to place an AI outbound call.");
      return false;
    }
    if (cleanNationalDigits.length < 6 || totalDigits < 8 || totalDigits > 15) {
      setValidationError("Enter a valid mobile number (8–15 digits including country code).");
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleStartCall = async () => {
    if (isCallInFlight) return;
    if (!validatePhone()) return;

    setStatus("initiating");
    setDurationSeconds(0);
    setStatusMessage(null);
    setActiveCallId(null);

    try {
      const result = await initiateOutboundVoiceCall(e164Preview);
      setActiveCallId(result.callId);
      setStatus(result.status);
      setStatusMessage(
        result.status === "calling"
          ? `Ringing ${result.maskedPhone ?? e164Preview} via Twilio Programmable Voice...`
          : `Twilio call queued for ${result.maskedPhone ?? e164Preview}.`
      );
    } catch (err) {
      setStatus("failed");
      if (err instanceof OutboundCallApiError) {
        if (err.missingEnvVars && err.missingEnvVars.length > 0) {
          setMissingConfigVars(err.missingEnvVars);
        }
        setStatusMessage(err.message);
      } else {
        setStatusMessage(
          err instanceof Error
            ? err.message
            : "Unable to initiate outbound call with the voice backend."
        );
      }
    }
  };

  const handleEndCall = async () => {
    if (!isCallInFlight || !activeCallId) return;
    try {
      const terminated = await terminateOutboundVoiceCall(activeCallId);
      setStatus(terminated.status);
      if (typeof terminated.durationSec === "number") {
        setDurationSeconds(terminated.durationSec);
      }
      setStatusMessage("Call terminated via Twilio.");
    } catch (err) {
      setStatus("failed");
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to terminate call cleanly."
      );
    }
  };

  const handleReset = () => {
    if (isCallInFlight) return;
    setStatus("ready");
    setDurationSeconds(0);
    setStatusMessage(null);
    setValidationError(null);
    setActiveCallId(null);
  };

  const currentStatusLabel =
    CALL_STATUS_META.find((s) => s.key === status)?.label ?? "Ready to call";

  const statusBadgeClass =
    status === "connected"
      ? "bg-[#2E8B57] text-white border-[#52B788]"
      : status === "initiating" || status === "calling"
      ? "bg-[#EAF7EF] text-[#163D2B] border-[#52B788]"
      : status === "failed"
      ? "bg-red-50 text-red-700 border-red-200"
      : status === "ended"
      ? "bg-[#EAF7EF]/70 text-[#486355] border-[#C7E3D2]"
      : "bg-[#EAF7EF] text-[#1B4332] border-[#BCE0CB]";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="arova-ai-call-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#163D2B]/55 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl rounded-3xl bg-white border border-[#BCE0CB] shadow-[0_28px_70px_-16px_rgba(22,61,43,0.45)] overflow-hidden"
          >
            {/* Deep Medical Emerald Header */}
            <div className="bg-gradient-to-br from-[#163D2B] via-[#1B4332] to-[#23543D] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A7DFC1]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#52B788]" aria-hidden="true" />
                  <span>AROVA Voice Bridge</span>
                </div>
                <h2
                  id="arova-ai-call-title"
                  className="text-xl font-bold tracking-tight text-white"
                >
                  AI Outbound Telephone Call
                </h2>
                <p className="text-xs text-[#D3EBDD]">
                  Real-time two-way voice conversation powered by Gemini Live &amp; Twilio Media Streams
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close calling interface"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {!twilioConfigured && (
                <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      Phone calling is not configured yet. You can still test the AI voice
                      assistant in your browser.
                    </div>
                    {missingConfigVars.length > 0 && (
                      <div className="text-[11px] font-mono text-amber-800">
                        Future phone setup needs: {missingConfigVars.join(", ")}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mode Switcher: Browser Voice Test vs Phone Call (Twilio) */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EAF7EF] border border-[#C7E3D2]">
                <button
                  type="button"
                  onClick={() => setModalMode("browser")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    modalMode === "browser"
                      ? "bg-[#1B4332] text-white shadow-xs"
                      : "text-[#163D2B] hover:bg-white/60"
                  }`}
                >
                  Browser Voice Test (Gemini Live)
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode("phone")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    modalMode === "phone"
                      ? "bg-[#1B4332] text-white shadow-xs"
                      : "text-[#163D2B] hover:bg-white/60"
                  }`}
                >
                  Phone Call (Twilio)
                </button>
              </div>

              {modalMode === "browser" ? (
                <BrowserVoiceTestPanel mode="assistant" compact />
              ) : (
                <>
              {/* Live Voice Activity + Call Status & Duration Panel */}
              <div className="rounded-2xl bg-gradient-to-br from-[#EAF7EF] via-white to-[#EAF7EF]/70 border border-[#BCE0CB] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeClass}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          status === "connected"
                            ? "bg-white animate-pulse"
                            : status === "initiating" || status === "calling"
                            ? "bg-[#2E8B57] animate-ping"
                            : status === "failed"
                            ? "bg-red-600"
                            : "bg-[#2E8B57]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{currentStatusLabel}</span>
                    </span>
                  </div>

                  {/* Call Duration Display */}
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#C7E3D2] text-xs font-mono font-semibold text-[#163D2B] tabular-nums"
                    aria-label="Call duration"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#2E8B57]" aria-hidden="true" />
                    <span>{formatDuration(durationSeconds)}</span>
                  </div>
                </div>

                {/* Animated Microphone & Voice Activity Indicator */}
                <div className="flex items-center gap-4 py-2">
                  <div className="relative flex items-center justify-center shrink-0">
                    {(status === "initiating" ||
                      status === "calling" ||
                      status === "connected") && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-2xl bg-[#52B788]/30 animate-ping"
                      />
                    )}
                    <div
                      className={`relative w-12 h-12 rounded-2xl flex items-center justify-center border transition-colors ${
                        status === "connected"
                          ? "bg-gradient-to-br from-[#2E8B57] to-[#1B4332] border-[#163D2B] text-white shadow-sm"
                          : status === "failed"
                          ? "bg-red-50 border-red-200 text-red-600"
                          : "bg-white border-[#BCE0CB] text-[#2E8B57]"
                      }`}
                    >
                      {status === "failed" ? (
                        <MicOff className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Mic className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#182920]">
                        {status === "connected"
                          ? "Gemini Live Two-Way Voice Active"
                          : status === "calling"
                          ? "Ringing Mobile Handset..."
                          : status === "initiating"
                          ? "Connecting to Twilio API..."
                          : status === "failed"
                          ? "Voice Call Not Completed"
                          : status === "ended"
                          ? "Voice Session Closed"
                          : "Microphone & AI Voice Standby"}
                      </span>
                      <span className="text-[11px] font-mono text-[#486355]">
                        {twilioConfigured ? "Twilio Ready" : "Credentials Needed"}
                      </span>
                    </div>

                    {/* Voice Waveform Bars */}
                    <div
                      className="h-10 rounded-xl bg-white/90 border border-[#C7E3D2] px-3 flex items-center justify-between gap-1.5"
                      aria-hidden="true"
                    >
                      {VOICE_BAR_HEIGHTS.map((heightPx, idx) => {
                        const isLiveWave = status === "connected";
                        const isSoftPulse =
                          status === "initiating" || status === "calling";
                        return (
                          <span
                            key={idx}
                            className={`flex-1 rounded-full transition-colors ${
                              status === "failed"
                                ? "bg-red-200"
                                : isLiveWave
                                ? "arova-voice-bar bg-gradient-to-t from-[#2E8B57] to-[#52B788]"
                                : isSoftPulse
                                ? "arova-voice-bar bg-[#52B788]/70"
                                : "bg-[#BCE0CB]/75"
                            }`}
                            style={{
                              height: isLiveWave
                                ? `${heightPx}px`
                                : isSoftPulse
                                ? `${Math.max(8, Math.round(heightPx * 0.55))}px`
                                : "6px",
                              animationDelay: `${idx * 95}ms`,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* All 6 Calling Status Indicators */}
                <div
                  className="pt-2 border-t border-[#C7E3D2]/80 grid grid-cols-2 sm:grid-cols-3 gap-2"
                  aria-label="Calling status indicators"
                >
                  {CALL_STATUS_META.map((item) => {
                    const isActive = status === item.key;
                    const activeClasses =
                      item.key === "failed"
                        ? "bg-red-50 border-red-300 text-red-700 font-semibold"
                        : item.key === "connected"
                        ? "bg-[#2E8B57] border-[#1B4332] text-white font-semibold"
                        : "bg-[#1B4332] border-[#163D2B] text-white font-semibold";
                    return (
                      <div
                        key={item.key}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 transition-colors ${
                          isActive
                            ? activeClasses
                            : "bg-white/75 border-[#C7E3D2] text-[#486355]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isActive
                              ? item.key === "failed"
                                ? "bg-red-600"
                                : "bg-[#52B788]"
                              : "bg-[#BCE0CB]"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Phone Number Input with Country Code Selection */}
              <div className="space-y-2">
                <label
                  htmlFor="arova-outbound-phone"
                  className="block text-xs font-semibold text-[#182920]"
                >
                  Registered Mobile Number
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    disabled={isCallInFlight}
                    onChange={(e) => {
                      setCountryCode(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    className="sm:w-48 px-3 py-2.5 text-sm font-medium text-[#182920] bg-[#EAF7EF]/60 border border-[#BCE0CB] rounded-xl focus:outline-none focus:border-[#2E8B57] disabled:opacity-60"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.iso} value={c.dialCode}>
                        {c.iso} ({c.dialCode}) · {c.label}
                      </option>
                    ))}
                  </select>

                  <input
                    id="arova-outbound-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    disabled={isCallInFlight}
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value);
                      if (validationError) setValidationError(null);
                      if (status === "failed" || status === "ended") {
                        setStatus("ready");
                        setStatusMessage(null);
                      }
                    }}
                    placeholder={selectedCountry.placeholder}
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono text-[#182920] bg-white border border-[#BCE0CB] rounded-xl focus:outline-none focus:border-[#2E8B57] placeholder:text-[#486355]/55 disabled:opacity-60"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#486355]">
                  <span>
                    Formatted E.164 target:{" "}
                    <span className="font-mono font-semibold text-[#1B4332]">
                      {cleanNationalDigits ? e164Preview : `${countryCode}...`}
                    </span>
                  </span>
                  {!twilioConfigured && missingConfigVars.length > 0 && (
                    <span className="font-mono text-amber-800">
                      Missing: {missingConfigVars.join(", ")}
                    </span>
                  )}
                </div>

                {validationError && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{validationError}</span>
                  </div>
                )}

                {statusMessage && (
                  <div
                    className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs border ${
                      status === "failed"
                        ? "bg-red-50 border-red-200 text-red-800"
                        : "bg-[#EAF7EF] border-[#BCE0CB] text-[#163D2B]"
                    }`}
                  >
                    {status === "failed" ? (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2E8B57]" aria-hidden="true" />
                    )}
                    <span>{statusMessage}</span>
                  </div>
                )}
              </div>

              {/* Action Controls: Start AI Call + End Call + Reset */}
              <div className="pt-2 border-t border-[#C7E3D2] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleStartCall()}
                    disabled={isCallInFlight}
                    className="arova-cta-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#2E8B57] to-[#1B4332] rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Start AI Call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleEndCall()}
                    disabled={!isCallInFlight || !activeCallId}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors ${
                      isCallInFlight && activeCallId
                        ? "bg-red-600 hover:bg-red-700 text-white border-red-700 cursor-pointer"
                        : "bg-[#EAF7EF]/45 text-[#486355]/70 border-[#C7E3D2] cursor-not-allowed"
                    }`}
                  >
                    <PhoneOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>End Call</span>
                  </button>
                </div>

                {(status === "ended" || status === "failed") && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="arova-cta-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#163D2B] bg-[#EAF7EF] border border-[#BCE0CB] rounded-xl hover:bg-[#D7ECE0] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
