"use client";

import { FormEvent, useState } from "react";
import { readTextStream } from "@/lib/ai/stream-client";
import type { ZiweiChart } from "@/lib/ziwei/types";
import { ZiweiPalaceGrid } from "./ZiweiPalaceGrid";

const PRESET_QUESTIONS = [
  "我的命盘整体亮点是什么？",
  "我适合的发展方向和工作节奏？",
  "财富积累和投资的重点是什么？",
  "感情与婚姻有哪些需要留意的点？",
  "健康和生活习惯有什么提醒？",
];

export function ZiweiResult({
  chart,
  onDelete,
  onNew,
}: {
  chart: ZiweiChart;
  onDelete?: () => void;
  onNew?: () => void;
}) {
  const [tab, setTab] = useState<"natal" | "fortune">("natal");
  const [selected, setSelected] = useState<string | null>("命宫");

  const [aiText, setAiText] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [qa, setQa] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [question, setQuestion] = useState("");
  const [askLoading, setAskLoading] = useState(false);

  const selectedPalace = chart.palaces.find((p) => p.name === selected);

  async function runAnalyze() {
    setAiLoading(true);
    setAiError(null);
    setAiText("");
    try {
      const res = await fetch("/api/ziwei/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chart }),
      });
      await readTextStream(res, (full) => setAiText(full));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "分析失败");
    } finally {
      setAiLoading(false);
    }
  }

  async function ask(q: string) {
    const text = q.trim();
    if (!text || askLoading) return;
    setAskLoading(true);
    setQuestion("");
    const withUser = [...qa, { role: "user" as const, content: text }];
    setQa([...withUser, { role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/ziwei/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chart,
          question: text,
          history: qa.slice(-6),
        }),
      });
      await readTextStream(res, (full) => {
        setQa([...withUser, { role: "assistant", content: full }]);
      });
    } catch (err) {
      setQa(withUser);
      setAiError(err instanceof Error ? err.message : "提问失败");
    } finally {
      setAskLoading(false);
    }
  }

  function onAskSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question.trim() || PRESET_QUESTIONS[0]);
  }

  function exportChart() {
    const blob = new Blob([JSON.stringify(chart, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ziwei-${chart.name}-${chart.solarDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const sihuaText = chart.mutagens.map((m) => `${m.star} ${m.type}`).join("  ");

  return (
    <div className="stack ziwei-result">
      <section className="panel">
        <div className="zw-toolbar">
          <div className="zw-tabs">
            <button
              type="button"
              className={tab === "natal" ? "active" : ""}
              onClick={() => setTab("natal")}
            >
              本命盘
            </button>
            <button
              type="button"
              className={tab === "fortune" ? "active" : ""}
              onClick={() => setTab("fortune")}
            >
              运势盘
            </button>
          </div>
          <div className="cta-row">
            {onNew ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onNew}>
                新增紫微排盘
              </button>
            ) : null}
            {onDelete ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onDelete}>
                删除
              </button>
            ) : null}
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportChart}>
              导出命盘
            </button>
          </div>
        </div>

        <p className="zw-sihua">
          生年（{chart.yearGanZhi}）四化：{sihuaText || "无"}
        </p>

        {tab === "natal" ? (
          <>
            <ZiweiPalaceGrid chart={chart} selected={selected} onSelect={setSelected} />
            {selectedPalace ? (
              <div className="zw-palace-detail">
                <h3>
                  {selectedPalace.displayName}
                  {selectedPalace.isSoulPalace ? " · 命宫" : ""}
                  {selectedPalace.isBodyPalace ? " · 身宫" : ""}
                </h3>
                <p className="muted">
                  {selectedPalace.heavenlyStem}
                  {selectedPalace.earthlyBranch}
                  {selectedPalace.decadal
                    ? ` · 大限 ${selectedPalace.decadal.range[0]}-${selectedPalace.decadal.range[1]}岁（${selectedPalace.decadal.heavenlyStem}${selectedPalace.decadal.earthlyBranch}）`
                    : ""}
                </p>
                <p>
                  <strong>主星：</strong>
                  {selectedPalace.majorStars.length
                    ? selectedPalace.majorStars
                        .map(
                          (s) =>
                            `${s.name}${s.brightness ? `(${s.brightness})` : ""}${s.mutagen ? `[${s.mutagen}]` : ""}`,
                        )
                        .join("、")
                    : "无主星"}
                </p>
                <p>
                  <strong>辅星：</strong>
                  {[...selectedPalace.minorStars, ...selectedPalace.adjectiveStars]
                    .map((s) => `${s.name}${s.mutagen ? `[${s.mutagen}]` : ""}`)
                    .join("、") || "无"}
                </p>
              </div>
            ) : null}
          </>
        ) : (
          <div className="zw-fortune">
            <div className="detail-card">
              <h3>当前大限</h3>
              <p>
                {chart.fortune.decadal.heavenlyStem}
                {chart.fortune.decadal.earthlyBranch}
              </p>
              <p className="muted">
                四化：{chart.fortune.decadal.mutagen.join("、") || "无"}
              </p>
              <p className="muted">
                宫位序：{chart.fortune.decadal.palaceNames.join(" → ")}
              </p>
            </div>
            <div className="detail-card">
              <h3>当前流年（{chart.fortune.date}）</h3>
              <p>
                {chart.fortune.yearly.heavenlyStem}
                {chart.fortune.yearly.earthlyBranch}
              </p>
              <p className="muted">
                四化：{chart.fortune.yearly.mutagen.join("、") || "无"}
              </p>
              <p className="muted">
                宫位序：{chart.fortune.yearly.palaceNames.join(" → ")}
              </p>
            </div>
            <p className="muted">
              运势盘以大限/流年四化与宫位流转为主；点「本命盘」可回看十二宫安星。
            </p>
          </div>
        )}
      </section>

      <section className="panel ai-panel">
        <h2>AI 命盘分析</h2>
        <p className="muted">结合本命盘结构、主星和四化，解读性格、优势与长期倾向</p>
        <div className="cta-row">
          <button type="button" className="btn btn-primary" onClick={runAnalyze} disabled={aiLoading}>
            {aiLoading ? "生成中…" : "开始 AI 命盘分析"}
          </button>
        </div>
        {aiError ? <p className="error">{aiError}</p> : null}
        {aiText !== null ? (
          <pre className={`ai-output ${aiLoading ? "streaming" : ""}`}>{aiText}</pre>
        ) : (
          <div className="zw-empty-hint">点击「开始 AI 命盘分析」后，这里会展示本命盘解读</div>
        )}
      </section>

      <section className="panel ai-panel">
        <h2>AI 紫微问答</h2>
        <p className="muted">围绕紫微命盘提出具体问题，获取依据清晰的建议</p>
        {qa.length === 0 ? (
          <p className="muted">还没有提问，试着输入一个具体的问题吧。</p>
        ) : (
          <div className="qa-list">
            {qa.map((m, i) => (
              <div key={`${m.role}-${i}`} className={`qa-bubble ${m.role}`}>
                <strong>{m.role === "user" ? "我" : "AI"}</strong>
                <pre
                  className={
                    m.role === "assistant" && askLoading && i === qa.length - 1
                      ? "ai-output streaming"
                      : undefined
                  }
                >
                  {m.content}
                </pre>
              </div>
            ))}
          </div>
        )}
        <form className="ask-form" onSubmit={onAskSubmit}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="想了解的具体问题，例如：事业优势、今年运势、情感方向"
            disabled={askLoading}
          />
          <button
            className="btn btn-primary"
            type="submit"
            disabled={askLoading}
          >
            {askLoading ? "…" : "提问"}
          </button>
        </form>
        <p className="muted" style={{ marginTop: "0.75rem", marginBottom: "0.35rem" }}>
          试试这些问题：
        </p>
        <div className="preset-row">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              className="chip"
              disabled={askLoading}
              onClick={() => void ask(q)}
            >
              {q}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
