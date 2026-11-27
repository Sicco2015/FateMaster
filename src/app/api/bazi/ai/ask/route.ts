import { NextResponse } from "next/server";
import { z } from "zod";
import { chatCompletionStream, streamTextResponse } from "@/lib/ai/siliconflow";
import { chartToPromptContext } from "@/lib/bazi/engine";
import type { BaziChart } from "@/lib/bazi/types";

const schema = z.object({
  chart: z.any(),
  question: z.string().min(2),
  topic: z.string().optional(),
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

    const chart = parsed.data.chart as BaziChart;
    if (!chart?.year?.stem) {
      return NextResponse.json({ error: "缺少排盘结果" }, { status: 400 });
    }

    const topic = parsed.data.topic?.trim();
    const system = topic
      ? `你是八字问答助手，当前用户正在追问「${topic}」模块的解读。
请承接上一轮该模块的 AI 解读继续回答，不要推翻排盘事实。
回答具体、克制，避免绝对预言；涉及医疗/法律/投资时提醒需专业意见。用简体中文。`
      : `你是八字问答助手。只依据用户提供的排盘结构化事实回答，可继续追问细节。
回答要具体、克制，避免绝对预言；涉及医疗/法律/投资时提醒需专业意见。用简体中文。`;

    const context = chartToPromptContext(chart);
    const history = (parsed.data.history ?? []).slice(-8);

    const stream = await chatCompletionStream({
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: `排盘数据：\n${context}`,
        },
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
