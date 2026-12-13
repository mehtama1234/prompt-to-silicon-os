# Prompt-to-Silicon OS — Platform Vision & Architecture

> **Status:** `draft_awaiting_meaning_review` · `claims_allowed: false` · `hardware_validated: false`

## 1. The Problem: Three Silos Controlling One Physical Prompt

Every interactive AI prompt traverses five tightly coupled physical layers:

```
Client Wire (TCP/QUIC/TLS & AQM)
  → Cascade & Prefix Router (RouteLLM SLM/LLM + Radix KV Tree)
    → Disaggregated Serving Pool (xPyD Prefill/Decode GPUs + EAGLE-3)
      → AI Fabric & KV Pool (RoCEv2/RDMA Transfer + L4S Queue Control)
        → Silicon Roofline (HBM3 Bandwidth, SRAM Tiling, AWQ INT4/FP4)
```

Today, teams optimize these layers in isolation:
- Inference engineers tune GPU batching and quantization without seeing switch bufferbloat or client transport stalls.
- Product ML engineers deploy SLM/LLM cascades without a formal VRAM, SLO, or dedicated-vs-serverless breakeven contract.
- Fabric engineers tune RoCEv2 and BGP/RPKI without modeling when cross-node RDMA KV transfer actually beats local prefill recompute.

## 2. The Product Promise

**Prompt-to-Silicon OS** is the **modular, auditable evidence and decision operating system** for AI serving architecture. It connects:

1. **Frozen Workload & Hardware Spec** — QPS, prompt length, KV hit rate, SLM share, quantization, link speed, and SLO targets.
2. **Coupled 3-Plane Pre-Deployment Prediction** — Pure-Python deterministic Zero-GPU models (pluggable via `PLANE_REGISTRY`) that calculate end-to-end 5-stage latency waterfalls, cost per million good tokens, dominant bottleneck layer, and explicit disproof conditions.
3. **Predicted-vs-Observed Cluster Calibration** — Structured ingestion of real cluster telemetry (`vllm_trace`, `sglang_trace`, `dcgm_nic_trace`, or `synthetic_replay`) to measure signed residuals and diagnose model drift.
4. **Tamper-Evident Cryptographic Provenance** — Durable SQLite WAL (Postgres-ready) append-only hash chain (`prev_hash → entry_hash`), HMAC-SHA256 signed Decision Receipts, downloadable JSON audit bundles, and a standalone zero-dependency offline verifier (`scripts/verify_receipts.py`).
5. **Governed Human Meaning Review** — Explicit `Accept / Revise / Reject` review ledger separating simulated drafts (`claims_allowed: false`) from reviewed engineering decisions.

## 3. Epistemic Discipline (Always Enforced)

- **Simulation ≠ Silicon:** Zero-GPU models prove mathematical consistency and causal tradeoffs; they never substitute for live GPU/NIC cluster traces.
- **Integrity ≠ Truth:** A valid SHA-256 hash chain proves a receipt was not altered after creation; it does not prove the underlying hardware assumptions hold on a new cluster.
- **Software Readiness ≠ Field Readiness:** Passing unit tests, Docker builds, and Playwright E2E proves software reliability; live H100/B200 telemetry and 400GbE RoCEv2 traces remain explicitly marked `NOT_RUN` until operator-owned traces are ingested and independently reviewed.
