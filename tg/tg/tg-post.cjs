#!/usr/bin/env node
/* Публикация markdown-файла поста в Telegram-канал (HTML-разметка). */
const fs = require('fs');
const path = require('path');

const TOKEN_FILE = path.join(__dirname, 'tg-token.txt');
const CHAT_ID = '-1006059102949';

function token() {
  return fs.readFileSync(TOKEN_FILE, 'utf8').trim();
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// frontmatter → объект
function parseFront(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return { fm: {}, body: md };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return { fm, body: md.slice(m[0].length) };
}

// простые markdown-конверсии в Telegram HTML
function toTgHtml(body) {
  let html = body
    .replace(/^> \[!NOTE\][^\n]*\n(?:>[^\n]*\n)*/gm, '')   // блок-заметки вырезаем
    .replace(/^#{1,6}\s+/gm, '')                             // заголовки — без решёток
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<i>$1</i>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
  html = html.replace(/\r?\n{3,}/g, '\n\n').trim();
  return html.slice(0, 4096);
}

async function api(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: CHAT_ID, ...payload }),
  });
  const j = await res.json();
  if (!j.ok) throw new Error(`${method}: ${j.description}`);
  return j.result;
}

async function main() {
  const file = process.argv[2];
  if (!file) { console.error('usage: node tg-post.js <file.md> [--photo <url>]'); process.exit(1); }
  const { fm, body } = parseFront(fs.readFileSync(file, 'utf8'));

  // 1) фото-обложка через URL (Telegram скачает сам), если доступна
  const photoUrl = process.argv.includes('--photo')
    ? process.argv[process.argv.indexOf('--photo') + 1] : null;

  const text = toTgHtml(body);
  if (photoUrl && /^https?:/.test(photoUrl)) {
    try {
      const msg = await api('sendPhoto', { photo: photoUrl, caption: text, parse_mode: 'HTML' });
      console.log(`sent photo message_id=${msg.message_id}`);
      return;
    } catch (e) { console.warn('sendPhoto failed, fallback to text:', e.message); }
  }
  const msg = await api('sendMessage', { text, parse_mode: 'HTML', link_preview_options: { is_disabled: false } });
  console.log(`sent text message_id=${msg.message_id}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
