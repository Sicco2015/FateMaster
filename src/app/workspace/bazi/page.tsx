"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { BaziResult } from "@/components/bazi/BaziResult";
import type { BaziChart } from "@/lib/bazi/types";
import type { GeoPlace } from "@/lib/geo/lookup";

export default function BaziPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<BaziChart | null>(null);

  const [placeQuery, setPlaceQuery] = useState("上海");
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [selected, setSelected] = useState<GeoPlace | null>(null);

  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 1) {
      setPlaces([]);
      return;
    }
    if (selected && (q === selected.name || q === selected.displayName)) {
      return;
    }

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
      const res = await fetch("/api/geo/lookup?q=%E4%B8%8A%E6%B5%B7");
      const data = await res.json();
      const first = (data.places as GeoPlace[] | undefined)?.[0];
      if (!cancelled && first) {
        setSelected(first);
        setPlaceQuery(first.name);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const coordHint = useMemo(() => {
    if (!selected) return "请选择出生地以自动填充经纬度";
    return `${selected.displayName} · 经度 ${selected.lng.toFixed(4)}° · 纬度 ${selected.lat.toFixed(4)}° · UTC${selected.utcOffsetHours >= 0 ? "+" : ""}${selected.utcOffsetHours}`;
  }, [selected]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const fd = new FormData(e.currentTarget);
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
          setPlaceQuery(place.name);
        }
      } catch {
        // server will resolve
      }
    }

    const payload = {
      year: Number(fd.get("year")),
      month: Number(fd.get("month")),
      day: Number(fd.get("day")),
      hour: Number(fd.get("hour")),
      minute: Number(fd.get("minute") || 0),
      gender: String(fd.get("gender") || "unknown"),
      calendarType: String(fd.get("calendarType") || "solar"),
      birthPlace: place?.displayName || placeQuery.trim(),
      latitude: place?.lat,
      longitude: place?.lng,
      utcOffsetHours: place?.utcOffsetHours ?? 8,
      useTrueSolarTime: true,
    };

    if (!payload.birthPlace) {
      setLoading(false);
      setError("请填写出生地");
      return;
    }

    try {
      const res = await fetch("/api/bazi/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "排盘失败");
      setChart(data.chart);
    } catch (err) {
      setChart(null);
      setError(err instanceof Error ? err.message : "排盘失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page stack">
      <section className="panel">
        <h1>八字排盘</h1>
        <p className="muted">
          输入出生地自动匹配经纬度，默认按真太阳时起盘；结果含刑冲会合、五行、十神、神煞、大运流年与 SiliconFlow AI 解读。
        </p>

        <form className="stack" onSubmit={onSubmit} style={{ marginTop: "1.25rem" }}>
          <div className="place-field">
            <label>
              出生地
              <input
                name="birthPlace"
                value={placeQuery}
                autoComplete="off"
                placeholder="如：上海 / 广西河池 / 乌鲁木齐"
                required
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
                        setPlaceQuery(p.name);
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
              {placeLoading
                ? "正在检索出生地（本地库 + Open-Meteo / Photon / Nominatim）…"
                : coordHint}
            </p>
          </div>

          <div className="form-grid">
            <label>
              年
              <input name="year" type="number" defaultValue={1992} required />
            </label>
            <label>
              月
              <input name="month" type="number" min={1} max={12} defaultValue={2} required />
            </label>
            <label>
              日
              <input name="day" type="number" min={1} max={31} defaultValue={13} required />
            </label>
            <label>
              时（钟表时）
              <input name="hour" type="number" min={0} max={23} defaultValue={9} required />
            </label>
            <label>
              分
              <input name="minute" type="number" min={0} max={59} defaultValue={29} />
            </label>
            <label>
              历法
              <select name="calendarType" defaultValue="solar">
                <option value="solar">公历</option>
                <option value="lunar">农历</option>
              </select>
            </label>
            <label>
              性别
              <select name="gender" defaultValue="male">
                <option value="male">男</option>
                <option value="female">女</option>
                <option value="unknown">未知</option>
              </select>
            </label>
            <label>
              经度（自动）
              <input
                readOnly
                value={selected ? selected.lng.toFixed(4) : ""}
                placeholder="选择出生地后自动填入"
              />
            </label>
            <label>
              纬度（自动）
              <input
                readOnly
                value={selected ? selected.lat.toFixed(4) : ""}
                placeholder="选择出生地后自动填入"
              />
            </label>
          </div>

          <div className="cta-row">
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "排盘中…" : "真太阳时排盘"}
            </button>
          </div>
        </form>

        {error ? <p className="error">{error}</p> : null}
      </section>

      {chart ? <BaziResult chart={chart} /> : null}
    </main>
  );
}
