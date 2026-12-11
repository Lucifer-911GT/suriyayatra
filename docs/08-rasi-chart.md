# 8. ดวงราศีจักร (SVG) 〔0.2.1〕

`rasiChartSvg(chart, options?)` วาดดวงราศีจักรแบบไทยจากผลของ `natalChart` เป็น**ข้อความ SVG** ตามแบบในตำรา: วงกลมมีสี่เหลี่ยมตรงกลาง เมษอยู่ช่องบนเหนือสี่เหลี่ยม ราศีเวียนทวนเข็มนาฬิกา ดาวเป็นเลขไทย ลัคนาเป็น ล และองศาอาทิตย์อยู่ในช่องกลาง

| ค่าเริ่มต้น (แบบในตำรา) | เปิดตัวเลือกครบ |
|---|---|
| ![ดวงราศีจักรแบบในตำรา](rasi-chart.svg) | ![ดวงเดียวกันเปิดเจ้าเรือน ชื่อภพ ดวงจร พักร์ และตนุเศษ](rasi-chart-options.svg) |

## ใช้งาน

```ts
import { natalChart, fromThaiTime, rasiChartSvg, positions, readRasiWatermark } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });

const svg = rasiChartSvg(chart); // แบบในตำรา 600×600 px
svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"'); // → true
readRasiWatermark(svg); // → 'suriyayatra'

const full = rasiChartSvg(chart, {
  rulers: true,
  houses: true,
  tanusesh: true,
  transit: positions({ year: 2026, month: 11, day: 26 }),
  size: 800,
});
full.includes('viewBox="0 0 800 800"'); // → true
```

## ตัวเลือก (`RasiChartOptions`)

| ตัวเลือก | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `size` | 600 | กว้างและสูงเป็นพิกเซล 200–4000 |
| `center` | `'sun'` | ช่องกลางแสดงองศาของ `'sun'` (แบบตำรา) `'ascendant'` หรือ `'none'` |
| `centerLabel` | `false` | เขียนคำ "อาทิตย์" หรือ "ลัคนา" เหนือองศาในช่องกลาง (ตำราเขียนแค่ตัวเลข) |
| `rulers` | `false` | เลขเจ้าเรือนเล็ก ๆ ข้างสี่เหลี่ยม (กุมภ์แสดง ๗-๘) |
| `houses` | `false` | ชื่อภพ (ตนุ … วินาศ) รอบดวง นับจากลัคนา |
| `tanusesh` | `false` | ทำเครื่องหมาย × ที่ดาวตนุเศษ |
| `retrograde` | `[]` | ดาวดวงเดิมที่จะทำเครื่องหมาย พ (พักร์) |
| `transit` | `null` | ตำแหน่งดวงจร เช่น `positions(date)` เขียนไว้นอกวงตามราศี |
| `transitRetrograde` | `[]` | ดาวจรที่จะทำเครื่องหมาย พ |
| `title` | `'ดวงราศีจักร'` | ชื่อภาพสำหรับโปรแกรมอ่านหน้าจอ ไม่เกิน 200 ตัวอักษร ห้ามมีอักขระควบคุม |
| `colors` | `RASI_CHART_COLORS` | เปลี่ยนสีบางส่วนได้ (ดูด้านล่าง) |
| `watermark` | `'suriyayatra'` | ข้อความลายน้ำ 1–64 ตัวอักษร บรรทัดเดียว หรือ `false`/`null` เพื่อปิด |

**พักร์ของดวงเดิม** — `rasiChartSvg` ไม่คำนวณเองว่าดาวดวงไหนพักร์ ผู้เรียกต้องบอกผ่าน `retrograde` เช่น:

```ts
import { natalChart, fromThaiTime, rasiChartSvg, isRetrograde, RETROGRADE_BODIES } from 'suriyayatra';

const birth = { year: 1961, month: 4, day: 2 };
const chart = natalChart({ at: fromThaiTime(birth, 16, 30) });
const retro = RETROGRADE_BODIES.filter((b) => isRetrograde(b, birth));
const svg = rasiChartSvg(chart, { retrograde: retro });
svg.length > 0; // → true
```

(เครื่องมือ `rasi_chart` ใน[บท 9](09-tools-cli.md) ทำขั้นนี้ให้เองเมื่อส่ง `retrograde: true`)

## สี

```ts
import { RASI_CHART_COLORS } from 'suriyayatra';

RASI_CHART_COLORS; // → { canvas: '#fffdf7', background: '#fffdf7', ring: '#f6efe0', signText: '#7a4b12', line: '#3b3b3b', body: '#1f2a44', lagna: '#b3261e', ruler: '#2f7d4a', house: '#9a6a2f', transit: '#3d5a99', mark: '#b3261e', centre: '#1f2a44' }
```

| ชื่อ | ใช้กับ |
|---|---|
| `canvas` | พื้นสี่เหลี่ยมนอกวงแหวน (มุมภาพ ชื่อภพ ดวงจร) ถ้าไม่ส่งจะใช้สีเดียวกับ `background` รับ `'none'` หรือ `'transparent'` เพื่อไม่วาดพื้นนี้เลย |
| `background` | พื้นในวง |
| `ring` | แถบวงนอกที่เขียนชื่อราศี |
| `signText` | ชื่อราศี |
| `line` | เส้นวงและเส้นแบ่งช่อง |
| `body` | เลขดาวดวงเดิม |
| `lagna` | ตัว ล |
| `ruler` | เลขเจ้าเรือน |
| `house` | ชื่อภพ |
| `transit` | เลขดาวจร |
| `mark` | เครื่องหมาย พ และ × |
| `centre` | องศาในช่องกลาง |

ส่งเฉพาะสีที่ต้องการเปลี่ยน รับเฉพาะรหัส hex `#rgb`, `#rrggbb`, `#rrggbbaa` (`canvas` รับ `'none'` และ `'transparent'` เพิ่ม) ชื่อสีที่ไม่รู้จัก throw `RangeError`

```ts
import { natalChart, fromThaiTime, rasiChartSvg } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
rasiChartSvg(chart, { colors: { background: '#0b2b33', line: '#ffffff', body: '#ffe08a' } }).includes('#0b2b33'); // → true
```

วางผังบนการ์ดหรือพื้นสีอื่น: ตั้ง `canvas: 'none'` มุมนอกวงแหวนจะโปร่งให้เห็นพื้นด้านหลัง ส่วนในวงยังเป็นสี `background` ชื่อภพ ดวงจร และลายน้ำยังวาดตามปกติ จึงควรเลือกสี `house` และ `transit` ให้อ่านออกบนพื้นนั้น

```ts
import { natalChart, fromThaiTime, rasiChartSvg } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
rasiChartSvg(chart, { colors: { canvas: 'none', background: '#ffffff' } }).includes('<rect'); // → false
```

## ลายน้ำ

ลายน้ำมีสองชั้น:

1. **ข้อความจางมาก** ปูทแยงทั่วภาพ ต่างจากพื้นหลังราว 1–2 ระดับสีจาก 255 ตามองแทบไม่เห็นแม้ขยายภาพ แต่ดึง contrast แล้วอ่านได้ อยู่รอดการแคปหน้าจอและการบันทึกเป็น JPEG (ถ้าบีบอัดแรง ย่อเล็กมาก หรือครอปบางส่วน อาจหายไป)
2. **ข้อความเดียวกันใน `<metadata>`** อ่านกลับด้วย `readRasiWatermark(svg)` อยู่ตราบที่ไฟล์ SVG ไม่ถูกแก้

```ts
import { natalChart, fromThaiTime, rasiChartSvg, readRasiWatermark } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
readRasiWatermark(rasiChartSvg(chart, { watermark: 'TarotVibe-8f3a' })); // → 'TarotVibe-8f3a'
readRasiWatermark(rasiChartSvg(chart, { watermark: false })); // → null
readRasiWatermark('<svg/>'); // → null
```

**ลายน้ำไม่ใช่ลายเซ็น** ไลบรารีเปิดซอร์สและไฟล์ SVG แก้ได้ ลายน้ำ "suriyayatra" บอกได้แค่ว่าภาพมาจากไลบรารีนี้ ถ้าต้องพิสูจน์ว่าภาพมาจากบริการของคุณ ให้ใส่รหัสที่มีแต่คุณสร้างได้ เช่น HMAC ของข้อมูลดวงด้วยกุญแจลับ (ตัดให้ไม่เกิน 64 ตัวอักษร) แล้วตรวจด้วยกุญแจเดียวกัน:

```ts no-run
import { createHmac } from 'node:crypto';

const key = process.env.CHART_SIGNING_KEY!;               // เก็บเป็นความลับบนเซิร์ฟเวอร์
const payload = JSON.stringify({ date, time, province });  // ข้อมูลที่ใช้สร้างดวง
const mark = createHmac('sha256', key).update(payload).digest('base64url').slice(0, 32);
const svg = rasiChartSvg(chart, { watermark: mark });

// ตรวจภายหลัง: สร้าง mark ใหม่จากข้อมูลเดิม แล้วเทียบกับ readRasiWatermark(svg)
```

## แสดงผลบนเว็บ

SVG ที่ได้**ไม่มีสคริปต์ ลิงก์ภายนอก หรือ stylesheet** ทุกสไตล์อยู่ที่ attribute ของแต่ละ element ข้อความทุกตัว escape แล้ว และ id สร้างจากเนื้อหา สองดวงในหน้าเดียวกันจึงไม่ชนกัน ใช้ได้ทุกแบบ:

```ts no-run
// 1. <img> ผ่าน data URL (ปลอดภัยที่สุด แยกจากหน้าเว็บทั้งหมด)
img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// 2. วางลงหน้าเว็บตรง ๆ (React)
<div dangerouslySetInnerHTML={{ __html: svg }} />

// 3. API ที่ส่งภาพ
return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8' } });
```

ภาพไม่ฝังฟอนต์ ใช้ฟอนต์ที่เครื่องผู้ชมมี ตามลำดับ `Sarabun, 'Noto Sans Thai', Thonburi, 'Leelawadee UI', sans-serif` ถ้าจะแปลงเป็น PNG บนเซิร์ฟเวอร์ (เช่นเพื่อแชร์ใน LINE) เครื่องที่แปลงต้องมีฟอนต์ไทยตัวใดตัวหนึ่งในรายการนี้

## ข้อผิดพลาดที่พบบ่อย

```ts
import { natalChart, fromThaiTime, rasiChartSvg } from 'suriyayatra';

const chart = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
function reason(f: () => unknown) { try { f(); return 'ok'; } catch (e) { return (e as Error).message; } }

reason(() => rasiChartSvg(chart, { size: 100 })); // → 'size must be a whole number 200–4000'
reason(() => rasiChartSvg(chart, { colors: { background: 'red' } })); // → 'Colours must be #rgb, #rrggbb or #rrggbbaa'
reason(() => rasiChartSvg(chart, { retrograde: ['pluto' as never] })); // → 'retrograde must be a list of body names'
reason(() => rasiChartSvg({} as never)); // → 'rasiChartSvg needs a natalChart() result'
```
