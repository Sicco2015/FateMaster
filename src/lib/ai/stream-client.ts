/** Read a plain-text streaming response and report growing full text */
export async function readTextStream(
  res: Response,
  onUpdate: (fullText: string) => void,
): Promise<string> {
  if (!res.ok) {
    let message = `请求失败 (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      try {
        const text = await res.text();
        if (text) message = text.slice(0, 300);
      } catch {
        // ignore
      }
    }
    throw new Error(message);
  }

  if (!res.body) {
    throw new Error("浏览器未收到流式响应");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    onUpdate(full);
  }

  full += decoder.decode();
  onUpdate(full);
  return full;
}
