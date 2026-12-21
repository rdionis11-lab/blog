import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { SITE } from '../consts';
import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = SITE.url;

// Markdown -> HTML для content:encoded
const mdProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeStringify, { allowDangerousHtml: true });

async function markdownToHtml(md) {
  const file = await mdProcessor.process(md || '');
  // Дзену нужны абсолютные адреса картинок/видео/ссылок внутри content:encoded
  return String(file).replace(
    /\b(src|href|poster)="\/(?!\/)/g,
    (_m, attr) => `${attr}="${SITE_URL}/`
  );
}

function readBody(post) {
  if (post.body) return post.body;
  // Запасной вариант: читаем исходник с диска
  const candidates = [
    path.join(process.cwd(), 'src/content/blog', `${post.id}.md`),
    path.join(process.cwd(), 'src/content/blog', `${post.id}.mdx`),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return fs.readFileSync(c, 'utf8');
  }
  return '';
}

export async function GET() {
  const posts = (await getCollection('blog', ({ data }) => !data.draft))
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  const items = await Promise.all(posts.map(async (post) => {
    const url = `${SITE_URL}/blog/${post.id}/`;
    const coverUrl = new URL(post.data.cover, SITE_URL).toString();
    const html = await markdownToHtml(readBody(post));
    return {
      title: post.data.title,
      link: url,
      guid: url,
      description: post.data.description,
      pubDate: post.data.pubDate,
      content: html,
      enclosure: { url: coverUrl, length: 0, type: 'image/png' },
      categories: ['format-article', 'index', 'comment-all'],
    };
  }));

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: SITE_URL,
    items,
    customData: '<language>ru</language>',
  });
}
