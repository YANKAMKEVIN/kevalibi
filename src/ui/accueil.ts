import { CASES } from '../data/cases';
import type { CaseDef } from '../engine/types';
import { isUnlocked, type SaveData } from '../save/save';
import type { Route } from './store';

/** Les chambres du premier étage : la clé de l'affaire n° N porte le numéro 100 + N. */
export const chambreDe = (c: CaseDef) => String(100 + c.number);

/** La clé que le concierge tend au joueur sur l'écran titre. */
export interface CleDuTitre {
  /** Le verbe du monde de l'hôtel, gravé sur le porte-clés. */
  verbe: string;
  /** Ce qu'indique la petite ligne gravée au-dessus du verbe. */
  mention: string;
  /** Le numéro frappé sur le médaillon du porte-clés. */
  numero: string;
  testid: 'jouer' | 'continuer';
  route: Route;
}

export function cleDuTitre(data: SaveData): CleDuTitre {
  const current = data.currentCase ? CASES.find((c) => c.id === data.currentCase) : undefined;
  const p = current ? data.progress[current.id] : undefined;
  if (current && p && p.phase !== 'resolue') {
    return {
      verbe: 'Remonter en chambre',
      mention: `« ${current.title} »`,
      numero: chambreDe(current),
      testid: 'continuer',
      route: p.phase === 'briefing' ? { screen: 'briefing', caseId: current.id } : { screen: 'enquete', caseId: current.id, tab: 'hotel' },
    };
  }
  /** Première affaire ouverte et jamais résolue : la clé y mène tout droit. */
  const next = CASES.find((c) => isUnlocked(data, c.id) && data.best[c.id] === undefined);
  if (next) {
    return {
      verbe: 'Prendre la clé',
      mention: `Affaire n° ${next.number} · ${next.subtitle}`,
      numero: chambreDe(next),
      testid: 'jouer',
      route: { screen: 'briefing', caseId: next.id },
    };
  }
  return { verbe: 'Choisir une clé', mention: 'Les trois nuits sont résolues', numero: '★', testid: 'jouer', route: { screen: 'affaires' } };
}

/** Une ligne du registre de la réception (les menus secondaires). */
export interface LigneRegistre {
  libelle: string;
  detail: string;
  testid: string;
  route: Route;
}

export function registreDuTitre(data: SaveData): LigneRegistre[] {
  const resolues = CASES.filter((c) => data.best[c.id] !== undefined).length;
  return [
    {
      libelle: 'Les affaires',
      detail: `${resolues} / ${CASES.length} résolue${resolues > 1 ? 's' : ''}`,
      testid: 'affaires',
      route: { screen: 'affaires' },
    },
    { libelle: 'Réglages', detail: 'Son · texte · confort', testid: 'reglages', route: { screen: 'reglages', from: { screen: 'titre' } } },
  ];
}
