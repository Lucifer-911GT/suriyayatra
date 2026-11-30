# 9. เครื่องมือสำหรับ AI และ CLI

โมเดลภาษา (LLM) คำนวณปฏิทินจันทรคติหรือสมผุสดาวเองไม่ได้แม่นยำ มักเดาผิด `suriyayatra/tools` ห่อการคำนวณของแพ็กเกจเป็น**เครื่องมือแบบ JSON เข้า JSON ออก** พร้อม JSON Schema ให้โมเดลเรียกใช้แทนการเดา โปรแกรมภาษาอื่น (Python, Go, PHP) เรียกผ่าน CLI ได้ด้วย

## รายชื่อเครื่องมือ

| เครื่องมือ | ทำอะไร | ข้อมูลเข้าหลัก |
|---|---|---|
| `thai_lunar_date` | วันจันทรคติ วันพระ ปีนักษัตร ของวันหนึ่ง | `date` |
| `holy_days` | วันพระทุกวันในช่วง (ไม่เกิน 400 วัน) | `from`, `to` |
| `buddhist_holy_days` | มาฆะ วิสาขะ อาสาฬหะ เข้า/ออกพรรษา ลอยกระทง ของปี พ.ศ. | `be` |
| `planet_positions` | สมผุสสิบดวง | `date`, `time`? |
| `sign_changes` | ดาวย้ายราศีในช่วง (ไม่เกิน 366 วัน) | `from`, `to`, `bodies`? |
| `retrogrades` | ช่วงดาวพักร์ (ไม่เกิน 3,660 วัน) | `from`, `to`, `bodies`? |
| `natal_chart` | ดวงกำเนิด: ลัคนา ดาวสิบดวง ภพ นักษัตร นวางศ์ ตรียางศ์ มาตรฐานดาว〔0.2.1〕 ตนุเศษ〔0.2.1〕 | `date`, `time`, `place`?, `sun`? |
| `rasi_chart` 〔0.2.1〕 | ดวงราศีจักรเป็นข้อความ SVG | `date`, `time`, ตัวเลือกภาพ |
| `taksa` | ทักษาจากวันเกิด | `date`, `time`? |
| `thai_day_rules` | ฤกษ์ตามตำราของวัน พร้อมฤกษ์บน | `date` |
| `sunrise` | เวลาอาทิตย์ขึ้นที่จังหวัดหรือพิกัด | `date`, `place` |

(`?` = ไม่บังคับ) 0.2.0 มีสิบเครื่องมือ 0.2.1 เพิ่ม `rasi_chart` เป็นสิบเอ็ด

### รูปแบบข้อมูลเข้า

- `date`: `{ year, month, day }` ปี **ค.ศ.** (บวก 543 เป็น พ.ศ.)
- `time`: `{ hour, minute }` **เวลาประเทศไทย** (UTC+7) 0–23 / 0–59 — ต่างจากไลบรารีที่ใช้นาฬิกาปฏิทินโหร
- `place`: `{ province }` (รหัสจังหวัด 10–96) **หรือ** `{ lat, lon }` ห้ามส่งทั้งสองแบบพร้อมกัน
- ไม่ใส่ `time` ใน `planet_positions` = 24:00 น. ปฏิทินโหร (เวลาที่ปฏิทินพิมพ์)
- ผลที่เป็นเวลาให้ทั้ง `almanacTime` (ปฏิทินโหร UTC+06:42) และ `thai` (เวลาประเทศไทย)

## ใช้ในโค้ด

```ts
import { getTools, getTool, executeTool, TOOL_LIMITS, TOOL_PROTOCOL_VERSION } from 'suriyayatra/tools';

getTools().length; // → 11
getTools().map((t) => t.name); // → ['thai_lunar_date','holy_days','buddhist_holy_days','planet_positions','sign_changes','retrogrades','natal_chart','rasi_chart','taksa','thai_day_rules','sunrise']
getTool('sunrise')?.inputSchema.$schema; // → 'https://json-schema.org/draft/2020-12/schema'
TOOL_LIMITS; // → { holyDays: 400, signChanges: 366, retrogrades: 3660 }
TOOL_PROTOCOL_VERSION; // → 1

executeTool('thai_lunar_date', { date: { year: 2026, month: 11, day: 24 } }); // → { ok: true, tool: 'thai_lunar_date', version: 1, data: { cs: 1388, month: 12, secondEighth: false, phase: 'waxing', day: 15, monthDays: 30, holyDay: true, label: 'ขึ้น 15 ค่ำ เดือน 12', yearAnimal: 'มะเมีย' } }

executeTool('retrogrades', { bodies: ['venus'], from: { year: 2026, month: 1, day: 1 }, to: { year: 2026, month: 12, day: 31 } }); // → { ok: true, tool: 'retrogrades', version: 1, data: [{ body: 'venus', start: { year: 2026, month: 10, day: 13 }, end: { year: 2026, month: 11, day: 24 }, days: 42 }] }

executeTool('sunrise', { date: { year: 2026, month: 11, day: 24 }, place: { province: 10 } }); // → { ok: true, tool: 'sunrise', version: 1, data: { thaiTime: '06:22', almanacMinute: 363.7, province: 'กรุงเทพมหานคร' } }
```

- `getTools()` คืนรายการ `{ name, description, inputSchema, outputSchema }` ที่ freeze แล้ว schema เป็น **JSON Schema 2020-12** มี `$schema` กำกับ
- `getTool(name)` คืนเครื่องมือเดียวหรือ `undefined`

## รูปแบบผลลัพธ์ (envelope)

`executeTool(name, args)` **ไม่ throw เลย** คืนหนึ่งในสองรูปแบบ:

```ts no-run
{ ok: true,  tool: string, version: 1, data: unknown }
{ ok: false, tool: string, version: 1, error: { code, message, path? } }
```

| `error.code` | เมื่อไร |
|---|---|
| `unknown_tool` | ไม่มีเครื่องมือชื่อนี้ (`tool` จะเป็น `'unknown'`) |
| `invalid_input` | ไม่ผ่าน schema: ผิดชนิด เกินช่วง ขาดฟิลด์ที่บังคับ หรือมีฟิลด์ที่ไม่รู้จัก `path` บอกตำแหน่ง |
| `out_of_range` | ผ่าน schema แต่การคำนวณปฏิเสธ เช่นวันที่นอกช่วงปฏิทินจันทรคติ ช่วงวันยาวเกินเพดาน |
| `internal` | การคำนวณล้มเหลวโดยไม่คาดคิด (ไม่ควรเกิด) |

```ts
import { executeTool } from 'suriyayatra/tools';

executeTool('thai_lunar_date', { date: { year: 2026, month: 13, day: 1 } }).error; // ⊇ { code: 'invalid_input', message: '/date/month must be ≤ 12', path: '/date/month' }
executeTool('thai_lunar_date', { date: { year: 1700, month: 1, day: 1 } }).error?.code; // → 'out_of_range'
executeTool('natal_chart', { date: { year: 1961, month: 4, day: 2 }, time: { hour: 16, minute: 30 }, extra: 1 }).error?.message; // → '/ has a field that is not allowed'
executeTool('holy_days', { from: { year: 2026, month: 1, day: 1 }, to: { year: 2027, month: 6, day: 1 } }).error?.message; // → 'The span is longer than this tool allows (400 days); split it'
executeTool('nope', {}); // → { ok: false, tool: 'unknown', version: 1, error: { code: 'unknown_tool', message: 'No tool by that name; see getTools()' } }
```

ส่ง `error` กลับให้โมเดลได้ตรง ๆ ข้อความไม่สะท้อนค่าที่ส่งเข้ามา และบอกพอให้โมเดลแก้ข้อมูลแล้วเรียกใหม่

## ความปลอดภัย

เครื่องมือออกแบบมาสำหรับข้อมูลที่ไม่ได้มาจากคุณเอง เช่นอาร์กิวเมนต์ที่โมเดลเขียน:

- อาร์กิวเมนต์ถูกคัดลอกเป็น JSON ล้วนครั้งเดียวก่อนตรวจ (getter และ proxy อ่านครั้งเดียวหรือถูกปฏิเสธ) สิ่งที่ตรวจคือสิ่งที่รันจริง
- ปฏิเสธฟิลด์ที่ไม่รู้จัก (รวม `__proto__`) ชนิดผิด และตัวเลขนอกช่วง
- ช่วงวันมีเพดานตายตัว (`TOOL_LIMITS`) **ผู้เรียกเพิ่มไม่ได้** ไม่มีอาร์กิวเมนต์ `maxDays`
- `rasi_chart` ขนาดภาพ 200–1200 px (ไลบรารีได้ถึง 4000) ตั้งสี ชื่อภาพ หรือลายน้ำไม่ได้ ภาพมีลายน้ำค่าเริ่มต้นเสมอ

## ต่อกับโมเดล AI

schema ส่งให้ API ของโมเดลได้เกือบตรง ๆ ต่างกันแค่ชื่อฟิลด์ของแต่ละผู้ให้บริการ

### Anthropic (Claude) Messages API

```ts no-run
import Anthropic from '@anthropic-ai/sdk';
import { getTools, executeTool } from 'suriyayatra/tools';

const client = new Anthropic();
const tools = getTools().map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));

const messages = [{ role: 'user', content: 'วันพระถัดไปหลัง 24 พ.ย. 2569 คือวันไหน' }];
for (;;) {
  const res = await client.messages.create({ model: 'claude-sonnet-5-5', max_tokens: 1024, tools, messages });
  messages.push({ role: 'assistant', content: res.content });
  const calls = res.content.filter((b) => b.type === 'tool_use');
  if (calls.length === 0) break;
  messages.push({
    role: 'user',
    content: calls.map((c) => ({
      type: 'tool_result',
      tool_use_id: c.id,
      content: JSON.stringify(executeTool(c.name, c.input)),
    })),
  });
}
```

### OpenAI-compatible (OpenAI, Groq, …)

```ts no-run
import { getTools, executeTool } from 'suriyayatra/tools';

// บาง API ไม่รับคีย์ $schema ในพารามิเตอร์ ให้ตัดออกก่อน
const tools = getTools().map(({ name, description, inputSchema }) => {
  const { $schema, ...parameters } = inputSchema;
  return { type: 'function', function: { name, description, parameters } };
});

// เมื่อโมเดลตอบ tool_calls:
for (const call of message.tool_calls ?? []) {
  const result = executeTool(call.function.name, JSON.parse(call.function.arguments));
  messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
}
```

คำแนะนำ:

- **ส่งเฉพาะเครื่องมือที่ต้องใช้** แต่ละ schema กินโทเค็น แชตที่ถามเรื่องวันพระไม่จำเป็นต้องมี `rasi_chart`
- `rasi_chart` คืน SVG ยาวหลายพันตัวอักษร **อย่าส่งกลับเข้าโมเดล** ให้แอปแสดงภาพเอง แล้วบอกโมเดลแค่ว่าแสดงแล้ว
- บอกโมเดลใน system prompt ว่าวันที่ในเครื่องมือเป็น ค.ศ. และเวลาเป็นเวลาไทย ลดการแปลง พ.ศ. ผิด

## CLI

ติดตั้งแพ็กเกจแล้วใช้คำสั่ง `suriyayatra` (หรือ `npx suriyayatra`) ได้:

```bash
npx suriyayatra tools                                # รายชื่อเครื่องมือและคำอธิบาย
npx suriyayatra schema natal_chart                   # JSON Schema ขาเข้าและขาออก
echo '{"be": 2569}' | npx suriyayatra call buddhist_holy_days
npx suriyayatra call natal_chart --input birth.json

# ดวงราศีจักรเป็นไฟล์ภาพ
echo '{"date":{"year":1961,"month":4,"day":2},"time":{"hour":16,"minute":30},"place":{"province":10},"rulers":true}' \
  | npx suriyayatra call rasi_chart | jq -r .data.svg > chart.svg
```

| exit code | ความหมาย | stdout / stderr |
|---|---|---|
| 0 | สำเร็จ | envelope `ok: true` บน stdout |
| 1 | เครื่องมือปฏิเสธข้อมูล (รวม JSON ไม่ถูกต้อง ไม่รู้จักเครื่องมือ) | envelope `ok: false` บน stdout |
| 2 | ใช้คำสั่งผิด | วิธีใช้บน stderr |

- ข้อมูลเข้าอ่านจาก `--input <ไฟล์>` หรือ stdin (ว่าง = `{}`) ไม่เกิน 1 MB อ่านเป็นช่วง ๆ และหยุดทันทีที่เกิน
- เขียนออกเฉพาะ stdout และ stderr ไม่เขียนไฟล์

### เรียกจาก Python

```python
import json, subprocess

def suriyayatra(tool: str, args: dict) -> dict:
    p = subprocess.run(["npx", "suriyayatra", "call", tool], input=json.dumps(args),
                       capture_output=True, text=True)
    if p.returncode == 2:
        raise RuntimeError(p.stderr)
    return json.loads(p.stdout)   # envelope: {"ok": ..., "data" | "error": ...}

suriyayatra("thai_lunar_date", {"date": {"year": 2026, "month": 11, "day": 24}})
```

การเรียกผ่าน CLI เริ่มโปรเซส Node ใหม่ทุกครั้ง (ราว 50–100 มิลลิวินาที) ถ้าเรียกถี่ ควรเขียนเซิร์ฟเวอร์ Node เล็ก ๆ ที่เรียก `executeTool` แทน
