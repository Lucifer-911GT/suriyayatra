# 1. เริ่มต้น

## ติดตั้ง

```bash
npm install suriyayatra
```

- ไม่มี dependency ตอนรัน ไม่มี install script
- ใช้ได้กับ Node.js 18 ขึ้นไป เบราว์เซอร์ Deno และ Bun
- มี type ของ TypeScript มาในแพ็กเกจ ไม่ต้องลง `@types` เพิ่ม
- `"sideEffects": false` ตัว bundler (Vite, webpack, esbuild) ตัดฟังก์ชันที่ไม่ได้ใช้ออกได้

## นำเข้า (import)

แพ็กเกจมีสองทางเข้า:

| ทางเข้า | ใช้ทำอะไร |
|---|---|
| `suriyayatra` | ฟังก์ชันคำนวณทั้งหมด |
| `suriyayatra/tools` | เครื่องมือแบบ JSON สำหรับ AI และโปรแกรมภาษาอื่น ([บท 9](09-tools-cli.md)) |

```ts
// ES modules (Node, เบราว์เซอร์ผ่าน bundler, Deno, Bun)
import { toThaiLunar, positions } from 'suriyayatra';
import { getTools, executeTool } from 'suriyayatra/tools';
```

```js
// CommonJS
const { toThaiLunar, positions } = require('suriyayatra');
const { executeTool } = require('suriyayatra/tools');
```

ในเบราว์เซอร์แบบไม่ใช้ bundler นำเข้าผ่าน CDN ที่แปลงแพ็กเกจ npm เป็น ES module ได้ เช่น `import { toThaiLunar } from 'https://esm.sh/suriyayatra'`

## ตัวอย่างแรก

```ts
import { toThaiLunar, positions, clock, signChanges } from 'suriyayatra';

// วันที่จันทรคติของ 24 พฤศจิกายน 2026 (พ.ศ. 2569)
toThaiLunar({ year: 2026, month: 11, day: 24 }).label; // → 'ขึ้น 15 ค่ำ เดือน 12'
toThaiLunar({ year: 2026, month: 11, day: 24 }).holyDay; // → true

// สมผุสอาทิตย์ ณ 24:00 น. ของวันนั้น (เวลาที่ปฏิทินโหราศาสตร์พิมพ์)
positions({ year: 2026, month: 11, day: 24 }).sun; // → { longitude: 13062, sign: 7, signTh: 'พิจิก', degree: 7, minute: 42 }

// อาทิตย์ย้ายเข้าพิจิกวันไหน เวลาเท่าไร (นาฬิกาปฏิทินโหร)
signChanges({ year: 2026, month: 11, day: 17 }, ['sun']).map((c) => clock(c.minute)); // → ['09:44']
```

สามบรรทัดนี้แสดงหลักการที่ใช้ทั้งแพ็กเกจ:

1. **วันที่เป็นวัตถุ `{ year, month, day }`** ปี ค.ศ. เดือน 1–12 ไม่ใช่ `Date` ของ JavaScript (ส่ง `Date` ได้ในบางฟังก์ชัน ดู[บท 2](02-concepts.md))
2. **ตำแหน่งดาวเป็นลิปดา** จาก 0° เมษ มี `sign`, `degree`, `minute` แยกไว้ให้
3. **เวลาที่ออกมาเป็นนาฬิกาปฏิทินโหร (UTC+06:42)** ถ้าจะแสดงเป็นเวลาประเทศไทยใช้ `toThaiClock(moment)` (บวก 18 นาทีให้) ดู[บท 2](02-concepts.md#นาฬิกาสองแบบ)

## TypeScript

ทุก type ที่ใช้ในคู่มือ import ได้จาก `'suriyayatra'`:

```ts no-run
import type { YMD, Moment, Body, Position, ThaiLunarDate, NatalChart } from 'suriyayatra';

function label(d: YMD): string {
  return toThaiLunar(d).label;
}
```

ค่าคงที่ที่เป็นตาราง (`BODIES`, `SIGN_TH`, `DIGNITIES` ฯลฯ) เป็น `readonly` และถูก freeze ทั้งชั้น แก้ไขไม่ได้ทั้งตอนคอมไพล์และตอนรัน

## เวอร์ชันและสัญญาอนุญาต

- ตั้งแต่ 0.2.0 ใช้ **Apache-2.0** ถ้าแจกจ่ายต่อ (รวมถึงในไฟล์ bundle ของเว็บ) ต้องคงข้อความในไฟล์ [NOTICE](../NOTICE) ไว้ ดู[บท 12](12-limits-faq.md#สัญญาอนุญาต)
- 0.1.0–0.1.3 เป็น MIT
- การเปลี่ยนแปลงแต่ละเวอร์ชันอยู่ใน [CHANGELOG.md](../CHANGELOG.md) การอัปเกรดจาก 0.1.x อยู่ใน[บท 12](12-limits-faq.md#อัปเกรดจาก-01x-เป็น-02x)
