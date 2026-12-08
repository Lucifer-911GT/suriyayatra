// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * Readings from one's own chart over time: มหาทักษา (the planets ruling the years of life), the
 * direction of each house (ทิศประจำราศี), and the days a slow planet's sign change touches the
 * birth chart.
 *
 * Sources: กลวิธีพิจารณาดวงชาตา (โคลวิถี) — ทิศประจำราศี หน้า 11–12, ดาวจรให้ผลเมื่ออาทิตย์ส่งแสง
 * หน้า 68–74, มหาทักษา หน้า 88–92.
 */
import { BODIES, ingresses, positions, toThaiClock, type Body, type Moment } from './astro.js';
import type { DayPlanet } from './birthday.js';
import { SIGN_RULERS, dignityPlanet } from './dignity.js';
import { fromJdn, isValidYmd, toJdn, type YMD } from './julian.js';
import type { NatalChart } from './natal.js';
import { chartSigns } from './chart-signs.js';
import { signCount, type ChartPointName } from './relations.js';
import { MAHA_TAKSA_YEARS } from './annual.js';
import { TAKSA_ORDER } from './taksa.js';

// ── มหาทักษา ─────────────────────────────────────────────────────────────────

/** Days in a มหาทักษา year: the book counts 12 months of 30 days. */
export const MAHA_TAKSA_YEAR_DAYS = 360;

/** An age as the book writes it: years, months (of 30 days) and days. */
export interface TaksaAge {
  years: number;
  months: number;
  days: number;
}

export interface MahaTaksaSpan {
  planet: DayPlanet;
  /** Age at the start and end, counted in 360-day years from birth. */
  startAge: TaksaAge;
  endAge: TaksaAge;
  /** Calendar dates: birth plus that age (years and months on the calendar, then days). */
  start: YMD;
  end: YMD;
}

export interface MahaTaksaNow {
  /** The planet ruling these years (ดาวเสวย). */
  lord: MahaTaksaSpan;
  /** The planet within it (ดาวแทรก). */
  sub: MahaTaksaSpan;
  /** 0 for the first 108 years, 1 for the next. */
  cycle: number;
}

function checkPlanet(p: number): asserts p is DayPlanet {
  if (!Number.isInteger(p) || p < 1 || p > 8) throw new RangeError('A planet is a whole number 1–8');
}

function checkDate(d: YMD, name: string): void {
  if (typeof d !== 'object' || d === null || !isValidYmd(d)) throw new RangeError(`${name} is not a calendar date`);
}

/** Whole days elapsed (360-day years) → the book's ปี.เดือน.วัน. */
export function taksaAge(days: number): TaksaAge {
  if (typeof days !== 'number' || !Number.isFinite(days) || days < 0) throw new RangeError('days must be a number 0 or more');
  const d = Math.floor(days + 1e-9);
  return { years: Math.floor(d / 360), months: Math.floor((d % 360) / 30), days: d % 30 };
}

/** Birth plus an age: years and months on the calendar (the day held within the month), then days. */
function addAge(birth: YMD, age: TaksaAge): YMD {
  const m0 = birth.year * 12 + (birth.month - 1) + age.years * 12 + age.months;
  const year = Math.floor(m0 / 12);
  const month = (m0 % 12) + 1;
  const last = fromJdn(toJdn({ year: month === 12 ? year + 1 : year, month: month === 12 ? 1 : month + 1, day: 1 }) - 1).day;
  return fromJdn(toJdn({ year, month, day: Math.min(birth.day, last) }) + age.days);
}

/**
 * The 64 spans of one 108-year round of มหาทักษา for a birth planet, in elapsed days (360-day
 * years): eight ruling planets from the birth planet in the ทักษา order, each for its strength in
 * years, and within each, eight planets from itself, each for ruler × planet ÷ 108 years.
 */
export function mahaTaksaRound(birthPlanet: DayPlanet): { lord: DayPlanet; sub: DayPlanet; start: number; end: number }[] {
  checkPlanet(birthPlanet);
  const out: { lord: DayPlanet; sub: DayPlanet; start: number; end: number }[] = [];
  const first = TAKSA_ORDER.indexOf(birthPlanet);
  let t = 0;
  for (let i = 0; i < 8; i++) {
    const lord = TAKSA_ORDER[(first + i) % 8];
    for (let j = 0; j < 8; j++) {
      const sub = TAKSA_ORDER[(i + first + j) % 8];
      const len = (MAHA_TAKSA_YEARS[lord] * MAHA_TAKSA_YEARS[sub] * MAHA_TAKSA_YEAR_DAYS) / 108;
      out.push({ lord, sub, start: t, end: t + len });
      t += len;
    }
  }
  return out;
}

/** Which planets rule (ดาวเสวย) and sub-rule (ดาวแทรก) the life on a date. */
export function mahaTaksa(birthPlanet: DayPlanet, birthDate: YMD, on: YMD): MahaTaksaNow {
  checkPlanet(birthPlanet);
  checkDate(birthDate, 'birthDate');
  checkDate(on, 'on');
  if (toJdn(on) < toJdn(birthDate)) throw new RangeError('on is before birthDate');
  const round = mahaTaksaRound(birthPlanet);
  const roundDays = 108 * MAHA_TAKSA_YEAR_DAYS;
  const at = (days: number) => toJdn(addAge(birthDate, taksaAge(days)));
  const target = toJdn(on);
  for (let cycle = 0; cycle < 3; cycle++) {
    const base = cycle * roundDays;
    if (at(base + roundDays) <= target) continue;
    const i = round.findIndex((r) => at(base + r.end) > target);
    const r = round[i];
    const lordSpans = round.filter((x) => x.lord === r.lord);
    const span = (planet: DayPlanet, a: number, b: number): MahaTaksaSpan => ({
      planet, startAge: taksaAge(a), endAge: taksaAge(b),
      start: addAge(birthDate, taksaAge(a)), end: addAge(birthDate, taksaAge(b)),
    });
    return {
      lord: span(r.lord, base + lordSpans[0].start, base + lordSpans[7].end),
      sub: span(r.sub, base + r.start, base + r.end),
      cycle,
    };
  }
  throw new RangeError('on is more than 324 years after birthDate');
}

// ── ทิศประจำราศี ─────────────────────────────────────────────────────────────

/** The eight directions, from the east round by the south. */
export const DIRECTIONS = Object.freeze(['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'] as const);
export type Direction = (typeof DIRECTIONS)[number];
export const DIRECTION_TH: Readonly<Record<Direction, string>> = Object.freeze({
  east: 'บูรพา', southeast: 'อาคเนย์', south: 'ทักษิณ', southwest: 'หรดี',
  west: 'ปัจจิม', northwest: 'พายัพ', north: 'อุดร', northeast: 'อีสาน',
});

/**
 * ทิศประจำราศี: เมษ บูรพา · พฤษภ เมถุน อีสาน · กรกฎ อุดร · สิงห์ กันย์ พายัพ · ตุลย์ ปัจจิม ·
 * พิจิก ธนู หรดี · มังกร ทักษิณ · กุมภ์ มีน อาคเนย์ (โคลวิถี หน้า 11–12).
 */
export const SIGN_DIRECTIONS: readonly Direction[] = Object.freeze<Direction[]>([
  'east', 'northeast', 'northeast', 'north', 'northwest', 'northwest',
  'west', 'southwest', 'southwest', 'south', 'southeast', 'southeast',
]);

export interface HouseDirection {
  house: number;
  /** The house's lord (กุมภ์: เสาร์). */
  lord: DayPlanet;
  /** The sign the lord is in. */
  sign: number;
  direction: Direction;
}

const LORD_BODY: Readonly<Record<DayPlanet, Body>> = { 1: 'sun', 2: 'moon', 3: 'mars', 4: 'mercury', 5: 'jupiter', 6: 'venus', 7: 'saturn', 8: 'rahu' };

/**
 * The direction of each house's matters: the direction of the sign its lord stands in. The book
 * uses it for where a matter lies (คู่ครอง → the lord of ปัตนิ; a journey → the lord of ศุภะ), in
 * the birth chart and in a transit chart alike.
 */
export function houseDirections(chart: NatalChart): HouseDirection[] {
  const signOf = chartSigns(chart);
  const asc = signOf('ascendant');
  return Array.from({ length: 12 }, (_, i) => {
    const lord = SIGN_RULERS[(asc + i) % 12][0];
    const sign = signOf(LORD_BODY[lord]);
    return { house: i + 1, lord, sign, direction: SIGN_DIRECTIONS[sign] };
  });
}

// ── ดาวจรให้ผล ────────────────────────────────────────────────────────────────

/** Houses whose sign the body rules, `coLord` for ราหู in กุมภ์ (ruled by เสาร์ with ราหู). */
export function housesRuledBy(chart: NatalChart, body: Body): { house: number; coLord: boolean }[] {
  const asc = chartSigns(chart)('ascendant');
  const p = dignityPlanet(body);
  if (p === null) return [];
  const out: { house: number; coLord: boolean }[] = [];
  for (let h = 1; h <= 12; h++) {
    const rulers = SIGN_RULERS[(asc + h - 1) % 12];
    const i = rulers.indexOf(p);
    if (i >= 0) out.push({ house: h, coLord: i > 0 });
  }
  return out;
}

export interface TransitHit {
  point: ChartPointName;
  aspect: 'kum' | 'leng';
  /** Houses the hit point rules in the birth chart (ascendant: house 1): where the effect shows. */
  effectHouses: { house: number; coLord: boolean }[];
}

export interface TransitHighlight {
  body: Body;
  /** The sign the transit body is in. */
  sign: number;
  /** `'ingress'`: the body entered `sign`; `'sun'`: the Sun moved to a sign that lights it. */
  trigger: 'ingress' | 'sun';
  /** The sign change that sets it off (UTC+06:42 clock). */
  at: Moment;
  /** The days it shows: four days either side of `at`'s date (Thai time). */
  window: { from: YMD; to: YMD };
  /** Sign of the Sun at `at`, and its count from `sign` (1, 3, 5, 7, 9 or 11). */
  sunSign: number;
  sunCount: number;
  hits: TransitHit[];
  /** Houses the transit body rules in the birth chart: what sets the matter off. */
  causeHouses: { house: number; coLord: boolean }[];
}

export const HIGHLIGHT_BODIES: readonly Body[] = Object.freeze<Body[]>(['jupiter', 'saturn', 'rahu', 'ketu', 'mars']);
export const HIGHLIGHT_WINDOW_DAYS = 4;

/** Birth points a transit can touch: the ascendant and the bodies that rule a sign (not เกตุ or มฤตยู). */
const POINTS: readonly ChartPointName[] = ['ascendant', ...BODIES.filter((b) => dignityPlanet(b) !== null)];

function addDays(d: YMD, n: number): YMD {
  return fromJdn(toJdn(d) + n);
}

/**
 * When a transit body's sign change sets off what it touches in the birth chart (โคลวิถี หน้า
 * 68–74). A body that enters a sign where it is with (กุม) or opposite (เล็ง) a birth point shows
 * its effect within four days of the change — but only while the Sun is in the 1st, 3rd, 5th, 7th,
 * 9th or 11th sign from it. The other way round counts too: a body already there takes effect
 * within four days of the Sun moving into such a sign. The cause is read from the houses the
 * transit body rules, the effect from the houses the touched point rules.
 *
 * Returns the highlights whose four-day window overlaps `from`–`to` (at most 400 days apart).
 */
export function transitHighlights(chart: NatalChart, from: YMD, to: YMD, bodies: readonly Body[] = HIGHLIGHT_BODIES): TransitHighlight[] {
  const signOf = chartSigns(chart);
  checkDate(from, 'from');
  checkDate(to, 'to');
  if (!Array.isArray(bodies) || !bodies.every((x) => (BODIES as readonly unknown[]).includes(x))) throw new RangeError('bodies must be a list of bodies');
  const a = toJdn(from), b = toJdn(to);
  if (b < a || b - a > 400) throw new RangeError('to must be on or after from, at most 400 days later');
  const pad = HIGHLIGHT_WINDOW_DAYS + 1;
  const lo = addDays(from, -pad), hi = addDays(to, pad);
  const hitsIn = (sign: number): TransitHit[] => POINTS.flatMap((point) => {
    const n = signCount(sign, signOf(point));
    if (n !== 1 && n !== 7) return [];
    return [{
      point, aspect: n === 1 ? 'kum' as const : 'leng' as const,
      effectHouses: point === 'ascendant' ? [{ house: 1, coLord: false }] : housesRuledBy(chart, point),
    }];
  });
  const lit = (sign: number, sunSign: number) => signCount(sign, sunSign) % 2 === 1;
  const out: TransitHighlight[] = [];
  const push = (body: Body, sign: number, trigger: 'ingress' | 'sun', at: Moment, sunSign: number, hits: TransitHit[]) => {
    const day = toThaiClock(at).date;
    const window = { from: addDays(day, -HIGHLIGHT_WINDOW_DAYS), to: addDays(day, HIGHLIGHT_WINDOW_DAYS) };
    if (toJdn(window.to) < a || toJdn(window.from) > b) return;
    out.push({ body, sign, trigger, at, window, sunSign, sunCount: signCount(sign, sunSign), hits, causeHouses: housesRuledBy(chart, body) });
  };
  const list: Body[] = [...new Set(bodies)].filter((x) => x !== 'sun');
  for (const ing of ingresses(list, lo, hi)) {
    const hits = hitsIn(ing.to);
    if (!hits.length) continue;
    const sunSign = positions(ing.at).sun.sign;
    if (lit(ing.to, sunSign)) push(ing.body, ing.to, 'ingress', ing.at, sunSign, hits);
  }
  // Each sign the Sun moves flips the count from odd to even, so a sign lit now was not lit before.
  for (const s of ingresses('sun', lo, hi)) {
    const here = positions(s.at);
    for (const body of list) {
      const sign = here[body].sign;
      const hits = hitsIn(sign);
      if (hits.length && lit(sign, s.to)) push(body, sign, 'sun', s.at, s.to, hits);
    }
  }
  return out.sort((x, y) => x.at.jdn - y.at.jdn || x.at.minute - y.at.minute);
}
