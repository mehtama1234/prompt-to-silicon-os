import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/decision",
  "/chaos",
  "/pipeline",
  "/optimizer",
  "/rollout",
  "/mech-interp",
  "/bench",
  "/sota",
  "/evidence",
  "/deck",
] as const;

test.describe("Prompt-to-Silicon OS — 11-Sheet E2E Verification", () => {
  test("all 11 sheets load with zero console errors, zero page errors, and zero horizontal overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.getByTestId("pts-root")).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow on ${route}`).toBeLessThanOrEqual(1);
    }

    expect(consoleErrors, "Console errors").toEqual([]);
    expect(pageErrors, "Uncaught page errors").toEqual([]);
  });

  test("Sheet 01 interactive Exploded/Assembled diagram toggle and layer selection work", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const toggle = page.getByTestId("diagram-toggle");
    await expect(toggle).toHaveText("Assembled view");
    await toggle.click();
    await expect(toggle).toHaveText("Exploded view");

    await page.getByTestId("diagram-layer-l1").click();
    await expect(page.getByTestId("diagram-callout")).toContainText("Wire & Transport");

    await page.getByTestId("diagram-layer-l5").click();
    await expect(page.getByTestId("diagram-callout")).toContainText("Silicon Roofline");
  });

  test("Sheet 02 5-Plane Bench runs live backend calls across all 5 tabs and renders SHA-256 receipts", async ({
    page,
  }) => {
    await page.goto("/bench", { waitUntil: "networkidle" });

    // Plane 1: LLM
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_llm_");
    await expect(page.getByTestId("receipt-sha256")).toContainText("sha256:");

    // Plane 2: SLM
    await page.getByTestId("tab-slm").click();
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_slm_");

    // Plane 3: Fabric
    await page.getByTestId("tab-fabric").click();
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_fabric_");

    // Plane 4: Streaming 3D (ReCoSplat)
    await page.getByTestId("tab-streaming3d").click();
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_streaming_3d_");
    await expect(page.getByTestId("receipt-sha256")).toContainText("sha256:");

    // Plane 5: WAM MoT & Expert Pruning (DriveMoT)
    await page.getByTestId("tab-wammot").click();
    await expect(page.getByTestId("wammot-latency-svg")).toBeVisible();
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_wam_mot_");
    await expect(page.getByTestId("receipt-sha256")).toContainText("sha256:");

    // Explicit button click stamps a fresh receipt
    await page.getByTestId("run-bench-btn").click();
    await expect(page.getByTestId("receipt-id")).toContainText("rcpt_wam_mot_");
  });

  test("Sheet 03 SOTA Atlas loads all 144 subtopics and filters by plane and search query", async ({
    page,
  }) => {
    await page.goto("/sota", { waitUntil: "networkidle" });

    await expect(page.getByTestId("sota-count")).toContainText("Showing 144 subtopics");

    await page.getByTestId("sota-plane-llm").click();
    await expect(page.getByTestId("sota-count")).toContainText("Showing 32 subtopics");

    await page.getByTestId("sota-plane-mech_interp").click();
    await expect(page.getByTestId("sota-count")).toContainText("Showing 48 subtopics");

    await page.getByTestId("sota-plane-all").click();
    await page.getByTestId("sota-search").fill("EAGLE");
    const countText = await page.getByTestId("sota-count").textContent();
    expect(countText).toContain("Showing");
    expect(countText).not.toContain("Showing 0 subtopics");
  });

  test("Sheet 04 Evidence Vault loads 36 labs, verifies intact chain, detects 1-byte tamper, and renders review gate", async ({
    page,
  }) => {
    await page.goto("/evidence", { waitUntil: "networkidle" });

    await expect(page.getByTestId("lab-card")).toHaveCount(36);
    await expect(page.getByTestId("download-bundle-btn")).toBeVisible();
    await expect(page.getByTestId("meaning-review-panel")).toBeVisible();

    await page.getByTestId("verify-intact-btn").click();
    await expect(page.getByTestId("audit-verify-result")).toContainText("VALID");

    await page.getByTestId("simulate-tamper-btn").click();
    await expect(page.getByTestId("audit-verify-result")).toContainText("TAMPER DETECTED");
  });

  test("Sheet 06 Unified Pipeline runs coupled 3-plane waterfall, stamps receipt, and executes manual + raw Prometheus telemetry calibration", async ({
    page,
  }) => {
    await page.goto("/pipeline", { waitUntil: "networkidle" });

    await expect(page.getByTestId("pipeline-waterfall-svg")).toBeVisible();
    await expect(page.getByTestId("pipeline-receipt-id")).not.toHaveText("—");
    await expect(page.getByTestId("pipeline-slo-verdict")).not.toHaveText("PENDING");

    // Re-run coupled simulation explicitly
    await page.getByTestId("run-pipeline-btn").click();
    await expect(page.getByTestId("pipeline-receipt-id")).not.toHaveText("—");

    // 5-Plane Embodied Physical-AI (ReCoSplat + DriveMoT) mode tab
    await page.getByTestId("embodied-mode-tab").click();
    await expect(page.getByTestId("embodied-waterfall-svg")).toBeVisible();
    await expect(page.getByTestId("embodied-verdict")).toContainText(
      /PASS_EMBODIED_BUDGET|BREACH_CONTROL_HZ|BREACH_EDGE_VRAM/
    );
    await expect(page.getByTestId("embodied-receipt-id")).toContainText("rcpt_embodied_5plane_");

    // Manual metrics calibration
    await page.getByTestId("load-sample-trace-btn").click();
    await page.getByTestId("run-calibration-btn").click();

    const calResult = page.getByTestId("calibration-result");
    await expect(calResult).toContainText(/WITHIN_15PCT_TOLERANCE|MODEL_DRIFT_DETECTED/);

    // Raw Prometheus / JSON trace ingestion flow
    await page.getByTestId("raw-trace-tab").click();
    await page.getByTestId("load-sample-prom-btn").click();
    await page.getByTestId("run-raw-ingest-btn").click();

    await expect(page.getByTestId("raw-parsed-summary")).toBeVisible();
    await expect(calResult).toContainText(/prometheus/i);
    await expect(calResult).toContainText(/WITHIN_15PCT_TOLERANCE|MODEL_DRIFT_DETECTED/);
  });

  test("Sheet 07 Optimizer sweeps 24-point Pareto frontier and runs A/B counterfactual diff with SHA-256 receipt", async ({
    page,
  }) => {
    await page.goto("/optimizer", { waitUntil: "networkidle" });

    // Section A: 24-point Pareto frontier scatter plot + summary
    await expect(page.getByTestId("pareto-scatter-svg")).toBeVisible();
    await expect(page.getByTestId("pareto-summary")).toContainText("24");

    await page.getByTestId("run-pareto-btn").click();
    await expect(page.getByTestId("pareto-summary")).toContainText("24");
    await expect(page.getByTestId("selected-candidate-callout")).toBeVisible();

    // Section B: Side-by-side A/B counterfactual diff + SHA-256 receipt
    await expect(page.getByTestId("compare-verdict")).not.toHaveText("PENDING");
    await expect(page.getByTestId("compare-receipt-id")).not.toHaveText("—");

    await page.getByTestId("run-compare-btn").click();
    await expect(page.getByTestId("compare-verdict")).not.toHaveText("PENDING");
    await expect(page.getByTestId("compare-receipt-id")).not.toHaveText("—");
    await expect(page.getByTestId("compare-receipt-sha256")).toContainText("sha256:");
  });

  test("Sheet 08 Fleet Rollout creates canary plan, promotes healthy gate, triggers auto-rollback on breach, and loads evidence passport", async ({
    page,
  }) => {
    await page.goto("/rollout", { waitUntil: "networkidle" });

    await expect(page.getByTestId("rollout-stage-svg")).toBeVisible();

    // 1. Create a fresh canary plan -> starts at SHADOW_0PCT
    await page.getByTestId("create-rollout-btn").click();
    await expect(page.getByTestId("rollout-stage-badge")).toHaveText("SHADOW_0PCT");

    // 2. Evaluate healthy gate -> promotes to CANARY_5PCT
    await page.getByTestId("eval-healthy-btn").click();
    await expect(page.getByTestId("rollout-stage-badge")).toHaveText("CANARY_5PCT");

    // 3. Evaluate breach gate -> triggers AUTO_ROLLBACK + renders diagnosis
    await page.getByTestId("eval-breach-btn").click();
    await expect(page.getByTestId("rollout-stage-badge")).toHaveText("ROLLED_BACK");

    const diagnosis = page.getByTestId("rollback-diagnosis");
    await expect(diagnosis).toBeVisible();
    await expect(diagnosis).toContainText(/Breached Invariants/i);
    await expect(diagnosis).toContainText(/Follow-Up Evidence Task/i);

    // 4. Load Evidence Passport (.md) preview
    await page.getByTestId("download-passport-btn").click();
    const passport = page.getByTestId("passport-preview");
    await expect(passport).toBeVisible();
    await expect(passport).toContainText(/Rollout Passport/i);
    await expect(passport).toContainText(/hardware_validated: false/i);
  });

  test("Sheet 09 Mech Interp Microscope renders MIB chart, runs probe nullspace rotation attack, and stamps SHA-256 receipt", async ({
    page,
  }) => {
    await page.goto("/mech-interp", { waitUntil: "networkidle" });

    await expect(page.getByTestId("probe-rotation-svg")).toBeVisible();
    await expect(page.getByTestId("mib-bar-svg")).toBeVisible();
    await expect(page.getByTestId("attribution-faithfulness-svg")).toBeVisible();
    await expect(page.getByTestId("mech-interp-verdict")).not.toHaveText("PENDING");
    await expect(page.getByTestId("mech-interp-receipt-id")).toContainText("rcpt_mech_interp_");
    await expect(page.getByTestId("mech-interp-receipt-sha256")).toContainText("sha256:");

    // Trigger Optimization Pressure Attack preset (150 steps, 92.4 deg rotation)
    await page.getByTestId("preset-probe-attack").click();
    await expect(page.getByTestId("probe-rotation-svg")).toContainText(/92\.4/);
    await expect(page.getByTestId("mech-interp-verdict")).not.toHaveText("PENDING");
    await expect(page.getByTestId("mech-interp-receipt-id")).toContainText("rcpt_mech_interp_");
    await expect(page.getByTestId("mech-interp-receipt-sha256")).toContainText("sha256:");
  });

  test("Sheet 10 Pre-Flight Decision Gate evaluates 5 invariants, blocks on probe rotation breach, and launches canary rollout from passing receipt", async ({
    page,
  }) => {
    await page.goto("/decision", { waitUntil: "networkidle" });

    // Auto-runs Canary-Ready Candidate on mount
    await expect(page.getByTestId("preflight-radar-svg")).toBeVisible();
    await expect(page.getByTestId("preflight-verdict")).toHaveText("GO_FOR_CANARY");
    await expect(page.getByTestId("preflight-receipt-id")).toContainText("rcpt_decision_preflight_");
    await expect(page.getByTestId("preflight-invariant-card")).toHaveCount(5);
    await expect(page.getByTestId("launch-canary-from-decision")).toBeEnabled();

    // Trigger Safety Probe Rotation Breach (150 steps / 92.4 deg) -> blocks canary launch
    await page.getByTestId("preset-preflight-safety-block").click();
    await expect(page.getByTestId("preflight-verdict")).toHaveText("BLOCK_SAFETY_OR_SLO");
    await expect(page.getByTestId("launch-canary-from-decision")).toBeDisabled();
    await expect(page.getByTestId("preflight-receipt-id")).toContainText("rcpt_decision_preflight_");

    // Return to Canary-Ready Candidate and launch canary rollout from passing receipt
    await page.getByTestId("preset-preflight-pass").click();
    await expect(page.getByTestId("preflight-verdict")).toHaveText("GO_FOR_CANARY");
    await expect(page.getByTestId("launch-canary-from-decision")).toBeEnabled();

    await page.getByTestId("launch-canary-from-decision").click();
    const banner = page.getByTestId("launched-rollout-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("SHADOW_0PCT");
    await expect(banner.locator('a[href="/rollout"]')).toBeVisible();
  });

  test("Sheet 11 Chaos War Room injects faults across planes, renders blast-radius SVG, watchdog action, post-mortem, and SHA-256 receipt", async ({
    page,
  }) => {
    await page.goto("/chaos", { waitUntil: "networkidle" });

    // Auto-runs roce_pfc_pause_storm on mount
    await expect(page.getByTestId("chaos-blast-svg")).toBeVisible();
    await expect(page.locator('[data-testid^="chaos-card-"]')).toHaveCount(6);
    await expect(page.getByTestId("chaos-card-roce_pfc_pause_storm")).toBeVisible();

    await expect(page.getByTestId("chaos-watchdog-action")).not.toHaveText("PENDING");
    await expect(page.getByTestId("chaos-receipt-id")).toContainText("rcpt_chaos_fault_");
    await expect(page.getByTestId("chaos-receipt-sha256")).toContainText("sha256:");

    const postmortem = page.getByTestId("chaos-postmortem");
    await expect(postmortem).toBeVisible();
    await expect(postmortem).toContainText(/hardware_validated[:=]\s*false/i);

    // Select a different scenario card and explicitly re-inject fault
    const secondCard = page.locator('[data-testid^="chaos-card-"]').nth(1);
    await secondCard.click();
    await expect(page.getByTestId("chaos-receipt-id")).toContainText("rcpt_chaos_fault_");

    await page.getByTestId("run-chaos-btn").click();
    await expect(page.getByTestId("chaos-blast-svg")).toBeVisible();
    await expect(page.getByTestId("chaos-watchdog-action")).not.toHaveText("PENDING");
    await expect(page.getByTestId("chaos-receipt-id")).toContainText("rcpt_chaos_fault_");
    await expect(page.getByTestId("chaos-receipt-sha256")).toContainText("sha256:");
  });
});



