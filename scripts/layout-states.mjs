// Vérification visuelle du layout (sidebar, topbar, recherche, notifications, profil). Lecture seule.
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const errors = [];

async function login(page) {
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#username', { timeout: 60000 });
  await page.fill('#username', process.env.PF_USER ?? 'po');
  await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
}

// ---------- 1440px ----------
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await login(page);
await page.goto(`${base}/scrum/board`); await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/1440-expanded.png` });

// Recherche
await page.keyboard.press('Control+k');
await page.keyboard.type('demo', { delay: 30 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/1440-search.png`, clip: { x: 300, y: 0, width: 1140, height: 520 } });
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');

// Notifications
await page.getByRole('button', { name: /Notifications/ }).click(); await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/1440-notifs.png`, clip: { x: 840, y: 0, width: 600, height: 560 } });
await page.keyboard.press('Escape'); await page.waitForTimeout(200);

// Profil
await page.getByRole('button', { name: 'Menu du profil' }).click(); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/1440-profile.png`, clip: { x: 840, y: 0, width: 600, height: 420 } });
await page.keyboard.press('Escape');

// Replier puis recharger : l'état doit être mémorisé
await page.getByRole('button', { name: 'Replier le menu' }).click(); await page.waitForTimeout(400);
await page.reload(); await page.waitForTimeout(1500);
const remembered = await page.getByRole('button', { name: 'Déplier le menu' }).count();
await page.locator('app-sidebar a[href="/scrum/planning"]').hover(); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/1440-collapsed.png` });
await page.getByRole('button', { name: 'Déplier le menu' }).click(); await page.waitForTimeout(300);

// Hauteur de la sidebar après défilement
await page.goto(`${base}/subtasks`); await page.waitForTimeout(1200);
await page.mouse.wheel(0, 2000); await page.waitForTimeout(400);
const sidebarBox = await page.locator('app-sidebar').boundingBox();
await page.screenshot({ path: `${out}/1440-scrolled.png` });

// ---------- 768px ----------
const small = await browser.newPage({ viewport: { width: 768, height: 1000 } });
await login(small);
await small.goto(`${base}/dashboard`); await small.waitForTimeout(1200);
await small.screenshot({ path: `${out}/768-rail.png` });
await small.getByRole('button', { name: 'Déplier le menu' }).click(); await small.waitForTimeout(400);
await small.screenshot({ path: `${out}/768-overlay.png` });
await small.locator('app-sidebar a[href="/projects"]').click(); await small.waitForTimeout(800);
const overlayClosedAfterNav = (await small.locator('.sidebar-backdrop').count()) === 0;

console.log({ rememberedCollapsed: remembered === 1, sidebarTopAfterScroll: sidebarBox?.y, sidebarHeight: sidebarBox?.height, overlayClosedAfterNav, errors });
await browser.close();
