import {
  AN_HE,
  LIU_CHONG,
  LIU_HE,
  SAN_HE,
  SAN_HUI,
  SELF_XING,
  XING_PAIRS,
} from "./constants";

export interface ChartRelation {
  type: string;
  label: string;
  from: "year" | "month" | "day" | "hour";
  to: "year" | "month" | "day" | "hour";
  detail: string;
}

const PILLAR_KEYS = ["year", "month", "day", "hour"] as const;

export function analyzeRelations(branches: {
  year: string;
  month: string;
  day: string;
  hour: string;
}): ChartRelation[] {
  const items: ChartRelation[] = [];
  const list = PILLAR_KEYS.map((k) => ({ key: k, zhi: branches[k] }));

  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!;
      const b = list[j]!;

      for (const [x, y] of LIU_CHONG) {
        if ((a.zhi === x && b.zhi === y) || (a.zhi === y && b.zhi === x)) {
          items.push({
            type: "六冲",
            label: "地支六冲",
            from: a.key,
            to: b.key,
            detail: `${a.zhi}${b.zhi}冲`,
          });
        }
      }

      for (const pair of XING_PAIRS) {
        if (
          (a.zhi === pair.a && b.zhi === pair.b) ||
          (a.zhi === pair.b && b.zhi === pair.a)
        ) {
          items.push({
            type: "相刑",
            label: pair.label,
            from: a.key,
            to: b.key,
            detail: `${a.zhi}${b.zhi}刑(${pair.label})`,
          });
        }
      }

      if (a.zhi === b.zhi && SELF_XING.has(a.zhi)) {
        items.push({
          type: "自刑",
          label: "自刑",
          from: a.key,
          to: b.key,
          detail: `${a.zhi}${b.zhi}自刑`,
        });
      }

      for (const [x, y, hua] of LIU_HE) {
        if ((a.zhi === x && b.zhi === y) || (a.zhi === y && b.zhi === x)) {
          items.push({
            type: "六合",
            label: "地支六合",
            from: a.key,
            to: b.key,
            detail: `${a.zhi}${b.zhi}合化${hua}`,
          });
        }
      }

      for (const [x, y] of AN_HE) {
        if ((a.zhi === x && b.zhi === y) || (a.zhi === y && b.zhi === x)) {
          items.push({
            type: "暗合",
            label: "暗合",
            from: a.key,
            to: b.key,
            detail: `${a.zhi}${b.zhi}暗合`,
          });
        }
      }
    }
  }

  // 三合 / 三会 / 拱局（缺一角）
  for (const [a, b, c, el] of SAN_HE) {
    const hits = list.filter((p) => [a, b, c].includes(p.zhi));
    const uniq = new Set(hits.map((h) => h.zhi));
    if (uniq.size === 3) {
      items.push({
        type: "三合",
        label: `三合${el}局`,
        from: hits[0]!.key,
        to: hits[hits.length - 1]!.key,
        detail: `${[...uniq].join("")}三合${el}局`,
      });
    } else if (uniq.size === 2) {
      const missing = [a, b, c].find((z) => !uniq.has(z))!;
      items.push({
        type: "拱局",
        label: `拱${el}局`,
        from: hits[0]!.key,
        to: hits[1]!.key,
        detail: `拱${el}局(缺${missing})`,
      });
    }
  }

  for (const [a, b, c, el] of SAN_HUI) {
    const hits = list.filter((p) => [a, b, c].includes(p.zhi));
    const uniq = new Set(hits.map((h) => h.zhi));
    if (uniq.size === 3) {
      items.push({
        type: "三会",
        label: `三会${el}方`,
        from: hits[0]!.key,
        to: hits[hits.length - 1]!.key,
        detail: `${[...uniq].join("")}三会${el}方`,
      });
    } else if (uniq.size === 2) {
      items.push({
        type: "拱会",
        label: `拱会${el === "木" ? "东方木" : el === "火" ? "南方火" : el === "金" ? "西方金" : "北方水"}`,
        from: hits[0]!.key,
        to: hits[1]!.key,
        detail: `拱会${el}方`,
      });
    }
  }

  return items;
}
