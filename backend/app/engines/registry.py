"""Pluggable simulation plane registry for Prompt-to-Silicon OS."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from app.engines.serving import (
    simulate_ai_fabric,
    simulate_llm_inference,
    simulate_slm_serving,
)
from app.engines.mech_interp import simulate_mech_interp
from app.engines.streaming_3d import simulate_streaming_3d
from app.engines.wam_mot import simulate_wam_mot


@dataclass(frozen=True)
class PlaneSpec:
    """Metadata and callable registration for a deterministic simulation plane."""

    id: str
    name: str
    course: str
    simulator_fn: Callable[..., dict[str, Any]]
    fundamental_limits: tuple[str, ...]
    sota_file: str | None = None
    labs_file: str | None = None
    description: str = ""

    def to_metadata(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "course": self.course,
            "fundamental_limits": list(self.fundamental_limits),
            "sota_file": self.sota_file,
            "labs_file": self.labs_file,
            "description": self.description,
        }


PLANE_REGISTRY: dict[str, PlaneSpec] = {}


def register_plane(spec: PlaneSpec) -> PlaneSpec:
    """Register or replace a simulation plane in the global plane registry."""
    PLANE_REGISTRY[spec.id] = spec
    return spec


def get_plane(plane_id: str) -> PlaneSpec:
    if plane_id not in PLANE_REGISTRY:
        raise KeyError(f"Unknown plane {plane_id!r}. Registered planes: {sorted(PLANE_REGISTRY)}")
    return PLANE_REGISTRY[plane_id]


def list_planes() -> list[dict[str, Any]]:
    return [spec.to_metadata() for spec in PLANE_REGISTRY.values()]


# Register the three core first-principles planes
register_plane(
    PlaneSpec(
        id="llm",
        name="LLM Inference",
        course="Stanford CS336 / Systems for LLM Serving",
        simulator_fn=simulate_llm_inference,
        fundamental_limits=(
            "waiting_or_movement",
            "boundary_constraint",
            "information",
        ),
        sota_file="llm-inference.json",
        labs_file="llm-inference-labs.json",
        description="H100 roofline, PagedAttention KV fragmentation, disaggregated xPyD, and SLO goodput.",
    )
)

register_plane(
    PlaneSpec(
        id="slm",
        name="SLM Serving",
        course="Small Language Models & Edge Serving",
        simulator_fn=simulate_slm_serving,
        fundamental_limits=(
            "information",
            "waiting_or_movement",
            "incentive_or_proxy_gap",
        ),
        sota_file="slm-serving.json",
        labs_file="slm-serving-labs.json",
        description="RouteLLM cascade economics, EAGLE-3 speculative decoding, quantization, and VRAM fit.",
    )
)

register_plane(
    PlaneSpec(
        id="fabric",
        name="AI Networking & Fabrics",
        course="MIT 6.829 / Stanford CS244 AI Fabrics",
        simulator_fn=simulate_ai_fabric,
        fundamental_limits=(
            "waiting_or_movement",
            "feedback_or_delay",
            "incentive_or_proxy_gap",
        ),
        sota_file="networking-fabrics.json",
        labs_file="networking-fabrics-labs.json",
        description="RoCEv2 KV transfer vs recompute crossover, L4S vs bufferbloat, AIMD fairness, and RPKI ROV.",
    )
)

register_plane(
    PlaneSpec(
        id="streaming_3d",
        name="Streaming 3D & KV Compression (ReCoSplat)",
        course="Online Feed-Forward 3D Gaussian Splatting (arXiv:2603.09968)",
        simulator_fn=simulate_streaming_3d,
        fundamental_limits=(
            "waiting_or_movement",
            "feedback_or_delay",
            "boundary_constraint",
        ),
        sota_file=None,
        labs_file=None,
        description="Causal anytime online 3D Gaussian Splatting with Render-and-Compare conditioning and Hybrid KV-Cache Compression (>90% KV reduction on 100+ views, <12 GiB at 600 views).",
    )
)

register_plane(
    PlaneSpec(
        id="wam_mot",
        name="WAM MoT & Expert Pruning (DriveMoT)",
        course="Driving World Action Modeling with Plug-in Visual Experts (arXiv:2612.12541)",
        simulator_fn=simulate_wam_mot,
        fundamental_limits=(
            "waiting_or_movement",
            "information",
            "sample_support",
        ),
        sota_file=None,
        labs_file=None,
        description="Mixture-of-Transformers (MoT) driving world action model with training-only plug-in visual experts (DINOv3 / metric depth) pruned at inference for 0 ms planning latency tax and 41.0 -> 43.9 NAVSIM navhard EPDMS scaling.",
    )
)

register_plane(
    PlaneSpec(
        id="mech_interp",
        name="Mechanistic Interpretability & Safety Monitors",
        course="Mechanistic Interpretability Unified (Barez et al. 2026 / MIB / Anthropic / tPD)",
        simulator_fn=simulate_mech_interp,
        fundamental_limits=(
            "information",
            "boundary_constraint",
            "incentive_or_proxy_gap",
            "feedback_or_delay",
        ),
        sota_file="mech-interp.json",
        labs_file="mech-interp-labs.json",
        description="SAE superposition sizing, dark-matter attribution-graph faithfulness, MIB Track 2 causal localization (raw neurons vs SAE vs DAS vs tPD), steering collateral drift, and optimization-pressure probe rotation.",
    )
)
