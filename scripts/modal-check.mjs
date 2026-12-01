// Vérifie que la modale passe au-dessus de la sidebar et de la topbar, et que le focus reste dans la fenêtre.
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#username', { timeout: 60000 });
await page.fill('#username', process.env.PF_USER ?? 'po');
await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
await page.keyboard.press('Enter');
await page.waitForURL(url => !url.pathname.startsWith('/login'));
await page.goto(`${base}/projects`); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Nouveau projet' }).click(); await page.waitForTimeout(500);
const info = await page.evaluate(() => {
  const at = (x, y) => document.elementFromPoint(x, y);
  return {
    parent: document.querySelector('ui-modal')?.parentElement?.tagName,
    focused: (document.activeElement?.tagName ?? '') + '#' + (document.activeElement?.id ?? '') + '.' + (document.activeElement?.className ?? ''),
    sidebarCovered: !!at(100, 400)?.closest('ui-modal'),
    topbarCovered: !!at(1300, 30)?.closest('ui-modal')
  };
});
await page.screenshot({ path: `${out}/form-fixed.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
const focusAfterClose = await page.evaluate(() => document.activeElement?.textContent?.trim());
console.log({ ...info, modalAfterEscape: await page.locator('ui-modal').count(), focusAfterClose });
await browser.close();
