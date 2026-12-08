# 5. อาทิตย์ขึ้น ลัคนา วันเกิด ดวงกำเนิด และทักษา

## เส้นทางจากข้อมูลเกิดถึงดวงกำเนิด

```
วันเกิด + เวลาเกิด (เวลาไทย) ──fromThaiTime──▶ Moment
จังหวัดเกิด (หรือ lat/lon) ──provinceSunrise / sunriseMinute──▶ เวลาอาทิตย์ขึ้น
                                     │
              natalChart({ at, sunrise, sun? }) ──▶ ลัคนา + ดาวสิบดวง (ภพ นักษัตร นวางศ์ ตรียางศ์)
วันเกิด + เวลา ──birthTaksa──▶ ทักษา (ไม่ต้องใช้สมผุส)
```

ตัวอย่างเต็ม:

```ts
import { natalChart, fromThaiTime, provinceSunrise } from 'suriyayatra';

const date = { year: 1961, month: 4, day: 2 };
const chart = natalChart({
  at: fromThaiTime(date, 16, 30),       // เกิด 16:30 น. เวลาไทย
  sunrise: provinceSunrise(10, date),   // อาทิตย์ขึ้นจริงที่กรุงเทพฯ (รหัสจังหวัด 10)
});

chart.ascendant.signTh; // → 'กันย์'
chart.bodies.sun; // ⊇ { signTh: 'มีน', degree: 19, house: 7, nakshatra: { th: 'เรวตี', quarter: 1, reuk: 'samano' } }
```

## เวลาอาทิตย์ขึ้น

ลัคนาแบบอันโตนาทีนับจากเวลาอาทิตย์ขึ้น ใส่เวลาอาทิตย์ขึ้นจริงของสถานที่เกิดได้สองทาง:

```ts
import { provinceSunrise, sunriseMinute, provinceByCode, THAI_PROVINCES } from 'suriyayatra';

const day = { year: 2026, month: 11, day: 24 };

provinceSunrise(10, day); // → 363.7020406572241 — กรุงเทพฯ: 06:03:42 ปฏิทินโหร = 06:21:42 เวลาไทย
provinceSunrise(50, day) > provinceSunrise(34, day); // → true — เชียงใหม่ขึ้นช้ากว่าอุบลฯ
sunriseMinute(day, 13.7279, 100.5241); // → 363.7020406572241 — พิกัดเดียวกับกรุงเทพฯ
sunriseMinute({ year: 2026, month: 12, day: 21 }, 80, 0); // → null — ขั้วโลกช่วงกลางคืนยาว ไม่มีอาทิตย์ขึ้น

provinceByCode(34); // → { code: 34, th: 'อุบลราชธานี', en: 'Ubon Ratchathani', lat: 15.2287, lon: 104.8564 }
THAI_PROVINCES.length; // → 77
```

- ค่าที่คืนเป็น**นาทีหลังเที่ยงคืนบนนาฬิกาปฏิทินโหร มีทศนิยม** ใส่เข้า `ascendant` / `natalChart` ได้ตรง ๆ
- `sunriseMinute(date, lat, lon)`: ละติจูดเหนือและลองจิจูดตะวันออกเป็นบวก ใช้สมการของ NOAA (ตาม Meeus) วัดขอบบนของดวงอาทิตย์ที่ขอบฟ้าระดับน้ำทะเลพร้อมการหักเหมาตรฐาน ไม่คิดภูเขา ความสูง หรือสภาพอากาศ ต่างจาก Astronomy Engine ไม่เกิน 0.07 นาทีสำหรับ 77 จังหวัด ค.ศ. 1850–2200 คืน `null` เมื่อวันนั้นไม่มีอาทิตย์ขึ้น
- `provinceSunrise(code, date)` ใช้พิกัดศาลากลางจังหวัด รหัสจังหวัดเป็นรหัสทางการ (กรุงเทพฯ = 10) รหัสที่ไม่รู้จัก throw `RangeError`
- `THAI_PROVINCES` เรียงตามตัวอักษรไทย แต่ละรายการมี `code`, `th`, `en`, `lat`, `lon` ใช้ทำ dropdown เลือกจังหวัดได้

## ลัคนา: `ascendant`

```ts
import { ascendant, fromThaiTime, position } from 'suriyayatra';

const at = fromThaiTime({ year: 1984, month: 11, day: 15 }, 11, 30);
ascendant({ at }); // → 17218 — ลิปดา (ค่าเริ่มต้น: อาทิตย์ขึ้น 06:00 น. ปฏิทินโหร)
position(ascendant({ at })).signTh; // → 'มกร'
ascendant({ at, sun: 'birth' }); // → 17246
```

| ตัวเลือก | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `at` | (ต้องมี) | เวลาเกิดเป็น `Moment` |
| `sunrise` | 360 (06:00 น. ปฏิทินโหร) | เวลาอาทิตย์ขึ้นบนนาฬิกาเดียวกัน มีทศนิยมได้ (0–1439.99) ค่าเริ่มต้นคือ**ลัคนาสามัญ** ที่ถือว่าอาทิตย์ขึ้น 06:00 ทุกวัน |
| `sun` | `'sunrise'` | นับอันโตนาทีจากอาทิตย์ตัวไหน (ดูด้านล่าง) |
| `table` | `RISING_SAMANYA` | ตารางอันโตนาที 12 ราศี หน่วยนาที ใส่ตารางของละติจูดอื่นได้ |

**สองวิธีของตำรา (`sun`)**

- `'sunrise'` (ค่าเริ่มต้น) — **อันโตนาทีสามัญ สมผุสอาทิตย์อุทัย** ใช้สมผุสอาทิตย์ ณ เวลาอาทิตย์ขึ้นของวันนั้น ลัคนาจะกระโดดราว 1° (การเดินของอาทิตย์ในหนึ่งวัน) ทุกครั้งที่อาทิตย์ขึ้น
- `'birth'` — ใช้สมผุสอาทิตย์ ณ เวลาเกิด ลัคนาต่อเนื่องไม่กระโดด

สองแบบเท่ากันตอนอาทิตย์ขึ้น และห่างกันได้เกือบ 1° ก่อนรุ่งเช้าถัดไป ใกล้รอยต่อราศีจึงอาจได้คนละราศี แอปควรเลือกแบบหนึ่งแล้วบอกผู้ใช้ให้ชัด

**เกิดก่อนอาทิตย์ขึ้น** ลัคนายังนับจากอาทิตย์ขึ้นของวันก่อน (ฟังก์ชันจัดการให้เอง)

### ตารางอันโตนาทีและเวลาเริ่มขึ้นของแต่ละราศี

```ts
import { RISING_SAMANYA, MAHANATI_MINUTES, risingSchedule, ascendantFromSun, endOfDay, provinceSunrise, clock, SIGN_TH } from 'suriyayatra';

RISING_SAMANYA; // → [120,96,72,120,144,168,168,144,120,72,96,120] — นาทีต่อราศี เมษ … มีน (รวม 1440)
MAHANATI_MINUTES; // → 24 — หนึ่งมหานาที (นาฬิกา)

// เวลาที่แต่ละราศีเริ่มขึ้นในวันหนึ่ง (จักรราศีวิภาค) เริ่มจากราศีของอาทิตย์
const day = { year: 1984, month: 11, day: 15 };
const rs = risingSchedule(endOfDay(day), provinceSunrise(10, day));
rs.slice(0, 3).map((r) => [SIGN_TH[r.sign], clock(r.start)]); // → [['ตุลย์','03:19'],['พิจิก','06:07'],['ธนู','08:31']]

// ลัคนาจากสมผุสอาทิตย์และจำนวนนาทีหลังอาทิตย์ขึ้น (ไม่ปัดเศษ)
ascendantFromSun(13479, 0); // → 13479 — ตอนอาทิตย์ขึ้น ลัคนาอยู่ที่อาทิตย์
```

`risingSchedule(at, sunrise?, table?, sun?)` ใช้วันของ `at` (ไม่ใช้นาที) ราศีของอาทิตย์เริ่มขึ้นก่อนอาทิตย์ขึ้น เวลาเป็นนาฬิกาปฏิทินโหร · `sun` ใช้ความหมายเดียวกับ `ascendant`: `'sunrise'` (ค่าเริ่มต้น) นับจากอาทิตย์ตอนอาทิตย์ขึ้น · `'birth'` ให้อาทิตย์เดินไปตามเวลา แต่ละ `start` คือนาทีแรกที่ `ascendant({ at, sunrise, sun: 'birth' })` อยู่ในราศีนั้น ต่างจากแบบ `'sunrise'` ไม่กี่นาที

- แบบ `'birth'` ต้องใช้ตารางที่รวมได้ 1440 นาที (หนึ่งวัน) เหมือน `RISING_SAMANYA` ตารางอื่นจะได้ `RangeError` เพราะเวลาก่อนอาทิตย์ขึ้นจะไม่ตรงกับ `ascendant` · แบบ `'sunrise'` รับตารางอื่นได้
- `start` เป็นนาทีของวัน 0–1439 ไม่มีวันที่ติดมา ทั้ง 12 ราศีไล่ต่อกันครบหนึ่งรอบนับจากราศีของอาทิตย์ ราศีท้าย ๆ ที่เริ่มหลังเที่ยงคืนจึงเป็นเวลาของวันถัดไป เช่น 15 พ.ย. 2527 กันย์เริ่ม 00:27 ของวันที่ 16 · ถ้าต้องใช้วันที่ ให้ถือว่าตั้งแต่ตัวที่เวลาน้อยกว่าตัวก่อนหน้าเป็นวันถัดไป

```ts
import { risingSchedule, endOfDay, provinceSunrise, clock, SIGN_TH } from 'suriyayatra';

const day = { year: 1984, month: 11, day: 15 };
const late = risingSchedule(endOfDay(day), provinceSunrise(10, day), undefined, 'birth');
late.slice(0, 3).map((r) => [SIGN_TH[r.sign], clock(r.start)]); // → [['ตุลย์','03:20'],['พิจิก','06:07'],['ธนู','08:31']]
```

## วันเกิดทางโหราศาสตร์: `birthWeekday`

วันทางโหราศาสตร์เริ่มที่ 06:00 น. เกิดก่อน 06:00 นับเป็นวันก่อน และพุธตั้งแต่ 18:00 ถึง 06:00 ของวันถัดไปเป็น**พุธกลางคืน** (ราหู ๘)

```ts
import { birthWeekday, weekday } from 'suriyayatra';

birthWeekday({ year: 2026, month: 11, day: 18 }, 19, 0); // → { index: 7, dayTh: 'พุธกลางคืน', planet: 8, planetTh: 'ราหู', previousDay: false }
birthWeekday({ year: 2026, month: 11, day: 19 }, 5, 0); // → { index: 7, dayTh: 'พุธกลางคืน', planet: 8, planetTh: 'ราหู', previousDay: true } — พฤหัส 05:00 ยังเป็นคืนวันพุธ
birthWeekday({ year: 2026, month: 11, day: 24 }); // → { index: 2, dayTh: 'อังคาร', planet: 3, planetTh: 'อังคาร', previousDay: false } — ไม่ใส่เวลา ใช้วันตามปฏิทิน

// เปลี่ยนเวลาเริ่มวันได้ (นาทีหลังเที่ยงคืน)
birthWeekday({ year: 2026, month: 11, day: 24 }, 5, 30, 300).dayTh; // → 'อังคาร'

weekday({ year: 2026, month: 11, day: 24 }); // → 2 — 0 = อาทิตย์ … 6 = เสาร์
```

- เวลาเป็น**เวลาประเทศไทย** (ไม่ใช่นาฬิกาปฏิทินโหร) รับ 00:00–23:59
- `index`: 0 อาทิตย์ … 6 เสาร์, 7 พุธกลางคืน · `planet`: 1 อาทิตย์ … 7 เสาร์, 8 ราหู

## ดวงกำเนิด: `natalChart`

`natalChart({ at, sunrise?, sun?, table? })` รับตัวเลือกเดียวกับ `ascendant` คืน:

```ts no-run
interface NatalChart {
  ascendant: ChartPoint;
  bodies: Record<Body, ChartPoint>;
}
interface ChartPoint extends Position {   // longitude, sign, signTh, degree, minute
  house: number;                          // ภพ 1–12 นับจากราศีลัคนา
  nakshatra: { index: number; th: string; quarter: number; reuk: ReukGroup };
  navamsa: { part: number; sign: number };  // นวางศ์
  drekkana: { part: number; sign: number }; // ตรียางศ์
}
```

```ts
import { natalChart, fromThaiTime, HOUSE_TH } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
chart.ascendant; // → { longitude: 9162, sign: 5, signTh: 'กันย์', degree: 2, minute: 42, house: 1, nakshatra: { index: 12, th: 'อุตตรผลคุนี', quarter: 2, reuk: 'choro' }, navamsa: { part: 1, sign: 9 }, drekkana: { part: 1, sign: 5 } }
chart.bodies.moon.house; // → 2
HOUSE_TH[chart.bodies.moon.house - 1]; // → 'กดุมภะ'
```

### ส่วนประกอบที่ใช้แยกได้

ทุกตัวรับลิปดา:

```ts
import { house, nakshatra, navamsa, drekkana, NAKSHATRA_TH, REUK_TH } from 'suriyayatra';

house(13479, 0); // → 8 — ดาวที่พิจิก ลัคนาเมษ อยู่ภพ 8
nakshatra(13479); // → { index: 17, th: 'อนุราธะ', quarter: 4, reuk: 'racha' }
REUK_TH[nakshatra(13479).reuk]; // → 'ราชาฤกษ์'
navamsa(13479); // → { part: 5, sign: 7 }
drekkana(13479); // → { part: 2, sign: 11 }
NAKSHATRA_TH.length; // → 27
```

| ฟังก์ชัน | กฎ |
|---|---|
| `house(l, asc)` | นับราศีเต็มจากราศีลัคนา (whole sign) ลัคนาเองเป็นภพ 1 ชื่อภพใน `HOUSE_TH`: ตนุ กดุมภะ สหัชชะ พันธุ ปุตตะ อริ ปัตนิ มรณะ ศุภะ กัมมะ ลาภะ วินาศ |
| `nakshatra(l)` | 27 นักษัตร ช่องละ 13°20′ เริ่มที่ 0° เมษ บาท 1–4 ช่องละ 3°20′ ฤกษ์ 9 หมู่วนตามลำดับ (นักษัตรที่ n อยู่หมู่ (n−1) mod 9) |
| `navamsa(l)` | แบ่งราศีเป็น 9 ส่วน ส่วนละ 3°20′ `sign` คือราศีที่ส่วนนั้นตกไป |
| `drekkana(l)` | แบ่งราศีเป็น 3 ส่วน ส่วนละ 10° ไปราศีตัวเอง ราศีที่ 5 และราศีที่ 9 |

`NAKSHATRA_TH` ใช้การสะกดที่พบบ่อยหนึ่งแบบต่อนักษัตร ตำราต่างเล่มสะกดต่างกัน ใช้ `index` ในตรรกะของโปรแกรม ใช้ชื่อเฉพาะตอนแสดง

`REUK_GROUPS` เรียงตามลำดับหมู่: ทลิทโท มหัทธโน โจโร ภูมิปาโล เทศาตรี เทวี เพชฌฆาต ราชา สมโณ

## ทักษา

ทักษานับดาวแปดดวงตามลำดับ อาทิตย์ จันทร์ อังคาร พุธ เสาร์ พฤหัสบดี ราหู ศุกร์ (`TAKSA_ORDER` = ๑ ๒ ๓ ๔ ๗ ๕ ๘ ๖) เริ่มจากดาวประจำวันเกิดลงในแปดภูมิ บริวาร อายุ เดช ศรี มูละ อุตสาหะ มนตรี กาลกิณี (`TAKSA_PLACES`)

```ts
import { birthTaksa, taksa, taksaPlace } from 'suriyayatra';

// เกิดวันพุธ 20:00 น. = พุธกลางคืน (ราหู)
birthTaksa({ year: 2026, month: 11, day: 25 }, 20, 0); // → { planet: 8, dayTh: 'พุธกลางคืน', places: { บริวาร: 8, อายุ: 6, เดช: 1, ศรี: 2, มูละ: 3, อุตสาหะ: 4, มนตรี: 7, กาลกิณี: 5 } }

// ไม่ใส่เวลา ใช้วันตามปฏิทิน
birthTaksa({ year: 2026, month: 11, day: 25 }).dayTh; // → 'พุธ'

taksa(1).ศรี; // → 4 — เกิดวันอาทิตย์ ศรีคือพุธ
taksaPlace(1, 3); // → 'เดช' — เกิดวันอาทิตย์ อังคารอยู่ภูมิเดช
```

- ทักษาใช้แค่วันเกิด ไม่ต้องคำนวณสมผุส
- เลขดาว: 1 อาทิตย์ 2 จันทร์ 3 อังคาร 4 พุธ 5 พฤหัสบดี 6 ศุกร์ 7 เสาร์ 8 ราหู
- สีประจำภูมิ (เช่นสีกาลกิณีที่ควรเลี่ยง) ไม่อยู่ในแพ็กเกจ เพราะตำราให้ไว้ต่างกัน แอปควรมีตารางสีของตัวเองแล้วอ้างตำราที่ใช้

### ทักษาจรประจำปี

ทุกปีของอายุ ทักษาจะย้ายบริวารไปตาม**อายุย่าง** (ครบวันเกิดแล้วนับปีถัดไป): เอาอายุย่างหาร 9 เศษเท่าไรนับจากดาววันเกิดไปเท่านั้นช่อง เวียน 9 ช่องตาม `TAKSA_TRANSIT_RING` คือแปดดาวกับ**ภูมิกลาง** (9) ที่อยู่ถัดจากอาทิตย์ก่อนถึงจันทร์ เศษ 0 นับเป็น 9 และถ้านับไปตกภูมิกลาง ให้พฤหัสบดีเป็นบริวาร (ตำราพื้นฐาน หน้า 28–29 · โคลวิถี หน้า 82–83 — วิธีเดียวกับที่ myhora เรียก "นับอายุจรตากลาง")

```ts
import { runningAge, taksaTransitYear } from 'suriyayatra';

// เกิดวันพฤหัสบดี 15 พ.ย. 2527 · วันที่ 2 ธ.ค. 2569 อายุย่าง 43
runningAge({ year: 1984, month: 11, day: 15 }, { year: 2026, month: 12, day: 2 }); // → 43
taksaTransitYear(5, 43); // → { age: 43, count: 7, landed: 3, planet: 3, places: { บริวาร: 3, อายุ: 4, เดช: 7, ศรี: 5, มูละ: 8, อุตสาหะ: 6, มนตรี: 1, กาลกิณี: 2 } }

// นับไปตกภูมิกลาง → พฤหัสบดีเป็นบริวาร
taksaTransitYear(1, 2).planet; // → 5
```

- `runningAge(birth, on)` = ปีที่ครบแล้ว + 1 · วันเกิดเป็นวันแรกของปีใหม่
- `taksaTransitYear(birthPlanet, age)` รับดาววันเกิด 1–8 (ใช้ `birthWeekday` หรือ `birthTaksa(...).planet` ให้พุธกลางคืนเป็นราหู) และอายุย่าง 1–200

### ดวงประจำปีและอนุทักษา

**ดวงประจำปี** ผูก ณ เวลาที่อาทิตย์กลับมาที่องศาลิปดาตอนเกิด ผูกด้วยอายุเต็ม ใช้ดูปีอายุย่างถัดไป (โคลวิถี หน้า 95–98) วันของดวงประจำปีใช้หาทักษาประจำปีอีกวิธีหนึ่ง และเป็นดาวตั้งต้นของอนุทักษา

**อนุทักษา** แบ่งปีนั้นเป็น 8 ช่วงตามลำดับทักษา เริ่มจากดาววันของดวงประจำปี แต่ละช่วงยาวเท่ากับที่อาทิตย์เดิน 360° × กำลังมหาทักษา ÷ 108 (อาทิตย์ 20° จันทร์ 50° อังคาร 26°40′ พุธ 56°40′ เสาร์ 33°20′ พฤหัสบดี 63°20′ ราหู 40° ศุกร์ 70°) รวมครบ 360° ช่วงสุดท้ายจึงจบที่ดวงประจำปีถัดไปพอดี ตำราพิมพ์เป็นจำนวนวันที่ปัดแล้ว (20, 50, 26 … 70 รวม 358) แพ็กเกจใช้องศาตามที่ตำราเขียน

```ts
import { anuTaksaYear, fromThaiTime, solarReturn, toThaiClock, MAHA_TAKSA_YEARS } from 'suriyayatra';

const birth = fromThaiTime({ year: 1997, month: 8, day: 26 }, 8, 30); // เกิด 26 ส.ค. 2540 08:30 น.
const sr = solarReturn(birth, 2026);
sr.thai; // → { date: { year: 2026, month: 8, day: 26 }, time: '20:15', minute: 1215 }
sr.day.dayTh; // → 'พุธกลางคืน' — หลัง 18:00 วันพุธ จึงเป็นราหู

const year = anuTaksaYear(birth, 2026);
year.periods.map((p) => [p.planet, toThaiClock(p.end).time]); // → [[8,'23:30'],[6,'12:33'],[1,'02:08'],[2,'03:08'],[3,'16:05'],[4,'15:15'],[7,'13:34'],[5,'02:28']]
MAHA_TAKSA_YEARS[1]; // → 6
```

- `solarReturn(birth, year)` คืน `at` (นาทีเต็มแรกที่อาทิตย์ถึงองศาเดิม นาฬิกาปฏิทินโหร) `thai` (เวลาไทย) `sunLongitude` และ `day` (แบบ `birthWeekday`)
- `anuTaksaYear(birth, year)` คืน `from` `to` (ดวงประจำปีปีนี้และปีหน้า) และ `periods` 8 ช่วง แต่ละช่วงมี `planet` `degrees` `start` `end` (`end` = `start` ของช่วงถัดไป)
- เรื่องของแต่ละช่วงคือภพที่ดาวนั้นเป็นเจ้าเรือนในดวงเกิด หาได้ด้วย `housesRuledBy(chart, body)` (ราหูได้ภพที่ตกราศีกุมภ์ในฐานะเจ้าเรือนร่วม) แพ็กเกจไม่ได้ใส่ข้อความ

### มหาทักษา

ดาวแปดดวงผลัดกันเสวยอายุตามลำดับทักษา เริ่มจากดาววันเกิด แต่ละดวงเสวยเท่ากำลังของตน (`MAHA_TAKSA_YEARS` รวม 108 ปี) ระหว่างที่ดาวหนึ่งเสวย ดาวทั้งแปดเข้าแทรกตามลำดับเดียวกัน เริ่มจากดาวเสวยเอง ช่วงแทรกยาว ปีเสวย × ปีแทรก ÷ 108 ปี ปีในที่นี้คือ 12 เดือน เดือนละ 30 วัน (`MAHA_TAKSA_YEAR_DAYS` = 360) ตามตารางสำเร็จรูปในโคลวิถี หน้า 88–92

```ts
import { mahaTaksa, mahaTaksaRound, taksaAge } from 'suriyayatra';

// ตารางคนเกิดวันอาทิตย์: แถวแรก "อ ๔" (4 เดือน) แถวสอง "จ ๑.๒" (1 ปี 2 เดือน) — อายุเมื่อดาวแทรกนั้นสิ้นสุด
mahaTaksaRound(1).slice(0, 2).map((r) => taksaAge(r.end)); // → [{ years: 0, months: 4, days: 0 }, { years: 1, months: 2, days: 0 }]

// เกิดวันอังคาร 26 ส.ค. 2540 · วันที่ 8 ธ.ค. 2569
const now = mahaTaksa(3, { year: 1997, month: 8, day: 26 }, { year: 2026, month: 12, day: 8 });
now.lord; // ⊇ { planet: 7, start: { year: 2022, month: 8, day: 26 }, end: { year: 2032, month: 8, day: 26 } }
now.sub; // ⊇ { planet: 6, start: { year: 2026, month: 6, day: 11 }, end: { year: 2028, month: 5, day: 22 } }
```

- `mahaTaksaRound(birthPlanet)` คืน 64 ช่วงของรอบ 108 ปี เป็นจำนวนวันนับจากเกิด (`start` `end`) พร้อม `lord` (ดาวเสวย) และ `sub` (ดาวแทรก)
- `mahaTaksa(birthPlanet, birthDate, on)` คืน `lord` และ `sub` แต่ละตัวมี `planet` `startAge` `endAge` (ปี เดือน วัน) และ `start` `end` เป็นวันที่ ส่วน `cycle` เป็น 0 ใน 108 ปีแรก
- วันที่ได้จากวันเกิดบวกปีและเดือนตามปฏิทิน (วันที่ของเดือนคงเดิม) แล้วบวกวัน ตารางในตำราปัดวันต่างกันได้ ±1
- `taksaAge(days)` แปลงจำนวนวันเป็นปี เดือน วัน แบบปีละ 360 วัน

### ทิศของแต่ละภพ

ทิศของเรื่องใดให้ดูราศีที่เจ้าเรือนของเรื่องนั้นสถิต แล้วใช้ทิศของราศีนั้น ใช้ได้ทั้งดวงเดิมและดวงจร (โคลวิถี หน้า 11–12) ทิศประจำราศีอยู่ใน `SIGN_DIRECTIONS`: เมษ บูรพา · พฤษภ เมถุน อีสาน · กรกฎ อุดร · สิงห์ กันย์ พายัพ · ตุลย์ ปัจจิม · พิจิก ธนู หรดี · มังกร ทักษิณ · กุมภ์ มีน อาคเนย์

```ts
import { DIRECTION_TH, fromThaiTime, houseDirections, natalChart, provinceSunrise } from 'suriyayatra';

const date = { year: 1997, month: 8, day: 26 };
const chart = natalChart({ at: fromThaiTime(date, 8, 30), sunrise: provinceSunrise(10, date), sun: 'birth' });
// ลัคนากันย์: ภพปัตนิ (7) ตกมีน เจ้าเรือนพฤหัสบดีสถิตมังกร → ทักษิณ
houseDirections(chart)[6]; // → { house: 7, lord: 5, sign: 9, direction: 'south' }
houseDirections(chart).map((h) => DIRECTION_TH[h.direction]); // → ['อุดร', 'พายัพ', 'ปัจจิม', 'ทักษิณ', 'อาคเนย์', 'อาคเนย์', 'ทักษิณ', 'ปัจจิม', 'พายัพ', 'อุดร', 'อีสาน', 'พายัพ']
```

- ภพที่ตกราศีกุมภ์ใช้เสาร์เป็นเจ้าเรือน (`SIGN_RULERS[10][0]`)
- `DIRECTIONS` เรียงจากตะวันออกวนไปทางใต้ `DIRECTION_TH` ให้ชื่อไทย

### ดาวจรให้ผล

ดาวจรที่กุมหรือเล็งจุดในดวงเดิมจะให้ผลเมื่อ**อาทิตย์จรเป็น 1 3 5 7 9 หรือ 11** นับจากราศีของดาวจรนั้น และให้ผลในราว 4 วันก่อนและหลังวันที่ยกราศี ถ้าอาทิตย์อยู่ในราศีที่ส่องแสงอยู่แล้ว นับจากวันที่ดาวจรยก ถ้าดาวจรอยู่ที่นั้นก่อน นับจากวันที่อาทิตย์ยกเข้าราศีที่ส่องแสง เหตุดูจากภพที่ดาวจรเป็นเจ้าเรือน ผลดูจากภพที่จุดเดิมที่ถูกกระทบเป็นเจ้าเรือน (โคลวิถี หน้า 68–74)

```ts
import { fromThaiTime, natalChart, provinceSunrise, transitHighlights } from 'suriyayatra';

const date = { year: 1997, month: 8, day: 26 };
const chart = natalChart({ at: fromThaiTime(date, 8, 30), sunrise: provinceSunrise(10, date), sun: 'birth' });
const feb = transitHighlights(chart, { year: 2027, month: 2, day: 1 }, { year: 2027, month: 2, day: 28 });
feb.map((h) => [h.body, h.trigger, h.sign, h.sunCount]); // → [['jupiter', 'ingress', 3, 7], ['ketu', 'sun', 4, 7], ['mars', 'sun', 4, 7]]
feb[0].window; // → { from: { year: 2027, month: 2, day: 5 }, to: { year: 2027, month: 2, day: 13 } }
// พฤหัสบดีเข้ากรกฎ กุมพุธเดิม (เจ้าภพ 1 และ 10) เล็งพฤหัสบดีเดิม (เจ้าภพ 4 และ 7)
feb[0].hits.map((x) => [x.point, x.aspect, x.effectHouses.map((e) => e.house)]); // → [['mercury', 'kum', [1, 10]], ['jupiter', 'leng', [4, 7]]]
feb[0].causeHouses.map((e) => e.house); // → [4, 7]
```

- ดาวจรค่าเริ่มต้นคือ `HIGHLIGHT_BODIES` (พฤหัสบดี เสาร์ ราหู เกตุ อังคาร) ส่งรายการอื่นเป็นอาร์กิวเมนต์ที่สี่ได้ · เกตุไม่เป็นเจ้าเรือน `causeHouses` ของเกตุจึงว่าง อ่านได้แต่ภพผล
- จุดเดิมที่นับคือลัคนาและดาวที่เป็นเจ้าเรือน (ไม่นับเกตุและมฤตยู) ลัคนาให้ผลที่ภพ 1
- ราหูเป็นเจ้าเรือนร่วมของกุมภ์ จึงได้ภพที่ตกกุมภ์ด้วย `coLord: true`
- `at` เป็นนาฬิกาปฏิทินโหร ใช้ `toThaiClock(at)` ดูเวลาไทย `window` นับจากวันที่ตามเวลาไทย
- คืนเฉพาะรายการที่ช่วง 9 วันซ้อนกับ `from`–`to` ช่วงยาวสุด 400 วัน
- ตำราบอกว่าช่วงนี้เป็นการประมาณ ดาวพักร์ทำให้ผลคลาดได้ แอปควรใช้คำแบบแบ่งรับแบ่งสู้
