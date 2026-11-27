import { NextResponse } from "next/server";
import { z } from "zod";
import { chatCompletionStream, streamTextResponse } from "@/lib/ai/siliconflow";
import { chartToPromptContext } from "@/lib/ziwei/engine";
import type { ZiweiChart } from "@/lib/ziwei/types";

const schema = z.object({
  chart: z.any(),
  question: z.string().min(2),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .optional(),
});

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
    const history = (parsed.data.history ?? []).slice(-8);

    const stream = await chatCompletionStream({
      messages: [
        {
          role: "system",
          content: `你是紫微斗数问答助手。只依据用户提供的排盘结构化事实回答。
回答具体、克制，点明依据宫位与星曜；避免绝对预言；涉及医疗/法律/投资时提醒需专业意见。用简体中文。`,
        },
        { role: "user", content: `排盘数据：\n${context}` },
        ...history,
        { role: "user", content: parsed.data.question },
      ],
      temperature: 0.6,
      maxTokens: 1600,
    });

    return streamTextResponse(stream);
  } catch (error) {
    const message = error instanceof Error ? error.message : "问答失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
