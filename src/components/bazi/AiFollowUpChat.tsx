"use client";

import { FormEvent, useEffect, useState } from "react";
import { readTextStream } from "@/lib/ai/stream-client";
import type { BaziChart } from "@/lib/bazi/types";

type Msg = { role: "user" | "assistant"; content: string };

export function AiFollowUpChat({
  chart,
  topic,
  baseAnswer,
  baseStreaming = false,
  suggestions = [],
  placeholder,
}: {
  chart: BaziChart;
  topic: string;
  baseAnswer: string | null | undefined;
  baseStreaming?: boolean;
  suggestions?: string[];
  placeholder?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seed, setSeed] = useState<string>("");

  const presets = suggestions.slice(0, 5);
  const defaultPlaceholder =
    presets[0] != null ? `例如：${presets[0]}` : "针对上面的解读继续提问…";

  // When a new base interpretation arrives, reset follow-up thread for this topic
  useEffect(() => {
    if (!baseAnswer || baseStreaming) return;
    if (baseAnswer === seed) return;
    setSeed(baseAnswer);
    setMessages([]);
    setError(null);
    setInput("");
  }, [baseAnswer, baseStreaming, seed]);

  if (!baseAnswer || baseStreaming) return null;

  async function send(question: string) {
    const text = question.trim();
    if (!text || loading) return;

    setLoading(true);
    setError(null);
    setInput("");

    const prior: Msg[] = [
      {
        role: "assistant",
        content: `【${topic}】初始解读：\n${baseAnswer}`,
      },
      ...messages,
    ];
    const withUser = [...messages, { role: "user" as const, content: text }];
    setMessages([...withUser, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/bazi/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chart,
          question: text,
          topic,
          history: prior.slice(-8),
        }),
      });
      await readTextStream(res, (full) => {
        setMessages([...withUser, { role: "assistant", content: full }]);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "追问失败");
      setMessages(withUser);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = input.trim() || presets[0] || "";
    void send(q);
  }

  return (
    <div className="followup-box">
      <div className="followup-title">继续追问 · {topic}</div>
      <p className="muted followup-hint">基于上方 AI 解读继续提问，回答仅供参考。</p>

      {messages.length > 0 ? (
        <div className="qa-list followup-list">
          {messages.map((m, i) => (
            <div key={`${m.role}-${i}`} className={`qa-bubble ${m.role}`}>
              <strong>{m.role === "user" ? "我" : "AI"}</strong>
              <pre
                className={
                  m.role === "assistant" && loading && i === messages.length - 1
                    ? "ai-output streaming"
                    : undefined
                }
              >
                {m.content}
              </pre>
            </div>
          ))}
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      {presets.length > 0 ? (
        <div className="preset-row followup-presets">
          {presets.map((q) => (
            <button
              key={q}
              type="button"
              className="chip"
              disabled={loading}
              onClick={() => void send(q)}
            >
              {q}
            </button>
          ))}
        </div>
      ) : null}

      <form className="ask-form" onSubmit={onSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder ?? defaultPlaceholder}
          disabled={loading}
        />
        <button
          className="btn btn-primary"
          type="submit"
          disabled={loading || (!input.trim() && presets.length === 0)}
        >
          {loading ? "…" : "追问"}
        </button>
      </form>
    </div>
  );
}
