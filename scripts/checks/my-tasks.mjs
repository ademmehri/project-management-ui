// Mes sous-tâches : ouvre la fenêtre d'affectation intelligente (lecture des suggestions), puis Annuler.
export default async function (page, out, name) {
  const assign = page.getByRole('button', { name: 'Développeur' }).first();
  if (await assign.count()) {
    await assign.click(); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-assign.png` });
    const score = page.locator('.score').first();
    if (await score.count()) { await score.hover(); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}-assign-tooltip.png` }); }
    const why = page.getByRole('button', { name: 'Pourquoi ?' }).first();
    if (await why.count()) { await why.click(); await page.waitForTimeout(300); await page.locator('ui-modal .modal-panel').screenshot({ path: `${out}/${name}-assign-why.png` }); }
    await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click();
  }
}
