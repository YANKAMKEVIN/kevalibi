import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Deficiency, contrast, deltaE, hex, simulate } from './support/vision';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const token = (name: string) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`jeton introuvable : ${name}`);
  return hex(m[1]!);
};
const muted = hex(css.match(/--muted:\s*(#[0-9a-fA-F]{6})/)![1]!);

describe('palette : lisibilité', () => {
  it('les textes sur la nuit tiennent 4,5:1', () => {
    for (const bg of ['night-900', 'night-800'] as const) {
      for (const fg of ['ivory-100', 'ivory-200', 'gold-300', 'gold-400'] as const) {
        expect(contrast(token(fg), token(bg)), `${fg} sur ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(muted, token(bg)), `muted sur ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('les textes sur le papier tiennent 4,5:1 (brun sur crème, jamais noir sur blanc)', () => {
    for (const fg of ['ink-900', 'ink-700', 'ink-500', 'burgundy-600', 'gold-800'] as const) {
      expect(contrast(token(fg), token('ivory-100')), `${fg} sur papier`).toBeGreaterThanOrEqual(4.5);
    }
    expect(css).not.toMatch(/--paper:\s*#fff(fff)?\b/i);
  });
  it('le texte de la plaque de porte-clés reste lisible sur tout son laiton', () => {
    for (const bg of ['gold-300', 'gold-500', 'gold-600'] as const) {
      expect(contrast(token('night-950'), token(bg)), bg).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('palette : le grand hôtel', () => {
  it('nuit, laiton, ivoire et bordeaux de la planche', () => {
    expect(css).toMatch(/--hotel-nuit:\s*#0e1422/i);
    expect(css).toMatch(/--laiton:\s*#c9a24a/i);
    expect(css).toMatch(/--ivoire:\s*#efe7d3/i);
    expect(css).toMatch(/--bordeaux:\s*#6a1e2a/i);
  });
  it('registre, clé et médaillon tiennent 4,5:1', () => {
    for (const fg of ['ink-900', 'ink-700', 'bordeaux', 'green-600'] as const) {
      expect(contrast(token(fg), token('ivoire')), `${fg} sur l'ivoire du registre`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(token('hotel-nuit'), token('laiton')), 'gravure sur le laiton').toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('ivoire'), token('bordeaux')), 'numéro sur le médaillon').toBeGreaterThanOrEqual(4.5);
  });
  it('le titre est en Poiret One, embarquée en woff2 (latin et latin-ext) avec sa licence OFL', () => {
    expect(css).toMatch(/--font-display:\s*'Poiret One'/);
    const polices = readFileSync(new URL('../src/styles/polices.css', import.meta.url), 'utf8');
    expect(polices).toContain('poiret-one-latin-400-normal.woff2');
    expect(polices).toContain('poiret-one-latin-ext-400-normal.woff2');
    expect(polices).not.toMatch(/\.woff['")]/);
    expect(readFileSync(new URL('../src/assets/polices/OFL-poiret-one.txt', import.meta.url), 'utf8')).toContain('SIL Open Font License');
  });
  it('la clé cesse d’osciller quand on réduit les animations', () => {
    const cle = readFileSync(new URL('../src/styles/cle.css', import.meta.url), 'utf8');
    expect(cle).toMatch(/animation:\s*cle-oscille/);
    expect(cle).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{\s*\.cle-oscillante\s*{\s*animation:\s*none/);
    expect(cle).toMatch(/\.reduce-motion \.cle-oscillante\s*{\s*animation:\s*none !important/);
  });
});

describe('palette : daltonisme', () => {
  // Les trois états d'une case de la chronologie : à placer (laiton), contredite (bordeaux), confirmée (vert).
  const states = { laiton: token('gold-400'), bordeaux: token('burgundy-500'), vert: hex('#6fbf98') };
  it('les états restent distincts dans chaque simulation (ΔE ≥ 10)', () => {
    const names = Object.keys(states) as (keyof typeof states)[];
    for (const d of ['protanopie', 'deutéranopie', 'tritanopie'] as Deficiency[]) {
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          const e = deltaE(simulate(states[names[i]!], d), simulate(states[names[j]!], d));
          expect(e, `${names[i]} / ${names[j]} en ${d}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  });
  it('chaque état porte aussi un signe : « ! » pour la contradiction, « ✓ » pour la ligne confirmée', () => {
    const game = readFileSync(new URL('../src/styles/game.css', import.meta.url), 'utf8');
    expect(game).toMatch(/\.cell\.bad::after\s*{\s*content:\s*'!'/);
    const board = readFileSync(new URL('../src/ui/screens/Board.tsx', import.meta.url), 'utf8');
    expect(board).toContain('aria-label="confirmé">✓');
  });
});
