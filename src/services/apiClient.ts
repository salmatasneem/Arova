import { auth } from "../lib/firebase.ts";
import type {
  AlertLevelsPolicyConfig,
  AnomalyStatus,
  BaselineProgressSummary,
  CaregiverPriority,
  CaregiverVoiceContact,
  DatasetAdapterSpec,
  DatasetImportResponse,
  EcgFeatures,
  EcgSegmentRecord,
  EcgSignalQuality,
  IntegrationStatus,
  MovementStatus,
  PlaybackFrameResult,
  PlaybackStateSnapshot,
  PublicDatasetCatalogEntry,
  SupportedVoiceLanguage,
  TelemetrySource,
  UserRole,
  VoiceAuditLogEntry,
  VoiceCallHistoryEntry,
  VoiceEscalationEvent,
  VoiceRetryPolicyConfig,
} from "../types/smartcare.ts";

export async function fetchIntegrationStatus(): Promise<IntegrationStatus> {
  const res = await fetch("/api/system/integrations");
  if (!res.ok) {
    throw new Error("Failed to check backend integration status.");
  }
  return res.json();
}

export async function fetchLatestHardwareEvents(patientId?: string): Promise<{
  snapshot?: Record<string, unknown> | null;
  ecgHistory?: EcgSegmentRecord[];
  events?: Array<Record<string, unknown>>;
}> {
  const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
  const res = await fetch(`/api/wearable/latest${qs}`);
  if (!res.ok) {
    throw new Error("Failed to query hardware ingestion buffer.");
  }
  return res.json();
}

export async function fetchPatientBaselineStatus(
  patientId: string,
  minSamples = 20
): Promise<{
  patientId: string;
  esp32Hardware: BaselineProgressSummary;
  simulator: BaselineProgressSummary;
  activeBaseline: BaselineProgressSummary;
}> {
  const res = await fetch(
    `/api/ml/baseline/status/${encodeURIComponent(patientId)}?minSamples=${encodeURIComponent(String(minSamples))}`
  );
  if (!res.ok) {
    throw new Error("Failed to load patient baseline status.");
  }
  return res.json();
}

export async function sendSimulatedWearablePacket(payload: {
  deviceId: string;
  patientId: string;
  patientName?: string;
  patientOwnerUid?: string;
  timestamp?: string;
  heartRate: number | null;
  spo2: number | null;
  temperatureC: number | null;
  accelMagnitude: number;
  gyroMagnitude: number;
  movementStatus: MovementStatus;
  possibleFallDetected?: boolean;
  irSignalOk?: boolean;
  fingerDetected?: boolean;
  ecgSamples?: number[];
  ecgSamplingRate?: number;
  ecgSignalQuality?: EcgSignalQuality;
  ecgLeadOff?: boolean;
  ecgTimestamp?: string;
  source?: TelemetrySource;
  baselineMeans?: {
    heartRate: number;
    spo2: number;
    temperatureC: number;
  };
  baselineTrained?: boolean;
  policyConfig?: {
    baselineMinSamples?: number;
    warningPersistenceWindows?: number;
    criticalPersistenceWindows?: number;
    anomalyScoreWarningThreshold?: number;
    anomalyScoreCriticalThreshold?: number;
    zScoreWarningThreshold?: number;
    zScoreCriticalThreshold?: number;
  };
}) {
  const res = await fetch("/api/wearable/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      source: payload.source ?? "simulator",
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Telemetry ingestion failed.");
  }
  return data as {
    ok: boolean;
    deviceId: string;
    patientId: string;
    heartRate: number | null;
    spo2: number | null;
    temperatureC: number | null;
    accelMagnitude: number;
    gyroMagnitude: number;
    movementStatus: MovementStatus;
    possibleFallDetected: boolean;
    ecgSamples: number[];
    ecgSamplingRate: number;
    ecgSignalQuality: EcgSignalQuality;
    ecgLeadOff: boolean;
    ecgTimestamp: string | null;
    ecgFeatures: EcgFeatures;
    signalQuality: "good" | "noisy" | "poor_contact";
    anomalyStatus: AnomalyStatus;
    anomalyScore: number;
    alertLevel: "Normal" | "Warning" | "Critical";
    mlEngine: "unconnected_rule_check" | "python_isolation_forest";
    mlServiceConnected: boolean;
    modelTrained: boolean;
    modelVersion: string | null;
    ecgModelTrained: boolean;
    triggeredMetrics: string[];
    contributingFeatures: string[];
    persistenceCount: number;
    persistenceRequired: number;
    matchedBaselineContext: string;
    windowSize: number;
    baselineProgress: BaselineProgressSummary;
    explanation: string;
    hapticPattern: string;
    receivedAt: string;
    source: TelemetrySource;
  };
}

export async function requestBaselineFit(
  patientId: string,
  samples: Array<{
    heartRate: number;
    spo2: number;
    temperatureC: number | null;
    accelMagnitude?: number;
    gyroMagnitude?: number;
    movementStatus?: MovementStatus;
    signalQuality?: "good" | "noisy" | "poor_contact";
    timestamp?: string;
    ecgBpm?: number | null;
    ecgSignalQuality?: EcgSignalQuality;
    ecgLeadOff?: boolean;
  }>,
  options?: {
    source?: TelemetrySource;
    minSamples?: number;
  }
) {
  const res = await fetch("/api/ml/baseline/fit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      patientId,
      samples,
      source: options?.source ?? "simulator",
      minSamples: options?.minSamples ?? 20,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Baseline fitting failed.");
  }
  return data as {
    mlServiceConnected: boolean;
    trained: boolean;
    baselineStatus: "not_started" | "collecting" | "ready";
    sampleCount: number;
    requiredSamples: number;
    source: TelemetrySource;
    modelVersion: string;
    restingSamples: number;
    activeSamples: number;
    ecgBaselineSamples: number;
    means: { heartRate: number; spo2: number; temperatureC: number };
    ecgBpmMean: number | null;
    activeHeartRateMean: number | null;
    message: string;
  };
}

export async function triggerVoiceEscalation(params: {
  alertId: string;
  patientId: string;
  patientName: string;
  summary: string;
  primaryCaregiverName: string;
  secondaryCaregiverName: string;
  timeoutSec: number;
  dryRun: boolean;
}) {
  const res = await fetch("/api/voice/escalate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Escalation request failed.");
  }
  return data as {
    alertId: string;
    status:
      | "not_triggered"
      | "provider_unconfigured"
      | "calling_primary"
      | "primary_answered"
      | "escalated_secondary"
      | "completed";
    providerConfigured: boolean;
    providerName: string;
    timeoutSec: number;
    isDryRun: boolean;
    log: string[];
  };
}

export async function advanceVoiceOutcome(
  alertId: string,
  action: "primary_answered" | "primary_no_answer_escalate" | "secondary_acknowledged"
) {
  const res = await fetch("/api/voice/outcome", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alertId, action }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to update escalation outcome.");
  }
  return data as {
    alertId: string;
    status:
      | "not_triggered"
      | "provider_unconfigured"
      | "calling_primary"
      | "primary_answered"
      | "escalated_secondary"
      | "completed";
    log: string[];
  };
}

export interface OutboundCallApiState {
  callId: string;
  status: "initiating" | "calling" | "connected" | "ended" | "failed";
  twilioStatus: string | null;
  maskedPhone?: string;
  durationSec: number;
  errorMessage?: string | null;
  startedAt?: string;
  connectedAt?: string | null;
  endedAt?: string | null;
}

export class OutboundCallApiError extends Error {
  public readonly missingEnvVars?: string[];
  public readonly configured?: boolean;

  constructor(message: string, options?: { missingEnvVars?: string[]; configured?: boolean }) {
    super(message);
    this.name = "OutboundCallApiError";
    this.missingEnvVars = options?.missingEnvVars;
    this.configured = options?.configured;
  }
}

export async function initiateOutboundVoiceCall(e164Number: string): Promise<OutboundCallApiState> {
  const res = await fetch("/api/voice/outbound/initiate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ e164Number }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<OutboundCallApiState> & {
    error?: string;
    missingEnvVars?: string[];
    configured?: boolean;
  };
  if (!res.ok || !data.callId || !data.status) {
    throw new OutboundCallApiError(
      data.error || "Failed to initiate outbound voice call.",
      {
        missingEnvVars: Array.isArray(data.missingEnvVars) ? data.missingEnvVars : undefined,
        configured: data.configured,
      }
    );
  }
  return {
    callId: data.callId,
    status: data.status,
    twilioStatus: data.twilioStatus ?? null,
    maskedPhone: data.maskedPhone,
    durationSec: typeof data.durationSec === "number" ? data.durationSec : 0,
    startedAt: data.startedAt,
  };
}

export async function fetchOutboundVoiceCallStatus(callId: string): Promise<OutboundCallApiState> {
  const res = await fetch(`/api/voice/outbound/status/${encodeURIComponent(callId)}`);
  const data = (await res.json().catch(() => ({}))) as Partial<OutboundCallApiState> & {
    error?: string;
  };
  if (!res.ok || !data.callId || !data.status) {
    throw new Error(data.error || "Failed to read outbound call status.");
  }
  return {
    callId: data.callId,
    status: data.status,
    twilioStatus: data.twilioStatus ?? null,
    maskedPhone: data.maskedPhone,
    durationSec: typeof data.durationSec === "number" ? data.durationSec : 0,
    errorMessage: data.errorMessage ?? null,
    startedAt: data.startedAt,
    connectedAt: data.connectedAt ?? null,
    endedAt: data.endedAt ?? null,
  };
}

export async function terminateOutboundVoiceCall(callId: string): Promise<OutboundCallApiState> {
  const res = await fetch("/api/voice/outbound/terminate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callId }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<OutboundCallApiState> & {
    error?: string;
  };
  if (!res.ok || !data.callId || !data.status) {
    throw new Error(data.error || "Failed to terminate outbound call.");
  }
  return {
    callId: data.callId,
    status: data.status,
    twilioStatus: data.twilioStatus ?? null,
    durationSec: typeof data.durationSec === "number" ? data.durationSec : 0,
    endedAt: data.endedAt ?? null,
  };
}

// --- Arova AI Emergency Voice Calling (Authenticated) ---

async function buildAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchVoiceCaregiverContacts(
  patientId?: string
): Promise<CaregiverVoiceContact[]> {
  const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
  const res = await fetch(`/api/voice/contacts${qs}`, {
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    contacts?: CaregiverVoiceContact[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Failed to load registered caregiver contacts.");
  }
  return data.contacts ?? [];
}

export async function saveVoiceCaregiverContact(payload: {
  contactId?: string;
  patientId: string;
  patientOwnerUid?: string;
  caregiverName: string;
  phoneNumber: string;
  priority: CaregiverPriority;
  preferredLanguage: SupportedVoiceLanguage;
  explicitCallConsent: boolean;
  authorizedForPatientIdentity: boolean;
  authorizedForHealthReadings: boolean;
  status?: "active" | "paused";
}): Promise<CaregiverVoiceContact> {
  const res = await fetch("/api/voice/contacts", {
    method: "POST",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    contact?: CaregiverVoiceContact;
    error?: string;
  };
  if (!res.ok || !data.contact) {
    throw new Error(data.error || "Failed to save caregiver voice contact.");
  }
  return data.contact;
}

export async function updateVoiceCaregiverContact(
  contactId: string,
  patch: Partial<{
    caregiverName: string;
    phoneNumber: string;
    priority: CaregiverPriority;
    preferredLanguage: SupportedVoiceLanguage;
    explicitCallConsent: boolean;
    authorizedForPatientIdentity: boolean;
    authorizedForHealthReadings: boolean;
    status: "active" | "paused";
  }>
): Promise<CaregiverVoiceContact> {
  const res = await fetch(`/api/voice/contacts/${encodeURIComponent(contactId)}`, {
    method: "PATCH",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(patch),
  });
  const data = (await res.json().catch(() => ({}))) as {
    contact?: CaregiverVoiceContact;
    error?: string;
  };
  if (!res.ok || !data.contact) {
    throw new Error(data.error || "Failed to update caregiver voice contact.");
  }
  return data.contact;
}

export async function deleteVoiceCaregiverContact(contactId: string): Promise<void> {
  const res = await fetch(`/api/voice/contacts/${encodeURIComponent(contactId)}`, {
    method: "DELETE",
    headers: await buildAuthHeaders(),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Failed to delete caregiver contact.");
  }
}

export async function fetchVoiceRetrySettings(): Promise<VoiceRetryPolicyConfig> {
  const res = await fetch("/api/voice/settings/retry", {
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    settings?: VoiceRetryPolicyConfig;
    error?: string;
  };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to load retry settings.");
  }
  return data.settings;
}

export async function saveVoiceRetrySettings(payload: {
  retryIntervalSec: number;
  maxCallAttempts: number;
  fallbackNotificationEnabled: boolean;
}): Promise<VoiceRetryPolicyConfig> {
  const res = await fetch("/api/voice/settings/retry", {
    method: "PUT",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    settings?: VoiceRetryPolicyConfig;
    error?: string;
  };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to update retry settings.");
  }
  return data.settings;
}

export async function triggerAdminVoiceTestCall(payload: {
  contactId: string;
  patientName?: string;
  parameter?: string;
  readingValue?: string;
  readingUnit?: string;
  language?: SupportedVoiceLanguage;
  reasonForCalling?: string;
}): Promise<VoiceCallHistoryEntry> {
  const res = await fetch("/api/voice/admin/test-call", {
    method: "POST",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    call?: VoiceCallHistoryEntry;
    error?: string;
    missingEnvVars?: string[];
    configured?: boolean;
  };
  if (!res.ok || !data.call) {
    throw new OutboundCallApiError(data.error || "Failed to initiate admin test call.", {
      missingEnvVars: Array.isArray(data.missingEnvVars) ? data.missingEnvVars : undefined,
      configured: data.configured,
    });
  }
  return data.call;
}

export async function fetchVoiceCallHistory(
  patientId?: string
): Promise<VoiceCallHistoryEntry[]> {
  const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
  const res = await fetch(`/api/voice/history${qs}`, {
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    history?: VoiceCallHistoryEntry[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Failed to load voice call history.");
  }
  return data.history ?? [];
}

export async function fetchVoiceEscalations(
  patientId?: string
): Promise<VoiceEscalationEvent[]> {
  const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
  const res = await fetch(`/api/voice/escalations${qs}`, {
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    escalations?: VoiceEscalationEvent[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Failed to load emergency escalations.");
  }
  return data.escalations ?? [];
}

export async function resolveVoiceEscalation(
  escalationId: string,
  followUpNote?: string
): Promise<VoiceEscalationEvent> {
  const res = await fetch(`/api/voice/escalations/${encodeURIComponent(escalationId)}/resolve`, {
    method: "POST",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ followUpNote }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    escalation?: VoiceEscalationEvent;
    error?: string;
  };
  if (!res.ok || !data.escalation) {
    throw new Error(data.error || "Failed to resolve escalation.");
  }
  return data.escalation;
}

export async function fetchVoiceAuditLogs(): Promise<VoiceAuditLogEntry[]> {
  const res = await fetch("/api/voice/audit", {
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    logs?: VoiceAuditLogEntry[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Failed to load voice audit logs.");
  }
  return data.logs ?? [];
}

export async function fetchAlertLevelsPolicy(): Promise<{
  policy: AlertLevelsPolicyConfig;
  defaults: AlertLevelsPolicyConfig;
}> {
  const res = await fetch("/api/system/alert-levels");
  const data = (await res.json().catch(() => ({}))) as {
    policy?: AlertLevelsPolicyConfig;
    defaults?: AlertLevelsPolicyConfig;
    error?: string;
  };
  if (!res.ok || !data.policy || !data.defaults) {
    throw new Error(data.error || "Failed to load alert level policy configuration.");
  }
  return { policy: data.policy, defaults: data.defaults };
}

export async function saveAlertLevelsPolicy(
  policy: AlertLevelsPolicyConfig
): Promise<AlertLevelsPolicyConfig> {
  const res = await fetch("/api/system/alert-levels", {
    method: "PUT",
    headers: await buildAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(policy),
  });
  const data = (await res.json().catch(() => ({}))) as {
    policy?: AlertLevelsPolicyConfig;
    error?: string;
  };
  if (!res.ok || !data.policy) {
    throw new Error(data.error || "Failed to save alert level policy configuration.");
  }
  return data.policy;
}

export async function resetAlertLevelsPolicy(): Promise<AlertLevelsPolicyConfig> {
  const res = await fetch("/api/system/alert-levels/reset", {
    method: "POST",
    headers: await buildAuthHeaders(),
  });
  const data = (await res.json().catch(() => ({}))) as {
    policy?: AlertLevelsPolicyConfig;
    error?: string;
  };
  if (!res.ok || !data.policy) {
    throw new Error(data.error || "Failed to reset alert level policy configuration.");
  }
  return data.policy;
}

export async function askGeminiAssistant(params: {
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  context: {
    role: UserRole;
    patientName: string;
    dataMode: "sample" | "live";
    baselineStatus: string;
    baselineSummary: string;
    latestReading: {
      heartRate: number | null;
      spo2: number | null;
      temperatureC: number | null;
      movementStatus: string;
      signalQuality: string;
      alertLevel: string;
      anomalyScore: number;
      source: string;
      explanation: string;
      timestamp: string;
    } | null;
    recentReadings: Array<{
      heartRate: number | null;
      spo2: number | null;
      temperatureC: number | null;
      movementStatus: string;
      alertLevel: string;
      timestamp: string;
    }>;
    recentAlerts: Array<{
      level: string;
      status: string;
      title: string;
      explanation: string;
      callEscalationStatus: string;
      timestamp: string;
    }>;
  };
}): Promise<string> {
  const res = await fetch("/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Assistant request failed.");
  }
  return data.answer as string;
}

// --- Stage 3: Dataset Lab API Client ---

export class DatasetImportApiError extends Error {
  public readonly code?: string;
  public readonly details?: string[];

  constructor(message: string, code?: string, details?: string[]) {
    super(message);
    this.name = "DatasetImportApiError";
    this.code = code;
    this.details = details;
  }
}

export async function fetchDatasetCatalog(): Promise<{
  stage: number;
  integratedLocally: boolean;
  datasets: PublicDatasetCatalogEntry[];
}> {
  const res = await fetch("/api/datasets/catalog");
  if (!res.ok) {
    throw new Error("Failed to load public dataset catalog.");
  }
  return res.json();
}

export async function fetchDatasetAdapters(): Promise<{
  stage: number;
  adapters: DatasetAdapterSpec[];
}> {
  const res = await fetch("/api/datasets/adapters");
  if (!res.ok) {
    throw new Error("Failed to load dataset adapter specifications.");
  }
  return res.json();
}

export async function importDatasetFile(payload: {
  datasetId: string;
  filename: string;
  content: string;
  participantId?: string;
  recordId?: string;
  windowMs?: number;
  autoLoadPlayback?: boolean;
  speed?: number;
  prefitBaselineCount?: number;
  minBaselineSamples?: number;
}): Promise<DatasetImportResponse> {
  const res = await fetch("/api/datasets/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as Partial<DatasetImportResponse> & {
    error?: string;
    code?: string;
    details?: string[];
  };
  if (!res.ok) {
    throw new DatasetImportApiError(
      data.error || "Dataset import failed.",
      data.code,
      data.details
    );
  }
  return data as DatasetImportResponse;
}

export async function fetchPlaybackStatus(): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/status");
  if (!res.ok) {
    throw new Error("Failed to fetch dataset playback status.");
  }
  return res.json();
}

export async function startPlayback(): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/start", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to start playback.");
  return data as PlaybackStateSnapshot;
}

export async function pausePlayback(): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/pause", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to pause playback.");
  return data as PlaybackStateSnapshot;
}

export async function resumePlayback(): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/resume", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to resume playback.");
  return data as PlaybackStateSnapshot;
}

export async function stepPlayback(): Promise<{
  snapshot: PlaybackStateSnapshot;
  result: PlaybackFrameResult | null;
}> {
  const res = await fetch("/api/datasets/playback/step", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to step playback.");
  return data as { snapshot: PlaybackStateSnapshot; result: PlaybackFrameResult | null };
}

export async function resetPlayback(): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/reset", { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to reset playback.");
  return data as PlaybackStateSnapshot;
}

export async function setPlaybackSpeed(speed: number): Promise<PlaybackStateSnapshot> {
  const res = await fetch("/api/datasets/playback/speed", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ speed }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to update playback speed.");
  return data as PlaybackStateSnapshot;
}

