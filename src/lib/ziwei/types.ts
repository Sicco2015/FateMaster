export type ZiweiGender = "male" | "female";

export type ZiweiInput = {
  name?: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender: ZiweiGender;
  calendarType?: "solar" | "lunar";
  isLeapMonth?: boolean;
  birthPlace?: string;
  latitude?: number;
  longitude?: number;
  utcOffsetHours?: number;
  useTrueSolarTime?: boolean;
};

export type ZiweiStar = {
  name: string;
  type: "major" | "minor" | "adjective";
  brightness?: string;
  mutagen?: string;
};

export type ZiweiPalace = {
  name: string;
  displayName: string;
  isSoulPalace: boolean;
  isBodyPalace: boolean;
  heavenlyStem: string;
  earthlyBranch: string;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
  adjectiveStars: ZiweiStar[];
  decadal?: { heavenlyStem: string; earthlyBranch: string; range: [number, number] };
};

export type ZiweiMutagen = {
  star: string;
  type: string;
  palace: string;
};

export type ZiweiFortune = {
  date: string;
  decadal: {
    heavenlyStem: string;
    earthlyBranch: string;
    mutagen: string[];
    palaceNames: string[];
  };
  yearly: {
    heavenlyStem: string;
    earthlyBranch: string;
    mutagen: string[];
    palaceNames: string[];
  };
};

export type ZiweiChart = {
  name: string;
  gender: string;
  genderKey: ZiweiGender;
  solarDate: string;
  lunarDate: string;
  chineseDate: string;
  yearGanZhi: string;
  time: string;
  timeRange: string;
  timeIndex: number;
  clockTime: string;
  trueSolarTime: string;
  trueSolarApplied: boolean;
  birthPlace?: string;
  latitude?: number;
  longitude?: number;
  soul: string;
  body: string;
  fiveElementsClass: string;
  zodiac: string;
  sign: string;
  earthlyBranchOfSoulPalace: string;
  earthlyBranchOfBodyPalace: string;
  mutagens: ZiweiMutagen[];
  palaces: ZiweiPalace[];
  fortune: ZiweiFortune;
  input: ZiweiInput;
};
