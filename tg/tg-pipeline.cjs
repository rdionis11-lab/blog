#!/usr/bin/env node
/* Пайплайн: новые/неопубликованные статьи блога → анонсы в Telegram-канал. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'src', 'content', 'blog');
const REGISTRY = path.join(__dirname, 'published.json');
const DRY = process.argv.includes('--dry');
const SITE_URL = 'https://iron1c.ru';

const RUBRICS = { ai: '🤖 ИИ в 1С', exchange: '🔄 Обмен 1С↔Б24', solutions: '🛠 Решения', news: '📰 Новости', tips: '🎓 Советы' };

function parseFm(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return fm;
}

async function main() {
  const reg = fs.existsSync(REGISTRY) ? JSON.parse(fs.readFileSync(REGISTRY, 'utf8')) : {};
  const files = fs.readdirSync(BLOG_DIR).filter((f) => /\.(md|mdx)$/.test(f));

  for (const f of files) {
    const id = f.replace(/\.(md|mdx)$/, '');
    const content = fs.readFileSync(path.join(BLOG_DIR, f), 'utf8');
    const fm = parseFm(content);
    if (fm.draft === 'true') continue;              // черновики не постим
    if (reg[id]) { console.log(`skip (already announced): ${id}`); continue; }

    const url = `${SITE_URL}/blog/${id}/?utm_source=telegram&utm_medium=post`;
    const text = [
      `<b>${fm.title || id}</b>`,
      ``,
      `${RUBRICS[fm.rubric] || '📝 Блог'} — новая статья на iron1c.ru`,
      ``,
      (fm.description || '').slice(0, 300),
      ``,
      `<a href="${url}">Читать целиком →</a>`,
    ].join('\n');

    if (DRY) { console.log(`DRY RUN would post:\n${text}\n---`); continue; }

    // ВК: групповой токен не умеет ни фото, ни превью ссылок (error 27 / link_photo_sizing_rule).
    // Поэтому готовим готовый к публикации текст + путь к обложке — публикует человек через UI ВК,
    // там превью с картинкой подтягивается по og:image.
    const coverRel = (fm.cover || '').replace(/^\//, '');
    const coverAbs = coverRel ? path.join(ROOT, 'public', coverRel) : null;
    const vkText = [
      fm.title || id,
      ``,
      (fm.description || '').slice(0, 300),
      ``,
      `${SITE_URL}/blog/${id}/?utm_source=vk&utm_medium=post`,
    ].join('\n')
      .replace(/[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([».,;:!?])/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const queueDir = path.join(__dirname, 'posts', 'vk-queue');
    fs.mkdirSync(queueDir, { recursive: true });
    const queueFile = path.join(queueDir, `${id}.txt`);
    const header = [
      `# ВК-пост для ручной публикации: ${id}`,
      `# Обложка: ${coverAbs && fs.existsSync(coverAbs) ? coverAbs : 'не найдена'}`,
      `# Публикация: vk.com/vibe_notes -> «Добавить запись» -> вставить текст -> прикрепить обложку -> Опубликовать`,
      `---`,
      ``,
    ].join('\n');
    fs.writeFileSync(queueFile, header + vkText + '\n', 'utf8');
    console.log(`VK: подготовлен пост для ручной публикации -> ${path.relative(ROOT, queueFile)}`);

    const res = await fetch(`https://api.telegram.org/bot${fs.readFileSync(path.join(__dirname, 'tg-token.txt'), 'utf8').trim()}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: '-1006059102949', text, parse_mode: 'HTML', disable_web_page_preview: false }),
    });
    const j = await res.json();
    if (!j.ok) throw new Error(`${id}: ${j.description}`);
    reg[id] = {
      message_id: j.result.message_id,
      vk_post_id: null,
      vk: false,
      vk_queue: path.relative(ROOT, queueFile),
      date: new Date().toISOString(),
    };
    fs.writeFileSync(REGISTRY, JSON.stringify(reg, null, 2));
    console.log(`announced: ${id} (msg ${j.result.message_id}, VK -> в очередь)`);
  }
}

function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

main().catch((e) => { console.error(e.message); process.exit(1); });
