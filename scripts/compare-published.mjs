// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
// Compares this build with a published version, call by call, over the range the package supports.
// Usage:
//   npm pack suriyayatra@0.2.0 && tar xzf suriyayatra-0.2.0.tgz   (in a scratch directory)
//   npm run build
//   node scripts/compare-published.mjs <scratch>/package/dist dist
// Prints { checked, diffs } and the first differences. Results that are errors compare by error type.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [oldDir, newDir] = process.argv.slice(2).map((d) => pathToFileURL(resolve(d)).href);
if (!oldDir || !newDir) { console.error('usage: node scripts/compare-published.mjs <old dist> <new dist>'); process.exit(2); }
const [oldM, newM, oldT, newT] = await Promise.all([`${oldDir}/index.js`, `${newDir}/index.js`, `${oldDir}/tools.js`, `${newDir}/tools.js`].map((u) => import(u)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let checked = 0, diffs = 0;
const cmp = (label, f) => { checked++; let a, b; try { a = f(oldM, oldT); } catch (e) { a = 'ERR ' + e.constructor.name; } try { b = f(newM, newT); } catch (e) { b = 'ERR ' + e.constructor.name; } if (!same(a, b)) { diffs++; if (diffs < 5) console.log('DIFF', label); } };
for (let j = newM.toJdn({ year: 1888, month: 6, day: 1 }); j <= newM.toJdn({ year: 2238, month: 12, day: 31 }); j += 5) {
  const d = newM.fromJdn(j), h = j % 24, mi = (j * 7) % 60;
  cmp('lunar ' + j, (m) => m.toThaiLunar(d));
  cmp('pos ' + j, (m) => m.positions(d));
  cmp('natal ' + j, (m) => m.natalChart({ at: m.fromThaiTime(d, h, mi), sunrise: m.provinceSunrise(10 + (j % 80), d) ?? 360 }));
  cmp('natal birth ' + j, (m) => m.natalChart({ at: m.fromThaiTime(d, h, mi), sun: 'birth' }));
  cmp('rules ' + j, (m) => m.thaiDayRules(d));
  cmp('moonN ' + j, (m) => m.moonNakshatras(d));
  cmp('taksa ' + j, (m) => m.birthTaksa(d, h, mi));
  cmp('rise ' + j, (m) => m.sunriseMinute(d, 13.75, 100.5));
}
for (let be = 2432; be <= 2781; be++) cmp('holy ' + be, (m) => m.buddhistHolyDays(be));
for (let cs = 1250; cs <= 1600; cs++) cmp('era ' + cs, (m) => [m.eraYear(cs), m.yearType(cs), m.monthsOf(cs), m.kalayok(cs)]);
for (const y of [1900, 1950, 2000, 2026, 2100]) {
  cmp('ingress ' + y, (m) => m.ingresses(m.BODIES, { year: y, month: 1, day: 1 }, { year: y, month: 12, day: 31 }));
  cmp('retro ' + y, (m) => m.retrogrades(m.RETROGRADE_BODIES, { year: y, month: 1, day: 1 }, { year: y + 1, month: 12, day: 31 }));
}
// tools that existed in 0.2.0 (natal_chart only gains fields: compare the old fields)
const D = { year: 1984, month: 11, day: 15 };
for (const [name, args] of [['thai_lunar_date', { date: D }], ['planet_positions', { date: D }], ['taksa', { date: D, time: { hour: 20, minute: 0 } }], ['thai_day_rules', { date: D }], ['sunrise', { date: D, place: { province: 10 } }], ['buddhist_holy_days', { be: 2569 }]]) {
  cmp('tool ' + name, (_, t) => t.executeTool(name, args));
}
cmp('tool natal_chart (old fields)', (_, t) => { const r = t.executeTool('natal_chart', { date: D, time: { hour: 11, minute: 30 } }).data; const strip = (p) => { const { dignities, ...rest } = p; return rest; }; return { at: r.at, ascendant: strip(r.ascendant), bodies: Object.fromEntries(Object.entries(r.bodies).map(([k, v]) => [k, strip(v)])) }; });
console.log({ checked, diffs });
