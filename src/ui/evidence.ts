import { CAST } from '../data/hotel';
import { findEvidence, statementText } from '../engine/casefile';
import type { CaseDef, ClueIcon } from '../engine/types';

export interface EvidenceView {
  id: string;
  kind: 'fact' | 'clue' | 'statement';
  title: string;
  text: string;
  icon: ClueIcon;
  /** Une déclaration démontée (aveu obtenu). */
  corrected: boolean;
  /** Une déclaration encore non vérifiée. */
  unverified: boolean;
}

export function viewEvidence(c: CaseDef, id: string, broken: readonly string[]): EvidenceView | null {
  const e = findEvidence(c, id, broken);
  if (!e) return null;
  if (e.kind === 'fact') return { id, kind: 'fact', title: e.item.title, text: e.item.text, icon: 'registre', corrected: false, unverified: false };
  if (e.kind === 'clue') return { id, kind: 'clue', title: e.item.title, text: e.item.text, icon: e.item.icon, corrected: false, unverified: false };
  const who = CAST[e.item.speaker]?.name ?? e.item.speaker;
  return {
    id,
    kind: 'statement',
    title: e.corrected ? `Aveu de ${who}` : `Déclaration de ${who}`,
    text: statementText(e.item, broken),
    icon: 'carnet',
    corrected: e.corrected,
    unverified: !e.corrected,
  };
}
