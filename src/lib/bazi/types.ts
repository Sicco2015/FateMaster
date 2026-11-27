import type { ChartRelation } from "./relations";
import type { ShenShaByPillar } from "./shensha";

export type CalendarType = "solar" | "lunar";

export interface BaziInput {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender?: "male" | "female" | "unknown";
  calendarType?: CalendarType;
  isLeapMonth?: boolean;
  birthPlace?: string;
  latitude?: number;
  longitude?: number;
  utcOffsetHours?: number;
  useTrueSolarTime?: boolean;
}

export interface StemBranch {
  stem: string;
  branch: string;
  stemElement: string;
  branchElement: string;
  nayin: string;
  tenGod: string;
  hiddenStems: string[];
  hiddenTenGods: string[];
  diShi?: string;
}

export interface TrueSolarInfo {
  applied: boolean;
  birthPlace?: string;
  latitude?: number;
  longitude?: number;
  utcOffsetHours: number;
  standardMeridian: number;
  longitudeOffsetMinutes: number;
  equationOfTimeMinutes: number;
  totalOffsetMinutes: number;
  clockTime: string;
  trueSolarTime: string;
}

export interface WuXingStat {
  element: string;
  count: number;
  relation: string;
}

export interface TenGodDetail {
  pillar: "year" | "month" | "day" | "hour";
  pillarLabel: string;
  items: Array<{
    name: string;
    kind: "主星" | "藏干";
    percent?: number;
    meaning: string;
  }>;
}

export interface MajorCycleDetail {
  index: number;
  stem: string;
  branch: string;
  ganZhi: string;
  tenGod: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  stemElement: string;
  branchElement: string;
  stemTrait: string;
  branchTrait: string;
  isCurrent?: boolean;
}

export interface LiuNianItem {
  year: number;
  age: number;
  ganZhi: string;
  stem: string;
  branch: string;
  tenGod: string;
  stemElement: string;
  branchElement: string;
  tip: string;
}

export interface TransitionPoint {
  year: number;
  age: number;
  from: string;
  to: string;
  fromTone: "顺" | "挑战";
  toTone: "顺" | "挑战";
  advice: string;
}

export interface LiuYueItem {
  index: number;
  name: string;
  ganZhi: string;
  stem: string;
  branch: string;
  stemElement: string;
  branchElement: string;
  tenGod: string;
  /** 节令起始公历，如 2026-04-05 */
  startSolar?: string;
  /** 下一节令起始公历（不含） */
  endSolar?: string;
  /** 展示用公历区间，如 2026-04-05 ~ 2026-05-05 */
  solarRange?: string;
  startLunar?: string;
}

export interface BaziChart {
  input: BaziInput;
  solarDate: string;
  lunarDate: string;
  trueSolarApplied: boolean;
  trueSolar: TrueSolarInfo;
  year: StemBranch;
  month: StemBranch;
  day: StemBranch;
  hour: StemBranch;
  dayMaster: string;
  dayMasterElement: string;
  tenGods: {
    year: string;
    month: string;
    day: string;
    hour: string;
  };
  hiddenStems: {
    year: string[];
    month: string[];
    day: string[];
    hour: string[];
  };
  relations: ChartRelation[];
  wuXing: WuXingStat[];
  tenGodDetails: TenGodDetail[];
  tenGodSummary: Record<string, number>;
  shenSha: ShenShaByPillar;
  yunStartText: string;
  yunStartSolar: string;
  majorCycles: MajorCycleDetail[];
  liuNian: LiuNianItem[];
  transitions: TransitionPoint[];
  liuYue: LiuYueItem[];
  liuYueYear: number;
}
