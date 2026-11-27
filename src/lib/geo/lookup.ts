import { CITIES_CN, type CityCoord } from "./cities-cn";

export type GeoSource = "local" | "open-meteo" | "photon" | "nominatim";

export interface GeoPlace {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  utcOffsetHours: number;
  source: GeoSource;
  province?: string;
}

function scoreCity(city: CityCoord, q: string): number {
  const query = q.trim().toLowerCase();
  if (!query) return -1;

  const name = city.name.toLowerCase();
  const province = (city.province ?? "").toLowerCase();
  const aliases = (city.aliases ?? []).map((a) => a.toLowerCase());
  const full = `${province}${name}`;

  if (name === query || aliases.includes(query) || full === query) return 100;
  if (province && query.includes(province) && query.includes(name)) return 95;
  if (name.startsWith(query) && query.length >= 2) return 90;
  if (aliases.some((a) => a.startsWith(query) && query.length >= 2)) return 85;
  // 广西河池 → 河池（要求地名至少 2 字，且完整命中）
  if (query.includes(name) && name.length >= 2) return 88;
  if ((full.includes(query) || query.includes(full)) && query.length >= 2) return 80;
  if (name.includes(query) && query.length >= 2) return 70;
  if (
    aliases.some(
      (a) =>
        a.length >= 2 &&
        query.length >= 2 &&
        (a.includes(query) || query.includes(a)),
    )
  ) {
    return 65;
  }
  // Province-only match is too weak for geocoding — skip
  return -1;
}

function isStrongLocalMatch(placeName: string, query: string) {
  const q = query.trim().toLowerCase();
  const n = placeName.toLowerCase();
  return n === q || q === n || q.endsWith(n) || n.startsWith(q);
}

function offsetFromLng(lng: number) {
  return Math.round(lng / 15);
}

/** Prefer Asia/Shanghai-style civil offset for CN/HK/TW/MO. */
function offsetFromTimezone(tz?: string | null, lng?: number) {
  if (!tz) return offsetFromLng(lng ?? 120);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date("2024-01-15T00:00:00Z"));
    const raw = parts.find((p) => p.type === "timeZoneName")?.value || "";
    // GMT+8 / UTC+8 / GMT+08:00
    const m = raw.match(/([+-])(\d{1,2})(?::?(\d{2}))?/);
    if (!m) return offsetFromLng(lng ?? 120);
    const sign = m[1] === "-" ? -1 : 1;
    const hours = Number(m[2]);
    const mins = Number(m[3] || 0);
    return sign * (hours + mins / 60);
  } catch {
    return offsetFromLng(lng ?? 120);
  }
}

function dedupe(places: GeoPlace[]): GeoPlace[] {
  const out: GeoPlace[] = [];
  for (const place of places) {
    const dup = out.some(
      (p) =>
        Math.abs(p.lat - place.lat) < 0.08 && Math.abs(p.lng - place.lng) < 0.08,
    );
    if (!dup) out.push(place);
  }
  return out;
}

/** Candidate query strings: full text + likely city tail (河池 / 市 / 县). */
function queryVariants(query: string): string[] {
  const q = query.trim();
  if (!q) return [];
  const variants = new Set<string>([q]);

  // 广西河池 / 广西壮族自治区河池市 → try shorter city-like tails
  const stripped = q
    .replace(/壮族自治区|维吾尔自治区|回族自治区|自治区|特别行政区|省|市|地区|盟/g, " ")
    .replace(/\s+/g, "")
    .trim();
  if (stripped && stripped !== q) variants.add(stripped);

  const cityTail = q.match(
    /([\u4e00-\u9fff]{2,8}(?:市|县|区|旗|州)?)$/,
  )?.[1];
  if (cityTail) {
    variants.add(cityTail);
    const bare = cityTail.replace(/(市|县|区|旗|州)$/, "");
    // Avoid 1-char tails like 宜州→宜 matching 宜昌
    if (bare.length >= 2) variants.add(bare);
  }

  return [...variants].filter((v) => v.length >= 2);
}

export function searchLocalCities(query: string, limit = 8): GeoPlace[] {
  const variants = queryVariants(query);
  const scored = new Map<string, { city: CityCoord; score: number }>();

  for (const variant of variants) {
    for (const city of CITIES_CN) {
      const score = scoreCity(city, variant);
      if (score < 0) continue;
      const key = `${city.province}-${city.name}`;
      const prev = scored.get(key);
      if (!prev || prev.score < score) scored.set(key, { city, score });
    }
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score || a.city.name.localeCompare(b.city.name, "zh-CN"))
    .slice(0, limit)
    .map(({ city }) => ({
      name: city.name,
      displayName: city.province ? `${city.province} · ${city.name}` : city.name,
      lat: city.lat,
      lng: city.lng,
      utcOffsetHours: city.utcOffsetHours,
      source: "local" as const,
      province: city.province,
    }));
}

/** Open-Meteo Geocoding API — free, no API key. https://open-meteo.com/en/docs/geocoding-api */
export async function searchOpenMeteo(query: string, limit = 6): Promise<GeoPlace[]> {
  const results: GeoPlace[] = [];

  for (const q of queryVariants(query)) {
    if (q.length < 2) continue;
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", q);
    url.searchParams.set("count", String(limit));
    url.searchParams.set("language", "zh");
    url.searchParams.set("format", "json");

    try {
      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: Array<{
          name: string;
          latitude: number;
          longitude: number;
          timezone?: string;
          country_code?: string;
          admin1?: string;
          admin2?: string;
        }>;
      };

      for (const row of data.results ?? []) {
        const province = row.admin1 || row.admin2;
        results.push({
          name: row.name,
          displayName: [row.country_code, province, row.name].filter(Boolean).join(" · "),
          lat: row.latitude,
          lng: row.longitude,
          utcOffsetHours: offsetFromTimezone(row.timezone, row.longitude),
          source: "open-meteo",
          province,
        });
      }
    } catch {
      // try next variant
    }
  }

  return dedupe(results).slice(0, limit);
}

/** Photon (Komoot) — open, OSM-based. https://photon.komoot.io */
export async function searchPhoton(query: string, limit = 5): Promise<GeoPlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("lang", "zh");

  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      features?: Array<{
        geometry: { coordinates: [number, number] };
        properties: {
          name?: string;
          city?: string;
          state?: string;
          country?: string;
          type?: string;
        };
      }>;
    };

    return (data.features ?? []).map((f) => {
      const [lng, lat] = f.geometry.coordinates;
      const name = f.properties.name || f.properties.city || q;
      return {
        name,
        displayName: [f.properties.country, f.properties.state, name]
          .filter(Boolean)
          .join(" · "),
        lat,
        lng,
        utcOffsetHours: offsetFromLng(lng),
        source: "photon" as const,
        province: f.properties.state,
      };
    });
  } catch {
    return [];
  }
}

/** Nominatim (OpenStreetMap) — open, rate-limited. */
export async function searchNominatim(query: string, limit = 5): Promise<GeoPlace[]> {
  const results: GeoPlace[] = [];

  for (const q of queryVariants(query)) {
    if (q.length < 2) continue;
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("accept-language", "zh");

    try {
      const res = await fetch(url.toString(), {
        headers: {
          "User-Agent": "FateMasterLocal/0.1 (local metaphysics workbench)",
          Accept: "application/json",
        },
        cache: "no-store",
      });
      if (!res.ok) continue;

      const rows = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
        name?: string;
        address?: {
          city?: string;
          town?: string;
          municipality?: string;
          county?: string;
          state?: string;
        };
      }>;

      for (const row of rows) {
        const city =
          row.name ||
          row.address?.city ||
          row.address?.town ||
          row.address?.municipality ||
          row.address?.county ||
          q;
        const lng = Number(row.lon);
        results.push({
          name: city,
          displayName: row.display_name,
          lat: Number(row.lat),
          lng,
          utcOffsetHours: offsetFromLng(lng),
          source: "nominatim",
          province: row.address?.state,
        });
      }
    } catch {
      // next variant
    }
  }

  return dedupe(results).slice(0, limit);
}

async function searchRemote(query: string): Promise<GeoPlace[]> {
  // Open-Meteo first (usually fastest / most reliable), then Photon, then Nominatim
  const openMeteo = await searchOpenMeteo(query, 6);
  if (openMeteo.length > 0) return openMeteo;

  const photon = await searchPhoton(query, 5);
  if (photon.length > 0) return photon;

  return searchNominatim(query, 5);
}

export async function resolvePlaces(query: string): Promise<GeoPlace[]> {
  const q = query.trim();
  if (!q) return [];

  const local = searchLocalCities(q, 8);
  if (local[0] && isStrongLocalMatch(local[0].name, q)) {
    // Still enrich with remote if user typed a compound place, but prefer local head
    return local;
  }

  try {
    const remote = await searchRemote(q);
    return dedupe([...local, ...remote]).slice(0, 10);
  } catch {
    return local;
  }
}
