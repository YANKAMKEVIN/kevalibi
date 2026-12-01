import { expect, type Page } from '@playwright/test';
import type { CaseDef } from '../src/engine/types';

/** Premier lancement : le gros bouton du titre mène droit au briefing de la première affaire. */
export async function startFirstCase(page: Page) {
  await page.goto('./');
  await page.getByTestId('jouer').click();
  await expect(page.getByTestId('briefing-suite')).toBeVisible();
}

/** Le briefing tient sur un écran : un seul bouton ouvre l'enquête. */
export async function skipBriefing(page: Page, _c?: CaseDef) {
  await page.getByTestId('briefing-suite').click();
  await expect(page.getByTestId('onglet-hotel')).toBeVisible();
}

/** Fouille toutes les pièces de l'affaire. */
export async function searchHotel(page: Page, c: CaseDef) {
  await page.getByTestId('onglet-hotel').click();
  for (const room of c.rooms) {
    const clues = c.clues.filter((k) => k.room === room);
    if (!clues.length) continue;
    await page.getByTestId(`piece-${room}`).click();
    for (const k of clues) {
      await page.getByTestId(`examiner-${k.id}`).click();
      await expect(page.getByTestId(`indice-${k.id}`)).toBeVisible();
    }
    await page.getByTestId('retour-plan').click();
  }
}

/** Rencontre chaque suspect et démonte chaque mensonge avec la bonne preuve. */
export async function interrogate(page: Page, c: CaseDef) {
  await page.getByTestId('onglet-temoins').click();
  for (const s of c.suspects) {
    await page.getByTestId(`temoin-${s}`).click();
    await page.getByTestId('retour-temoins').click();
  }
  for (const st of c.statements.filter((x) => x.lie)) {
    await page.getByTestId(`temoin-${st.speaker}`).click();
    await page.getByTestId(`contester-${st.id}`).click();
    await page.getByTestId(`preuve-${st.lie!.brokenBy[0]}`).click();
    await expect(page.getByTestId('aveu')).toBeVisible();
    await page.getByTestId('aveu').click();
    await expect(page.getByTestId(`declaration-${st.id}`)).toContainText('avoue');
    for (const chat of c.chats.filter((t) => t.speaker === st.speaker)) {
      await page.getByTestId(`question-${chat.id}`).click();
    }
    await page.getByTestId('retour-temoins').click();
  }
}

/** Remplit la chronologie avec la solution et la soumet. */
export async function fillBoard(page: Page, c: CaseDef) {
  await page.getByTestId('onglet-chrono').click();
  for (const s of c.suspects) {
    for (let t = 0; t < c.times.length; t++) {
      await page.getByTestId(`case-${s}-${t}`).click();
      await page.getByTestId(`choisir-${c.solution[s]![t]}`).click();
    }
  }
  await page.getByTestId('soumettre').click();
  await expect(page.getByTestId('aller-accuser')).toBeVisible();
}

export async function accuseCulprit(page: Page, c: CaseDef) {
  await page.getByTestId('aller-accuser').click();
  await page.getByTestId(`accuser-${c.culprit}`).click();
  await page.getByTestId(`mobile-${c.motive}`).click();
  await page.getByTestId('accuser').click();
  await expect(page.getByTestId('verdict')).toBeVisible();
}
