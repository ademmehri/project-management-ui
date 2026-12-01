// Board d'un sprint EN COURS fictif (GET intercepté) : glisser une carte pour voir les colonnes
// autorisées / interdites, puis la relâcher dans sa colonne d'origine (aucune requête).
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const sprint = { id: 900, name: 'Sprint 2', goal: 'Livrer la gestion des congés', startDate: '2026-11-23', endDate: '2026-12-06', status: 'ACTIVE',
  projectId: 1, storyCount: 5, plannedPoints: 23, acceptedPoints: 3, committedPoints: 23, completedPoints: null, startedAt: '2026-11-23', closedAt: null };
const a = (id, name, role) => ({ id, employeeId: id, employeeName: name, role, assignedAt: '2026-11-23' });
const card = (id, title, column, points, priority, accepted = null) => ({
  column, assignments: [a(1, 'Dina Dev', 'DEVELOPER'), a(2, 'Théo Test', 'TESTER'), a(3, 'Inès Intégration', 'INTEGRATOR')],
  story: { id, title, storyPoints: points, priority, status: column === 'TODO' ? 'TODO' : 'IN_PROGRESS', acceptedAt: accepted, taskId: 1 }
});
export default async function (page, out, name) {
  await page.route('**/sprints/*/board', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify({ sprint, cards: [
    card(1, 'Soumettre une demande de congé', 'TODO', 8, 'HIGH'),
    card(2, 'Valider une demande (manager)', 'DEVELOPMENT', 5, 'NORMAL'),
    card(3, 'Tableau de bord RH', 'TESTING', 5, 'NORMAL'),
    card(4, 'Notifications par e-mail', 'DONE', 2, 'LOW'),
    card(5, 'Formulaire de connexion', 'DONE', 3, 'URGENT', '2026-11-25')
  ] }) }));
  await page.route('**/projects/*/sprints', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify([sprint]) }));
  await page.reload(); await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/${name}-active.png` });
  const handle = page.locator('.card-item.draggable').first();
  const box = await handle.boundingBox();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + 40, { steps: 6 });
  await page.mouse.move(box.x + box.width + 120, box.y + 80, { steps: 10 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}-dragging.png` });
  await page.mouse.move(box.x + box.width / 2, box.y + 20, { steps: 10 });
  await page.mouse.up();
}
