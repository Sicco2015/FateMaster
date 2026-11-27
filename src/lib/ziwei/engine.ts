import { astro } from "iztro";
import { applyTrueSolarTime } from "@/lib/bazi/true-solar";
import type {
  ZiweiChart,
  ZiweiInput,
  ZiweiMutagen,
  ZiweiPalace,
  ZiweiStar,
} from "./types";

/** 钟表时 → 紫微时辰序号 0–12（早子/晚子） */
export function hourToTimeIndex(hour: number, minute = 0): number {
  const total = hour * 60 + minute;
  if (total >= 23 * 60 || total < 60) return hour >= 23 ? 0 : 12; // 早子 / 晚子
  if (total < 3 * 60) return 1; // 丑
  if (total < 5 * 60) return 2;
  if (total < 7 * 60) return 3;
  if (total < 9 * 60) return 4;
  if (total < 11 * 60) return 5;
  if (total < 13 * 60) return 6;
  if (total < 15 * 60) return 7;
  if (total < 17 * 60) return 8;
  if (total < 19 * 60) return 9;
  if (total < 21 * 60) return 10;
  return 11; // 亥 21–23
}

const PALACE_DISPLAY: Record<string, string> = {
  命宫: "命宫",
  兄弟: "兄弟宫",
  夫妻: "夫妻宫",
  子女: "子女宫",
  财帛: "财帛宫",
  疾厄: "疾厄宫",
  迁移: "迁移宫",
  仆役: "交友宫",
  官禄: "官禄宫",
  田宅: "田宅宫",
  福德: "福德宫",
  父母: "父母宫",
};

function mapStar(
  s: { name: string; brightness?: string; mutagen?: string },
  type: ZiweiStar["type"],
): ZiweiStar {
  return {
    name: s.name,
    type,
    brightness: s.brightness || undefined,
    mutagen: s.mutagen || undefined,
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function calculateZiwei(input: ZiweiInput): ZiweiChart {
  const minute = input.minute ?? 0;
  const useTrue = input.useTrueSolarTime !== false;

  let y = input.year;
  let m = input.month;
  let d = input.day;
  let h = input.hour;
  let mi = minute;
  let trueSolarApplied = false;
  let clockTime = `${y}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)}`;
  let trueSolarTime = clockTime;

  if (useTrue && input.calendarType !== "lunar") {
    const tst = applyTrueSolarTime(
      y,
      m,
      d,
      h,
      mi,
      input.longitude,
      input.utcOffsetHours ?? 8,
    );
    y = tst.year;
    m = tst.month;
    d = tst.day;
    h = tst.hour;
    mi = tst.minute;
    trueSolarApplied = tst.applied;
    clockTime = tst.clockTime;
    trueSolarTime = tst.trueSolarTime;
  }

  const timeIndex = hourToTimeIndex(h, mi);
  const genderLabel = input.gender === "female" ? "女" : "男";
  const dateStr = `${y}-${m}-${d}`;

  const board =
    input.calendarType === "lunar"
      ? astro.byLunar(dateStr, timeIndex, genderLabel, !!input.isLeapMonth, true, "zh-CN")
      : astro.bySolar(dateStr, timeIndex, genderLabel, true, "zh-CN");

  const mutagens: ZiweiMutagen[] = [];
  const palaces: ZiweiPalace[] = board.palaces.map((p) => {
    const majorStars = p.majorStars.map((s) => mapStar(s, "major"));
    const minorStars = p.minorStars.map((s) => mapStar(s, "minor"));
    const adjectiveStars = p.adjectiveStars.map((s) => mapStar(s, "adjective"));

    for (const s of [...majorStars, ...minorStars, ...adjectiveStars]) {
      if (s.mutagen) {
        mutagens.push({
          star: s.name,
          type: s.mutagen,
          palace: PALACE_DISPLAY[p.name] ?? `${p.name}宫`,
        });
      }
    }

    return {
      name: p.name,
      displayName: PALACE_DISPLAY[p.name] ?? `${p.name}宫`,
      isSoulPalace: p.name === "命宫",
      isBodyPalace: !!p.isBodyPalace,
      heavenlyStem: p.heavenlyStem,
      earthlyBranch: p.earthlyBranch,
      majorStars,
      minorStars,
      adjectiveStars,
      decadal: p.decadal
        ? {
            heavenlyStem: p.decadal.heavenlyStem,
            earthlyBranch: p.decadal.earthlyBranch,
            range: p.decadal.range as [number, number],
          }
        : undefined,
    };
  });

  // Order mutagens as 禄权科忌
  const order = ["禄", "权", "科", "忌"];
  mutagens.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));

  const today = new Date();
  const fortuneDate = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const horoscope = board.horoscope(fortuneDate);

  const yearly = board.rawDates.chineseDate.yearly;
  const yearGanZhi = `${yearly[0]}${yearly[1]}`;

  return {
    name: input.name?.trim() || "未命名",
    gender: genderLabel,
    genderKey: input.gender,
    solarDate: board.solarDate,
    lunarDate: board.lunarDate,
    chineseDate: board.chineseDate,
    yearGanZhi,
    time: board.time,
    timeRange: board.timeRange,
    timeIndex,
    clockTime,
    trueSolarTime,
    trueSolarApplied,
    birthPlace: input.birthPlace,
    latitude: input.latitude,
    longitude: input.longitude,
    soul: board.soul,
    body: board.body,
    fiveElementsClass: board.fiveElementsClass,
    zodiac: board.zodiac,
    sign: board.sign,
    earthlyBranchOfSoulPalace: board.earthlyBranchOfSoulPalace,
    earthlyBranchOfBodyPalace: board.earthlyBranchOfBodyPalace,
    mutagens,
    palaces,
    fortune: {
      date: fortuneDate,
      decadal: {
        heavenlyStem: horoscope.decadal.heavenlyStem,
        earthlyBranch: horoscope.decadal.earthlyBranch,
        mutagen: [...horoscope.decadal.mutagen],
        palaceNames: [...horoscope.decadal.palaceNames],
      },
      yearly: {
        heavenlyStem: horoscope.yearly.heavenlyStem,
        earthlyBranch: horoscope.yearly.earthlyBranch,
        mutagen: [...horoscope.yearly.mutagen],
        palaceNames: [...horoscope.yearly.palaceNames],
      },
    },
    input: {
      ...input,
      hour: input.hour,
      minute,
    },
  };
}

export function chartToPromptContext(chart: ZiweiChart): string {
  const palaceLines = chart.palaces
    .map((p) => {
      const majors = p.majorStars
        .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ""}${s.mutagen ? `[${s.mutagen}]` : ""}`)
        .join("、");
      const minors = [...p.minorStars, ...p.adjectiveStars]
        .slice(0, 8)
        .map((s) => `${s.name}${s.mutagen ? `[${s.mutagen}]` : ""}`)
        .join("、");
      return `${p.displayName}（${p.heavenlyStem}${p.earthlyBranch}）${p.isSoulPalace ? "【命宫】" : ""}${p.isBodyPalace ? "【身宫】" : ""}：主星 ${majors || "无"}；辅星 ${minors || "无"}`;
    })
    .join("\n");

  const sihua = chart.mutagens.map((m) => `${m.star}${m.type}（${m.palace}）`).join("、");

  return [
    `姓名：${chart.name}`,
    `性别：${chart.gender}`,
    `公历：${chart.solarDate} ${chart.time}（${chart.timeRange}）`,
    `农历：${chart.lunarDate}`,
    `干支：${chart.chineseDate}`,
    `出生地：${chart.birthPlace || "未填"}`,
    `真太阳时：${chart.trueSolarApplied ? chart.trueSolarTime : "未启用"}（钟表 ${chart.clockTime}）`,
    `命主：${chart.soul} · 身主：${chart.body} · ${chart.fiveElementsClass}`,
    `命宫地支：${chart.earthlyBranchOfSoulPalace} · 身宫地支：${chart.earthlyBranchOfBodyPalace}`,
    `生肖：${chart.zodiac} · 星座：${chart.sign}`,
    `生年（${chart.yearGanZhi}）四化：${sihua || "无"}`,
    `当前大限：${chart.fortune.decadal.heavenlyStem}${chart.fortune.decadal.earthlyBranch} · 四化 ${chart.fortune.decadal.mutagen.join("、")}`,
    `当前流年：${chart.fortune.yearly.heavenlyStem}${chart.fortune.yearly.earthlyBranch} · 四化 ${chart.fortune.yearly.mutagen.join("、")}`,
    `十二宫：\n${palaceLines}`,
  ].join("\n");
}
