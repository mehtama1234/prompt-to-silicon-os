# Prompt-to-Silicon OS

> **An architectural drafting bench for AI systems — tracing every prompt from client wire to GPU silicon with deterministic Zero-GPU simulations, 96 verified SOTA subtopics, 24 lab engines, and tamper-evident SHA-256 receipts.**

[![Epistemic Status](https://img.shields.io/badge/review__status-draft__awaiting__meaning__review-9b4019)](#epistemic-boundaries)
[![Hardware Validation](https://img.shields.io/badge/live__cluster__validation-NOT__RUN-3a2e26)](#epistemic-boundaries)

## What Prompt-to-Silicon OS Unites

Prompt-to-Silicon OS brings three interconnected research corpora into one Sense-to-Silicon (`/s2s`) operating bench:

| Plane | Upstream Course & Research Corpus | Coverage |
|---|---|---|
| **Plane 1 — LLM Systems & Inference** | [CMU 11-868 LLM Systems & Inference](https://github.com/mehtama1234/cmu-11868-llm-systems-inference-concepts-research) | 8 topics · 32 SOTA subtopics · 8 Zero-GPU labs (Roofline, PagedAttention, Prefill–Decode `xPyD`, FlashAttention, MoE All-to-All) |
| **Plane 2 — SLMs & Production Serving** | [Small Language Models & Production Serving](https://github.com/mehtama1234/small-language-models-production-serving-concepts-research) | 8 topics · 32 SOTA subtopics · 8 Zero-GPU labs (RouteLLM Cascades, EAGLE-3 Speculative Decoding, AWQ/INT4/FP4 Quantization, Edge VRAM Budgets) |
| **Plane 3 — Computer Networking & AI Fabrics** | [Stanford CS144 Computer Networking](https://github.com/mehtama1234/stanford-cs144-computer-networking-concepts-research) | 8 topics · 32 SOTA subtopics · 8 Zero-GPU labs (RoCEv2/RDMA KV Transfer vs Recompute, Bufferbloat & L4S/AQM, AIMD Fairness, RPKI Routing Security) |
| **Plane 4 — Mechanistic Interpretability & Safety** | [Unified Mechanistic Interpretability](https://github.com/mehtama1234/mechanistic-interpretability-unified-concepts-research) | 12 topics · 48 SOTA subtopics · 12 Zero-GPU labs (Evidence Ladder, IOI Self-Repair, 120° Superposition & SAEs, Transcoders & Attribution Graphs, `92.44°` Probe Rotation, Fourier Grokking, Patchscopes, SPD/tPD & MIB) |

**Total:** 36 core topics, **144 SOTA subtopics** (each with *Core Why Question*, *Research Problem*, *Solution Approaches*, and *Open Gap*), **36 verified Zero-GPU labs**, and **6 pluggable simulation planes** (`llm`, `slm`, `fabric`, `streaming_3d`, `wam_mot`, `mech_interp`) backed by a durable SQLite WAL SHA-256 hash-chained audit ledger.

## Architectural Sheets (11 Sheets)

1. **Sheet 01 (`/`) — The Prompt-to-Silicon Bench:** Interactive **Exploded / Assembled** 5-layer vector stack diagram (`Wire → Router → Disaggregated GPUs → RDMA KV Pool → Silicon Roofline`), `Always · 01..03` invariants, and `GHOSTS` live-hardware honesty cards.
2. **Sheet 02 (`/bench`) — Live 5-Plane Engineering Bench:** Interactive parameter sliders wired to FastAPI (`POST /api/v1/bench/{llm,slm,fabric,streaming-3d,wam-mot}`), inline vector charts, explicit disproof conditions, and deterministic SHA-256 receipts per run.
3. **Sheet 03 (`/sota`) — 144-Subtopic SOTA Atlas:** Filterable by Plane, Fundamental Limit, or free-text search (plus `⌘K` global quick-jump palette).
4. **Sheet 04 (`/evidence`) — Provenance, 36 Labs & Audit Vault:** All 36 Zero-GPU lab results, durable SQLite WAL hash-chained audit ledger, `Verify intact chain`, `Simulate 1-byte tamper`, downloadable JSON Audit Bundle, and Human Meaning Review gate (`Accept / Revise / Reject`).
5. **Sheet 05 (`/deck`) — Executive Architecture Deck:** Printable 6-sheet technical briefing.
6. **Sheet 06 (`/pipeline`) — Unified End-to-End Pipeline & Telemetry Calibration:** Coupled 3-plane & 5-plane Embodied Physical-AI latency waterfalls + Bounded Decision Receipt + Predicted-vs-Observed calibration supporting manual metrics and raw Prometheus/vLLM or SGLang JSON traces (`POST /api/v1/telemetry/ingest`).
7. **Sheet 07 (`/optimizer`) — Counterfactual Diff & Pareto Frontier Studio:** Live 24-candidate Cost-vs-TTFT SVG Pareto frontier sweep (`POST /api/v1/optimizer/pareto`) + side-by-side Candidate A vs Candidate B Counterfactual Diff with SHA-256 Diff Receipt and smallest physical experiment recommendation (`POST /api/v1/optimizer/compare`).
8. **Sheet 08 (`/rollout`) — Fleet Rollout, SLO Watchdog & Rollback Studio:** 4-stage canary progression (`0% Shadow → 5% Canary → 25% Regional → 100% Fleet`), deterministic SLO/RDMA watchdog with automatic rollback & follow-up evidence tasks, manual kill-switch, and exportable Markdown/JSON Evidence Passports (`POST /api/v1/rollouts/*`).
9. **Sheet 09 (`/mech-interp`) — Mechanistic Interpretability & Causal Microscope Studio:** Interactive SAE superposition, MIB Track 2 causal variable localization (`DAS` vs `Raw Neurons` vs `SAE` vs `tPD`), `92.44°` probe nullspace rotation dial under optimization pressure, attribution-graph faithfulness vs dark-matter bypass, and SHA-256 receipt (`POST /api/v1/bench/mech-interp`).
10. **Sheet 10 (`/decision`) — Executive Pre-Flight Decision Gate & 6-Plane Scorecard:** Unified 5-invariant deployment gate (`Serving SLO`, `AI Fabric`, `Edge & WAM`, `Mech Safety`, `Audit & Governance`) with 5-axis radar SVG, SHA-256 Pre-Flight Receipt (`POST /api/v1/decision/preflight`), 1-click governed canary launch into `/rollout`, and offline dossier CLI (`scripts/export_executive_dossier.py`).
11. **Sheet 11 (`/chaos`) — Fault-Injection & Blast-Radius War Room:** 6 canonical production fault scenarios (`roce_pfc_pause_storm`, `gpu_hbm_ecc_throttle`, `slm_router_collapse`, `recosplat_kv_memory_leak`, `drivemot_unpruned_deploy`, `probe_monitor_nullspace_evasion`), live 6-plane blast-radius SVG, automated watchdog failover/rollback action, downloadable blameless Post-Mortem Passport (`POST /api/v1/chaos/simulate`), and concurrent load-test CLI (`scripts/load_test.py`).

## Platform Vision & Production Architecture

- **Vision & Epistemic Contract:** [`vision/PLATFORM-VISION.md`](vision/PLATFORM-VISION.md)
- **Production Readiness & Scalability Matrix:** [`vision/PRODUCTION-READINESS-MATRIX.md`](vision/PRODUCTION-READINESS-MATRIX.md)
- **Modular Backend:** `backend/app/core/{config,auth,observability}.py`, `backend/app/storage/ledger_store.py` (SQLite WAL durable store), `backend/app/engines/{registry,serving,pipeline,optimizer,rollout,calibration,trace_adapters,audit}.py`, and `backend/app/routers/{health,catalog,bench,optimizer,rollout,governance}.py`.
- **Offline Receipt Verification & Edge Telemetry CLIs:**
  ```bash
  python3 scripts/verify_receipts.py --bundle audit-bundle.json
  python3 scripts/ship_telemetry.py --input metrics.prom --predicted-ttft 180 --predicted-tpot 18 --dry-run
  ```
- **Production Stack & Kubernetes:**
  - `deploy/docker-compose.prod.yml` (persistent SQLite WAL volume, `PTS_AUTH_MODE=token`, Prometheus `/metrics` scraping via `deploy/prometheus.yml`)
  - `deploy/k8s/deployment.yaml` (non-root backend & frontend Deployments, `/api/v1/health/live` & `/ready` probes, HorizontalPodAutoscaler)
  - `.github/workflows/release.yml` (manual GHCR container image publishing)

## Quickstart (Local Development)

### 1. Start the FastAPI Backend (`:8100`)
```bash
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8100
```

### 2. Start the Next.js 15 Frontend (`:3000`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`. Same-origin `/api/v1/*` requests proxy automatically to `PTS_BACKEND_URL` (default `http://127.0.0.1:8100`).

### 3. Production Docker Compose
```bash
docker compose up --build
```
The FastAPI backend is isolated on the `internal` Docker network; only the non-root Next.js frontend binds port `3000`.

### 4. Verification & E2E Tests
```bash
# Backend determinism, 96-subtopic API, 24-lab API, SQLite persistence, auth, and 1-byte tamper tests
pytest backend/tests/test_api.py -v

# Frontend typecheck, production build, and Playwright desktop + mobile E2E across all 6 sheets
cd frontend
npx tsc --noEmit
npm run build
npx playwright test
```

## Epistemic Boundaries

- All simulation outputs, SOTA syntheses, and Zero-GPU lab metrics carry `review_status: "draft_awaiting_meaning_review"`, `claims_allowed: false`, and `hardware_validated: false`.
- Deterministic Zero-GPU analytical models prove internal mathematical consistency and causal tradeoffs; they are **not** a substitute for live H100/B200 GPU telemetry, 400GbE RoCEv2 NIC traces, or independent human Meaning Review, all of which remain explicitly marked `NOT_RUN`.
