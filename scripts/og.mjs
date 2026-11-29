// Генерирует OG-картинки 1200×630 для каждой локали: node scripts/og.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generateGirih } from '../src/lib/girih/index.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const font = (f) => `data:font/woff2;base64,${readFileSync(`${root}src/assets/fonts/${f}`).toString('base64')}`;
const orn = generateGirih({
  tiling: 'octagon-square',
  contactAngle: 67.5,
  cell: 34,
  cols: 4,
  rows: 4,
  circular: true,
  ringStep: 30,
});
const n = orn.rings.length;
const rings = orn.rings
  .map(
    (d, i) =>
      `<path d="${d}" stroke-width="${(2.6 - (i / n) * 1.4).toFixed(2)}" opacity="${(1 - (i / n) * 0.8).toFixed(2)}" stroke-dasharray="0 4.6"/>`,
  )
  .join('');

const COPY = {
  ru: { title: 'Карвон', sub: 'Шёлковый путь', line: 'Интерактивный лонгрид: из Чанъаня в Самарканд, девять глав' },
  en: {
    title: 'Karvon',
    sub: 'The Silk Road',
    line: 'An interactive long read: from Chang’an to Samarkand in nine chapters',
  },
  uz: { title: 'Karvon', sub: 'Ipak yoʻli', line: 'Interaktiv hikoya: Chanʼandan Samarqandgacha, toʻqqiz bob' },
};

const html = (c) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:F8;src:url(${font('fsec-800.woff2')})}
@font-face{font-family:F3;src:url(${font('fsec-300.woff2')})}
@font-face{font-family:B;src:url(${font('fs-400.woff2')})}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0f1636;color:#ddd7c9;overflow:hidden;position:relative;font-family:B}
body::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(221,215,201,.08) 1px,transparent 1px) 0 0/300px 100%}
svg{position:absolute;right:-120px;top:-60px;width:760px;color:#c99a2e}
.t{position:absolute;left:64px;bottom:150px;font:800 210px/0.8 F8;text-transform:uppercase}
.s{position:absolute;left:68px;bottom:96px;font:300 64px/1 F3;text-transform:uppercase}
.l{position:absolute;left:68px;bottom:44px;font:400 26px/1.3 B;color:#a9a597}
.f{position:absolute;left:64px;top:56px;border:2px solid #c99a2e;color:#c99a2e;padding:8px 16px;font:400 22px/1 B}
</style></head><body>
<svg viewBox="${orn.viewBox}" fill="none" stroke="currentColor" stroke-linecap="round">${rings}</svg>
<div class="f">karvon-uz.vercel.app</div>
<div class="t">${c.title}</div><div class="s">${c.sub}</div><div class="l">${c.line}</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [lang, c] of Object.entries(COPY)) {
  await page.setContent(html(c));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}public/og/${lang}.png` });
  console.log(`og/${lang}.png`);
}
await browser.close();
