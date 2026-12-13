export type PlaneId = "all" | "llm" | "slm" | "fabric";

export interface HealthResponse {
  status: string;
  sota_topics: number;
  sota_subtopics: number;
  verified_labs: number;
  ledger_entries: number;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
}

export interface SotaSubtopic {
  name: string;
  research_problem: string;
  solution_approaches: string[];
  open_gap: string;
  local_sources: string[];
}

export interface SotaTopicItem {
  plane: "llm" | "slm" | "fabric" | string;
  plane_label: string;
  id: string;
  topic: string;
  fundamental_limit: string;
  core_why_question: string;
  subtopics: SotaSubtopic[];
}

export interface SotaResponse {
  total_topics: number;
  total_subtopics: number;
  planes: Record<string, unknown>;
  items: SotaTopicItem[];
  review_status: string;
  claims_allowed: boolean;
}

export interface LabItem {
  plane: "llm" | "slm" | "fabric" | string;
  plane_label: string;
  lab_id: string;
  topic: string;
  fundamental_limit: string;
  metrics: Record<string, unknown>;
  takeaway: string;
}

export interface LabsResponse {
  total_labs: number;
  labs: LabItem[];
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface ReceiptPayload {
  receipt_id?: string;
  plane?: string;
  timestamp?: string;
  inputs?: Record<string, unknown>;
  outputs?: Record<string, unknown>;
  sha256?: string;
  payload_sha256?: string;
  entry_hash?: string;
  hardware_validated?: boolean;
  claims_allowed?: boolean;
  review_status?: string;
  [key: string]: unknown;
}

export interface LedgerHeadSummary {
  index: number;
  entry_hash: string;
  prev_hash: string;
}

export interface BenchResponse {
  result: Record<string, unknown>;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export interface LlmBenchRequest {
  qps: number;
  prompt_tokens: number;
  kv_hit_rate: number;
  mode: "colocated" | "disaggregated_xpyd";
  batch_size: number;
  tp_size: number;
}

export interface SlmBenchRequest {
  slm_share_pct: number;
  qps: number;
  quant_bits: 4 | 8 | 16;
  eagle_alpha: number;
  device_tier: "phone_8gb" | "laptop_16gb" | "gpu_24gb" | "h100_80gb";
}

export interface FabricBenchRequest {
  link_gbps: number;
  buffer_bdp: number;
  rtt_ms: number;
  kv_gb: number;
  cheater_beta: number;
  rpki_enabled: boolean;
}

export interface AuditChainEntry {
  index: number;
  prev_hash: string;
  entry_hash: string;
  receipt: ReceiptPayload;
}

export interface AuditChainResponse {
  valid: boolean;
  checked_count: number;
  entries: AuditChainEntry[];
  head_hash: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface AuditVerifyResponse {
  valid: boolean;
  checked_count: number;
  first_broken_index: number | null;
  reason: string;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return (await res.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>("/api/v1/health");
}

export function getSota(params?: {
  plane?: PlaneId;
  limit?: number;
  q?: string;
}): Promise<SotaResponse> {
  const qs = new URLSearchParams();
  if (params?.plane && params.plane !== "all") qs.set("plane", params.plane);
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.q) qs.set("q", params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return fetchJson<SotaResponse>(`/api/v1/sota${suffix}`);
}

export function getLabs(plane: PlaneId = "all"): Promise<LabsResponse> {
  const suffix = plane !== "all" ? `?plane=${encodeURIComponent(plane)}` : "";
  return fetchJson<LabsResponse>(`/api/v1/labs${suffix}`);
}

export function runLlmBench(body: LlmBenchRequest): Promise<BenchResponse> {
  return fetchJson<BenchResponse>("/api/v1/bench/llm", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function runSlmBench(body: SlmBenchRequest): Promise<BenchResponse> {
  return fetchJson<BenchResponse>("/api/v1/bench/slm", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function runFabricBench(body: FabricBenchRequest): Promise<BenchResponse> {
  return fetchJson<BenchResponse>("/api/v1/bench/fabric", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getAuditChain(): Promise<AuditChainResponse> {
  return fetchJson<AuditChainResponse>("/api/v1/audit/chain");
}

export function verifyAuditChain(body?: {
  tamper_index?: number;
  entries?: AuditChainEntry[];
}): Promise<AuditVerifyResponse> {
  return fetchJson<AuditVerifyResponse>("/api/v1/audit/verify", {
    method: "POST",
    body: JSON.stringify(body || {}),
  });
}
