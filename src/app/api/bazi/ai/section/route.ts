import { NextResponse } from "next/server";
import { z } from "zod";
import { chatCompletionStream, streamTextResponse } from "@/lib/ai/siliconflow";
import type { BaziChart } from "@/lib/bazi/types";

const SECTIONS = [
  "relations",
  "wuxing",
  "shishen",
  "shensha",
  "dayun",
  "liunian",
  "liuyue",
] as const;

const schema = z.object({
  section: z.enum(SECTIONS),
  chart: z.any(),
});

const PILLAR_LABEL: Record<string, string> = {
  year: "年柱",
  month: "月柱",
  day: "日柱",
  hour: "时柱",
};

function pillarsBrief(chart: BaziChart) {
  return {
    年柱: `${chart.year.stem}${chart.year.branch}`,
    月柱: `${chart.month.stem}${chart.month.branch}`,
    日柱: `${chart.day.stem}${chart.day.branch}`,
    时柱: `${chart.hour.stem}${chart.hour.branch}`,
    日主: `${chart.dayMaster}（${chart.dayMasterElement}）`,
  };
}

function buildPrompt(section: (typeof SECTIONS)[number], chart: BaziChart) {
  const base = pillarsBrief(chart);

  switch (section) {
    case "relations":
      return {
        system: `你是八字命理老师，专门讲解「刑冲会合法则」。请用通俗中文把术语翻译成人话，并结合本命四柱说明含义与影响。
要求：总分结构；逐条解释；克制表达；末尾注明仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n刑冲会合：${JSON.stringify(
          (chart.relations ?? []).map((r) => ({
            类型: r.type,
            标签: r.label,
            位置: `${PILLAR_LABEL[r.from]}→${PILLAR_LABEL[r.to]}`,
            详情: r.detail,
          })),
        )}\n请解读。`,
      };
    case "wuxing":
      return {
        system: `你是八字命理老师，专门讲解「五行分析」。把强弱、生克、喜用方向讲成人话。克制表达，末尾注明仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n五行：${JSON.stringify(chart.wuXing)}\n十神统计：${JSON.stringify(chart.tenGodSummary)}\n请解读。`,
      };
    case "shishen":
      return {
        system: `你是八字命理老师，专门讲解「十神分析」。请把年/月/日/时柱主星与藏干十神翻译成性格与人生阶段含义。
要求：先总述格局印象，再按四柱解读，最后结合统计给出实用建议；克制表达，仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n十神明细：${JSON.stringify(chart.tenGodDetails)}\n十神统计：${JSON.stringify(chart.tenGodSummary)}\n请解读。`,
      };
    case "shensha":
      return {
        system: `你是八字命理老师，专门讲解「神煞分析」。神煞为辅助参考，请逐柱解释吉神/煞星含义，避免恐吓或绝对化，末尾注明仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n神煞：${JSON.stringify(chart.shenSha)}\n请解读。`,
      };
    case "dayun":
      return {
        system: `你是八字命理老师，专门讲解「大运（十年运势）」。结合起运与各步大运十神/五行，说明人生阶段主题与注意事项。点出当前大运重点。克制表达，仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n起运：${chart.yunStartText}（${chart.yunStartSolar}）\n大运列表：${JSON.stringify(chart.majorCycles)}\n请解读。`,
      };
    case "liunian":
      return {
        system: `你是八字命理老师，专门讲解「流年分析」。请概括流年节奏，挑出关键转折年与近期几年重点，不要逐年流水账。克制表达，仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n当前/相关大运：${JSON.stringify(
          chart.majorCycles.find((c) => c.isCurrent) ?? chart.majorCycles[1],
        )}\n流年（节选）：${JSON.stringify(chart.liuNian.slice(0, 40))}\n转换点：${JSON.stringify(chart.transitions)}\n请解读。`,
      };
    case "liuyue":
      return {
        system: `你是八字命理老师，专门讲解「流月分析」。流月按节令换月，请结合公历起止日期说明各月主题与把握时机建议。可按四季/关键月份分组，不必十二个月平均篇幅。克制表达，仅供参考。`,
        user: `四柱：${JSON.stringify(base)}\n流月年份：${chart.liuYueYear}\n流月（含公历区间）：${JSON.stringify(
          chart.liuYue.map((m) => ({
            节令: m.name,
            干支: m.ganZhi,
            十神: m.tenGod,
            公历: m.solarRange ?? `${m.startSolar} ~ ${m.endSolar}`,
            农历参考: m.startLunar,
            天干五行: m.stemElement,
            地支五行: m.branchElement,
          })),
        )}\n请解读，并在关键月份写明公历日期。`,
      };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "参数无效" }, { status: 400 });
    }

    const chart = parsed.data.chart as BaziChart;
    if (!chart?.year?.stem) {
      return NextResponse.json({ error: "缺少排盘结果" }, { status: 400 });
    }

    const prompt = buildPrompt(parsed.data.section, chart);
    const stream = await chatCompletionStream({
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      temperature: 0.65,
      maxTokens: 2000,
    });

    return streamTextResponse(stream);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI 解读失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
