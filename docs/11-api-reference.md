# 11. อ้างอิง API ทั้งหมด

ทุกอย่างในบทนี้ import จาก `'suriyayatra'` ได้โดยตรง ยกเว้นหมวดสุดท้ายที่มาจาก `'suriyayatra/tools'`

คอลัมน์ "ตั้งแต่" บอกเวอร์ชันที่เพิ่ม: **0.1** = มีตั้งแต่ชุด 0.1.x (0.1.0 ถ้าไม่ระบุ), **0.2.0**, **0.2.1** ทุกฟังก์ชัน throw `RangeError` เมื่อข้อมูลเข้าไม่ถูกต้อง (ดู[บท 2](02-concepts.md#การตรวจค่า-rangeerror-เท่านั้น)) จึงไม่ได้เขียนซ้ำในแต่ละแถว

## วันที่และ JDN

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `toJdn` | `(d: YMD) => number` | วันที่ → Julian Day Number | 0.1 |
| `fromJdn` | `(jdn: number) => YMD` | JDN → วันที่ | 0.1 |
| `isValidYmd` | `(d: YMD) => boolean` | เป็นวันที่มีจริงและเป็นจำนวนเต็มไหม (ไม่ throw) | 0.1.3 |
| `assertYmd` | `(d: YMD) => void` | throw ถ้าไม่ใช่วันที่มีจริง | 0.1.3 |
| `thaiDay` | `(date: Date) => YMD` | วันตามเวลาประเทศไทยของ `Date` | 0.1 |
| `toYmd` | `(input: Date \| YMD) => YMD` | `Date` → `thaiDay`, `YMD` ผ่านตรง | 0.1 |
| `MAX_ABS_YEAR` | `1_000_000` | ปีที่ยอมรับได้ ±ค่านี้ | 0.2.0 |
| `MAX_ABS_JDN` | `400_000_000` | JDN ที่ยอมรับได้ ±ค่านี้ | 0.2.0 |
| type `YMD` | `{ year, month, day }` | ปี ค.ศ. เดือน 1–12 | 0.1 |

## ศักราช

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `eraYear` | `(cs: number) => EraYear` | หรคุณ กัมมัชพล อุจจพล อวมาน มาสเกณฑ์ ดิถี และ JDN เถลิงศก ของ จ.ศ. | 0.1 |
| `assertCsYear` | `(cs: number) => void` | throw ถ้า จ.ศ. ไม่ใช่จำนวนเต็ม ≥ 0 | 0.2.0 |
| `thaloengSokSeconds` | `(cs: number) => number` | เวลาเถลิงศก วินาทีหลังเที่ยงคืน | 0.1 |
| `csToBe` / `beToCs` / `csToCe` | `(y: number) => number` | แปลงศักราช (+1181, −1181, +638) | 0.1 |
| `KAMMACAPHON_PER_YEAR` | `292207` | กัมมัชพลต่อปีสุริยคติ | 0.1 |
| `KAMMACAPHON_PER_DAY` | `800` | กัมมัชพลต่อวัน | 0.1 |
| `EPOCH_OFFSET` | `373` | ค่าคงที่ในสูตรหรคุณ | 0.1 |
| `HORAKHUN_JDN` | `1954167` | JDN ของหรคุณ 0 | 0.1 |
| type `EraYear` | | ดู[บท 3](03-calendar.md#ศักราชและเถลิงศก) | 0.1 |

## ปฏิทินจันทรคติ

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `toThaiLunar` | `(input: Date \| YMD) => ThaiLunarDate` | วันที่ → วันจันทรคติ | 0.1 |
| `fromThaiLunar` | `(d: ThaiLunarDateInput) => YMD` | วันจันทรคติ → วันที่ | 0.1 |
| `yearType` | `(cs) => YearType` | ชนิดปีตามที่ประกาศ (กฎ + `OFFICIAL_YEAR_TYPES`) | 0.1 |
| `ruleYearType` | `(cs) => YearType` | ชนิดปีตามกฎล้วน | 0.1 |
| `yearStartJdn` | `(cs) => number` | JDN ของขึ้น 1 ค่ำ เดือน 5 | 0.1 |
| `monthsOf` | `(cs) => LunarMonth[]` | เดือนทั้งปี เดือน 5 ถึงเดือน 4 | 0.1 |
| `monthLabel` | `(month, secondEighth?) => string` | `'เดือนอ้าย'`, `'เดือน 8 หลัง'` … | 0.1 |
| `yearAnimal` | `(input: Date \| YMD) => { index, th, cs }` | ปีนักษัตร เปลี่ยนที่ขึ้น 1 ค่ำ เดือน 5 | 0.1 |
| `YEAR_LENGTH` | `{ normal: 354, adhikawan: 355, adhikamas: 384 }` | | 0.1 |
| `OFFICIAL_YEAR_TYPES` | `{ 1376: 'normal' }` | ปีที่ปฏิทินประกาศต่างจากกฎ | 0.1 |
| `MIN_CS` / `MAX_CS` | `1250` / `1600` | ช่วงปีจันทรคติที่รองรับ | 0.1 |
| `YEAR_ANIMALS_TH` | `['ชวด', … 'กุน']` | | 0.1 |
| types | `ThaiLunarDate`, `ThaiLunarDateInput`, `LunarPhase`, `LunarMonth`, `YearType` | | 0.1 (`ThaiLunarDateInput` 0.2.0) |

## วันพระและวันสำคัญ

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `holyDays` | `(from, to, options?: { maxDays? }) => HolyDay[]` | วันพระทุกวันในช่วง `HolyDay = { date, lunar }` | 0.1 (`options` 0.2.0) |
| `buddhistHolyDays` | `(be: number) => BuddhistHolyDays` | หกวันสำคัญของปี พ.ศ. | 0.1 |
| `HOLY_DAYS_BE_RANGE` | `{ fromBe: 2432, toBe: 2781 }` | ปี พ.ศ. ที่ `buddhistHolyDays` รับ | 0.2.0 |
| types | `HolyDay`, `HolyDaysOptions`, `BuddhistHolyDays` | | 0.1 / 0.2.0 |

## เวลา

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `fromThaiTime` | `(date, hour, minute = 0) => Moment` | เวลาประเทศไทย → Moment (หัก 18 นาที) | 0.1 |
| `fromDate` | `(date: Date) => Moment` | เวลาจริง → Moment (ตัดวินาที) | 0.1 |
| `endOfDay` | `(date) => Moment` | 24:00 น. ปฏิทินโหรของวัน | 0.1 |
| `momentDate` | `(m) => YMD & { minute }` | Moment → วันที่และนาที | 0.1 |
| `assertMoment` | `(m) => void` | throw ถ้า Moment ไม่ถูกต้อง | 0.1.3 |
| `clock` | `(minute: number) => string` | `'HH:MM'` ของนาที 0–1440 | 0.1 |
| `toThaiClock` | `(m) => { date, time, minute }` | Moment → เวลาประเทศไทย (บวก 18 นาที เลื่อนวันเมื่อข้ามเที่ยงคืน) `minute` 0–1439 | 0.2.1 |
| `MINUTES_PER_DAY` | `1440` | | 0.1 |
| `LMT_OFFSET_MINUTES` | `402` | UTC+06:42 | 0.1 |
| `THAI_TIME_OFFSET_MINUTES` | `420` | UTC+07:00 | 0.1 |
| type `Moment` | `{ jdn, minute }` | | 0.1 |

## สมผุส

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `positions` | `(at: Moment \| YMD) => Record<Body, Position>` | สิบดวง วันที่อย่างเดียว = 24:00 น. | 0.1 |
| `position` | `(arcmin: number) => Position` | ลิปดา → ราศี องศา ลิปดา (วนรอบให้) | 0.1 |
| `longitude` | `(body, m) => number` | ลิปดาของดวงหนึ่ง | 0.1 |
| `sunLongitude` / `moonLongitude` / `rahuLongitude` / `ketuLongitude` | `(m) => number` | | 0.1 |
| `planetLongitude` | `(planet: ClassicalPlanet, m) => number` | อังคาร พุธ พฤหัสบดี ศุกร์ เสาร์ มฤตยู | 0.1 |
| `BODIES` | `Body[]` | สิบดวงตามลำดับไทย | 0.1 |
| `BODY_NUMBER` | `Record<Body, number>` | ๑ … ๙, มฤตยู ๐ | 0.1 |
| `BODY_TH` | `Record<Body, string>` | ชื่อไทย | 0.1 |
| `SIGN_TH` | `string[12]` | ชื่อราศี | 0.1 |
| types | `Body`, `ClassicalPlanet`, `Position` | | 0.1 |

### ตัวนับภายในของสูตร

| ชื่อ | signature / ค่า | ตั้งแต่ |
|---|---|---|
| `totalKammacaphon` | `(m) => number` | 0.1 |
| `meanSunRaw` | `(K) => number` | 0.1 |
| `solarAccumulation` | `(K) => number` | 0.1 |
| `SUN_EQUATION` / `MOON_EQUATION` | ฉายาต่อ 15° | 0.1 |
| `PLANET_SHADOW` | ฉายาดาวเคราะห์ 0°/30°/60°/90° | 0.1 |

## ย้ายราศีและดาวพักร์

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `signChanges` | `(date, bodies = BODIES) => SignChange[]` | ทุกการข้ามขอบราศีในวันเดียว ทีละนาที | 0.1 |
| `ingresses` | `(bodies, from, to, options?) => Ingress[]` | ทั้งช่วง รวมการข้ามไปกลับ | 0.1.1 |
| `settleIngresses` | `(events, settle) => Ingress[]` | ตัวรวมการข้ามไปกลับ | 0.1.1 |
| `retrogrades` | `(bodies, from, to, options?) => Retrograde[]` | ช่วงพักร์ที่ซ้อนทับช่วง | 0.1.2 |
| `isRetrograde` | `(body, date, options?) => boolean` | | 0.1.2 |
| `RETROGRADE_BODIES` | หกดวง | | 0.1.2 |
| `DEFAULT_MAX_DAYS` | `3660` | เพดานช่วงวันค่าเริ่มต้น | 0.1.3 |
| `MAX_SETTLE_MINUTES` | `43200` | `settleMinutes` สูงสุด (30 วัน) | 0.2.0 |
| types | `SignChange`, `Ingress`, `IngressOptions`, `Retrograde`, `RetrogradeOptions`, `RetrogradeBody` | | 0.1.x |

## ลัคนาและอาทิตย์ขึ้น

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `ascendant` | `(input: AscendantInput) => number` | ลัคนาเป็นลิปดา | 0.1 (`sun` 0.2.0) |
| `ascendantFromSun` | `(sunArcmin, minutesAfterSunrise, table?) => number` | ลัคนาจากสมผุสอาทิตย์ (ไม่ปัด) | 0.1 |
| `risingSchedule` | `(at, sunrise = 360, table?, sun = 'sunrise') => RisingStart[]` | เวลาเริ่มขึ้นของแต่ละราศี | 0.1 (`sun` 0.2.2) |
| `RISING_SAMANYA` | `number[12]` | อันโตนาทีสามัญ (นาที) | 0.1 |
| `MAHANATI_MINUTES` | `24` | | 0.1 |
| `sunriseMinute` | `(date, lat, lon) => number \| null` | อาทิตย์ขึ้น นาทีปฏิทินโหร | 0.2.0 |
| `provinceSunrise` | `(code, date) => number` | อาทิตย์ขึ้นที่ศาลากลางจังหวัด | 0.2.0 |
| `provinceByCode` | `(code) => ThaiProvince` | | 0.2.0 |
| `THAI_PROVINCES` | `ThaiProvince[77]` | `{ code, th, en, lat, lon }` | 0.2.0 |
| types | `AscendantInput`, `AscendantSun`, `RisingStart`, `ThaiProvince` | | 0.1 / 0.2.0 |

## วันเกิด ดวงกำเนิด ทักษา

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `birthWeekday` | `(date, hour?, minute = 0, dayStart = 360) => BirthWeekday` | วันเกิดทางโหราศาสตร์ | 0.1 |
| `weekday` | `(date) => Weekday` | 0 = อาทิตย์ | 0.1 |
| `natalChart` | `(input: NatalChartInput) => NatalChart` | ลัคนาและสิบดวงพร้อมภพ นักษัตร นวางศ์ ตรียางศ์ | 0.2.0 |
| `house` | `(l, asc) => number` | ภพ 1–12 | 0.2.0 |
| `nakshatra` | `(l) => Nakshatra` | นักษัตร บาท ฤกษ์ | 0.2.0 |
| `navamsa` / `drekkana` | `(l) => DivisionalSign` | นวางศ์ / ตรียางศ์ | 0.2.0 |
| `HOUSE_TH` | ตนุ … วินาศ | | 0.2.0 |
| `NAKSHATRA_TH` | 27 ชื่อ | | 0.2.0 |
| `REUK_GROUPS` / `REUK_TH` | ฤกษ์ 9 หมู่ | | 0.2.0 |
| `birthTaksa` | `(date, hour?, minute = 0) => BirthTaksa` | ทักษาจากวันเกิด | 0.2.0 |
| `taksa` | `(birthPlanet) => Record<TaksaPlace, DayPlanet>` | | 0.2.0 |
| `taksaPlace` | `(birthPlanet, planet) => TaksaPlace` | | 0.2.0 |
| `TAKSA_ORDER` / `TAKSA_PLACES` | | | 0.2.0 |
| `taksaTransitYear` | `(birthPlanet, age) => TaksaTransitYear` | ทักษาจรประจำปีจากอายุย่าง (นับผ่านภูมิกลาง) | 0.2.2 |
| `runningAge` | `(birth, on) => number` | อายุย่าง | 0.2.2 |
| `TAKSA_TRANSIT_RING` | `[1, 9, 2, 3, 4, 7, 5, 8, 6]` | วงนับทักษาจร (9 = ภูมิกลาง) | 0.2.2 |
| `solarReturn` | `(birth, year) => SolarReturn` | ดวงประจำปี: เวลาที่อาทิตย์กลับองศาเดิม และวันของดวง | 0.2.2 |
| `anuTaksaYear` | `(birth, year) => AnuTaksaYear` | อนุทักษา 8 ช่วงตามองศาที่อาทิตย์เดิน | 0.2.2 |
| `MAHA_TAKSA_YEARS` | `{1: 6, 2: 15, 3: 8, 4: 17, 5: 19, 6: 21, 7: 10, 8: 12}` | กำลังมหาทักษา (ปี) | 0.2.2 |
| `mahaTaksa` | `(birthPlanet, birthDate, on) => MahaTaksaNow` | ดาวเสวยและดาวแทรก ณ วันหนึ่ง | 0.2.2 |
| `mahaTaksaRound` | `(birthPlanet) => { lord, sub, start, end }[64]` | 64 ช่วงของรอบ 108 ปี (วันนับจากเกิด) | 0.2.2 |
| `taksaAge` | `(days) => TaksaAge` | วัน → ปี เดือน วัน (ปีละ 360 วัน) | 0.2.2 |
| `MAHA_TAKSA_YEAR_DAYS` | `360` | | 0.2.2 |
| `houseDirections` | `(chart) => HouseDirection[12]` | ทิศของแต่ละภพ: ทิศของราศีที่เจ้าเรือนสถิต | 0.2.2 |
| `SIGN_DIRECTIONS` / `DIRECTIONS` / `DIRECTION_TH` | | ทิศประจำราศี · ทิศทั้งแปด | 0.2.2 |
| `housesRuledBy` | `(chart, body) => { house, coLord }[]` | ภพที่ดาวเป็นเจ้าเรือน (ราหู: กุมภ์ `coLord`) | 0.2.2 |
| `transitHighlights` | `(chart, from, to, bodies?) => TransitHighlight[]` | วันที่ดาวจรกุม/เล็งดวงเดิมให้ผล (อาทิตย์ส่องแสง ±4 วัน) | 0.2.2 |
| `HIGHLIGHT_BODIES` / `HIGHLIGHT_WINDOW_DAYS` | `['jupiter', 'saturn', 'rahu', 'ketu', 'mars']` / `4` | | 0.2.2 |
| types | `BirthWeekday`, `Weekday`, `DayPlanet`, `NatalChart`, `NatalChartInput`, `ChartPoint`, `DivisionalSign`, `Nakshatra`, `ReukGroup`, `BirthTaksa`, `TaksaPlace`, `TaksaTransitYear`, `SolarReturn`, `AnuTaksaYear`, `AnuTaksaPeriod`, `TaksaAge`, `MahaTaksaSpan`, `MahaTaksaNow`, `Direction`, `HouseDirection`, `TransitHit`, `TransitHighlight` | | 0.1 / 0.2.0 / 0.2.2 |

## ฤกษ์ตามตำรา

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `thaiDayRules` | `(date) => ThaiDayRules` | กาลโยค ดิถี วันห้าม อัคนิโรธ เรียงหมอน | 0.2.0 |
| `kalayok` | `(cs) => Record<KalaKey, Weekday>` | | 0.2.0 |
| `csOfDay` | `(date) => number` | จ.ศ. ที่เปลี่ยนตอนเถลิงศก | 0.2.0 |
| `isRiangmon` | `(waxing, kham) => boolean` | | 0.2.0 |
| `moonNakshatras` | `(date) => NakshatraSpan[]` | ฤกษ์บนตลอดวัน | 0.2.0 |
| `moonTithis` | `(date) => TithiSpan[]` | ดิถีเพียรตลอดวัน | 0.2.3 |
| `eraDay` | `(date) => EraDay` | อัตตาประสงค์ของวัน (หรคุณ สุรทิน กัมมัชพล อุจจพล อวมาน มาสเกณฑ์ ดิถี วาร) | 0.2.3 |
| `KALA_TH`, `GOOD_DITHI`, `BAD_DITHI` | ตาราง | | 0.2.0 |
| types | `ThaiDayRules`, `Ban`, `BanKey`, `KalaKey`, `GoodDithi`, `NakshatraSpan` | | 0.2.0 |

## มาตรฐานดาวและความสัมพันธ์

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `dignities` | `(body, sign) => DignityKey[]` | มาตรฐานของดาวในราศี | 0.2.1 |
| `dignityPlanet` | `(body) => DayPlanet \| null` | เลขดาว 1–8 (เกตุ มฤตยู = null) | 0.2.1 |
| `signRuler` | `(sign) => DayPlanet` | เจ้าเรือน (กุมภ์ = 7) | 0.2.1 |
| `DIGNITIES`, `DIGNITY_KEYS`, `DIGNITY_TH`, `SIGN_RULERS` | ตาราง | | 0.2.1 |
| `aspect` | `(fromSign, toSign) => AspectKind \| null` | กุม เล็ง โยค ตรีโกณ | 0.2.1 |
| `signCount` | `(from, to) => number` | นับราศีแบบรวมต้น | 0.2.1 |
| `chartAspects` | `(chart) => ChartAspect[]` | กระแสทั้งดวง ทิศละรายการ | 0.2.1 |
| `planetPair` | `(a, b) => PairKind[]` | คู่มิตร ศัตรู ธาตุ สมพล | 0.2.1 |
| `planetBody` | `(p: DayPlanet) => Body` | | 0.2.1 |
| `houseLord` | `(chart, house) => DayPlanet` | | 0.2.1 |
| `tanusesh` | `(chart) => DayPlanet` | | 0.2.1 |
| `ASPECT_TH`, `ASPECT_STRENGTH`, `SPECIAL_ASPECTS`, `PLANET_PAIRS`, `PAIR_TH`, `BENEFICS`, `MALEFICS` | ตาราง | | 0.2.1 |
| types | `DignityKey`, `AspectKind`, `ChartAspect`, `ChartPointName`, `PairKind` | | 0.2.1 |

## ดวงราศีจักร

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `rasiChartSvg` | `(chart, options?) => string` | SVG ดวงราศีจักร | 0.2.1 |
| `readRasiWatermark` | `(svg: string) => string \| null` | อ่านลายน้ำใน `<metadata>` | 0.2.1 |
| `RASI_CHART_COLORS` | สีเริ่มต้น | | 0.2.1 (`canvas` 0.2.4) |
| types | `RasiChartOptions`, `RasiChartColors` | | 0.2.1 |

## ช่วงที่ตรวจแล้ว

| ชื่อ | ค่า | ตั้งแต่ |
|---|---|---|
| `VALIDATED_RANGES` | `{ positions: { fromBe: 2300, toBe: 2700 }, lunarCalendar: { fromBe: 2539, toBe: 2574 } }` | 0.1.3 |

## `suriyayatra/tools`

| ชื่อ | signature / ค่า | คำอธิบาย | ตั้งแต่ |
|---|---|---|---|
| `getTools` | `() => readonly ToolDefinition[]` | ทุกเครื่องมือพร้อม JSON Schema | 0.2.0 |
| `getTool` | `(name) => ToolDefinition \| undefined` | | 0.2.0 |
| `executeTool` | `(name, args) => ToolResult` | รันเครื่องมือ ไม่ throw | 0.2.0 |
| `TOOL_LIMITS` | `{ holyDays: 400, signChanges: 366, retrogrades: 3660 }` | | 0.2.0 |
| `TOOL_PROTOCOL_VERSION` | `1` | เวอร์ชันของ envelope และ schema | 0.2.0 |
| types | `ToolDefinition`, `ToolResult`, `ToolErrorCode`, `JsonSchema` | | 0.2.0 |

รายชื่อเครื่องมือและรูปแบบข้อมูลอยู่ใน[บท 9](09-tools-cli.md) ดู schema เต็มได้ด้วย `npx suriyayatra schema <tool>`
