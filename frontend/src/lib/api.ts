export type PlaneId = "all" | "llm" | "slm" | "fabric" | "mech_interp";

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
  plane: "llm" | "slm" | "fabric" | "mech_interp" | string;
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
  plane: "llm" | "slm" | "fabric" | "mech_interp" | string;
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

export interface Streaming3DBenchRequest {
  num_views: number;
  chunk_size: number;
  kv_compression_mode: "full_kv" | "early_truncation" | "hybrid_selective";
  render_compare_enabled: boolean;
  pose_mode: "unposed_uncalibrated" | "unposed_calibrated" | "posed_calibrated";
  gpu_vram_gb: number;
}

export interface WamMotBenchRequest {
  expert_mode:
    | "no_visual_expert"
    | "always_on_visual_expert"
    | "plugin_pruned_at_inference";
  teacher_type: "dinov3" | "metric_depth";
  unlabeled_video_hours: number;
  corruption_severity: number;
  target_hz: number;
  gpu_tier: "orin_agx_64gb" | "thor_128gb" | "rtx_6000_ada" | "h100_80gb";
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

export function runStreaming3DBench(
  body: Streaming3DBenchRequest
): Promise<BenchResponse> {
  return fetchJson<BenchResponse>("/api/v1/bench/streaming-3d", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function runWamMotBench(
  body: WamMotBenchRequest
): Promise<BenchResponse> {
  return fetchJson<BenchResponse>("/api/v1/bench/wam-mot", {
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

// ---------------------------------------------------------------------------
// v2.0 Endpoints: Unified Pipeline, Telemetry Calibration, Audit Export & Reviews
// ---------------------------------------------------------------------------

export interface PipelineSimulateRequest {
  qps: number;
  prompt_tokens: number;
  kv_hit_rate: number;
  mode: "colocated" | "disaggregated_xpyd";
  slm_share_pct: number;
  quant_bits: 4 | 8 | 16;
  eagle_alpha: number;
  link_gbps: number;
  buffer_bdp: number;
  rtt_ms: number;
  kv_gb: number;
  rpki_enabled: boolean;
  slo_ttft_ms: number;
  slo_tpot_ms: number;
}

export interface PipelineWaterfallMs {
  wire_and_queue_ms: number;
  router_and_cascade_ms: number;
  prefill_compute_ms: number;
  rdma_kv_transfer_ms: number;
  decode_first_step_ms: number;
}

export interface PipelineSimulateResult {
  waterfall_ms: PipelineWaterfallMs;
  e2e_ttft_p99_ms: number;
  e2e_tpot_p99_ms: number;
  e2e_blended_cost_per_m_usd: number;
  slo_verdict: string;
  dominant_bottleneck_layer: string;
  recommended_action: string;
  disproof_condition: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
}

export interface PipelineSimulateResponse {
  result: PipelineSimulateResult;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export type TelemetrySourceKind =
  | "synthetic_replay"
  | "vllm_trace"
  | "sglang_trace"
  | "dcgm_nic_trace";

export interface TelemetryCalibrateRequest {
  predicted_ttft_ms: number;
  predicted_tpot_ms: number;
  observed_ttft_ms: number;
  observed_tpot_ms: number;
  observed_gpu_util_pct: number;
  observed_rdma_gbps: number;
  source_kind: TelemetrySourceKind;
  cluster_label: string;
}

export interface TelemetryCalibrateResponse {
  id: string;
  source_kind: TelemetrySourceKind | string;
  cluster_label: string;
  ttft_residual_ms: number;
  ttft_error_pct: number;
  tpot_residual_ms: number;
  tpot_error_pct: number;
  calibration_status: string;
  diagnosis: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface AuditExportBundle {
  exported_at_utc: string;
  valid: boolean;
  checked_count: number;
  head_hash: string;
  entries: AuditChainEntry[];
}

export type ReviewDecision = "accept" | "revise" | "reject";

export interface MeaningReviewRecord {
  id: string;
  target_receipt_id: string;
  decision: ReviewDecision;
  reviewer_role: string;
  note: string;
  claims_allowed: boolean;
  created_at_utc: string;
}

export interface ReviewsListResponse {
  reviews: MeaningReviewRecord[];
}

export interface SubmitReviewRequest {
  target_receipt_id: string;
  decision: ReviewDecision;
  reviewer_role: string;
  note: string;
}

export function runPipeline(
  body: PipelineSimulateRequest
): Promise<PipelineSimulateResponse> {
  return fetchJson<PipelineSimulateResponse>("/api/v1/pipeline/simulate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function calibrateTelemetry(
  body: TelemetryCalibrateRequest
): Promise<TelemetryCalibrateResponse> {
  return fetchJson<TelemetryCalibrateResponse>("/api/v1/telemetry/calibrate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function exportAuditBundle(): Promise<AuditExportBundle> {
  return fetchJson<AuditExportBundle>("/api/v1/audit/export");
}

export function getReviews(): Promise<ReviewsListResponse> {
  return fetchJson<ReviewsListResponse>("/api/v1/reviews");
}

export function submitReview(
  body: SubmitReviewRequest
): Promise<MeaningReviewRecord> {
  return fetchJson<MeaningReviewRecord>("/api/v1/reviews", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// v3.0 Endpoints: Pareto Optimizer, A/B Counterfactual Diff & Raw Trace Ingest
// ---------------------------------------------------------------------------

export interface ParetoSweepRequest {
  qps: number;
  prompt_tokens: number;
  kv_hit_rate: number;
  slo_ttft_ms: number;
  slo_tpot_ms: number;
}

export interface ParetoCandidate {
  label: string;
  mode: "colocated" | "disaggregated_xpyd" | string;
  slm_share_pct: number;
  quant_bits: number;
  link_gbps: number;
  e2e_ttft_p99_ms: number;
  e2e_tpot_p99_ms: number;
  e2e_blended_cost_per_m_usd: number;
  slo_verdict: string;
  dominant_bottleneck_layer: string;
  is_pareto_optimal: boolean;
}

export interface ParetoFrontierData {
  total_candidates: number;
  pareto_count: number;
  passing_count: number;
  slo_ttft_ms: number;
  slo_tpot_ms: number;
  smallest_physical_experiment: string;
  recommended_candidate: ParetoCandidate | null;
  candidates: ParetoCandidate[];
  hardware_validated?: boolean;
  claims_allowed?: boolean;
}

export interface ParetoSweepResponse {
  frontier: ParetoFrontierData;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export interface CompareArchitecturesRequest {
  baseline: PipelineSimulateRequest;
  candidate: PipelineSimulateRequest;
}

export interface ArchitectureComparison {
  ttft_delta_ms: number;
  ttft_change_pct: number;
  tpot_delta_ms: number;
  tpot_change_pct: number;
  cost_delta_usd_per_m: number;
  cost_change_pct: number;
  estimated_annual_cost_delta_usd: number;
  slo_transition: string;
  winner_verdict: string;
  smallest_physical_experiment: string;
  baseline_result: PipelineSimulateResult;
  candidate_result: PipelineSimulateResult;
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface CompareArchitecturesResponse {
  comparison: ArchitectureComparison;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export type TelemetryFormatHint = "auto" | "prometheus_vllm" | "json_trace";

export interface TelemetryIngestRequest {
  raw_payload: string;
  format_hint: TelemetryFormatHint;
  predicted_ttft_ms: number;
  predicted_tpot_ms: number;
  source_kind: TelemetrySourceKind;
  cluster_label: string;
}

export interface TelemetryParsedSummary {
  detected_format: string;
  observed_ttft_ms: number;
  observed_tpot_ms: number;
  observed_gpu_util_pct: number;
  observed_rdma_gbps: number;
  parsed_metric_count: number;
}

export interface TelemetryIngestResponse {
  id: string;
  source_kind: TelemetrySourceKind | string;
  cluster_label: string;
  ttft_residual_ms: number;
  ttft_error_pct: number;
  tpot_residual_ms: number;
  tpot_error_pct: number;
  calibration_status: string;
  diagnosis: string;
  parsed: TelemetryParsedSummary;
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export function runParetoSweep(
  body: ParetoSweepRequest
): Promise<ParetoSweepResponse> {
  return fetchJson<ParetoSweepResponse>("/api/v1/optimizer/pareto", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function compareArchitectures(
  body: CompareArchitecturesRequest
): Promise<CompareArchitecturesResponse> {
  return fetchJson<CompareArchitecturesResponse>("/api/v1/optimizer/compare", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function ingestRawTelemetry(
  body: TelemetryIngestRequest
): Promise<TelemetryIngestResponse> {
  return fetchJson<TelemetryIngestResponse>("/api/v1/telemetry/ingest", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// v4.0 Endpoints: Fleet Rollout, Canary SLO Watchdog & Automatic Rollback
// ---------------------------------------------------------------------------

export type RolloutStage =
  | "SHADOW_0PCT"
  | "CANARY_5PCT"
  | "CANARY_25PCT"
  | "FLEET_100PCT"
  | "ROLLED_BACK";

export type RolloutStatus = "ACTIVE" | "COMPLETED" | "ROLLED_BACK";

export interface RolloutGuardrails {
  max_ttft_ms: number;
  max_tpot_ms: number;
  max_error_rate_pct: number;
  max_rdma_drop_pct: number;
}

export interface RolloutHistoryEntry {
  timestamp_utc: string;
  action: string;
  from_stage: RolloutStage | string;
  to_stage: RolloutStage | string;
  breached_invariants?: string[];
  follow_up_evidence_task?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface RolloutRecord {
  id: string;
  name: string;
  candidate_label: string;
  baseline_label: string;
  stage: RolloutStage | string;
  status: RolloutStatus | string;
  guardrails: RolloutGuardrails;
  history: RolloutHistoryEntry[];
  receipt_id?: string;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface RolloutsListResponse {
  total_rollouts: number;
  rollouts: RolloutRecord[];
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface CreateRolloutRequest {
  name: string;
  candidate_label: string;
  baseline_label: string;
  guardrails: RolloutGuardrails;
}

export interface CreateRolloutResponse {
  rollout: RolloutRecord;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export interface EvaluateRolloutRequest {
  observed_ttft_ms: number;
  observed_tpot_ms: number;
  error_rate_pct: number;
  rdma_drop_rate_pct: number;
  source_kind: TelemetrySourceKind;
}

export interface RolloutEvaluationSummary {
  action: string;
  next_stage: RolloutStage | string;
  status: RolloutStatus | string;
  breached_invariants: string[];
  follow_up_evidence_task: string;
}

export interface EvaluateRolloutResponse {
  rollout: RolloutRecord;
  evaluation: RolloutEvaluationSummary;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export interface RollbackRolloutRequest {
  reason: string;
}

export interface RollbackRolloutResponse {
  rollout: RolloutRecord;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export interface RolloutPassportResponse {
  rollout_id: string;
  ledger_head: LedgerHeadSummary | string;
  passport_markdown: string;
  rollout: RolloutRecord;
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export function getRollouts(): Promise<RolloutsListResponse> {
  return fetchJson<RolloutsListResponse>("/api/v1/rollouts");
}

export function createRollout(
  body: CreateRolloutRequest
): Promise<CreateRolloutResponse> {
  return fetchJson<CreateRolloutResponse>("/api/v1/rollouts", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function evaluateRollout(
  id: string,
  body: EvaluateRolloutRequest
): Promise<EvaluateRolloutResponse> {
  return fetchJson<EvaluateRolloutResponse>(
    `/api/v1/rollouts/${encodeURIComponent(id)}/evaluate`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

export function rollbackRollout(
  id: string,
  body: RollbackRolloutRequest
): Promise<RollbackRolloutResponse> {
  return fetchJson<RollbackRolloutResponse>(
    `/api/v1/rollouts/${encodeURIComponent(id)}/rollback`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

export function getRolloutPassport(
  id: string
): Promise<RolloutPassportResponse> {
  return fetchJson<RolloutPassportResponse>(
    `/api/v1/rollouts/${encodeURIComponent(id)}/passport`
  );
}

// ---------------------------------------------------------------------------
// v7.0 Endpoints: 5-Plane Embodied Physical-AI Pipeline (ReCoSplat + DriveMoT)
// ---------------------------------------------------------------------------

export interface EmbodiedPipelineRequest {
  workspace_id: string;
  qps: number;
  prompt_tokens: number;
  slm_share_pct: number;
  link_gbps: number;
  rtt_ms: number;
  num_views: number;
  kv_compression_mode: "full_kv" | "early_truncation" | "hybrid_selective";
  render_compare_enabled: boolean;
  expert_mode:
    | "no_visual_expert"
    | "always_on_visual_expert"
    | "plugin_pruned_at_inference";
  teacher_type: "dinov3" | "metric_depth";
  unlabeled_video_hours: number;
  corruption_severity: number;
  target_hz: number;
  gpu_tier: "orin_agx_64gb" | "thor_128gb" | "rtx_6000_ada" | "h100_80gb";
}

export interface EmbodiedWaterfallMs {
  wire_and_fabric_ms: number;
  slm_router_ms: number;
  streaming_3d_update_ms: number;
  wam_backbone_ms: number;
  wam_expert_tax_ms: number;
}

export interface EmbodiedPipelineResult {
  plane: string;
  workspace_id: string;
  gpu_tier: string;
  target_hz: number;
  control_budget_ms: number;
  embodied_waterfall_ms: EmbodiedWaterfallMs;
  e2e_control_cycle_ms: number;
  achieved_control_hz: number;
  meets_control_hz: boolean;
  combined_peak_vram_gb: number;
  gpu_vram_cap_gb: number;
  fits_edge_vram: boolean;
  estimated_navhard_epdms: number;
  estimated_psnr_db: number;
  kv_reduction_pct: number;
  embodied_verdict: "PASS_EMBODIED_BUDGET" | "BREACH_CONTROL_HZ" | "BREACH_EDGE_VRAM" | string;
  dominant_bottleneck_layer: string;
  dominant_bottleneck_stage: string;
  recommended_action: string;
  disproof_condition: string;
  simulation_mode: string;
  hardware_validated: boolean;
  review_status: string;
  claims_allowed: boolean;
}

export interface EmbodiedPipelineResponse {
  result: EmbodiedPipelineResult;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export function runEmbodiedPipeline(
  body: EmbodiedPipelineRequest
): Promise<EmbodiedPipelineResponse> {
  return fetchJson<EmbodiedPipelineResponse>("/api/v1/pipeline/embodied", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// v8.0 Endpoints: Mechanistic Interpretability & Causal Microscope Studio
// ---------------------------------------------------------------------------

export type MechInterpCausalMethod =
  | "raw_neurons"
  | "unsupervised_sae"
  | "supervised_das"
  | "tpd_weight_decomp";

export interface MechInterpBenchRequest {
  layer_count: number;
  d_model: number;
  sae_expansion: number;
  l0_sparsity: number;
  steering_strength: number;
  opt_pressure_steps: number;
  causal_method: MechInterpCausalMethod;
  dark_matter_fraction: number;
}

export interface MechInterpMibComparison {
  supervised_das: number;
  tpd_weight_decomp: number;
  raw_neurons: number;
  unsupervised_sae: number;
}

export interface MechInterpBenchResult {
  sae_dict_size: number;
  sae_vram_gb: number;
  sae_inference_overhead_ms: number;
  reconstructed_variance_pct: number;
  dark_matter_bypass_pct: number;
  attribution_graph_faithfulness: number;
  mib_track2_iia: number;
  mib_comparison: MechInterpMibComparison;
  collateral_drift_score: number;
  probe_rotation_deg: number;
  frozen_probe_bal_acc: number;
  refitted_probe_bal_acc: number;
  safety_monitor_verdict: string;
  recommended_action: string;
  disproof_condition: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
  [key: string]: unknown;
}

export interface MechInterpBenchResponse {
  result: MechInterpBenchResult;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export function runMechInterpBench(
  body: MechInterpBenchRequest
): Promise<MechInterpBenchResponse> {
  return fetchJson<MechInterpBenchResponse>("/api/v1/bench/mech-interp", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// v9.0 Endpoints: Executive Pre-Flight Deployment Decision Gate & 6-Plane Scorecard
// ---------------------------------------------------------------------------

export type PreflightOverallVerdict =
  | "GO_FOR_CANARY"
  | "HOLD_FOR_CALIBRATION"
  | "BLOCK_SAFETY_OR_SLO";

export interface PreflightDecisionRequest {
  candidate_name: string;
  workspace_id: string;
  qps: number;
  prompt_tokens: number;
  slm_share_pct: number;
  mode: "colocated" | "disaggregated_xpyd";
  link_gbps: number;
  rtt_ms: number;
  rpki_enabled: boolean;
  num_views: number;
  kv_compression_mode: "full_kv" | "early_truncation" | "hybrid_selective";
  expert_mode:
    | "no_visual_expert"
    | "always_on_visual_expert"
    | "plugin_pruned_at_inference";
  target_hz: number;
  gpu_tier: "orin_agx_64gb" | "thor_128gb" | "rtx_6000_ada" | "h100_80gb";
  steering_strength: number;
  opt_pressure_steps: number;
  dark_matter_fraction: number;
}

export interface PreflightInvariant {
  name: string;
  ok: boolean;
  score_0_to_100: number;
  summary: string;
}

export interface PreflightDecisionResult {
  candidate_name: string;
  workspace_id: string;
  overall_verdict: PreflightOverallVerdict | string;
  can_launch_canary: boolean;
  passed_invariants_count: number;
  failed_invariants: string[];
  invariants: PreflightInvariant[];
  smallest_unblocking_experiment: string;
  recommended_guardrails: RolloutGuardrails;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
  [key: string]: unknown;
}

export interface PreflightDecisionResponse {
  decision: PreflightDecisionResult;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export function runPreflightDecision(
  body: PreflightDecisionRequest
): Promise<PreflightDecisionResponse> {
  return fetchJson<PreflightDecisionResponse>("/api/v1/decision/preflight", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// v10.0 Endpoints: Fault-Injection & Blast-Radius Chaos War Room
// ---------------------------------------------------------------------------

export interface ChaosScenario {
  fault_id: string;
  fault_title: string;
  primary_plane: string;
  summary: string;
}

export interface ChaosCatalogResponse {
  total_scenarios: number;
  scenarios: ChaosScenario[];
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface ChaosSimulateRequest {
  fault_id: string;
  severity: number;
  workspace_id?: string;
}

export type ChaosPlaneStatus = "IMPACTED" | "DEGRADED" | "CONTAINED";

export interface ChaosPlaneImpact {
  status: ChaosPlaneStatus | string;
  impact_pct: number;
}

export interface ChaosBaselineVsFaulted {
  ttft_delta_ms: number;
  tpot_delta_ms: number;
  cost_multiplier_x: number;
  vram_delta_gb: number;
  safety_verdict: string;
  [key: string]: unknown;
}

export interface ChaosSimulateResult {
  fault_id: string;
  fault_title: string;
  severity: number;
  primary_plane: string;
  affected_planes: string[];
  plane_impacts: Record<string, ChaosPlaneImpact>;
  baseline_vs_faulted: ChaosBaselineVsFaulted;
  blast_radius_score: number;
  watchdog_action: string;
  mttr_simulated_sec: number;
  postmortem_markdown: string;
  disproof_condition: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
  [key: string]: unknown;
}

export interface ChaosSimulateResponse {
  chaos: ChaosSimulateResult;
  receipt: ReceiptPayload;
  ledger_head: LedgerHeadSummary | string;
}

export function getChaosCatalog(): Promise<ChaosCatalogResponse> {
  return fetchJson<ChaosCatalogResponse>("/api/v1/chaos/catalog");
}

export function runChaosSimulation(
  body: ChaosSimulateRequest
): Promise<ChaosSimulateResponse> {
  return fetchJson<ChaosSimulateResponse>("/api/v1/chaos/simulate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// Community Sandbox & Shareable SHA-256 Receipt Endpoints
// ---------------------------------------------------------------------------

export interface SandboxPreset {
  preset_id: string;
  title: string;
  plain_description: string;
  category: string;
  primary_plane: string;
}

export interface SandboxPresetsResponse {
  total_presets: number;
  presets: SandboxPreset[];
  hardware_validated: boolean;
  claims_allowed: boolean;
}

export interface SandboxRunResponse {
  preset_id: string;
  title: string;
  verdict: string;
  plain_summary: string;
  key_metrics: Record<string, number | string | boolean>;
  entry_hash: string;
  receipt_id: string;
  receipt_url: string;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
}

export interface StorageBackendInfo {
  engine: string;
  postgres_url_configured: boolean;
  db_path: string;
}

export interface ShareableReceiptResponse {
  index: number;
  entry_hash: string;
  prev_hash: string;
  signature: string;
  workspace_id: string;
  created_at_utc: string;
  receipt: ReceiptPayload;
  chain_intact: boolean;
  hardware_validated: boolean;
  claims_allowed: boolean;
  review_status: string;
  summary: string;
  storage_backend?: StorageBackendInfo;
}

export function fetchSandboxPresets(): Promise<SandboxPresetsResponse> {
  return fetchJson<SandboxPresetsResponse>("/api/v1/sandbox/presets");
}

export function runSandboxPreset(
  presetId: string
): Promise<SandboxRunResponse> {
  return fetchJson<SandboxRunResponse>(
    `/api/v1/sandbox/run/${encodeURIComponent(presetId)}`,
    {
      method: "POST",
    }
  );
}

export function fetchReceiptByHash(
  hash: string
): Promise<ShareableReceiptResponse> {
  return fetchJson<ShareableReceiptResponse>(
    `/api/v1/receipts/${encodeURIComponent(hash)}`
  );
}


