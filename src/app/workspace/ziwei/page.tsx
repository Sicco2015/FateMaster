"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ZiweiResult } from "@/components/ziwei/ZiweiResult";
import type { GeoPlace } from "@/lib/geo/lookup";
import type { ZiweiChart } from "@/lib/ziwei/types";

const STORAGE_KEY = "fatemaster.ziwei.records";

type RecordItem = {
  id: string;
  label: string;
  chart: ZiweiChart;
  savedAt: number;
};

function loadRecords(): RecordItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecordItem[];
  } catch {
    return [];
  }
}

function saveRecords(items: RecordItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
}

export default function ZiweiPage() {
  const [mode, setMode] = useState<"form" | "chart">("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<ZiweiChart | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);

  const [name, setName] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [calendarType, setCalendarType] = useState<"solar" | "lunar">("solar");
  const [year, setYear] = useState(1992);
  const [month, setMonth] = useState(2);
  const [day, setDay] = useState(13);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(31);
  const [useTrueSolar, setUseTrueSolar] = useState(true);

  const [placeQuery, setPlaceQuery] = useState("广西河池");
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [selected, setSelected] = useState<GeoPlace | null>(null);

  useEffect(() => {
    setRecords(loadRecords());
  }, []);

  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 1) {
      setPlaces([]);
      return;
    }
    if (selected && (q === selected.name || q === selected.displayName)) return;

    const timer = setTimeout(async () => {
      setPlaceLoading(true);
      try {
        const res = await fetch(`/api/geo/lookup?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setPlaces(data.places ?? []);
        setPlaceOpen(true);
      } catch {
        setPlaces([]);
      } finally {
        setPlaceLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [placeQuery, selected]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/geo/lookup?q=${encodeURIComponent("河池")}`);
      const data = await res.json();
      const first = (data.places as GeoPlace[] | undefined)?.[0];
      if (!cancelled && first) {
        setSelected(first);
        setPlaceQuery(first.displayName || first.name);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const coordHint = useMemo(() => {
    if (!selected) return "请选择出生地以自动填充经纬度";
    return `${selected.displayName} · 经度 ${selected.lng.toFixed(4)}° · 纬度 ${selected.lat.toFixed(4)}°`;
  }, [selected]);

  function persistChart(next: ZiweiChart) {
    const id = `${next.solarDate}-${next.timeIndex}-${next.name}-${Date.now()}`;
    const label = `${next.name}（${next.input.year}/${String(next.input.month).padStart(2, "0")}/${String(next.input.day).padStart(2, "0")} ${String(next.input.hour).padStart(2, "0")}:${String(next.input.minute ?? 0).padStart(2, "0")}）`;
    const item: RecordItem = { id, label, chart: next, savedAt: Date.now() };
    const merged = [item, ...loadRecords().filter((r) => r.label !== label)];
    saveRecords(merged);
    setRecords(merged);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let place = selected;
    if (!place && placeQuery.trim()) {
      try {
        const res = await fetch(
          `/api/geo/lookup?q=${encodeURIComponent(placeQuery.trim())}`,
        );
        const data = await res.json();
        place = (data.places as GeoPlace[] | undefined)?.[0] ?? null;
        if (place) {
          setSelected(place);
          setPlaceQuery(place.displayName || place.name);
        }
      } catch {
        // server resolves
      }
    }

    if (useTrueSolar && !place?.lng && !placeQuery.trim()) {
      setLoading(false);
      setError("请填写出生地");
      return;
    }

    const payload = {
      name: name.trim() || "未命名",
      year,
      month,
      day,
      hour,
      minute,
      gender,
      calendarType,
      birthPlace: place?.displayName || placeQuery.trim(),
      latitude: place?.lat,
      longitude: place?.lng,
      utcOffsetHours: place?.utcOffsetHours ?? 8,
      useTrueSolarTime: useTrueSolar,
    };

    try {
      const res = await fetch("/api/ziwei/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "排盘失败");
      setChart(data.chart);
      persistChart(data.chart);
      setMode("chart");
    } catch (err) {
      setChart(null);
      setError(err instanceof Error ? err.message : "排盘失败");
    } finally {
      setLoading(false);
    }
  }

  function openRecord(item: RecordItem) {
    setChart(item.chart);
    setMode("chart");
  }

  function fillFromRecord(item: RecordItem) {
    const i = item.chart.input;
    setName(item.chart.name === "未命名" ? "" : item.chart.name);
    setGender(i.gender);
    setCalendarType(i.calendarType === "lunar" ? "lunar" : "solar");
    setYear(i.year);
    setMonth(i.month);
    setDay(i.day);
    setHour(i.hour);
    setMinute(i.minute ?? 0);
    setUseTrueSolar(i.useTrueSolarTime !== false);
    if (i.birthPlace) {
      setPlaceQuery(i.birthPlace);
      setSelected(
        i.latitude != null && i.longitude != null
          ? {
              name: i.birthPlace,
              displayName: i.birthPlace,
              lat: i.latitude,
              lng: i.longitude,
              utcOffsetHours: i.utcOffsetHours ?? 8,
              source: "local",
            }
          : null,
      );
    }
    setMode("form");
    setChart(null);
  }

  function deleteCurrent() {
    if (!chart) return;
    const next = loadRecords().filter(
      (r) =>
        !(
          r.chart.solarDate === chart.solarDate &&
          r.chart.name === chart.name &&
          r.chart.timeIndex === chart.timeIndex
        ),
    );
    saveRecords(next);
    setRecords(next);
    setChart(null);
    setMode("form");
  }

  if (mode === "chart" && chart) {
    return (
      <main className="page stack">
        <section className="panel zw-page-head">
          <div>
            <h1>紫微斗数排盘</h1>
            <p className="muted">
              十二宫与星曜安星，结合 AI 解读性格、运势与人生结构。
            </p>
          </div>
          <div className="zw-record-bar">
            <select
              value=""
              onChange={(e) => {
                const item = records.find((r) => r.id === e.target.value);
                if (item) openRecord(item);
              }}
            >
              <option value="" disabled>
                {chart.name}（{chart.input.year}/{String(chart.input.month).padStart(2, "0")}/
                {String(chart.input.day).padStart(2, "0")} {String(chart.input.hour).padStart(2, "0")}:
                {String(chart.input.minute ?? 0).padStart(2, "0")}）
              </option>
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setMode("form")}>
              新增紫微排盘
            </button>
          </div>
        </section>
        <ZiweiResult chart={chart} onDelete={deleteCurrent} onNew={() => setMode("form")} />
      </main>
    );
  }

  return (
    <main className="page stack">
      <section className="panel">
        <div className="zw-page-head">
          <div>
            <h1>紫微斗数排盘</h1>
            <p className="muted">
              紫微斗数以十二宫与星曜变化呈现人生结构，AI 提供解读与追问。
            </p>
          </div>
          <div className="cta-row">
            {records.length > 0 && chart ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode("chart")}>
                返回记录
              </button>
            ) : null}
            {records[0] ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => fillFromRecord(records[0])}
              >
                从记录填充
              </button>
            ) : null}
          </div>
        </div>

        <form className="stack zw-form" onSubmit={onSubmit}>
          <h2 className="zw-section-title">基本信息</h2>
          <div className="form-grid">
            <label>
              姓名
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="仅用于记录，不影响排盘"
              />
            </label>
            <label>
              性别
              <select value={gender} onChange={(e) => setGender(e.target.value as "male" | "female")}>
                <option value="male">男</option>
                <option value="female">女</option>
              </select>
            </label>
          </div>
          <p className="muted zw-field-hint">姓名仅用于记录，不影响计算结果。</p>

          <h2 className="zw-section-title">时间信息</h2>
          <div className="zw-cal-toggle">
            <button
              type="button"
              className={calendarType === "solar" ? "active" : ""}
              onClick={() => setCalendarType("solar")}
            >
              阳历
            </button>
            <button
              type="button"
              className={calendarType === "lunar" ? "active" : ""}
              onClick={() => setCalendarType("lunar")}
            >
              农历
            </button>
          </div>

          <div className="form-grid">
            <label>
              出生日期
              <div className="zw-date-row">
                <input
                  type="number"
                  value={year}
                  min={1900}
                  max={2100}
                  required
                  onChange={(e) => setYear(Number(e.target.value))}
                />
                <span>年</span>
                <input
                  type="number"
                  value={month}
                  min={1}
                  max={12}
                  required
                  onChange={(e) => setMonth(Number(e.target.value))}
                />
                <span>月</span>
                <input
                  type="number"
                  value={day}
                  min={1}
                  max={31}
                  required
                  onChange={(e) => setDay(Number(e.target.value))}
                />
                <span>日</span>
              </div>
            </label>
            <label>
              出生时辰
              <div className="zw-date-row">
                <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, "0")}时
                    </option>
                  ))}
                </select>
                <select value={minute} onChange={(e) => setMinute(Number(e.target.value))}>
                  {Array.from({ length: 60 }, (_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, "0")}分
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>
          <p className="muted zw-field-hint">紫微斗数需要准确出生时辰。</p>

          <div className="place-field">
            <label>
              出生地点
              <input
                value={placeQuery}
                autoComplete="off"
                placeholder="如：上海 / 广西河池 / 乌鲁木齐"
                required={useTrueSolar}
                onChange={(e) => {
                  setPlaceQuery(e.target.value);
                  setSelected(null);
                  setPlaceOpen(true);
                }}
                onFocus={() => setPlaceOpen(true)}
              />
            </label>
            {placeOpen && places.length > 0 ? (
              <ul className="place-suggest">
                {places.map((p) => (
                  <li key={`${p.source}-${p.displayName}-${p.lng}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(p);
                        setPlaceQuery(p.displayName || p.name);
                        setPlaceOpen(false);
                      }}
                    >
                      <strong>{p.name}</strong>
                      <span>
                        {p.displayName} · {p.lng.toFixed(2)}°E / {p.lat.toFixed(2)}°N
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="muted" style={{ margin: "0.4rem 0 0", fontSize: "0.85rem" }}>
              {placeLoading ? "正在检索出生地…" : coordHint}
            </p>
          </div>

          <label className="zw-switch">
            <input
              type="checkbox"
              checked={useTrueSolar}
              onChange={(e) => setUseTrueSolar(e.target.checked)}
            />
            <span>使用真太阳时</span>
          </label>

          <button className="btn btn-primary zw-submit" type="submit" disabled={loading}>
            {loading ? "生成中…" : "生成紫微命盘"}
          </button>
        </form>

        {error ? <p className="error">{error}</p> : null}

        {records.length > 0 ? (
          <div className="zw-history">
            <h3>历史记录</h3>
            <div className="preset-row">
              {records.slice(0, 8).map((r) => (
                <button key={r.id} type="button" className="chip" onClick={() => openRecord(r)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
