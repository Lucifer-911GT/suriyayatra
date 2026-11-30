# 3. ปฏิทินจันทรคติ ศักราช และวันพระ

## ภาพรวม

ปฏิทินจันทรคติไทยตามสุริยยาตร์นับปีเป็น **จุลศักราช (จ.ศ.)** แต่ละปีจันทรคติเริ่มที่ **ขึ้น 1 ค่ำ เดือน 5** และจบที่สิ้นเดือน 4 ของปีถัดไป ปีมีสามชนิด:

| ชนิด (`YearType`) | ชื่อไทย | จำนวนวัน | ต่างจากปีปกติ |
|---|---|---|---|
| `'normal'` | ปกติมาส | 354 | — |
| `'adhikawan'` | อธิกวาร | 355 | เดือน 7 มี 30 วัน |
| `'adhikamas'` | อธิกมาส | 384 | มีเดือน 8 สองหน (เดือน 8 หลัง 30 วัน) |

เดือนคี่ (5, 7, 9, 11, 1, 3) เป็นเดือนขาด 29 วัน จบที่แรม 14 ค่ำ เดือนคู่เป็นเดือนเต็ม 30 วัน จบที่แรม 15 ค่ำ

## แปลงวันที่: `toThaiLunar` และ `fromThaiLunar`

```ts
import { toThaiLunar, fromThaiLunar } from 'suriyayatra';

toThaiLunar({ year: 2026, month: 11, day: 24 }); // → { cs: 1388, month: 12, secondEighth: false, phase: 'waxing', day: 15, monthDays: 30, holyDay: true, label: 'ขึ้น 15 ค่ำ เดือน 12' }

// ปี 2569 เป็นอธิกมาส จึงมีเดือน 8 หลัง
toThaiLunar({ year: 2026, month: 7, day: 29 }).label; // → 'ขึ้น 15 ค่ำ เดือน 8 หลัง'

// มกราคมเป็นของปีจันทรคติที่เริ่มในเมษายนปีก่อน
toThaiLunar({ year: 2026, month: 1, day: 18 }).label; // → 'แรม 15 ค่ำ เดือนยี่'
toThaiLunar({ year: 2026, month: 1, day: 18 }).cs; // → 1387

// กลับทาง: วันเข้าพรรษา 2569 (แรม 1 ค่ำ เดือน 8 หลัง)
fromThaiLunar({ cs: 1388, month: 8, secondEighth: true, phase: 'waning', day: 1 }); // → { year: 2026, month: 7, day: 30 }
```

ฟิลด์ของ `ThaiLunarDate`:

| ฟิลด์ | ความหมาย |
|---|---|
| `cs` | ปีจันทรคติ (จ.ศ.) ที่วันนี้อยู่ นับจากขึ้น 1 ค่ำ เดือน 5 — **ไม่ใช่** จ.ศ. ที่เปลี่ยนตอนเถลิงศก (ดู `csOfDay` ใน[บท 6](06-day-rules.md)) |
| `month` | 1–12 (1 = อ้าย, 2 = ยี่) |
| `secondEighth` | `true` เมื่อเป็นเดือน 8 หลังของปีอธิกมาส |
| `phase` | `'waxing'` ข้างขึ้น / `'waning'` ข้างแรม |
| `day` | ค่ำ 1–15 |
| `monthDays` | 29 หรือ 30 |
| `holyDay` | วันพระ: ขึ้น 8, ขึ้น 15, แรม 8 และวันสุดท้ายของเดือน (แรม 14 หรือ 15) |
| `label` | ข้อความพร้อมแสดง เช่น `'แรม 12 ค่ำ เดือน 5'`, `'ขึ้น 15 ค่ำ เดือน 8 หลัง'` |

`fromThaiLunar` รับเฉพาะฟิลด์ `cs`, `month`, `phase`, `day` และ `secondEighth` (ไม่บังคับ) ส่งผลลัพธ์ของ `toThaiLunar` กลับเข้าไปได้ตรง ๆ throw `RangeError` เมื่อปีนั้นไม่มีเดือนนั้น (เช่นขอเดือน 8 หลังในปีที่ไม่ใช่อธิกมาส) หรือเดือนนั้นไม่มีค่ำนั้น (แรม 15 ของเดือนขาด)

```ts
import { fromThaiLunar } from 'suriyayatra';

function reason(f: () => unknown) { try { f(); return 'ok'; } catch (e) { return (e as Error).message; } }

reason(() => fromThaiLunar({ cs: 1387, month: 8, secondEighth: true, phase: 'waxing', day: 15 })); // → 'That lunar year has no such month'
reason(() => fromThaiLunar({ cs: 1388, month: 7, phase: 'waning', day: 15 })); // → 'No such ค่ำ in that month'
```

## ชนิดปีและโครงสร้างปี

```ts
import { yearType, ruleYearType, monthsOf, yearStartJdn, fromJdn, YEAR_LENGTH, OFFICIAL_YEAR_TYPES } from 'suriyayatra';

yearType(1387); // → 'adhikawan' — พ.ศ. 2568
yearType(1388); // → 'adhikamas' — พ.ศ. 2569
yearType(1389); // → 'normal'

// วันขึ้น 1 ค่ำ เดือน 5 ที่เริ่มปี
fromJdn(yearStartJdn(1388)); // → { year: 2026, month: 3, day: 19 }

// เดือนทั้งปี [เดือน, เดือน 8 หลังไหม, จำนวนวัน]
monthsOf(1388).map((m) => [m.month, m.second, m.days]); // → [[5,false,29],[6,false,30],[7,false,29],[8,false,30],[8,true,30],[9,false,29],[10,false,30],[11,false,29],[12,false,30],[1,false,29],[2,false,30],[3,false,29],[4,false,30]]

YEAR_LENGTH; // → { normal: 354, adhikawan: 355, adhikamas: 384 }
```

**กฎกับปฏิทินที่ประกาศจริง** — `ruleYearType(cs)` คิดตามกฎล้วน ส่วน `yearType(cs)` ใช้กฎแล้วทับด้วยข้อยกเว้นใน `OFFICIAL_YEAR_TYPES` ซึ่งตอนนี้มีปีเดียว: จ.ศ. 1376 (พ.ศ. 2557) ที่กฎให้อธิกวาร แต่ปฏิทินที่ประกาศใช้เป็นปีปกติ ใช้ `yearType` เสมอ เว้นแต่ต้องการศึกษากฎ

```ts
import { yearType, ruleYearType, OFFICIAL_YEAR_TYPES } from 'suriyayatra';

ruleYearType(1376); // → 'adhikawan'
yearType(1376); // → 'normal'
OFFICIAL_YEAR_TYPES; // → { 1376: 'normal' }
```

กฎที่ใช้ (ตาม Eade 2000):

- **อธิกมาส** เมื่อดิถีเถลิงศก > 24 หรือ < 6 ยกเว้นดิถี 24 ตามด้วยปีหน้า 6 นับเป็นอธิกมาส และดิถี 25 ตามด้วย 5 ไม่นับ
- **อธิกวาร** เมื่อกัมมัชพล ≤ 207 (ปีอธิกสุรทิน) และอวมาน ≤ 126 หรือกัมมัชพล > 207 และอวมาน ≤ 137
- ปีหนึ่งเป็นทั้งสองอย่างไม่ได้ วันที่เกินจะยกไปปีถัดไป

## ชื่อเดือนและปีนักษัตร

```ts
import { monthLabel, yearAnimal, YEAR_ANIMALS_TH } from 'suriyayatra';

monthLabel(1); // → 'เดือนอ้าย'
monthLabel(2); // → 'เดือนยี่'
monthLabel(8, true); // → 'เดือน 8 หลัง'
monthLabel(12); // → 'เดือน 12'

// ปีนักษัตรเปลี่ยนที่ขึ้น 1 ค่ำ เดือน 5 (ไม่ใช่ 1 ม.ค. เถลิงศก หรือตรุษจีน)
yearAnimal({ year: 2026, month: 3, day: 18 }); // → { index: 5, th: 'มะเส็ง', cs: 1387 }
yearAnimal({ year: 2026, month: 3, day: 19 }); // → { index: 6, th: 'มะเมีย', cs: 1388 }
YEAR_ANIMALS_TH[0]; // → 'ชวด'
```

> ปีนักษัตรแบบจีน (เปลี่ยนตอนตรุษจีน) ไม่อยู่ในแพ็กเกจนี้ ถ้าแอปต้องการทั้งสองแบบ ให้ระบุให้ผู้ใช้เห็นว่าใช้แบบไหน

## ศักราชและเถลิงศก

```ts
import { csToBe, beToCs, csToCe, eraYear, thaloengSokSeconds, fromJdn } from 'suriyayatra';

csToBe(1388); // → 2569
beToCs(2569); // → 1388
csToCe(1388); // → 2026

eraYear(1388); // → { cs: 1388, horakhun: 506980, kammacaphon: 311, uccapon: 2167, avoman: 602, masaken: 17167, tithi: 29, thaloengSokJdn: 2461147 }
fromJdn(eraYear(1388).thaloengSokJdn); // → { year: 2026, month: 4, day: 16 } — วันเถลิงศก
thaloengSokSeconds(1388); // → 52812 — 14:40:12 น. ตามประกาศสงกรานต์ 2569
```

ค่าใน `EraYear`:

| ฟิลด์ | ชื่อไทย | ความหมาย |
|---|---|---|
| `horakhun` | หรคุณเถลิงศก | จำนวนวันจากจุดเริ่มศักราชถึงวันเถลิงศก |
| `kammacaphon` | กัมมัชพล | เศษของวันที่เหลือตอนเถลิงศก หน่วย 1/800 วัน |
| `uccapon` | อุจจพล | ตัวนับจุดไกลสุดของวงโคจรจันทร์ 0–3231 |
| `avoman` | อวมาน | ส่วนเกินของวันจันทรคติเทียบวันสุริยคติ 0–691 |
| `masaken` | มาสเกณฑ์ | จำนวนเดือนจันทรคตินับจากจุดเริ่มศักราช |
| `tithi` | ดิถีเถลิงศก | 0–29 ใช้ตัดสินอธิกมาส |
| `thaloengSokJdn` | — | JDN ของวันเถลิงศก |

`thaloengSokSeconds` ให้เวลาเถลิงศกเป็นวินาทีหลังเที่ยงคืน ตรงกับเวลาที่ประกาศสงกรานต์ปี 2567–2569 ทุกวินาที (02:15:00, 08:27:36, 14:40:12)

ค่าคงที่ของสูตร: `KAMMACAPHON_PER_YEAR` (292,207 — ปีสุริยคติ = 292207/800 วัน) `KAMMACAPHON_PER_DAY` (800) `EPOCH_OFFSET` (373) และ `HORAKHUN_JDN` (JDN ของหรคุณ 0)

## วันพระ

`holyDays(from, to)` คืนวันพระทุกวันในช่วง (รวมวันต้นและวันท้าย) พร้อมวันจันทรคติ:

```ts
import { holyDays } from 'suriyayatra';

const nov = holyDays({ year: 2026, month: 11, day: 1 }, { year: 2026, month: 11, day: 30 });
nov.map((h) => [h.date.day, h.lunar.label]); // → [[3,'แรม 8 ค่ำ เดือน 11'],[9,'แรม 14 ค่ำ เดือน 11'],[17,'ขึ้น 8 ค่ำ เดือน 12'],[24,'ขึ้น 15 ค่ำ เดือน 12']]

holyDays({ year: 2026, month: 1, day: 1 }, { year: 2026, month: 12, day: 31 }).length; // → 49
holyDays({ year: 2026, month: 2, day: 1 }, { year: 2026, month: 1, day: 1 }); // → [] — วันท้ายมาก่อนวันต้น
```

ไม่มีเพดานจำนวนวันเป็นค่าเริ่มต้น (ทั้งช่วงที่รองรับใช้เวลาไม่ถึง 0.1 วินาที) ถ้ารับช่วงวันจากผู้ใช้บนเซิร์ฟเวอร์ ให้ใส่ `{ maxDays }` เอง:

```ts
import { holyDays } from 'suriyayatra';

function reason(f: () => unknown) { try { f(); return 'ok'; } catch (e) { return (e as Error).message; } }
reason(() => holyDays({ year: 2026, month: 1, day: 1 }, { year: 2026, month: 12, day: 31 }, { maxDays: 100 })); // → 'The span is longer than maxDays; split it or raise maxDays'
```

## วันสำคัญทางพุทธศาสนา

`buddhistHolyDays(be)` รับปี พ.ศ. คืนวันสำคัญหกวัน ในปีอธิกมาส มาฆบูชาและวิสาขบูชาเลื่อนไปหนึ่งเดือน อาสาฬหบูชาและเข้าพรรษาอยู่ในเดือน 8 หลัง

```ts
import { buddhistHolyDays } from 'suriyayatra';

buddhistHolyDays(2569); // → { makhaBucha: { year: 2026, month: 3, day: 3 }, visakhaBucha: { year: 2026, month: 5, day: 31 }, asalhaBucha: { year: 2026, month: 7, day: 29 }, khaoPhansa: { year: 2026, month: 7, day: 30 }, okPhansa: { year: 2026, month: 10, day: 26 }, loyKrathong: { year: 2026, month: 11, day: 24 } }
buddhistHolyDays(2568).makhaBucha; // → { year: 2025, month: 2, day: 12 }
```

| ฟิลด์ | วัน | ปีปกติ | ปีอธิกมาส |
|---|---|---|---|
| `makhaBucha` | มาฆบูชา | ขึ้น 15 ค่ำ เดือน 3 | เดือน 4 |
| `visakhaBucha` | วิสาขบูชา | ขึ้น 15 ค่ำ เดือน 6 | เดือน 7 |
| `asalhaBucha` | อาสาฬหบูชา | ขึ้น 15 ค่ำ เดือน 8 | เดือน 8 หลัง |
| `khaoPhansa` | เข้าพรรษา | แรม 1 ค่ำ เดือน 8 | เดือน 8 หลัง |
| `okPhansa` | ออกพรรษา | ขึ้น 15 ค่ำ เดือน 11 | — |
| `loyKrathong` | ลอยกระทง | ขึ้น 15 ค่ำ เดือน 12 | — |

ปีที่รับได้คือ `HOLY_DAYS_BE_RANGE` (พ.ศ. 2432–2781) ปีแรกช้ากว่าปีแรกของปฏิทินจันทรคติหนึ่งปี เพราะมาฆบูชาอยู่ในปีจันทรคติก่อนหน้า

> วันหยุดราชการ (เช่นวันหยุดชดเชย) ไม่อยู่ในแพ็กเกจนี้ ทางการประกาศเป็นปี ๆ
