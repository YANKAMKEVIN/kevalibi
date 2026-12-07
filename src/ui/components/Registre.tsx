import type { LigneRegistre } from '../accueil';

/**
 * Le registre de la réception : un livre relié de cuir bordeaux, ouvert sur une page réglée.
 * Chaque ligne inscrite mène à un menu secondaire (les affaires, les réglages).
 */
export function Registre({ lignes, onChoisir }: { lignes: LigneRegistre[]; onChoisir: (l: LigneRegistre) => void }) {
  return (
    <nav class="registre" aria-label="Registre de la réception">
      <header class="registre-tete" aria-hidden="true">
        <span>Registre</span>
        <span>Réception</span>
      </header>
      <ol class="registre-lignes">
        {lignes.map((l, i) => (
          <li key={l.testid}>
            <button type="button" class="registre-ligne" data-testid={l.testid} onClick={() => onChoisir(l)}>
              <span class="registre-no" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span class="registre-libelle">{l.libelle}</span>
              <span class="registre-detail">{l.detail}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
