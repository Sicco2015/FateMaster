import { NextResponse } from "next/server";
import { z } from "zod";
import { chatCompletionStream, streamTextResponse } from "@/lib/ai/siliconflow";
import { chartToPromptContext } from "@/lib/ziwei/engine";
import type { ZiweiChart } from "@/lib/ziwei/types";

const schema = z.object({
  chart: z.any(),
  question: z.string().optional(),
});

const SYSTEM = `你是资深紫微斗数顾问。请基于给定的确定性排盘结构化数据解读，不要篡改十二宫、主星、四化等计算结果。
要求：
1. 用简体中文，分点清晰
2. 结合命宫、身宫、主星、辅星与生年四化，解读性格、优势、事业、财运、感情与健康倾向
3. 说明依据（落在哪一宫、何星、何化），避免空泛鸡汤
4. 明确：命理仅供自我认知参考，重大决策需结合现实`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "参数无效" }, { status: 400 });
    }

    const chart = parsed.data.chart as ZiweiChart;
    if (!chart?.palaces?.length) {
      return NextResponse.json({ error: "缺少紫微排盘结果" }, { status: 400 });
    }

    const context = chartToPromptContext(chart);
    const userQuestion =
      parsed.data.question?.trim() ||
      "请对本命盘做一次完整的 AI 命盘分析，并给出实用建议。";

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
