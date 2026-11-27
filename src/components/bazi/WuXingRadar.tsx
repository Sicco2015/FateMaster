"use client";

import type { WuXingStat } from "@/lib/bazi/types";

const ORDER = ["木", "火", "土", "金", "水"] as const;

export function WuXingRadar({ data }: { data: WuXingStat[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const cx = 90;
  const cy = 90;
  const r = 70;

  const points = ORDER.map((el, i) => {
    const stat = data.find((d) => d.element === el);
    const value = (stat?.count ?? 0) / max;
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return {
      el,
      x: cx + Math.cos(angle) * r * value,
      y: cy + Math.sin(angle) * r * value,
      lx: cx + Math.cos(angle) * (r + 14),
      ly: cy + Math.sin(angle) * (r + 14),
      count: stat?.count ?? 0,
      relation: stat?.relation ?? "",
    };
  });

  const poly = points.map((p) => `${p.x},${p.y}`).join(" ");
  const grid = [0.25, 0.5, 0.75, 1].map((scale) =>
    ORDER.map((_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return `${cx + Math.cos(angle) * r * scale},${cy + Math.sin(angle) * r * scale}`;
    }).join(" "),
  );

  return (
    <div className="wuxing-wrap">
      <svg viewBox="0 0 180 180" className="wuxing-svg" aria-label="五行雷达图">
        {grid.map((g) => (
          <polygon key={g} points={g} className="wuxing-grid" />
        ))}
        {ORDER.map((_, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={cx + Math.cos(angle) * r}
              y2={cy + Math.sin(angle) * r}
              className="wuxing-axis"
            />
          );
        })}
        <polygon points={poly} className="wuxing-area" />
        {points.map((p) => (
          <g key={p.el}>
            <circle cx={p.x} cy={p.y} r="3.5" className="wuxing-dot" />
            <text x={p.lx} y={p.ly} textAnchor="middle" dominantBaseline="middle" className="wuxing-label">
              {p.el}
            </text>
          </g>
        ))}
      </svg>
      <div className="wuxing-stats">
        {points.map((p) => (
          <div key={p.el} className="wuxing-stat">
            <strong>
              {p.el} {p.count}
            </strong>
            <span>{p.relation}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
