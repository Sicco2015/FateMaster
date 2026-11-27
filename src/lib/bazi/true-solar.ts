export interface TrueSolarResult {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  applied: boolean;
  /** Longitude correction in minutes: 4 * (lng - standardMeridian) */
  longitudeOffsetMinutes: number;
  /** Equation of time in minutes */
  equationOfTimeMinutes: number;
  /** Total correction applied to clock time */
  totalOffsetMinutes: number;
  standardMeridian: number;
  clockTime: string;
  trueSolarTime: string;
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000);
}

/**
 * Approximate equation of time (minutes).
 * Spencer / NOAA simplified form — good enough for hour-pillar boundaries.
 */
export function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const n = dayOfYear(year, month, day);
  const b = ((2 * Math.PI) / 365) * (n - 81);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatStamp(y: number, m: number, d: number, h: number, mi: number) {
  return `${y}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)}`;
}

/**
 * Convert civil clock time at birthplace to approximate true solar time.
 * 1) longitude vs legal standard meridian (15° × utcOffset)
 * 2) equation of time
 */
export function applyTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  longitude?: number,
  utcOffsetHours = 8,
): TrueSolarResult {
  const clockTime = formatStamp(year, month, day, hour, minute);

  if (longitude == null || Number.isNaN(longitude)) {
    return {
      year,
      month,
      day,
      hour,
      minute,
      applied: false,
      longitudeOffsetMinutes: 0,
      equationOfTimeMinutes: 0,
      totalOffsetMinutes: 0,
      standardMeridian: utcOffsetHours * 15,
      clockTime,
      trueSolarTime: clockTime,
    };
  }

  const standardMeridian = utcOffsetHours * 15;
  const longitudeOffsetMinutes = (longitude - standardMeridian) * 4;
  const eot = equationOfTimeMinutes(year, month, day);
  const totalOffsetMinutes = Math.round(longitudeOffsetMinutes + eot);

  const date = new Date(year, month - 1, day, hour, minute + totalOffsetMinutes);
  const result = {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };

  return {
    ...result,
    applied: totalOffsetMinutes !== 0,
    longitudeOffsetMinutes: Math.round(longitudeOffsetMinutes * 10) / 10,
    equationOfTimeMinutes: Math.round(eot * 10) / 10,
    totalOffsetMinutes,
    standardMeridian,
    clockTime,
    trueSolarTime: formatStamp(
      result.year,
      result.month,
      result.day,
      result.hour,
      result.minute,
    ),
  };
}
