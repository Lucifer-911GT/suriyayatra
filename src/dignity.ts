// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * มาตรฐานดาว: the standing of a planet in a sign, and the lord (เจ้าเรือน) of each sign.
 * By sign only; the texts give no degrees. Planets are numbered 1 อาทิตย์ … 8 ราหู; เกตุ (9) and
 * มฤตยู (0) have no standing in the texts. Sources in SOURCES.md.
 */
import { BODY_NUMBER, type Body } from './astro.js';
import type { DayPlanet } from './birthday.js';

export type DignityKey =
  | 'kaset' | 'pra' | 'uch' | 'nich' | 'mahachak' | 'chulachak' | 'rachachok' | 'thewichok' | 'uchawilat' | 'uchaphimuk';

/** The ten kinds, in the order the texts list them. */
export const DIGNITY_KEYS: readonly DignityKey[] = Object.freeze<DignityKey[]>([
  'kaset', 'pra', 'uch', 'nich', 'mahachak', 'chulachak', 'rachachok', 'thewichok', 'uchawilat', 'uchaphimuk',
]);

export const DIGNITY_TH: Readonly<Record<DignityKey, string>> = Object.freeze({
  kaset: 'เกษตร', pra: 'ประ', uch: 'อุจ', nich: 'นิจ', mahachak: 'มหาจักร', chulachak: 'จุลจักร',
  rachachok: 'ราชาโชค', thewichok: 'เทวีโชค', uchawilat: 'อุจจาวิลาส', uchaphimuk: 'อุจจาภิมุข',
});

type Table = Readonly<Record<DayPlanet, readonly number[]>>;
const table = (rows: Record<DayPlanet, number[]>): Table =>
  Object.freeze(Object.fromEntries(Object.entries(rows).map(([p, s]) => [p, Object.freeze(s)])) as unknown as Table);

/**
 * The signs (0 = เมษ … 11 = มีน) where each planet holds each standing. ราหู's เกษตร is กุมภ์,
 * shared with เสาร์ ("๗-๘" in the charts), and its ประ is สิงห์.
 */
export const DIGNITIES: Readonly<Record<DignityKey, Table>> = Object.freeze({
  kaset: table({ 1: [4], 2: [3], 3: [0, 7], 4: [2, 5], 5: [8, 11], 6: [1, 6], 7: [9, 10], 8: [10] }),
  pra: table({ 1: [10], 2: [9], 3: [6, 1], 4: [8, 11], 5: [2, 5], 6: [7, 0], 7: [3, 4], 8: [4] }),
  uch: table({ 1: [0], 2: [1], 3: [9], 4: [5], 5: [3], 6: [11], 7: [6], 8: [7] }),
  nich: table({ 1: [6], 2: [7], 3: [3], 4: [11], 5: [9], 6: [5], 7: [0], 8: [1] }),
  mahachak: table({ 1: [3], 2: [0], 3: [5], 4: [4], 5: [7], 6: [8], 7: [1], 8: [9] }),
  chulachak: table({ 1: [9], 2: [6], 3: [11], 4: [10], 5: [1], 6: [2], 7: [7], 8: [3] }),
  rachachok: table({ 1: [2], 2: [5], 3: [1], 4: [4], 5: [0], 6: [3], 7: [7], 8: [6] }),
  thewichok: table({ 1: [8], 2: [11], 3: [7], 4: [10], 5: [6], 6: [9], 7: [1], 8: [0] }),
  uchawilat: table({ 1: [11], 2: [0], 3: [8], 4: [4], 5: [2], 6: [10], 7: [5], 8: [6] }),
  uchaphimuk: table({ 1: [1], 2: [2], 3: [10], 4: [6], 5: [4], 6: [0], 7: [7], 8: [8] }),
});

/** The lords written in each sign of a chart, เมษ first: กุมภ์ has two, ๗ and ๘. */
export const SIGN_RULERS: readonly (readonly DayPlanet[])[] = Object.freeze(
  ([[3], [6], [4], [2], [1], [4], [6], [3], [5], [7], [7, 8], [5]] as DayPlanet[][]).map((r) => Object.freeze(r)),
);

function checkSign(sign: number): void {
  if (!Number.isInteger(sign) || sign < 0 || sign > 11) throw new RangeError('A sign is a whole number 0–11');
}

/** The lord of a sign for counting (เจ้าเรือน): กุมภ์ counts as เสาร์ (7), as the texts reckon it. */
export function signRuler(sign: number): DayPlanet {
  checkSign(sign);
  return SIGN_RULERS[sign][0];
}

/** The planet number 1–8 of a body, or null for เกตุ and มฤตยู. */
export function dignityPlanet(body: Body): DayPlanet | null {
  const n = Object.prototype.hasOwnProperty.call(BODY_NUMBER, body) ? BODY_NUMBER[body] : undefined;
  if (n === undefined) throw new RangeError('Unknown body');
  return n >= 1 && n <= 8 ? (n as DayPlanet) : null;
}

/** The standings of a body in a sign (none for เกตุ and มฤตยู), in {@link DIGNITY_KEYS} order. */
export function dignities(body: Body, sign: number): DignityKey[] {
  checkSign(sign);
  const p = dignityPlanet(body);
  if (p === null) return [];
  return DIGNITY_KEYS.filter((k) => DIGNITIES[k][p].includes(sign));
}
