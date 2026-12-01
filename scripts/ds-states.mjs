// Captures détaillées de la page /design-system (sections + états interactifs).
import { chromium } from 'playwright';
const out = process.argv[2]; const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}/design-system`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
for (const id of ['boutons', 'badges', 'formulaires', 'feedback', 'ia']) {
  await page.locator('#' + id).screenshot({ path: `${out}/sec-${id}.png` });
}
// Select ouvert
await page.locator('#ds-po').click(); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/st-select.png`, clip: { x: 700, y: 0, width: 740, height: 900 } });
await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
// Tooltip riche
await page.locator('.score-chip').hover(); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/st-tooltip.png` });
// Confirm danger
await page.getByRole('button', { name: 'Supprimer…' }).click(); await page.waitForTimeout(400);
const focused = await page.evaluate(() => document.activeElement?.textContent?.trim());
await page.screenshot({ path: `${out}/st-confirm.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
const afterEsc = await page.evaluate(() => document.activeElement?.textContent?.trim());
// Toasts
for (const k of ['Succès', 'Erreur', 'IA']) await page.getByRole('button', { name: k, exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/st-toasts.png` });
// Modale
await page.getByRole('button', { name: 'Ouvrir une modale' }).click(); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/st-modal.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
const modalGone = await page.locator('ui-modal').count();
console.log({ focusedInConfirm: focused, focusAfterEsc: afterEsc, modalCountAfterEsc: modalGone, errors });
await browser.close();
