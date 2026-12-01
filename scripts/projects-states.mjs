// Page Projets : liste, formulaire (sans enregistrer), cahier des charges et génération IA.
// L'import du PDF et les appels IA (GraphQL) sont INTERCEPTÉS avec des réponses fictives :
// aucune donnée n'est écrite côté backend.
import { chromium } from 'playwright';
const out = process.argv[2];
const base = process.env.BASE_URL ?? 'http://localhost:4200';
const browser = await chromium.launch(process.env.NO_CORS ? { args: ['--disable-web-security'] } : {});
const errors = [];
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };

const fakePlan = {
  projectId: 1, documentName: 'cahier-des-charges.pdf', notice: '',
  summary: 'Application web de gestion des congés : authentification, demandes, validation par le manager et tableau de bord RH.',
  totalTasks: 2, totalSubtasks: 3,
  tasks: [
    { title: 'Authentification', description: 'Connexion sécurisée des utilisateurs', estimatedDuration: 5, priority: 'HIGH', subtasks: [
      { title: 'Formulaire de connexion', description: 'Écran de connexion', estimatedDuration: 2, priority: 'HIGH', role: 'DEVELOPER',
        asA: 'employé', iWant: 'me connecter', soThat: 'accéder à mon espace', acceptanceCriteria: ['Erreur si mot de passe invalide', 'Redirection vers le tableau de bord'],
        storyPoints: 3, dependencies: [], requiredSkills: ['Angular'] },
      { title: 'Réinitialisation du mot de passe', description: 'Lien par e-mail', estimatedDuration: 2, priority: 'NORMAL', role: 'DEVELOPER',
        asA: 'employé', iWant: 'réinitialiser mon mot de passe', soThat: 'retrouver l’accès', acceptanceCriteria: ['E-mail envoyé'],
        storyPoints: 5, dependencies: ['Formulaire de connexion'], requiredSkills: ['Java', 'Spring'] }
    ] },
    { title: 'Demandes de congés', description: 'Saisie et suivi des demandes', estimatedDuration: 8, priority: 'NORMAL', subtasks: [
      { title: 'Soumettre une demande', description: 'Formulaire de demande', estimatedDuration: 3, priority: 'URGENT', role: 'DEVELOPER',
        asA: 'employé', iWant: 'demander un congé', soThat: 'planifier mon absence', acceptanceCriteria: ['Dates obligatoires'],
        storyPoints: 8, dependencies: [], requiredSkills: ['Angular'] }
    ] }
  ]
};

async function interceptAi(page) {
  await page.route('**/projects/*/documents', route => route.request().method() === 'POST'
    ? route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ id: 9999, filename: 'cahier.pdf', contentType: 'application/pdf', uploadedAt: new Date().toISOString(), extractedCharacters: 4200 }) })
    : route.continue());
  await page.route('**/graphql', async route => {
    const body = route.request().postData() ?? '';
    if (body.includes('analyseRequirements')) {
      await new Promise(r => setTimeout(r, 1200));
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ data: { analyseRequirements: {
        documentId: 9999, filename: 'cahier.pdf', extractedCharacters: 4200, notice: '',
        requirements: [
          { reference: 'EX-01', description: 'Les employés se connectent avec un identifiant et un mot de passe.' },
          { reference: 'EX-02', description: 'Un employé peut déposer une demande de congé avec des dates de début et de fin.' },
          { reference: 'EX-03', description: 'Le manager valide ou refuse la demande avec un commentaire.' },
          { reference: 'EX-04', description: 'Un tableau de bord RH présente les absences de l’équipe.' },
          { reference: 'EX-05', description: 'Les notifications sont envoyées par e-mail.' }
        ] } } }) });
    }
    if (body.includes('generateProjectPlan')) {
      await new Promise(r => setTimeout(r, Number(process.env.GEN_DELAY ?? 9000)));
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ data: { generateProjectPlan: fakePlan } }) }).catch(() => {});
    }
    if (body.includes('createTasksFromPlan') || body.includes('CreateTasksFromPlan')) {
      throw new Error('Enregistrement du plan non attendu dans ce test');
    }
    return route.continue();
  });
}

async function login(page) {
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#username', { timeout: 60000 });
  await page.fill('#username', process.env.PF_USER ?? 'po');
  await page.fill('#password', process.env.PF_PASSWORD ?? 'po123');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15000 });
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await interceptAi(page);
await login(page);
await page.goto(`${base}/projects`); await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/projects-1440.png` });

// Formulaire (Annuler à la fin : rien n'est enregistré)
await page.getByRole('button', { name: 'Nouveau projet' }).click(); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/form.png` });
await page.locator('#project-po').click(); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/form-po-open.png` });
await page.keyboard.press('Escape');
const picker = page.locator('ui-member-picker');
await picker.locator('.row').nth(0).click(); await picker.locator('.row').nth(2).click();
await picker.locator('input[type=text]').fill('dev'); await page.waitForTimeout(200);
await page.locator('ui-member-picker').screenshot({ path: `${out}/member-picker.png` });
await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click(); await page.waitForTimeout(300);

// Cahier des charges (import intercepté)
await page.locator('app-project-documents input[type=file]').first().setInputFiles({ name: 'cahier.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
await page.waitForTimeout(400);
await page.locator('article.project').first().screenshot({ path: `${out}/doc-busy.png` });
await page.waitForSelector('.docs[data-state=ready]', { timeout: 10000 });
await page.locator('article.project').first().screenshot({ path: `${out}/doc-ready.png` });

// Génération IA
await page.getByRole('button', { name: /Générer avec l’IA/ }).first().click(); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/gen-step1.png` });
await page.getByRole('button', { name: 'Générer le plan' }).click(); await page.waitForTimeout(5000);
await page.screenshot({ path: `${out}/gen-loading.png` });
await page.waitForSelector('app-plan-editor', { timeout: 20000 }); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/gen-review.png` });
await page.locator('.story-toggle').first().click(); await page.waitForTimeout(300);
await page.locator('.story-body').first().screenshot({ path: `${out}/gen-story-open.png` });

// Annulation d'une génération
await page.getByRole('button', { name: 'Paramètres' }).click(); await page.waitForTimeout(200);
await page.getByRole('button', { name: 'Générer le plan' }).click(); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'Annuler la génération' }).click(); await page.waitForTimeout(400);
const backToStep1 = await page.getByRole('button', { name: 'Générer le plan' }).isVisible();
await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click(); await page.waitForTimeout(300);

// 768 px
const small = await browser.newPage({ viewport: { width: 768, height: 1000 } });
await login(small);
await small.goto(`${base}/projects`); await small.waitForTimeout(1500);
await small.screenshot({ path: `${out}/projects-768.png`, fullPage: true });

console.log({ backToStep1AfterCancel: backToStep1, errors });
await browser.close();
