// Données fictives d'un sprint en cours (GET interceptés) pour vérifier Review, Rétrospective, Indicateurs.
// Les écritures restent bloquées par page-check.mjs.
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
export const sprint = { id: 900, name: 'Sprint 2', goal: 'Livrer la gestion des congés', startDate: '2026-11-23', endDate: '2026-12-06', status: 'ACTIVE',
  projectId: 1, storyCount: 5, plannedPoints: 23, acceptedPoints: 3, committedPoints: 23, completedPoints: null, startedAt: '2026-11-23', closedAt: null };
const closed = { ...sprint, id: 899, name: 'Sprint 1', status: 'CLOSED', startDate: '2026-11-09', endDate: '2026-11-22', committedPoints: 20, completedPoints: 17, acceptedPoints: 17 };
const a = (id, name, role) => ({ id, employeeId: id, employeeName: name, role, assignedAt: '2026-11-23' });
const card = (id, title, column, points, priority, accepted = null) => ({
  column, assignments: [a(1, 'Dina Dev', 'DEVELOPER'), a(2, 'Théo Test', 'TESTER')],
  story: { id, title, storyPoints: points, priority, status: 'IN_PROGRESS', acceptedAt: accepted, taskId: 1,
    asA: 'employé', iWant: title.toLowerCase(), soThat: 'gagner du temps', acceptanceCriteria: '- Critère principal respecté\n- Message de confirmation' }
});
export const cards = [
  card(1, 'Soumettre une demande de congé', 'TODO', 8, 'HIGH'),
  card(2, 'Valider une demande (manager)', 'DEVELOPMENT', 5, 'NORMAL'),
  card(4, 'Notifications par e-mail', 'DONE', 2, 'LOW'),
  card(5, 'Formulaire de connexion', 'DONE', 3, 'URGENT', '2026-11-25')
];
export async function mockSprint(page) {
  await page.route('**/projects/*/sprints', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify([closed, sprint]) }));
  await page.route('**/sprints/*/board', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify({ sprint, cards }) }));
  await page.route('**/sprints/*/retrospective', r => r.request().method() === 'GET'
    ? r.fulfill({ status: 200, headers: cors, body: JSON.stringify([
      { id: 1, sprintId: 900, category: 'WENT_WELL', text: 'Bonne entraide sur les revues de code', author: 'dev', done: false, createdAt: '' },
      { id: 2, sprintId: 900, category: 'WENT_WELL', text: 'Daily courts et efficaces', author: 'sm', done: false, createdAt: '' },
      { id: 3, sprintId: 900, category: 'TO_IMPROVE', text: 'Trop de retours en test sur le formulaire', author: 'tester', done: false, createdAt: '' },
      { id: 4, sprintId: 900, category: 'ACTION', text: 'Écrire les critères d’acceptation avant le sprint', author: 'po', done: true, createdAt: '' },
      { id: 5, sprintId: 900, category: 'ACTION', text: 'Ajouter des tests unitaires sur la validation', author: 'po', done: false, createdAt: '' }
    ]) }) : r.continue());
  await page.route('**/sprints/*/burndown', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify({
    sprintId: 900, sprintName: 'Sprint 2', totalPoints: 23,
    points: ['23', '24', '25', '26', '27', '28', '29', '30'].map((d, i) => ({ date: `2026-11-${d}`, ideal: Math.max(0, 23 - i * 2.3), remaining: i < 6 ? [23, 23, 21, 21, 18, 15][i] : null }))
      .concat(['01', '02', '03', '04', '05', '06'].map((d, i) => ({ date: `2026-12-${d}`, ideal: Math.max(0, 23 - (i + 8) * 2.3), remaining: null })))
  }) }));
  await page.route('**/projects/*/metrics', r => r.fulfill({ status: 200, headers: cors, body: JSON.stringify({
    projectId: 1, averageVelocity: 17, completionRate: 0.85, backlogStories: 12, backlogPoints: 54,
    sprints: [
      { sprintId: 897, name: 'Sprint 0', status: 'CLOSED', committedPoints: 15, completedPoints: 12, completionRate: 0.8 },
      { sprintId: 898, name: 'Sprint 0b', status: 'CLOSED', committedPoints: 18, completedPoints: 18, completionRate: 1 },
      { sprintId: 899, name: 'Sprint 1', status: 'CLOSED', committedPoints: 20, completedPoints: 17, completionRate: 0.85 },
      { sprintId: 900, name: 'Sprint 2', status: 'ACTIVE', committedPoints: 23, completedPoints: 3, completionRate: null }
    ]
  }) }));
  await page.reload();
  await page.waitForTimeout(1800);
}
export default async function (page, out, name) {
  await mockSprint(page);
  await page.screenshot({ path: `${out}/${name}-mock.png`, fullPage: true });
}
