# Cluster Calibration & Real-Silicon Verification Runbook (v7.0)

This runbook provides zero-dependency operator commands to capture live silicon telemetry (vLLM/SGLang `/metrics`, NVIDIA GPU/RDMA NIC counters, and ReCoSplat/DriveMoT embodied streams) and ingest them into Prompt-to-Silicon OS so `NOT_RUN` hardware gates can be evaluated honestly.

> **Epistemic Rule:** Zero-GPU analytical models always emit `hardware_validated: false` and `claims_allowed: false`. Never fabricate live telemetry on CPU-only hosts.

---

## 1. Capture & Calibrate vLLM / SGLang Serving Metrics

Scrape a live vLLM or SGLang `/metrics` endpoint and POST directly to `/api/v1/telemetry/ingest`:

```bash
python3 scripts/capture_vllm_trace.py \
  --metrics-url http://127.0.0.1:8000/metrics \
  --endpoint http://127.0.0.1:8100/api/v1/telemetry/ingest \
  --predicted-ttft 200.0 \
  --predicted-tpot 20.0 \
  --cluster h100-pod-01 \
  --workspace-id prod-llm-west
```

Offline dry-run against a saved Prometheus snapshot:

```bash
python3 scripts/capture_vllm_trace.py \
  --sample-file /path/to/vllm_metrics.prom \
  --predicted-ttft 200.0 \
  --predicted-tpot 20.0 \
  --dry-run
```

---

## 2. Probe Live GPU (nvidia-smi) & RDMA/InfiniBand Counters

Run on a GPU/RDMA host to inspect live hardware counters and emit the validated operator calibration schema:

```bash
python3 scripts/capture_dcgm_nic.py \
  --cluster h100-pod-01 \
  --workspace-id prod-llm-west \
  --dry-run
```

On CPU-only machines, the script exits `0` with `"hardware_detected": false` and never fabricates GPU or RDMA telemetry.

---

## 3. Replay Multi-Frame Embodied Stream (ReCoSplat + DriveMoT)

Replay a 5-plane embodied control-cycle stream against `POST /api/v1/pipeline/embodied` to stamp a workspace-scoped SHA-256 receipt (`rcpt_embodied_5plane_...`):

```bash
python3 scripts/replay_wam_stream.py \
  --endpoint http://127.0.0.1:8100/api/v1/pipeline/embodied \
  --workspace-id robot-pod-a \
  --gpu-tier thor_128gb \
  --target-hz 10.0
```

Verify the request payload offline with `--dry-run`:

```bash
python3 scripts/replay_wam_stream.py \
  --workspace-id robot-pod-a \
  --gpu-tier orin_agx_64gb \
  --target-hz 10.0 \
  --dry-run
```

---

## 4. Verify Receipts & Multi-Workspace Isolation

1. Query workspace-scoped audit receipts:
   ```bash
   curl -s "http://127.0.0.1:8100/api/v1/audit/chain?workspace_id=robot-pod-a" | jq .
   ```
2. Export and verify the full cryptographic hash chain offline:
   ```bash
   curl -s "http://127.0.0.1:8100/api/v1/audit/export" -o /tmp/audit_bundle.json
   python3 scripts/verify_receipts.py --bundle /tmp/audit_bundle.json
   ```
3. Complete human Meaning Review (`POST /api/v1/reviews`) once real-silicon residual drift is within the 15% tolerance band.
