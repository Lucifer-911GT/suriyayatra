# 7. มาตรฐานดาวและความสัมพันธ์ 〔0.2.1〕

บทนี้ครอบคลุมฟังก์ชันที่เพิ่มใน 0.2.1: มาตรฐานดาว (ดาวอยู่ราศีไหนมีกำลังแบบไหน) เจ้าเรือน ความสัมพันธ์ระหว่างราศี (กุม เล็ง โยค ตรีโกณ) กระแสพิเศษของอังคาร พฤหัสบดี เสาร์ คู่ดาว และตนุเศษ

ทุกฟังก์ชันในบทนี้**นับตามราศี** ตำราไม่ได้ให้องศา และใช้**เลขดาว 1–8** (๑ อาทิตย์ … ๗ เสาร์ ๘ ราหู) เพราะตำราไม่ให้มาตรฐานของเกตุและมฤตยู

## มาตรฐานดาว: `dignities`

```ts
import { dignities, DIGNITY_TH, natalChart, fromThaiTime } from 'suriyayatra';

dignities('jupiter', 3); // → ['uch'] — พฤหัสบดีที่กรกฎเป็นอุจ
dignities('saturn', 10); // → ['kaset'] — เสาร์ที่กุมภ์เป็นเกษตร
dignities('uranus', 0); // → [] — มฤตยูไม่มีมาตรฐานในตำรา

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
dignities('mercury', chart.bodies.mercury.sign); // → ['pra','nich'] — พุธที่มีนเป็นทั้งประและนิจ
dignities('mercury', chart.bodies.mercury.sign).map((k) => DIGNITY_TH[k]); // → ['ประ','นิจ']
```

ดาวหนึ่งในราศีหนึ่งมีได้หลายมาตรฐานพร้อมกัน ผลเรียงตามลำดับใน `DIGNITY_KEYS`

| คีย์ (`DignityKey`) | ชื่อ (`DIGNITY_TH`) |
|---|---|
| `kaset` | เกษตร |
| `pra` | ประ |
| `uch` | อุจ |
| `nich` | นิจ |
| `mahachak` | มหาจักร |
| `chulachak` | จุลจักร |
| `rachachok` | ราชาโชค |
| `thewichok` | เทวีโชค |
| `uchawilat` | อุจจาวิลาส |
| `uchaphimuk` | อุจจาภิมุข |

ตารางเต็มอยู่ใน `DIGNITIES[key][planet]` (รายการเลขราศี):

```ts
import { DIGNITIES, dignityPlanet } from 'suriyayatra';

DIGNITIES.uch; // → { 1: [0], 2: [1], 3: [9], 4: [5], 5: [3], 6: [11], 7: [6], 8: [7] } — อาทิตย์อุจเมษ จันทร์อุจพฤษภ …
DIGNITIES.kaset[8]; // → [10] — เกษตรของราหูคือกุมภ์ (ร่วมกับเสาร์)
dignityPlanet('rahu'); // → 8
dignityPlanet('ketu'); // → null — เกตุและมฤตยูไม่มีเลขในระบบมาตรฐานดาว
```

## เจ้าเรือน: `SIGN_RULERS` และ `signRuler`

```ts
import { SIGN_RULERS, signRuler } from 'suriyayatra';

SIGN_RULERS; // → [[3],[6],[4],[2],[1],[4],[6],[3],[5],[7],[7,8],[5]] — เมษ … มีน
signRuler(10); // → 7 — กุมภ์นับเป็นเสาร์
```

กุมภ์มีเจ้าเรือนสองดวงในผังดวง (๗-๘ คือเสาร์และราหู) `SIGN_RULERS` เก็บทั้งสองไว้สำหรับการแสดงผล แต่ `signRuler` และ `houseLord` นับกุมภ์เป็นเสาร์ (๗) ตามที่ตำรานับเจ้าเรือน

## ความสัมพันธ์ระหว่างราศี: `aspect` และ `signCount`

นับราศีแบบรวมราศีต้น (ราศีเดียวกัน = 1, ราศีตรงข้าม = 7):

| ราศีที่นับได้ | ความสัมพันธ์ (`AspectKind`) | `ASPECT_TH` | กำลัง (`ASPECT_STRENGTH`) |
|---|---|---|---|
| 1 | `kum` | กุม | 100 |
| 7 | `leng` | เล็ง | 100 |
| 3, 11 | `yok` | โยค | 25 |
| 5, 9 | `trikon` | ตรีโกณ | 50 |

```ts
import { aspect, signCount } from 'suriyayatra';

signCount(0, 6); // → 7
aspect(0, 6); // → 'leng'
aspect(0, 4); // → 'trikon'
aspect(0, 2); // → 'yok'
aspect(0, 1); // → null — ไม่มีความสัมพันธ์
aspect(4, 0) === aspect(0, 4); // → true — ใครเป็นราศีต้นก็เหมือนกัน
```

## ความสัมพันธ์ทั้งดวง: `chartAspects`

`chartAspects(chart)` บอกว่าแต่ละจุด**ส่งกระแส**ถึงอีกจุดเท่าไร ในหมู่ลัคนาและดาว ๑–๘ (ไม่รวมเกตุและมฤตยู)

```ts
import { chartAspects, natalChart, fromThaiTime } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
const all = chartAspects(chart);
all.length; // → 36
all.filter((a) => a.to === 'moon'); // → [{ from: 'mars', to: 'moon', kind: 'trikon', strength: 50 }, { from: 'venus', to: 'moon', kind: 'leng', strength: 100 }, { from: 'saturn', to: 'moon', kind: 'special', strength: 100 }, { from: 'rahu', to: 'moon', kind: 'yok', strength: 25 }]
```

- **แต่ละทิศมีรายการเดียว** ความสัมพันธ์สองทาง (เช่นเล็งกัน) จึงปรากฏสองรายการ คนละทิศ รวมกำลังที่จุดหนึ่งได้รับได้ตรง ๆ:

```ts
import { chartAspects, natalChart, fromThaiTime } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
const received: Record<string, number> = {};
for (const a of chartAspects(chart)) received[a.to] = (received[a.to] ?? 0) + a.strength;
received.ascendant; // → 450
received.moon; // → 275
```

- **กระแสพิเศษ** (`SPECIAL_ASPECTS`): อังคารส่งถึงราศีที่ 4 และ 8 จากตัว พฤหัสบดีราศีที่ 5 และ 9 เสาร์ราศีที่ 3 และ 10 เป็นทางเดียว กำลัง 100 ทิศที่มีกระแสพิเศษจะเป็น `kind: 'special'` แทนความสัมพันธ์ปกติของทิศนั้น (ถ้ามี)

```ts
import { SPECIAL_ASPECTS, ASPECT_TH } from 'suriyayatra';

SPECIAL_ASPECTS; // → { mars: [4,8], jupiter: [5,9], saturn: [3,10] }
ASPECT_TH.special; // → 'กระแสพิเศษ'
```

`ChartPointName` คือ `Body | 'ascendant'`

## คู่ดาว: `planetPair`

```ts
import { planetPair, PAIR_TH, PLANET_PAIRS } from 'suriyayatra';

planetPair(1, 5); // → ['mit'] — อาทิตย์กับพฤหัสบดีเป็นคู่มิตร
planetPair(2, 5); // → ['sattru','thatu'] — จันทร์กับพฤหัสบดีเป็นทั้งคู่ศัตรูและคู่ธาตุ
planetPair(1, 2); // → []
PAIR_TH; // → { mit: 'คู่มิตร', sattru: 'คู่ศัตรู', thatu: 'คู่ธาตุ', sompon: 'คู่สมพล' }
PLANET_PAIRS.sompon; // → [[1,6],[2,8],[3,5],[4,7]]
```

## ศุภเคราะห์ บาปเคราะห์ และเลขดาว

```ts
import { BENEFICS, MALEFICS, planetBody } from 'suriyayatra';

BENEFICS; // → [2,4,5,6] — จันทร์ พุธ พฤหัสบดี ศุกร์
MALEFICS; // → [1,3,7,8] — อาทิตย์ อังคาร เสาร์ ราหู
planetBody(8); // → 'rahu'
```

## เจ้าเรือนของภพ: `houseLord`

```ts
import { houseLord, natalChart, fromThaiTime, HOUSE_TH } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
houseLord(chart, 1); // → 4 — ลัคนากันย์ เจ้าเรือนตนุคือพุธ
houseLord(chart, 7); // → 5 — ภพปัตนิอยู่มีน เจ้าเรือนคือพฤหัสบดี
[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => houseLord(chart, h)); // → [4,6,3,5,7,7,5,3,6,4,2,1]
HOUSE_TH[6]; // → 'ปัตนิ'
```

## ตนุเศษ: `tanusesh`

นับจากราศีลัคนาไปถึงราศีของเจ้าเรือนลัคนา แล้วนับจากราศีนั้นไปถึงราศีของเจ้าเรือนราศีนั้น คูณสองจำนวนเข้าด้วยกัน หารด้วย 7 เศษคือดาวตนุเศษ (เศษ 0 = เสาร์)

```ts
import { tanusesh, natalChart, fromThaiTime } from 'suriyayatra';

tanusesh(natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) })); // → 7 — เสาร์ ตรงกับตำรา
```

## ข้อควรรู้

- `chartAspects`, `houseLord`, `tanusesh` รับ**ผลของ `natalChart`** ถ้าส่งวัตถุที่ขาดลัคนาหรือดาวดวงใด จะได้ `RangeError: Needs a natalChart() result with the ascendant and every body`
- ใช้กับดวงจร (ตำแหน่งดาววันนี้) เทียบดวงกำเนิดได้ โดยเอาเลขราศีจาก `positions(date)` มาเข้า `aspect(ราศีดวงจร, ราศีดวงเดิม)` เอง (ดู[บท 10](10-recipes.md#ดาวจรทำมุมกับดวงเดิม))
- ตำราที่ใช้: *กลวิธีพิจารณาดวงชาตา ตามหลักวิชาโหราศาสตร์*, *ตำราโหราศาสตร์* ฉบับพระราชทาน และ *โหราศาสตร์เบื้องต้น และ การใช้ฤกษ์* (ดู [SOURCES.md](../SOURCES.md)) ตรวจกับดวงตัวอย่างในตำราสองเล่มแล้ว
