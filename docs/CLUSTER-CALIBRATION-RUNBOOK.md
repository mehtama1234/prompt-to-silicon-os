# Cluster Calibration & Live-Hardware Verification Runbook (v10.0)

This runbook gives operators exact, zero-dependency commands to collect real measurements from live AI servers—serving wait-time counters, AI chip and network card counters, and multi-frame robot/3D control streams—and send them into Prompt-to-Silicon OS. Running these commands on real hardware is how teams honestly evaluate the `NOT_RUN` hardware gates.

> **Honesty Rule:** Math simulations run without real AI hardware always record `hardware_validated: false` and `claims_allowed: false`. Never invent or fake live server measurements on a regular CPU-only machine.

---

## 1. Collect & Compare Live Model-Serving Wait Times

This step reads a live model-serving metrics page (for example from a `vLLM` or `SGLang` server) and compares your predicted **wait before the first word** (`--predicted-ttft`, in milliseconds) and **wait between each output word** (`--predicted-tpot`, in milliseconds) against the real measured server counters via `POST /api/v1/telemetry/ingest`:

```bash
python3 scripts/capture_vllm_trace.py \
  --metrics-url http://127.0.0.1:8000/metrics \
  --endpoint http://127.0.0.1:8100/api/v1/telemetry/ingest \
  --predicted-ttft 200.0 \
  --predicted-tpot 20.0 \
  --cluster h100-pod-01 \
  --workspace-id prod-llm-west
```

To test the parser offline against a saved server metrics snapshot without sending data over the network:

```bash
python3 scripts/capture_vllm_trace.py \
  --sample-file /path/to/vllm_metrics.prom \
  --predicted-ttft 200.0 \
  --predicted-tpot 20.0 \
  --dry-run
```

---

## 2. Inspect Live AI Chip & High-Speed Network Card Counters

Run this command on a physical AI server to read chip utilization, chip memory usage, and direct server-to-server network counters (including switch pause-frame counts) in the validated calibration format:

```bash
python3 scripts/capture_dcgm_nic.py \
  --cluster h100-pod-01 \
  --workspace-id prod-llm-west \
  --dry-run
```

On a regular CPU-only machine without AI chips or high-speed network cards, the script exits cleanly (`0`) with `"hardware_detected": false` and never fabricates hardware numbers.

---

## 3. Replay a Multi-Frame 3D Scene & Robot Control Stream

This step replays a combined 5-layer robot and live-3D-scene control cycle against `POST /api/v1/pipeline/embodied`. It verifies whether combined 3D scene memory and action-control frame time stay within the edge chip memory ceiling and the target control rate (for example, `10.0` actions per second = 100 milliseconds per step), and stamps a workspace-scoped linked-hash receipt (`rcpt_embodied_5plane_...`):

```bash
python3 scripts/replay_wam_stream.py \
  --endpoint http://127.0.0.1:8100/api/v1/pipeline/embodied \
  --workspace-id robot-pod-a \
  --gpu-tier thor_128gb \
  --target-hz 10.0
```

To inspect the request payload offline before posting to the backend:

```bash
python3 scripts/replay_wam_stream.py \
  --workspace-id robot-pod-a \
  --gpu-tier orin_agx_64gb \
  --target-hz 10.0 \
  --dry-run
```

---

## 4. Verify Signed Receipts & Complete Human Meaning Review

1. **Inspect receipts for one isolated workspace:**
   ```bash
   curl -s "http://127.0.0.1:8100/api/v1/audit/chain?workspace_id=robot-pod-a" | jq .
   ```
2. **Download and verify the entire linked-hash chain offline** (exits `0` if every entry is intact, exits `1` if even a single byte was altered):
   ```bash
   curl -s "http://127.0.0.1:8100/api/v1/audit/export" -o /tmp/audit_bundle.json
   python3 scripts/verify_receipts.py --bundle /tmp/audit_bundle.json
   ```
3. **Complete human Meaning Review:** Once live server measurements stay within the 15% error tolerance band, a human reviewer records an explicit `Accept`, `Revise`, or `Reject` decision in Sheet 04 (`/evidence`) or via `POST /api/v1/reviews`. Until that review is accepted, every receipt remains marked `claims_allowed: false`.
