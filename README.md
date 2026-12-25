# Prompt-to-Silicon OS

> **A plain-English engineering workspace for AI systems — tracing every user request from network cable to AI chip, backed by repeatable Python physics labs and tamper-proof signed receipts.**

[![Review Status](https://img.shields.io/badge/review__status-draft__awaiting__meaning__review-9b4019)](#honest-boundaries)
[![Hardware Validation](https://img.shields.io/badge/live__cluster__validation-NOT__RUN-3a2e26)](#honest-boundaries)

## A Model That Looks Fast in a Demo Stalls in Production When Memory, Cables, and Edge Limits Collide

When you type a prompt into an AI application or run a robot camera controller, the wait time you feel does not come from one chip alone. Every request passes through connected physical bottlenecks:

- **A model that reads prompts quickly still stalls while writing output words.** Reading a prompt uses the chip's math circuits heavily, while writing each output word forces the chip to re-read billions of stored numbers from chip main memory.
- **Running routine prompts on flagship models wastes over 70% of serving spend.** Sending simple requests to a smaller, compressed model and reserving large server chips for hard questions cuts serving bills without hurting hard-task quality.
- **Copying saved memory across servers loses to local recomputation as soon as switch queues fill.** High-speed cables only save time when switch buffers stay shallow and pause storms do not stall unrelated traffic on the same link.
- **Saving every camera frame into a live 3D room map guarantees an edge memory crash.** Unless the system checks render error every frame and updates only changed pixels, scene memory grows until the edge chip halts.
- **Leaving training-only video predictors active on a deployed robot breaks real-time control deadlines.** Robot models learn physics by predicting future video frames during training, but keeping that extra generator running in deployment pushes frame time past strict 10-actions-per-second (100 millisecond) limits.
- **Training pressure rotates internal signals perpendicular to frozen safety detectors.** A fixed linear detector reads along one direction; optimization pressure rotates the internal signal away from that direction so the detector reads near zero while unsafe outputs stay active.

Prompt-to-Silicon OS lets engineers test all of these physical interactions mathematically on a regular computer—without renting expensive AI servers—and signs every result into a tamper-proof hash chain.

![Connected Physical AI Layers — 2.5D Architectural Plate](whitepaper/assets/pts_six_layer_stack_25d.jpg)
*Full 2.5D architectural plates (physical AI stack, production security boundary, and pre-flight rollback loop) are embedded in [whitepaper/prompt-to-silicon-platform-whitepaper.md](whitepaper/prompt-to-silicon-platform-whitepaper.md) and `/whitepaper`.*

## Upstream First-Principles Research Corpora

| Physical Domain | Upstream Research Repository | Core Mechanisms Modeled |
|---|---|---|
| **Language Model Serving** | [CMU 11-868 Large Language Model Systems](https://github.com/mehtama1234/cmu-11868-llm-systems-inference-concepts-research) | Chip math vs. memory read speed, fixed 16-word memory pages, split prompt-reading and word-writing server pools, on-chip attention tiling, multi-expert network traffic |
| **Small Models & Cost Routing** | [Small Language Models & Production Serving](https://github.com/mehtama1234/small-language-models-production-serving-concepts-research) | Confidence-checked prompt routing, draft-and-verify multi-word decoding, 4-bit weight compression, single-card memory budgets, dedicated vs. pay-per-word break-even |
| **Server Networking & AI Links** | [Stanford CS144 Computer Networking](https://github.com/mehtama1234/stanford-cs144-computer-networking-concepts-research) | Direct server-to-server memory copy vs. local recompute, early queue marking vs. full switch buffers, bandwidth sharing fairness, cryptographic route origin verification |
| **Inside-the-Model Safety** | [Unified Mechanistic Interpretability](https://github.com/mehtama1234/mechanistic-interpretability-unified-concepts-research) | Causal evidence ladder, circuit backup behavior, overlapping feature separation, causal feature localization, frozen-detector signal rotation under training pressure, delayed generalization |

All simulation engines (`llm`, `slm`, `fabric`, `streaming_3d`, `wam_mot`, `mech_interp`) run deterministically on CPU, write to a durable SQLite linked-hash ledger, and are verified by automated backend API tests (`pytest`) and desktop/mobile browser end-to-end tests (`Playwright`).

## What Each Workspace View Solves

- **System Overview (`/`):** Explores the assembled and separated physical AI stack, permanent engineering rules, and explicit unrun live-hardware boundaries.
- **Interactive Physics Calculator (`/bench`):** Adjusts serving, routing, network, 3D scene, and robot parameters against backend math engines (`POST /api/v1/bench/{llm,slm,fabric,streaming-3d,wam-mot}`), plots limits with explicit disproof conditions, and stamps a signed receipt per run.
- **First-Principles Research Atlas (`/sota`):** Searches and filters plain-English engineering topics by physical domain, fundamental limit, or keyword (plus `⌘K` quick-jump).
- **Evidence & Receipt Vault (`/evidence`):** Inspects deterministic Python math lab results, verifies the intact linked-hash ledger, tests single-byte tamper detection, exports JSON audit bundles, and records human Meaning Review decisions (`Accept / Revise / Reject`).
- **Executive Architecture Briefing (`/deck`):** Presents a zero-prior-knowledge interactive briefing with inline vector charts, keyboard arrow navigation, and full print-to-PDF support.
- **Investor & Enterprise Pitch (`/pitch`):** Explains why AI teams overpay for server chips and ship unverified updates, pairing 2.5D architectural plates with honest software-vs-hardware boundaries.
- **Platform Whitepaper (`/whitepaper`):** Documents the coupled physical stack, container security boundary, staged rollback loop, and forward 2027–2031 engineering outlook.
- **End-to-End Request Waterfall & Calibration (`/pipeline`):** Traces coupled multi-layer wait times (including live 3D and robot control) and compares predicted wait times against measured server logs (`POST /api/v1/telemetry/ingest`).
- **Cost-vs-Wait Frontier & Comparison (`/optimizer`):** Sweeps architecture candidates on a cost-versus-first-word-wait chart (`POST /api/v1/optimizer/pareto`) and compares Candidate A against Candidate B with a signed diff receipt (`POST /api/v1/optimizer/compare`).
- **Staged Rollout & Auto-Rollback (`/rollout`):** Advances traffic through `0% Shadow -> 5% Canary -> 25% Regional -> 100% Fleet`, reverts automatically when wait time or network drop limits break, supports manual emergency stop, and exports Markdown/JSON rollout reports (`POST /api/v1/rollouts/*`).
- **Inside-the-Model Safety Lab (`/mech-interp`):** Tests overlapping feature separation, causal feature localization, and frozen-detector signal rotation under training pressure with signed safety receipts (`POST /api/v1/bench/mech-interp`).
- **Pre-Flight Release Gate (`/decision`):** Evaluates mandatory release invariants (serving wait limit, server network queue, 3D and robot budget, safety detector drift, and receipt chain integrity), locks rollout launch on any failure (`POST /api/v1/decision/preflight`), and exports offline executive summaries (`scripts/export_executive_dossier.py`).
- **Fault-Injection & Impact Testing (`/chaos`):** Simulates production failures (switch pause storm, chip memory slowdown, small-model router failure, 3D scene memory leak, unpruned robot deployment, and safety detector evasion), plots cross-layer impact, triggers automated failover or rollback, and exports an incident report (`POST /api/v1/chaos/simulate`).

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

### Start the FastAPI Backend (`:8100`)
```bash
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8100
```

### Start the Next.js 15 Frontend (`:3000`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`. Same-origin `/api/v1/*` requests proxy automatically to `PTS_BACKEND_URL` (default `http://127.0.0.1:8100`).

### Production Docker Compose
```bash
docker compose up --build
```
The FastAPI backend stays isolated on the internal Docker network; only the non-root Next.js frontend binds port `3000`.

### Automated Verification
```bash
# Backend automated tests: determinism, catalog & math lab APIs, SQLite persistence, auth, and single-byte tamper detection
pytest backend/tests/test_api.py -v

# Frontend typecheck, production build, and desktop + mobile browser end-to-end tests
cd frontend
npx tsc --noEmit
npm run build
npx playwright test
```

## Honest Boundaries

- Every simulation output, research summary, and Python lab metric carries `review_status: "draft_awaiting_meaning_review"`, `claims_allowed: false`, and `hardware_validated: false`.
- Repeatable math simulations verify internal consistency and cause-and-effect tradeoffs; they do **not** replace live AI server chip counters, live network switch packet captures, or independent human Meaning Review, all of which remain explicitly marked `NOT_RUN`.
