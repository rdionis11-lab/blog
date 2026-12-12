#!/usr/bin/env node
/* Публикация свежих статей в ВК: удаляет старые посты и постит заново без эмодзи (текст). */
const fs = require('fs');
const path = require('path');

const TOKEN = fs.readFileSync(path.join(__dirname, 'vk-token.txt'), 'utf8')
  .split(/\r?\n/).find((l) => l.startsWith('ACCESS_TOKEN=')).split('=')[1];
const GROUP_ID = -243987499;
const QUEUE = path.join(__dirname, 'posts', 'vk-queue');

const DELETE_IDS = (process.argv[2] || '').split(',').map(Number).filter(Boolean);
const ARTICLE_IDS = (process.argv[3] || '').split(',').filter(Boolean);

async function api(method, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN, v: '5.199' });
  const res = await fetch(`https://api.vk.com/method/${method}`, { method: 'POST', body });
  const j = await res.json();
  if (j.error) throw new Error(`${method}: ${j.error.error_code} ${j.error.error_msg}`);
  return j.response;
}

function bodyOf(id) {
  const raw = fs.readFileSync(path.join(QUEUE, `${id}.txt`), 'utf8');
  return raw.split(/^---\r?\n/m).slice(1).join('---').trim();
}

(async () => {
  for (const pid of DELETE_IDS) {
    try {
      const r = await api('wall.delete', { owner_id: GROUP_ID, post_id: pid });
      console.log(`deleted post ${pid}: ${r.success}`);
    } catch (e) { console.log(`delete ${pid} FAILED: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 400));
  }

  for (const id of ARTICLE_IDS) {
    const text = bodyOf(id);
    try {
      const r = await api('wall.post', { owner_id: GROUP_ID, from_group: 1, message: text });
      console.log(`posted ${id} -> id=${r.post_id}`);
    } catch (e) { console.log(`post ${id} FAILED: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 1200));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
