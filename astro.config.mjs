// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Основной адрес блога (свой домен)
export default defineConfig({
  site: 'https://iron1c.ru',
  integrations: [mdx(), sitemap()],
  // SANDBOX-PATCH: bundling of the config file goes through the esbuild
  // service binary, which cannot be spawned inside the DSH Windows sandbox
  // (named-pipe stdio is blocked -> spawn EPERM). Load the config natively.
  vite: {
    configLoader: 'native',
  },
});
