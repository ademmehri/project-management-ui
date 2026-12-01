// Captures de vérification visuelle (Playwright) : node scripts/screenshots.mjs <dossier> <route...>
// Variables : BASE_URL (défaut http://localhost:4200), PF_USER / PF_PASSWORD pour se connecter.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [outDir = 'screenshots', ...routes] = process.argv.slice(2);
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const widths = (process.env.WIDTHS ?? '1440,768').split(',').map(Number);
mkdirSync(outDir, { recursive: true });

// Le backend n'autorise que l'origine :4200 ; pour un serveur de test sur un autre port, NO_CORS=1.
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', msg => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', err => errors.push(String(err)));

  if (process.env.PF_USER) {
    await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#username', { timeout: 60000 });
    await page.fill('#username', process.env.PF_USER);
    await page.fill('#password', process.env.PF_PASSWORD ?? '');
    await page.keyboard.press('Enter');
    await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 }).catch(() => {});
  }

  for (const route of routes) {
    await page.goto(`${base}${route}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(800);
    const name = (route.replace(/^\//, '').replace(/\//g, '_') || 'root') + `-${width}.png`;
    await page.screenshot({ path: join(outDir, name), fullPage: true });
    const fonts = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll('body *')].map(el => getComputedStyle(el).fontFamily.split(',')[0].trim()))]);
    console.log(`${width}px ${route} -> ${name} | polices: ${fonts.join(', ')}`);
  }
  if (errors.length) console.log(`  erreurs console (${width}px):\n   - ${errors.join('\n   - ')}`);
  await context.close();
}
await browser.close();
