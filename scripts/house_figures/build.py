"""Build the house-style drawings for the three key pages.

    python3 scripts/house_figures/build.py

Writes frontend/src/components/figures/houseFigures.generated.ts. Never edit that file by hand: change this script and
rerun it. Drawings use the vendored drawkit (house kit, MIT, see drawkit/LICENSE). They carry no numbers, so each is
labelled "Illustrative". Every callout name is taken word for word from the page it sits on.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from drawkit import Scene, defs  # noqa: E402

LABELS = ("Measured", "Simulated", "Planning estimate", "Assumed", "Not known", "Illustrative")
OUT = HERE.parents[1] / "frontend" / "src" / "components" / "figures" / "houseFigures.generated.ts"


def home() -> str:
    """The six layers from the README's "Start Here" list, lifted apart along dashed guides. No rust here: on the
    overview the one rust mark is the selected slab of the interactive stack."""
    S = Scene(13, gp=False)
    S.shadow(0, 0, 9, 7, 1.4, 1.4)
    gap = 2.2
    names = ["Large Language Model Serving", "Small Model Routing", "Server-to-Server Network Links",
             "Live 3D Scene Updates", "Robot & Self-Driving Video Control", "Inside-the-Model Safety Checks"]
    for (px, py) in ((0, 7), (9, 7), (9, 0)):
        S.line((px, py, .5), (px, py, 5 * gap), "dash", key=-5)
    for k in range(6):
        S.sub(f"layer {k + 1}")
        S.box(0, 0, k * gap, 9, 7, .5, key=k * 10)
        S.flat([(1, 1, k * gap + .501), (8, 1, k * gap + .501), (8, 6, k * gap + .501), (1, 6, k * gap + .501)], "ln-fill", key=k * 10 + 1)
    # layer 1 at the bottom, 6 at the top; labels alternate sides so they never touch
    for k in range(6):
        z = k * gap + .25
        if k % 2 == 0:
            S.callout((9, 3.5, z), 50, -6, str(k + 1), names[k], side="right")
        else:
            S.callout((0, 7, z), -50, 6, str(k + 1), names[k], side="left")
    return S.figure("Six layers a request passes through, stacked from layer 1 at the bottom to layer 6 at the top",
                    "Illustrative", caption="Every request passes through six physical layers.", labels_ok=LABELS)


def bench() -> str:
    """One lever on the control deck (the one rust mark on the calculator page), the readout it moves, and the
    receipt each run appends. Live hardware is drawn as a gap: not run."""
    S = Scene(14, gp=False)
    S.slab(0, 0, 26, 12, .6, grid=2)
    z = .6
    S.sub("control deck")
    S.shadow(2, 3, 6, 6, .8, .8)
    S.box(2, 3, z, 6, 6, 2.2, key=10)
    S.sub("lever")
    S.box(4.4, 5.4, z + 2.2, 1.2, 1.2, .3, cls="focus", key=20)
    S.prism((5, 6, z + 2.5), (5, 6, z + 5.2), {"n": 8, "r": .22}, cls="focus", key=21)
    S.ball((5, 6, z + 5.4), .5, cls="focus", key=22)
    S.sub("wire")
    S.path([(8, 6, z + .6), (11, 6, z + .6)], "dash", key=5)
    S.sub("readout")
    S.shadow(11, 3, 7, 6, .8, .8)
    S.box(11, 3, z, 7, 6, 3.4, key=30)
    for i, h in enumerate((1.2, 2.0, 1.6)):
        S.box(12 + i * 2, 4.4, z + 3.4, 1.2, 1.2, h, key=40 + i)
    S.sub("receipt")
    S.path([(18, 6, z + .6), (20.5, 6, z + .6)], "dash", key=6)
    S.box(20.5, 4.5, z, 3.2, 3, .25, key=50)
    S.box(20.7, 4.7, z + .25, 2.8, 2.6, .25, key=51)
    S.ghost(20.5, 9, z, 3.2, 2.4, 2.4, key=60)
    S.callout((5, 6, z + 5.4), -60, -40, "A", "Control Deck", state="focus", side="left")
    S.callout((14.5, 4.4, z + 4.6), 10, -70, "B", "Deterministic Zero-GPU Readout", side="above")
    S.callout((22, 4.5, z + .5), 30, -50, "C", "Cryptographic Audit Receipt", side="above")
    S.callout((22, 11.4, z + 1.2), 20, 40, "D", "Live hardware", "Not run", state="notrun", side="below")
    return S.figure("A lever on the control deck moves the readout, and each run adds a receipt; live hardware is not run",
                    "Illustrative", caption="Simulation is not live hardware", labels_ok=LABELS)


def evidence() -> str:
    """Receipts sealed into a chain; one receipt is lifted for the 1-byte tamper test (the one rust mark on the
    evidence page). The human review gate sits at the end; live chip counters are drawn as a gap."""
    S = Scene(14, gp=False)
    S.slab(0, 0, 28, 10, .6, grid=2)
    z = .6
    xs = (1.5, 6.5, 11.5, 16.5)
    for i, x in enumerate(xs):
        lift = 3.2 if i == 2 else 0
        S.sub(f"receipt {i + 1}")
        S.shadow(x, 3.5, 3.4, 3, .6, .6)
        S.box(x, 3.5, z + lift, 3.4, 3, 1.4, cls="focus" if i == 2 else "", key=10 + i * 10)
        if i < 3:
            S.sub(f"link {i + 1}")
            S.path([(x + 3.4, 5, z + .7), (xs[i + 1], 5, z + .7)], "ln", key=5 + i * 10)
    S.sub("review gate")
    S.box(22, 3, z, .6, 4, 3.6, key=60)
    S.box(25.4, 3, z, .6, 4, 3.6, key=61)
    S.box(22, 3, z + 3.6, 4, 4, .5, key=62)
    S.sub("not run")
    S.ghost(22.5, 7.6, z, 3.4, 2, 1.8, key=70)
    S.callout((3.2, 3.5, z + 1.4), 10, -60, "1", "SHA-256 Hash-Chained Audit Ledger", side="above")
    S.callout((13.2, 3.5, z + 4.6), 0, -60, "2", "1-byte tamper detection", state="focus", side="above")
    S.callout((24, 3, z + 4.1), 20, -60, "3", "Human Meaning Review Gate", side="above")
    S.callout((24, 9.6, z + 1), -10, 40, "4", "Live GPU Chip Counters", "Not run", state="notrun", side="below")
    return S.figure("Receipts linked in a chain, one lifted for the tamper test, ending at the human review gate; live chip counters are not run",
                    "Illustrative", caption="Changing one byte anywhere breaks the verification check.", labels_ok=LABELS)


def main() -> int:
    figs = {"defs": defs(), "home": home(), "bench": bench(), "evidence": evidence()}
    # The stage scrolls sideways on a phone, so it must take keyboard focus and have a name.
    for k in ("home", "bench", "evidence"):
        figs[k] = figs[k].replace('<div class="hk-stage"', '<div class="hk-stage" tabindex="0" role="region" aria-label="Drawing (scrolls sideways on a small screen)"', 1)
    body = "".join(f"export const {k}Figure = {json.dumps(v)};\n" for k, v in figs.items())
    OUT.write_text("// Generated by scripts/house_figures/build.py. Do not edit by hand: change the script and rerun it.\n" + body, encoding="utf-8")
    print(f"wrote {OUT.relative_to(HERE.parents[1])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
