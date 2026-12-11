// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * The Thai round chart (ดวงราศีจักร) as an SVG string.
 *
 * As the texts draw it: a circle with a square in the middle; เมษ in the cell above the square and
 * the signs counter-clockwise from there; planets as Thai numerals, ล for the ascendant, and the
 * Sun's degree in the square. Lords, house names, transits and marks are options, off by default.
 *
 * The output has no scripts, links, external references or stylesheet: every style is an
 * attribute on its own element, so the SVG can be shown with `<img>`, served as `image/svg+xml`
 * or placed inline in a page without touching anything else on it. Its ids are derived from its
 * content, so two different charts on one page do not share them.
 */
import { BODIES, BODY_NUMBER, BODY_TH, SIGN_TH, position, type Body, type Position } from './astro.js';
import { SIGN_RULERS } from './dignity.js';
import { HOUSE_TH, type NatalChart } from './natal.js';
import { planetBody, tanusesh as tanuseshOf } from './relations.js';

export interface RasiChartColors {
  /**
   * The square behind everything outside the sign ring, where house names and transits are
   * written. Defaults to `background`, including a `background` you pass. `'none'` (or
   * `'transparent'`) leaves it out, so a page or card behind the chart shows through the corners.
   */
  canvas: string;
  /** Inside the chart (the inner circle). */
  background: string;
  ring: string;
  signText: string;
  line: string;
  body: string;
  lagna: string;
  ruler: string;
  house: string;
  transit: string;
  mark: string;
  centre: string;
}

export const RASI_CHART_COLORS: Readonly<RasiChartColors> = Object.freeze({
  canvas: '#fffdf7', background: '#fffdf7', ring: '#f6efe0', signText: '#7a4b12', line: '#3b3b3b', body: '#1f2a44',
  lagna: '#b3261e', ruler: '#2f7d4a', house: '#9a6a2f', transit: '#3d5a99', mark: '#b3261e', centre: '#1f2a44',
});

export interface RasiChartOptions {
  /** Width and height in pixels, 200–4000. Default 600. */
  size?: number;
  /** What the centre square shows: the Sun's degree (default, as the texts do), the ascendant's, or nothing. */
  center?: 'sun' | 'ascendant' | 'none';
  /** Write "อาทิตย์" or "ลัคนา" above the degree in the centre. Off by default: the texts write the number alone. */
  centerLabel?: boolean;
  /** The lord of each sign in small digits next to the square (กุมภ์ shows ๗-๘). */
  rulers?: boolean;
  /** House names (ตนุ … วินาศ) around the chart, counted from the ascendant. */
  houses?: boolean;
  /** Mark ตนุเศษ with ×. */
  tanusesh?: boolean;
  /** Natal bodies to mark พ (พักร์), e.g. from `isRetrograde`. */
  retrograde?: readonly Body[];
  /** Transit positions (ดวงจร), e.g. `positions(date)`, written outside the chart. */
  transit?: Readonly<Partial<Record<Body, Position>>> | null;
  /** Transit bodies to mark พ. */
  transitRetrograde?: readonly Body[];
  /** Accessible title, at most 200 characters, no control characters. Default "ดวงราศีจักร". */
  title?: string;
  /**
   * Colours as #rgb, #rrggbb or #rrggbbaa. `canvas` may also be `'none'` or `'transparent'` for
   * no square behind the chart; when it is not given it follows `background`.
   */
  colors?: Partial<RasiChartColors>;
  /**
   * A watermark, in two layers: text tiled across the chart so faint the eye hardly sees it (it
   * survives a screenshot and shows when the contrast is raised), and the same text in the file's
   * `<metadata>`, read back by {@link readRasiWatermark}. Default "suriyayatra"; `false` or `null` for none.
   * Up to 64 characters. To prove a chart came from your service, pass a code only you can make,
   * such as an HMAC of the chart's inputs under your own key.
   */
  watermark?: string | false;
}

// ── validation ──────────────────────────────────────────────────────────────

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
/** Canvas values that mean "draw no square". */
const NO_CANVAS: readonly string[] = ['none', 'transparent'];
/** Characters XML does not allow, and unpaired surrogates. */
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const isBody = (b: unknown): b is Body => typeof b === 'string' && (BODIES as readonly string[]).includes(b);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

function bodyList(v: unknown, name: string): Set<Body> {
  if (v === undefined || v === null) return new Set();
  if (!Array.isArray(v) || v.length > BODIES.length) throw new RangeError(`${name} must be a list of body names`);
  const out = new Set<Body>();
  for (let i = 0; i < v.length; i++) {
    const b: unknown = v[i];
    if (!isBody(b)) throw new RangeError(`${name} must be a list of body names`);
    out.add(b);
  }
  return out;
}

function longitudeOf(p: unknown): number {
  const l = typeof p === 'object' && p !== null ? (p as { longitude?: unknown }).longitude : undefined;
  if (typeof l !== 'number' || !Number.isFinite(l)) throw new RangeError('A position needs a finite longitude');
  return l;
}

/** The own keys of a plain object, refusing more than `max` of them before reading further. */
function ownKeys(v: object, max: number, what: string): string[] {
  const keys: string[] = [];
  for (const k in v) {
    if (!own(v, k)) continue;
    if (keys.length === max) throw new RangeError(`${what} has too many entries`);
    keys.push(k);
  }
  return keys;
}

interface Checked {
  size: number;
  center: 'sun' | 'ascendant' | 'none';
  centerLabel: boolean;
  rulers: boolean;
  houses: boolean;
  tanusesh: boolean;
  retro: Set<Body>;
  transit: Map<Body, Position> | null;
  transitRetro: Set<Body>;
  title: string;
  watermark: string | null;
  colors: RasiChartColors;
  asc: Position;
  bodies: Map<Body, Position>;
}

const flag = (v: unknown, name: string): boolean => {
  if (v === undefined) return false;
  if (typeof v !== 'boolean') throw new RangeError(`${name} must be true or false`);
  return v;
};

function checkInputs(chart: NatalChart, options: RasiChartOptions | null | undefined): Checked {
  if (typeof chart !== 'object' || chart === null || typeof chart.bodies !== 'object' || chart.bodies === null) {
    throw new RangeError('rasiChartSvg needs a natalChart() result');
  }
  const o: RasiChartOptions = options ?? {};
  if (typeof o !== 'object') throw new RangeError('options must be an object');
  // Each option is read once.
  const { size: sizeIn, center: centerIn, centerLabel, rulers, houses, tanusesh, retrograde, transit: transitIn, transitRetrograde, title: titleIn, colors: colorsIn, watermark: watermarkIn } = o;
  const size = sizeIn ?? 600;
  if (typeof size !== 'number' || !Number.isInteger(size) || size < 200 || size > 4000) throw new RangeError('size must be a whole number 200–4000');
  const center = centerIn ?? 'sun';
  if (center !== 'sun' && center !== 'ascendant' && center !== 'none') throw new RangeError("center must be 'sun', 'ascendant' or 'none'");
  const title = titleIn ?? 'ดวงราศีจักร';
  const watermark = watermarkIn === false || watermarkIn === null ? null : watermarkIn ?? 'suriyayatra';
  if (watermark !== null && (typeof watermark !== 'string' || watermark.length < 1 || watermark.length > 64 || NOT_XML.test(watermark) || /[\r\n\t]/.test(watermark))) {
    throw new RangeError('watermark must be text of 1–64 characters on one line, or false');
  }
  if (typeof title !== 'string' || title.length > 200 || NOT_XML.test(title)) {
    throw new RangeError('title must be text of at most 200 characters without control characters');
  }
  const colors = { ...RASI_CHART_COLORS };
  let canvasGiven = false;
  if (colorsIn !== undefined && colorsIn !== null) {
    if (typeof colorsIn !== 'object' || Array.isArray(colorsIn)) throw new RangeError('colors must be an object');
    for (const k of ownKeys(colorsIn, Object.keys(RASI_CHART_COLORS).length, 'colors')) {
      if (!own(RASI_CHART_COLORS, k)) throw new RangeError('Unknown colour name');
      const v: unknown = (colorsIn as Record<string, unknown>)[k];
      if (k === 'canvas') {
        if (typeof v !== 'string' || !(HEX.test(v) || NO_CANVAS.includes(v))) throw new RangeError("canvas must be #rgb, #rrggbb, #rrggbbaa, 'none' or 'transparent'");
        canvasGiven = true;
      } else if (typeof v !== 'string' || !HEX.test(v)) {
        throw new RangeError('Colours must be #rgb, #rrggbb or #rrggbbaa');
      }
      colors[k as keyof RasiChartColors] = v;
    }
  }
  // Unless given, the square outside the ring is the chart's own background, as before canvas existed.
  if (!canvasGiven) colors.canvas = colors.background;
  const bodies = new Map<Body, Position>();
  for (const b of BODIES) bodies.set(b, position(longitudeOf(chart.bodies[b])));
  let transit: Map<Body, Position> | null = null;
  if (transitIn !== undefined && transitIn !== null) {
    if (typeof transitIn !== 'object' || Array.isArray(transitIn)) throw new RangeError('transit must be an object of positions');
    const map = new Map<Body, Position>();
    for (const k of ownKeys(transitIn, BODIES.length, 'transit')) {
      if (!isBody(k)) throw new RangeError('transit has an unknown body name');
      map.set(k, position(longitudeOf((transitIn as Record<string, unknown>)[k])));
    }
    if (map.size > 0) transit = map;
  }
  return {
    size, center, title, watermark, colors, transit, bodies,
    centerLabel: flag(centerLabel, 'centerLabel'), rulers: flag(rulers, 'rulers'), houses: flag(houses, 'houses'), tanusesh: flag(tanusesh, 'tanusesh'),
    retro: bodyList(retrograde, 'retrograde'), transitRetro: bodyList(transitRetrograde, 'transitRetrograde'),
    asc: position(longitudeOf(chart.ascendant)),
  };
}

/** Bad input of any shape (getters that throw, proxies) becomes a RangeError. */
function check(chart: NatalChart, options: RasiChartOptions | null | undefined): Checked {
  try {
    return checkInputs(chart, options);
  } catch (e) {
    if (e instanceof RangeError) throw e;
    throw new RangeError('rasiChartSvg could not read its chart or options');
  }
}

// ── geometry ────────────────────────────────────────────────────────────────

type Pt = readonly [number, number];
export interface Box { x: number; y: number; w: number; h: number }

/** The chart's radii and the outline of each of the twelve cells, in screen coordinates. */
export interface ChartGeometry {
  size: number;
  c: number;
  /** Outer edge of the sign ring, inner edge (the chart), half the centre square. */
  R: number;
  r: number;
  h: number;
  /** Radii of the transit row and the house names, when shown. */
  rTransit: number;
  rHouse: number;
  cells: readonly (readonly Pt[])[];
}

export function chartGeometry(size: number, outerRows: boolean): ChartGeometry {
  const c = size / 2;
  const [R, r, h] = outerRows ? [size * 0.352, size * 0.3, size * 0.072] : [size * 0.48, size * 0.405, size * 0.1];
  const k = Math.sqrt(r * r - h * h);
  const arc = (a0: number, a1: number): Pt[] => Array.from({ length: 17 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / 16;
    return [r * Math.cos(a), r * Math.sin(a)] as Pt;
  });
  // In a frame with y up and the centre at 0: the top cell (เมษ) and the upper-left cell beside it (พฤษภ).
  const top: Pt[] = [[-h, h], [h, h], [h, k], ...arc(Math.atan2(k, h), Math.atan2(k, -h)), [-h, k]];
  const corner: Pt[] = [[-h, h], [-h, k], ...arc(Math.atan2(k, -h), (3 * Math.PI) / 4)];
  const maps: Record<number, (p: Pt) => Pt> = {
    0: ([x, y]) => [x, y], 3: ([x, y]) => [-y, x], 6: ([x, y]) => [-x, -y], 9: ([x, y]) => [y, -x],
    1: ([x, y]) => [x, y], 2: ([x, y]) => [-y, -x], 4: ([x, y]) => [-y, x], 5: ([x, y]) => [x, -y],
    7: ([x, y]) => [-x, -y], 8: ([x, y]) => [y, x], 10: ([x, y]) => [y, -x], 11: ([x, y]) => [-x, y],
  };
  const cells = Array.from({ length: 12 }, (_, s) =>
    (s % 3 === 0 ? top : corner).map((p) => { const [x, y] = maps[s](p); return [c + x, c - y] as Pt; }));
  return { size, c, R, r, h, rTransit: size * 0.4, rHouse: size * 0.462, cells };
}

const cross = (a: Pt, b: Pt, p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** True when the point is inside the convex polygon (either winding). */
export function insideConvex(poly: readonly Pt[], p: Pt): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const v = cross(poly[i], poly[(i + 1) % poly.length], p);
    if (Math.abs(v) < 1e-9) continue;
    const s = Math.sign(v);
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

const corners = (b: Box): Pt[] => [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The box of size w × h inside the polygon, clear of `avoid`, whose centre is nearest `prefer`; or null. */
function fit(poly: readonly Pt[], w: number, h: number, prefer: Pt, avoid: readonly Box[], step: number): Box | null {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  let best: Box | null = null, bestD = Infinity;
  for (let cx = Math.min(...xs) + w / 2; cx <= Math.max(...xs) - w / 2; cx += step) {
    for (let cy = Math.min(...ys) + h / 2; cy <= Math.max(...ys) - h / 2; cy += step) {
      const d = (cx - prefer[0]) ** 2 + (cy - prefer[1]) ** 2;
      if (d >= bestD) continue;
      const box = { x: cx - w / 2, y: cy - h / 2, w, h };
      if (corners(box).every((p) => insideConvex(poly, p)) && !avoid.some((a) => overlaps(a, box))) { best = box; bestD = d; }
    }
  }
  return best;
}

const centroid = (poly: readonly Pt[]): Pt => {
  let A = 0, X = 0, Y = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length], w = x0 * y1 - x1 * y0;
    A += w; X += (x0 + x1) * w; Y += (y0 + y1) * w;
  }
  return [X / (3 * A), Y / (3 * A)];
};

// ── layout ──────────────────────────────────────────────────────────────────

const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
const thaiNum = (n: number | string) => String(n).replace(/\d/g, (d) => THAI_DIGITS[Number(d)]);

/** Width of a glyph in ems, a generous estimate for Thai digits and ล. */
const GLYPH = 0.66, GAP = 0.3, MARK = 0.42, LINE = 1.18;
const SCALES = [1, 0.88, 0.76, 0.66, 0.58, 0.5, 0.44, 0.38, 0.33];

export interface Token { l: number; text: string; lagna: boolean; retro: boolean; tanu: boolean }
const tokenWidth = (t: Token) => GLYPH + (t.retro ? GLYPH * MARK : 0) + (t.tanu ? 0.5 * MARK + 0.05 : 0);
const rowWidth = (row: readonly Token[]) => row.reduce((s, t) => s + tokenWidth(t), 0) + GAP * (row.length - 1);

export interface CellLayout {
  sign: number;
  /** Rows of tokens, the box they fill (screen coordinates) and their font size. */
  rows: Token[][];
  box: Box;
  font: number;
  rulerBox: Box | null;
}

interface CellFit { rows: Token[][]; box: Box; font: number }

/** The largest font, then the fewest rows, at which the tokens fit the cell clear of `avoid`. */
function fitTokens(poly: readonly Pt[], items: Token[], base: number, pad: number, mid: Pt, avoid: Box[], step: number): CellFit | null {
  for (const scale of SCALES) {
    const font = base * scale;
    for (let rowsN = 1; rowsN <= items.length; rowsN++) {
      const per = Math.ceil(items.length / rowsN);
      const rows: Token[][] = [];
      for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
      const box = fit(poly, Math.max(...rows.map(rowWidth)) * font + 2 * pad, rows.length * LINE * font + 2 * pad, mid, avoid, step);
      if (box) return { rows, box, font };
    }
  }
  return null;
}

/** Where everything goes; exposed for tests (every box lies inside its cell). */
/** A row of transit digits outside the chart, written along the circle at its sign. */
export interface TransitRow {
  sign: number;
  items: Token[];
  font: number;
  /** Length of the row along the circle, in pixels. */
  width: number;
}

export function rasiChartLayout(chart: NatalChart, options?: RasiChartOptions | null): { geometry: ChartGeometry; cells: CellLayout[]; rulerFont: number; transit: TransitRow[] } {
  return layout(check(chart, options));
}

function layout(o: Checked) {
  const g = chartGeometry(o.size, o.houses || o.transit !== null);
  const base = g.r * 0.14, rulerFont = base * 0.48, step = o.size / 120, pad = o.size * 0.006;
  const asChart = { ascendant: o.asc, bodies: Object.fromEntries(o.bodies) } as unknown as NatalChart;
  const tanu = o.tanusesh ? planetBody(tanuseshOf(asChart)) : null;
  const tokens: Token[][] = Array.from({ length: 12 }, () => []);
  tokens[o.asc.sign].push({ l: o.asc.longitude, text: 'ล', lagna: true, retro: false, tanu: false });
  for (const [b, p] of o.bodies) tokens[p.sign].push({ l: p.longitude, text: thaiNum(BODY_NUMBER[b]), lagna: false, retro: o.retro.has(b), tanu: tanu === b });
  const cells: CellLayout[] = [];
  for (let s = 0; s < 12; s++) {
    const poly = g.cells[s], mid = centroid(poly);
    const items = tokens[s].sort((a, b) => a.l - b.l);
    // the lord sits on the side of the cell next to the centre square
    const rulerText = SIGN_RULERS[s].map(thaiNum).join('-');
    const rw = rulerText.length * GLYPH * 0.9 * rulerFont + 2 * pad, rh = rulerFont * LINE + 2 * pad;
    const rulerSpot: Pt = [g.c + (mid[0] - g.c) * 0.35, g.c + (mid[1] - g.c) * 0.35];
    let rulerBox = o.rulers ? fit(poly, rw, rh, rulerSpot, [], step / 2) : null;
    if (items.length === 0) { cells.push({ sign: s, rows: [], box: { x: mid[0], y: mid[1], w: 0, h: 0 }, font: base, rulerBox }); continue; }
    let placed = fitTokens(poly, items, base, pad, mid, rulerBox ? [rulerBox] : [], step);
    if (!placed && rulerBox) {
      // A crowded cell: place the planets first, then find the lord a spot clear of them.
      placed = fitTokens(poly, items, base, pad, mid, [], step);
      rulerBox = placed ? fit(poly, rw, rh, rulerSpot, [placed.box], step / 4) : rulerBox;
    }
    // Only reachable with far more tokens than a chart has; drawn at the centre rather than refused.
    cells.push(placed ? { sign: s, ...placed, rulerBox } : { sign: s, rows: [items], box: { x: mid[0], y: mid[1], w: 0, h: 0 }, font: base * SCALES[SCALES.length - 1], rulerBox });
  }
  // Transits go along the circle, so a long row widens sideways, never into the ring; it shrinks
  // to stay within its sign's arc.
  const transit: TransitRow[] = [];
  if (o.transit) {
    const per: Token[][] = Array.from({ length: 12 }, () => []);
    for (const [b, p] of o.transit) per[p.sign].push({ l: p.longitude, text: thaiNum(BODY_NUMBER[b]), lagna: false, retro: o.transitRetro.has(b), tanu: false });
    const room = 2 * g.rTransit * Math.sin(Math.PI / 12) * 0.9;
    per.forEach((items, s) => {
      if (!items.length) return;
      items.sort((a, b) => a.l - b.l);
      const em = rowWidth(items), font = Math.min(o.size * 0.034, room / em);
      transit.push({ sign: s, items, font, width: em * font });
    });
  }
  return { geometry: g, cells, rulerFont, transit };
}

// ── drawing ─────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** A run of text: plain, or raised and small (the × and พ marks). */
interface Seg { text: string; fill: string; bold?: boolean; mark?: boolean }

/**
 * tspans for segments at a font size. Marks are raised with `dy` (supported everywhere, unlike
 * `baseline-shift`), and the baseline is restored on the next segment.
 */
function segsSvg(segs: readonly Seg[], font: number): string {
  const lift = font * 0.38;
  let raised = false, out = '';
  for (const s of segs) {
    const dy = s.mark && !raised ? -lift : !s.mark && raised ? lift : 0;
    raised = !!s.mark;
    const attrs = [`fill="${s.fill}"`];
    if (dy) attrs.push(`dy="${f(dy)}"`);
    if (s.mark) attrs.push(`font-size="${f(font * MARK)}"`);
    if (s.bold) attrs.push('font-weight="700"');
    out += `<tspan ${attrs.join(' ')}>${s.text}</tspan>`;
  }
  return out;
}

function tokenSegs(t: Token, col: RasiChartColors, fill: string): Seg[] {
  const segs: Seg[] = [];
  if (t.tanu) segs.push({ text: '×', fill: col.mark, mark: true });
  segs.push({ text: t.text, fill: t.lagna ? col.lagna : fill, bold: t.lagna });
  if (t.retro) segs.push({ text: 'พ', fill: col.mark, mark: true });
  return segs;
}

const rowSegs = (row: readonly Token[], col: RasiChartColors, fill: string): Seg[] =>
  row.flatMap((t, i) => (i ? [{ text: ' ', fill }, ...tokenSegs(t, col, fill)] : tokenSegs(t, col, fill)));

const upright = (s: number) => (s <= 3 ? -30 * s : s <= 8 ? 180 - 30 * s : 360 - 30 * s);

const WATERMARK_TAG = 'suriyayatra rasi chart; watermark=';
/** How strongly the tiled watermark is drawn: about 0.6% of the ink, one or two levels out of 255: below what the eye tells apart, even enlarged. */
const WATERMARK_OPACITY = 0.006;

/** The watermark text tiled across the whole picture at an angle, hidden from screen readers. */
function watermarkSvg(text: string, size: number, fill: string): string {
  const font = size * 0.03, gap = size * 0.12;
  const unit = esc(text) + '\u2003\u2003';
  const repeat = Math.min(40, Math.ceil((size * 1.6) / Math.max(1, (text.length + 2) * font * 0.55)));
  const line = unit.repeat(repeat);
  const rows: string[] = [];
  for (let y = -size * 0.3; y <= size * 1.3; y += gap) rows.push(`<text x="${f(-size * 0.3)}" y="${f(y)}">${line}</text>`);
  return `<g aria-hidden="true" transform="rotate(-30 ${f(size / 2)} ${f(size / 2)})" font-family="sans-serif" font-size="${f(font)}" fill="${fill}" fill-opacity="${WATERMARK_OPACITY}">${rows.join('')}</g>`;
}

/**
 * The watermark kept in a chart's `<metadata>` by {@link rasiChartSvg}, or null when there is
 * none. It shows only what the file says; anyone can edit a file, so to prove where a chart came
 * from, check the code against your own key.
 */
export function readRasiWatermark(svg: string): string | null {
  if (typeof svg !== 'string') throw new RangeError('readRasiWatermark needs the SVG text');
  const start = svg.indexOf(`<metadata>${WATERMARK_TAG}`);
  if (start < 0) return null;
  const from = start + '<metadata>'.length + WATERMARK_TAG.length;
  const end = svg.indexOf('</metadata>', from);
  if (end < 0 || end - from > 64 * 6) return null;
  return svg.slice(from, end).replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]!);
}

/** A short id from the content (FNV-1a), so different charts on one page get different ids. */
function contentId(s: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) hash = Math.imul(hash ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return 'rc' + hash.toString(36);
}

/**
 * The chart as a standalone SVG document string. `chart` is a {@link natalChart} result; only its
 * longitudes are read.
 */
export function rasiChartSvg(chart: NatalChart, options?: RasiChartOptions | null): string {
  const o = check(chart, options);
  const { geometry: g, cells, rulerFont, transit } = layout(o);
  const { c, R, r, h, size: W } = g, col = o.colors;
  const P = (deg: number, rad: number): Pt => [c + rad * Math.cos((deg * Math.PI) / 180), c - rad * Math.sin((deg * Math.PI) / 180)];
  const k = Math.sqrt(r * r - h * h), t = r / Math.SQRT2;
  const lines: [number, number, number, number][] = [
    [c - h, c - k, c - h, c + k], [c + h, c - k, c + h, c + k], [c - k, c - h, c + k, c - h], [c - k, c + h, c + k, c + h],
    [c - h, c - h, c - t, c - t], [c + h, c - h, c + t, c - t], [c - h, c + h, c - t, c + t], [c + h, c + h, c + t, c + t],
  ];
  const desc = `ลัคนา${SIGN_TH[o.asc.sign]} ${o.asc.degree}° ${o.asc.minute}′; ` +
    BODIES.map((b) => `${BODY_TH[b]} ${SIGN_TH[o.bodies.get(b)!.sign]}${o.retro.has(b) ? ' (พักร์)' : ''}`).join('; ');
  const body: string[] = [];
  if (!NO_CANVAS.includes(col.canvas)) body.push(`<rect width="${W}" height="${W}" fill="${col.canvas}"/>`);
  body.push(`<circle cx="${f(c)}" cy="${f(c)}" r="${f(R)}" fill="${col.ring}" stroke="${col.signText}" stroke-width="1.5"/>`);
  body.push(`<circle cx="${f(c)}" cy="${f(c)}" r="${f(r)}" fill="${col.background}" stroke="${col.signText}" stroke-width="2"/>`);
  body.push(`<g stroke="${col.line}" stroke-width="1">${lines.map(([x1, y1, x2, y2]) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`).join('')}</g>`);
  const text: string[] = [];
  const signFont = (R - r) * 0.6;
  for (let s = 0; s < 12; s++) {
    const [x, y] = P(90 + 30 * s, (R + r) / 2);
    text.push(`<text transform="translate(${f(x)} ${f(y)}) rotate(${upright(s)})" font-size="${f(signFont)}" fill="${col.signText}" font-weight="600">${SIGN_TH[s]}</text>`);
  }
  for (const cell of cells) {
    if (cell.rulerBox) {
      const b = cell.rulerBox;
      text.push(`<text x="${f(b.x + b.w / 2)}" y="${f(b.y + b.h / 2)}" font-size="${f(rulerFont)}" fill="${col.ruler}">${SIGN_RULERS[cell.sign].map(thaiNum).join('-')}</text>`);
    }
    cell.rows.forEach((row, i) => {
      const y = cell.box.y + cell.box.h / 2 + (i - (cell.rows.length - 1) / 2) * LINE * cell.font;
      text.push(`<text x="${f(cell.box.x + cell.box.w / 2)}" y="${f(y)}" font-size="${f(cell.font)}">${segsSvg(rowSegs(row, col, col.body), cell.font)}</text>`);
    });
  }
  if (o.houses) {
    for (let s = 0; s < 12; s++) {
      const [x, y] = P(90 + 30 * s, g.rHouse);
      text.push(`<text transform="translate(${f(x)} ${f(y)}) rotate(${upright(s)})" font-size="${f(W * 0.024)}" fill="${col.house}">${HOUSE_TH[(s - o.asc.sign + 12) % 12]}</text>`);
    }
  }
  for (const row of transit) {
    const [x, y] = P(90 + 30 * row.sign, g.rTransit);
    text.push(`<text transform="translate(${f(x)} ${f(y)}) rotate(${upright(row.sign)})" font-size="${f(row.font)}">${segsSvg(rowSegs(row.items, col, col.transit), row.font)}</text>`);
  }
  if (o.center !== 'none') {
    const p = o.center === 'sun' ? o.bodies.get('sun')! : o.asc;
    const value = `${thaiNum(p.degree)}° ${thaiNum(String(p.minute).padStart(2, '0'))}′`;
    if (o.centerLabel) {
      text.push(`<text x="${f(c)}" y="${f(c - h * 0.33)}" font-size="${f(h * 0.3)}" fill="${col.centre}" fill-opacity="0.65">${o.center === 'sun' ? 'อาทิตย์' : 'ลัคนา'}</text>`);
      text.push(`<text x="${f(c)}" y="${f(c + h * 0.22)}" font-size="${f(h * 0.42)}" fill="${col.centre}" font-weight="600">${value}</text>`);
    } else {
      text.push(`<text x="${f(c)}" y="${f(c)}" font-size="${f(h * 0.42)}" fill="${col.centre}" font-weight="600">${value}</text>`);
    }
  }
  const mark = o.watermark === null ? '' : watermarkSvg(o.watermark, W, col.body);
  const content = body.join('') + mark + text.join('');
  const id = contentId(o.title + desc + content);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-labelledby="${id}-t ${id}-d">`,
    `<title id="${id}-t">${esc(o.title)}</title><desc id="${id}-d">${esc(desc)}</desc>`,
    ...(o.watermark === null ? [] : [`<metadata>${WATERMARK_TAG}${esc(o.watermark)}</metadata>`]),
    ...body,
    ...(mark ? [mark] : []),
    `<g font-family="Sarabun, 'Noto Sans Thai', Thonburi, 'Leelawadee UI', sans-serif" text-anchor="middle" dominant-baseline="central" fill="${col.body}">`,
    ...text,
    '</g>',
    '</svg>',
  ].join('\n');
}
