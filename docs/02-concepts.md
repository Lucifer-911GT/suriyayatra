# 2. แนวคิดพื้นฐาน

บทนี้อธิบายรูปแบบข้อมูลที่ทุกฟังก์ชันใช้ร่วมกัน อ่านบทนี้ก่อนจะช่วยให้บทอื่นเข้าใจง่ายขึ้นมาก

## วันที่: `YMD`

```ts no-run
interface YMD {
  year: number;  // ค.ศ. (บวก 543 เป็น พ.ศ.)
  month: number; // 1–12
  day: number;   // 1–31
}
```

- เป็นปฏิทินเกรกอเรียนแบบ proleptic (ใช้กฎเดียวกันย้อนหลังไปก่อน ค.ศ. 1582 ด้วย)
- ทุกฟิลด์ต้องเป็นจำนวนเต็ม และต้องเป็นวันที่มีอยู่จริง (`30 ก.พ.` ไม่ผ่าน)
- ปีได้ตั้งแต่ −1,000,000 ถึง 1,000,000 (`MAX_ABS_YEAR`) เพื่อให้เลขทุกตัวในสูตรยังเป็นจำนวนเต็มที่แม่นยำ

```ts
import { isValidYmd, toJdn, fromJdn, thaiDay, toYmd } from 'suriyayatra';

isValidYmd({ year: 2026, month: 2, day: 30 }); // → false
isValidYmd({ year: 2024, month: 2, day: 29 }); // → true
```

### JDN — เลขวันต่อเนื่อง

Julian Day Number คือเลขนับวันต่อเนื่อง ใช้บวกลบวันหรือวนลูปทีละวันได้ง่าย

```ts
import { toJdn, fromJdn } from 'suriyayatra';

toJdn({ year: 2026, month: 11, day: 24 }); // → 2461369
fromJdn(2461369 + 7); // → { year: 2026, month: 12, day: 1 }
```

### ใช้ `Date` ของ JavaScript

`thaiDay(date)` อ่าน `Date` เป็นวันตามเวลาประเทศไทย (UTC+7) ไม่ขึ้นกับ timezone ของเครื่องที่รัน `toThaiLunar` และ `yearAnimal` รับ `Date` ได้ตรง ๆ และใช้กฎเดียวกันนี้

```ts
import { thaiDay } from 'suriyayatra';

// 17:30 UTC = 00:30 น. ของวันถัดไปในประเทศไทย
thaiDay(new Date('2026-11-24T17:30:00Z')); // → { year: 2026, month: 11, day: 25 }
```

## นาฬิกาสองแบบ

นี่คือเรื่องที่สำคัญที่สุดในการใช้แพ็กเกจให้ถูก

| นาฬิกา | offset | ใช้ที่ไหน |
|---|---|---|
| **นาฬิกาปฏิทินโหร** (เวลาท้องถิ่นกรุงเทพฯ) | UTC+06:42 | สูตรสุริยยาตร์ทั้งหมด ปฏิทินโหราศาสตร์ที่พิมพ์ขาย ค่า `minute` ทุกตัวที่ฟังก์ชันคืนมา |
| **เวลาประเทศไทย** | UTC+07:00 | นาฬิกาทั่วไป สิ่งที่ผู้ใช้กรอก เครื่องมือ AI (บท 9) |

นาฬิกาปฏิทินโหรช้ากว่าเวลาประเทศไทย **18 นาที** เสมอ (`THAI_TIME_OFFSET_MINUTES − LMT_OFFSET_MINUTES` = 420 − 402)

- ตอนรับค่าจากผู้ใช้ แปลงด้วย `fromThaiTime(date, hh, mm)` (หัก 18 นาทีให้)
- ตอนแสดงเวลาที่ฟังก์ชันคืนมา ถ้าจะให้ตรงกับปฏิทินโหรที่พิมพ์ ใช้ `clock(minute)` ตรง ๆ ถ้าจะแสดงเป็นเวลาประเทศไทยให้บวก 18 นาทีก่อน (ระวังข้ามเที่ยงคืน)

## `Moment` — จุดเวลา

```ts no-run
interface Moment {
  jdn: number;    // วัน
  minute: number; // 0–1440 บนนาฬิกาปฏิทินโหร (1440 = 24:00 น.)
}
```

สร้าง `Moment` ได้สี่ทาง:

```ts
import { endOfDay, fromThaiTime, fromDate, momentDate } from 'suriyayatra';

const d = { year: 2026, month: 11, day: 24 };

endOfDay(d); // → { jdn: 2461369, minute: 1440 } — 24:00 น. เวลาที่ปฏิทินโหราศาสตร์พิมพ์สมผุส
fromThaiTime(d, 12, 0); // → { jdn: 2461369, minute: 702 } — เที่ยงตรงเวลาไทย = 11:42 น. ปฏิทินโหร
fromDate(new Date('2026-11-24T05:00:00Z')); // → { jdn: 2461369, minute: 702 } — เวลาจริงจาก Date (ตัดวินาที)

// 00:10 น. เวลาไทย ยังเป็นวันก่อนบนนาฬิกาปฏิทินโหร
momentDate(fromThaiTime(d, 0, 10)); // → { year: 2026, month: 11, day: 23, minute: 1432 }
```

- `fromThaiTime` รับ 00:00–24:00 (24:00 ได้เฉพาะนาที 0)
- ฟังก์ชันที่รับ "วันที่หรือ Moment" (เช่น `positions`) ถ้าส่งแค่วันที่จะใช้ **24:00 น. ของวันนั้น** ตามธรรมเนียมปฏิทินโหราศาสตร์
- `{ jdn, minute: 1440 }` กับ `{ jdn: jdn + 1, minute: 0 }` เป็นเวลาเดียวกัน ให้ผลเท่ากัน

## ตำแหน่งดาว: ลิปดา ราศี องศา

ตำแหน่งทุกตัวเป็น **จำนวนเต็มลิปดา** จาก 0° เมษ ของจักรราศีระบบสุริยยาตร์เอง (ไม่มีขั้นตอน ayanamsa ไม่ใช่จักรราศีสากล)

- 1 ราศี = 30° = 1,800 ลิปดา · 1 รอบ = 21,600 ลิปดา
- ราศีเป็นเลข 0–11 ตามลำดับ `SIGN_TH`: เมษ พฤษภ มิถุน กรกฎ สิงห์ กันย์ ตุลย์ พิจิก ธนู มกร กุมภ์ มีน

`position(arcmin)` แยกลิปดาเป็นราศี องศา ลิปดา และวนค่าให้อยู่ใน 0–21,599:

```ts
import { position } from 'suriyayatra';

position(13479); // → { longitude: 13479, sign: 7, signTh: 'พิจิก', degree: 14, minute: 39 }
position(-60); // → { longitude: 21540, sign: 11, signTh: 'มีน', degree: 29, minute: 0 }
```

## ดาว (`Body`)

| ชื่อในโค้ด | ไทย (`BODY_TH`) | เลข (`BODY_NUMBER`) |
|---|---|---|
| `'sun'` | อาทิตย์ | ๑ |
| `'moon'` | จันทร์ | ๒ |
| `'mars'` | อังคาร | ๓ |
| `'mercury'` | พุธ | ๔ |
| `'jupiter'` | พฤหัสบดี | ๕ |
| `'venus'` | ศุกร์ | ๖ |
| `'saturn'` | เสาร์ | ๗ |
| `'rahu'` | ราหู | ๘ |
| `'ketu'` | เกตุ | ๙ |
| `'uranus'` | มฤตยู | ๐ |

`BODIES` เรียงตามลำดับนี้ บางฟังก์ชัน (ทักษา มาตรฐานดาว คู่ดาว) ใช้ **เลขดาว 1–8** (`DayPlanet`: ๑ อาทิตย์ … ๗ เสาร์ ๘ ราหู) เพราะตำราไม่นับเกตุและมฤตยูในเรื่องนั้น

## การตรวจค่า: `RangeError` เท่านั้น

ทุกฟังก์ชันที่ export ออกมาทำได้สองอย่างเท่านั้น: **คืนผล** หรือ **throw `RangeError`** ไม่มีกรณีคืนค่าผิดเงียบ ๆ หรือ throw error ชนิดอื่นจากค่าที่ส่งเข้าไป (มี fuzz test ครอบทุก export)

```ts
import { toJdn, toThaiLunar, longitude, endOfDay } from 'suriyayatra';

function tryIt(f: () => unknown): string {
  try { f(); return 'ok'; } catch (e) { return (e as Error).name; }
}

tryIt(() => toJdn({ year: 2026, month: 2, day: 30 })); // → 'RangeError' — ไม่มีวันนี้
tryIt(() => toThaiLunar({ year: 1800, month: 1, day: 1 })); // → 'RangeError' — นอกช่วงปฏิทินจันทรคติ
tryIt(() => longitude('pluto' as never, endOfDay({ year: 2026, month: 1, day: 1 }))); // → 'RangeError' — ไม่รู้จักดาว
```

- **ข้อความ error ไม่สะท้อนค่าที่ส่งเข้ามา** จึงส่งกลับให้ client หรือเขียน log ได้โดยไม่รั่วข้อมูล
- ตัวเลือก (options) เป็น `undefined` หรือ `null` ได้เสมอ
- ฟังก์ชันที่วนหลายวัน (`ingresses`, `retrogrades`, `holyDays`) มีเพดานจำนวนวันต่อครั้ง (`maxDays`) กันไม่ให้คำขอเดียวใช้ CPU นาน ดู[บท 10](10-recipes.md#ใช้บนเซิร์ฟเวอร์)

ตารางที่ export (`BODIES`, `SUN_EQUATION`, `OFFICIAL_YEAR_TYPES`, `DIGNITIES` …) ถูก freeze ทั้งชั้น โค้ดอื่นในโปรเซสเดียวกันแก้ไขไม่ได้

## ช่วงที่ใช้ได้

| ส่วน | คำนวณได้ | ตรวจกับข้อมูลที่ตีพิมพ์แล้ว |
|---|---|---|
| ปฏิทินจันทรคติ วันพระ ปีนักษัตร ฤกษ์ตามตำรา | จ.ศ. 1250–1600 (`MIN_CS`–`MAX_CS`) ราว ค.ศ. 1888–2238 | พ.ศ. 2539–2574 |
| `buddhistHolyDays` | พ.ศ. 2432–2781 (`HOLY_DAYS_BE_RANGE`) | พ.ศ. 2539–2574 |
| สมผุส ย้ายราศี พักร์ ลัคนา | ทุกปีภายใน ±`MAX_ABS_YEAR` | พ.ศ. 2300–2700 |

`VALIDATED_RANGES` ให้ค่าช่วงที่ตรวจแล้วในรูปข้อมูล ใช้แสดงคำเตือนในแอปได้เมื่อผู้ใช้ถามปีนอกช่วง:

```ts
import { VALIDATED_RANGES } from 'suriyayatra';

VALIDATED_RANGES.positions; // → { fromBe: 2300, toBe: 2700 }
VALIDATED_RANGES.lunarCalendar; // → { fromBe: 2539, toBe: 2574 }
```

นอกช่วงที่ตรวจแล้วสูตรยังคำนวณได้ แต่ไม่มีข้อมูลที่ตีพิมพ์ยืนยัน
