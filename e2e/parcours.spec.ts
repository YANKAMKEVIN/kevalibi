import { expect, test } from '@playwright/test';
import { CASES } from '../src/data/cases';
import { accuseCulprit, fillBoard, interrogate, searchHotel, skipBriefing } from './helpers';

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  (page as unknown as { __errors: string[] }).__errors = errors;
});

test.afterEach(async ({ page }) => {
  expect((page as unknown as { __errors: string[] }).__errors).toEqual([]);
});

test('parcours complet : les trois affaires jusqu’à l’épilogue, sans faute', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.title-logo')).toBeVisible();
  await page.getByTestId('jouer').click();
  await page.getByTestId(`affaire-${CASES[0]!.id}`).click();

  for (const [i, c] of CASES.entries()) {
    await skipBriefing(page, c);
    await searchHotel(page, c);
    await interrogate(page, c);
    await fillBoard(page, c);
    await accuseCulprit(page, c);
    await expect(page.getByTestId('score')).toHaveText('100 / 100');
    if (i < CASES.length - 1) await page.getByTestId('affaire-suivante').click();
  }
  await page.getByTestId('epilogue').click();
  await expect(page.getByTestId('fin')).toContainText('300 / 300');
});

test('la sauvegarde survit à un rechargement en pleine enquête', async ({ page }) => {
  const c = CASES[0]!;
  await page.goto('./');
  await page.getByTestId('jouer').click();
  await page.getByTestId(`affaire-${c.id}`).click();
  await skipBriefing(page, c);
  await page.getByTestId('piece-biblio').click();
  await page.getByTestId('examiner-v-c-cendre').click();
  await page.getByTestId('onglet-chrono').click();
  await page.getByTestId('case-odile-0').click();
  await page.getByTestId('choisir-salon').click();
  await page.waitForTimeout(400);
  await page.reload();
  await page.getByTestId('continuer').click();
  await page.getByTestId('onglet-chrono').click();
  await expect(page.getByTestId('case-odile-0')).toHaveText('Salon');
  await page.getByTestId('onglet-carnet').click();
  await expect(page.locator('.notebook')).toContainText('Cendre de havane');
});

test('une mauvaise preuve est sanctionnée, une fausse accusation aussi', async ({ page }) => {
  const c = CASES[0]!;
  await page.goto('./');
  await page.getByTestId('jouer').click();
  await page.getByTestId(`affaire-${c.id}`).click();
  await skipBriefing(page, c);
  await searchHotel(page, c);
  await page.getByTestId('onglet-temoins').click();
  await page.getByTestId('temoin-odile').click();
  await page.getByTestId('contester-v-s-odile-22').click();
  await page.getByTestId('preuve-v-c-cendre').click();
  await expect(page.getByTestId('rate')).toBeVisible();
  await page.getByTestId('rate').click();
  await page.getByTestId('retour-temoins').click();
  await interrogate(page, c);
  await fillBoard(page, c);
  await page.getByTestId('aller-accuser').click();
  await page.getByTestId('accuser-odile').click();
  await page.getByTestId(`mobile-${c.motive}`).click();
  await page.getByTestId('accuser').click();
  await expect(page.getByTestId('toast').last()).toContainText('alibi');
  await page.getByTestId(`accuser-${c.culprit}`).click();
  await page.getByTestId('accuser').click();
  await expect(page.getByTestId('score')).toHaveText('67 / 100');
});

test('les réglages et l’effacement de la sauvegarde', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('reglages').click();
  await page.getByRole('button', { name: 'Immédiate' }).click();
  await page.getByTestId('effacer').click();
  await page.getByTestId('confirmer-effacer').click();
  await expect(page.getByTestId('toast')).toContainText('effacée');
  await page.reload();
  await page.getByTestId('reglages').click();
  await expect(page.getByRole('button', { name: 'Immédiate' })).toHaveAttribute('aria-pressed', 'true');
});
