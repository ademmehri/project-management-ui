// Rétrospective : données fictives + suggestion IA simulée (réponse différée pour voir l'écran d'attente).
import { mockSprint } from './mock-sprint.mjs';
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
export default async function (page, out, name) {
  await page.route('**/retrospective/suggestions', async r => {
    await new Promise(res => setTimeout(res, 4000));
    return r.fulfill({ status: 200, headers: cors, body: JSON.stringify({ sprintId: 900, notice: 'Suggestions générées par le modèle local à partir des données du sprint.', actions: [
      { text: 'Rédiger les critères d’acceptation avec le testeur avant le sprint', reason: '3 retours en test sur le formulaire de connexion.' },
      { text: 'Limiter le travail en cours à 2 stories par développeur', reason: '4 stories en développement simultanément à mi-sprint.' },
      { text: 'Traiter les obstacles du daily dans la journée', reason: '2 obstacles restés ouverts plus de 48 h.' }
    ] }) }).catch(() => {});
  });
  await mockSprint(page);
  await page.screenshot({ path: `${out}/${name}-mock.png`, fullPage: true });
  const suggest = page.getByRole('button', { name: /Suggérer des actions/ });
  if (await suggest.count()) {
    await suggest.click(); await page.waitForTimeout(1500);
    await page.locator('.ai-panel').screenshot({ path: `${out}/${name}-ai-loading.png` });
    await page.waitForTimeout(3500);
    await page.locator('.ai-panel').screenshot({ path: `${out}/${name}-ai-result.png` });
  }
}
