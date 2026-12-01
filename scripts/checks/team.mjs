// Équipe : ouvre l'édition des compétences du premier employé puis annule (aucun enregistrement).
export default async function (page, out, name) {
  const edit = page.locator('app-team-skills button[aria-label^="Modifier les compétences"]').first();
  if (await edit.count()) {
    await edit.click(); await page.waitForTimeout(300);
    await page.locator('app-team-skills').screenshot({ path: `${out}/${name}-skills-edit.png` });
    await page.locator('app-team-skills').getByRole('button', { name: 'Annuler' }).click();
  }
}
