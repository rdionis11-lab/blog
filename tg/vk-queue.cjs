#!/usr/bin/env node
/* Готовит тексты ВК-постов (без эмодзи) + путь к обложке для всех опубликованных статей.
   Публикация — вручную через интерфейс ВК: так ВК сам подтянет превью с картинкой по og:image. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'src', 'content', 'blog');
const QUEUE = path.join(__dirname, 'posts', 'vk-queue');
const SITE_URL = 'https://iron1c.ru';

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

function clean(t) {
  return t
    .replace(/[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([».,;:!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

fs.mkdirSync(QUEUE, { recursive: true });
const files = fs.readdirSync(BLOG_DIR).filter((f) => /\.md$/.test(f));
let n = 0;

for (const f of files) {
  const id = f.replace(/\.md$/, '');
  const fm = parseFm(fs.readFileSync(path.join(BLOG_DIR, f), 'utf8'));
  if (fm.draft === 'true') continue;

  const coverRel = (fm.cover || '').replace(/^\//, '');
  const coverAbs = coverRel ? path.join(ROOT, 'public', coverRel) : '';
  const coverOk = coverAbs && fs.existsSync(coverAbs);

  const body = clean([
    fm.title || id,
    ``,
    (fm.description || '').slice(0, 300),
    ``,
    `${SITE_URL}/blog/${id}/?utm_source=vk&utm_medium=post`,
  ].join('\n'));

  const header = [
    `# ВК: ${id}`,
    `# Обложка: ${coverOk ? coverAbs : 'НЕ НАЙДЕНА'}`,
    `# Как публиковать: vk.com/vibe_notes -> Добавить запись -> текст ниже -> прикрепить обложку -> Опубликовать`,
    `---`,
    ``,
  ].join('\n');

  fs.writeFileSync(path.join(QUEUE, `${id}.txt`), header + body + '\n', 'utf8');
  console.log(`${coverOk ? 'OK ' : '!!!'} ${id} -> posts/vk-queue/${id}.txt`);
  n++;
}
console.log(`\nГотово: ${n} постов в ${path.relative(ROOT, QUEUE)}`);
