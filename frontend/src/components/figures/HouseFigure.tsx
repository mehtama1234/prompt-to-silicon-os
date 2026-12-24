import { benchFigure, defsFigure, evidenceFigure, homeFigure } from "./houseFigures.generated";

const FIGURES = { home: homeFigure, bench: benchFigure, evidence: evidenceFigure } as const;

/** A house-style drawing built at build time by scripts/house_figures/build.py (static SVG plus HTML callouts). */
export function HouseFigure({ name }: { name: keyof typeof FIGURES }) {
  return (
    <div
      className="house-figure"
      data-testid={`house-figure-${name}`}
      dangerouslySetInnerHTML={{ __html: defsFigure + FIGURES[name] }}
    />
  );
}
