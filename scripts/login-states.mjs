// Page de connexion : captures 1440 / 1024 / 768, état d'erreur, connexion réussie.
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const errors = [];

for (const width of [1440, 1024, 768]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#username', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/login-${width}.png` });
  if (width === 1440) {
    // Erreur : identifiant inexistant
    await page.fill('#username', 'compte-inexistant');
    await page.fill('#password', 'mauvais');
    await page.click('button[type=submit]');
    await page.waitForSelector('.callout-danger', { timeout: 10000 });
    await page.click('button[aria-label="Afficher le mot de passe"]');
    await page.screenshot({ path: `${out}/login-error.png`, clip: { x: 760, y: 120, width: 680, height: 660 } });
    const typeAfterReveal = await page.getAttribute('#password', 'type');
    // Connexion réussie
    await page.fill('#username', process.env.PF_USER ?? 'po');
    await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
    await page.click('button[type=submit]');
    await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });
    console.log({ typeAfterReveal, redirectedTo: new URL(page.url()).pathname });
  }
  await page.close();
}
console.log({ errors });
await browser.close();
