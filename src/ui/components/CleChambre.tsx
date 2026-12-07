import type { CleDuTitre } from '../accueil';

/**
 * La clé de chambre du Grand Hôtel Céleste : une clé à panneton, passée derrière un grand porte-clés
 * en laiton numéroté, suspendue à son crochet. Elle remplace le gros bouton doré de l'écran titre.
 * Au repos elle oscille doucement (coupé si l'on réduit les animations).
 */
export function CleChambre({ cle, onPrendre }: { cle: CleDuTitre; onPrendre: () => void }) {
  return (
    <button
      type="button"
      class="cle-chambre"
      data-testid={cle.testid}
      aria-label={`${cle.verbe}, chambre ${cle.numero} : ${cle.mention}`}
      onClick={onPrendre}
    >
      <span class="cle-crochet" aria-hidden="true" />
      <span class="cle-oscillante">
        <svg class="cle-dessin" viewBox="0 0 340 122" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="cle-laiton" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#f0d792" />
              <stop offset="0.45" stop-color="#c9a24a" />
              <stop offset="1" stop-color="#9c7a32" />
            </linearGradient>
            <linearGradient id="cle-bronze" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#e3c47c" />
              <stop offset="1" stop-color="#8a6a2f" />
            </linearGradient>
          </defs>
          {/* Anneau qui pend au crochet */}
          <circle cx="170" cy="14" r="9" fill="none" stroke="url(#cle-bronze)" stroke-width="3.2" />
          {/* La clé, couchée derrière la plaque : l'anneau à gauche, le panneton à droite */}
          <g class="cle-metal" fill="url(#cle-bronze)" stroke="#5c4519" stroke-width="1.2">
            <rect x="30" y="61" width="290" height="8" rx="2" />
            <path d="M318 65h12v24h-6v-6h-6v-4h6v-4h-6z" />
            <circle cx="24" cy="65" r="18" />
            <circle cx="24" cy="65" r="8.5" fill="#0e1422" />
            <path d="M24 46.5 28 52 24 57.5 20 52z M24 72.5 28 78 24 83.5 20 78z" fill="#6f5524" stroke="none" />
          </g>
          {/* Le porte-clés : plaque de laiton à pans coupés, œillet en haut */}
          <circle cx="170" cy="32" r="13" fill="url(#cle-laiton)" stroke="#6f5524" stroke-width="1.4" />
          <path
            d="M62 30H278L296 48V86L278 104H62L44 86V48Z"
            fill="url(#cle-laiton)"
            stroke="#6f5524"
            stroke-width="1.6"
          />
          <path d="M66 36H274L290 52V82L274 98H66L50 82V52Z" fill="none" stroke="#7d5f27" stroke-width="1.1" opacity="0.8" />
          <path d="M66 37H274" stroke="#fff3cf" stroke-width="1" opacity="0.6" />
          <circle cx="170" cy="27" r="4.6" fill="#0e1422" />
          {/* Médaillon d'émail bordeaux où est frappé le numéro */}
          <ellipse cx="170" cy="106" rx="31" ry="14" fill="#6a1e2a" stroke="url(#cle-laiton)" stroke-width="3" />
        </svg>
        <span class="cle-mention">{cle.mention}</span>
        <span class="cle-verbe">{cle.verbe}</span>
        <span class="cle-numero" aria-hidden="true">
          {cle.numero}
        </span>
      </span>
    </button>
  );
}
