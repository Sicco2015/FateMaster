import { Lunar, Solar } from "lunar-typescript";
import {
  BRANCH_ELEMENT,
  BRANCH_TRAIT,
  HIDDEN_STEM_WEIGHT,
  STEM_ELEMENT,
  STEM_TRAIT,
  TEN_GOD_MEANING,
  elementRelation,
} from "./constants";
import { analyzeRelations } from "./relations";
import { analyzeShenSha } from "./shensha";
import { applyTrueSolarTime } from "./true-solar";
import type {
  BaziChart,
  BaziInput,
  LiuNianItem,
  LiuYueItem,
  MajorCycleDetail,
  StemBranch,
  TenGodDetail,
  TransitionPoint,
  WuXingStat,
} from "./types";

function tenGod(dayStem: string, otherStem: string): string {
  if (dayStem === otherStem) return "比肩";
  const dayEl = STEM_ELEMENT[dayStem];
  const otherEl = STEM_ELEMENT[otherStem];
  if (!dayEl || !otherEl) return "未知";

  const yang = "甲丙戊庚壬".includes(dayStem);
  const otherYang = "甲丙戊庚壬".includes(otherStem);
  const samePolarity = yang === otherYang;

  const generates: Record<string, string> = {
    木: "火", 火: "土", 土: "金", 金: "水", 水: "木",
  };
  const overcomes: Record<string, string> = {
    木: "土", 火: "金", 土: "水", 金: "木", 水: "火",
  };

  if (dayEl === otherEl) return samePolarity ? "比肩" : "劫财";
  if (generates[dayEl] === otherEl) return samePolarity ? "食神" : "伤官";
  if (overcomes[dayEl] === otherEl) return samePolarity ? "偏财" : "正财";
  if (generates[otherEl] === dayEl) return samePolarity ? "偏印" : "正印";
  if (overcomes[otherEl] === dayEl) return samePolarity ? "七杀" : "正官";
  return "未知";
}

function toStemBranch(
  ganZhi: string,
  nayin: string,
  dayStem: string,
  hidden: string[],
  diShi?: string,
  isDay = false,
): StemBranch {
  const stem = ganZhi[0] ?? "";
  const branch = ganZhi[1] ?? "";
  return {
    stem,
    branch,
    stemElement: STEM_ELEMENT[stem] ?? "",
    branchElement: BRANCH_ELEMENT[branch] ?? "",
    nayin,
    tenGod: isDay ? "日主" : tenGod(dayStem, stem),
    hiddenStems: hidden,
    hiddenTenGods: hidden.map((h) => tenGod(dayStem, h)),
    diShi,
  };
}

function resolveLunar(
  input: BaziInput,
  y: number,
  m: number,
  d: number,
  h: number,
  mi: number,
) {
  if (input.calendarType === "lunar") {
    return Lunar.fromYmdHms(y, m, d, h, mi, 0);
  }
  return Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar();
}

function toneOf(god: string): "顺" | "挑战" {
  return ["正财", "偏财", "食神", "正印", "偏印", "比肩"].includes(god)
    ? "顺"
    : "挑战";
}

function tipForGod(god: string): string {
  if (["正官", "七杀", "伤官", "劫财"].includes(god)) return "需谨慎行事";
  if (["正财", "偏财", "食神"].includes(god)) return "注意把握机会";
  if (["正印", "偏印"].includes(god)) return "利于学习进修";
  return "平稳过渡，稳中求进";
}

function buildWuXing(pillars: StemBranch[], dayEl: string): WuXingStat[] {
  const counts: Record<string, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of pillars) {
    if (p.stemElement) counts[p.stemElement] = (counts[p.stemElement] ?? 0) + 1;
    // hidden stems lighter weight
    for (const h of p.hiddenStems) {
      const el = STEM_ELEMENT[h];
      if (el) counts[el] = (counts[el] ?? 0) + 0.5;
    }
  }
  return (["木", "火", "土", "金", "水"] as const).map((element) => ({
    element,
    count: Math.round((counts[element] ?? 0) * 10) / 10,
    relation: elementRelation(dayEl, element),
  }));
}

function buildTenGodDetails(
  pillars: Array<{ key: TenGodDetail["pillar"]; label: string; data: StemBranch }>,
): { details: TenGodDetail[]; summary: Record<string, number> } {
  const summary: Record<string, number> = {};
  const details = pillars.map(({ key, label, data }) => {
    const items: TenGodDetail["items"] = [];
    if (key !== "day") {
      items.push({
        name: data.tenGod,
        kind: "主星",
        meaning: TEN_GOD_MEANING[data.tenGod] ?? "",
      });
      summary[data.tenGod] = (summary[data.tenGod] ?? 0) + 1;
    } else {
      items.push({
        name: "比肩",
        kind: "主星",
        percent: 100,
        meaning: TEN_GOD_MEANING["比肩"],
      });
      summary["比肩"] = (summary["比肩"] ?? 0) + 1;
    }

    const weights = HIDDEN_STEM_WEIGHT[data.branch] ?? data.hiddenStems.map(() => 50);
    data.hiddenStems.forEach((stem, idx) => {
      const god = data.hiddenTenGods[idx] ?? tenGod(pillars[2]!.data.stem, stem);
      const percent = weights[idx] ?? 50;
      items.push({
        name: god,
        kind: "藏干",
        percent,
        meaning: `${stem}藏 · ${TEN_GOD_MEANING[god] ?? ""}`,
      });
      summary[god] = (summary[god] ?? 0) + 1;
    });

    return { pillar: key, pillarLabel: label, items };
  });

  return { details, summary };
}

function formatSolarYmd(s: {
  toYmd?: () => string;
  getYear(): number;
  getMonth(): number;
  getDay(): number;
}) {
  if (typeof s.toYmd === "function") return s.toYmd();
  return `${s.getYear()}-${String(s.getMonth()).padStart(2, "0")}-${String(s.getDay()).padStart(2, "0")}`;
}

/** 以节令划分的流月（寅月立春起），附带公历起止 */
function buildLiuYueByJie(focusYear: number, dayStem: string): LiuYueItem[] {
  const jieNames = [
    "立春", "惊蛰", "清明", "立夏", "芒种", "小暑",
    "立秋", "白露", "寒露", "立冬", "大雪", "小寒",
  ] as const;

  const tableThis = Solar.fromYmd(focusYear, 6, 1).getLunar().getJieQiTable();
  const tableNext = Solar.fromYmd(focusYear + 1, 6, 1).getLunar().getJieQiTable();

  const resolveJie = (name: string, preferNext = false): InstanceType<typeof Solar> | null => {
    if (preferNext) return tableNext[name] ?? tableThis[name] ?? null;
    return tableThis[name] ?? tableNext[name] ?? null;
  };

  const startList = jieNames.map((name) => {
    // 小寒落在次年公历 1 月，需取下一年节气表
    const solar = resolveJie(name, name === "小寒");
    return { name, solar };
  });

  const nextLiChun = resolveJie("立春", true);
  const result: LiuYueItem[] = [];

  for (let index = 0; index < startList.length; index++) {
    const item = startList[index]!;
    if (!item.solar) continue;

    const endObj =
      index < startList.length - 1 ? startList[index + 1]!.solar : nextLiChun;
    if (!endObj) continue;

    // 节令时刻之后才换月：次日取月柱，避免节令当日时刻前仍属上月
    const monthGZ = item.solar.next(1).getLunar().getEightChar().getMonth();
    const stem = monthGZ[0] ?? "";
    const branch = monthGZ[1] ?? "";
    const solarStartDate = formatSolarYmd(item.solar);
    const solarEndDate = formatSolarYmd(endObj);
    const solarDateRange = `${solarStartDate} 至 ${solarEndDate}`;

    result.push({
      index,
      name: item.name,
      ganZhi: monthGZ,
      stem,
      branch,
      stemElement: STEM_ELEMENT[stem] ?? "",
      branchElement: BRANCH_ELEMENT[branch] ?? "",
      tenGod: tenGod(dayStem, stem),
      startSolar: solarStartDate,
      endSolar: solarEndDate,
      solarRange: solarDateRange,
      startLunar: item.solar.getLunar().toString(),
    });
  }

  return result;
}

export function calculateBazi(input: BaziInput): BaziChart {
  const minute = input.minute ?? 0;
  const utcOffsetHours = input.utcOffsetHours ?? 8;
  const useTrueSolar = input.useTrueSolarTime !== false;

  const corrected = useTrueSolar
    ? applyTrueSolarTime(
        input.year, input.month, input.day, input.hour, minute,
        input.longitude, utcOffsetHours,
      )
    : applyTrueSolarTime(
        input.year, input.month, input.day, input.hour, minute,
        undefined, utcOffsetHours,
      );

  const lunar = resolveLunar(
    input,
    corrected.year, corrected.month, corrected.day,
    corrected.hour, corrected.minute,
  );

  const eight = lunar.getEightChar();
  const dayStem = eight.getDayGan();

  const year = toStemBranch(
    eight.getYear(), eight.getYearNaYin(), dayStem,
    eight.getYearHideGan(), eight.getYearDiShi(),
  );
  const month = toStemBranch(
    eight.getMonth(), eight.getMonthNaYin(), dayStem,
    eight.getMonthHideGan(), eight.getMonthDiShi(),
  );
  const day = toStemBranch(
    eight.getDay(), eight.getDayNaYin(), dayStem,
    eight.getDayHideGan(), eight.getDayDiShi(), true,
  );
  const hour = toStemBranch(
    eight.getTime(), eight.getTimeNaYin(), dayStem,
    eight.getTimeHideGan(), eight.getTimeDiShi(),
  );

  const solar = lunar.getSolar();
  const gender = input.gender === "female" ? 0 : 1;
  const yun = eight.getYun(gender);
  const startSolar = yun.getStartSolar();

  const daYunList = yun.getDaYun(12);
  const nowYear = new Date().getFullYear();

  const majorCycles: MajorCycleDetail[] = daYunList
    .map((dy, index) => {
      const gz = dy.getGanZhi() || "";
      if (!gz || gz.length < 2) return null;
      const stem = gz[0]!;
      const branch = gz[1]!;
      return {
        index,
        stem,
        branch,
        ganZhi: gz,
        tenGod: tenGod(dayStem, stem),
        startAge: dy.getStartAge(),
        endAge: dy.getEndAge(),
        startYear: dy.getStartYear(),
        endYear: dy.getEndYear(),
        stemElement: STEM_ELEMENT[stem] ?? "",
        branchElement: BRANCH_ELEMENT[branch] ?? "",
        stemTrait: STEM_TRAIT[stem] ?? "",
        branchTrait: BRANCH_TRAIT[branch] ?? "",
        isCurrent: nowYear >= dy.getStartYear() && nowYear <= dy.getEndYear(),
      } satisfies MajorCycleDetail;
    })
    .filter((x): x is MajorCycleDetail => !!x)
    .slice(0, 11);

  // 流年：取当前大运或全部大运拼接，覆盖约 1-40 岁
  const liuNian: LiuNianItem[] = [];
  for (const dy of daYunList) {
    if (!dy.getGanZhi()) continue;
    for (const ln of dy.getLiuNian(10)) {
      const gz = ln.getGanZhi();
      if (!gz) continue;
      const stem = gz[0]!;
      const branch = gz[1]!;
      const god = tenGod(dayStem, stem);
      liuNian.push({
        year: ln.getYear(),
        age: ln.getAge(),
        ganZhi: gz,
        stem,
        branch,
        tenGod: god,
        stemElement: STEM_ELEMENT[stem] ?? "",
        branchElement: BRANCH_ELEMENT[branch] ?? "",
        tip: tipForGod(god),
      });
    }
  }
  liuNian.sort((a, b) => a.year - b.year);
  const liuNianUnique = liuNian
    .filter((item, idx, arr) => arr.findIndex((x) => x.year === item.year) === idx)
    .filter((x) => x.age >= 1 && x.age <= 45)
    .slice(0, 45);

  const transitions: TransitionPoint[] = [];
  for (let i = 1; i < liuNianUnique.length; i++) {
    const prev = liuNianUnique[i - 1]!;
    const curr = liuNianUnique[i]!;
    if (prev.tenGod === curr.tenGod) continue;
    const fromTone = toneOf(prev.tenGod);
    const toTone = toneOf(curr.tenGod);
    if (fromTone === toTone) continue;
    transitions.push({
      year: curr.year,
      age: curr.age,
      from: prev.tenGod,
      to: curr.tenGod,
      fromTone,
      toTone,
      advice:
        toTone === "挑战"
          ? "提前准备应对挑战"
          : "即将迎来发展机遇",
    });
  }

  // 流月：取当前流年或默认出生年后第 N 年附近
  const focusYear =
    liuNianUnique.find((x) => x.year === nowYear)?.year ??
    liuNianUnique.find((x) => x.age >= 30)?.year ??
    liuNianUnique[0]?.year ??
    solar.getYear();

  // 流月：按节令换月（立春起），并标注公历起止日期
  const liuYue = buildLiuYueByJie(focusYear, dayStem);

  const pillarPack = [
    { key: "year" as const, label: "年柱 · 祖辈童年", data: year },
    { key: "month" as const, label: "月柱 · 父母青年", data: month },
    { key: "day" as const, label: "日柱 · 自身配偶", data: day },
    { key: "hour" as const, label: "时柱 · 子女晚年", data: hour },
  ];
  const { details: tenGodDetails, summary: tenGodSummary } =
    buildTenGodDetails(pillarPack);

  const relations = analyzeRelations({
    year: year.branch,
    month: month.branch,
    day: day.branch,
    hour: hour.branch,
  });

  const shenSha = analyzeShenSha({
    dayStem,
    yearBranch: year.branch,
    monthBranch: month.branch,
    dayBranch: day.branch,
    hourBranch: hour.branch,
    yearGZ: eight.getYear(),
    monthGZ: eight.getMonth(),
    dayGZ: eight.getDay(),
    hourGZ: eight.getTime(),
  });

  const dayMasterElement = STEM_ELEMENT[dayStem] ?? "";
  const wuXing = buildWuXing([year, month, day, hour], dayMasterElement);

  const yunStartText = `出生${yun.getStartYear()}年${yun.getStartMonth()}个月${yun.getStartDay()}天${yun.getStartHour()}小时后起运`;

  return {
    input,
    solarDate: `${solar.getYear()}-${String(solar.getMonth()).padStart(2, "0")}-${String(solar.getDay()).padStart(2, "0")} ${String(solar.getHour()).padStart(2, "0")}:${String(solar.getMinute()).padStart(2, "0")}`,
    lunarDate: lunar.toString(),
    trueSolarApplied: corrected.applied,
    trueSolar: {
      applied: corrected.applied,
      birthPlace: input.birthPlace,
      latitude: input.latitude,
      longitude: input.longitude,
      utcOffsetHours,
      standardMeridian: corrected.standardMeridian,
      longitudeOffsetMinutes: corrected.longitudeOffsetMinutes,
      equationOfTimeMinutes: corrected.equationOfTimeMinutes,
      totalOffsetMinutes: corrected.totalOffsetMinutes,
      clockTime: corrected.clockTime,
      trueSolarTime: corrected.trueSolarTime,
    },
    year,
    month,
    day,
    hour,
    dayMaster: dayStem,
    dayMasterElement,
    tenGods: {
      year: year.tenGod,
      month: month.tenGod,
      day: "日主",
      hour: hour.tenGod,
    },
    hiddenStems: {
      year: year.hiddenStems,
      month: month.hiddenStems,
      day: day.hiddenStems,
      hour: hour.hiddenStems,
    },
    relations,
    wuXing,
    tenGodDetails,
    tenGodSummary,
    shenSha,
    yunStartText,
    yunStartSolar: `${startSolar.getYear()}/${String(startSolar.getMonth()).padStart(2, "0")}/${String(startSolar.getDay()).padStart(2, "0")} ${String(startSolar.getHour()).padStart(2, "0")}:${String(startSolar.getMinute()).padStart(2, "0")}`,
    majorCycles,
    liuNian: liuNianUnique,
    transitions: transitions.slice(0, 18),
    liuYue,
    liuYueYear: focusYear,
  };
}

export function chartToPromptContext(chart: BaziChart): string {
  return JSON.stringify(
    {
      出生地: chart.trueSolar.birthPlace,
      钟表时间: chart.trueSolar.clockTime,
      真太阳时: chart.trueSolar.trueSolarTime,
      四柱: {
        年: `${chart.year.stem}${chart.year.branch}(${chart.year.tenGod}/${chart.year.nayin})`,
        月: `${chart.month.stem}${chart.month.branch}(${chart.month.tenGod}/${chart.month.nayin})`,
        日: `${chart.day.stem}${chart.day.branch}(日主${chart.dayMaster}${chart.dayMasterElement})`,
        时: `${chart.hour.stem}${chart.hour.branch}(${chart.hour.tenGod}/${chart.hour.nayin})`,
      },
      刑冲会合: chart.relations.map((r) => r.detail),
      五行: chart.wuXing,
      十神统计: chart.tenGodSummary,
      神煞: chart.shenSha,
      起运: chart.yunStartText,
      当前大运: chart.majorCycles.find((c) => c.isCurrent) ?? chart.majorCycles[1],
      流年摘要: chart.liuNian.slice(0, 12),
    },
    null,
    2,
  );
}
