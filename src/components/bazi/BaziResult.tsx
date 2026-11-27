"use client";

import { FormEvent, useState } from "react";
import { readTextStream } from "@/lib/ai/stream-client";
import type { BaziChart } from "@/lib/bazi/types";
import { AiFollowUpChat } from "./AiFollowUpChat";
import { WuXingRadar } from "./WuXingRadar";

const PILLAR_LABEL: Record<string, string> = {
  year: "年柱",
  month: "月柱",
  day: "日柱",
  hour: "时柱",
};

const PRESET_QUESTIONS = [
  "我的命格有什么特点？",
  "我的事业发展如何？",
  "我的感情运势如何？",
  "我的健康状况如何？",
];

export function BaziResult({ chart }: { chart: BaziChart }) {
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [qa, setQa] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [question, setQuestion] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  type SectionKey =
    | "relations"
    | "wuxing"
    | "shishen"
    | "shensha"
    | "dayun"
    | "liunian"
    | "liuyue";

  const [sectionLoading, setSectionLoading] = useState<SectionKey | null>(null);
  const [sectionError, setSectionError] = useState<Record<string, string | null>>({});
  const [sectionText, setSectionText] = useState<Record<string, string | null>>({});

  async function interpretSection(section: SectionKey) {
    setSectionLoading(section);
    setSectionError((prev) => ({ ...prev, [section]: null }));
    setSectionText((prev) => ({ ...prev, [section]: "" }));
    try {
      const res = await fetch("/api/bazi/ai/section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, chart }),
      });
      await readTextStream(res, (full) => {
        setSectionText((prev) => ({ ...prev, [section]: full }));
      });
    } catch (err) {
      setSectionError((prev) => ({
        ...prev,
        [section]: err instanceof Error ? err.message : "解读失败",
      }));
    } finally {
      setSectionLoading(null);
    }
  }

  async function runAnalyze() {
    setAiLoading(true);
    setAiError(null);
    setAiText("");
    try {
      const res = await fetch("/api/bazi/ai/analyze", {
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
    if (!text) return;
    setAskLoading(true);
    setAiError(null);
    const nextHistory = [...qa, { role: "user" as const, content: text }];
    setQa([...nextHistory, { role: "assistant", content: "" }]);
    setQuestion("");
    try {
      const res = await fetch("/api/bazi/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chart, question: text, history: qa }),
      });
      await readTextStream(res, (full) => {
        setQa([...nextHistory, { role: "assistant", content: full }]);
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "提问失败");
      setQa(nextHistory);
    } finally {
      setAskLoading(false);
    }
  }

  function onAskSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  return (
    <div className="stack bazi-result">
      <section className="panel">
        <h2>四柱结果</h2>
        <p className="muted">
          排盘用时：{chart.solarDate}（真太阳时） · 农历：{chart.lunarDate}
        </p>
        <p className="muted">
          日主：{chart.dayMaster}（{chart.dayMasterElement}）
        </p>

        <div className="solar-box">
          <div>
            <span className="label">出生地</span>
            <strong>{chart.trueSolar.birthPlace || "—"}</strong>
          </div>
          <div>
            <span className="label">钟表时间</span>
            <strong>{chart.trueSolar.clockTime}</strong>
          </div>
          <div>
            <span className="label">真太阳时</span>
            <strong>{chart.trueSolar.trueSolarTime}</strong>
          </div>
          <div>
            <span className="label">校正明细</span>
            <strong>
              经度 {chart.trueSolar.longitudeOffsetMinutes} 分 + 均时差{" "}
              {chart.trueSolar.equationOfTimeMinutes} 分 ={" "}
              {chart.trueSolar.totalOffsetMinutes} 分
              {chart.trueSolar.longitude != null
                ? `（经度 ${chart.trueSolar.longitude.toFixed(4)}° / 标准子午线 ${chart.trueSolar.standardMeridian}°）`
                : ""}
            </strong>
          </div>
        </div>

        <div className="chart-grid">
          {(
            [
              ["年柱", chart.year],
              ["月柱", chart.month],
              ["日柱", chart.day],
              ["时柱", chart.hour],
            ] as const
          ).map(([label, pillar]) => (
            <div className="pillar" key={label}>
              <div className="label">{label}</div>
              <div className="gz">
                {pillar.stem}
                {pillar.branch}
              </div>
              <div className="meta">
                {pillar.tenGod} · {pillar.nayin}
              </div>
              <div className="meta">
                天干{pillar.stemElement} / 地支{pillar.branchElement}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>八字详解</h2>
        <div className="detail-grid">
          {(
            [
              ["年柱", chart.year],
              ["月柱", chart.month],
              ["日柱", chart.day],
              ["时柱", chart.hour],
            ] as const
          ).map(([label, p]) => (
            <div className="detail-card" key={label}>
              <h3>{label}</h3>
              <p>
                {p.stem}
                {p.branch}
              </p>
              <ul>
                <li>天干五行：{p.stemElement}</li>
                <li>地支五行：{p.branchElement}</li>
                <li>纳音：{p.nayin}</li>
                <li>十神：{p.tenGod}</li>
                <li>藏干：{p.hiddenStems.join("、") || "—"}</li>
                {p.diShi ? <li>地势：{p.diShi}</li> : null}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="panel ai-panel">
        <h2>AI 八字分析</h2>
        <p className="muted">基于排盘结构化数据，调用 SiliconFlow 大模型深度解读。</p>
        <div className="cta-row">
          <button type="button" className="btn btn-primary" onClick={runAnalyze} disabled={aiLoading}>
            {aiLoading ? "生成中…" : "开始 AI 分析"}
          </button>
        </div>
        {aiError ? <p className="error">{aiError}</p> : null}
        {aiText !== null ? (
          <pre className={`ai-output ${aiLoading ? "streaming" : ""}`}>{aiText}</pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="AI 八字分析"
          baseAnswer={aiText}
          baseStreaming={aiLoading}
          suggestions={[
            "今年事业要注意什么？",
            "我的财运在什么阶段较好？",
            "感情方面有哪些提醒？",
            "健康上需要注意什么？",
            "命局里最该把握的机会是什么？",
          ]}
        />
      </section>

      <section className="panel ai-panel">
        <h2>AI 八字问答</h2>
        <p className="muted">基于你的八字继续追问，回答仅供参考。</p>
        <div className="preset-row">
          {PRESET_QUESTIONS.map((q) => (
            <button key={q} type="button" className="chip" onClick={() => void ask(q)} disabled={askLoading}>
              {q}
            </button>
          ))}
        </div>
        <div className="qa-list">
          {qa.map((m, i) => (
            <div key={i} className={`qa-bubble ${m.role}`}>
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
        <form className="ask-form" onSubmit={onAskSubmit}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="请输入您的问题，例如：我适合从事什么行业？"
          />
          <button className="btn btn-primary" type="submit" disabled={askLoading}>
            {askLoading ? "…" : "提问"}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>刑冲会合法则</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "relations"}
            onClick={() => void interpretSection("relations")}
          >
            {sectionLoading === "relations" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">列出本盘刑冲会合事实；点右侧按钮交给 AI 流式解读。</p>
        <div className="relation-pillars">
          {(
            [
              ["year", chart.year],
              ["month", chart.month],
              ["day", chart.day],
              ["hour", chart.hour],
            ] as const
          ).map(([key, p]) => (
            <div key={key} className="relation-pillar">
              <span>{PILLAR_LABEL[key]}</span>
              <strong>
                {p.stem}
                {p.branch}
              </strong>
            </div>
          ))}
        </div>
        {chart.relations.length === 0 ? (
          <p className="muted">本盘未见明显刑冲会合。</p>
        ) : (
          <ul className="relation-list">
            {chart.relations.map((r, i) => (
              <li key={`${r.detail}-${i}`}>
                <span className={`rel-tag rel-${r.type}`}>{r.label}</span>
                <span>
                  {PILLAR_LABEL[r.from]} → {PILLAR_LABEL[r.to]}：{r.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
        {sectionError.relations ? <p className="error">{sectionError.relations}</p> : null}
        {sectionText.relations != null ? (
          <pre className={`ai-output ${sectionLoading === "relations" ? "streaming" : ""}`}>
            {sectionText.relations}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="刑冲会合法则"
          baseAnswer={sectionText.relations}
          baseStreaming={sectionLoading === "relations"}
          suggestions={[
            "本盘刑冲对我感情有什么影响？",
            "六合/三合会带来哪些助力？",
            "哪些冲刑最需要化解？",
            "刑冲对事业决策有何提醒？",
            "时柱相关关系对子女运怎样？",
          ]}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>五行分析</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "wuxing"}
            onClick={() => void interpretSection("wuxing")}
          >
            {sectionLoading === "wuxing" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">
          日主 {chart.dayMaster}（{chart.dayMasterElement}）· 点右侧按钮让 AI 流式解释强弱与喜用
        </p>
        <WuXingRadar data={chart.wuXing} />
        {sectionError.wuxing ? <p className="error">{sectionError.wuxing}</p> : null}
        {sectionText.wuxing != null ? (
          <pre className={`ai-output ${sectionLoading === "wuxing" ? "streaming" : ""}`}>
            {sectionText.wuxing}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="五行分析"
          baseAnswer={sectionText.wuxing}
          baseStreaming={sectionLoading === "wuxing"}
          suggestions={[
            "我五行偏弱或偏旺该怎么调？",
            "喜用神在生活里怎么落实？",
            "颜色、方位、职业怎么选更合盘？",
            "补泻五行有哪些注意事项？",
            "五行失衡对情绪有何影响？",
          ]}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>十神分析</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "shishen"}
            onClick={() => void interpretSection("shishen")}
          >
            {sectionLoading === "shishen" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <div className="detail-grid">
          {chart.tenGodDetails.map((col) => (
            <div className="detail-card" key={col.pillar}>
              <h3>{col.pillarLabel}</h3>
              <ul>
                {col.items.map((item, idx) => (
                  <li key={`${item.name}-${idx}`}>
                    <strong>{item.name}</strong>
                    {item.kind === "藏干" && item.percent != null ? ` · 藏干${item.percent}%` : " · 主星"}
                    <div className="muted">{item.meaning}</div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="summary-box">
          <h3>总体特征分析</h3>
          <p>
            {Object.entries(chart.tenGodSummary)
              .map(([k, v]) => `${k}${v}次`)
              .join("，")}
            。这些特质在人生不同阶段显现，共同构成性格与人生路径。
          </p>
        </div>
        {sectionError.shishen ? <p className="error">{sectionError.shishen}</p> : null}
        {sectionText.shishen != null ? (
          <pre className={`ai-output ${sectionLoading === "shishen" ? "streaming" : ""}`}>
            {sectionText.shishen}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="十神分析"
          baseAnswer={sectionText.shishen}
          baseStreaming={sectionLoading === "shishen"}
          suggestions={[
            "正财多代表什么性格？",
            "哪个十神最影响我的事业？",
            "食伤旺对我有什么利弊？",
            "官杀对我的压力体现在哪？",
            "印星强弱对学习运怎样？",
          ]}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>神煞分析</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "shensha"}
            onClick={() => void interpretSection("shensha")}
          >
            {sectionLoading === "shensha" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">神煞仅作辅助参考；点右侧按钮让 AI 流式翻译吉神/煞星含义。</p>
        <div className="detail-grid">
          {(
            [
              ["year", "年柱 · 祖辈童年"],
              ["month", "月柱 · 父母青年"],
              ["day", "日柱 · 自身配偶"],
              ["hour", "时柱 · 子女晚年"],
            ] as const
          ).map(([key, label]) => (
            <div className="detail-card" key={key}>
              <h3>{label}</h3>
              <div className="shensha-list">
                {(chart.shenSha[key] ?? []).length === 0 ? (
                  <p className="muted">暂无显著神煞</p>
                ) : (
                  chart.shenSha[key].map((s) => (
                    <div className="shensha-item" key={s.name}>
                      <div className="shensha-head">
                        <strong>{s.name}</strong>
                        <span className={s.type === "吉" ? "tag-good" : "tag-bad"}>{s.type}</span>
                      </div>
                      <p>{s.desc}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
        {sectionError.shensha ? <p className="error">{sectionError.shensha}</p> : null}
        {sectionText.shensha != null ? (
          <pre className={`ai-output ${sectionLoading === "shensha" ? "streaming" : ""}`}>
            {sectionText.shensha}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="神煞分析"
          baseAnswer={sectionText.shensha}
          baseStreaming={sectionLoading === "shensha"}
          suggestions={[
            "天乙贵人怎么应验？",
            "本盘吉神主要帮我什么？",
            "煞星需要特别规避吗？",
            "桃花类神煞对感情怎样？",
            "神煞和十神该怎么一起看？",
          ]}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>大运详情（十年运势）</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "dayun"}
            onClick={() => void interpretSection("dayun")}
          >
            {sectionLoading === "dayun" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">分析十年运势周期的人生阶段变化（支持流式输出）</p>
        <p className="muted">
          {chart.yunStartText} · 参考起运：{chart.yunStartSolar}
        </p>
        {chart.majorCycles.find((c) => c.isCurrent) ? (
          <p className="current-yun">
            当前大运：
            {chart.majorCycles.find((c) => c.isCurrent)!.ganZhi}（
            {chart.majorCycles.find((c) => c.isCurrent)!.tenGod}） · 年龄{" "}
            {chart.majorCycles.find((c) => c.isCurrent)!.startAge}-
            {chart.majorCycles.find((c) => c.isCurrent)!.endAge}
          </p>
        ) : null}
        <div className="module-grid">
          {chart.majorCycles.map((c) => (
            <div className={`module-card ${c.isCurrent ? "current" : ""}`} key={c.index}>
              <h3>
                第{c.index}运 · {c.startYear}年
              </h3>
              <p className="yun-gz">
                {c.ganZhi} · {c.tenGod}
              </p>
              <p>年龄范围：{c.startAge}-{c.endAge}岁</p>
              <p>
                天干{c.stemElement}：{c.stemTrait}
              </p>
              <p>
                地支{c.branchElement}：{c.branchTrait}
              </p>
            </div>
          ))}
        </div>
        {sectionError.dayun ? <p className="error">{sectionError.dayun}</p> : null}
        {sectionText.dayun != null ? (
          <pre className={`ai-output ${sectionLoading === "dayun" ? "streaming" : ""}`}>
            {sectionText.dayun}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="大运详情"
          baseAnswer={sectionText.dayun}
          baseStreaming={sectionLoading === "dayun"}
          suggestions={[
            "当前大运适合创业吗？",
            "这十年感情运如何？",
            "下一运和现在相比有何转折？",
            "大运里财官机会在哪几年？",
            "如何把握当前运势的重点？",
          ]}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>流年分析</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "liunian"}
            onClick={() => void interpretSection("liunian")}
          >
            {sectionLoading === "liunian" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">分析大运与流年的组合影响（支持流式输出）</p>
        <div className="module-grid liunian-grid">
          {chart.liuNian.slice(0, 40).map((n) => (
            <div className="module-card" key={n.year}>
              <h3>
                {n.age}岁 {n.ganZhi}
              </h3>
              <p>{n.year}</p>
              <p className="tag-inline">{n.tenGod}</p>
              <p>
                天干{n.stemElement} | 地支{n.branchElement}
              </p>
              <p className="muted">特征：{n.tip}</p>
            </div>
          ))}
        </div>
        {sectionError.liunian ? <p className="error">{sectionError.liunian}</p> : null}
        {sectionText.liunian != null ? (
          <pre className={`ai-output ${sectionLoading === "liunian" ? "streaming" : ""}`}>
            {sectionText.liunian}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="流年分析"
          baseAnswer={sectionText.liunian}
          baseStreaming={sectionLoading === "liunian"}
          suggestions={[
            "今年要注意什么？",
            "近三年哪一年运势更好？",
            "流年对事业有何提醒？",
            "流年感情上容易有变动吗？",
            "哪几年适合重大决策？",
          ]}
        />
      </section>

      <section className="panel">
        <h2>流年转换点</h2>
        <p className="muted">
          有{chart.transitions.length}个明显转折点，需提前规划
        </p>
        <div className="transition-grid">
          {chart.transitions.map((t) => (
            <div className="module-card" key={`${t.year}-${t.from}-${t.to}`}>
              <h3>
                {t.year}（{t.age}岁）
              </h3>
              <p>
                从{t.from}（偏向{t.fromTone === "顺" ? "顺遂" : "挑战"}）转变为{t.to}
                （偏向{t.toTone === "顺" ? "顺遂" : "挑战"}）。{t.advice}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>流月分析</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={sectionLoading === "liuyue"}
            onClick={() => void interpretSection("liuyue")}
          >
            {sectionLoading === "liuyue" ? "生成中…" : "AI 解读"}
          </button>
        </div>
        <p className="muted">
          分析{chart.liuYueYear}年节令流月；每张卡片含公历起止日期（AI 支持流式输出）
        </p>
        <div className="module-grid">
          {chart.liuYue.map((m) => {
            const start = m.startSolar || "";
            const end = m.endSolar || "";
            const range =
              m.solarRange ||
              (start && end ? `${start} 至 ${end}` : start || end || "");
            return (
              <div className="module-card" key={`${m.index}-${m.ganZhi}-${start}`}>
                <div className="liuyue-head">
                  <span>{chart.liuYueYear} 年</span>
                  <span>{m.ganZhi}</span>
                </div>
                <h3>{m.name}</h3>
                <p className="solar-range">
                  {range ? `公历 ${range}` : "公历日期未生成，请重新点击「真太阳时排盘」"}
                </p>
                {start && end ? (
                  <p className="muted">
                    起 {start} · 止 {end}
                  </p>
                ) : null}
                {m.startLunar ? <p className="muted">节令农历：{m.startLunar}</p> : null}
                <p>
                  天干{m.stemElement} · {m.tenGod}
                </p>
                <p>地支{m.branchElement}</p>
              </div>
            );
          })}
        </div>
        {sectionError.liuyue ? <p className="error">{sectionError.liuyue}</p> : null}
        {sectionText.liuyue != null ? (
          <pre className={`ai-output ${sectionLoading === "liuyue" ? "streaming" : ""}`}>
            {sectionText.liuyue}
          </pre>
        ) : null}
        <AiFollowUpChat
          chart={chart}
          topic="流月分析"
          baseAnswer={sectionText.liuyue}
          baseStreaming={sectionLoading === "liuyue"}
          suggestions={[
            "最近两个节令适合谈合作吗？",
            "哪几个月财运更顺？",
            "流月里哪段适合推进感情？",
            "工作变动最好选哪个月？",
            "下个节令需要注意什么？",
          ]}
        />
      </section>
    </div>
  );
}
