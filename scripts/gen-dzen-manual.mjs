// Генератор HTML-страниц статей для РУЧНОЙ публикации в Дзене.
// Запуск: node scripts/gen-dzen-manual.mjs
import fs from 'node:fs';
import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOG = path.join(ROOT, 'src/content/blog');
const OUT = path.join(ROOT, '../blog/dzen-ruchnye');
const DESK = 'C:/Users/User/Desktop/Блог-профиль/dzen';

const SLUGS = [
  'itogi-2026',
  'ai-v-bp3-chat-dokument',
  'obmen-1c-bitrix-pillar',
  'zhurnal-sobytij-1c-bitrix',
  'pain-03-two-exchanges',
];

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeStringify);

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { fm: {}, body: raw };
  const fm = {};
  const block = m[1];
  const verdict = {};
  let inVerdict = false;
  for (const line of block.split(/\r?\n/)) {
    if (/^verdict:\s*$/.test(line)) { inVerdict = true; continue; }
    if (inVerdict) {
      const v = line.match(/^\s+(\w+):\s*"?(.*?)"?\s*$/);
      if (v) { verdict[v[1]] = v[2]; continue; }
      if (!/^\s+/.test(line)) inVerdict = false;
    }
    const kv = line.match(/^(\w+):\s*"?(.*?)"?\s*$/);
    if (kv) fm[kv[1]] = kv[2];
  }
  if (Object.keys(verdict).length) fm.verdict = verdict;
  return { fm, body: raw.slice(m[0].length) };
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const CSS = `
:root { color-scheme: light; }
body { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; background: #fff; color: #1a1a1a;
  max-width: 760px; margin: 0 auto; padding: 24px 20px 80px; line-height: 1.65; font-size: 18px; }
h1 { font-size: 32px; line-height: 1.25; margin: 0 0 12px; }
.meta { color: #888; font-size: 14px; margin-bottom: 24px; }
h2 { font-size: 25px; margin: 34px 0 12px; }
h3 { font-size: 21px; margin: 26px 0 10px; }
p { margin: 0 0 14px; }
ul, ol { margin: 0 0 16px; padding-left: 26px; }
li { margin-bottom: 6px; }
pre { background: #f2f4f7; border-radius: 8px; padding: 14px 16px; overflow-x: auto; font-size: 14px; line-height: 1.5; }
code { font-family: Consolas, "Courier New", monospace; background: #f2f4f7; padding: 2px 5px; border-radius: 4px; font-size: 0.92em; }
pre code { background: none; padding: 0; font-size: 14px; }
blockquote { margin: 0 0 16px; padding: 10px 16px; border-left: 4px solid #3E7BFA; background: #f5f8ff; }
img { max-width: 100%; height: auto; border-radius: 8px; }
hr { border: none; border-top: 1px solid #e5e7eb; margin: 28px 0; }
.verdict { background: #f6f7f9; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px 20px; margin-top: 28px; }
.verdict h3 { margin-top: 0; }
.verdict-joke { font-style: italic; margin-bottom: 0; }
small { color: #888; }
`;

function inlineImages(html) {
  // локальные картинки делаем file:// — чтобы открывались в браузере при копировании
  return html.replace(/src="(\/[^"]+)"/g, (_, p) => {
    const abs = path.join(ROOT, 'public', p.replace(/^\//, '')).replace(/\\/g, '/');
    return `src="file:///${abs}"`;
  });
}

let index = 0;
const rows = [];
for (const slug of SLUGS) {
  const raw = fs.readFileSync(path.join(BLOG, `${slug}.md`), 'utf8');
  const { fm, body } = parseFrontmatter(raw);
  // убираем служебные пометки callout
  let md = body.replace(/^> \[!(NOTE|WARNING|TIP|IMPORTANT)\]\s*/gm, '> ');
  md = md.replace(/\r\n/g, '\n');

  let html = await processor.process(md);
  html = inlineImages(String(html));

  const v = fm.verdict || {};
  const verdictHtml = v.worked ? `
<div class="verdict">
  <h3>Вердикт хардкорщика</h3>
  <ul>
    <li><strong>Работало:</strong> ${esc(v.worked)}</li>
    <li><strong>Сломалось:</strong> ${esc(v.broke)}</li>
    <li><strong>Научился:</strong> ${esc(v.learned)}</li>
  </ul>
  <p class="verdict-joke">${esc(v.joke)}</p>
</div>` : '';

  const date = fm.pubDate ? new Date(fm.pubDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  const page = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fm.title)}</title><style>${CSS}</style></head>
<body>
<h1>${esc(fm.title)}</h1>
<div class="meta">${esc(date)}</div>
${html}
${verdictHtml}
</body></html>`;

  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(DESK, { recursive: true });
  const outFile = path.join(OUT, `${slug}.html`);
  fs.writeFileSync(outFile, page, 'utf8');
  fs.writeFileSync(path.join(DESK, `${slug}.html`), page, 'utf8');

  index++;
  rows.push(`| ${index} | ${fm.title} | ${slug}.html | ${fm.cover ? fm.cover.replace('/images/covers/', '') : ''} |`);
  console.log(`OK ${slug}: ${Math.round(page.length / 1024)} КБ`);
}

const readme = `# Дзен: пакет для ручной публикации (5 статей)

Дзен сейчас не даёт подключить RSS до **10 подписчиков** — поэтому публикуем вручную.
Пакет: 5 HTML-страниц, каждая — готовая статья с заголовком, форматированием и блоком «Вердикт хардкорщика».

## Как публиковать (одна статья — 5 минут)

1. Открой файл из папки \`dzen\\\` (или из \`blog\\dzen-ruchnye\\\`) **в браузере** (двойной клик).
2. Выдели всё: **Ctrl+A**, скопируй: **Ctrl+C**.
3. В Дзен-Студии: **Публикации → Создать публикацию → Статья**.
4. Вставь текст: **Ctrl+V**. Проверь заголовки, списки, код.
5. Заголовок: скопируй из первой строки страницы (или из таблицы ниже).
6. **Обложка**: загрузи файл из \`blog-site/public/images/covers/\\\` (см. таблицу).
7. Теги: \`1С\`, \`Битрикс24\`, \`интеграция\`, \`разработка\` (по теме).
8. **Опубликовать**.

## Порядок публикации (по одному в день)

| # | Заголовок | Файл | Обложка (в blog-site/public/images/covers/) |
|---|---|---|---|
${rows.join('\n')}

## Важно про картинку в статье про ИИ
В \`ai-v-bp3-chat-dokument.html\` есть одна картинка в тексте (\`chat-gigachat-bp.png\`).
При вставке она может не перенестись в редактор Дзена — тогда загрузи её вручную через кнопку «Картинка» в нужном месте.
Файл: \`blog-site/public/images/chat-gigachat-bp.png\`

## Что делать после 5 публикаций
- Следить за подписчиками (цель — 10).
- Как наберётся 10 — Настройки → «Свой сайт» → «Транслировать материалы в Дзен» → RSS \`https://iron1c.ru/dzen.xml\`.
- Дальше новые статьи будут уходить автоматически, ручные публикации больше не нужны.

## Чего НЕ делать
- Не публиковать 5 статей в один день — лучше по одной.
- Не вставлять ссылки на свой блог в текст (только в профиле/описании канала).
- Не дублировать статьи, уже опубликованные вручную, через RSS позже — Дзен может создать дубль. Когда подключишь RSS, старые материалы из ленты импортируются; ручные удали или оставь, но следи за дублями.
`;

fs.writeFileSync(path.join(OUT, 'README.md'), readme, 'utf8');
fs.writeFileSync(path.join(DESK, 'README.md'), readme, 'utf8');
console.log('\nREADME saved. Папка:', OUT);
