"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Accent, TitleBlock } from "@/components/Chrome";
import {
  runFabricBench,
  runLlmBench,
  runSlmBench,
  runStreaming3DBench,
  runWamMotBench,
  type BenchResponse,
  type FabricBenchRequest,
  type LlmBenchRequest,
  type SlmBenchRequest,
  type Streaming3DBenchRequest,
  type WamMotBenchRequest,
} from "@/lib/api";

type BenchTab = "llm" | "slm" | "fabric" | "streaming_3d" | "wam_mot";

function num(obj: Record<string, unknown>, key: string, fallback = 0): number {
  const v = obj[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function str(obj: Record<string, unknown>, key: string, fallback = "—"): string {
  const v = obj[key];
  return typeof v === "string" ? v : fallback;
}

function bool(obj: Record<string, unknown>, key: string, fallback = false): boolean {
  const v = obj[key];
  return typeof v === "boolean" ? v : fallback;
}

function BenchContent() {
  const searchParams = useSearchParams();
  const initialPlane = searchParams.get("plane");
  const [tab, setTab] = useState<BenchTab>(
    initialPlane === "slm" ||
      initialPlane === "fabric" ||
      initialPlane === "streaming_3d" ||
      initialPlane === "wam_mot"
      ? initialPlane
      : "llm"
  );

  // Plane 1: LLM Inference inputs
  const [llm, setLlm] = useState<LlmBenchRequest>({
    qps: 18,
    prompt_tokens: 2048,
    kv_hit_rate: 0.35,
    mode: "disaggregated_xpyd",
    batch_size: 32,
    tp_size: 4,
  });

  // Plane 2: SLM Serving inputs
  const [slm, setSlm] = useState<SlmBenchRequest>({
    slm_share_pct: 70,
    qps: 45,
    quant_bits: 4,
    eagle_alpha: 0.78,
    device_tier: "gpu_24gb",
  });

  // Plane 3: AI Fabric inputs
  const [fabric, setFabric] = useState<FabricBenchRequest>({
    link_gbps: 400,
    buffer_bdp: 4,
    rtt_ms: 0.4,
    kv_gb: 1.2,
    cheater_beta: 0.85,
    rpki_enabled: true,
  });

  // Plane 4: Streaming 3D & KV Compression (ReCoSplat, arXiv:2603.09968)
  const [streaming3d, setStreaming3d] = useState<Streaming3DBenchRequest>({
    num_views: 256,
    chunk_size: 8,
    kv_compression_mode: "hybrid_selective",
    render_compare_enabled: true,
    pose_mode: "unposed_uncalibrated",
    gpu_vram_gb: 48,
  });

  // Plane 5: WAM MoT & Expert Pruning (DriveMoT, arXiv:2612.12541)
  const [wamMot, setWamMot] = useState<WamMotBenchRequest>({
    expert_mode: "plugin_pruned_at_inference",
    teacher_type: "dinov3",
    unlabeled_video_hours: 1000,
    corruption_severity: 0.0,
    target_hz: 10,
    gpu_tier: "orin_agx_64gb",
  });

  const [resp, setResp] = useState<BenchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const executeBench = useCallback(
    async (activeTab: BenchTab) => {
      setLoading(true);
      setError(null);
      try {
        let data: BenchResponse;
        if (activeTab === "llm") {
          data = await runLlmBench(llm);
        } else if (activeTab === "slm") {
          data = await runSlmBench(slm);
        } else if (activeTab === "fabric") {
          data = await runFabricBench(fabric);
        } else if (activeTab === "streaming_3d") {
          data = await runStreaming3DBench(streaming3d);
        } else {
          data = await runWamMotBench(wamMot);
        }
        setResp(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to reach simulation backend.");
      } finally {
        setLoading(false);
      }
    },
    [llm, slm, fabric, streaming3d, wamMot]
  );

  // Auto-run when switching tabs or on initial mount
  useEffect(() => {
    void executeBench(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const res = resp?.result || {};
  const rcpt = resp?.receipt || {};
  const sha = str(rcpt, "sha256", str(rcpt, "entry_hash", "—"));
  const rcptId = str(rcpt, "receipt_id", "—");
  const disproof = str(res, "disproof_condition", "");

  return (
    <>
      <section className="dk band band-tight">
        <div className="wrap">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 720 }}>
              <p className="eyebrow">Sheet 02 / 05 · Live 5-Plane Engineering Bench</p>
              <h1 style={{ marginTop: 8 }}>
                <Accent text="Move one lever, watch the *physical limit* shift." />
              </h1>
              <p className="lead">
                Every run posts to the deterministic Zero-GPU FastAPI engine and appends a SHA-256
                content-addressed receipt to the local audit chain.
              </p>
            </div>
            <TitleBlock
              sheet="SHEET 02 / 05"
              title="5-Plane Engineering Bench"
              rev="REV 6.0"
              date="2026-12"
              status="LIVE API · SIM"
              dark
            />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          {/* Plane Tabs */}
          <div className="seg" role="tablist" aria-label="Engineering planes" style={{ marginBottom: 24 }}>
            <button
              type="button"
              role="tab"
              aria-pressed={tab === "llm"}
              aria-selected={tab === "llm"}
              data-testid="tab-llm"
              onClick={() => setTab("llm")}
            >
              Plane 1 · LLM Inference (CMU 11-868)
            </button>
            <button
              type="button"
              role="tab"
              aria-pressed={tab === "slm"}
              aria-selected={tab === "slm"}
              data-testid="tab-slm"
              onClick={() => setTab("slm")}
            >
              Plane 2 · SLM &amp; Cascade Serving
            </button>
            <button
              type="button"
              role="tab"
              aria-pressed={tab === "fabric"}
              aria-selected={tab === "fabric"}
              data-testid="tab-fabric"
              onClick={() => setTab("fabric")}
            >
              Plane 3 · AI Fabric &amp; Networking (CS144)
            </button>
            <button
              type="button"
              role="tab"
              aria-pressed={tab === "streaming_3d"}
              aria-selected={tab === "streaming_3d"}
              data-testid="tab-streaming3d"
              onClick={() => setTab("streaming_3d")}
            >
              Plane 4 · Streaming 3D &amp; KV Compression (ReCoSplat)
            </button>
            <button
              type="button"
              role="tab"
              aria-pressed={tab === "wam_mot"}
              aria-selected={tab === "wam_mot"}
              data-testid="tab-wammot"
              onClick={() => setTab("wam_mot")}
            >
              Plane 5 · WAM MoT &amp; Expert Pruning (DriveMoT)
            </button>
          </div>

          <div className="split-bench">
            {/* Left Controls Column */}
            <div className="sheet">
              <p className="eyebrow">Control Deck</p>
              <h2 style={{ fontSize: 24, marginTop: 4, marginBottom: 12 }}>
                {tab === "llm" && "LLM Serving Parameters"}
                {tab === "slm" && "SLM Cascade & Edge Parameters"}
                {tab === "fabric" && "AI Fabric & Transport Parameters"}
                {tab === "streaming_3d" && "ReCoSplat Online 3DGS Parameters"}
                {tab === "wam_mot" && "DriveMoT World Action Parameters"}
              </h2>

              {tab === "llm" && (
                <div>
                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-mode">Serving Topology</label>
                      <span className="slider-val">{llm.mode}</span>
                    </div>
                    <select
                      id="llm-mode"
                      value={llm.mode}
                      onChange={(e) =>
                        setLlm({
                          ...llm,
                          mode: e.target.value as LlmBenchRequest["mode"],
                        })
                      }
                    >
                      <option value="disaggregated_xpyd">disaggregated_xpyd (Isolated P/D)</option>
                      <option value="colocated">colocated (Shared GPUs)</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-qps">Request Rate (QPS)</label>
                      <span className="slider-val num">{llm.qps} req/s</span>
                    </div>
                    <input
                      id="llm-qps"
                      type="range"
                      min={1}
                      max={60}
                      step={1}
                      value={llm.qps}
                      onChange={(e) => setLlm({ ...llm, qps: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-tokens">Prompt Length (tokens)</label>
                      <span className="slider-val num">{llm.prompt_tokens}</span>
                    </div>
                    <input
                      id="llm-tokens"
                      type="range"
                      min={256}
                      max={16384}
                      step={256}
                      value={llm.prompt_tokens}
                      onChange={(e) => setLlm({ ...llm, prompt_tokens: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-kv">Prefix KV Cache Hit Rate</label>
                      <span className="slider-val num">{Math.round(llm.kv_hit_rate * 100)}%</span>
                    </div>
                    <input
                      id="llm-kv"
                      type="range"
                      min={0}
                      max={0.95}
                      step={0.05}
                      value={llm.kv_hit_rate}
                      onChange={(e) => setLlm({ ...llm, kv_hit_rate: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-batch">Decode Batch Size</label>
                      <span className="slider-val num">{llm.batch_size}</span>
                    </div>
                    <input
                      id="llm-batch"
                      type="range"
                      min={1}
                      max={128}
                      step={1}
                      value={llm.batch_size}
                      onChange={(e) => setLlm({ ...llm, batch_size: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="llm-tp">Tensor Parallel GPUs (TP)</label>
                      <span className="slider-val num">{llm.tp_size} GPUs</span>
                    </div>
                    <select
                      id="llm-tp"
                      value={llm.tp_size}
                      onChange={(e) => setLlm({ ...llm, tp_size: Number(e.target.value) })}
                    >
                      <option value={1}>1 GPU</option>
                      <option value={2}>2 GPUs</option>
                      <option value={4}>4 GPUs</option>
                      <option value={8}>8 GPUs</option>
                    </select>
                  </div>
                </div>
              )}

              {tab === "slm" && (
                <div>
                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slm-share">Traffic Routed to 7B SLM</label>
                      <span className="slider-val num">{slm.slm_share_pct}%</span>
                    </div>
                    <input
                      id="slm-share"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={slm.slm_share_pct}
                      onChange={(e) => setSlm({ ...slm, slm_share_pct: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slm-qps">Request Rate (QPS)</label>
                      <span className="slider-val num">{slm.qps} req/s</span>
                    </div>
                    <input
                      id="slm-qps"
                      type="range"
                      min={1}
                      max={200}
                      step={1}
                      value={slm.qps}
                      onChange={(e) => setSlm({ ...slm, qps: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slm-quant">Weight Quantization</label>
                      <span className="slider-val num">{slm.quant_bits}-bit</span>
                    </div>
                    <select
                      id="slm-quant"
                      value={slm.quant_bits}
                      onChange={(e) =>
                        setSlm({ ...slm, quant_bits: Number(e.target.value) as 4 | 8 | 16 })
                      }
                    >
                      <option value={4}>4-bit (AWQ / INT4)</option>
                      <option value={8}>8-bit (FP8 / INT8)</option>
                      <option value={16}>16-bit (FP16)</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slm-alpha">EAGLE-3 Draft Acceptance (α)</label>
                      <span className="slider-val num">{slm.eagle_alpha.toFixed(2)}</span>
                    </div>
                    <input
                      id="slm-alpha"
                      type="range"
                      min={0.2}
                      max={0.95}
                      step={0.01}
                      value={slm.eagle_alpha}
                      onChange={(e) => setSlm({ ...slm, eagle_alpha: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slm-tier">Target Device Memory Tier</label>
                      <span className="slider-val">{slm.device_tier}</span>
                    </div>
                    <select
                      id="slm-tier"
                      value={slm.device_tier}
                      onChange={(e) =>
                        setSlm({
                          ...slm,
                          device_tier: e.target.value as SlmBenchRequest["device_tier"],
                        })
                      }
                    >
                      <option value="phone_8gb">Phone 8 GB (5.5 GB usable)</option>
                      <option value="laptop_16gb">Laptop 16 GB (12.0 GB usable)</option>
                      <option value="gpu_24gb">Workstation GPU 24 GB (22.5 GB usable)</option>
                      <option value="h100_80gb">H100 80 GB (76.0 GB usable)</option>
                    </select>
                  </div>
                </div>
              )}

              {tab === "fabric" && (
                <div>
                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-link">RoCEv2 Link Speed (Gbps)</label>
                      <span className="slider-val num">{fabric.link_gbps} Gbps</span>
                    </div>
                    <select
                      id="fab-link"
                      value={fabric.link_gbps}
                      onChange={(e) => setFabric({ ...fabric, link_gbps: Number(e.target.value) })}
                    >
                      <option value={25}>25 Gbps</option>
                      <option value={100}>100 Gbps</option>
                      <option value={200}>200 Gbps</option>
                      <option value={400}>400 Gbps</option>
                      <option value={800}>800 Gbps</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-bdp">Switch Buffer Depth (× BDP)</label>
                      <span className="slider-val num">{fabric.buffer_bdp.toFixed(1)}× BDP</span>
                    </div>
                    <input
                      id="fab-bdp"
                      type="range"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={fabric.buffer_bdp}
                      onChange={(e) => setFabric({ ...fabric, buffer_bdp: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-rtt">Base Round-Trip Time (RTT)</label>
                      <span className="slider-val num">{fabric.rtt_ms.toFixed(2)} ms</span>
                    </div>
                    <input
                      id="fab-rtt"
                      type="range"
                      min={0.1}
                      max={20}
                      step={0.1}
                      value={fabric.rtt_ms}
                      onChange={(e) => setFabric({ ...fabric, rtt_ms: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-kv">KV Cache Payload (GB)</label>
                      <span className="slider-val num">{fabric.kv_gb.toFixed(2)} GB</span>
                    </div>
                    <input
                      id="fab-kv"
                      type="range"
                      min={0.1}
                      max={8}
                      step={0.1}
                      value={fabric.kv_gb}
                      onChange={(e) => setFabric({ ...fabric, kv_gb: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-beta">Aggressive Flow Decrease (β)</label>
                      <span className="slider-val num">{fabric.cheater_beta.toFixed(2)}</span>
                    </div>
                    <input
                      id="fab-beta"
                      type="range"
                      min={0.5}
                      max={0.95}
                      step={0.05}
                      value={fabric.cheater_beta}
                      onChange={(e) =>
                        setFabric({ ...fabric, cheater_beta: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="fab-rpki">RPKI Route Origin Validation</label>
                      <span className="slider-val">
                        {fabric.rpki_enabled ? "Enforced" : "Disabled"}
                      </span>
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                      <input
                        id="fab-rpki"
                        type="checkbox"
                        checked={fabric.rpki_enabled}
                        onChange={(e) => setFabric({ ...fabric, rpki_enabled: e.target.checked })}
                      />
                      <span style={{ fontSize: 14 }}>Drop invalid BGP origin announcements</span>
                    </label>
                  </div>
                </div>
              )}

              {tab === "streaming_3d" && (
                <div>
                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="s3d-views">Stream Length (Views)</label>
                      <span className="slider-val num">{streaming3d.num_views} views</span>
                    </div>
                    <input
                      id="s3d-views"
                      type="range"
                      min={32}
                      max={600}
                      step={8}
                      value={streaming3d.num_views}
                      onChange={(e) =>
                        setStreaming3d({ ...streaming3d, num_views: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="s3d-kv-mode">KV Compression Mode</label>
                      <span className="slider-val">{streaming3d.kv_compression_mode}</span>
                    </div>
                    <select
                      id="s3d-kv-mode"
                      value={streaming3d.kv_compression_mode}
                      onChange={(e) =>
                        setStreaming3d({
                          ...streaming3d,
                          kv_compression_mode:
                            e.target.value as Streaming3DBenchRequest["kv_compression_mode"],
                        })
                      }
                    >
                      <option value="hybrid_selective">
                        hybrid_selective (Early Truncation + Chunk Selective)
                      </option>
                      <option value="early_truncation">
                        early_truncation (Early Layers Pruned Only)
                      </option>
                      <option value="full_kv">full_kv (Uncompressed Baseline / AnySplat)</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="s3d-rc">Render-and-Compare Conditioning</label>
                      <span className="slider-val">
                        {streaming3d.render_compare_enabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                      <input
                        id="s3d-rc"
                        type="checkbox"
                        checked={streaming3d.render_compare_enabled}
                        onChange={(e) =>
                          setStreaming3d({
                            ...streaming3d,
                            render_compare_enabled: e.target.checked,
                          })
                        }
                      />
                      <span style={{ fontSize: 14 }}>
                        Render accumulated Gaussians at estimated pose to close train/inference gap
                      </span>
                    </label>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="s3d-pose">Pose Mode</label>
                      <span className="slider-val">{streaming3d.pose_mode}</span>
                    </div>
                    <select
                      id="s3d-pose"
                      value={streaming3d.pose_mode}
                      onChange={(e) =>
                        setStreaming3d({
                          ...streaming3d,
                          pose_mode: e.target.value as Streaming3DBenchRequest["pose_mode"],
                        })
                      }
                    >
                      <option value="unposed_uncalibrated">
                        unposed_uncalibrated (No Pose / No Intrinsics)
                      </option>
                      <option value="unposed_calibrated">
                        unposed_calibrated (Known Intrinsics Only)
                      </option>
                      <option value="posed_calibrated">
                        posed_calibrated (Known Poses &amp; Intrinsics)
                      </option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="s3d-vram">GPU VRAM Cap (GiB)</label>
                      <span className="slider-val num">{streaming3d.gpu_vram_gb} GiB</span>
                    </div>
                    <select
                      id="s3d-vram"
                      value={streaming3d.gpu_vram_gb}
                      onChange={(e) =>
                        setStreaming3d({ ...streaming3d, gpu_vram_gb: Number(e.target.value) })
                      }
                    >
                      <option value={12}>12 GiB (Edge / Consumer GPU)</option>
                      <option value={24}>24 GiB (RTX 4090 / L4)</option>
                      <option value={48}>48 GiB (RTX 6000 Ada Reference)</option>
                      <option value={80}>80 GiB (H100 SXM)</option>
                    </select>
                  </div>
                </div>
              )}

              {tab === "wam_mot" && (
                <div>
                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-expert-mode">Expert Mode</label>
                      <span className="slider-val">{wamMot.expert_mode}</span>
                    </div>
                    <select
                      id="wam-expert-mode"
                      value={wamMot.expert_mode}
                      onChange={(e) =>
                        setWamMot({
                          ...wamMot,
                          expert_mode: e.target.value as WamMotBenchRequest["expert_mode"],
                        })
                      }
                    >
                      <option value="plugin_pruned_at_inference">
                        plugin_pruned_at_inference (DriveMoT · 0 ms Tax)
                      </option>
                      <option value="always_on_visual_expert">
                        always_on_visual_expert (Coupled at Inference)
                      </option>
                      <option value="no_visual_expert">
                        no_visual_expert (Base MoT WAM Only)
                      </option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-teacher">Frozen Teacher</label>
                      <span className="slider-val">{wamMot.teacher_type}</span>
                    </div>
                    <select
                      id="wam-teacher"
                      value={wamMot.teacher_type}
                      onChange={(e) =>
                        setWamMot({
                          ...wamMot,
                          teacher_type: e.target.value as WamMotBenchRequest["teacher_type"],
                        })
                      }
                    >
                      <option value="dinov3">dinov3 (DINOv3 Visual Features)</option>
                      <option value="metric_depth">metric_depth (Metric Depth Teacher)</option>
                    </select>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-hours">Extra Unlabeled Video Hours</label>
                      <span className="slider-val num">{wamMot.unlabeled_video_hours} hrs</span>
                    </div>
                    <input
                      id="wam-hours"
                      type="range"
                      min={0}
                      max={2000}
                      step={100}
                      value={wamMot.unlabeled_video_hours}
                      onChange={(e) =>
                        setWamMot({ ...wamMot, unlabeled_video_hours: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-corrupt">Visual Corruption Severity</label>
                      <span className="slider-val num">{wamMot.corruption_severity.toFixed(2)}</span>
                    </div>
                    <input
                      id="wam-corrupt"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={wamMot.corruption_severity}
                      onChange={(e) =>
                        setWamMot({ ...wamMot, corruption_severity: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-hz">Target Control Hz</label>
                      <span className="slider-val num">{wamMot.target_hz} Hz</span>
                    </div>
                    <input
                      id="wam-hz"
                      type="range"
                      min={5}
                      max={30}
                      step={1}
                      value={wamMot.target_hz}
                      onChange={(e) => setWamMot({ ...wamMot, target_hz: Number(e.target.value) })}
                    />
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="wam-gpu">Edge/Vehicle GPU Tier</label>
                      <span className="slider-val">{wamMot.gpu_tier}</span>
                    </div>
                    <select
                      id="wam-gpu"
                      value={wamMot.gpu_tier}
                      onChange={(e) =>
                        setWamMot({
                          ...wamMot,
                          gpu_tier: e.target.value as WamMotBenchRequest["gpu_tier"],
                        })
                      }
                    >
                      <option value="orin_agx_64gb">orin_agx_64gb (NVIDIA Drive Orin AGX 64 GB)</option>
                      <option value="thor_128gb">thor_128gb (NVIDIA Drive Thor 128 GB)</option>
                      <option value="rtx_6000_ada">rtx_6000_ada (RTX 6000 Ada 48 GB)</option>
                      <option value="h100_80gb">h100_80gb (H100 SXM 80 GB)</option>
                    </select>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 18 }}>
                <button
                  type="button"
                  className="cta rust"
                  style={{ width: "100%" }}
                  disabled={loading}
                  data-testid="run-bench-btn"
                  onClick={() => void executeBench(tab)}
                >
                  {loading ? "Computing & Stamping…" : "Run & Stamp Receipt"}
                </button>
              </div>
            </div>

            {/* Right Results + SVG + Receipt Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
              {error && (
                <div className="notice" style={{ borderColor: "#a23026", color: "#a23026" }}>
                  <strong>Backend error:</strong> {error}
                </div>
              )}

              <div className="sheet" data-testid="bench-results">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <p className="eyebrow">Deterministic Zero-GPU Readout</p>
                    <h2 style={{ fontSize: 24, marginTop: 2 }}>
                      {tab === "llm" && "TTFT / TPOT SLO & Roofline"}
                      {tab === "slm" && "Cascade Economics & Device VRAM Fit"}
                      {tab === "fabric" && "RDMA vs Recompute & Queue Stability"}
                      {tab === "streaming_3d" && "ReCoSplat KV Compression & Render-and-Compare"}
                      {tab === "wam_mot" && "DriveMoT Zero-Tax Expert Pruning & NAVSIM Scaling"}
                    </h2>
                  </div>
                  <span className="badge warn">hardware_validated: false</span>
                </div>

                {/* Plane 1 Visualization */}
                {tab === "llm" && resp && (
                  <>
                    <div className="grid g3" style={{ marginBottom: 18 }}>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">TTFT p99</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "ttft_p99_ms").toFixed(1)} ms
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Target ≤ 400 ms
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">TPOT p99</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "tpot_p99_ms").toFixed(1)} ms
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Target ≤ 35 ms
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">SLO Goodput</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "slo_goodput_pct").toFixed(1)}%
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          ${num(res, "cost_per_million_good_tokens_usd").toFixed(2)} / 1M good tok
                        </span>
                      </div>
                    </div>

                    {/* Inline SVG TTFT & TPOT SLO Bars */}
                    <svg
                      viewBox="0 0 560 124"
                      width="560"
                      height="124"
                      role="img"
                      aria-label="TTFT and TPOT Service Level Objective comparison bars"
                      style={{ width: "100%", height: "auto", background: "#f4ede1", borderRadius: 6, border: "1px solid #dccfba" }}
                    >
                      {(() => {
                        const ttft = num(res, "ttft_p99_ms");
                        const tpot = num(res, "tpot_p99_ms");
                        const ttftPct = Math.min(1, ttft / 800);
                        const tpotPct = Math.min(1, tpot / 70);
                        const ttftOk = ttft <= 400;
                        const tpotOk = tpot <= 35;
                        return (
                          <>
                            <text x="16" y="26" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              TTFT p99 ({ttft.toFixed(1)} ms vs 400 ms SLO)
                            </text>
                            <rect x="16" y="34" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="34"
                              width={Math.max(4, ttftPct * 528)}
                              height="18"
                              rx="3"
                              fill={ttftOk ? "#266541" : "#a23026"}
                            />
                            <line x1={16 + 0.5 * 528} y1="30" x2={16 + 0.5 * 528} y2="56" stroke="#211a16" strokeWidth="1.5" strokeDasharray="3 2" />

                            <text x="16" y="80" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              TPOT p99 ({tpot.toFixed(1)} ms vs 35 ms SLO)
                            </text>
                            <rect x="16" y="88" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="88"
                              width={Math.max(4, tpotPct * 528)}
                              height="18"
                              rx="3"
                              fill={tpotOk ? "#266541" : "#a23026"}
                            />
                            <line x1={16 + 0.5 * 528} y1="84" x2={16 + 0.5 * 528} y2="110" stroke="#211a16" strokeWidth="1.5" strokeDasharray="3 2" />
                          </>
                        );
                      })()}
                    </svg>

                    <div className="grid g2" style={{ marginTop: 14 }}>
                      <div className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                        Decode AI: <strong style={{ color: "#211a16" }}>{num(res, "decode_arithmetic_intensity")} FLOPs/B</strong>{" "}
                        (Ridge: {num(res, "ridge_point_flops_per_byte")}) · Regime:{" "}
                        <strong style={{ color: "#9b4019" }}>{str(res, "decode_regime")}</strong>
                      </div>
                      <div className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                        PagedAttention KV waste: <strong style={{ color: "#266541" }}>{num(res, "paged_kv_waste_pct")}%</strong>{" "}
                        vs contiguous {num(res, "contiguous_kv_waste_pct")}%
                      </div>
                    </div>
                  </>
                )}

                {/* Plane 2 Visualization */}
                {tab === "slm" && resp && (
                  <>
                    <div className="grid g3" style={{ marginBottom: 18 }}>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Blended Cost</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          ${num(res, "blended_cost_per_m_usd").toFixed(2)}
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#266541" }}>
                          -{num(res, "cost_savings_vs_frontier_pct").toFixed(1)}% vs frontier
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">EAGLE-3 Speedup</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "eagle_effective_speedup_x").toFixed(2)}×
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          {num(res, "eagle_expected_accepted_tokens").toFixed(2)} tok/step
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Blended Quality</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "blended_quality_score").toFixed(1)}
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          {str(res, "deployment_recommendation")}
                        </span>
                      </div>
                    </div>

                    {/* Inline SVG VRAM Fit Bar */}
                    <svg
                      viewBox="0 0 560 96"
                      width="560"
                      height="96"
                      role="img"
                      aria-label="SLM weights and KV cache VRAM fit bar against device capacity"
                      style={{ width: "100%", height: "auto", background: "#f4ede1", borderRadius: 6, border: "1px solid #dccfba" }}
                    >
                      {(() => {
                        const wGb = num(res, "weights_vram_gb");
                        const kvGb = num(res, "kv_cache_vram_gb");
                        const total = num(res, "total_vram_gb");
                        const cap = Math.max(1, num(res, "device_vram_cap_gb", 22.5));
                        const fits = bool(res, "fits_device", true);
                        const scaleMax = Math.max(cap * 1.15, total * 1.05);
                        const wBar = (wGb / scaleMax) * 528;
                        const kvBar = (kvGb / scaleMax) * 528;
                        const capX = 16 + (cap / scaleMax) * 528;
                        return (
                          <>
                            <text x="16" y="24" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              VRAM Footprint: {total.toFixed(2)} GB ({wGb.toFixed(2)} GB weights + {kvGb.toFixed(2)} GB KV) vs {cap.toFixed(1)} GB cap — {fits ? "FITS" : "OOM OVERFLOW"}
                            </text>
                            <rect x="16" y="34" width="528" height="24" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect x="16" y="34" width={Math.max(4, wBar)} height="24" fill={fits ? "#3a2e26" : "#a23026"} />
                            <rect x={16 + wBar} y="34" width={Math.max(2, kvBar)} height="24" fill={fits ? "#9b4019" : "#d96b63"} />
                            <line x1={capX} y1="28" x2={capX} y2="66" stroke="#211a16" strokeWidth="2" strokeDasharray="3 2" />
                            <text x="16" y="82" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill="#5e5045">
                              Format: {str(res, "quant_format")} · Dedicated breakeven: {num(res, "dedicated_breakeven_qps").toFixed(1)} QPS
                            </text>
                          </>
                        );
                      })()}
                    </svg>
                  </>
                )}

                {/* Plane 3 Visualization */}
                {tab === "fabric" && resp && (
                  <>
                    <div className="grid g3" style={{ marginBottom: 18 }}>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Crossover Verdict</span>
                        <strong style={{ fontSize: 22, fontFamily: "Fraunces, serif", color: str(res, "crossover_verdict") === "transfer_wins" ? "#266541" : "#9b4019" }}>
                          {str(res, "crossover_verdict") === "transfer_wins" ? "RDMA Transfer Wins" : "Local Recompute Wins"}
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          {num(res, "transfer_speedup_x").toFixed(2)}× ratio · {num(res, "effective_rdma_gb_s").toFixed(1)} GB/s
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Queue Reduction (L4S)</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "queue_delay_reduction_x").toFixed(1)}×
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          {num(res, "l4s_aqm_target_delay_ms").toFixed(2)} ms vs {num(res, "bufferbloat_queue_delay_ms").toFixed(2)} ms
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Jain Fairness &amp; RPKI</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "jain_fairness_index").toFixed(3)}
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          RPKI drop: {num(res, "rpki_hijack_drop_rate_pct").toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    {/* Inline SVG RDMA Transfer vs Local Recompute Bar */}
                    <svg
                      viewBox="0 0 560 116"
                      width="560"
                      height="116"
                      role="img"
                      aria-label="RDMA KV transfer time versus local H100 recompute time"
                      style={{ width: "100%", height: "auto", background: "#f4ede1", borderRadius: 6, border: "1px solid #dccfba" }}
                    >
                      {(() => {
                        const xfer = num(res, "kv_transfer_ms");
                        const recomp = num(res, "local_recompute_ms");
                        const maxMs = Math.max(1, xfer, recomp);
                        return (
                          <>
                            <text x="16" y="24" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              RoCEv2 / RDMA KV Transfer: {xfer.toFixed(2)} ms
                            </text>
                            <rect x="16" y="32" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="32"
                              width={Math.max(4, (xfer / maxMs) * 528)}
                              height="18"
                              rx="3"
                              fill={xfer < recomp ? "#266541" : "#9b4019"}
                            />

                            <text x="16" y="76" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              Local H100 Prefill Recompute: {recomp.toFixed(2)} ms
                            </text>
                            <rect x="16" y="84" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="84"
                              width={Math.max(4, (recomp / maxMs) * 528)}
                              height="18"
                              rx="3"
                              fill="#3a2e26"
                            />
                          </>
                        );
                      })()}
                    </svg>
                  </>
                )}

                {/* Plane 4 Visualization: Streaming 3D & KV Compression (ReCoSplat) */}
                {tab === "streaming_3d" && resp && (
                  <>
                    <div className="grid g3" style={{ marginBottom: 18 }}>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Peak VRAM &amp; KV Saved</span>
                        <strong
                          className="num"
                          style={{
                            fontSize: 26,
                            fontFamily: "Fraunces, serif",
                            color: bool(res, "fits_gpu_vram", true) ? "#266541" : "#a23026",
                          }}
                        >
                          {num(res, "peak_vram_gb").toFixed(2)} GiB
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          -{num(res, "kv_reduction_pct").toFixed(1)}% KV ·{" "}
                          {bool(res, "fits_gpu_vram", true) ? "FITS GPU" : "OOM OVERFLOW"}
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Online Throughput</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "avg_fps").toFixed(1)} FPS
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Tail: {num(res, "tail_fps").toFixed(1)} FPS · Anytime 3DGS
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Est. DL3DV PSNR &amp; Drift</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "estimated_psnr_db").toFixed(2)} dB
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Drift index: {num(res, "pose_drift_residual_index").toFixed(3)}
                        </span>
                      </div>
                    </div>

                    {/* Inline SVG VRAM Comparison Bar: Full KV vs Hybrid Compressed KV vs GPU Cap */}
                    <svg
                      viewBox="0 0 560 128"
                      width="560"
                      height="128"
                      role="img"
                      aria-label="Full KV VRAM versus Compressed KV Peak VRAM against GPU VRAM Cap"
                      data-testid="streaming3d-vram-svg"
                      style={{
                        width: "100%",
                        height: "auto",
                        background: "#f4ede1",
                        borderRadius: 6,
                        border: "1px solid #dccfba",
                      }}
                    >
                      {(() => {
                        const baseGb = num(res, "weights_and_scene_vram_gb");
                        const fullKvGb = num(res, "full_kv_gb");
                        const compKvGb = num(res, "compressed_kv_gb");
                        const fullTotalGb = baseGb + fullKvGb;
                        const peakGb = num(res, "peak_vram_gb");
                        const capGb = Math.max(1, num(res, "gpu_vram_gb", 48));
                        const fits = bool(res, "fits_gpu_vram", true);
                        const scaleMax = Math.max(capGb * 1.15, fullTotalGb * 1.05, peakGb * 1.05);
                        const fullW = (fullTotalGb / scaleMax) * 528;
                        const peakW = (peakGb / scaleMax) * 528;
                        const capX = 16 + (capGb / scaleMax) * 528;
                        return (
                          <>
                            <text x="16" y="24" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              Full KV Baseline Peak: {fullTotalGb.toFixed(2)} GiB ({fullKvGb.toFixed(2)} GiB KV)
                            </text>
                            <rect x="16" y="32" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="32"
                              width={Math.max(4, fullW)}
                              height="18"
                              rx="3"
                              fill={fullTotalGb <= capGb ? "#7b6c5f" : "#a23026"}
                            />

                            <text x="16" y="74" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              Active Mode ({str(res, "kv_compression_mode")}): {peakGb.toFixed(2)} GiB ({compKvGb.toFixed(2)} GiB KV) vs {capGb.toFixed(0)} GiB Cap
                            </text>
                            <rect x="16" y="82" width="528" height="18" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="82"
                              width={Math.max(4, peakW)}
                              height="18"
                              rx="3"
                              fill={fits ? "#266541" : "#a23026"}
                            />

                            <line
                              x1={capX}
                              y1="26"
                              x2={capX}
                              y2="106"
                              stroke="#211a16"
                              strokeWidth="2"
                              strokeDasharray="3 2"
                            />
                            <text x="16" y="119" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill="#5e5045">
                              Dashed line = {capGb.toFixed(0)} GiB GPU Cap · Base weights + Gaussians: {baseGb.toFixed(2)} GiB
                            </text>
                          </>
                        );
                      })()}
                    </svg>

                    <div className="notice" style={{ marginTop: 14 }}>
                      <p className="eyebrow" style={{ color: "#211a16" }}>
                        Published Reference Anchors · {str(res, "source_citation", "Cheng et al., ReCoSplat (arXiv:2603.09968, 2026)")}
                      </p>
                      <p className="mono" style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                        DL3DV unposed-uncalibrated PSNR: ReCoSplat 22.097 dB (32v) / 21.774 dB (64v) / 21.284 dB (128v) / 20.220 dB (256v) vs KV Cache baseline 21.705 / 21.302 / 20.784 / 19.819 dB. RTX 6000 Ada (224×224, chunk 8): 45.1 FPS avg, 41.1 FPS tail @ 256v, &lt;12 GiB peak @ 600v.
                      </p>
                    </div>
                  </>
                )}

                {/* Plane 5 Visualization: WAM MoT & Expert Pruning (DriveMoT) */}
                {tab === "wam_mot" && resp && (
                  <>
                    <div className="grid g3" style={{ marginBottom: 18 }}>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Total Planning Latency</span>
                        <strong
                          className="num"
                          style={{
                            fontSize: 26,
                            fontFamily: "Fraunces, serif",
                            color: bool(res, "meets_control_hz", true) ? "#266541" : "#a23026",
                          }}
                        >
                          {num(res, "total_planning_latency_ms").toFixed(1)} ms
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Expert tax: +{num(res, "expert_inference_tax_ms").toFixed(1)} ms ·{" "}
                          {bool(res, "meets_control_hz", true) ? "MEETS HZ" : "MISSES HZ"}
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">Closed-Loop Rate &amp; VRAM</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "achieved_hz").toFixed(1)} Hz
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          VRAM: {num(res, "inference_vram_gb").toFixed(1)} GB · Train +
                          {num(res, "training_compute_overhead_pct").toFixed(1)}%
                        </span>
                      </div>
                      <div className="card" style={{ padding: 14 }}>
                        <span className="eyebrow">NAVSIM navhard EPDMS</span>
                        <strong className="num" style={{ fontSize: 26, fontFamily: "Fraunces, serif" }}>
                          {num(res, "estimated_navhard_epdms").toFixed(2)}
                        </strong>
                        <span className="mono" style={{ fontSize: 12, color: "#5e5045" }}>
                          Anchors: 38.1 → 41.0 (0h) → 43.9 (1000h)
                        </span>
                      </div>
                    </div>

                    {/* Inline SVG Planning Latency vs Control Period Bar */}
                    <svg
                      viewBox="0 0 560 124"
                      width="560"
                      height="124"
                      role="img"
                      aria-label="DriveMoT Backbone Latency plus Visual Expert Inference Tax versus Control Period Budget"
                      data-testid="wammot-latency-svg"
                      style={{
                        width: "100%",
                        height: "auto",
                        background: "#f4ede1",
                        borderRadius: 6,
                        border: "1px solid #dccfba",
                      }}
                    >
                      {(() => {
                        const backboneMs = num(res, "backbone_latency_ms");
                        const taxMs = num(res, "expert_inference_tax_ms");
                        const totalMs = num(res, "total_planning_latency_ms");
                        const budgetMs = Math.max(1, num(res, "control_budget_ms", 100));
                        const meets = bool(res, "meets_control_hz", true);
                        const scaleMax = Math.max(budgetMs * 1.2, totalMs * 1.15, 100);
                        const backboneW = (backboneMs / scaleMax) * 528;
                        const taxW = (taxMs / scaleMax) * 528;
                        const budgetX = 16 + (budgetMs / scaleMax) * 528;
                        return (
                          <>
                            <text x="16" y="24" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#211a16">
                              Planning Step: {backboneMs.toFixed(1)} ms Backbone + {taxMs.toFixed(1)} ms Expert Tax = {totalMs.toFixed(1)} ms ({meets ? "MEETS" : "EXCEEDS"} {budgetMs.toFixed(1)} ms budget)
                            </text>
                            <rect x="16" y="34" width="528" height="24" rx="3" fill="#ece4d5" stroke="#dccfba" />
                            <rect
                              x="16"
                              y="34"
                              width={Math.max(4, backboneW)}
                              height="24"
                              rx="3"
                              fill={meets ? "#266541" : "#3a2e26"}
                            />
                            {taxMs > 0 && (
                              <rect
                                x={16 + backboneW}
                                y="34"
                                width={Math.max(4, taxW)}
                                height="24"
                                rx="2"
                                fill="#a23026"
                              />
                            )}
                            <line
                              x1={budgetX}
                              y1="28"
                              x2={budgetX}
                              y2="66"
                              stroke="#211a16"
                              strokeWidth="2"
                              strokeDasharray="3 2"
                            />
                            <text x="16" y="84" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill="#5e5045">
                              Dashed line = {budgetMs.toFixed(1)} ms Control Period ({num(res, "target_hz").toFixed(0)} Hz) · Mode: {str(res, "expert_mode")}
                            </text>
                            <text x="16" y="104" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill="#211a16">
                              Teacher: {str(res, "teacher_type")} · GPU: {str(res, "gpu_tier")} · Unlabeled Video: {num(res, "unlabeled_video_hours")} hrs · Corruption: {num(res, "corruption_severity").toFixed(2)}
                            </text>
                          </>
                        );
                      })()}
                    </svg>

                    <div className="notice" style={{ marginTop: 14 }}>
                      <p className="eyebrow" style={{ color: "#211a16" }}>
                        Published Reference Anchors · {str(res, "source_citation", "DriveMoT (arXiv:2612.12541, 2026)")}
                      </p>
                      <p className="mono" style={{ margin: "6px 0 0", fontSize: 12, color: "#5e5045" }}>
                        NAVSIM navhard EPDMS: DriveMoT-DINO reaches 41.0 (+7.6% over strongest compared WAM) under NAVSIM-only training and scales +7.1% to 43.9 with 1,000 extra hours of unlabeled driving video — with strictly 0 ms inference latency tax because the frozen-teacher plug-in visual expert is omitted at deployment. Also validated on zero-shot nuScenes, closed-loop HUGSIM, and visual corruptions.
                      </p>
                    </div>
                  </>
                )}

                {disproof && (
                  <div className="notice falsifier" style={{ marginTop: 18 }}>
                    <p className="eyebrow" style={{ color: "#9b4019" }}>
                      Disproof Condition (What Would Prove This Wrong)
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 14, color: "#211a16" }}>{disproof}</p>
                  </div>
                )}
              </div>

              {/* Live SHA-256 Receipt Card */}
              <div className="receipt-box" data-testid="bench-receipt">
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
                  <strong>CRYPTOGRAPHIC AUDIT RECEIPT</strong>
                  <span>
                    hardware_validated: {String(bool(rcpt, "hardware_validated", false))} · claims_allowed:{" "}
                    {String(bool(rcpt, "claims_allowed", false))}
                  </span>
                </div>
                <div>
                  receipt_id: <strong data-testid="receipt-id">{rcptId}</strong>
                </div>
                <div className="receipt-hash" data-testid="receipt-sha256">
                  sha256: {sha}
                </div>
                {resp?.ledger_head && (
                  <div style={{ color: "#5e5045", wordBreak: "break-all" }}>
                    ledger_head:{" "}
                    {typeof resp.ledger_head === "string"
                      ? `${resp.ledger_head.slice(0, 24)}…`
                      : `#${resp.ledger_head.index} · ${resp.ledger_head.entry_hash.slice(0, 24)}…`}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function Sheet02BenchPage() {
  return (
    <Suspense fallback={<div className="wrap band">Loading 5-Plane Engineering Bench…</div>}>
      <BenchContent />
    </Suspense>
  );
}
