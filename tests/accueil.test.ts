import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/cases';
import { newProgress } from '../src/engine/progress';
import { defaultSave, type SaveData } from '../src/save/save';
import { chambreDe, cleDuTitre, registreDuTitre } from '../src/ui/accueil';

const c1 = CASES[0]!;
const c2 = CASES[1]!;

describe('écran titre : la clé de chambre', () => {
  it('premier lancement : « Prendre la clé » de la chambre 101, vers le récit de la première affaire', () => {
    const k = cleDuTitre(defaultSave());
    expect(k.verbe).toBe('Prendre la clé');
    expect(k.numero).toBe('101');
    expect(k.testid).toBe('jouer');
    expect(k.mention).toContain(`Affaire n° 1 · ${c1.subtitle}`);
    expect(k.route).toEqual({ screen: 'briefing', caseId: c1.id });
  });

  it('enquête en cours : « Remonter en chambre », vers le plan de l’hôtel', () => {
    const d: SaveData = { ...defaultSave(), currentCase: c1.id, progress: { [c1.id]: { ...newProgress(c1), phase: 'enquete' } } };
    const k = cleDuTitre(d);
    expect(k.verbe).toBe('Remonter en chambre');
    expect(k.testid).toBe('continuer');
    expect(k.mention).toBe(`« ${c1.title} »`);
    expect(k.route).toEqual({ screen: 'enquete', caseId: c1.id, tab: 'hotel' });
  });

  it('affaire suivante ouverte : la clé porte le numéro de sa chambre', () => {
    const d: SaveData = { ...defaultSave(), best: { [c1.id]: 90 } };
    const k = cleDuTitre(d);
    expect(k.verbe).toBe('Prendre la clé');
    expect(k.numero).toBe(chambreDe(c2));
    expect(k.numero).toBe('102');
    expect(k.route).toEqual({ screen: 'briefing', caseId: c2.id });
  });

  it('tout est résolu : « Choisir une clé » ouvre la liste des affaires', () => {
    const d: SaveData = { ...defaultSave(), best: Object.fromEntries(CASES.map((c) => [c.id, 100])) };
    const k = cleDuTitre(d);
    expect(k.verbe).toBe('Choisir une clé');
    expect(k.route).toEqual({ screen: 'affaires' });
  });
});

describe('écran titre : le registre de la réception', () => {
  it('inscrit les affaires puis les réglages, avec ce qu’ils contiennent', () => {
    const lignes = registreDuTitre(defaultSave());
    expect(lignes.map((l) => l.libelle)).toEqual(['Les affaires', 'Réglages']);
    expect(lignes.map((l) => l.testid)).toEqual(['affaires', 'reglages']);
    expect(lignes[0]!.detail).toBe(`0 / ${CASES.length} résolue`);
    expect(lignes[1]!.route).toEqual({ screen: 'reglages', from: { screen: 'titre' } });
  });

  it('compte les nuits résolues', () => {
    const d: SaveData = { ...defaultSave(), best: { [c1.id]: 80, [c2.id]: 70 } };
    expect(registreDuTitre(d)[0]!.detail).toBe(`2 / ${CASES.length} résolues`);
  });
});
