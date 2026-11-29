// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// GitHub Pages отдаёт сайт из подпапки /karvon/, Vercel — из корня.
const isPages = process.env.DEPLOY_TARGET === 'pages';

export default defineConfig({
  site: isPages ? 'https://alexlojkov-code.github.io' : 'https://karvon-uz.vercel.app',
  base: isPages ? '/karvon' : '/',
  output: 'static',
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'ru',
    locales: ['ru', 'en', 'uz'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'ru', locales: { ru: 'ru', en: 'en', uz: 'uz' } },
    }),
  ],
});
