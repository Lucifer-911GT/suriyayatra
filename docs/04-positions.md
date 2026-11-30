# 4. สมผุสดาว ย้ายราศี และดาวพักร์

ตำแหน่งดาวทั้งสิบคำนวณตามคัมภีร์สุริยยาตร์ (อาทิตย์ จันทร์ ราหู เกตุ) และคัมภีร์มานัตต์ (อังคาร พุธ พฤหัสบดี ศุกร์ เสาร์ มฤตยู) ผลทุกตัวเป็นจำนวนเต็มลิปดาบนจักรราศีของระบบนี้เอง ตรวจกับปฏิทินโหราศาสตร์สุริยยาตร์ พ.ศ. 2300–2700 แล้ว ตรงทุกค่าระดับลิปดา (299 วัน × 10 ดวง)

## สมผุสทั้งสิบดวง: `positions`

```ts
import { positions, fromThaiTime } from 'suriyayatra';

// ส่งแค่วันที่ = 24:00 น. ของวันนั้น (นาฬิกาปฏิทินโหร) เวลาเดียวกับที่ปฏิทินโหราศาสตร์พิมพ์
const p = positions({ year: 2026, month: 11, day: 24 });
p.sun; // → { longitude: 13062, sign: 7, signTh: 'พิจิก', degree: 7, minute: 42 }
p.moon.signTh; // → 'พฤษภ'
p.rahu; // ⊇ { signTh: 'มกร', degree: 29, minute: 51 }

// ณ เวลาที่ระบุ (เวลาประเทศไทย)
positions(fromThaiTime({ year: 1984, month: 11, day: 15 }, 11, 30)).moon.signTh; // → 'กรกฎ'
```

`positions` รับได้ทั้ง `YMD` และ `Moment` คืน `Record<Body, Position>` ครบสิบดวง

### ทีละดวงหรือเป็นลิปดาดิบ

ถ้าต้องการแค่ตัวเลขลิปดา (เช่นเอาไปคำนวณต่อ) ใช้ฟังก์ชันรายดวง ทุกตัวรับ `Moment`:

```ts
import { longitude, sunLongitude, moonLongitude, planetLongitude, rahuLongitude, ketuLongitude, endOfDay, position } from 'suriyayatra';

const m = endOfDay({ year: 2026, month: 11, day: 24 });
longitude('sun', m); // → 13062
sunLongitude(m); // → 13062
moonLongitude(m); // → 2395
planetLongitude('mars', m); // → 7529 — รับ 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'uranus'
rahuLongitude(m); // → 17991
ketuLongitude(m); // → 11294
position(planetLongitude('mars', m)).signTh; // → 'สิงห์'
```

> **เกตุของไทย** เป็นจุดแยกต่างหาก มีรอบถอยหลัง 679 วันของตัวเอง ไม่ใช่จุดตรงข้ามราหู 180° แบบโหราศาสตร์อินเดีย
>
> **มฤตยู** ไม่อยู่ในคัมภีร์สุริยยาตร์ดั้งเดิม เพิ่มเข้ามาภายหลัง แบบเดียวกับปฏิทินโหรที่ใช้ตรวจ

## ย้ายราศีในวันเดียว: `signChanges`

`signChanges(date, bodies?)` ไล่ทีละนาทีตั้งแต่ 00:00 ถึง 24:00 (นาฬิกาปฏิทินโหร) คืนทุกครั้งที่ดาวข้ามขอบราศี เวลาที่ได้คือ**นาทีแรกที่อยู่ในราศีใหม่** ตามธรรมเนียมปฏิทินโหร

```ts
import { signChanges, clock } from 'suriyayatra';

const changes = signChanges({ year: 2026, month: 11, day: 17 });
changes.map((c) => [c.body, clock(c.minute), c.from, c.to]); // → [['moon','09:26',9,10],['sun','09:44',6,7]]
// จันทร์ยกเข้ากุมภ์ 09:26 น. อาทิตย์ย้ายเข้าพิจิก 09:44 น. (ปฏิทินโหร) = 09:44 + 18 นาที = 10:02 น. เวลาประเทศไทย
```

ผลเป็นแบบดิบ: ดาวที่ช้าหรือกำลังพักร์อยู่ใกล้ขอบราศี อาจข้ามไปมาหลายครั้งในวันเดียว (ปฏิทินโหรเรียกว่า**อนุวักระ**) ตัวอย่างอังคารวันที่ 9 ต.ค. 2563:

```ts
import { signChanges, clock } from 'suriyayatra';

signChanges({ year: 2020, month: 10, day: 9 }, ['mars']).map((c) => [clock(c.minute), c.from, c.to]); // → [['10:56',0,11],['11:21',11,0],['11:46',0,11],['13:27',11,0],['14:15',0,11],['14:41',11,0],['15:06',0,11]]
```

## ย้ายราศีทั้งช่วง: `ingresses`

`ingresses(bodies, from, to, options?)` หาการย้ายราศีตั้งแต่ต้นวัน `from` ถึง 24:00 ของวัน `to` และ**รวมการข้ามไปกลับ**ให้เหลือครั้งเดียว (เก็บครั้งสุดท้ายไว้):

```ts
import { ingresses, momentDate, clock } from 'suriyayatra';

const list = ingresses(['rahu', 'jupiter'], { year: 2026, month: 11, day: 1 }, { year: 2027, month: 12, day: 31 });
list.map((e) => [e.body, momentDate(e.at), clock(e.at.minute), e.from, e.to]); // ⊇ [['rahu', { year: 2026, month: 11, day: 22 }, '05:05', 10, 9], ['jupiter', { year: 2027, month: 2, day: 9 }, '10:07', 4, 3]]

// วันอนุวักระข้างบน เหลือครั้งเดียว
ingresses('mars', { year: 2020, month: 10, day: 9 }, { year: 2020, month: 10, day: 9 }).map((e) => clock(e.at.minute)); // → ['15:06']
```

แต่ละรายการเป็น `Ingress`: `{ body, at: Moment, from, to }` (`from`/`to` เป็นเลขราศี 0–11) เรียงตามเวลา

| ตัวเลือก | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `settleMinutes` | 1440 (1 วัน) | การย้ายที่ย้อนกลับภายในเวลานี้ถูกตัดทิ้ง 0 = ไม่รวม (แต่การข้ามไปกลับภายในชั่วโมงเดียวกันจะไม่แสดงอยู่แล้ว ถ้าต้องการทุกนาทีใช้ `signChanges`) สูงสุด `MAX_SETTLE_MINUTES` (30 วัน) |
| `maxDays` | `DEFAULT_MAX_DAYS` (3,660 วัน) | ช่วงยาวที่สุดที่รับต่อครั้ง |

```ts
import { ingresses, clock } from 'suriyayatra';

const day = { year: 2020, month: 10, day: 9 };
ingresses('mars', day, day, { settleMinutes: 0 }).map((e) => clock(e.at.minute)); // → ['10:56','13:27','15:06']
```

ชื่อดาวซ้ำนับครั้งเดียว ชื่อที่ไม่รู้จัก throw `RangeError`

`settleIngresses(events, settle)` เป็นตัวรวมการข้ามไปกลับที่ `ingresses` ใช้ภายใน export ไว้เผื่อมีรายการ `Ingress` จากที่อื่นที่ต้องการรวมด้วยกฎเดียวกัน

## ดาวพักร์: `retrogrades` และ `isRetrograde`

ดาวที่พักร์ได้ (`RETROGRADE_BODIES`): พุธ ศุกร์ อังคาร พฤหัสบดี เสาร์ มฤตยู (ราหูและเกตุถอยหลังตลอด จึงไม่อยู่ในรายการ)

```ts
import { retrogrades, isRetrograde } from 'suriyayatra';

retrogrades('venus', { year: 2026, month: 1, day: 1 }, { year: 2026, month: 12, day: 31 }); // → [{ body: 'venus', start: { year: 2026, month: 10, day: 13 }, end: { year: 2026, month: 11, day: 24 }, days: 42 }]

isRetrograde('saturn', { year: 2026, month: 11, day: 29 }); // → true
isRetrograde('saturn', { year: 2026, month: 11, day: 30 }); // → false
```

- คืนทุกช่วงที่**ซ้อนทับ**ช่วงวันที่ถาม และให้ทั้งช่วงเต็ม (ช่วงที่เริ่มก่อน `from` ก็ได้วันเริ่มจริง)
- `start` = วันแรกที่ตำแหน่ง ณ 24:00 ถอยหลังจากวันก่อน `end` = วันสุดท้ายของช่วง `days` = `end − start` ตามที่ปฏิทินโหรนับ
- เรียงตามวันเริ่ม

```ts
import { retrogrades, RETROGRADE_BODIES } from 'suriyayatra';

// ทุกดวงที่พักร์ในปี 2569 (รวมช่วงที่เริ่มปีก่อนหรือจบปีหน้า)
retrogrades(RETROGRADE_BODIES, { year: 2026, month: 1, day: 1 }, { year: 2026, month: 12, day: 31 }).map((r) => r.body); // → ['uranus','jupiter','mercury','mercury','saturn','uranus','mercury','venus','jupiter','mars']
```

| ตัวเลือก | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `gapDays` | 4 | ช่วงพักร์ที่ห่างกันไม่เกินกี่วันให้รวมเป็นช่วงเดียว (สูตรจำนวนเต็มทำให้ดาวส่ายตอนเปลี่ยนทิศ) |
| `minDays` | 10 | ช่วงที่สั้นกว่านี้ตัดทิ้งเป็นสัญญาณรบกวน |
| `maxDays` | 3,660 | ช่วงยาวที่สุดที่รับต่อครั้ง |

ค่าเริ่มต้นตั้งให้ตรงกับช่วงพักร์ที่ปฏิทินโหรสุริยยาตร์พิมพ์ (112 ช่วง พ.ศ. 2400–2650 ตรงทั้งวันเริ่มและวันจบ) **ค่านี้ไม่ได้มาจากคัมภีร์** ปฏิทินเล่มอื่นอาจตัดช่วงต่างไป ปรับได้ตามต้องการ

> `isRetrograde` หาช่วงพักร์ทั้งช่วงทุกครั้งที่เรียก (ไล่ราว 320 วันรอบวันที่) ถ้าต้องเช็กหลายวัน เช่นทั้งเดือนในปฏิทิน ให้เรียก `retrogrades` ครั้งเดียวทั้งช่วงแล้วเทียบวันที่เอง ดู[บท 10](10-recipes.md#ดาวพักร์ในปฏิทินรายเดือน)

## ตัวนับภายในของสูตร

สำหรับผู้ที่ต้องการตรวจสูตรหรือสอนการคำนวณแบบในคัมภีร์ แพ็กเกจ export ตัวนับกลางทางไว้:

```ts
import { totalKammacaphon, meanSunRaw, solarAccumulation, endOfDay, SUN_EQUATION, MOON_EQUATION, PLANET_SHADOW } from 'suriyayatra';

const K = totalKammacaphon(endOfDay({ year: 2026, month: 11, day: 24 }));
K; // → 405761227 — กัมมัชพลนับต่อเนื่องจากจุดเริ่มศักราช (800 ต่อวัน)
meanSunRaw(K); // → 13148 — มัธยมอาทิตย์ (ลิปดา ยังไม่วนรอบ)
solarAccumulation(K); // → 16817925 — พลรวิสะสม ใช้หาราหูและดาวเคราะห์
SUN_EQUATION; // → [0,35,67,94,116,129,134] — ฉายาอาทิตย์ ลิปดาต่อ 15°
MOON_EQUATION; // → [0,77,148,209,256,286,296]
PLANET_SHADOW; // → [0,244,427,488] — ฉายาดาวเคราะห์ที่ 0°, 30°, 60°, 90°
```

| ฟังก์ชัน | ชื่อไทย | หมายเหตุ |
|---|---|---|
| `totalKammacaphon(m)` | กัมมัชพลสะสม | ณ 24:00 ของวันที่หรคุณ h มีค่า 800·h − 373 |
| `meanSunRaw(K)` | มัธยมอาทิตย์ | ÷24350 ได้ราศี เศษ ÷811 ได้องศา เศษ ÷14 ได้ลิปดา แล้ว −3′ ไม่วนรอบ (ติดลบได้ช่วงแรกของปี) |
| `solarAccumulation(K)` | พลรวิสะสม | (ปีสุริยคติที่ผ่านไปตั้งแต่ จ.ศ. 610) × 21600′ + มัธยมอาทิตย์ − 23′ |

## เวลาที่ใช้

| การเรียก | เวลาโดยประมาณ |
|---|---|
| `positions` 1 ครั้ง | ไม่ถึง 1 มิลลิวินาที |
| `signChanges` ทั้งสิบดวง 1 วัน | ราว 20 มิลลิวินาที |
| `retrogrades` หกดวง 10 ปี | ราว 20 มิลลิวินาที |
| `ingresses` ทั้งสิบดวง 10 ปี (ช้าที่สุด) | 0.15–0.5 วินาที |

ถ้าแสดงผลซ้ำบ่อย (เช่นปฏิทินรายเดือน) ควรแคชผลไว้ ดู[บท 10](10-recipes.md#แคช)
