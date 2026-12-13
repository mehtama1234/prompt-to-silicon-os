"""SOTA taxonomy and verified zero-GPU lab catalog loader."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from app.engines.registry import PLANE_REGISTRY


def load_catalog(data_dir: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load and normalize SOTA taxonomy topics and zero-GPU lab verification records."""
    topics: list[dict[str, Any]] = []
    slug_to_limit: dict[str, str] = {}

    for plane_key, spec in PLANE_REGISTRY.items():
        if not spec.sota_file:
            continue
        sota_path = data_dir / "sota" / spec.sota_file
        if not sota_path.exists():
            continue
        raw = json.loads(sota_path.read_text(encoding="utf-8"))
        for topic in raw.get("topics", []):
            enriched = {
                **topic,
                "plane": plane_key,
                "plane_label": spec.name,
            }
            topics.append(enriched)
            limit_val = topic.get("fundamental_limit")
            if limit_val:
                for key_field in ("id", "theme_slug"):
                    if topic.get(key_field):
                        slug_to_limit[str(topic[key_field])] = str(limit_val)

    labs: list[dict[str, Any]] = []
    for plane_key, spec in PLANE_REGISTRY.items():
        if not spec.labs_file:
            continue
        labs_path = data_dir / "labs" / spec.labs_file
        if not labs_path.exists():
            continue
        raw = json.loads(labs_path.read_text(encoding="utf-8"))
        for lab in raw.get("labs", []):
            slug = lab.get("slug") or ""
            topic_name = lab.get("topic") or lab.get("title") or slug or lab.get("lab_id", "")
            limit_val = lab.get("fundamental_limit") or slug_to_limit.get(slug, "waiting_or_movement")
            metrics = lab.get("metrics") or {}
            takeaway = lab.get("takeaway")
            if not takeaway:
                sample_metrics = ", ".join(f"{k}={v}" for k, v in list(metrics.items())[:3])
                takeaway = f"{topic_name} ({sample_metrics})" if sample_metrics else str(topic_name)

            labs.append(
                {
                    "plane": plane_key,
                    "plane_label": spec.name,
                    "lab_id": lab.get("lab_id", ""),
                    "topic": topic_name,
                    "fundamental_limit": limit_val,
                    "metrics": metrics,
                    "takeaway": takeaway,
                }
            )

    return topics, labs
