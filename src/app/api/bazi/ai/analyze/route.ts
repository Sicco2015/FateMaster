import { NextResponse } from "next/server";
import { z } from "zod";
import { chatCompletionStream, streamTextResponse } from "@/lib/ai/siliconflow";
import { chartToPromptContext, calculateBazi } from "@/lib/bazi/engine";
import type { BaziChart } from "@/lib/bazi/types";

const schema = z.object({
  chart: z.any().optional(),
  question: z.string().optional(),
});

const SYSTEM = `你是资深命理顾问，擅长子平八字。请基于给定的确定性排盘结构化数据解读，不要篡改四柱、大运、流年等计算结果。
要求：
1. 用简体中文，分点清晰
2. 覆盖性格、事业、财运、感情、健康，并提示仅供参考
3. 结合十神、五行、刑冲会合、大运流年，避免空泛鸡汤
4. 明确说明：命理为自我认知参考，重大决策需结合现实`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "参数无效" }, { status: 400 });
    }

    let chart = parsed.data.chart as BaziChart | undefined;
    if (!chart?.year?.stem && body.input) {
      chart = calculateBazi(body.input);
    }
    if (!chart?.year?.stem) {
      return NextResponse.json({ error: "缺少排盘结果 chart" }, { status: 400 });
    }

    const context = chartToPromptContext(chart);
    const userQuestion =
      parsed.data.question?.trim() ||
      "请对本命盘做一次完整的 AI 八字分析，并给出实用建议。";

    const stream = await chatCompletionStream({
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `排盘数据：\n${context}\n\n用户问题：${userQuestion}`,
        },
      ],
      temperature: 0.7,
      maxTokens: 2500,
    });

    return streamTextResponse(stream);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI 分析失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
