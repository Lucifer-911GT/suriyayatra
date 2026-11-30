// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * Planet positions (สมผุสดาว) by the suriyayatra (สุริยยาตร์) and manat (มานัตต์) rules.
 *
 * Every quantity is an integer in arcminutes (ลิปดา) from 0° เมษ, 0–21599, counted the way
 * the traditional tables count: there is no ayanamsa step, the zodiac is the system's own.
 *
 * Time is "minute of the day" (0–1440) in Bangkok local mean time, UTC+06:42 — the frame the
 * rules were written for. Thai standard time (UTC+7) is 18 minutes ahead; use
 * {@link fromThaiTime} or {@link fromDate} to convert. A day's 24:00 is minute 1440, which is
 * the moment printed in Thai ephemerides (ปฏิทินโหราศาสตร์ ณ เวลา 24:00 น.).
 */
import { HORAKHUN_JDN, KAMMACAPHON_PER_DAY, KAMMACAPHON_PER_YEAR, EPOCH_OFFSET } from './era.js';
import { toJdn, fromJdn, MAX_ABS_JDN, type YMD } from './julian.js';
import { DEFAULT_MAX_DAYS, checkSpanLength } from './span.js';
import { FULL, mod } from './math.js';

export { DEFAULT_MAX_DAYS };

export const MINUTES_PER_DAY = 1440;
/** Bangkok local mean time is UTC+06:42; Thai standard time is UTC+07:00. */
export const LMT_OFFSET_MINUTES = 6 * 60 + 42;
export const THAI_TIME_OFFSET_MINUTES = 7 * 60;

/** A moment on the suriyayatra clock: a calendar day and a minute of that day (UTC+06:42). */
export interface Moment {
  jdn: number;
  /** 0–1440 in Bangkok local mean time (UTC+06:42); 1440 = 24:00. */
  minute: number;
}

/** Throws a RangeError unless `m` is a whole-number day (within ±{@link MAX_ABS_JDN}) and a whole minute 0–1440. */
export function assertMoment(m: Moment): void {
  if (!m || !Number.isInteger(m.jdn) || Math.abs(m.jdn) > MAX_ABS_JDN || !Number.isInteger(m.minute) || m.minute < 0 || m.minute > MINUTES_PER_DAY) {
    throw new RangeError(`A Moment needs a whole-number jdn within ±${MAX_ABS_JDN} and a whole minute 0–1440`);
  }
}

/** A date at 24:00 Bangkok mean time — the instant Thai ephemeris tables are printed for. */
export function endOfDay(date: YMD): Moment {
  return { jdn: toJdn(date), minute: MINUTES_PER_DAY };
}

/** A date and clock time in Thai standard time (UTC+7). Subtracts 18 minutes. */
export function fromThaiTime(date: YMD, hour: number, minute = 0): Moment {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 24 || minute < 0 || minute > 59 || (hour === 24 && minute > 0)) {
    throw new RangeError('Clock time must be 00:00–24:00');
  }
  return normalize(toJdn(date), hour * 60 + minute - (THAI_TIME_OFFSET_MINUTES - LMT_OFFSET_MINUTES));
}

/** An instant, read on the UTC+06:42 clock. Whole minutes; seconds are dropped. */
export function fromDate(date: Date): Moment {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError('Invalid Date');
  const t = Math.floor(date.getTime() / 60000) + LMT_OFFSET_MINUTES;
  const day = Math.floor(t / MINUTES_PER_DAY);
  return { jdn: day + 2440588, minute: t - day * MINUTES_PER_DAY };
}

function normalize(jdn: number, minute: number): Moment {
  const d = Math.floor(minute / MINUTES_PER_DAY);
  if (minute === MINUTES_PER_DAY) return { jdn, minute };
  return { jdn: jdn + d, minute: minute - d * MINUTES_PER_DAY };
}

/** The calendar day and minute of a moment (useful after {@link fromThaiTime} crossed midnight). */
export function momentDate(m: Moment): YMD & { minute: number } {
  assertMoment(m);
  return { ...fromJdn(m.jdn), minute: m.minute };
}

/**
 * A moment on the almanac clock as Thai standard time (UTC+7): adds 18 minutes and moves to the
 * next day when that crosses midnight. For display only; the library keeps computing on the
 * almanac clock. `minute` is 0–1439 of the Thai day.
 */
export function toThaiClock(m: Moment): { date: YMD; time: string; minute: number } {
  assertMoment(m);
  const total = m.minute + (THAI_TIME_OFFSET_MINUTES - LMT_OFFSET_MINUTES);
  const days = Math.floor(total / MINUTES_PER_DAY);
  const minute = total - days * MINUTES_PER_DAY;
  return { date: fromJdn(m.jdn + days), time: clock(minute), minute };
}

// ── counters ────────────────────────────────────────────────────────────────

/**
 * Kammacaphon (กัมมัชพล) counted without a break from the era epoch: 800 per day,
 * 292207 per solar year. At 24:00 of the day with horakhun h it is 800·h − 373.
 */
export function totalKammacaphon(m: Moment): number {
  assertMoment(m);
  const { jdn, minute } = m;
  const h = jdn - HORAKHUN_JDN;
  return KAMMACAPHON_PER_DAY * (h - 1) - EPOCH_OFFSET + Math.floor((minute * KAMMACAPHON_PER_DAY) / MINUTES_PER_DAY);
}

function assertKammacaphon(K: number): void {
  if (!Number.isSafeInteger(K)) throw new RangeError('Kammacaphon must be a safe integer (see totalKammacaphon)');
}

/**
 * Mean Sun (มัธยมอาทิตย์) from the kammacaphon of the year: ÷24350 gives the sign, the
 * remainder ÷811 the degree, that remainder ÷14 the minute, then −3′. Not wrapped:
 * it is −3…−1 for the first moments after the year starts.
 */
export function meanSunRaw(K: number): number {
  assertKammacaphon(K);
  const k = mod(K, KAMMACAPHON_PER_YEAR);
  const sign = Math.floor(k / 24350);
  const r = k - sign * 24350;
  const deg = Math.floor(r / 811);
  return (sign * 30 + deg) * 60 + Math.floor((r - deg * 811) / 14) - 3;
}

/** Folds an anomaly into the first quadrant; `subtract` is true in the first half circle. */
function fold(x: number): { arc: number; subtract: boolean } {
  const a = mod(x, FULL);
  const q = Math.floor(a / 5400);
  return { arc: [a, 10800 - a, a - 10800, FULL - a][q], subtract: a < 10800 };
}

/** Equation tables of the Sun and Moon, in arcminutes per 15° (ฉายา). */
export const SUN_EQUATION = Object.freeze([0, 35, 67, 94, 116, 129, 134] as const);
export const MOON_EQUATION = Object.freeze([0, 77, 148, 209, 256, 286, 296] as const);

function equation(arc: number, table: readonly number[]): number {
  const i = Math.floor(arc / 900);
  if (i >= 6) return table[6];
  return table[i] + Math.floor(((arc - i * 900) * (table[i + 1] - table[i])) / 900);
}

// ── Sun, Moon, Rahu, Ketu ────────────────────────────────────────────────────

/** True Sun (สมผุสอาทิตย์). Apogee 80° (4800′). */
export function sunLongitude(m: Moment): number {
  const mean = meanSunRaw(totalKammacaphon(m));
  const { arc, subtract } = fold(mean - 4800);
  const e = equation(arc, SUN_EQUATION);
  return mod(subtract ? mean - e : mean + e, FULL);
}

/**
 * True Moon (สมผุสจันทร์). Elongation from อวมาน (703 per day over a 20760 cycle = 30
 * tithis of 692), mean Moon = mean Sun + 720′ per tithi + อวมาน + อวมาน/25 − 40′, apogee
 * from อุจจพล (3232 days per revolution) + 2′.
 */
export function moonLongitude(m: Moment): number {
  assertMoment(m);
  const h = m.jdn - HORAKHUN_JDN - 1;
  const n = mod(h * 703 + 650 + Math.floor((m.minute * 703) / MINUTES_PER_DAY), 20760);
  const tithi = Math.floor(n / 692);
  const avoman = n - tithi * 692;
  const mean = tithi * 720 + avoman + Math.floor(avoman / 25) - 40 + meanSunRaw(totalKammacaphon(m));
  const u = mod(h - 621, 3232);
  const apogee = Math.floor(((u * MINUTES_PER_DAY + m.minute) * FULL) / (3232 * MINUTES_PER_DAY)) + 2;
  const { arc, subtract } = fold(mean - apogee);
  const e = equation(arc, MOON_EQUATION);
  return mod(subtract ? mean - e : mean + e, FULL);
}

/**
 * Accumulated Sun (พลรวิสะสม) that drives Rahu and the planets: whole solar years since
 * CS 610 times 21600′, plus the mean Sun − 23′.
 */
export function solarAccumulation(K: number): number {
  assertKammacaphon(K);
  return (Math.floor(K / KAMMACAPHON_PER_YEAR) - 610) * FULL + meanSunRaw(K) - 23;
}

/** Rahu (ราหู), always retrograde: 15150′ − S/20 − S/265. */
export function rahuLongitude(m: Moment): number {
  const S = solarAccumulation(totalKammacaphon(m));
  return mod(15150 - Math.floor(S / 20) - Math.floor(S / 265), FULL);
}

/** Ketu (เกตุ) of Thai astrology — a separate point with a 679-day retrograde cycle. */
export function ketuLongitude(m: Moment): number {
  assertMoment(m);
  const c = mod(m.jdn - HORAKHUN_JDN - 1 - 344, 679);
  return mod(FULL - Math.floor(((c * MINUTES_PER_DAY + m.minute) * FULL) / (679 * MINUTES_PER_DAY)), FULL);
}

// ── the planets ──────────────────────────────────────────────────────────────

/** Shadow (ฉายา) table of the planets: arcminutes at 0°, 30°, 60°, 90°. */
export const PLANET_SHADOW = Object.freeze([0, 244, 427, 488] as const);

function shadow(arc: number): number {
  const i = Math.floor(arc / 1800);
  if (i >= 3) return PLANET_SHADOW[3];
  return PLANET_SHADOW[i] + ((arc - i * 1800) * (PLANET_SHADOW[i + 1] - PLANET_SHADOW[i])) / 1800;
}

/** Quadrant data for one correction: the folded arc, its sign, and the sign of the co-arc term. */
function quadrant(x: number) {
  const a = mod(x, FULL);
  const q = Math.floor(a / 5400);
  return {
    arc: [a, 10800 - a, a - 10800, FULL - a][q],
    dir: q < 2 ? -1 : 1,
    coDir: q === 0 || q === 3 ? 1 : -1,
  };
}

/**
 * The two corrections of the manat (มานัตต์) rules. The first is taken against `anchor`
 * with divisor `divisor` (half the co-arc shadow is added or removed), the second against
 * `against` with a divisor from `secondDivisor(first divisor)`.
 */
function twoCorrections(base: number, anchor: number, divisor: number, against: number, secondDivisor: (d: number) => number): number {
  const p = quadrant(base - anchor);
  const num1 = Math.floor(shadow(p.arc) * 60);
  const co1 = Math.floor(shadow(5400 - p.arc) + 0.5);
  const d1 = divisor + Math.floor(co1 / 2) * p.coDir;
  const first = base + Math.floor((num1 * 60) / d1) * p.dir;

  const s = quadrant(mod(first, FULL) - against);
  const num2 = Math.floor(shadow(s.arc) * 60);
  const co2 = Math.floor(shadow(5400 - s.arc) + 0.5);
  const d2 = Math.floor(Math.floor(num2 / 60 + 0.5) / 3) + secondDivisor(d1) + co2 * s.coDir;
  return mod(first + Math.floor((num2 * 60) / d2) * s.dir, FULL);
}

interface OuterModel { mean: (S: number) => number; apogee: number; divisor: number; second: (d: number) => number }
interface InnerModel { mean: (S: number) => number; apogee: number; divisor: number; second: number }

type OuterPlanet = 'mars' | 'jupiter' | 'saturn' | 'uranus';
type InnerPlanet = 'mercury' | 'venus';
export type ClassicalPlanet = OuterPlanet | InnerPlanet;

/** Mean motion in terms of the accumulated Sun S, the apogee (มนทโจจ์) and divisors. */
const OUTER: Record<OuterPlanet, OuterModel> = {
  mars: { mean: (S) => Math.floor(S / 2) + Math.floor((S * 16) / 505) + 5420, apogee: 7620, divisor: 2700, second: (d) => Math.floor((d * 4) / 15) },
  jupiter: { mean: (S) => Math.floor(S / 12) + Math.floor(S / 1032) + 14297, apogee: 10320, divisor: 5520, second: (d) => Math.floor((d * 3) / 7) },
  saturn: { mean: (S) => Math.floor(S / 30) + Math.floor((S * 6) / 10000) + 11944, apogee: 14820, divisor: 3780, second: (d) => Math.floor((d * 7) / 6) },
  uranus: { mean: (S) => Math.floor(S / 84) + Math.floor(S / 7224) + 16277, apogee: 7440, divisor: 38640, second: (d) => Math.floor((d * 3) / 7) },
};
/** Mercury and Venus: the Sun is corrected first, then against the planet's own (ศีฆร) mean. */
const INNER: Record<InnerPlanet, InnerModel> = {
  mercury: { mean: (S) => Math.floor((S * 7) / 46) + S * 4 + 10642, apogee: 13200, divisor: 6000, second: 21 * 60 },
  venus: { mean: (S) => Math.floor((S * 5) / 3) - Math.floor((S * 10) / 243) + 10944, apogee: 4800, divisor: 19200, second: 11 * 60 },
};

// Own keys only: `in` would also let 'constructor', 'toString' … through.
const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const isInner = (p: string): p is InnerPlanet => hasOwn(INNER, p);
const isOuter = (p: string): p is OuterPlanet => hasOwn(OUTER, p);

export function planetLongitude(planet: ClassicalPlanet, m: Moment): number {
  const name: string = planet;
  if (!isInner(name) && !isOuter(name)) throw new RangeError('Unknown planet');
  const K = totalKammacaphon(m);
  const S = solarAccumulation(K);
  const ravi = mod(meanSunRaw(K) - 23, FULL);
  if (isInner(name)) {
    const p = INNER[name];
    return twoCorrections(ravi, p.apogee, p.divisor, mod(p.mean(S), FULL), () => p.second);
  }
  const p = OUTER[name];
  return twoCorrections(mod(p.mean(S), FULL), p.apogee, p.divisor, ravi, p.second);
}

// ── public shape ─────────────────────────────────────────────────────────────

export type Body = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu' | 'uranus';

/** In Thai order: ๑ อาทิตย์ … ๙ เกตุ, ๐ มฤตยู. */
export const BODIES: readonly Body[] = Object.freeze<Body[]>(['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu', 'uranus']);
export const BODY_NUMBER: Readonly<Record<Body, number>> = Object.freeze({ sun: 1, moon: 2, mars: 3, mercury: 4, jupiter: 5, venus: 6, saturn: 7, rahu: 8, ketu: 9, uranus: 0 });
export const BODY_TH: Readonly<Record<Body, string>> = Object.freeze({
  sun: 'อาทิตย์', moon: 'จันทร์', mars: 'อังคาร', mercury: 'พุธ', jupiter: 'พฤหัสบดี',
  venus: 'ศุกร์', saturn: 'เสาร์', rahu: 'ราหู', ketu: 'เกตุ', uranus: 'มฤตยู',
});
export const SIGN_TH = Object.freeze(['เมษ', 'พฤษภ', 'มิถุน', 'กรกฎ', 'สิงห์', 'กันย์', 'ตุลย์', 'พิจิก', 'ธนู', 'มกร', 'กุมภ์', 'มีน'] as const);

export function longitude(body: Body, m: Moment): number {
  switch (body) {
    case 'sun': return sunLongitude(m);
    case 'moon': return moonLongitude(m);
    case 'rahu': return rahuLongitude(m);
    case 'ketu': return ketuLongitude(m);
    case 'mars': case 'mercury': case 'jupiter': case 'venus': case 'saturn': case 'uranus':
      return planetLongitude(body, m);
    default: throw new RangeError('Unknown body');
  }
}

export interface Position {
  /** Arcminutes from 0° เมษ, 0–21599. */
  longitude: number;
  /** 0 = เมษ … 11 = มีน. */
  sign: number;
  signTh: string;
  degree: number;
  minute: number;
}

export function position(arcminutes: number): Position {
  if (!Number.isFinite(arcminutes)) throw new RangeError('Longitude must be a finite number');
  const l = mod(Math.floor(arcminutes), FULL);
  const sign = Math.floor(l / 1800);
  const inSign = l - sign * 1800;
  return { longitude: l, sign, signTh: SIGN_TH[sign], degree: Math.floor(inSign / 60), minute: inSign % 60 };
}

/** All ten bodies at a moment. Default moment: 24:00 of the date, as in Thai ephemerides. */
export function positions(at: Moment | YMD): Record<Body, Position> {
  const m = typeof at === 'object' && at !== null && 'jdn' in at ? at : endOfDay(at as YMD);
  const out = {} as Record<Body, Position>;
  for (const b of BODIES) out[b] = position(longitude(b, m));
  return out;
}

export interface SignChange {
  body: Body;
  /** Minute of the day (UTC+06:42) of the first whole minute in the new sign. */
  minute: number;
  from: number;
  to: number;
}

/**
 * Sign changes during one calendar day, found minute by minute from 00:00 to 24:00
 * (the convention of Thai ephemerides: the time printed is the first minute in the new sign).
 * Raw: near a boundary a slow body can cross back and forth several times. For a span of
 * days with those flickers merged, use {@link ingresses}.
 */
export function signChanges(date: YMD, bodies: readonly Body[] = BODIES): SignChange[] {
  const list = uniqueBodies(bodies, BODIES);
  const jdn = toJdn(date);
  const out: SignChange[] = [];
  for (const body of list) {
    let prev = Math.floor(longitude(body, { jdn, minute: 0 }) / 1800);
    for (let minute = 1; minute <= MINUTES_PER_DAY; minute++) {
      const s = Math.floor(longitude(body, { jdn, minute }) / 1800);
      if (s !== prev) out.push({ body, minute, from: prev, to: s });
      prev = s;
    }
  }
  return out.sort((a, b) => a.minute - b.minute);
}

/** "HH:MM" of a minute of the day, 0–1440. */
export function clock(minute: number): string {
  if (!Number.isInteger(minute) || minute < 0 || minute > MINUTES_PER_DAY) throw new RangeError('minute must be a whole number 0–1440');
  const h = Math.floor(minute / 60);
  return `${String(h).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

// ── spans ────────────────────────────────────────────────────────────────────

function span(from: YMD, to: YMD, maxDays: number): [number, number] {
  const a = toJdn(from);
  const b = toJdn(to);
  if (b < a) throw new RangeError('`to` is before `from`');
  checkSpanLength(a, b, maxDays);
  return [a, b];
}

/**
 * The bodies asked for, each once and in the order given. Repeats are dropped so a long list of
 * the same name cannot multiply the work; anything not in `allowed` is a RangeError.
 */
function uniqueBodies<T extends string>(list: readonly T[], allowed: readonly string[]): T[] {
  if (!Array.isArray(list) || list.some((b) => !allowed.includes(b))) throw new RangeError('Unknown body');
  return [...new Set(list)];
}

// ── sign changes over a span, with flicker merged ───────────────────────────

export interface Ingress {
  body: Body;
  /** The moment it entered the new sign (UTC+06:42 clock). */
  at: Moment;
  from: number;
  to: number;
}

export interface IngressOptions {
  /**
   * Near a sign boundary the integer rules can step back and forth across it for a while
   * (the ephemerides call it อนุวักระ). Changes that are undone within this many minutes are
   * dropped, and the last entry is kept. Default 1440 (one day). 0 turns this off, but
   * a change undone inside the same clock hour is never reported; use {@link signChanges}
   * for the raw minute-by-minute list of a single day. At most {@link MAX_SETTLE_MINUTES}.
   */
  settleMinutes?: number;
  /** Longest span accepted, in days. Default {@link DEFAULT_MAX_DAYS}. */
  maxDays?: number;
}

function raw(body: Body, fromJdn: number, toJdn: number): Ingress[] {
  const out: Ingress[] = [];
  const step = 60;
  const at = (jdn: number, minute: number) => Math.floor(longitude(body, { jdn, minute }) / 1800);
  for (let jdn = fromJdn; jdn <= toJdn; jdn++) {
    let prev = at(jdn, 0);
    for (let m0 = 0; m0 < MINUTES_PER_DAY; m0 += step) {
      const end = at(jdn, m0 + step);
      if (end === prev) {
        // A flicker that is undone inside the hour never reaches the result.
        continue;
      }
      let s = prev;
      for (let minute = m0 + 1; minute <= m0 + step; minute++) {
        const t = at(jdn, minute);
        if (t !== s) {
          out.push({ body, at: { jdn, minute }, from: s, to: t });
          s = t;
        }
      }
      prev = end;
    }
  }
  return out;
}

/** Largest `settleMinutes` {@link ingresses} accepts: 30 days, far longer than any boundary flicker. */
export const MAX_SETTLE_MINUTES = 30 * MINUTES_PER_DAY;

const minutesOf = (m: Moment) => m.jdn * MINUTES_PER_DAY + m.minute;

/** Drops changes that are reversed within `settle` minutes; keeps the last entry. */
export function settleIngresses(events: readonly Ingress[], settle: number): Ingress[] {
  if (!Array.isArray(events)) throw new RangeError('events must be an array of ingresses');
  if (typeof settle !== 'number') throw new RangeError('settle must be a number of minutes');
  for (const e of events) {
    if (typeof e !== 'object' || e === null) throw new RangeError('events must be an array of ingresses');
    assertMoment(e.at);
  }
  if (!(settle > 0)) return [...events];
  const kept: Ingress[] = [];
  for (const e of events) {
    const last = kept[kept.length - 1];
    if (last && last.body === e.body && last.to === e.from && last.from === e.to && minutesOf(e.at) - minutesOf(last.at) <= settle) {
      kept.pop();
      continue;
    }
    kept.push(e);
  }
  return kept;
}

/**
 * Sign changes of one or more bodies from the start of `from` to 24:00 of `to`
 * (inclusive dates), in time order. The time of each change is its first whole minute
 * in the new sign, as Thai ephemerides print it.
 */
export function ingresses(bodies: Body | readonly Body[], from: YMD, to: YMD, options?: IngressOptions | null): Ingress[] {
  const { settleMinutes = MINUTES_PER_DAY, maxDays = DEFAULT_MAX_DAYS } = options ?? {};
  const list = uniqueBodies(typeof bodies === 'string' ? [bodies] : bodies, BODIES);
  // The span is padded by settleMinutes on both sides, so it is capped like maxDays is:
  // a negative value would shrink the span and a huge one would walk thousands of days.
  if (!Number.isFinite(settleMinutes) || settleMinutes < 0 || settleMinutes > MAX_SETTLE_MINUTES) {
    throw new RangeError(`settleMinutes must be 0–${MAX_SETTLE_MINUTES}`);
  }
  const [a, b] = span(from, to, maxDays);
  const out: Ingress[] = [];
  // A little margin on both sides so a flicker that straddles the span is still settled.
  const pad = Math.ceil(settleMinutes / MINUTES_PER_DAY);
  for (const body of list) {
    const settled = settleIngresses(raw(body, a - pad, b + pad), settleMinutes);
    out.push(...settled.filter((e) => e.at.jdn >= a && e.at.jdn <= b));
  }
  return out.sort((x, y) => minutesOf(x.at) - minutesOf(y.at));
}

// ── retrograde periods (พักร์) ───────────────────────────────────────────────

export type RetrogradeBody = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus';
export const RETROGRADE_BODIES: readonly RetrogradeBody[] = Object.freeze<RetrogradeBody[]>(['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus']);

export interface Retrograde {
  body: RetrogradeBody;
  /** First day whose 24:00 position is behind the day before. */
  start: YMD;
  /** Last day of the period. */
  end: YMD;
  /** end − start, in days (as Thai ephemerides count it). */
  days: number;
}

export interface RetrogradeOptions {
  /** Retrograde runs this many days apart or closer are one period. Default 4. */
  gapDays?: number;
  /** Periods shorter than this many days are dropped as boundary noise. Default 10. */
  minDays?: number;
  /** Longest span accepted, in days. Default {@link DEFAULT_MAX_DAYS}. */
  maxDays?: number;
}

/**
 * Day-by-day motion at 24:00: behind the day before = retrograde, ahead = direct,
 * unchanged = as the day before (slow bodies stand still for whole days in integer arcminutes).
 */
function retroFlags(body: RetrogradeBody, a: number, b: number): boolean[] {
  const out: boolean[] = [];
  let prev = longitude(body, { jdn: a - 1, minute: MINUTES_PER_DAY });
  let state = false;
  for (let jdn = a; jdn <= b; jdn++) {
    const l = longitude(body, { jdn, minute: MINUTES_PER_DAY });
    const d = mod(l - prev + 10800, FULL) - 10800;
    if (d !== 0) state = d < 0;
    out.push(state);
    prev = l;
  }
  return out;
}

const PAD_DAYS = 160; // longer than any retrograde (Uranus ≈ 140 days)

/**
 * Retrograde periods that overlap `from`…`to` (inclusive), in time order, each given whole.
 * The integer rules make a planet wobble at its stations, so short runs are joined
 * (`gapDays`) and stray ones dropped (`minDays`); with the defaults the result equals the
 * periods printed in Thai suriyayatra ephemerides.
 */
export function retrogrades(bodies: RetrogradeBody | readonly RetrogradeBody[], from: YMD, to: YMD, options?: RetrogradeOptions | null): Retrograde[] {
  const { gapDays = 4, minDays = 10, maxDays = DEFAULT_MAX_DAYS } = options ?? {};
  const list = uniqueBodies(typeof bodies === 'string' ? [bodies] : bodies, RETROGRADE_BODIES);
  if (!Number.isInteger(gapDays) || gapDays < 0 || !Number.isInteger(minDays) || minDays < 1) throw new RangeError('gapDays must be ≥ 0 and minDays ≥ 1, whole numbers');
  const [a, b] = span(from, to, maxDays);
  const lo = a - PAD_DAYS;
  const hi = b + PAD_DAYS;
  const out: Retrograde[] = [];
  for (const body of list) {
    const flags = retroFlags(body, lo, hi);
    const runs: [number, number][] = [];
    let s = -1;
    flags.forEach((r, i) => {
      if (r && s < 0) s = i;
      if (!r && s >= 0) { runs.push([s + lo, i - 1 + lo]); s = -1; }
    });
    if (s >= 0) runs.push([s + lo, hi]);
    const merged: [number, number][] = [];
    for (const r of runs) {
      const last = merged[merged.length - 1];
      if (last && r[0] - last[1] - 1 <= gapDays) last[1] = r[1];
      else merged.push([r[0], r[1]]);
    }
    for (const [p, q] of merged) {
      if (q - p + 1 < minDays || q < a || p > b) continue;
      out.push({ body, start: fromJdn(p), end: fromJdn(q), days: q - p });
    }
  }
  return out.sort((x, y) => toJdn(x.start) - toJdn(y.start));
}

/**
 * Whether a planet is in a retrograde period on a date (by the same rule as {@link retrogrades}).
 * Each call walks about 320 days around the date to find whole periods; for many dates, call
 * {@link retrogrades} once over the span and check the dates against its periods.
 */
export function isRetrograde(body: RetrogradeBody, date: YMD, options?: RetrogradeOptions | null): boolean {
  return retrogrades(body, date, date, options).length > 0;
}
