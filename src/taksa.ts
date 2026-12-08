// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * ทักษา (ภูมิทักษา): the eight places of the planets counted from one's birth planet.
 *
 * The planets go round in the ทักษา order อาทิตย์ จันทร์ อังคาร พุธ เสาร์ พฤหัสบดี ราหู ศุกร์
 * (๑ ๒ ๓ ๔ ๗ ๕ ๘ ๖). Starting from the planet of the birth day they take the places บริวาร อายุ
 * เดช ศรี มูละ อุตสาหะ มนตรี กาลกิณี. The birth planet comes from {@link birthWeekday}, so a
 * birth before 06:00 counts as the day before and Wednesday night is ราหู (๘).
 *
 * ทักษาจร (ภูมิจร) for a year of life moves the บริวาร: the running age (อายุย่าง) divided by 9,
 * the remainder counted from the birth planet round a ring of nine — the eight planets with the
 * centre (ภูมิกลาง) between อาทิตย์ and จันทร์. A remainder of 0 counts as 9, and landing on the
 * centre gives พฤหัสบดี. (ตำราพื้นฐาน หน้า 28–29; โคลวิถี หน้า 82–83.)
 */
import { birthWeekday, type DayPlanet } from './birthday.js';
import type { YMD } from './julian.js';

/** The ทักษา order of the planets. */
export const TAKSA_ORDER: readonly DayPlanet[] = Object.freeze<DayPlanet[]>([1, 2, 3, 4, 7, 5, 8, 6]);

export const TAKSA_PLACES = Object.freeze(['บริวาร', 'อายุ', 'เดช', 'ศรี', 'มูละ', 'อุตสาหะ', 'มนตรี', 'กาลกิณี'] as const);
export type TaksaPlace = (typeof TAKSA_PLACES)[number];

function checkPlanet(p: number): asserts p is DayPlanet {
  if (!Number.isInteger(p) || p < 1 || p > 8) throw new RangeError('A ทักษา planet is a whole number 1–8');
}

/** The place of `planet` for someone whose birth planet is `birthPlanet`. */
export function taksaPlace(birthPlanet: DayPlanet, planet: DayPlanet): TaksaPlace {
  checkPlanet(birthPlanet);
  checkPlanet(planet);
  return TAKSA_PLACES[(TAKSA_ORDER.indexOf(planet) - TAKSA_ORDER.indexOf(birthPlanet) + 8) % 8];
}

/** The planet in each place, for a birth planet. */
export function taksa(birthPlanet: DayPlanet): Record<TaksaPlace, DayPlanet> {
  checkPlanet(birthPlanet);
  const start = TAKSA_ORDER.indexOf(birthPlanet);
  const out = {} as Record<TaksaPlace, DayPlanet>;
  TAKSA_PLACES.forEach((place, i) => { out[place] = TAKSA_ORDER[(start + i) % 8]; });
  return out;
}

export interface BirthTaksa {
  /** Birth planet, 1–8 (8 = ราหู, Wednesday night). */
  planet: DayPlanet;
  /** Birth day as Thai astrology names it ("อาทิตย์", "พุธกลางคืน"). */
  dayTh: string;
  places: Record<TaksaPlace, DayPlanet>;
}

/**
 * ทักษา from a birth date and, if known, the clock time (Thai time, as {@link birthWeekday}
 * takes it). Without a time, the calendar weekday decides.
 */
export function birthTaksa(date: YMD, hour?: number, minute = 0): BirthTaksa {
  const w = birthWeekday(date, hour, minute);
  return { planet: w.planet, dayTh: w.dayTh, places: taksa(w.planet) };
}

/** The ring ทักษาจร counts round: {@link TAKSA_ORDER} with the centre (9) after อาทิตย์. */
export const TAKSA_TRANSIT_RING: readonly (DayPlanet | 9)[] = Object.freeze<(DayPlanet | 9)[]>([1, 9, 2, 3, 4, 7, 5, 8, 6]);

export interface TaksaTransitYear {
  /** The running age the year was counted for. */
  age: number;
  /** age mod 9, with 0 counted as 9: how many places were counted. */
  count: number;
  /** Where the count ended: a planet 1–8, or 9 for the centre (ภูมิกลาง). */
  landed: DayPlanet | 9;
  /** The planet that becomes บริวาร for the year (พฤหัสบดี when the count ends on the centre). */
  planet: DayPlanet;
  /** The planet in each place for the year (บริวารจร … กาลกิณีจร). */
  places: Record<TaksaPlace, DayPlanet>;
}

/**
 * ทักษาจร for one year of life. `age` is the running age (อายุย่าง), a whole number from 1:
 * on the birthday the new year starts (see {@link runningAge}).
 */
export function taksaTransitYear(birthPlanet: DayPlanet, age: number): TaksaTransitYear {
  checkPlanet(birthPlanet);
  if (!Number.isInteger(age) || age < 1 || age > 200) throw new RangeError('age is the running age, a whole number 1–200');
  const count = age % 9 || 9;
  const landed = TAKSA_TRANSIT_RING[(TAKSA_TRANSIT_RING.indexOf(birthPlanet) + count - 1) % 9];
  const planet: DayPlanet = landed === 9 ? 5 : landed;
  return { age, count, landed, planet, places: taksa(planet) };
}

/**
 * The running age (อายุย่าง) on a date: whole years completed plus one. On the birthday itself
 * the new year has begun (born 26 Aug 2540 → 26 Aug 2569 is age 30).
 */
export function runningAge(birth: YMD, on: YMD): number {
  const k = (d: YMD) => d.month * 100 + d.day;
  if (![birth, on].every((d) => d && Number.isInteger(d.year) && Number.isInteger(d.month) && Number.isInteger(d.day))) throw new RangeError('Dates need whole year, month and day');
  const full = on.year - birth.year - (k(on) < k(birth) ? 1 : 0);
  if (full < 0) throw new RangeError('on is before birth');
  return full + 1;
}
