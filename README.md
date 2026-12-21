# Prompt-to-Silicon OS

> **A plain-English engineering workspace for AI systems — tracing every user request from network cable to AI chip across 6 physical layers, backed by 144 research subtopics, 36 repeatable Python math labs, and tamper-proof signed receipts.**

[![Review Status](https://img.shields.io/badge/review__status-draft__awaiting__meaning__review-9b4019)](#honest-boundaries)
[![Hardware Validation](https://img.shields.io/badge/live__cluster__validation-NOT__RUN-3a2e26)](#honest-boundaries)

## Start Here (No Prior Hardware or AI Background Required)

When you type a prompt into an AI application or run a robot camera controller, the wait time you feel does not come from one chip alone. Every request passes through **six physical layers**:

1. **Large Language Model Serving** — Reading your prompt uses the chip's math circuits heavily, while writing each output word forces the chip to re-read billions of stored numbers from chip main memory.
2. **Small Model Routing** — Sending routine requests to a smaller, compressed model and reserving large server chips for hard questions cuts serving cost by over 70%.
3. **Server-to-Server Network Links** — Copying saved conversation memory over high-speed cables between servers only beats recomputing from scratch when network switch queues stay shallow and switch pause storms do not stall the link.
4. **Live 3D Scene Updates** — Rebuilding a 3D room from live video fills chip memory until an out-of-memory crash unless the system checks render error every frame and updates only changed pixels.
5. **Robot & Self-Driving Video Control** — Robot models learn physics by predicting future video frames during training, but leaving that extra video generator active during deployment breaks strict 10-actions-per-second (100 millisecond) timing limits.
6. **Inside-the-Model Safety Checks** — A frozen detector attached to a model's internal numbers can read near zero after 150 training-pressure steps because the model rotates its internal signal by 92.4 degrees while keeping the unsafe output active.

Prompt-to-Silicon OS lets engineers test all six layers mathematically on a regular computer—without renting expensive AI servers—and signs every result into a tamper-proof hash chain.

![Six Connected Physical AI Layers — 2.5D Architectural Plate](whitepaper/assets/pts_six_layer_stack_25d.jpg)
*Full 2.5D architectural plates (6-layer physical stack, production security boundary, and pre-flight rollback loop) are embedded in [whitepaper/prompt-to-silicon-platform-whitepaper.md](whitepaper/prompt-to-silicon-platform-whitepaper.md) and `/whitepaper`.*

## Research Coverage & Verified Software Counts

| Layer / Corpus | Upstream Research Repository | Coverage |
|---|---|---|
| **Layer 1 — Large Language Model Serving** | [CMU 11-868 Large Language Model Systems](https://github.com/mehtama1234/cmu-11868-llm-systems-inference-concepts-research) | 8 core topics · 32 research subtopics · 8 Python math labs (chip math vs. memory read speed, fixed 16-word memory pages, split prompt-reading and word-writing server pools, fast attention tiling, multi-expert network traffic) |
| **Layer 2 — Small Models & Cost Routing** | [Small Language Models & Production Serving](https://github.com/mehtama1234/small-language-models-production-serving-concepts-research) | 8 core topics · 32 research subtopics · 8 Python math labs (confidence-checked prompt routing, draft-and-verify multi-word decoding, 4-bit weight compression, single-card memory budgets, dedicated vs. pay-per-word break-even) |
| **Layer 3 — Computer Networking & AI Server Links** | [Stanford CS144 Computer Networking](https://github.com/mehtama1234/stanford-cs144-computer-networking-concepts-research) | 8 core topics · 32 research subtopics · 8 Python math labs (direct server-to-server memory copy vs. local recompute, early queue marking vs. full switch buffers, bandwidth sharing fairness, cryptographic route origin verification) |
| **Layer 6 — Inside-the-Model Safety & Causal Testing** | [Unified Mechanistic Interpretability](https://github.com/mehtama1234/mechanistic-interpretability-unified-concepts-research) | 12 core topics · 48 research subtopics · 12 Python math labs (causal evidence ladder, circuit backup behavior, overlapping feature separation, causal feature localization, 92.44-degree detector rotation under training pressure, delayed generalization) |

**Verified Software Totals:**
- **36 core topics** and **144 research subtopics** (each with a plain-English core question, research problem, solution approaches, and open gap)
- **36/36 Python math labs** passing with deterministic outputs
- **6 pluggable simulation engines** (`llm`, `slm`, `fabric`, `streaming_3d`, `wam_mot`, `mech_interp`) backed by a durable SQLite linked-hash ledger
- **30/30 backend automated tests** passing (`pytest`)
- **22/22 browser end-to-end tests** passing across desktop (`1440x900`) and mobile (`390x844`) layouts (`Playwright`)

## The 11 Interactive Workspace Sheets

1. **Sheet 01 (`/`) — System Overview:** Interactive assembled and separated 5-layer stack diagram, three permanent engineering rules, and explicit unrun live-hardware status cards.
2. **Sheet 02 (`/bench`) — Live 5-Layer Engineering Calculator:** Parameter sliders wired to the backend API (`POST /api/v1/bench/{llm,slm,fabric,streaming-3d,wam-mot}`), vector charts, explicit disproof conditions, and a signed receipt per run.
3. **Sheet 03 (`/sota`) — 144-Subtopic Research Atlas:** Filter all 144 research subtopics by layer, fundamental physical limit, or free-text search (plus `⌘K` quick-jump).
4. **Sheet 04 (`/evidence`) — Provenance, 36 Labs & Receipt Vault:** Inspect all 36 Python math lab results, verify the intact linked-hash ledger, test 1-byte tamper detection, download the JSON audit bundle, and record human Meaning Review decisions (`Accept / Revise / Reject`).
5. **Sheet 05 (`/deck`) — 10-Slide Executive Briefing Deck:** Zero-prior-knowledge 10-slide interactive presentation covering all 6 layers, signed receipts, release gating, and honest hardware boundaries, with inline vector charts, keyboard arrow navigation, and full 10-slide print support.
6. **Sheet 06 (`/pipeline`) — End-to-End Request Waterfall & Cluster Calibration:** Coupled multi-layer wait-time breakdowns (including the 5-layer robot and 3D scene mode) plus predicted-vs-measured calibration using manual entries or real server metric files (`POST /api/v1/telemetry/ingest`).
7. **Sheet 07 (`/optimizer`) — Cost-vs-Wait Frontier & Side-by-Side Comparison:** Sweeps 24 architecture candidates on a cost-versus-first-word-wait chart (`POST /api/v1/optimizer/pareto`) and compares Candidate A against Candidate B with a signed diff receipt (`POST /api/v1/optimizer/compare`).
8. **Sheet 08 (`/rollout`) — Staged Rollout, Limit Monitor & Auto-Rollback:** Four-stage traffic progression (`0% Shadow -> 5% Canary -> 25% Regional -> 100% Fleet`), automatic rollback when wait time or network drop limits break, manual emergency stop, and exportable Markdown/JSON rollout reports (`POST /api/v1/rollouts/*`).
9. **Sheet 09 (`/mech-interp`) — Inside-the-Model Safety & Causal Analysis:** Interactive controls for overlapping feature separation, causal localization benchmarks, the 92.44-degree detector rotation test under training pressure, and signed safety receipts (`POST /api/v1/bench/mech-interp`).
10. **Sheet 10 (`/decision`) — Pre-Flight Release Gate & 6-Layer Scorecard:** Evaluates 5 mandatory release invariants (serving wait limit, server network queue, 3D and robot budget, safety detector drift, and receipt chain integrity), locks rollout launch on any failure (`POST /api/v1/decision/preflight`), and exports offline executive summaries (`scripts/export_executive_dossier.py`).
11. **Sheet 11 (`/chaos`) — Fault-Injection & Impact Testing:** Simulates 6 production failures (switch pause storm, chip memory error slowdown, small-model router failure, 3D scene memory leak, unpruned robot deployment, and safety detector evasion), plots cross-layer impact, triggers automated failover or rollback, and generates a downloadable incident report (`POST /api/v1/chaos/simulate`).

## Platform Documentation & Operations

- **Platform Vision & Architecture:** [`vision/PLATFORM-VISION.md`](vision/PLATFORM-VISION.md)
- **Production Readiness & Growth Capacity Matrix:** [`vision/PRODUCTION-READINESS-MATRIX.md`](vision/PRODUCTION-READINESS-MATRIX.md)
- **Cluster Calibration & Live-Hardware Runbook:** [`docs/CLUSTER-CALIBRATION-RUNBOOK.md`](docs/CLUSTER-CALIBRATION-RUNBOOK.md)
- **Modular Backend Layout:** `backend/app/core/{config,auth,observability}.py`, `backend/app/storage/ledger_store.py` (durable SQLite linked-hash store), `backend/app/engines/{registry,serving,pipeline,optimizer,rollout,calibration,trace_adapters,audit}.py`, and `backend/app/routers/{health,catalog,bench,optimizer,rollout,governance}.py`.
- **Offline Receipt Verification & Metric Shipping CLIs:**
  ```bash
  python3 scripts/verify_receipts.py --bundle audit-bundle.json
  python3 scripts/ship_telemetry.py --input metrics.prom --predicted-ttft 180 --predicted-tpot 18 --dry-run
  ```
- **Container & Cluster Deployment Files:**
  - `deploy/docker-compose.prod.yml` (persistent SQLite volume, token-protected writes via `PTS_AUTH_MODE=token`, metric scraping via `deploy/prometheus.yml`)
  - `deploy/k8s/deployment.yaml` (non-root backend and frontend deployments, `/api/v1/health/live` and `/ready` health checks, automatic replica scaling)
  - `.github/workflows/release.yml` (manual container image publishing)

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
The FastAPI backend stays isolated on the internal Docker network; only the non-root Next.js frontend binds port `3000`.

### 4. Verification & Automated Tests
```bash
# 30/30 backend tests: determinism, 144-subtopic API, 36-lab API, SQLite persistence, auth, and 1-byte tamper detection
pytest backend/tests/test_api.py -v

# Frontend typecheck, production build, and 22/22 Playwright desktop + mobile browser tests across all 11 sheets
cd frontend
npx tsc --noEmit
npm run build
npx playwright test
```

## Honest Boundaries

- Every simulation output, research summary, and Python lab metric carries `review_status: "draft_awaiting_meaning_review"`, `claims_allowed: false`, and `hardware_validated: false`.
- Repeatable math simulations verify internal consistency and cause-and-effect tradeoffs; they do **not** replace live AI server chip counters, live network switch packet captures, or independent human Meaning Review, all of which remain explicitly marked `NOT_RUN`.
