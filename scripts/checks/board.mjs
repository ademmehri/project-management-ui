// Scrum board : survol d'une carte (lecture seule ; les déplacements écriraient en base).
export default async function (page, out, name) {
  const card = page.locator('.card-item').first();
  if (await card.count()) {
    await card.hover();
    await page.waitForTimeout(300);
    await page.locator('.board').screenshot({ path: `${out}/${name}-hover.png` });
  }
}
