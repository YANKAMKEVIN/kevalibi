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
  it('le texte du bouton doré reste lisible sur tout son dégradé', () => {
    for (const bg of ['gold-300', 'gold-500', 'gold-600'] as const) {
      expect(contrast(token('night-950'), token(bg)), bg).toBeGreaterThanOrEqual(4.5);
    }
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
