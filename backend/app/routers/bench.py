"""Deterministic benchmark and coupled end-to-end pipeline simulation endpoints."""

from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.auth import require_write_auth
from app.engines.pipeline import simulate_embodied_pipeline, simulate_end_to_end_pipeline
from app.engines.registry import get_plane
from app.state import AppState, get_app_state

router = APIRouter(prefix="/api/v1", tags=["bench"])


class LLMBenchRequest(BaseModel):
    qps: float = Field(12.0, gt=0.0, le=10000.0)
    prompt_tokens: int = Field(2048, ge=16, le=262144)
    kv_hit_rate: float = Field(0.5, ge=0.0, le=1.0)
    mode: Literal["colocated", "disaggregated_xpyd"] = "disaggregated_xpyd"
    batch_size: int = Field(32, ge=1, le=2048)
    tp_size: int = Field(4, ge=1, le=64)


class SLMBenchRequest(BaseModel):
    slm_share_pct: float = Field(70.0, ge=0.0, le=100.0)
    qps: float = Field(25.0, gt=0.0, le=100000.0)
    quant_bits: Literal[4, 8, 16] = 4
    eagle_alpha: float = Field(0.75, ge=0.0, lt=1.0)
    device_tier: Literal["phone_8gb", "laptop_16gb", "gpu_24gb", "h100_80gb"] = "gpu_24gb"


class FabricBenchRequest(BaseModel):
    link_gbps: float = Field(400.0, gt=0.0, le=3200.0)
    buffer_bdp: float = Field(2.0, ge=0.1, le=50.0)
    rtt_ms: float = Field(0.5, gt=0.0, le=500.0)
    kv_gb: float = Field(4.0, gt=0.0, le=512.0)
    cheater_beta: float = Field(0.85, ge=0.1, le=0.99)
    rpki_enabled: bool = True


class Streaming3DBenchRequest(BaseModel):
    num_views: int = Field(256, ge=1, le=2000)
    chunk_size: int = Field(8, ge=1, le=64)
    kv_compression_mode: Literal[
        "full_kv", "early_truncation", "hybrid_selective"
    ] = "hybrid_selective"
    render_compare_enabled: bool = True
    pose_mode: Literal[
        "unposed_uncalibrated", "unposed_calibrated", "posed_calibrated"
    ] = "unposed_uncalibrated"
    gpu_vram_gb: float = Field(48.0, gt=0.0, le=512.0)


class WamMotBenchRequest(BaseModel):
    expert_mode: Literal[
        "no_visual_expert",
        "always_on_visual_expert",
        "plugin_pruned_at_inference",
    ] = "plugin_pruned_at_inference"
    teacher_type: Literal["dinov3", "metric_depth"] = "dinov3"
    unlabeled_video_hours: int = Field(1000, ge=0, le=10000)
    corruption_severity: float = Field(0.0, ge=0.0, le=1.0)
    target_hz: float = Field(10.0, gt=0.0, le=120.0)
    gpu_tier: Literal[
        "orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"
    ] = "orin_agx_64gb"


class MechInterpBenchRequest(BaseModel):
    layer_count: int = Field(32, ge=1, le=256)
    d_model: int = Field(4096, ge=16, le=32768)
    sae_expansion: int = Field(16, ge=1, le=128)
    l0_sparsity: int = Field(64, ge=1, le=4096)
    steering_strength: float = Field(1.0, ge=0.0, le=20.0)
    opt_pressure_steps: int = Field(0, ge=0, le=1000)
    causal_method: Literal[
        "raw_neurons",
        "unsupervised_sae",
        "supervised_das",
        "tpd_weight_decomp",
    ] = "supervised_das"
    dark_matter_fraction: float = Field(0.05, ge=0.0, le=1.0)


class PipelineSimulateRequest(BaseModel):
    qps: float = Field(20.0, gt=0.0, le=100000.0)
    prompt_tokens: int = Field(2048, ge=16, le=262144)
    kv_hit_rate: float = Field(0.5, ge=0.0, le=1.0)
    mode: Literal["colocated", "disaggregated_xpyd"] = "disaggregated_xpyd"
    slm_share_pct: float = Field(70.0, ge=0.0, le=100.0)
    quant_bits: Literal[4, 8, 16] = 4
    eagle_alpha: float = Field(0.75, ge=0.0, lt=1.0)
    link_gbps: float = Field(400.0, gt=0.0, le=3200.0)
    buffer_bdp: float = Field(2.0, ge=0.1, le=50.0)
    rtt_ms: float = Field(0.5, gt=0.0, le=500.0)
    kv_gb: float = Field(4.0, gt=0.0, le=512.0)
    rpki_enabled: bool = True
    slo_ttft_ms: float = Field(400.0, gt=0.0, le=60000.0)
    slo_tpot_ms: float = Field(35.0, gt=0.0, le=5000.0)


class EmbodiedPipelineRequest(BaseModel):
    workspace_id: str = Field("default", min_length=1, max_length=64)
    qps: float = Field(10.0, gt=0.0, le=100000.0)
    prompt_tokens: int = Field(1024, ge=16, le=262144)
    slm_share_pct: float = Field(80.0, ge=0.0, le=100.0)
    link_gbps: float = Field(400.0, gt=0.0, le=3200.0)
    rtt_ms: float = Field(0.5, gt=0.0, le=500.0)
    num_views: int = Field(256, ge=1, le=2000)
    kv_compression_mode: Literal[
        "full_kv", "early_truncation", "hybrid_selective"
    ] = "hybrid_selective"
    render_compare_enabled: bool = True
    expert_mode: Literal[
        "no_visual_expert",
        "always_on_visual_expert",
        "plugin_pruned_at_inference",
    ] = "plugin_pruned_at_inference"
    teacher_type: Literal["dinov3", "metric_depth"] = "dinov3"
    unlabeled_video_hours: int = Field(1000, ge=0, le=10000)
    corruption_severity: float = Field(0.0, ge=0.0, le=1.0)
    target_hz: float = Field(10.0, gt=0.0, le=120.0)
    gpu_tier: Literal[
        "orin_agx_64gb", "thor_128gb", "rtx_6000_ada", "h100_80gb"
    ] = "thor_128gb"


def _ledger_head_summary(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "index": entry["index"],
        "entry_hash": entry["entry_hash"],
        "prev_hash": entry["prev_hash"],
    }


def _run_plane_bench(plane_id: str, inputs: dict[str, Any], state: AppState) -> dict[str, Any]:
    spec = get_plane(plane_id)
    result = spec.simulator_fn(**inputs)
    entry = state.ledger.append(plane_id, inputs, result)
    state.metrics.inc_bench_run(plane_id)
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.post("/bench/llm", dependencies=[Depends(require_write_auth)])
def bench_llm(
    payload: LLMBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("llm", payload.model_dump(), state)


@router.post("/bench/slm", dependencies=[Depends(require_write_auth)])
def bench_slm(
    payload: SLMBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("slm", payload.model_dump(), state)


@router.post("/bench/fabric", dependencies=[Depends(require_write_auth)])
def bench_fabric(
    payload: FabricBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("fabric", payload.model_dump(), state)


@router.post("/bench/streaming-3d", dependencies=[Depends(require_write_auth)])
def bench_streaming_3d(
    payload: Streaming3DBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("streaming_3d", payload.model_dump(), state)


@router.post("/bench/wam-mot", dependencies=[Depends(require_write_auth)])
def bench_wam_mot(
    payload: WamMotBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("wam_mot", payload.model_dump(), state)


@router.post("/bench/mech-interp", dependencies=[Depends(require_write_auth)])
def bench_mech_interp(
    payload: MechInterpBenchRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    return _run_plane_bench("mech_interp", payload.model_dump(), state)


@router.post("/pipeline/simulate", dependencies=[Depends(require_write_auth)])
def pipeline_simulate(
    payload: PipelineSimulateRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    inputs = payload.model_dump()
    result = simulate_end_to_end_pipeline(**inputs)
    entry = state.ledger.append("pipeline", inputs, result)
    state.metrics.inc_pipeline_run()
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }


@router.post("/pipeline/embodied", dependencies=[Depends(require_write_auth)])
def pipeline_embodied(
    payload: EmbodiedPipelineRequest,
    state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    inputs = payload.model_dump()
    result = simulate_embodied_pipeline(**inputs)
    entry = state.ledger.append(
        "embodied_5plane",
        inputs,
        result,
        workspace_id=payload.workspace_id,
    )
    state.metrics.inc_pipeline_run()
    return {
        "result": result,
        "receipt": entry["receipt"],
        "ledger_head": _ledger_head_summary(entry),
    }
