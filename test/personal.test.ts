import { describe, expect, it } from 'vitest';
import {
  MAHA_TAKSA_YEARS, TAKSA_TRANSIT_RING, anuTaksaYear, ascendant, endOfDay, fromThaiTime, provinceSunrise, risingSchedule,
  runningAge, solarReturn, sunLongitude, taksaTransitYear, toThaiClock,
  DIRECTION_TH, MAHA_TAKSA_YEAR_DAYS, SIGN_DIRECTIONS, fromJdn, houseDirections, mahaTaksa, mahaTaksaRound, natalChart, positions,
  taksaAge, toJdn, transitHighlights,
} from '../src/index.js';
import { mod } from '../src/math.js';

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
    expect(() => runningAge({ year: 2000, month: 13, day: 40 }, { year: 2020, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => runningAge({ year: 2000, month: 2, day: 30 }, { year: 2020, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => runningAge(null as never, { year: 2020, month: 1, day: 1 })).toThrow(RangeError);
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

  it("refuses 'birth' with a table that does not add up to one day", () => {
    const d = endOfDay({ year: 2026, month: 11, day: 21 });
    expect(() => risingSchedule(d, 360, Array(12).fill(100), 'birth')).toThrow(RangeError);
    expect(() => risingSchedule(d, 360, Array(12).fill(100))).not.toThrow();
  });
});

describe('ดวงประจำปี (solarReturn)', () => {
  const birth = fromThaiTime({ year: 1997, month: 8, day: 26 }, 8, 30);

  it('finds the first minute the Sun is back at its birth longitude', () => {
    const sr = solarReturn(birth, 2026);
    expect(sr.thai).toEqual({ date: { year: 2026, month: 8, day: 26 }, time: '20:15', minute: 1215 });
    expect(sr.sunLongitude).toBe(sunLongitude(birth));
    const before = { jdn: sr.at.minute === 0 ? sr.at.jdn - 1 : sr.at.jdn, minute: sr.at.minute === 0 ? 1439 : sr.at.minute - 1 };
    expect(mod(sunLongitude(sr.at) - sr.sunLongitude, 21600)).toBeLessThan(1);
    expect(mod(sunLongitude(before) - sr.sunLongitude, 21600)).toBeGreaterThan(21000);
  });

  it('names the day as birthWeekday does: after 18:00 on a Wednesday is ราหู', () => {
    expect(solarReturn(birth, 2026).day).toMatchObject({ dayTh: 'พุธกลางคืน', planet: 8 });
    expect(solarReturn(fromThaiTime({ year: 1984, month: 11, day: 15 }, 11, 30), 2026).day.dayTh).toBe('จันทร์');
  });

  it('refuses a year that is not whole, or before the birth', () => {
    expect(() => solarReturn(birth, 2026.5)).toThrow(RangeError);
    expect(() => solarReturn(birth, 1996)).toThrow(RangeError);
    expect(() => solarReturn(birth, 1997)).not.toThrow();
  });
});

describe('อนุทักษา (anuTaksaYear)', () => {
  const birth = fromThaiTime({ year: 1997, month: 8, day: 26 }, 8, 30);
  const y = anuTaksaYear(birth, 2026);

  it('eight periods in the ทักษา order from the year chart’s planet, 360° in all', () => {
    expect(y.periods.map((p) => p.planet)).toEqual([8, 6, 1, 2, 3, 4, 7, 5]);
    expect(y.periods.reduce((a, p) => a + p.degrees, 0)).toBeCloseTo(360, 9);
    expect(y.periods[0].start).toEqual(y.from.at);
    expect(y.periods[7].end).toEqual(y.to.at);
    y.periods.slice(1).forEach((p, i) => expect(p.start).toEqual(y.periods[i].end));
  });

  it('each period ends when the Sun has moved its share since the year chart', () => {
    let moved = 0;
    for (const p of y.periods.slice(0, 7)) {
      moved += p.degrees * 60;
      const at = (m: { jdn: number; minute: number }) => mod(sunLongitude(m) - y.from.sunLongitude, 21600);
      const prev = p.end.minute === 0 ? { jdn: p.end.jdn - 1, minute: 1439 } : { jdn: p.end.jdn, minute: p.end.minute - 1 };
      expect(at(p.end)).toBeGreaterThanOrEqual(moved);
      expect(at(prev)).toBeLessThan(moved);
    }
  });

  it('the design example (Thai time)', () => {
    const t = (m: { jdn: number; minute: number }) => { const c = toThaiClock(m); return `${c.date.month}/${c.date.day} ${c.time}`; };
    expect(y.periods.map((p) => t(p.end))).toEqual(['10/6 23:30', '12/15 12:33', '1/4 02:08', '2/22 03:08', '3/20 16:05', '5/17 15:15', '6/21 13:34', '8/27 02:28']);
  });

  it('strengths add up to 108', () => {
    expect(Object.values(MAHA_TAKSA_YEARS).reduce((a, b) => a + b, 0)).toBe(108);
  });
});

describe('มหาทักษา (mahaTaksa)', () => {
  it('matches the printed tables (โคลวิถี หน้า ๘๙–๙๒): ages at the end of each ดาวแทรก', () => {
    const ends = (p: 1 | 3) => mahaTaksaRound(p).slice(0, 2).map((r) => taksaAge(r.end));
    // คนเกิดวันอาทิตย์: อ ๔ (ค.) · จ ๑.๒
    expect(ends(1)).toEqual([{ years: 0, months: 4, days: 0 }, { years: 1, months: 2, days: 0 }]);
    // คนเกิดวันอังคาร: ภ ๗.๓ (ค.ว.)
    expect(ends(3)[0]).toEqual({ years: 0, months: 7, days: 3 });
  });

  it('runs 8 lords × 8 sub-periods to 108 years, the lord first within its own years', () => {
    for (const p of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const round = mahaTaksaRound(p);
      expect(round).toHaveLength(64);
      expect(round[0]).toMatchObject({ lord: p, sub: p, start: 0 });
      expect(round[63].end).toBeCloseTo(108 * MAHA_TAKSA_YEAR_DAYS, 6);
      for (let i = 0; i < 8; i++) {
        const block = round.slice(i * 8, i * 8 + 8);
        expect(block[0].sub).toBe(block[0].lord);
        expect(block[7].end - block[0].start).toBeCloseTo(MAHA_TAKSA_YEARS[block[0].lord] * 360, 6);
      }
    }
  });

  it('born Tuesday 26 Aug 1997: on 8 Dec 2026 เสาร์ rules (ages 25–35), ศุกร์ within', () => {
    const now = mahaTaksa(3, { year: 1997, month: 8, day: 26 }, { year: 2026, month: 12, day: 8 });
    expect(now.cycle).toBe(0);
    expect(now.lord).toMatchObject({ planet: 7, startAge: { years: 25, months: 0, days: 0 }, endAge: { years: 35, months: 0, days: 0 } });
    expect(now.lord.start).toEqual({ year: 2022, month: 8, day: 26 });
    expect(now.sub.planet).toBe(6);
  });

  it('refuses bad input', () => {
    expect(() => mahaTaksa(3, { year: 2000, month: 1, day: 1 }, { year: 1999, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => mahaTaksaRound(9 as never)).toThrow(RangeError);
  });
});

describe('ทิศประจำราศี (houseDirections)', () => {
  const b = { year: 1997, month: 8, day: 26 };
  const chart = natalChart({ at: fromThaiTime(b, 8, 30), sunrise: provinceSunrise(10, b), sun: 'birth' });

  it('follows โคลวิถี หน้า ๑๑–๑๒', () => {
    expect(SIGN_DIRECTIONS.map((d) => DIRECTION_TH[d])).toEqual(
      ['บูรพา', 'อีสาน', 'อีสาน', 'อุดร', 'พายัพ', 'พายัพ', 'ปัจจิม', 'หรดี', 'หรดี', 'ทักษิณ', 'อาคเนย์', 'อาคเนย์'],
    );
  });

  it('the canvas example (ลัคนากันย์): each house takes the direction of the sign its lord is in', () => {
    expect(chart.ascendant.sign).toBe(5);
    const d = houseDirections(chart);
    expect(d[0]).toMatchObject({ house: 1, lord: 4, sign: 3, direction: 'north' });
    expect(d[1]).toMatchObject({ lord: 6, sign: 5, direction: 'northwest' });
    expect(d[6]).toMatchObject({ lord: 5, sign: 9, direction: 'south' });
    expect(d[10]).toMatchObject({ lord: 2, sign: 1, direction: 'northeast' });
    // กุมภ์ (house 6 here) counts เสาร์
    expect(d[5].lord).toBe(7);
  });
});

describe('ดาวจรให้ผล (transitHighlights)', () => {
  const b = { year: 1997, month: 8, day: 26 };
  const chart = natalChart({ at: fromThaiTime(b, 8, 30), sunrise: provinceSunrise(10, b), sun: 'birth' });
  const from = { year: 2026, month: 12, day: 1 }, to = { year: 2027, month: 12, day: 31 };
  const list = transitHighlights(chart, from, to);

  it('only when the Sun is 1, 3, 5, 7, 9 or 11 from the transit sign, with a กุม or เล็ง', () => {
    expect(list.length).toBeGreaterThan(0);
    for (const h of list) {
      expect(h.sunCount % 2).toBe(1);
      expect(h.hits.length).toBeGreaterThan(0);
      for (const x of h.hits) expect(x.point === 'ascendant' || x.effectHouses.length > 0).toBe(true);
      const day = toThaiClock(h.at).date;
      expect(h.window).toEqual({ from: addDays(day, -4), to: addDays(day, 4) });
    }
  });

  it('พฤหัสเข้ากรกฎ 9 Feb 2027: กุมพุธเดิม (เรือน 1, 10), อาทิตย์เป็น 7', () => {
    const h = list.find((x) => x.body === 'jupiter' && x.trigger === 'ingress' && x.sign === 3)!;
    expect(toThaiClock(h.at)).toMatchObject({ date: { year: 2027, month: 2, day: 9 } });
    expect(h.sunCount).toBe(7);
    expect(h.hits.find((x) => x.point === 'mercury')).toMatchObject({ aspect: 'kum', effectHouses: [{ house: 1 }, { house: 10 }] });
    expect(h.causeHouses.map((x) => x.house)).toEqual([4, 7]);
  });

  it('the canvas example: เกตุเข้ากันย์ 10 Dec 2026, อาทิตย์อยู่พิจิก (3) → 6–14 Dec, กุมศุกร์เดิม (เรือน 2, 9)', () => {
    const h = list.find((x) => x.body === 'ketu' && x.trigger === 'ingress' && x.sign === 5)!;
    expect(toThaiClock(h.at).date).toEqual({ year: 2026, month: 12, day: 10 });
    expect(h.sunCount).toBe(3);
    expect(h.window).toEqual({ from: { year: 2026, month: 12, day: 6 }, to: { year: 2026, month: 12, day: 14 } });
    expect(h.hits.find((x) => x.point === 'venus')).toMatchObject({ aspect: 'kum', effectHouses: [{ house: 2 }, { house: 9 }] });
    expect(h.causeHouses).toEqual([]);
  });

  it('ราหู is co-lord of กุมภ์, so its cause is the house in กุมภ์', () => {
    const h = list.find((x) => x.body === 'rahu')!;
    expect(h.causeHouses).toEqual([{ house: 6, coLord: true }]);
  });

  it('a body already in place takes effect when the Sun crosses into a lighting sign', () => {
    for (const h of list.filter((x) => x.trigger === 'sun')) {
      expect(positions(h.at).sun.sign).toBe(h.sunSign);
      expect(positions({ jdn: h.at.jdn, minute: h.at.minute - 1 }).sun.sign).not.toBe(h.sunSign);
    }
  });

  it('lists each body once even when it is passed twice', () => {
    const once = transitHighlights(chart, from, to, ['mars']);
    expect(transitHighlights(chart, from, to, ['mars', 'mars'])).toEqual(once);
  });

  it('refuses a span over 400 days', () => {
    expect(() => transitHighlights(chart, from, { year: 2028, month: 6, day: 1 })).toThrow(RangeError);
  });
});

function addDays(d: { year: number; month: number; day: number }, n: number) {
  return fromJdn(toJdn(d) + n);
}
