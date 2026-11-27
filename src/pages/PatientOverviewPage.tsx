import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import {
  Activity,
  ArrowRight,
  Bot,
  Cpu,
  HeartPulse,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Users,
  Waves,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AiOutboundCallModal } from "../components/AiOutboundCallModal.tsx";
import { ArovaBrandLockup } from "../components/ArovaLogo.tsx";
import { EcgWaveformPanel } from "../components/EcgWaveformPanel.tsx";
import { AlertLevelLabel } from "../components/StatusIndicator.tsx";
import { TelemetryCharts } from "../components/TelemetryCharts.tsx";
import { VitalMetricCard } from "../components/VitalMetricCard.tsx";
import { useSmartCare } from "../context/SmartCareContext.tsx";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function PatientOverviewPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const [callModalOpen, setCallModalOpen] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const leafParallaxY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const leafParallaxSlowY = useTransform(scrollYProgress, [0, 1], [0, 22]);

  const {
    selectedPatient,
    readings,
    alerts,
    devices,
    integrations,
    usingSampleData,
    systemSettings,
    liveHardwareSnapshot,
    ecgSegments,
    baselineStatusSummary,
  } = useSmartCare();

  const latest = liveHardwareSnapshot ?? readings[readings.length - 1] ?? null;
  const patientDevices = devices.filter((d) => d.patientId === selectedPatient.patientId);
  const activeDevice = patientDevices[0] ?? devices[0];
  const patientAlerts = alerts.filter((a) => a.patientId === selectedPatient.patientId);

  const isHardwareLive = Boolean(liveHardwareSnapshot) || activeDevice?.connectionStatus === "streaming";
  const mlConnected = Boolean(integrations?.mlService.reachable);

  const hrValue = latest && typeof latest.heartRate === "number" ? latest.heartRate : null;
  const spo2Value = latest && typeof latest.spo2 === "number" ? latest.spo2 : null;
  const tempValue = latest && typeof latest.temperatureC === "number" ? latest.temperatureC : null;
  const fallSuspect = Boolean(
    latest?.possibleFallDetected || latest?.movementStatus === "fall_suspect"
  );

  const hrTone =
    hrValue === null
      ? "normal"
      : hrValue >= 130 || hrValue <= 42
      ? "critical"
      : hrValue >= 105 || hrValue <= 50
      ? "warning"
      : "normal";

  const spo2Tone =
    spo2Value === null
      ? "normal"
      : spo2Value <= 90
      ? "critical"
      : spo2Value <= 94
      ? "warning"
      : "normal";

  const tempTone =
    tempValue === null
      ? "normal"
      : tempValue >= 39.0 || tempValue <= 35.0
      ? "critical"
      : tempValue >= 37.8 || tempValue <= 35.5
      ? "warning"
      : "normal";

  const moveTone = !latest
    ? "normal"
    : fallSuspect
    ? "critical"
    : latest.movementStatus === "inactive"
    ? "warning"
    : "normal";

  const latestEcgSegment = ecgSegments[0] ?? null;
  const ecgStatusLabel = latest?.ecgLeadOff || latestEcgSegment?.leadOff
    ? "AD8232 Lead-Off"
    : latest?.ecgSignalQuality === "good" || latestEcgSegment?.signalQuality === "good"
    ? "AD8232 Signal Good"
    : latest?.ecgSignalQuality === "noisy" || latestEcgSegment?.signalQuality === "noisy"
    ? "AD8232 Noisy"
    : "AD8232 Provisional";

  const collectedSamples =
    baselineStatusSummary?.activeBaseline.collectedSamples || selectedPatient.baselineSamplesCount;
  const requiredSamples = Math.max(1, systemSettings.baselineMinSamples);
  const baselinePct = Math.min(100, Math.round((collectedSamples / requiredSamples) * 100));
  const baselineState =
    baselineStatusSummary?.activeBaseline.status ?? selectedPatient.baselineStatus;
  const baselineStateLabel =
    baselineState === "ready"
      ? "Baseline Ready"
      : baselineState === "collecting"
      ? "Collecting Baseline"
      : "Not Started";

  const monitoringStatusText = isHardwareLive
    ? "ESP32 Streaming Live"
    : "Monitoring Standby";

  const visiblePatientName =
    selectedPatient.dataMode === "sample"
      ? ""
      : selectedPatient.displayName
          .replace(/\s*\([^)]*sample[^)]*\)/gi, "")
          .replace(/elena\s+rostova/gi, "")
          .trim();

  const cleanAlertText = (text: string) =>
    text
      .replace(/\s*\([^)]*sample[^)]*\)/gi, "")
      .replace(/\bsample\b[:\s-]*/gi, "")
      .replace(/elena\s+rostova/gi, "")
      .trim();

  const cleanDeviceLabel = (label: string) =>
    label.replace(/\s*\([^)]*sample[^)]*\)/gi, "").trim();

  return (
    <div className="space-y-8">
      {/* 1. Deep Forest & Emerald AI Healthcare Hero Section */}
      <section
        ref={heroRef}
        aria-label="AROVA Intelligent Healthcare Overview"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#163D2B] via-[#1B4332] to-[#23543D] border border-[#52B788]/30 shadow-[0_24px_60px_-18px_rgba(22,61,43,0.42)] px-6 py-7 sm:px-9 sm:py-10 text-white"
      >
        {/* Subtle luminous emerald atmospheric glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 w-80 h-80 rounded-full bg-[#52B788]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 w-80 h-80 rounded-full bg-[#2E8B57]/25 blur-3xl"
        />

        {/* Parallax + Gently Drifting Botanical Leaf Silhouettes */}
        <motion.div
          aria-hidden="true"
          style={{ y: leafParallaxY }}
          className="pointer-events-none absolute -top-6 right-12 opacity-20 hidden sm:block"
        >
          <svg
            className="arova-leaf-drift w-48 h-48 text-[#52B788]"
            viewBox="0 0 180 180"
            fill="none"
          >
            <path
              d="M148 28C102 30 62 56 44 98C36 116 34 134 38 148C54 150 74 144 92 132C128 108 146 70 148 28Z"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="currentColor"
              fillOpacity="0.12"
            />
            <path
              d="M36 150C62 124 98 86 146 30"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M72 114L62 90M96 90L84 68M118 66L106 48"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              strokeOpacity="0.7"
            />
          </svg>
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ y: leafParallaxSlowY }}
          className="pointer-events-none absolute -bottom-10 left-1/3 opacity-15 hidden md:block"
        >
          <svg
            className="arova-leaf-drift-slow w-40 h-40 text-[#A7DFC1]"
            viewBox="0 0 160 160"
            fill="none"
          >
            <path
              d="M28 124C34 82 64 46 108 32C120 28 130 28 138 32C138 46 132 66 120 84C98 114 64 126 28 124Z"
              stroke="currentColor"
              strokeWidth="1.2"
              fill="currentColor"
              fillOpacity="0.1"
            />
            <path
              d="M30 124C58 98 92 66 136 34"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>

        {/* Hero Main Two-Column Layout */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Opening Sequence Copy + CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.04, ease: EASE_OUT }}
              className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/12"
            >
              <ArovaBrandLockup variant="hero-dark" />

              <div className="inline-flex items-center gap-2 text-xs text-[#D3EBDD] font-medium">
                <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                  <span
                    className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      isHardwareLive ? "bg-[#52B788] animate-ping" : "bg-[#A7DFC1]"
                    }`}
                  />
                  <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                      isHardwareLive ? "bg-[#52B788]" : "bg-[#A7DFC1]"
                    }`}
                  />
                </span>
                <span>
                  {!usingSampleData ? "Connected Workspace · " : ""}
                  {isHardwareLive ? "Hardware Live" : "Wearable Ready"}
                </span>
              </div>
            </motion.div>

            <div className="space-y-4 max-w-2xl">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.1, ease: EASE_OUT }}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#A7DFC1]"
              >
                <ShieldCheck className="w-4 h-4 text-[#52B788] shrink-0" aria-hidden="true" />
                <span>Personalized AI Health Monitoring</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.16, ease: EASE_OUT }}
                className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.14]"
              >
                {visiblePatientName
                  ? `Welcome, ${visiblePatientName}`
                  : "Intelligent AI Health Monitoring"}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: EASE_OUT }}
                className="text-sm sm:text-base text-[#D3EBDD] leading-relaxed max-w-xl"
              >
                Continuous wearable vital telemetry paired with personalized Isolation Forest
                anomaly scoring, AD8232 ECG tracking, and timely caregiver escalation.
              </motion.p>

              {(selectedPatient.ageGroup ||
                selectedPatient.primaryCaregiverName ||
                selectedPatient.dataMode !== "sample") && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.3 }}
                  className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#A7DFC1]"
                >
                  {selectedPatient.ageGroup && <span>{selectedPatient.ageGroup}</span>}
                  {selectedPatient.ageGroup && selectedPatient.primaryCaregiverName && (
                    <span className="text-[#52B788]/60" aria-hidden="true">·</span>
                  )}
                  {selectedPatient.primaryCaregiverName && (
                    <span>Caregiver: {selectedPatient.primaryCaregiverName}</span>
                  )}
                  {selectedPatient.dataMode !== "sample" && (
                    <>
                      {(selectedPatient.ageGroup || selectedPatient.primaryCaregiverName) && (
                        <span className="text-[#52B788]/60" aria-hidden="true">·</span>
                      )}
                      <span>Live Patient Profile</span>
                    </>
                  )}
                </motion.div>
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.3, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={() => onNavigate("trends")}
                className="arova-cta-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#2E8B57] to-[#52B788] border border-[#52B788]/60 rounded-xl shadow-[0_10px_24px_-8px_rgba(82,183,136,0.5)] cursor-pointer"
              >
                <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Explore Trends &amp; Baseline</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setCallModalOpen(true)}
                className="arova-cta-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#163D2B] bg-white hover:bg-[#EAF7EF] border border-[#A7DFC1] rounded-xl shadow-[0_10px_24px_-8px_rgba(8,26,17,0.4)] cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-[#2E8B57] shrink-0" aria-hidden="true" />
                <span>Call Me with AI</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("assistant")}
                className="arova-cta-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/16 backdrop-blur-md border border-white/25 rounded-xl cursor-pointer"
              >
                <Bot className="w-4 h-4 text-[#A7DFC1] shrink-0" aria-hidden="true" />
                <span>Open AI Assistant</span>
              </button>
            </motion.div>
          </div>

          {/* Right Column: AI Botanical & Vital Scan Visual Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.58, delay: 0.24, ease: EASE_OUT }}
            className="lg:col-span-5 arova-float-grid"
          >
            <div className="arova-float-card-subtle arova-float-delay-2 relative rounded-2xl bg-[#163D2B]/78 backdrop-blur-md border border-[#52B788]/35 p-5 shadow-[0_20px_50px_-14px_rgba(8,26,17,0.65)] space-y-4">
              {/* Top Diagnostic Frame Header */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#A7DFC1]">
                  <Sparkles className="w-3.5 h-3.5 text-[#52B788]" aria-hidden="true" />
                  <span>AI Telemetry &amp; Vitality Scan</span>
                </div>
                <span className="font-mono text-[11px] text-[#52B788]">
                  {mlConnected ? "ML ONLINE" : "DEMO ENGINE"}
                </span>
              </div>

              {/* Botanical Leaf + ECG Neural Scan Artwork with Animated Scanning Line */}
              <div className="relative h-44 rounded-xl bg-gradient-to-b from-[#1B4332] to-[#123122] border border-[#52B788]/25 overflow-hidden flex items-center justify-center">
                {/* Subtle AI Grid */}
                <svg
                  className="absolute inset-0 w-full h-full opacity-25"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern id="arova-ai-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                      <path
                        d="M 24 0 L 0 0 0 24"
                        fill="none"
                        stroke="#52B788"
                        strokeWidth="0.6"
                        strokeOpacity="0.45"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#arova-ai-grid)" />
                </svg>

                {/* Central Botanical Leaf + Pulse Trace + Neural Nodes */}
                <svg
                  className="relative z-10 w-60 h-36"
                  viewBox="0 0 260 150"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Soft botanical leaf outline */}
                  <path
                    d="M192 24C144 26 100 50 82 90C74 106 72 122 76 134C94 136 116 128 136 114C172 90 190 58 192 24Z"
                    fill="#2E8B57"
                    fillOpacity="0.22"
                    stroke="#52B788"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M74 136C104 108 144 74 190 26"
                    stroke="#A7DFC1"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeOpacity="0.85"
                  />
                  {/* Neural sensor connecting lines */}
                  <path
                    d="M36 42L84 62M36 108L88 94M224 54L168 68M218 112L152 100"
                    stroke="#52B788"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    strokeOpacity="0.75"
                  />
                  {/* ECG Vital Waveform overlaid cleanly */}
                  <path
                    d="M22 86H70L82 64L96 108L112 42L126 98L138 86H238"
                    stroke="#EAF7EF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Glowing Sensor Nodes */}
                  <circle cx="36" cy="42" r="3.5" fill="#52B788" />
                  <circle cx="36" cy="108" r="3.5" fill="#52B788" />
                  <circle cx="224" cy="54" r="3.5" fill="#A7DFC1" />
                  <circle cx="218" cy="112" r="3.5" fill="#52B788" />
                  <circle cx="112" cy="42" r="4" fill="#FFFFFF" stroke="#52B788" strokeWidth="1.5" />
                </svg>

                {/* Animated Glowing AI Scan Beam */}
                <div
                  aria-hidden="true"
                  className="arova-scan-beam pointer-events-none absolute inset-x-3 top-2 h-0.5 bg-gradient-to-r from-transparent via-[#52B788] to-transparent shadow-[0_0_14px_3px_rgba(82,183,136,0.75)]"
                />

                {/* Clean subtle identification labels (real sensor stack) */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2 text-[10px] font-mono text-[#D3EBDD]/90">
                  <span>MAX30100 · PPG</span>
                  <span>AD8232 · ECG</span>
                  <span>Isolation Forest</span>
                </div>
              </div>

              {/* Real-Time Telemetry Posture Readouts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2.5 space-y-1">
                  <div className="text-[11px] text-[#A7DFC1]">Monitoring</div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                    {isHardwareLive ? (
                      <Wifi className="w-3.5 h-3.5 text-[#52B788] shrink-0" aria-hidden="true" />
                    ) : (
                      <Activity className="w-3.5 h-3.5 text-[#52B788] shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{monitoringStatusText}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2.5 space-y-1">
                  <div className="text-[11px] text-[#A7DFC1]">Alert State</div>
                  <div>
                    <AlertLevelLabel level={latest?.alertLevel ?? "Normal"} />
                  </div>
                </div>

                <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2.5 space-y-1">
                  <div className="text-[11px] text-[#A7DFC1]">Baseline</div>
                  <div className="text-xs font-semibold text-white font-mono tabular-nums truncate">
                    {collectedSamples}/{requiredSamples} · {baselineStateLabel}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Health Overview Section Heading */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.42, ease: EASE_OUT }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-3 border-b border-arova-sage"
      >
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-arova-text">
            Health Overview
          </h2>
          <p className="text-sm text-arova-muted mt-0.5">
            Live vital-sign readings, personalized baseline progress, and sensor telemetry
          </p>
        </div>
        {latest?.createdAt && (
          <div className="text-xs text-arova-muted font-mono tabular-nums whitespace-nowrap">
            Latest reading:{" "}
            {new Date(latest.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        )}
      </motion.div>

      {fallSuspect && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-red-900">
          <div>
            <span className="font-semibold">Possible Fall Indicator (Experimental IMU)</span>
            <span className="mx-2 text-red-400">·</span>
            <span>
              MPU6050 recorded an impact/orientation spike ({latest?.accelMagnitude?.toFixed(2) ?? "high"} g). Experimental heuristic only — verify patient status directly.
            </span>
          </div>
        </div>
      )}

      {/* 3. Primary Vital Metric Cards (Staggered Entrance + Floating Rhythm) */}
      <section
        aria-label="Current Vital Readings"
        className="arova-float-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <VitalMetricCard
          label="Heart Rate (MAX30100)"
          value={hrValue !== null ? String(Math.round(hrValue)) : "--"}
          unit={hrValue !== null ? "BPM" : undefined}
          baselineText={
            selectedPatient.baselineHeartRateMean
              ? `Baseline ${selectedPatient.baselineHeartRateMean.toFixed(0)} BPM`
              : "Baseline pending"
          }
          statusNote={
            hrValue === null
              ? latest?.signalQuality === "poor_contact"
                ? "No finger / poor contact"
                : "Unavailable"
              : hrTone === "normal"
              ? "Within range"
              : hrTone === "warning"
              ? "Elevated"
              : "Critical range"
          }
          tone={hrTone}
          accentVariant="primary"
          floatDelayClass="arova-float-delay-1"
          entranceIndex={0}
          icon={<HeartPulse className="w-5 h-5" />}
        />

        <VitalMetricCard
          label="Est. SpO₂ (MAX30100)"
          value={spo2Value !== null ? spo2Value.toFixed(1) : "--"}
          unit={spo2Value !== null ? "%" : undefined}
          baselineText={
            selectedPatient.baselineSpo2Mean
              ? `Baseline ${selectedPatient.baselineSpo2Mean.toFixed(1)}%`
              : "Baseline pending"
          }
          statusNote={
            spo2Value === null
              ? latest?.signalQuality === "poor_contact"
                ? "No finger / invalid"
                : "Unavailable"
              : spo2Tone === "normal"
              ? "Normal O₂"
              : spo2Tone === "warning"
              ? "Dip detected"
              : "Low SpO₂"
          }
          tone={spo2Tone}
          accentVariant="deep"
          floatDelayClass="arova-float-delay-2"
          entranceIndex={1}
          icon={<Waves className="w-5 h-5" />}
        />

        <VitalMetricCard
          label="Skin Temperature"
          value={tempValue !== null ? tempValue.toFixed(1) : "--"}
          unit={tempValue !== null ? "°C" : undefined}
          baselineText={
            selectedPatient.baselineTempMean
              ? `Baseline ${selectedPatient.baselineTempMean.toFixed(1)} °C`
              : "Probe configurable"
          }
          statusNote={
            tempValue === null
              ? "Sensor pending / null"
              : tempTone === "normal"
              ? "Nominal"
              : tempTone === "warning"
              ? "Elevated"
              : "High fever"
          }
          tone={tempTone}
          accentVariant="emerald"
          floatDelayClass="arova-float-delay-3"
          entranceIndex={2}
          icon={<Thermometer className="w-5 h-5" />}
        />

        <VitalMetricCard
          label="Movement & Activity"
          value={latest ? latest.movementStatus.replace("_", " ") : "--"}
          baselineText={
            latest?.accelMagnitude
              ? `IMU ${latest.accelMagnitude.toFixed(2)} g · ${ecgStatusLabel}`
              : `MPU6050 ready · ${ecgStatusLabel}`
          }
          statusNote={
            fallSuspect
              ? "Possible fall (exp. IMU)"
              : moveTone === "warning"
              ? "Prolonged stillness"
              : "Expected motion"
          }
          tone={moveTone}
          accentVariant="forest"
          floatDelayClass="arova-float-delay-4"
          entranceIndex={3}
          icon={<Activity className="w-5 h-5" />}
        />
      </section>

      {/* 4. Operational Posture Panels */}
      <section
        aria-label="Monitoring Architecture Status"
        className="arova-float-grid grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.46, delay: 0, ease: EASE_OUT }}
          className="h-full"
        >
          <div className="arova-float-card arova-float-delay-2 h-full bg-white border border-arova-sage rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-arova-muted">Wearable Sensor Link</span>
              <span
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                  isHardwareLive
                    ? "bg-arova-mint border-arova-sage text-arova-green"
                    : "bg-[#EAF7EF]/60 border-arova-border text-arova-muted"
                }`}
                aria-hidden="true"
              >
                {isHardwareLive ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              </span>
            </div>
            <p className="text-base font-semibold text-arova-text">
              {isHardwareLive ? "ESP32 Streaming Live" : "ESP32 Hardware Not Connected"}
            </p>
            <p className="text-xs text-arova-muted leading-relaxed">
              {activeDevice
                ? `${activeDevice.boardType} · ${activeDevice.pulseOxChipVariant} · ${activeDevice.ecgSensor || "AD8232 Provisional"}`
                : "No wearable node assigned yet."}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.46, delay: 0.08, ease: EASE_OUT }}
          className="h-full"
        >
          <div className="arova-float-card arova-float-delay-5 h-full bg-white border border-arova-sage rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-arova-muted">Personal Baseline Learning</span>
              <span className="font-mono tabular-nums text-arova-green-dark font-semibold">
                {collectedSamples}/{requiredSamples} samples
              </span>
            </div>
            <p className="text-base font-semibold text-arova-text capitalize">
              {baselineStateLabel}
            </p>
            <div className="w-full h-1.5 rounded-full bg-arova-mint overflow-hidden" aria-hidden="true">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2E8B57] to-[#52B788] transition-all duration-300"
                style={{ width: `${baselinePct}%` }}
              />
            </div>
            <p className="text-xs text-arova-muted leading-relaxed">
              {selectedPatient.baselineSource
                ? `Source: ${selectedPatient.baselineSource} (${selectedPatient.baselineModelVersion || "local baseline"}). `
                : "Tracks clean quality-filtered resting & active patterns separately per source. "}
              {selectedPatient.baselineActiveHrMean
                ? `Active HR ${selectedPatient.baselineActiveHrMean.toFixed(0)} BPM.`
                : ""}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.46, delay: 0.16, ease: EASE_OUT }}
          className="h-full"
        >
          <div className="arova-float-card arova-float-delay-3 h-full bg-white border border-arova-sage rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-arova-muted">AI Monitoring Engine</span>
              <div className="flex items-center gap-2">
                {latest && (
                  <span className="font-mono tabular-nums text-arova-green-dark font-semibold">
                    score {latest.anomalyScore.toFixed(3)}
                  </span>
                )}
                <span
                  className="w-8 h-8 rounded-lg bg-arova-mint border border-arova-sage text-arova-green flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Cpu className="w-4 h-4" />
                </span>
              </div>
            </div>
            <p className="text-base font-semibold text-arova-text">
              {mlConnected ? "Isolation Forest Connected" : "Demo Mode (ML Service Not Connected)"}
            </p>
            <p className="text-xs text-arova-muted leading-relaxed">
              {latest?.anomalyStatus === "insufficient_baseline"
                ? "Insufficient personal baseline data — collecting clean readings before ML anomaly scoring."
                : latest?.anomalyStatus === "paused_poor_quality"
                ? "Anomaly scoring paused due to poor sensor contact or detached optical probe."
                : latest?.contributingFeatures && latest.contributingFeatures.length > 0
                ? `State: ${latest.anomalyStatus ?? "evaluated"} (${latest.alertLevel}) · Drivers: ${latest.contributingFeatures.join(", ")}.`
                : mlConnected
                ? "FastAPI scikit-learn Isolation Forest evaluating multi-feature vitals (dedicated ECG model not trained)."
                : "Running in development Demo Mode with windowed baseline & persistence checks until optional ML_SERVICE_URL is linked."}
            </p>
          </div>
        </motion.div>
      </section>

      {/* 5. Main Chart + Alerts & Care Team Split */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.52, ease: EASE_OUT }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-8 space-y-6">
          <TelemetryCharts readings={readings} patient={selectedPatient} />
          <EcgWaveformPanel segments={ecgSegments} hideSampleLabel />
        </div>

        <div className="lg:col-span-4 space-y-6 arova-float-grid">
          {/* Recent Warnings & Alerts */}
          <div className="arova-float-card-subtle arova-float-delay-3 bg-white border border-arova-sage rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-arova-border/70">
              <div>
                <h3 className="text-base font-semibold text-arova-text">Recent Warnings &amp; Alerts</h3>
                <p className="text-xs text-arova-muted mt-0.5">
                  Explainable change summaries
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("assistant")}
                className="text-xs font-semibold text-arova-green hover:text-arova-green-dark whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask AI Assistant
              </button>
            </div>

            {patientAlerts.length === 0 ? (
              <div className="py-8 text-center text-sm text-arova-muted border border-dashed border-arova-sage rounded-xl bg-arova-mint/50">
                No active warnings or critical alerts for this patient.
              </div>
            ) : (
              <div className="divide-y divide-arova-border/70">
                {patientAlerts.slice(0, 4).map((alert) => (
                  <div key={alert.alertId} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <AlertLevelLabel level={alert.level} />
                      <span className="text-xs text-arova-muted font-mono tabular-nums">
                        {new Date(alert.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-arova-text">
                      {cleanAlertText(alert.title)}
                    </p>
                    <p className="text-xs text-arova-muted leading-relaxed">
                      {cleanAlertText(alert.explanation)}
                    </p>
                    <div className="text-xs text-arova-muted flex items-center gap-2 pt-0.5">
                      <span>Status: {alert.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>Metrics: {alert.triggeredMetrics.join(", ") || "Multi-sensor"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Care Team & Assigned Wearable Card (strictly real profile & device fields) */}
          <div className="arova-float-card-subtle arova-float-delay-5 bg-white border border-arova-sage rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-arova-border/70">
              <div className="flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-lg bg-arova-mint border border-arova-sage text-arova-green flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-arova-text">Care Support &amp; Device</h3>
                  <p className="text-xs text-arova-muted">Assigned escalation contacts &amp; node</p>
                </div>
              </div>
            </div>

            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-arova-muted">Primary Caregiver</dt>
                <dd className="font-medium text-arova-text text-right">
                  {selectedPatient.primaryCaregiverName || "Not assigned"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-arova-muted">Secondary Caregiver</dt>
                <dd className="font-medium text-arova-text text-right">
                  {selectedPatient.secondaryCaregiverName || "Not assigned"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-arova-border/70">
                <dt className="text-arova-muted">Wearable Node</dt>
                <dd className="font-medium text-arova-text text-right">
                  {activeDevice ? cleanDeviceLabel(activeDevice.label) : "Unassigned"}
                </dd>
              </div>
              {activeDevice && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-arova-muted">Sampling &amp; Firmware</dt>
                  <dd className="font-mono tabular-nums text-arova-green-dark font-medium text-right">
                    {activeDevice.samplingIntervalMs} ms · {activeDevice.firmwareVersion}
                  </dd>
                </div>
              )}
            </dl>

            <div className="pt-2 border-t border-arova-border/70 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate("caregiver")}
                className="arova-cta-secondary inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#163D2B] bg-arova-mint border border-arova-sage rounded-lg hover:bg-arova-sage/60 whitespace-nowrap cursor-pointer"
              >
                <span>Caregiver View</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("hardware")}
                className="arova-cta-secondary inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-arova-text bg-[#EAF7EF]/45 border border-arova-border rounded-lg hover:bg-arova-mint whitespace-nowrap cursor-pointer"
              >
                <span>Device Setup</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <AiOutboundCallModal
        open={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        twilioConfigured={Boolean(integrations?.outboundTwilio?.configured)}
        missingEnvVars={integrations?.outboundTwilio?.missingEnvVars ?? []}
      />
    </div>
  );
}
