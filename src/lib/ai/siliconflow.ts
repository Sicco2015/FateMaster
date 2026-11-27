const DEFAULT_BASE = "https://api.siliconflow.cn/v1";
const DEFAULT_MODEL = "deepseek-ai/DeepSeek-V3.2";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export function getSiliconConfig() {
  const apiKey =
    process.env.SILICONFLOW_API_KEY ||
    process.env.OPENAI_API_KEY ||
    "";
  const baseURL = (
    process.env.SILICONFLOW_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    DEFAULT_BASE
  ).replace(/\/$/, "");
  const model =
    process.env.SILICONFLOW_MODEL ||
    process.env.OPENAI_MODEL ||
    DEFAULT_MODEL;

  return { apiKey, baseURL, model };
}

export async function chatCompletion(options: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  const { apiKey, baseURL, model } = getSiliconConfig();
  if (!apiKey) {
    throw new Error("未配置 SILICONFLOW_API_KEY，请在 .env 中填写");
  }

  const res = await fetch(`${baseURL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`SiliconFlow 调用失败 (${res.status}): ${text.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("SiliconFlow 返回空内容");
  return content;
}

/** OpenAI-compatible SSE → plain UTF-8 text stream for waterfall UI */
export async function chatCompletionStream(options: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<ReadableStream<Uint8Array>> {
  const { apiKey, baseURL, model } = getSiliconConfig();
  if (!apiKey) {
    throw new Error("未配置 SILICONFLOW_API_KEY，请在 .env 中填写");
  }

  const res = await fetch(`${baseURL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
      stream: true,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`SiliconFlow 调用失败 (${res.status}): ${text.slice(0, 300)}`);
  }
  if (!res.body) {
    throw new Error("SiliconFlow 未返回流式响应");
  }

  const upstream = res.body;
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const raw of lines) {
            const line = raw.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const json = JSON.parse(data) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {
              // skip malformed chunk
            }
          }
        }
      } catch (err) {
        controller.error(err);
        return;
      } finally {
        reader.releaseLock();
      }
      controller.close();
    },
  });
}

export function streamTextResponse(stream: ReadableStream<Uint8Array>) {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
