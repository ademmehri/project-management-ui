// Fenêtre d'affectation intelligente avec candidats et scores fictifs (SOAP employés + suggestions interceptés).
// Ouvre la fenêtre, survole un score, déplie « Pourquoi ? », sélectionne puis Annule : rien n'est enregistré.
const cors = { 'access-control-allow-origin': '*' };
const employee = (id, first, last, position, skills) => `
  <ns2:employee><ns2:id>${id}</ns2:id><ns2:firstName>${first}</ns2:firstName><ns2:lastName>${last}</ns2:lastName>
  <ns2:email>${first.toLowerCase()}@demo.local</ns2:email><ns2:position>${position}</ns2:position><ns2:department>R&amp;D</ns2:department>
  <ns2:active>true</ns2:active><ns2:skills>${skills}</ns2:skills><ns2:seniority>CONFIRMED</ns2:seniority></ns2:employee>`;
const soap = `<?xml version="1.0" encoding="UTF-8"?>
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Body>
<ns2:getAllEmployeesResponse xmlns:ns2="http://projectmanagement.com/employees">
${employee(11, 'Amira', 'Ben Salah', 'Développeuse full-stack', 'Angular, Java')}
${employee(12, 'Youssef', 'Trabelsi', 'Développeur back-end', 'Java, Spring')}
${employee(13, 'Lina', 'Gharbi', 'Développeuse front-end', 'Angular')}
</ns2:getAllEmployeesResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>`;
const suggestion = (employeeId, employeeName, score, factors, extra = {}) => ({
  role: 'DEVELOPER', employeeId, employeeName, score, onLeave: false, currentAssignments: 2, activeSprintPoints: 8, factors, ...extra
});
export default async function (page, out, name) {
  await page.route('**/ws', async route => {
    const body = route.request().postData() ?? '';
    if (body.includes('getAllEmployeesRequest')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/xml' }, body: soap });
    return route.continue();
  });
  await page.route('**/assignment-suggestions*', route => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify([
    suggestion(11, 'Amira Ben Salah', 86, [{ label: 'Compétences requises (Angular)', points: 40 }, { label: 'Séniorité confirmée', points: 20 }, { label: 'Historique : 4 stories similaires', points: 30 }, { label: 'Charge du sprint actif', points: -4 }]),
    suggestion(13, 'Lina Gharbi', 64, [{ label: 'Compétences requises (Angular)', points: 40 }, { label: 'Historique : 1 story similaire', points: 10 }, { label: 'Charge du sprint actif', points: 14 }], { currentAssignments: 4, activeSprintPoints: 13 })
  ]) }));
  await page.getByRole('button', { name: 'Développeur' }).first().click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${name}-assign.png` });
  await page.locator('.score').first().hover(); await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}-assign-tooltip.png` });
  await page.getByRole('button', { name: 'Pourquoi ?' }).first().click(); await page.waitForTimeout(300);
  await page.locator('.candidate').first().click(); await page.waitForTimeout(200);
  await page.locator('ui-modal .modal-panel').screenshot({ path: `${out}/${name}-assign-why.png` });
  await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click();
}
