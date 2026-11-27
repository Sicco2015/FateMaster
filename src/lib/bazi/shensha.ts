import {
  BA_ZHUAN,
  GUO_YIN,
  HONG_LUAN,
  HUA_GAI,
  JIN_YU,
  LIU_XIU,
  SHEN_SHA_DESC,
  TAI_JI,
  TAO_HUA,
  TIAN_DE,
  TIAN_YI,
  WEN_CHANG,
  YI_MA,
} from "./constants";

export interface ShenShaItem {
  name: string;
  desc: string;
  type: "吉" | "煞";
}

export interface ShenShaByPillar {
  year: ShenShaItem[];
  month: ShenShaItem[];
  day: ShenShaItem[];
  hour: ShenShaItem[];
}

function pushUnique(
  map: Record<string, ShenShaItem[]>,
  pillar: keyof ShenShaByPillar,
  name: string,
) {
  const meta = SHEN_SHA_DESC[name];
  if (!meta) return;
  if (map[pillar]!.some((x) => x.name === name)) return;
  map[pillar]!.push({ name, desc: meta.desc, type: meta.type });
}

export function analyzeShenSha(input: {
  dayStem: string;
  yearBranch: string;
  monthBranch: string;
  dayBranch: string;
  hourBranch: string;
  yearGZ: string;
  monthGZ: string;
  dayGZ: string;
  hourGZ: string;
}): ShenShaByPillar {
  const pillars: ShenShaByPillar = { year: [], month: [], day: [], hour: [] };
  const branchOf = {
    year: input.yearBranch,
    month: input.monthBranch,
    day: input.dayBranch,
    hour: input.hourBranch,
  } as const;

  const markBranch = (target: string | undefined, name: string) => {
    if (!target) return;
    (Object.keys(branchOf) as Array<keyof typeof branchOf>).forEach((k) => {
      if (branchOf[k] === target) pushUnique(pillars, k, name);
    });
  };

  // 天乙
  for (const z of TIAN_YI[input.dayStem] ?? []) markBranch(z, "天乙贵人");
  // 太极
  for (const z of TAI_JI[input.dayStem] ?? []) markBranch(z, "太极贵人");
  // 文昌
  markBranch(WEN_CHANG[input.dayStem], "文昌贵人");
  // 国印 / 金舆
  markBranch(GUO_YIN[input.dayStem], "国印贵人");
  markBranch(JIN_YU[input.dayStem], "金舆");

  // 以年支为基准
  markBranch(YI_MA[input.yearBranch], "驿马");
  markBranch(HUA_GAI[input.yearBranch], "华盖");
  markBranch(TAO_HUA[input.yearBranch], "桃花");
  markBranch(HONG_LUAN[input.yearBranch], "红鸾");

  // 天德合：月支对应天德，看干支是否合到
  const tianDe = TIAN_DE[input.monthBranch];
  if (tianDe) {
    (["year", "month", "day", "hour"] as const).forEach((k) => {
      const gz =
        k === "year"
          ? input.yearGZ
          : k === "month"
            ? input.monthGZ
            : k === "day"
              ? input.dayGZ
              : input.hourGZ;
      if (gz.includes(tianDe)) pushUnique(pillars, k, "天德合");
    });
  }

  // 日柱特殊日
  if (LIU_XIU.has(input.dayGZ)) pushUnique(pillars, "day", "六秀日");
  if (BA_ZHUAN.has(input.dayGZ)) pushUnique(pillars, "day", "八专日");

  // 简化劫煞/亡神：三合局驿马前一位为劫煞，后一位为亡神（常用口诀）
  const jieShaMap: Record<string, string> = {
    寅: "亥", 午: "亥", 戌: "亥",
    巳: "寅", 酉: "寅", 丑: "寅",
    申: "巳", 子: "巳", 辰: "巳",
    亥: "申", 卯: "申", 未: "申",
  };
  const wangShenMap: Record<string, string> = {
    寅: "巳", 午: "巳", 戌: "巳",
    巳: "申", 酉: "申", 丑: "申",
    申: "亥", 子: "亥", 辰: "亥",
    亥: "寅", 卯: "寅", 未: "寅",
  };
  markBranch(jieShaMap[input.yearBranch], "劫煞");
  markBranch(wangShenMap[input.yearBranch], "亡神");

  // 寡宿（简化：以年支对宫）
  const guaSu: Record<string, string> = {
    寅: "丑", 卯: "子", 辰: "亥", 巳: "戌", 午: "酉", 未: "申",
    申: "未", 酉: "午", 戌: "巳", 亥: "辰", 子: "卯", 丑: "寅",
  };
  markBranch(guaSu[input.yearBranch], "寡宿");

  // 红艳煞（简化按日干）
  const hongYan: Record<string, string> = {
    甲: "午", 乙: "申", 丙: "寅", 丁: "未", 戊: "辰",
    己: "辰", 庚: "戌", 辛: "酉", 壬: "子", 癸: "申",
  };
  markBranch(hongYan[input.dayStem], "红艳煞");

  // 福星 / 德秀 / 天厨 — 轻量补充
  const fuXing: Record<string, string[]> = {
    甲: ["寅", "子"], 乙: ["丑", "亥"], 丙: ["寅", "子"], 丁: ["亥"],
    戊: ["申"], 己: ["未"], 庚: ["午"], 辛: ["巳"], 壬: ["辰"], 癸: ["丑", "卯"],
  };
  for (const z of fuXing[input.dayStem] ?? []) markBranch(z, "福星贵人");

  const tianChu: Record<string, string> = {
    甲: "巳", 乙: "午", 丙: "巳", 丁: "午", 戊: "申",
    己: "酉", 庚: "亥", 辛: "子", 壬: "寅", 癸: "卯",
  };
  markBranch(tianChu[input.dayStem], "天厨贵人");

  // 德秀贵人（简化：月令秀气）
  const deXiuMonth: Record<string, string[]> = {
    寅: ["丙", "丁", "戊", "癸"], 卯: ["丙", "丁", "戊", "癸"],
    巳: ["壬", "癸", "庚", "乙"], 午: ["壬", "癸", "庚", "乙"],
    申: ["甲", "乙", "戊", "丁"], 酉: ["甲", "乙", "戊", "丁"],
    亥: ["丙", "丁", "己", "辛"], 子: ["丙", "丁", "己", "辛"],
  };
  const show = deXiuMonth[input.monthBranch] ?? [];
  (["year", "month", "day", "hour"] as const).forEach((k) => {
    const stem =
      k === "year"
        ? input.yearGZ[0]
        : k === "month"
          ? input.monthGZ[0]
          : k === "day"
            ? input.dayGZ[0]
            : input.hourGZ[0];
    if (stem && show.includes(stem)) pushUnique(pillars, k, "德秀贵人");
  });

  return pillars;
}
