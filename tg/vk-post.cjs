#!/usr/bin/env node
/* Публикация поста в сообщество ВКонтакте: текст + опционально картинка. */
const fs = require('fs');
const path = require('path');

const SECRETS = path.join(__dirname, 'vk-token.txt');
const GROUP_ID = -243987499; // vibe_notes / «Агент в терминале»
const V = '5.199';

// В ВК публикуем без эмодзи (правило продвижения: строгий деловой тон).
function stripEmoji(text) {
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([».,;:!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function token() {
  const line = fs.readFileSync(SECRETS, 'utf8').split(/\r?\n/).find((l) => l.startsWith('ACCESS_TOKEN='));
  if (!line) throw new Error('ACCESS_TOKEN не найден в vk-token.txt');
  return line.split('=')[1];
}

async function api(method, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: token(), v: V });
  const res = await fetch(`https://api.vk.com/method/${method}`, { method: 'POST', body });
  const j = await res.json();
  if (j.error) throw new Error(`${method}: ${j.error.error_code} ${j.error.error_msg}`);
  return j.response;
}

// Загрузка фото на сервер ВК и сохранение как attachment-строку "photo{owner}_{id}"
async function uploadPhoto(filePath) {
  const server = await api('photos.getWallUploadServer', { group_id: GROUP_ID });
  const buf = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('photo', new Blob([buf], { type: 'image/png' }), path.basename(filePath));
  const upRes = await fetch(server.upload_url, { method: 'POST', body: form });
  const up = await upRes.json();
  if (up.error) throw new Error(`upload: ${JSON.stringify(up.error)}`);
  const saved = await api('photos.saveWallPhoto', {
    group_id: GROUP_ID, photo: up.photo, server: up.server, hash: up.hash,
  });
  const p = saved[0];
  return `photo${p.owner_id}_${p.id}`;
}

async function post(message, imagePath) {
  let attachments = '';
  if (imagePath && fs.existsSync(imagePath)) {
    attachments = await uploadPhoto(imagePath);
    console.log('attachment:', attachments);
  }
  const r = await api('wall.post', {
    owner_id: GROUP_ID, from_group: 1, message, attachments,
  });
  console.log(`post ok id=${r.post_id}`);
  return r;
}

(async () => {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '--help') {
    console.log('usage: node vk-post.cjs <message-file.md|text> [--photo <path>] [--delete <post_id>]');
    return;
  }
  if (args[0] === '--delete') {
    const r = await api('wall.delete', { owner_id: GROUP_ID, post_id: args[1] });
    console.log('deleted success=', r.success);
    return;
  }
  let message = fs.existsSync(args[0]) ? fs.readFileSync(args[0], 'utf8') : args[0];
  const photoIdx = args.indexOf('--photo');
  const photo = photoIdx >= 0 ? args[photoIdx + 1] : null;
  message = message.replace(/^---[\s\S]*?---/, '').trim();
  message = stripEmoji(message).slice(0, 4096);
  await post(message, photo);
})().catch((e) => { console.error(e.message); process.exit(1); });
