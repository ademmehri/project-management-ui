// Ouvre le formulaire de création de la page puis Annule (aucun enregistrement).
export default async function (page, out, name) {
  const create = page.getByRole('button', { name: /^Nouvelle/ }).first();
  if (await create.count()) {
    await create.click(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${name}-form.png` });
    await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click();
  }
  const wf = page.locator('button[aria-label^="Circuit de validation"]').first();
  if (await wf.count()) {
    await wf.click(); await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}-workflow.png` });
    await page.keyboard.press('Escape');
  }
}
