import { expect, type Page, test } from '@playwright/test';
import { CASES } from '../src/data/cases';
import { accuseCulprit, fillBoard, interrogate, searchHotel, skipBriefing } from './helpers';

// Grille tirée du top 10 mobile : le parcours mesure ce que le joueur vit dans ses dix premières secondes.
test.skip(({ isMobile }) => !isMobile, 'grille mesurée sur téléphone');

const lum = (c: number[]) => {
  const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
};
/** Contraste WCAG d'une couleur CSS (rgb ou rgba) posée sur un fond opaque. */
function contrast(css: string, bg: number[]): number {
  const [r, g, b, a = 1] = css.match(/[\d.]+/g)!.map(Number) as [number, number, number, number?];
  const c = [r, g, b].map((v, k) => v * a + bg[k]! * (1 - a));
  const [hi, lo] = [lum(c), lum(bg)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
const NIGHT = [17, 32, 54]; // --night-800, le fond le plus clair derrière un texte clair
const PAPER = [243, 234, 214];
const IVOIRE = [239, 231, 211]; // --ivoire, la page du registre de la réception

async function readable(page: Page, selectors: string[], bg: number[]) {
  for (const sel of selectors) {
    const css = await page.locator(sel).first().evaluate((el) => getComputedStyle(el).color);
    expect(contrast(css, bg), `contraste de « ${sel} »`).toBeGreaterThanOrEqual(4.5);
  }
}
/** Commandes visibles de moins de 44 px. */
const tooSmall = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, [role=button]')]
      .map((e) => ({ t: e.dataset.testid ?? e.textContent?.trim().slice(0, 20), r: e.getBoundingClientRect() }))
      .filter((x) => x.r.width > 0 && (x.r.width < 44 || x.r.height < 44))
      .map((x) => `${x.t} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`),
  );

test('grille : accueil à un gros bouton, premier indice en moins de 10 s, main fantôme, cibles et contrastes', async ({ page }) => {
  const c = CASES[0]!;
  const t0 = Date.now();
  await page.goto('./');
  const h = page.viewportSize()!.height;

  // Accueil : une seule clé de chambre, sous le pouce.
  const b = (await page.getByTestId('jouer').boundingBox())!;
  expect(b.width).toBeGreaterThanOrEqual(240);
  expect(b.height).toBeGreaterThanOrEqual(52);
  const centre = (b.y + b.height / 2) / h;
  expect(centre).toBeGreaterThanOrEqual(0.72);
  expect(centre).toBeLessThanOrEqual(0.79);
  await expect(page.locator('.title-screen .cle-chambre')).toHaveCount(1);
  await expect(page.locator('.title-screen .btn-plaque, .title-screen .btn-carton')).toHaveCount(0);
  expect(await tooSmall(page)).toEqual([]);
  await readable(page, ['.title-kicker', '.title-tagline'], [7, 13, 23]);
  await readable(page, ['[data-testid=affaires] .registre-libelle', '[data-testid=reglages] .registre-detail', '.registre-no'], IVOIRE);

  // Deux écrans au plus avant de jouer : le titre, puis le récit sur une seule page.
  let screens = 1;
  await page.getByTestId('jouer').tap();
  await expect(page.getByTestId('briefing-suite')).toBeVisible();
  screens++;
  const cta = (await page.getByTestId('briefing-suite').boundingBox())!;
  expect(cta.y + cta.height, 'le bouton du récit est à l’écran sans défiler').toBeLessThanOrEqual(h);
  expect(cta.width).toBeGreaterThanOrEqual(240);
  expect(cta.height).toBeGreaterThanOrEqual(52);
  await readable(page, ['.briefing-text p', '.victim p', '.cast-strip figcaption'], PAPER);
  await page.getByTestId('briefing-suite').tap();
  expect(screens).toBeLessThanOrEqual(2);

  // Plan : la main désigne le lieu du crime, les autres pièces s'effacent, la cible fait au moins 44 px.
  const room = page.getByTestId(`piece-${c.murder.room}`);
  await expect(room).toHaveClass(/cible/);
  await expect(page.locator('.hotel-map.guide .map-room.open:not(.cible)').first()).toHaveCSS('opacity', '0.5');
  const rb = (await room.boundingBox())!;
  expect(Math.min(rb.width, rb.height)).toBeGreaterThanOrEqual(44);
  const hand = (await page.getByTestId('main-guide').boundingBox())!;
  const hx = hand.x + hand.width / 2;
  expect(hx, 'la main pointe dans la pièce').toBeGreaterThan(rb.x);
  expect(hx).toBeLessThan(rb.x + rb.width);
  expect(hand.y).toBeGreaterThan(rb.y);
  expect(hand.y).toBeLessThan(rb.y + rb.height);
  // La main ne vole aucun toucher : la pièce s'ouvre même en tapant sur elle.
  await page.touchscreen.tap(hx, hand.y + 6);
  await expect(page.getByTestId('retour-plan')).toBeVisible();
  expect(await tooSmall(page)).toEqual([]);

  // Pièce : la main désigne l'indice ; un toucher sur elle le révèle. Premier geste gagnant en moins de 10 s.
  const clue = c.clues.find((k) => k.room === c.murder.room)!;
  await expect(page.getByTestId(`examiner-${clue.id}`)).toHaveClass(/cible/);
  const h2 = (await page.getByTestId('main-guide').boundingBox())!;
  await page.touchscreen.tap(h2.x + h2.width / 2, h2.y + h2.height / 2);
  await expect(page.getByTestId(`indice-${clue.id}`)).toBeVisible();
  expect(Date.now() - t0, 'premier indice trouvé en moins de 10 s').toBeLessThan(10_000);
  await expect(page.getByTestId('main-guide')).toHaveCount(0);
  await readable(page, ['.room-hero-text p', '.clue-card.hidden p', '.tabbar button:not(.on)'], NIGHT);
  await readable(page, ['.clue-card.found p'], PAPER);

  // Chaque onglet : aucune commande sous 44 px, aucun débordement.
  for (const tab of ['temoins', 'chrono', 'carnet'] as const) {
    await page.getByTestId(`onglet-${tab}`).tap();
    if (tab === 'temoins') await page.getByTestId(`temoin-${c.suspects[0]}`).tap();
    expect(await tooSmall(page), tab).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), tab).toBeLessThanOrEqual(1);
    if (tab === 'temoins') {
      await readable(page, ['.statement', '.link-back', '.section-title'], NIGHT);
      await page.getByTestId('retour-temoins').tap();
    }
    if (tab === 'chrono') await readable(page, ['.board th', '.cell', '.note p', '.note em', '.board-panel .muted'], NIGHT);
  }
  // Le carnet est en papier : brun sur crème.
  await readable(page, ['.note p', '.note strong', '.section-title', '.stats dt'], PAPER);
});

test('grille : le verdict arrive en file, nomme l’exploit et finit sur ce qui attend le joueur', async ({ page }) => {
  const c = CASES[0]!;
  await page.goto('./');
  await page.getByTestId('jouer').tap();
  await skipBriefing(page);
  await searchHotel(page, c);
  await interrogate(page, c);
  await fillBoard(page, c);
  await accuseCulprit(page, c);
  await expect(page.getByTestId('exploit')).toContainText('Sans une seule erreur');
  await expect(page.getByTestId('suite')).toContainText(`Nuit suivante ouverte : ${CASES[1]!.title}`);
  // Un bloc toutes les 300 ms, la suite en dernier.
  const ranks = await page.locator('.verdict.file > [style]').evaluateAll((els) => els.map((e) => Number((e as HTMLElement).style.getPropertyValue('--i'))));
  expect(ranks).toEqual(ranks.map((_, i) => i));
  expect(ranks.length).toBeGreaterThanOrEqual(6);
  const last = await page.locator('.verdict.file > [style]').last();
  await expect(last).toHaveAttribute('data-testid', 'suite');
  expect(await last.evaluate((e) => getComputedStyle(e).animationDelay)).toBe(`${((ranks.length - 1) * 0.3).toFixed(1).replace(/\.0$/, '')}s`);
  await readable(page, ['.feat', '.reward', '.confession', '.stats dt'], PAPER);
  expect(await tooSmall(page)).toEqual([]);
  // La nuit suivante se lance en un toucher.
  await page.getByTestId('affaire-suivante').tap();
  await expect(page.getByTestId('briefing-suite')).toBeVisible();
});
