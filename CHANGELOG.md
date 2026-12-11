# Changelog

## 0.2.5 (2026-12-12)

### Docs

- README: the first screen shows what the package does — badges, a one-line English summary, the
  rasi chart, a four-line quick start and why suriyayatra's dates differ from astronomical
  libraries. The full API table and the watermark details move to `docs/11-api-reference.md` and
  `docs/08-rasi-chart.md`, which already held them. Images use absolute URLs so they show on npm.
  The English section gets an example. No code changes.

## 0.2.4 (2026-12-11)

### Added

- `rasiChartSvg`: a `canvas` colour for the square outside the sign ring. It defaults to
  `background`, including a `background` you pass, so charts drawn without it are unchanged byte
  for byte. `'none'` or `'transparent'` leaves the square out, for a chart on a card or page of
  another colour: `colors: { canvas: 'none', background: '#ffffff' }` keeps the inside white with
  clear corners. Only `canvas` takes `'none'`. `RASI_CHART_COLORS` gains `canvas`.

## 0.2.3 (2026-12-09)

### Added

- `moonTithis(date)` — ดิถีเพียร through a day: the true tithi from the Moon's distance ahead of
  the Sun (720′ each), with the first whole minute of each change on the almanac clock. Type
  `TithiSpan`.
- `eraDay(date)` — the day's อัตตาประสงค์: หรคุณ, สุรทิน, กัมมัชพล, อุจจพล, อวมาน, มาสเกณฑ์, ดิถี and
  วาร, in the Chula Sakarat year the day falls in. Type `EraDay`. Both match myhora for 1 and 16
  Dec 2026.

### Docs

- `risingSchedule`: say that `sun: 'birth'` needs a table adding up to 1440 minutes, and that
  `start` is a minute of the day only, so the last signs, starting after midnight, are on the next
  day.

## 0.2.2 (2026-12-08)

### Added

- `risingSchedule(at, sunrise, table, sun)`: a fourth argument `sun: 'sunrise' | 'birth'`, the same
  choice as `ascendant`. With `'birth'` the Sun moves through the day and each start is the first
  whole minute the ascendant is in that sign; it needs a table that adds up to 1440 minutes. Default
  `'sunrise'`; results without it are unchanged.
- **ทักษาจรประจำปี**: `taksaTransitYear(birthPlanet, age)` — the running age divided by 9, the
  remainder counted from the birth planet round `TAKSA_TRANSIT_RING` (the eight planets with the
  centre after อาทิตย์); 0 counts as 9, the centre gives พฤหัสบดี. Matches myhora's
  "นับอายุจรตากลาง". `runningAge(birth, on)` for อายุย่าง. Type `TaksaTransitYear`.
- **ดวงประจำปี**: `solarReturn(birth, year)` — the first whole minute the Sun is back at its birth
  longitude, in almanac and Thai time, with the day named as `birthWeekday` does (โคลวิถี 95–98).
  A year before the year of birth is refused.
- **อนุทักษา**: `anuTaksaYear(birth, year)` — eight periods in the ทักษา order from the year chart's
  planet, each lasting 360° × มหาทักษา strength ÷ 108 of the Sun's motion, ending at the next year
  chart (โคลวิถี 98). `MAHA_TAKSA_YEARS`. Types `SolarReturn`, `AnuTaksaYear`, `AnuTaksaPeriod`.
- **มหาทักษา**: `mahaTaksa(birthPlanet, birthDate, on)` — the ruling (เสวย) and sub (แทรก) planets on
  a date; `mahaTaksaRound` lists the 64 spans of the 108 years, each sub-period ruler × sub ÷ 108
  years of 360 days, as the printed tables (โคลวิถี 88–92). `taksaAge`, `MAHA_TAKSA_YEAR_DAYS`.
- **ทิศของแต่ละภพ**: `houseDirections(chart)` — the direction of the sign each house's lord is in;
  `SIGN_DIRECTIONS`, `DIRECTIONS`, `DIRECTION_TH` (โคลวิถี 11–12).
- **ดาวจรให้ผล**: `transitHighlights(chart, from, to, bodies?)` — a transit body with (กุม) or
  opposite (เล็ง) a birth point, while the Sun is 1, 3, 5, 7, 9 or 11 from it, set off at the body's
  ingress or the Sun's, with a four-day window either side; cause and effect houses
  (โคลวิถี 68–74). `housesRuledBy` gives ราหู the house in กุมภ์ as co-lord. `HIGHLIGHT_BODIES`,
  `HIGHLIGHT_WINDOW_DAYS`.

## 0.2.1

### Added

- **มาตรฐานดาว**: `dignities(body, sign)` — เกษตร, ประ, อุจ, นิจ, มหาจักร, จุลจักร, ราชาโชค,
  เทวีโชค, อุจจาวิลาส, อุจจาภิมุข — with `DIGNITIES`, `DIGNITY_KEYS`, `DIGNITY_TH`, `dignityPlanet`;
  sign lords `SIGN_RULERS` (กุมภ์ ๗-๘) and `signRuler` (กุมภ์ counts as ๗).
- **Relationships**: `aspect` and `signCount` (กุม, เล็ง, โยค, ตรีโกณ; `ASPECT_TH`, `ASPECT_STRENGTH`),
  `chartAspects` (what each point casts to each other, one entry per direction, with the one-way
  aspects of อังคาร, พฤหัสบดี and เสาร์ in `SPECIAL_ASPECTS`), `planetPair` and `PLANET_PAIRS`
  (คู่มิตร, คู่ศัตรู, คู่ธาตุ, คู่สมพล; `PAIR_TH`), `BENEFICS`, `MALEFICS`, `planetBody`,
  `houseLord`, `tanusesh`. Types `DignityKey`, `AspectKind`, `ChartAspect`, `ChartPointName`,
  `PairKind`.
- **`rasiChartSvg(chart, options)`**: the Thai round chart as SVG text, drawn as the textbooks draw
  it; lords, house names, transits, พักร์ and ตนุเศษ marks, centre, its label, colours and size are
  options (`RasiChartOptions`, `RasiChartColors`, `RASI_CHART_COLORS`). No stylesheet or scripts;
  safe in `<img>` or inline. A two-layer watermark (faint tiled text and `<metadata>`, read back
  with `readRasiWatermark`), on by default.
- `toThaiClock(moment)`: a moment on the almanac clock as Thai standard time `{ date, time, minute }`
  (adds 18 minutes, moves to the next day across midnight). Display only; every function still
  computes on UTC+06:42. The tools now use it for their `thai` fields (same output).
- Tools: `rasi_chart`; `natal_chart` adds each body's `dignities` and `tanusesh` (new fields; the
  fields it had are unchanged).
- Tests on the example charts of two textbooks.

Every 0.2.0 result is unchanged: `scripts/compare-published.mjs` compares this build with the
published 0.2.0 over 205,598 calls (0 differences).

## 0.2.0

### Breaking

- **License: Apache-2.0** (was MIT), with a NOTICE file that copies must keep. 0.1.0–0.1.3 stay
  under MIT. Validation data in `test/` is not covered by the license (see SOURCES.md).
- Input that used to give an answer now throws a `RangeError`:
  - `yearType`, `ruleYearType`, `monthsOf` and `fromThaiLunar` outside CS `MIN_CS`–`MAX_CS`
    (`yearType(NaN)` used to return `'normal'`);
  - `eraYear` / `thaloengSokSeconds` for a CS year that is not a whole number ≥ 0;
  - `csToBe` / `beToCs` / `csToCe` for non-integers; `clock`, `monthLabel`, `momentDate`,
    `meanSunRaw`, `solarAccumulation` and `settleIngresses` for bad input;
  - dates beyond ±`MAX_ABS_YEAR` (1,000,000) years and JDNs beyond ±`MAX_ABS_JDN`, where the
    integer arithmetic stops being exact and results used to be silently wrong;
  - `ingresses` with `settleMinutes` outside 0–`MAX_SETTLE_MINUTES` (30 days).
- `signChanges`, `ingresses` and `retrogrades` count a repeated body once (results are no
  longer repeated).

### Added

- **AI tools** (`suriyayatra/tools`): `getTools()` lists ten tools with JSON Schema 2020-12 for
  input and output; `executeTool(name, args)` validates, runs and returns
  `{ ok, tool, version, data | error }` without throwing. Fixed span limits (`TOOL_LIMITS`).
- **CLI**: `suriyayatra tools | schema <tool> | call <tool> [--input file]`, JSON on stdout, exit
  codes 0 / 1 / 2, input capped at 1 MB.
- **Ascendant**: `ascendant({ …, sun })` chooses the Sun the rising times count from —
  `'sunrise'` (default, unchanged: อันโตนาทีสามัญ สมผุสอาทิตย์อุทัย) or `'birth'` (the Sun at the
  moment, continuous across sunrise). `sunrise` may be fractional.
- **Sunrise**: `sunriseMinute(date, lat, lon)` (NOAA equations, no dependency; within 0.07 minute
  of Astronomy Engine for the 77 provinces, CE 1850–2200), `THAI_PROVINCES`, `provinceByCode`,
  `provinceSunrise`.
- **Birth chart**: `natalChart` (ascendant and ten bodies with house, นักษัตร, นวางศ์,
  ตรียางศ์), `house`, `nakshatra` (quarter and ฤกษ์ group), `navamsa`, `drekkana`.
- **ทักษา**: `birthTaksa`, `taksa`, `taksaPlace` — Wednesday night is ราหู.
- **Textbook day rules**: `thaiDayRules` (กาลโยค of the day, good and bad ดิถี, strong bans,
  ดิถีอัคนิโรธ, ดิถีเรียงหมอน), `kalayok`, `csOfDay`, `moonNakshatras` (ฤกษ์บน through the day,
  to the minute of the printed almanac).
- `holyDays(from, to, { maxDays })`, `HOLY_DAYS_BE_RANGE`, types `HolyDay`, `HolyDaysOptions`.
- README lists every export; SECURITY.md (reporting, guarantees, server use, releases).

### Fixed

- `ingresses`: a negative `settleMinutes` silently dropped changes on the first and last day,
  and a huge one walked thousands of days around a one-day span, getting past `maxDays`.
- January–March after CE 2238 (the last lunar year, CS 1600) now convert instead of throwing; a
  date after that year is a `RangeError`, not a plain `Error`.
- `buddhistHolyDays` checks the year against `HOLY_DAYS_BE_RANGE` (BE 2432–2781).
- `weekday` (and so `birthWeekday`) gave a negative weekday before 4713 BCE.
- `planetLongitude` refuses names such as `'constructor'` with a `RangeError`, not a `TypeError`.
- Every export returns a result or throws a `RangeError` for junk input; option objects may be
  `null`. The year-type cache no longer grows with unchecked keys.

### Security

- Exported tables (`BODIES`, `SUN_EQUATION`, `OFFICIAL_YEAR_TYPES`, `RISING_SAMANYA`, …) are
  frozen all the way down; other code in the process could change them, which silently changed
  every later result.
- Error messages no longer echo input (the `maxDays` error did).
- Fuzz tests over every export and every tool; releases are staged through npm Trusted
  Publishing and need a 2FA approval (see SECURITY.md).

### Development

- vitest 5 (the audit warnings were in vitest 3's dependencies); running the tests needs Node
  22.12 or later, the package still runs on Node 18+. ajv (tests only) checks the tool schemas.

## 0.1.3

- Input is checked: impossible dates (30 Feb), non-integer fields, minutes outside 0–1440,
  clock times outside 00:00–24:00, invalid `Date`s and unknown bodies throw a `RangeError`
  instead of giving a silent wrong answer or `null`. Error messages do not echo the input (#4).
- `ingresses` and `retrogrades` refuse spans longer than `maxDays` (default `DEFAULT_MAX_DAYS`,
  3660 days) so one call cannot tie up a server.
- `VALIDATED_RANGES`: the years each part was checked against published data.
- README: supported vs validated ranges; the retrograde thresholds are fitted to a published
  ephemeris, not taken from the classical texts.


## 0.1.2

- `retrogrades(bodies, from, to, { gapDays, minDays })` and `isRetrograde(body, date)`:
  retrograde periods (พักร์) of Mercury, Venus, Mars, Jupiter, Saturn and Uranus from the
  suriyayatra positions. Equal to the 112 periods printed in a published ephemeris for
  พ.ศ. 2400–2650 (#3).

## 0.1.1

- `ingresses(bodies, from, to, { settleMinutes })`: sign changes over a span of days, with the
  back-and-forth crossings the integer rules make near a boundary merged into one change.
- Works from CommonJS too: `require('suriyayatra')` loads `dist/cjs`; ESM `import` is unchanged.

## 0.1.0

- Thai lunar calendar, holy days, year animal.
- Positions of the Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu and Uranus,
  sign changes per day, ascendant from rising times, Thai birth weekday.
