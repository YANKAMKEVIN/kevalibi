import { expect, test } from '@playwright/test';
import { startFirstCase, skipBriefing } from './helpers';

// Identité « Grand hôtel Art déco » : la clé de chambre remplace le bouton doré, le registre de la réception
// porte les menus secondaires, la clé oscille à son crochet sauf si l'on réduit les animations.

test('la clé de chambre porte le verbe de l’hôtel et le numéro de la chambre', async ({ page }) => {
  await page.goto('./');
  const cle = page.getByTestId('jouer');
  await expect(cle).toHaveClass(/cle-chambre/);
  await expect(cle.locator('.cle-verbe')).toHaveText('Prendre la clé');
  await expect(cle.locator('.cle-numero')).toHaveText('101');
  await expect(cle.locator('.cle-mention')).toContainText('Affaire n° 1');
  await expect(page.getByRole('button', { name: /^Prendre la clé, chambre 101/ })).toBeVisible();
  await expect(page.locator('.btn-gold, .btn-ghost')).toHaveCount(0);
  await expect(page.getByText('Enquêter', { exact: true })).toHaveCount(0);
  // Le titre est gravé en Poiret One, embarquée avec le jeu.
  expect(await page.locator('.title-logo').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Poiret One');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('20px "Poiret One"'))).toBe(true);
});

test('le registre de la réception inscrit les affaires et les réglages', async ({ page }) => {
  await page.goto('./');
  const registre = page.getByRole('navigation', { name: 'Registre de la réception' });
  await expect(registre).toBeVisible();
  const lignes = registre.getByRole('button');
  await expect(lignes).toHaveCount(2);
  await expect(lignes.nth(0)).toContainText('Les affaires');
  await expect(lignes.nth(0)).toContainText('0 / 3 résolue');
  await expect(lignes.nth(1)).toContainText('Réglages');
  for (const l of await lignes.all()) {
    const r = (await l.boundingBox())!;
    expect(r.height, 'une ligne du registre se touche du pouce').toBeGreaterThanOrEqual(48);
  }
  await registre.getByRole('button', { name: /Réglages/ }).click();
  await expect(page.locator('.registre-page.settings')).toBeVisible();
  await expect(page.locator('.registre-page-tete')).toContainText('Réglages');
});

test('clé et registre se prennent au clavier, avec un focus visible', async ({ page, isMobile }) => {
  test.skip(isMobile, 'clavier sur ordinateur');
  await page.goto('./');
  const cle = page.getByTestId('jouer');
  const ligne = page.getByTestId('affaires');
  for (const el of [cle, ligne]) {
    await el.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(el).toBeFocused();
    expect(await el.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
  }
  await cle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('briefing-suite')).toBeVisible();
});

test('la clé oscille à son crochet ; le mouvement s’arrête quand on réduit les animations', async ({ page }) => {
  await page.goto('./');
  const anim = () => page.locator('.cle-oscillante').evaluate((e) => getComputedStyle(e).animationName);
  expect(await anim()).toBe('cle-oscille');
  // Réglage du système.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await anim()).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await anim()).toBe('cle-oscille');
  // Réglage du jeu.
  await page.getByTestId('reglages').click();
  await page.getByLabel('Réduire les animations').check();
  await page.getByTestId('retour').click();
  expect(await anim()).toBe('none');
});

test('une enquête en cours : la clé propose de remonter en chambre', async ({ page }) => {
  await startFirstCase(page);
  await skipBriefing(page);
  await page.waitForTimeout(400);
  await page.reload();
  const cle = page.getByTestId('continuer');
  await expect(cle.locator('.cle-verbe')).toHaveText('Remonter en chambre');
  await expect(cle.locator('.cle-mention')).toContainText('La Valse interrompue');
  await cle.click();
  await expect(page.getByTestId('onglet-hotel')).toBeVisible();
});

test('les boutons d’action sont des plaques de porte-clés, les secondaires des cartons', async ({ page }) => {
  await startFirstCase(page);
  await expect(page.getByTestId('briefing-suite')).toHaveClass(/btn-plaque/);
  await skipBriefing(page);
  await page.getByTestId('onglet-chrono').click();
  await expect(page.getByTestId('soumettre')).toHaveClass(/btn-plaque/);
  await expect(page.getByTestId('verifier')).toHaveClass(/btn-carton/);
});
