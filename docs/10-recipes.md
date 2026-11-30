# 10. สูตรใช้งานจริง

ตัวอย่างในบทนี้รวมหลายฟังก์ชันเข้าด้วยกันเป็นงานที่แอปมักต้องทำ ทุกชิ้นรันได้จริง

## แปลงเวลาปฏิทินโหรเป็นเวลาประเทศไทย

ฟังก์ชันที่คืนเวลา (`signChanges`, `ingresses`, `moonNakshatras`, `risingSchedule`) ใช้นาฬิกาปฏิทินโหร ถ้าจะแสดงเป็นเวลาไทยต้องบวก 18 นาทีและดูการข้ามวัน:

```ts
import { THAI_TIME_OFFSET_MINUTES, LMT_OFFSET_MINUTES, MINUTES_PER_DAY, clock, fromJdn, type Moment } from 'suriyayatra';

const ALMANAC_TO_THAI = THAI_TIME_OFFSET_MINUTES - LMT_OFFSET_MINUTES; // 18

function toThaiClock(m: Moment) {
  const total = m.minute + ALMANAC_TO_THAI;
  const days = Math.floor(total / MINUTES_PER_DAY);
  return { date: fromJdn(m.jdn + days), time: clock(total - days * MINUTES_PER_DAY) };
}

toThaiClock({ jdn: 2461362, minute: 584 }); // → { date: { year: 2026, month: 11, day: 17 }, time: '10:02' } — อาทิตย์ย้ายเข้าพิจิก 09:44 น. ปฏิทินโหร
toThaiClock({ jdn: 2461362, minute: 1430 }); // → { date: { year: 2026, month: 11, day: 18 }, time: '00:08' } — ข้ามเที่ยงคืน
```

## ปฏิทินรายเดือน

ข้อมูลหนึ่งช่องวันในปฏิทิน: วันจันทรคติ วันพระ วันห้าม และดาวย้ายราศี

```ts
import { toJdn, fromJdn, toThaiLunar, thaiDayRules, ingresses, BODY_TH, SIGN_TH } from 'suriyayatra';

function monthGrid(year: number, month: number) {
  const first = toJdn({ year, month, day: 1 });
  const nextMonth = month === 12 ? { year: year + 1, month: 1, day: 1 } : { year, month: month + 1, day: 1 };
  const last = toJdn(nextMonth) - 1;
  // ดาวย้ายราศีทั้งเดือนในการเรียกครั้งเดียว (ไม่รวมจันทร์ ซึ่งย้ายทุก 2–3 วัน)
  const moves = ingresses(['sun', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'uranus'], fromJdn(first), fromJdn(last));
  const days = [];
  for (let j = first; j <= last; j++) {
    const date = fromJdn(j);
    const lunar = toThaiLunar(date);
    const rules = thaiDayRules(date);
    days.push({
      day: date.day,
      lunar: lunar.label,
      holyDay: lunar.holyDay,
      ban: rules.bans.length > 0,
      moves: moves.filter((e) => e.at.jdn === j).map((e) => `${BODY_TH[e.body]} ย้ายเข้า${SIGN_TH[e.to]}`),
    });
  }
  return days;
}

const nov = monthGrid(2026, 11);
nov.length; // → 30
nov[16]; // → { day: 17, lunar: 'ขึ้น 8 ค่ำ เดือน 12', holyDay: true, ban: true, moves: ['อาทิตย์ ย้ายเข้าพิจิก'] }
```

### ดาวพักร์ในปฏิทินรายเดือน

อย่าเรียก `isRetrograde` ทีละวัน (แต่ละครั้งไล่ราว 320 วัน) เรียก `retrogrades` ครั้งเดียวแล้วเทียบช่วง:

```ts
import { retrogrades, toJdn, RETROGRADE_BODIES } from 'suriyayatra';

const from = { year: 2026, month: 11, day: 1 };
const to = { year: 2026, month: 11, day: 30 };
const periods = retrogrades(RETROGRADE_BODIES, from, to);

function retroOn(date: { year: number; month: number; day: number }) {
  const j = toJdn(date);
  return periods.filter((p) => toJdn(p.start) <= j && j <= toJdn(p.end)).map((p) => p.body);
}

retroOn({ year: 2026, month: 11, day: 20 }); // → ['saturn','uranus','venus']
retroOn({ year: 2026, month: 11, day: 30 }); // → ['uranus']
```

## ให้คะแนนวันจากฤกษ์ตามตำรา

แพ็กเกจให้ข้อเท็จจริง การให้น้ำหนักเป็นของแอป ตัวอย่างนี้เป็นแบบง่าย ปรับตามสำนักที่แอปอ้างอิง:

```ts
import { thaiDayRules, type ThaiDayRules } from 'suriyayatra';

function dayScore(r: ThaiDayRules): number {
  let score = 3;
  if (r.good.includes('amrit')) score += 2;
  else if (r.good.length > 0) score += 1;
  if (r.kala.includes('thongchai') || r.kala.includes('athibodi')) score += 1;
  if (r.kala.includes('ubat') || r.kala.includes('lokawinat')) score -= 1;
  if (r.bad.length >= 4) score -= 1;
  score = Math.max(1, Math.min(5, score));
  return r.bans.length > 0 ? Math.min(score, 2) : score;   // วันห้ามไม่เกิน 2
}

dayScore(thaiDayRules({ year: 2026, month: 12, day: 14 })); // → 4
dayScore(thaiDayRules({ year: 2026, month: 11, day: 4 })); // → 2
```

## ดวงกำเนิดจากฟอร์ม

ผู้ใช้กรอกวันเกิด เวลาเกิด (อาจไม่ทราบ) และจังหวัด:

```ts
import { natalChart, fromThaiTime, provinceSunrise, birthTaksa, positions, type YMD } from 'suriyayatra';

interface BirthForm { date: YMD; time?: { hour: number; minute: number }; province?: number }

function reading(form: BirthForm) {
  const taksa = birthTaksa(form.date, form.time?.hour, form.time?.minute);
  if (!form.time) {
    // ไม่ทราบเวลาเกิด: ไม่มีลัคนาและภพ ใช้ได้แค่ราศีของดาว (จันทร์อาจคลาดราศีได้ในวันที่จันทร์ย้าย)
    return { taksa, sunSign: positions(form.date).sun.signTh, chart: null };
  }
  const at = fromThaiTime(form.date, form.time.hour, form.time.minute);
  const sunrise = form.province ? provinceSunrise(form.province, form.date) : undefined;
  return { taksa, sunSign: null, chart: natalChart({ at, sunrise }) };
}

reading({ date: { year: 1961, month: 4, day: 2 }, time: { hour: 16, minute: 30 }, province: 10 }).chart?.ascendant.signTh; // → 'กันย์'
reading({ date: { year: 1961, month: 4, day: 2 } }).sunSign; // → 'มีน'
```

ข้อควรระวัง:

- `provinceSunrise` ใช้วันของ**ปฏิทินโหร** ถ้าเกิดหลังเที่ยงคืนแต่ก่อน 00:18 น. เวลาไทย วันบนนาฬิกาปฏิทินโหรยังเป็นวันก่อน ส่วนต่างของเวลาอาทิตย์ขึ้นระหว่างสองวันติดกันน้อยกว่า 1 นาที จึงไม่กระทบผลในทางปฏิบัติ
- ถ้าต้องการแม่นที่สุดตามตำราที่แอปใช้ กำหนด `sun: 'sunrise'` หรือ `'birth'` ให้ชัด (ดู[บท 5](05-natal.md#ลัคนา-ascendant))

## ดาวจรทำมุมกับดวงเดิม

เทียบราศีของดาวจรวันนี้กับดวงเดิม ด้วย `aspect` 〔0.2.1〕:

```ts
import { natalChart, fromThaiTime, positions, aspect, ASPECT_TH, BODY_TH, type Body } from 'suriyayatra';

const natal = natalChart({ at: fromThaiTime({ year: 1961, month: 4, day: 2 }, 16, 30) });
const now = positions({ year: 2026, month: 11, day: 26 });
const slow: Body[] = ['jupiter', 'saturn', 'rahu'];

const hits = [];
for (const t of slow) {
  for (const n of ['sun', 'moon'] as Body[]) {
    const kind = aspect(now[t].sign, natal.bodies[n].sign);
    if (kind === 'kum' || kind === 'leng') hits.push(`${BODY_TH[t]}จร${ASPECT_TH[kind]}${BODY_TH[n]}เดิม`);
  }
}
hits; // → ['เสาร์จรกุมอาทิตย์เดิม']
```

## แจ้งเตือนดาวย้ายราศีล่วงหน้า

งานตามเวลา (cron) วันละครั้ง หาดาวที่จะย้ายราศีในเจ็ดวันข้างหน้า:

```ts
import { ingresses, thaiDay, fromJdn, toJdn, BODY_TH, SIGN_TH, clock, momentDate } from 'suriyayatra';

function nextWeekMoves(now: Date) {
  const today = thaiDay(now);
  const end = fromJdn(toJdn(today) + 7);
  return ingresses(['sun', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu'], today, end)
    .map((e) => {
      const d = momentDate(e.at);
      return `${d.day}/${d.month} ${clock(e.at.minute)} น. (ปฏิทินโหร) ${BODY_TH[e.body]}ย้ายเข้า${SIGN_TH[e.to]}`;
    });
}

nextWeekMoves(new Date('2026-11-15T03:00:00Z')); // → ['17/11 09:44 น. (ปฏิทินโหร) อาทิตย์ย้ายเข้าพิจิก', '22/11 05:05 น. (ปฏิทินโหร) ราหูย้ายเข้ามกร']
```

## ใช้บนเซิร์ฟเวอร์

- **แปลงข้อผิดพลาดเป็น HTTP 400**: ทุกข้อมูลที่ผิดเป็น `RangeError` ที่ข้อความไม่สะท้อนค่าที่ส่งมา ส่งข้อความกลับได้
- **อย่ารับ `maxDays` จากผู้ใช้ตรง ๆ** กำหนดเพดานของแอปเอง
- **รับเฉพาะฟิลด์ที่รู้จัก** แล้วสร้างวัตถุใหม่ส่งเข้าไลบรารี (หรือใช้ `executeTool` ที่ตรวจ schema ให้)

```ts no-run
// ตัวอย่าง route ใน Next.js
import { toThaiLunar } from 'suriyayatra';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const date = { year: Number(q.get('y')), month: Number(q.get('m')), day: Number(q.get('d')) };
  try {
    return Response.json(toThaiLunar(date));
  } catch (e) {
    if (e instanceof RangeError) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
```

ใช้ `executeTool` แทนได้เมื่ออยากได้การตรวจ schema และเพดานที่ตายตัว:

```ts
import { executeTool } from 'suriyayatra/tools';

function handle(body: unknown) {
  const r = executeTool('holy_days', body);
  return { status: r.ok ? 200 : r.error.code === 'internal' ? 500 : 400, body: r };
}

handle({ from: { year: 2026, month: 11, day: 1 }, to: { year: 2026, month: 11, day: 30 } }).status; // → 200
handle({ from: { year: 2026, month: 11, day: 1 } }).status; // → 400
```

## แคช

ผลขึ้นกับข้อมูลเข้าเท่านั้น (ไม่มีสถานะ ไม่อ่านนาฬิกาเครื่อง) จึงแคชได้ตลอดไป:

| ข้อมูล | คีย์แคช | ข้อแนะนำ |
|---|---|---|
| ปฏิทินรายเดือน | ปี-เดือน | สร้างล่วงหน้าหรือเก็บในฐานข้อมูล ใช้ซ้ำได้ทุกผู้ใช้ |
| ดาวย้ายราศี ดาวพักร์ | ช่วงวัน | คำนวณทีละ 1–2 ปีเก็บไว้ แล้วกรองตามวันที่ต้องการ |
| ดวงกำเนิด | วันเวลาเกิด + จังหวัด + วิธี `sun` | เก็บกับโปรไฟล์ผู้ใช้ |
| SVG ดวงราศีจักร | ข้อมูลดวง + ตัวเลือก | ไฟล์ใหญ่ราว 5–9 KB ควรแคชที่ CDN |

ตารางภายใน (เช่นชนิดปีและวันเริ่มปีจันทรคติ) แพ็กเกจแคชไว้ให้แล้ว และจำกัดไว้เฉพาะปีที่รองรับ หน่วยความจำจึงไม่โตไม่สิ้นสุด

## ความเร็วโดยประมาณ

วัดบนเครื่องทดสอบ (Node 22) เป็นลำดับขนาด:

| การเรียก | เวลา |
|---|---|
| `toThaiLunar`, `positions`, `natalChart`, `thaiDayRules` | ต่ำกว่า 1 ms |
| `rasiChartSvg` | ราว 8 ms |
| `signChanges` สิบดวง 1 วัน | ราว 20 ms |
| `retrogrades` หกดวง 10 ปี | ราว 20 ms |
| `holyDays` ทั้งช่วงที่รองรับ (350 ปี) | ราว 0.1 วินาที |
| `ingresses` สิบดวง 10 ปี (ช้าที่สุดที่ค่าเริ่มต้นยอม) | 0.15–0.5 วินาที |
