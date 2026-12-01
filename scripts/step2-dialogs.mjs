// Vérifie les ConfirmDialog sur les vraies pages (clique toujours « Annuler » : aucune donnée modifiée).
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
// Le backend n'autorise que l'origine :4200 ; pour un serveur de test sur un autre port, NO_CORS=1.
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let nativeDialogs = 0;
page.on('dialog', async dialog => { nativeDialogs++; await dialog.dismiss(); });
const errors = []; page.on('pageerror', e => errors.push(String(e)));

await page.goto(`${base}/login`);
await page.fill('#username', process.env.PF_USER ?? 'po');
await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
await page.keyboard.press('Enter');
await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });

async function check(route, buttonLocator, name) {
  await page.goto(`${base}${route}`); await page.waitForTimeout(1500);
  const button = buttonLocator(page).first();
  if (!(await button.count()) || !(await button.isEnabled())) { console.log(`${name}: bouton absent ou désactivé (pas de données)`); return; }
  await button.click(); await page.waitForTimeout(400);
  const dialog = page.locator('ui-confirm-dialog');
  const visible = await dialog.count();
  const title = visible ? await dialog.locator('.modal-title').innerText() : null;
  await page.screenshot({ path: `${out}/${name}.png` });
  if (visible) await dialog.getByRole('button', { name: 'Annuler' }).click();
  await page.waitForTimeout(300);
  console.log(`${name}: dialog=${!!visible} titre="${title}" fermé=${(await dialog.count()) === 0}`);
}

await check('/projects', p => p.locator('button[title*="Supprimer"], .delete-button'), 'projet-supprimer');
await check('/scrum/planning', p => p.getByRole('button', { name: /Démarrer/ }), 'sprint-demarrer');
await check('/scrum/planning', p => p.getByRole('button', { name: 'Supprimer', exact: true }), 'sprint-supprimer');
await check('/scrum/planning', p => p.getByRole('button', { name: 'Clôturer', exact: true }), 'sprint-cloturer');
console.log({ nativeDialogs, errors });
await browser.close();
