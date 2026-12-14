#!/usr/bin/env node
/* Генерация обложки через ProxyAPI (seedream) + наложение текста Pillow-скриптом отдельно. */
const fs = require('fs');
const path = require('path');

// Ключ не хранится в коде: берём из переменной окружения PROXYAPI_KEY
// или из файла tg/proxyapi-key.txt (он в .gitignore).
const KEY = process.env.PROXYAPI_KEY
  || (fs.existsSync(path.join(__dirname, 'proxyapi-key.txt'))
    ? fs.readFileSync(path.join(__dirname, 'proxyapi-key.txt'), 'utf8').trim()
    : '');
if (!KEY) throw new Error('PROXYAPI_KEY не задан: положите ключ в tg/proxyapi-key.txt или задайте переменную PROXYAPI_KEY');
const MODEL = 'bytedance-seed/seedream-5-0-flash';
// ПРАВИЛО из HANDOVER: генератор путает буквы — сцена без надписей, текст поверх через Pillow.
const NO_TEXT = '. No text, no letters, no words, no symbols, no watermark anywhere in the image.';

async function generate(prompt, outPath, size = '1920x1080') {
  const res = await fetch('https://api.proxyapi.ru/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, prompt: prompt.trim() + NO_TEXT, n: 1, size }),
  });
  const j = await res.json();
  if (j.error) throw new Error(`API: ${j.error.message || JSON.stringify(j.error)}`);
  const b64 = j.data?.[0]?.b64_json;
  if (!b64) throw new Error('нет b64_json в ответе: ' + JSON.stringify(j).slice(0, 300));
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
  return outPath;
}

(async () => {
  const [prompt, out] = process.argv.slice(2);
  if (!prompt || !out) { console.log('usage: node gen-image.cjs "<prompt>" <out.png>'); return; }
  const t0 = Date.now();
  await generate(prompt, out);
  console.log(`saved ${out} (${fs.statSync(out).size} b, ${(Date.now() - t0) / 1000}s)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
