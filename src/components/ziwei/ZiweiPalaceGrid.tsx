"use client";

import type { ZiweiChart, ZiweiPalace, ZiweiStar } from "@/lib/ziwei/types";

/** 地支固定盘位（常见紫微方盘） */
const BRANCH_POS: Record<string, string> = {
  巳: "zw-p zw-tl",
  午: "zw-p zw-t2",
  未: "zw-p zw-t3",
  申: "zw-p zw-tr",
  辰: "zw-p zw-ml",
  酉: "zw-p zw-mr",
  卯: "zw-p zw-bl",
  戌: "zw-p zw-br-mid",
  寅: "zw-p zw-b1",
  丑: "zw-p zw-b2",
  子: "zw-p zw-b3",
  亥: "zw-p zw-b4",
};

const BRANCH_ORDER = ["巳", "午", "未", "申", "辰", "酉", "卯", "戌", "寅", "丑", "子", "亥"];

function StarLine({ stars, major }: { stars: ZiweiStar[]; major?: boolean }) {
  if (!stars.length) return null;
  return (
    <div className={`zw-stars ${major ? "major" : "minor"}`}>
      {stars.map((s) => (
        <span key={`${s.name}-${s.mutagen ?? ""}-${s.brightness ?? ""}`} className="zw-star">
          {s.name}
          {s.mutagen ? <i className={`zw-mut zw-${s.mutagen}`}>{s.mutagen}</i> : null}
          {s.brightness && major ? <em>{s.brightness}</em> : null}
        </span>
      ))}
    </div>
  );
}

function PalaceCell({
  palace,
  active,
  onSelect,
}: {
  palace: ZiweiPalace;
  active: boolean;
  onSelect: () => void;
}) {
  const cls = BRANCH_POS[palace.earthlyBranch] ?? "zw-p";
  return (
    <button
      type="button"
      className={`${cls}${active || palace.isSoulPalace ? " active" : ""}${palace.isSoulPalace ? " soul" : ""}`}
      onClick={onSelect}
    >
      <div className="zw-p-head">
        <strong>{palace.displayName}</strong>
        <span>
          {palace.heavenlyStem}
          {palace.earthlyBranch}
        </span>
      </div>
      <StarLine stars={palace.majorStars} major />
      <StarLine stars={[...palace.minorStars, ...palace.adjectiveStars].slice(0, 6)} />
      {palace.decadal ? (
        <div className="zw-decadal">
          {palace.decadal.range[0]}-{palace.decadal.range[1]} · {palace.decadal.heavenlyStem}
          {palace.decadal.earthlyBranch}
        </div>
      ) : null}
    </button>
  );
}

export function ZiweiPalaceGrid({
  chart,
  selected,
  onSelect,
}: {
  chart: ZiweiChart;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byBranch = new Map(chart.palaces.map((p) => [p.earthlyBranch, p]));

  return (
    <div className="zw-board">
      {BRANCH_ORDER.map((branch) => {
        const palace = byBranch.get(branch);
        if (!palace) return <div key={branch} className="zw-p empty" />;
        return (
          <PalaceCell
            key={branch}
            palace={palace}
            active={selected === palace.name}
            onSelect={() => onSelect(palace.name)}
          />
        );
      })}

      <div className="zw-center">
        <div className="zw-center-name">{chart.name}</div>
        <div className="zw-center-meta">
          {chart.gender} · {chart.fiveElementsClass}
        </div>
        <div className="zw-center-line">
          命主 {chart.soul} · 身主 {chart.body}
        </div>
        <div className="zw-center-line muted">农历 {chart.lunarDate}</div>
        <div className="zw-center-line muted">
          公历 {chart.solarDate} {chart.time}
        </div>
        {chart.trueSolarApplied ? (
          <div className="zw-center-line muted">真太阳时 {chart.trueSolarTime}</div>
        ) : null}
        {chart.birthPlace ? (
          <div className="zw-center-line muted zw-place">{chart.birthPlace}</div>
        ) : null}
        <div className="zw-center-line">
          生肖 {chart.zodiac} · {chart.sign}
        </div>
      </div>
    </div>
  );
}
