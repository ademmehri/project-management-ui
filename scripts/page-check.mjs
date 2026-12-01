// Vérification générique d'une page : captures 1440 / 768 + actions facultatives en lecture seule.
// Les requêtes d'écriture (POST / PUT / PATCH / DELETE) vers l'API sont BLOQUÉES et comptées,
// sauf la connexion et les requêtes GraphQL de lecture.
//   node scripts/page-check.mjs <dossier> <route> [nom] [script-actions.mjs]
// THEME=dark pour vérifier le mode sombre.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const [out, route, name = route.replace(/\W+/g, '-').replace(/^-|-$/g, ''), actionsFile] = process.argv.slice(2);
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const errors = [];
const blocked = [];

async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: width > 1000 ? 900 : 1000 } });
  if (process.env.THEME) {
    await page.addInitScript(theme => { try { localStorage.setItem('projectflow.theme', theme); } catch {} }, process.env.THEME);
  }
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.route('**/api/**', r => {
    const method = r.request().method();
    if (method === 'GET' || method === 'OPTIONS' || r.request().url().includes('/auth/login')) return r.continue();
    blocked.push(`${method} ${new URL(r.request().url()).pathname}`);
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '{}' });
  });
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#username', { timeout: 60000 });
  await page.fill('#username', process.env.PF_USER ?? 'po');
  await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.goto(`${base}${route}`);
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(900);
  return page;
}

const page = await open(1440);
await page.screenshot({ path: `${out}/${name}-1440.png`, fullPage: true });
if (actionsFile) {
  const { default: actions } = await import(pathToFileURL(actionsFile).href);
  await actions(page, out, name);
}
const small = await open(768);
await small.screenshot({ path: `${out}/${name}-768.png`, fullPage: true });
const fonts = await small.evaluate(() => [...new Set([...document.querySelectorAll('body *')].map(el => getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/"/g, '')))]);
console.log(JSON.stringify({ route, fonts, blockedWrites: blocked, errors }));
await browser.close();
