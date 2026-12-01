// Product Backlog : données réelles, puis jeu de stories fictif (GET intercepté) pour vérifier la liste,
// les filtres, le dépliage et le glisser-déposer. Le PUT de réordonnancement est TOUJOURS intercepté :
// l'ordre réel en base n'est jamais modifié.
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const errors = [];
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
let reorderCalls = 0;

const story = (id, title, taskId, priority, storyPoints, extra = {}) => ({
  id, title, taskId, priority, storyPoints, status: 'TODO', description: `Description de « ${title} ».`,
  startDate: '2026-12-01', endDate: '2026-12-05', estimatedDuration: 2, backlogOrder: id, sprintId: null,
  asA: 'utilisateur', iWant: title.toLowerCase(), soThat: 'gagner du temps',
  acceptanceCriteria: '- Le formulaire valide les champs\n- Un message de confirmation s’affiche', dependencyIds: [], ...extra
});
const fakeStories = [
  story(101, 'Formulaire de connexion', 1, 'URGENT', 3),
  story(102, 'Réinitialisation du mot de passe', 1, 'HIGH', 5, { dependencyIds: [101] }),
  story(103, 'Soumettre une demande de congé', 2, 'HIGH', 8),
  story(104, 'Valider une demande (manager)', 2, 'NORMAL', 5, { dependencyIds: [103] }),
  story(105, 'Tableau de bord RH', 3, 'NORMAL', null),
  story(106, 'Notifications par e-mail', 3, 'LOW', 2)
];

async function login(page) {
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/backlog/order', route => { reorderCalls++; return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(fakeStories) }); });
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#username', { timeout: 60000 });
  await page.fill('#username', process.env.PF_USER ?? 'po');
  await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });
}

// 1. Données réelles
const real = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await login(real);
await real.goto(`${base}/scrum/backlog`); await real.waitForTimeout(1500);
await real.screenshot({ path: `${out}/backlog-real-1440.png` });
await real.locator('app-project-picker ui-select button').click(); await real.waitForTimeout(300);
await real.screenshot({ path: `${out}/project-picker-open.png`, clip: { x: 700, y: 60, width: 740, height: 360 } });
await real.keyboard.press('Escape');

// 2. Jeu fictif
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.route('**/projects/*/backlog', route => route.request().method() === 'GET'
  ? route.fulfill({ status: 200, headers: cors, body: JSON.stringify(fakeStories) }) : route.continue());
await page.route('**/projects/*/tasks', route => route.fulfill({ status: 200, headers: cors, body: JSON.stringify([
  { id: 1, title: 'Authentification' }, { id: 2, title: 'Demandes de congés' }, { id: 3, title: 'Pilotage RH' }]) }));
await login(page);
await page.goto(`${base}/scrum/backlog`); await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/backlog-1440.png` });
await page.locator('.title-btn').nth(1).click(); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/backlog-expanded.png` });

// Glisser la 1re story sous la 3e (réponse du PUT interceptée)
const handle = page.locator('.handle').first();
const box = await handle.boundingBox();
const target = await page.locator('.item').nth(2).boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + 10, box.y + 30, { steps: 5 });
await page.mouse.move(box.x + 10, target.y + target.height - 5, { steps: 12 });
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/backlog-dragging.png` });
await page.mouse.up(); await page.waitForTimeout(600);

// Filtres
await page.fill('input[aria-label="Rechercher une story"]', 'demande'); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/backlog-filtered.png`, clip: { x: 256, y: 64, width: 1184, height: 600 } });
const dragDisabledWhileFiltering = await page.locator('.handle.disabled').count();

const small = await browser.newPage({ viewport: { width: 768, height: 1000 } });
await small.route('**/projects/*/backlog', route => route.request().method() === 'GET'
  ? route.fulfill({ status: 200, headers: cors, body: JSON.stringify(fakeStories) }) : route.continue());
await login(small);
await small.goto(`${base}/scrum/backlog`); await small.waitForTimeout(1500);
await small.screenshot({ path: `${out}/backlog-768.png`, fullPage: true });

console.log({ reorderCalls, dragDisabledWhileFiltering, errors });
await browser.close();
