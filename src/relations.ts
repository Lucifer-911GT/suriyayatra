// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * How the planets of a chart stand to each other: the sign relationships (กุม, เล็ง, โยค, ตรีโกณ)
 * and the one-way aspects of อังคาร, พฤหัสบดี and เสาร์; the Thai planet pairs; benefics and
 * malefics; the lord of each house; and ตนุเศษ. Signs are counted inclusively, the starting sign
 * being 1. Sources in SOURCES.md.
 */
import { BODIES, type Body } from './astro.js';
import type { DayPlanet } from './birthday.js';
import { signRuler } from './dignity.js';
import type { NatalChart } from './natal.js';

export type AspectKind = 'kum' | 'leng' | 'yok' | 'trikon';

export const ASPECT_TH: Readonly<Record<AspectKind | 'special', string>> = Object.freeze({
  kum: 'กุม', leng: 'เล็ง', yok: 'โยค', trikon: 'ตรีโกณ', special: 'กระแสพิเศษ',
});

/** Strength of each relationship, in percent. */
export const ASPECT_STRENGTH: Readonly<Record<AspectKind, number>> = Object.freeze({ kum: 100, leng: 100, yok: 25, trikon: 50 });

/**
 * The one-way aspects at full strength: อังคาร to the 4th and 8th sign from it, พฤหัสบดี to the
 * 5th and 9th, เสาร์ to the 3rd and 10th.
 */
export const SPECIAL_ASPECTS: Readonly<Partial<Record<Body, readonly number[]>>> = Object.freeze({
  mars: Object.freeze([4, 8]), jupiter: Object.freeze([5, 9]), saturn: Object.freeze([3, 10]),
});

function checkSign(sign: number): void {
  if (!Number.isInteger(sign) || sign < 0 || sign > 11) throw new RangeError('A sign is a whole number 0–11');
}

/** The sign `to` counted from `from`, inclusive: the same sign is 1, the opposite sign 7. */
export function signCount(from: number, to: number): number {
  checkSign(from);
  checkSign(to);
  return ((to - from + 12) % 12) + 1;
}

/** The relationship between two signs, or null. It is the same whichever sign is first. */
export function aspect(fromSign: number, toSign: number): AspectKind | null {
  const n = signCount(fromSign, toSign);
  if (n === 1) return 'kum';
  if (n === 7) return 'leng';
  if (n === 3 || n === 11) return 'yok';
  if (n === 5 || n === 9) return 'trikon';
  return null;
}

export type ChartPointName = Body | 'ascendant';

export interface ChartAspect {
  /** The point that casts the influence … */
  from: ChartPointName;
  /** … and the point that receives it. */
  to: ChartPointName;
  /** The relationship, or `special` for the one-way full aspect of อังคาร, พฤหัสบดี or เสาร์. */
  kind: AspectKind | 'special';
  /** Percent. */
  strength: number;
}

/** อาทิตย์ … ราหู and the ascendant: the points the texts relate. เกตุ and มฤตยู are left out. */
const ASPECT_POINTS: readonly ChartPointName[] = ['ascendant', ...BODIES.filter((b) => b !== 'ketu' && b !== 'uranus')];

/** The sign of the ascendant and of every body, checked: a chart missing any of them is refused. */
/** @internal The sign of each chart point, or a RangeError for anything that is not a natalChart() result. */
export function chartSigns(chart: NatalChart): (p: ChartPointName) => number {
  const signs = new Map<ChartPointName, number>();
  try {
    if (typeof chart !== 'object' || chart === null || typeof chart.bodies !== 'object' || chart.bodies === null) throw new RangeError('');
    for (const p of ['ascendant', ...BODIES] as ChartPointName[]) {
      const point: unknown = p === 'ascendant' ? chart.ascendant : chart.bodies[p];
      const sign = typeof point === 'object' && point !== null ? (point as { sign?: unknown }).sign : undefined;
      if (typeof sign !== 'number' || !Number.isInteger(sign) || sign < 0 || sign > 11) throw new RangeError('');
      signs.set(p, sign);
    }
  } catch {
    throw new RangeError('Needs a natalChart() result with the ascendant and every body');
  }
  return (p) => signs.get(p)!;
}

/**
 * What each point casts to each other point, among the ascendant and อาทิตย์ … ราหู. Each
 * direction is listed once, so strengths can be added up per receiving point: a two-way
 * relationship appears in both directions, and where อังคาร, พฤหัสบดี or เสาร์ also casts its
 * special aspect, that direction is listed as `special` at 100 instead.
 */
export function chartAspects(chart: NatalChart): ChartAspect[] {
  const signOf = chartSigns(chart);
  const out: ChartAspect[] = [];
  for (const from of ASPECT_POINTS) {
    const reach = from === 'ascendant' ? undefined : SPECIAL_ASPECTS[from];
    for (const to of ASPECT_POINTS) {
      if (to === from) continue;
      if (reach?.includes(signCount(signOf(from), signOf(to)))) {
        out.push({ from, to, kind: 'special', strength: 100 });
        continue;
      }
      const kind = aspect(signOf(from), signOf(to));
      if (kind) out.push({ from, to, kind, strength: ASPECT_STRENGTH[kind] });
    }
  }
  return out;
}

export type PairKind = 'mit' | 'sattru' | 'thatu' | 'sompon';

export const PAIR_TH: Readonly<Record<PairKind, string>> = Object.freeze({ mit: 'คู่มิตร', sattru: 'คู่ศัตรู', thatu: 'คู่ธาตุ', sompon: 'คู่สมพล' });

/** The Thai planet pairs, by planet number. */
export const PLANET_PAIRS: Readonly<Record<PairKind, readonly (readonly [DayPlanet, DayPlanet])[]>> = Object.freeze({
  mit: Object.freeze([[1, 5], [2, 4], [3, 6], [7, 8]].map((p) => Object.freeze(p) as readonly [DayPlanet, DayPlanet])),
  sattru: Object.freeze([[1, 3], [4, 8], [6, 7], [2, 5]].map((p) => Object.freeze(p) as readonly [DayPlanet, DayPlanet])),
  thatu: Object.freeze([[1, 7], [2, 5], [3, 8], [4, 6]].map((p) => Object.freeze(p) as readonly [DayPlanet, DayPlanet])),
  sompon: Object.freeze([[1, 6], [2, 8], [3, 5], [4, 7]].map((p) => Object.freeze(p) as readonly [DayPlanet, DayPlanet])),
});

/** ศุภเคราะห์ and บาปเคราะห์ among planets 1–8. */
export const BENEFICS: readonly DayPlanet[] = Object.freeze<DayPlanet[]>([2, 4, 5, 6]);
export const MALEFICS: readonly DayPlanet[] = Object.freeze<DayPlanet[]>([1, 3, 7, 8]);

function checkPlanet(p: number): asserts p is DayPlanet {
  if (!Number.isInteger(p) || p < 1 || p > 8) throw new RangeError('A planet number is a whole number 1–8');
}

/** The pairs two planets form (a pair can be of two kinds, e.g. ๒–๕ is both คู่ศัตรู and คู่ธาตุ). */
export function planetPair(a: DayPlanet, b: DayPlanet): PairKind[] {
  checkPlanet(a);
  checkPlanet(b);
  return (Object.keys(PLANET_PAIRS) as PairKind[]).filter((k) =>
    PLANET_PAIRS[k].some(([x, y]) => (x === a && y === b) || (x === b && y === a)));
}

const PLANET_BODY: Readonly<Record<DayPlanet, Body>> = Object.freeze({ 1: 'sun', 2: 'moon', 3: 'mars', 4: 'mercury', 5: 'jupiter', 6: 'venus', 7: 'saturn', 8: 'rahu' });

/** The body of a planet number 1–8. */
export function planetBody(p: DayPlanet): Body {
  checkPlanet(p);
  return PLANET_BODY[p];
}

/** The lord (เจ้าเรือน) of house 1–12 of a chart: the lord of the sign that house falls in. */
export function houseLord(chart: NatalChart, house: number): DayPlanet {
  const signOf = chartSigns(chart);
  if (!Number.isInteger(house) || house < 1 || house > 12) throw new RangeError('A house is a whole number 1–12');
  return signRuler((signOf('ascendant') + house - 1) % 12);
}

/**
 * ตนุเศษ: count from the ascendant to the sign of its lord, and from there to the sign of that
 * sign's lord; the product modulo 7 is the planet (0 = เสาร์).
 */
export function tanusesh(chart: NatalChart): DayPlanet {
  const signOf = chartSigns(chart);
  const lagna = signOf('ascendant');
  const first = signOf(planetBody(signRuler(lagna)));
  const second = signOf(planetBody(signRuler(first)));
  const r = (signCount(lagna, first) * signCount(first, second)) % 7;
  return (r === 0 ? 7 : r) as DayPlanet;
}
