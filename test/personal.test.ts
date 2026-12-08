import { describe, expect, it } from 'vitest';
import {
  TAKSA_TRANSIT_RING, ascendant, endOfDay, provinceSunrise, risingSchedule, runningAge, taksaTransitYear,
} from '../src/index.js';

describe('ทักษาจร (taksaTransitYear)', () => {
  it('counts round nine places with the centre after อาทิตย์', () => {
    expect(TAKSA_TRANSIT_RING).toEqual([1, 9, 2, 3, 4, 7, 5, 8, 6]);
  });

  it('matches myhora: born Thursday, running age 43 → อังคาร is บริวารจร', () => {
    const y = taksaTransitYear(5, 43);
    expect(y).toMatchObject({ count: 7, landed: 3, planet: 3 });
    // myhora's ทักษา grid, 2 ธ.ค. 2569 (born 15 พ.ย. 2527, "นับอายุจรตากลาง")
    expect(y.places).toEqual({ บริวาร: 3, อายุ: 4, เดช: 7, ศรี: 5, มูละ: 8, อุตสาหะ: 6, มนตรี: 1, กาลกิณี: 2 });
  });

  it('the design example: born Tuesday, running age 30 → เสาร์', () => {
    const y = taksaTransitYear(3, 30);
    expect(y).toMatchObject({ count: 3, landed: 7, planet: 7 });
    expect(y.places.ศรี).toBe(6);
    expect(y.places.กาลกิณี).toBe(4);
  });

  it('a remainder of 0 counts as 9, and the centre gives พฤหัสบดี', () => {
    // count 9 from จันทร์ comes back round to the centre
    expect(taksaTransitYear(2, 9)).toMatchObject({ count: 9, landed: 9, planet: 5 });
    expect(taksaTransitYear(2, 18).landed).toBe(9);
    // count 2 from อาทิตย์ is the centre too
    expect(taksaTransitYear(1, 2)).toMatchObject({ landed: 9, planet: 5 });
    // count 1 is the birth planet itself
    expect(taksaTransitYear(8, 10)).toMatchObject({ count: 1, landed: 8, planet: 8 });
  });

  it('refuses bad input', () => {
    expect(() => taksaTransitYear(3, 0)).toThrow(RangeError);
    expect(() => taksaTransitYear(3, 2.5)).toThrow(RangeError);
    expect(() => taksaTransitYear(9 as never, 30)).toThrow(RangeError);
  });
});

describe('runningAge', () => {
  it('starts the new year on the birthday', () => {
    expect(runningAge({ year: 1997, month: 8, day: 26 }, { year: 2026, month: 8, day: 25 })).toBe(29);
    expect(runningAge({ year: 1997, month: 8, day: 26 }, { year: 2026, month: 8, day: 26 })).toBe(30);
    expect(runningAge({ year: 1984, month: 11, day: 15 }, { year: 2026, month: 12, day: 2 })).toBe(43);
    expect(runningAge({ year: 2026, month: 1, day: 1 }, { year: 2026, month: 1, day: 1 })).toBe(1);
  });
  it('refuses a date before birth', () => {
    expect(() => runningAge({ year: 2026, month: 2, day: 1 }, { year: 2026, month: 1, day: 31 })).toThrow(RangeError);
  });
});

describe("risingSchedule with sun: 'birth'", () => {
  const days = [{ year: 2026, month: 12, day: 1 }, { year: 2026, month: 12, day: 16 }, { year: 1984, month: 11, day: 15 }, { year: 2026, month: 6, day: 21 }];

  it('each start is the first whole minute the ascendant is in that sign', () => {
    for (const d of days) {
      const sr = provinceSunrise(10, d);
      const at = endOfDay(d);
      const rs = risingSchedule(at, sr, undefined, 'birth');
      expect(rs.map((r) => r.sign)).toEqual(Array.from({ length: 12 }, (_, i) => (rs[0].sign + i) % 12));
      // a start earlier than the first one is after midnight, on the next date
      const signAt = (minute: number, next: boolean) =>
        Math.floor(ascendant({ at: { jdn: at.jdn + (next ? 1 : 0), minute }, sunrise: sr, sun: 'birth' }) / 1800);
      for (const r of rs) {
        const next = r.start < rs[0].start;
        expect(signAt(r.start, next)).toBe(r.sign);
        const before = r.start === 0 ? 1439 : r.start - 1;
        expect(signAt(before, next && r.start !== 0)).not.toBe(r.sign);
      }
    }
  });

  it('stays within a few minutes of the sunrise-Sun schedule', () => {
    for (const d of days) {
      const sr = provinceSunrise(10, d);
      const a = risingSchedule(endOfDay(d), sr);
      const b = risingSchedule(endOfDay(d), sr, undefined, 'birth');
      a.forEach((x, i) => {
        expect(b[i].sign).toBe(x.sign);
        const diff = Math.abs(b[i].start - x.start);
        expect(Math.min(diff, 1440 - diff)).toBeLessThanOrEqual(6);
      });
    }
  });

  it("'sunrise' is unchanged and the default", () => {
    const d = endOfDay({ year: 2026, month: 11, day: 21 });
    expect(risingSchedule(d, 362)).toEqual(risingSchedule(d, 362, undefined, 'sunrise'));
    expect(() => risingSchedule(d, 362, undefined, 'noon' as never)).toThrow(RangeError);
  });
});
