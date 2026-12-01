// Actions de vérification du Sprint planning (lecture seule).
export default async function (page, out, name) {
  const propose = page.getByRole('button', { name: /Proposer un contenu/ });
  if (await propose.count()) {
    await propose.click();
    await page.waitForTimeout(1500);
    await page.locator('app-planning-assistant').screenshot({ path: `${out}/${name}-assistant.png` });
  }
  await page.getByRole('button', { name: /Nouveau sprint/ }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}-form.png` });
  await page.locator('ui-modal').getByRole('button', { name: 'Annuler' }).click();
}
