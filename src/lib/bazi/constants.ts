export const STEM_ELEMENT: Record<string, string> = {
  甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土",
  己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水",
};

export const BRANCH_ELEMENT: Record<string, string> = {
  子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土",
  巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金",
  戌: "土", 亥: "水",
};

export const HIDDEN_STEM_WEIGHT: Record<string, number[]> = {
  // approximate traditional ratios for main / middle / residual
  子: [100],
  丑: [60, 30, 10],
  寅: [60, 30, 10],
  卯: [100],
  辰: [60, 30, 10],
  巳: [60, 30, 10],
  午: [70, 30],
  未: [60, 30, 10],
  申: [60, 30, 10],
  酉: [100],
  戌: [60, 30, 10],
  亥: [70, 30],
};

export const ELEMENT_TO_DAYMASTER: Record<string, string> = {
  木: "同我",
  火: "我生",
  土: "同我",
  金: "我克",
  水: "克我",
};

/** Relative to day master element */
export function elementRelation(dayEl: string, otherEl: string): string {
  if (dayEl === otherEl) return "同我";
  const generates: Record<string, string> = {
    木: "火", 火: "土", 土: "金", 金: "水", 水: "木",
  };
  const overcomes: Record<string, string> = {
    木: "土", 火: "金", 土: "水", 金: "木", 水: "火",
  };
  if (generates[dayEl] === otherEl) return "我生";
  if (overcomes[dayEl] === otherEl) return "我克";
  if (generates[otherEl] === dayEl) return "生我";
  if (overcomes[otherEl] === dayEl) return "克我";
  return "";
}

export const TEN_GOD_MEANING: Record<string, string> = {
  比肩: "自我、兄弟、同辈竞争",
  劫财: "争夺、合伙、突发得失",
  食神: "才华表达、享受、稳定产出",
  伤官: "叛逆表达、创意、不服约束",
  偏财: "横财、投资、偏门机遇",
  正财: "正当收入、务实、稳定财源",
  七杀: "压力、挑战、魄力与危机",
  正官: "规则、职位、责任与约束",
  偏印: "偏门学问、灵感、孤独思考",
  正印: "贵人、学历、庇护与滋养",
  日主: "自身核心",
};

export const STEM_TRAIT: Record<string, string> = {
  甲: "进取开拓", 乙: "柔韧适应", 丙: "热情主动", 丁: "细腻明察",
  戊: "厚重担当", 己: "务实包容", 庚: "果断决断", 辛: "精致敏锐",
  壬: "奔流机动", 癸: "内敛滋润",
};

export const BRANCH_TRAIT: Record<string, string> = {
  子: "机变敏锐", 丑: "沉稳积蓄", 寅: "开创进取", 卯: "柔中带刚",
  辰: "转折蓄势", 巳: "灵动应变", 午: "外放显扬", 未: "包容调和",
  申: "行动果敢", 酉: "精炼收成", 戌: "沉淀转化", 亥: "蓄势待发",
};

export const LIU_CHONG: [string, string][] = [
  ["子", "午"], ["丑", "未"], ["寅", "申"], ["卯", "酉"], ["辰", "戌"], ["巳", "亥"],
];

export const LIU_HE: [string, string, string][] = [
  ["子", "丑", "土"], ["寅", "亥", "木"], ["卯", "戌", "火"],
  ["辰", "酉", "金"], ["巳", "申", "水"], ["午", "未", "土"],
];

export const SAN_HE: [string, string, string, string][] = [
  ["申", "子", "辰", "水"], ["寅", "午", "戌", "火"],
  ["巳", "酉", "丑", "金"], ["亥", "卯", "未", "木"],
];

export const SAN_HUI: [string, string, string, string][] = [
  ["寅", "卯", "辰", "木"], ["巳", "午", "未", "火"],
  ["申", "酉", "戌", "金"], ["亥", "子", "丑", "水"],
];

export const XING_PAIRS: Array<{ a: string; b: string; label: string }> = [
  { a: "寅", b: "巳", label: "无恩之刑" },
  { a: "巳", b: "申", label: "无恩之刑" },
  { a: "申", b: "寅", label: "无恩之刑" },
  { a: "丑", b: "戌", label: "恃势之刑" },
  { a: "戌", b: "未", label: "恃势之刑" },
  { a: "未", b: "丑", label: "恃势之刑" },
  { a: "子", b: "卯", label: "无礼之刑" },
  { a: "卯", b: "子", label: "无礼之刑" },
];

export const SELF_XING = new Set(["辰", "午", "酉", "亥"]);

export const AN_HE: [string, string][] = [
  ["寅", "未"], ["午", "亥"], ["卯", "申"], ["子", "巳"], ["酉", "辰"], ["丑", "午"],
];

/** Tian Yi Gui Ren by day stem */
export const TIAN_YI: Record<string, string[]> = {
  甲: ["丑", "未"], 戊: ["丑", "未"], 庚: ["丑", "未"],
  乙: ["子", "申"], 己: ["子", "申"],
  丙: ["亥", "酉"], 丁: ["亥", "酉"],
  壬: ["卯", "巳"], 癸: ["卯", "巳"],
  辛: ["寅", "午"],
};

export const WEN_CHANG: Record<string, string> = {
  甲: "巳", 乙: "午", 丙: "申", 丁: "酉", 戊: "申",
  己: "酉", 庚: "亥", 辛: "子", 壬: "寅", 癸: "卯",
};

export const YI_MA: Record<string, string> = {
  申: "寅", 子: "寅", 辰: "寅",
  寅: "申", 午: "申", 戌: "申",
  巳: "亥", 酉: "亥", 丑: "亥",
  亥: "巳", 卯: "巳", 未: "巳",
};

export const HUA_GAI: Record<string, string> = {
  寅: "戌", 午: "戌", 戌: "戌",
  亥: "未", 卯: "未", 未: "未",
  巳: "丑", 酉: "丑", 丑: "丑",
  申: "辰", 子: "辰", 辰: "辰",
};

export const TAO_HUA: Record<string, string> = {
  寅: "卯", 午: "卯", 戌: "卯",
  申: "酉", 子: "酉", 辰: "酉",
  巳: "午", 酉: "午", 丑: "午",
  亥: "子", 卯: "子", 未: "子",
};

export const HONG_LUAN: Record<string, string> = {
  子: "卯", 丑: "寅", 寅: "丑", 卯: "子", 辰: "亥", 巳: "戌",
  午: "酉", 未: "申", 申: "未", 酉: "午", 戌: "巳", 亥: "辰",
};

export const GUO_YIN: Record<string, string> = {
  甲: "戌", 乙: "亥", 丙: "丑", 丁: "寅", 戊: "丑",
  己: "寅", 庚: "辰", 辛: "巳", 壬: "未", 癸: "申",
};

export const JIN_YU: Record<string, string> = {
  甲: "辰", 乙: "巳", 丙: "未", 丁: "申", 戊: "未",
  己: "申", 庚: "戌", 辛: "亥", 壬: "丑", 癸: "寅",
};

export const TIAN_DE: Record<string, string> = {
  寅: "丁", 卯: "申", 辰: "壬", 巳: "辛", 午: "亥", 未: "甲",
  申: "癸", 酉: "寅", 戌: "丙", 亥: "乙", 子: "巳", 丑: "庚",
};

export const SHEN_SHA_DESC: Record<string, { desc: string; type: "吉" | "煞" }> = {
  天乙贵人: { desc: "逢凶化吉，贵人相助", type: "吉" },
  太极贵人: { desc: "福泽深厚，晚年安康", type: "吉" },
  文昌贵人: { desc: "才华横溢，文笔优美", type: "吉" },
  驿马: { desc: "动中求财，奔波升迁", type: "吉" },
  华盖: { desc: "艺术才华，超凡脱俗", type: "吉" },
  红鸾: { desc: "喜事临门，姻缘美满", type: "吉" },
  国印贵人: { desc: "执掌印信，正直忠诚", type: "吉" },
  金舆: { desc: "华贵之星，地位显赫", type: "吉" },
  天德合: { desc: "天德相合，逢凶化吉", type: "吉" },
  天厨贵人: { desc: "衣食丰足，财源有余", type: "吉" },
  福星贵人: { desc: "福星照临，吉祥平安", type: "吉" },
  德秀贵人: { desc: "品德高尚，才华出众", type: "吉" },
  六秀日: { desc: "天生聪慧，才华出众", type: "吉" },
  八专日: { desc: "专业专精，权威影响力", type: "吉" },
  劫煞: { desc: "多遇波折，身劳心累", type: "煞" },
  亡神: { desc: "灾祸绵延，需谨慎防范", type: "煞" },
  寡宿: { desc: "孤独之象，情感起伏", type: "煞" },
  红艳煞: { desc: "情欲纠葛，感情复杂", type: "煞" },
  桃花: { desc: "异性缘旺，魅力显著", type: "吉" },
};

export const TAI_JI: Record<string, string[]> = {
  甲: ["子", "午"], 乙: ["子", "午"],
  丙: ["卯", "酉"], 丁: ["卯", "酉"], 戊: ["卯", "酉"], 己: ["卯", "酉"],
  庚: ["寅", "亥"], 辛: ["寅", "亥"],
  壬: ["巳", "申"], 癸: ["巳", "申"],
};

export const LIU_XIU = new Set(["丙午", "丁未", "戊子", "戊午", "己丑", "己未"]);
export const BA_ZHUAN = new Set(["甲寅", "乙卯", "丁未", "己未", "庚申", "辛酉", "癸丑"]);
