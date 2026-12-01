// Fenêtre historique (.modal-backdrop) : doit couvrir la topbar et la sidebar. Ouverte puis annulée.
import { chromium } from 'playwright';
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#username', { timeout: 60000 });
await page.fill('#username', process.env.PF_USER ?? 'po');
await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
await page.keyboard.press('Enter');
await page.waitForURL(url => !url.pathname.startsWith('/login'));
// Navigation via la sidebar (transition de page)
await page.locator('app-sidebar a[href="/scrum/planning"]').click(); await page.waitForTimeout(1500);
const transitionClassLeft = await page.evaluate(() => document.documentElement.classList.contains('pf-view-transition'));
await page.getByRole('button', { name: /Nouveau sprint/ }).click(); await page.waitForTimeout(500);
const covered = await page.evaluate(() => ({
  topbar: !!document.elementFromPoint(1300, 30)?.closest('.modal-backdrop'),
  sidebar: !!document.elementFromPoint(100, 400)?.closest('.modal-backdrop')
}));
await page.getByRole('button', { name: 'Annuler' }).click();
console.log({ url: new URL(page.url()).pathname, transitionClassLeft, covered, errors });
await browser.close();
