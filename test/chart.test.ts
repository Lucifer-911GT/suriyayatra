import { describe, expect, it } from 'vitest';
import {
  BODIES, DIGNITIES, DIGNITY_KEYS, PLANET_PAIRS, SIGN_RULERS, RASI_CHART_COLORS, readRasiWatermark, aspect, chartAspects, dignities, fromThaiTime, houseLord,
  nakshatra, natalChart, planetPair, positions, rasiChartSvg, signRuler, tanusesh, toJdn, fromJdn,
  type Body, type DayPlanet, type NatalChart,
} from '../src/index.js';
import { chartGeometry, insideConvex, rasiChartLayout } from '../src/chart-svg.js';
import { executeTool } from '../src/tools.js';
import plainSvg from '../docs/rasi-chart.svg?raw';
import optionsSvg from '../docs/rasi-chart-options.svg?raw';
import { RETROGRADE_BODIES, isRetrograde } from '../src/index.js';

const d = (year: number, month: number, day: number) => ({ year, month, day });
const signsOf = (c: NatalChart) => Object.fromEntries(BODIES.map((b) => [b, c.bodies[b].sign])) as Record<Body, number>;
/** A chart with only signs set, for rules that read signs alone. */
function fake(asc: number, signs: Partial<Record<Body, number>>): NatalChart {
  const bodies = Object.fromEntries(BODIES.map((b) => [b, { sign: signs[b] ?? 0, longitude: (signs[b] ?? 0) * 1800 }]));
  return { ascendant: { sign: asc, longitude: asc * 1800 }, bodies } as unknown as NatalChart;
}

// Signs: 0 เมษ 1 พฤษภ 2 มิถุน 3 กรกฎ 4 สิงห์ 5 กันย์ 6 ตุลย์ 7 พิจิก 8 ธนู 9 มกร 10 กุมภ์ 11 มีน
describe('มาตรฐานดาว', () => {
  const planets = [1, 2, 3, 4, 5, 6, 7, 8] as DayPlanet[];

  it('อุจ and นิจ as all three texts give them (อุจ checked against the book by the owner)', () => {
    expect(planets.map((p) => DIGNITIES.uch[p][0])).toEqual([0, 1, 9, 5, 3, 11, 6, 7]);
    expect(planets.map((p) => DIGNITIES.nich[p][0])).toEqual([6, 7, 3, 11, 9, 5, 0, 1]);
  });

  it('the whole table, as the charts in the book give it (pp. ๕๓–๕๔)', () => {
    const row = (k: keyof typeof DIGNITIES) => planets.map((p) => DIGNITIES[k][p].join('/'));
    expect(row('kaset')).toEqual(['4', '3', '0/7', '2/5', '8/11', '1/6', '9/10', '10']);
    expect(row('pra')).toEqual(['10', '9', '6/1', '8/11', '2/5', '7/0', '3/4', '4']);
    expect(row('mahachak')).toEqual(['3', '0', '5', '4', '7', '8', '1', '9']);
    expect(row('chulachak')).toEqual(['9', '6', '11', '10', '1', '2', '7', '3']);
    expect(row('rachachok')).toEqual(['2', '5', '1', '4', '0', '3', '7', '6']);
    expect(row('thewichok')).toEqual(['8', '11', '7', '10', '6', '9', '1', '0']);
    expect(row('uchawilat')).toEqual(['11', '0', '8', '4', '2', '10', '5', '6']);
    expect(row('uchaphimuk')).toEqual(['1', '2', '10', '6', '4', '0', '7', '8']);
  });

  it('อุจจาวิลาส is the sign before อุจ and อุจจาภิมุข the sign after, for every planet', () => {
    for (const p of planets) {
      expect(DIGNITIES.uchawilat[p]).toEqual([(DIGNITIES.uch[p][0] + 11) % 12]);
      expect(DIGNITIES.uchaphimuk[p]).toEqual([(DIGNITIES.uch[p][0] + 1) % 12]);
    }
  });

  it('each standing and its counterpart are seven signs apart', () => {
    const opp = (s: number) => (s + 6) % 12;
    for (const p of planets) {
      expect(DIGNITIES.pra[p].map(opp).sort()).toEqual([...DIGNITIES.kaset[p]].sort());
      expect(DIGNITIES.nich[p].map(opp)).toEqual(DIGNITIES.uch[p]);
      expect(DIGNITIES.chulachak[p].map(opp)).toEqual(DIGNITIES.mahachak[p]);
      expect(DIGNITIES.thewichok[p].map(opp)).toEqual(DIGNITIES.rachachok[p]);
    }
  });

  it('sign lords: กุมภ์ shows ๗-๘ but counts as เสาร์', () => {
    expect(SIGN_RULERS.map((r) => r.join('-'))).toEqual(['3', '6', '4', '2', '1', '4', '6', '3', '5', '7', '7-8', '5']);
    expect(signRuler(10)).toBe(7);
    for (const p of planets) for (const s of DIGNITIES.kaset[p]) expect(SIGN_RULERS[s]).toContain(p);
  });

  it('readings the texts spell out', () => {
    expect(dignities('mercury', 5)).toEqual(['kaset', 'uch']); // พุธในกันย์ เป็นทั้งเกษตรและอุจ
    expect(dignities('mercury', 11)).toEqual(['pra', 'nich']); // ในมีน เป็นทั้งประและนิจ
    expect(dignities('moon', 0)).toContain('mahachak'); // จันทร์อยู่เมษ … มหาจักร
    expect(dignities('mercury', 4)).toContain('mahachak'); // พุธอยู่สิงห์ … มหาจักร
    expect(dignities('jupiter', 7)).toContain('mahachak');
    expect(dignities('rahu', 6)).toContain('uchawilat'); // ราหูในตุลย์ อุจจาวิลาส
    expect(dignities('ketu', 0)).toEqual([]);
    expect(dignities('uranus', 3)).toEqual([]);
    expect(DIGNITY_KEYS).toHaveLength(10);
  });
});

describe('ความสัมพันธ์', () => {
  it('sign relationships, counted inclusively', () => {
    expect([0, 2, 4, 6, 8, 10, 1].map((s) => aspect(0, s))).toEqual(['kum', 'yok', 'trikon', 'leng', 'trikon', 'yok', null]);
  });

  it('เสาร์ casts to the 10th one way: ๗ in กุมภ์ reaches ๒ in พิจิก, not back', () => {
    const list = chartAspects(fake(0, { saturn: 10, moon: 7, sun: 2, mars: 2, mercury: 2, jupiter: 2, venus: 2, rahu: 2 }));
    expect(list).toContainEqual({ from: 'saturn', to: 'moon', kind: 'special', strength: 100 });
    expect(list.some((a) => a.from === 'moon' && a.to === 'saturn')).toBe(false);
  });

  it('lists each direction once: the special aspect of พฤหัสบดี replaces ตรีโกณ one way only', () => {
    const list = chartAspects(fake(2, { jupiter: 0, venus: 4, sun: 2, moon: 2, mars: 2, mercury: 2, saturn: 2, rahu: 2 }));
    expect(list.filter((a) => a.from === 'jupiter' && a.to === 'venus')).toEqual([{ from: 'jupiter', to: 'venus', kind: 'special', strength: 100 }]);
    expect(list.filter((a) => a.from === 'venus' && a.to === 'jupiter')).toEqual([{ from: 'venus', to: 'jupiter', kind: 'trikon', strength: 50 }]);
    const keys = list.map((a) => `${a.from}>${a.to}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('อังคาร reaches the 4th and 8th; the ascendant takes part; เกตุ and มฤตยู do not', () => {
    const list = chartAspects(fake(3, { mars: 0, sun: 7, moon: 1, mercury: 1, jupiter: 1, venus: 1, saturn: 1, rahu: 1, ketu: 0, uranus: 0 }));
    expect(list).toContainEqual({ from: 'mars', to: 'ascendant', kind: 'special', strength: 100 }); // กรกฎ is 4th from เมษ
    expect(list).toContainEqual({ from: 'mars', to: 'sun', kind: 'special', strength: 100 }); // พิจิก is 8th
    expect(list.some((a) => a.from === 'sun' && a.to === 'mars')).toBe(false); // เมษ is 6th from พิจิก: nothing back
    expect(list.some((a) => a.from === 'ketu' || a.to === 'uranus')).toBe(false);
  });

  it('a chart missing a body is refused with a RangeError', () => {
    const broken = { ascendant: { sign: 0 }, bodies: {} } as unknown as NatalChart;
    for (const f of [() => tanusesh(broken), () => chartAspects(broken), () => houseLord(broken, 1)]) expect(f).toThrow(RangeError);
  });

  it('pairs, lords of houses, benefic pairs', () => {
    expect(planetPair(2, 5)).toEqual(['sattru', 'thatu']);
    expect(planetPair(8, 7)).toEqual(['mit']);
    // ลัคนาเมษ: ๓ เจ้าเรือนตนุ ๖ กดุมภะ ๔ สหัชชะ
    expect([1, 2, 3].map((h) => houseLord(fake(0, {}), h))).toEqual([3, 6, 4]);
  });
});

describe('the textbooks\' example charts', () => {
  it('ตำราโหราศาสตร์ ฉบับพระราชทาน: 27 ส.ค. 2465 22:42 น. — every body in the sign the book draws', () => {
    const s = signsOf(natalChart({ at: fromThaiTime(d(1922, 8, 27), 22, 42) }));
    expect(s).toEqual({ sun: 4, mercury: 5, jupiter: 5, venus: 5, saturn: 5, rahu: 5, moon: 6, mars: 7, ketu: 7, uranus: 10 });
  });

  it('โหราศาสตร์เบื้องต้นและการใช้ฤกษ์: 2 เม.ย. 2504 16:30 น. — signs, ลัคนากันย์, อาทิตย์ ๑๙°, ฤกษ์จิตรา, ตนุเศษเสาร์', () => {
    const c = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });
    expect(signsOf(c)).toEqual({ mars: 2, venus: 0, rahu: 4, uranus: 4, moon: 6, jupiter: 9, saturn: 9, ketu: 10, sun: 11, mercury: 11 });
    expect(c.ascendant.sign).toBe(5);
    expect(c.bodies.sun.degree).toBe(19);
    expect(nakshatra(c.bodies.moon.longitude).index).toBe(14);
    expect(tanusesh(c)).toBe(7); // 7 × 11 = 77, เศษ 0
  });
});

describe('rasiChartSvg', () => {
  const chart = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });

  it('draws the chart as the texts do by default', () => {
    const svg = rasiChartSvg(chart);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
    expect(svg).toContain('>ล<');
    expect(svg).toContain('>๑๙° ๑๕′<'); // the Sun's degree in the centre, and no word above it
    expect(svg).not.toContain('>อาทิตย์<');
    expect(rasiChartSvg(chart, { centerLabel: true })).toContain('>อาทิตย์<');
    expect(rasiChartSvg(chart, { center: 'ascendant', centerLabel: true })).toContain('>ลัคนา<');
    expect(() => rasiChartSvg(chart, { centerLabel: 'yes' as never })).toThrow(RangeError);
    for (const n of ['๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙', '๐']) expect(svg).toContain(`>${n}<`);
    expect(svg).not.toMatch(/ตนุ|×|>พ</);
    expect(svg).not.toMatch(/<script|href|url\(|on[a-z]+=/i);
  });

  it('options add lords, houses, marks and transits', () => {
    const svg = rasiChartSvg(chart, { rulers: true, houses: true, tanusesh: true, retrograde: ['mercury'], transit: positions(d(2026, 11, 26)), transitRetrograde: ['saturn'] });
    expect(svg).toContain('>๗-๘<');
    expect(svg).toContain('>ตนุ<');
    expect(svg).toContain('×');
    expect(svg.match(/>พ</g)).toHaveLength(2);
  });

  it('escapes the title and refuses unsafe options', () => {
    expect(rasiChartSvg(chart, { title: '<script>"x"</script>' })).toContain('&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
    expect(() => rasiChartSvg(chart, { colors: { line: 'red;}*{x:url(//e)' } })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { colors: { nope: '#fff' } as never })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { size: 50 })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { retrograde: ['pluto' as Body] })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { transit: { pluto: { longitude: 0 } } as never })).toThrow(RangeError);
    expect(() => rasiChartSvg({} as NatalChart)).toThrow(RangeError);
    expect(rasiChartSvg(chart, { colors: { ...RASI_CHART_COLORS, line: '#123' } })).toContain('stroke="#123"');
  });

  it('every row of digits and every lord fits inside its cell, for charts across 300 years', () => {
    const start = toJdn(d(1900, 1, 1));
    for (let i = 0; i < 400; i++) {
      const day = fromJdn(start + i * 277);
      const c = natalChart({ at: fromThaiTime(day, (i * 7) % 24, (i * 13) % 60) });
      for (const opts of [{}, { rulers: true, tanusesh: true, retrograde: ['mercury', 'saturn'] as Body[] }, { houses: true, transit: positions(day) }]) {
        const { geometry, cells } = rasiChartLayout(c, opts);
        for (const cell of cells) {
          const poly = geometry.cells[cell.sign];
          if (cell.rows.length) expect(cell.box.w).toBeGreaterThan(0); // not the fallback
          for (const b of [cell.rows.length ? cell.box : null, cell.rulerBox]) {
            if (!b) continue;
            for (const p of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]] as const) expect(insideConvex(poly, p)).toBe(true);
          }
          if (cell.rulerBox && cell.rows.length) {
            const a = cell.box, r = cell.rulerBox;
            expect(a.x < r.x + r.w && r.x < a.x + a.w && a.y < r.y + r.h && r.y < a.y + a.h).toBe(false);
          }
        }
      }
    }
  });
});

describe('rasiChartSvg: layout and embedding', () => {
  const chart = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });
  const cellFits = (c: NatalChart, opts: object) => {
    const { geometry, cells } = rasiChartLayout(c, opts);
    for (const cell of cells) {
      if (!cell.rows.length) continue;
      const b = cell.box, poly = geometry.cells[cell.sign];
      expect(b.w).toBeGreaterThan(0);
      for (const p of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]] as const) expect(insideConvex(poly, p)).toBe(true);
    }
    return cells;
  };

  it('cell s lies in the direction of sign s: เมษ at the top, counter-clockwise', () => {
    const g = chartGeometry(600, false);
    g.cells.forEach((poly, s) => {
      const [x, y] = poly.reduce(([ax, ay], [px, py]) => [ax + px / poly.length, ay + py / poly.length], [0, 0]);
      const deg = (Math.atan2(g.c - y, x - g.c) * 180) / Math.PI;
      const off = ((deg - (90 + 30 * s)) % 360 + 540) % 360 - 180;
      expect(Math.abs(off), `sign ${s}`).toBeLessThan(16);
    });
  });

  it('each digit is drawn in the cell of its sign', () => {
    const cells = cellFits(chart, {});
    const drawn = cells.map((cell) => cell.rows.flat().map((t) => t.text).sort().join(' '));
    expect(drawn).toEqual(['๖', '', '๓', '', '๐ ๘', 'ล', '๒', '', '', '๕ ๗', '๙', '๑ ๔']);
  });

  it('every sign can hold all ten bodies and ล, with every option on', () => {
    const all = { rulers: true, tanusesh: true, retrograde: [...BODIES].slice(2, 8) as Body[] };
    for (let s = 0; s < 12; s++) {
      const signs = Object.fromEntries(BODIES.map((b) => [b, s])) as Partial<Record<Body, number>>;
      for (const opts of [{}, all, { ...all, houses: true }, { houses: true, transit: positions(d(2026, 1, 1)) }]) cellFits(fake(s, signs), opts);
    }
  });

  it('safe to place inline: no stylesheet, ids differ between charts', () => {
    const a = rasiChartSvg(chart), b = rasiChartSvg(natalChart({ at: fromThaiTime(d(1990, 5, 9), 20, 0) }));
    for (const svg of [a, b]) expect(svg).not.toMatch(/<style|style=|class=/);
    const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids(a)).toHaveLength(2);
    expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([]);
    expect(rasiChartSvg(chart)).toBe(a); // the same chart gives the same text
  });

  it('marks are raised with dy, and transits are spaced', () => {
    const svg = rasiChartSvg(chart, { retrograde: ['mercury'], transit: positions(d(2026, 11, 26)) });
    expect(svg).toMatch(/<tspan [^>]*dy="-[\d.]+"[^>]*>พ<\/tspan>/);
    expect(svg).not.toContain('baseline-shift');
    expect(svg).toMatch(/>[๐-๙]<\/tspan><tspan [^>]*> <\/tspan><tspan [^>]*>[๐-๙]</); // ดวงจร: digits apart
  });

  it('refuses input XML cannot hold, input of the wrong shape, and too many entries', () => {
    for (const title of ['a\u0001b', 'a￾b', 'a\uD800b']) expect(() => rasiChartSvg(chart, { title })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, new Proxy({}, { get() { throw new Error('boom'); } }))).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { get rulers(): boolean { throw new Error('boom'); } })).toThrow(RangeError);
    expect(() => rasiChartSvg(chart, { retrograde: new Array(3) as Body[] })).toThrow(RangeError);
    const many = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`k${i}`, { longitude: 0 }]));
    expect(() => rasiChartSvg(chart, { transit: many as never })).toThrow(RangeError);
  });

  it('an empty transit draws the chart as without one', () => {
    expect(rasiChartSvg(chart, { transit: {} })).toBe(rasiChartSvg(chart));
  });

  it('the rasi_chart tool returns the chart', () => {
    const r = executeTool('rasi_chart', { date: d(1961, 4, 2), time: { hour: 16, minute: 30 } });
    expect(r.ok).toBe(true);
    expect((r as { data: { svg: string } }).data.svg).toBe(rasiChartSvg(chart));
  });
});

describe('the pictures in the README', () => {
  it('are what the code draws today', () => {
    const date = d(1961, 4, 2), today = d(2026, 11, 26);
    const chart = natalChart({ at: fromThaiTime(date, 16, 30) });
    const retro = (day: typeof date) => RETROGRADE_BODIES.filter((b) => isRetrograde(b, day));
    expect(plainSvg).toBe(rasiChartSvg(chart, { size: 480, title: 'ดวงราศีจักร 2 เม.ย. 2504 16:30 น.' }) + '\n');
    expect(optionsSvg).toBe(rasiChartSvg(chart, {
      size: 480, title: 'ดวงราศีจักร 2 เม.ย. 2504 16:30 น. พร้อมดวงจร 26 พ.ย. 2569', rulers: true, houses: true, tanusesh: true,
      retrograde: retro(date), transit: positions(today), transitRetrograde: retro(today),
    }) + '\n');
  });
});

describe('watermark', () => {
  const chart = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });

  it('is on by default, in the metadata and as faint text hidden from screen readers', () => {
    const svg = rasiChartSvg(chart);
    expect(readRasiWatermark(svg)).toBe('suriyayatra');
    const layer = svg.match(/<g aria-hidden="true"[^>]*fill-opacity="([\d.]+)"[^>]*>(.*?)<\/g>/);
    expect(layer).not.toBeNull();
    expect(Number(layer![1])).toBeLessThanOrEqual(0.01);
    expect(layer![2]).toContain('suriyayatra');
  });

  it('carries any short code back, escaped, and can be turned off', () => {
    const code = 'app-7f3a<&>"\'';
    expect(readRasiWatermark(rasiChartSvg(chart, { watermark: code }))).toBe(code);
    const plain = rasiChartSvg(chart, { watermark: false });
    expect(readRasiWatermark(plain)).toBeNull();
    expect(plain).not.toContain('aria-hidden');
    expect(readRasiWatermark('<svg/>')).toBeNull();
  });

  it('refuses a watermark that is too long, on several lines, or not text', () => {
    for (const watermark of ['', 'x'.repeat(65), 'a\nb', 'a\u0001b', 42, true]) {
      expect(() => rasiChartSvg(chart, { watermark: watermark as never })).toThrow(RangeError);
    }
    expect(() => readRasiWatermark(42 as never)).toThrow(RangeError);
  });
});

/** A small well-formedness check for the XML this package writes: tags nest, text has no bare < or &. */
function wellFormed(xml: string): boolean {
  const stack: string[] = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>|([^<]+)|(<)/g;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    if (m[6]) return false; // a < that starts no tag
    if (m[5] !== undefined) { if (/&(?!(amp|lt|gt|quot|#39);)/.test(m[5])) return false; continue; }
    if (m[4]) continue; // <x/>
    if (m[1]) { if (stack.pop() !== m[2]) return false; } else stack.push(m[2]);
  }
  return stack.length === 0;
}

describe('review round two', () => {
  const chart = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });
  const full = { rulers: true, houses: true, tanusesh: true, centerLabel: true, retrograde: ['mercury', 'saturn'] as Body[], transit: positions(d(2026, 11, 26)), transitRetrograde: ['saturn'] as Body[], title: 'a <b> & "c" \'d\'', watermark: 'x&y<z>' };

  it('writes well-formed XML, with every option and awkward text', () => {
    expect(wellFormed(rasiChartSvg(chart))).toBe(true);
    expect(wellFormed(rasiChartSvg(chart, full))).toBe(true);
    expect(wellFormed('<a><b></a></b>')).toBe(false); // the check itself works
  });

  it('after a raised mark, the next run comes back down', () => {
    const svg = rasiChartSvg(chart, full);
    const runs = [...svg.matchAll(/<tspan ([^>]*)>([^<]*)<\/tspan>/g)].map((m) => ({ dy: Number(/dy="(-?[\d.]+)"/.exec(m[1])?.[1] ?? 0), text: m[2] }));
    let marks = 0;
    for (let i = 0; i < runs.length - 1; i++) {
      if (runs[i].dy < 0 && runs[i + 1].dy !== 0) { marks++; expect(runs[i + 1].dy).toBeCloseTo(-runs[i].dy, 5); }
    }
    expect(marks).toBeGreaterThan(0);
  });

  it('transit rows stay outside the ring and inside their sign, however many share a sign', () => {
    const crowd = Object.fromEntries(BODIES.map((b, i) => [b, { longitude: 3 * 1800 + i * 100 }]));
    for (const transit of [crowd, positions(d(2026, 11, 26)), { sun: { longitude: 9 * 1800 + 5 } }]) {
      const { geometry: g, transit: rows } = rasiChartLayout(chart, { transit: transit as never, transitRetrograde: [...BODIES] });
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(g.rTransit - row.font * 0.6).toBeGreaterThan(g.R); // half a line inward, still past the ring
        expect(g.rTransit + row.font * 0.6).toBeLessThan(g.rHouse - g.size * 0.015); // and short of the house names
        expect(row.width).toBeLessThanOrEqual(2 * g.rTransit * Math.sin(Math.PI / 12));
      }
    }
  });

  it('null turns the watermark off, as false does', () => {
    expect(readRasiWatermark(rasiChartSvg(chart, { watermark: null as never }))).toBeNull();
  });

  it('house lords for every house, and refusals', () => {
    expect(Array.from({ length: 12 }, (_, i) => houseLord(fake(0, {}), i + 1))).toEqual([3, 6, 4, 2, 1, 4, 6, 3, 5, 7, 7, 5]);
    for (const h of [0, 13, 1.5]) expect(() => houseLord(fake(0, {}), h)).toThrow(RangeError);
  });

  it('the planet pairs as the book lists them', () => {
    expect(PLANET_PAIRS).toEqual({
      mit: [[1, 5], [2, 4], [3, 6], [7, 8]], sattru: [[1, 3], [4, 8], [6, 7], [2, 5]],
      thatu: [[1, 7], [2, 5], [3, 8], [4, 6]], sompon: [[1, 6], [2, 8], [3, 5], [4, 7]],
    });
  });

  it('กุม and เล็ง of พฤหัสบดี and เสาร์ stay ordinary, at full strength', () => {
    const list = chartAspects(fake(1, { jupiter: 0, saturn: 0, sun: 6, moon: 1, mars: 1, mercury: 1, venus: 1, rahu: 1 }));
    expect(list).toContainEqual({ from: 'jupiter', to: 'saturn', kind: 'kum', strength: 100 });
    expect(list).toContainEqual({ from: 'jupiter', to: 'sun', kind: 'leng', strength: 100 });
    expect(list).toContainEqual({ from: 'saturn', to: 'sun', kind: 'leng', strength: 100 });
  });
});

describe('rasiChartSvg: canvas (the square outside the ring)', () => {
  const chart = natalChart({ at: fromThaiTime(d(1961, 4, 2), 16, 30) });
  const sha = async (s: string) =>
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const full = (W: number) => new RegExp(`<rect width="${W}" height="${W}"[^>]*/>`, 'g');
  const inner = (svg: string) => svg.match(/<circle [^>]*\/>/g)![1];

  it('draws byte for byte what 0.2.3 drew when canvas is not given', async () => {
    // sha-256 of the output of 0.2.3, before canvas was added
    const tr = positions(d(2026, 11, 26));
    expect(await sha(rasiChartSvg(chart))).toBe('bb149133217370da98512b9ef5e5d6436a1ba1ec9130619f9bcfa38ad0b9bce6');
    expect(await sha(rasiChartSvg(chart, { size: 480, rulers: true, houses: true, tanusesh: true, retrograde: ['mercury'], transit: tr, transitRetrograde: ['saturn'], centerLabel: true })))
      .toBe('b0435ade420faa09ee72f8fa511eb452ecccc279a09b01c6c5d4009bbd722096');
    expect(await sha(rasiChartSvg(chart, { colors: { background: '#0b2b33', line: '#ffffff', body: '#ffe08a' } })))
      .toBe('7d9e02ca6ea97d7a4af0a58fe31a7d910200d010a3706445d155c4a5f4e0b019');
    expect(await sha(rasiChartSvg(chart, { colors: { background: '#ffffff00' }, watermark: false })))
      .toBe('f787331d122d5bd44d752557f98f930c061be12bfc0bcf280e1d8b71e348552f');
    expect(await sha(rasiChartSvg(chart, { center: 'ascendant', size: 1200, watermark: 'abc' })))
      .toBe('b7d6ad1bb2fa2e6f3d274634d2bb549a0f6a09ac03c51086cef56a60aef21443');
  });

  it('defaults to the background, and follows a background that is passed', () => {
    expect(RASI_CHART_COLORS.canvas).toBe(RASI_CHART_COLORS.background);
    const svg = rasiChartSvg(chart, { colors: { background: '#0b2b33' } });
    expect(svg.match(full(600))).toEqual(['<rect width="600" height="600" fill="#0b2b33"/>']);
    expect(inner(svg)).toContain('fill="#0b2b33"');
  });

  it("'none' and 'transparent' leave the square out; the chart inside keeps its background", () => {
    for (const canvas of ['none', 'transparent']) {
      const svg = rasiChartSvg(chart, { houses: true, transit: positions(d(2026, 11, 26)), colors: { canvas, background: '#ffffff' } });
      expect(svg).not.toMatch(/<rect /);
      expect(svg).not.toContain(`fill="${canvas}"`);
      expect(inner(svg)).toContain('fill="#ffffff"');
      expect(svg).toContain('>ตนุ<'); // house names and the watermark are still drawn
      expect(readRasiWatermark(svg)).toBe('suriyayatra');
      expect(wellFormed(svg)).toBe(true);
      expect(svg).not.toMatch(/<script|href|url\(|on[a-z]+=/i);
    }
  });

  it('takes a colour, alpha included, for the square alone', () => {
    const svg = rasiChartSvg(chart, { colors: { canvas: '#ffffff00' } });
    expect(svg.match(full(600))).toEqual(['<rect width="600" height="600" fill="#ffffff00"/>']);
    expect(inner(svg)).toContain(`fill="${RASI_CHART_COLORS.background}"`);
  });

  it("refuses 'none' for any other colour, and junk for the canvas", () => {
    for (const k of ['ring', 'background', 'line']) {
      expect(() => rasiChartSvg(chart, { colors: { [k]: 'none' } })).toThrow('Colours must be #rgb, #rrggbb or #rrggbbaa');
    }
    for (const v of ['red', 'None', '', '#12', 12]) {
      expect(() => rasiChartSvg(chart, { colors: { canvas: v as never } })).toThrow(RangeError);
    }
  });
});
