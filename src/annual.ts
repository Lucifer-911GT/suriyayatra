// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * The year chart (ดวงประจำปี / ดวงกาลชาตาประจำปี) and อนุทักษา.
 *
 * - The year chart is cast for the moment the Sun comes back to its longitude at birth. It is cast
 *   with the completed age and read for the running age that follows (โคลวิถี หน้า 95–98).
 * - อนุทักษา splits that year into eight periods in the ทักษา order, starting with the planet of
 *   the year chart's day. Each period lasts while the Sun moves 360° × its มหาทักษา strength ÷ 108
 *   — อาทิตย์ 20°, จันทร์ 50°, อังคาร 26°40′, พุธ 56°40′, เสาร์ 33°20′, พฤหัสบดี 63°20′, ราหู 40°,
 *   ศุกร์ 70° — so the eight end exactly at the next return (โคลวิถี หน้า 98: "อาทิตย์เดิน ๑ ปี
 *   ๓๖๐ องศา" × กำลัง ÷ ๑๐๘). The book's day counts (20, 50, 26 … 70, summing to 358) are those
 *   degrees rounded to days; the degrees are used here.
 */
import { MINUTES_PER_DAY, assertMoment, sunLongitude, toThaiClock, type Moment } from './astro.js';
import { birthWeekday, type BirthWeekday, type DayPlanet } from './birthday.js';
import { fromJdn, toJdn } from './julian.js';
import { FULL, mod } from './math.js';
import { TAKSA_ORDER } from './taksa.js';

/** มหาทักษา strength of each planet in years (they add up to 108). */
export const MAHA_TAKSA_YEARS: Readonly<Record<DayPlanet, number>> = Object.freeze({ 1: 6, 2: 15, 3: 8, 4: 17, 5: 19, 6: 21, 7: 10, 8: 12 });

const toMinutes = (m: Moment) => m.jdn * MINUTES_PER_DAY + m.minute;
const toMoment = (t: number): Moment => {
  const jdn = Math.floor(t / MINUTES_PER_DAY);
  return { jdn, minute: t - jdn * MINUTES_PER_DAY };
};

/** Signed arcminutes from `target` to `l`, in (−10800, 10800]. */
const ahead = (l: number, target: number) => {
  const d = mod(l - target, FULL);
  return d > FULL / 2 ? d - FULL : d;
};

/**
 * The first whole minute in [lo, hi] at which the Sun has reached `target` (arcminutes). The Sun
 * never goes backwards, so the search is a bisection; it needs the Sun to be behind `target` at
 * `lo` and past it at `hi`, less than half a circle either way.
 */
function sunReaches(target: number, lo: number, hi: number): number {
  if (!(ahead(sunLongitude(toMoment(lo)), target) < 0 && ahead(sunLongitude(toMoment(hi)), target) >= 0)) {
    throw new RangeError('The Sun does not reach that longitude in the search window');
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ahead(sunLongitude(toMoment(mid)), target) >= 0) hi = mid;
    else lo = mid;
  }
  return hi;
}

export interface SolarReturn {
  /** The first whole minute the Sun is back at its birth longitude (UTC+06:42 clock). */
  at: Moment;
  /** The same moment in Thai standard time. */
  thai: { date: { year: number; month: number; day: number }; time: string; minute: number };
  /** The Sun's longitude at birth, arcminutes. */
  sunLongitude: number;
  /** Day of the year chart as Thai astrology names it (Wednesday night is ราหู). */
  day: BirthWeekday;
}

/**
 * The year chart's moment in `year` (Gregorian) for someone born at `birth`: when the Sun comes
 * back to its longitude at birth. Its day decides the year's ทักษา by the second method
 * (โคลวิถี หน้า 98) and starts {@link anuTaksaYear}.
 */
export function solarReturn(birth: Moment, year: number): SolarReturn {
  assertMoment(birth);
  if (!Number.isInteger(year)) throw new RangeError('year must be a whole number');
  const born = fromJdn(birth.jdn);
  if (year < born.year) throw new RangeError('year is before the year of birth');
  const target = sunLongitude(birth);
  // Around the birthday in that year; the Thai year (≈365.2588 days) runs about 23 minutes
  // longer than the calendar year, so the return drifts about a day every 61 years.
  const day = Math.min(born.day, 28);
  const centre = toJdn({ year, month: born.month, day }) * MINUTES_PER_DAY;
  const t = sunReaches(target, centre - 20 * MINUTES_PER_DAY, centre + 20 * MINUTES_PER_DAY);
  const at = toMoment(t);
  const thai = toThaiClock(at);
  return {
    at, thai, sunLongitude: target,
    day: birthWeekday(thai.date, Math.floor(thai.minute / 60), thai.minute % 60),
  };
}

export interface AnuTaksaPeriod {
  planet: DayPlanet;
  /** Degrees of the Sun's motion this period lasts. */
  degrees: number;
  /** First whole minute of the period (UTC+06:42 clock). */
  start: Moment;
  /** First whole minute of the next period. */
  end: Moment;
}

export interface AnuTaksaYear {
  /** The year chart that starts this year of life. */
  from: SolarReturn;
  /** The next year chart; the last period ends there. */
  to: SolarReturn;
  periods: AnuTaksaPeriod[];
}

/**
 * อนุทักษา for the year of life that starts with the year chart in `year`: eight periods in the
 * ทักษา order from the planet of the year chart's day, each lasting 360° × strength ÷ 108 of the
 * Sun's motion.
 */
export function anuTaksaYear(birth: Moment, year: number): AnuTaksaYear {
  const from = solarReturn(birth, year);
  const to = solarReturn(birth, year + 1);
  const first = TAKSA_ORDER.indexOf(from.day.planet);
  const periods: AnuTaksaPeriod[] = [];
  const end = toMinutes(to.at);
  // The Sun's motion since the year chart, 0 up to (not including) a full circle before `end`.
  const progress = (t: number) => mod(sunLongitude(toMoment(t)) - from.sunLongitude, FULL);
  let start = toMinutes(from.at);
  let moved = 0;
  for (let i = 0; i < 8; i++) {
    const planet = TAKSA_ORDER[(first + i) % 8];
    const arc = (FULL * MAHA_TAKSA_YEARS[planet]) / 108;
    moved += arc;
    let stop = end;
    if (i < 7) {
      // first whole minute with progress ≥ moved, in (start, end)
      let lo = start, hi = end - 1;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (progress(mid) >= moved) hi = mid;
        else lo = mid;
      }
      stop = hi;
    }
    periods.push({ planet, degrees: arc / 60, start: toMoment(start), end: toMoment(stop) });
    start = stop;
  }
  return { from, to, periods };
}
