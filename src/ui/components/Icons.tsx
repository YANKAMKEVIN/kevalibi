import type { ClueIcon } from '../../engine/types';

/** Pictogrammes au trait, dans l'esprit des affiches des années 1930. */
const PATHS: Record<ClueIcon | 'loupe' | 'plan-hotel' | 'temoins' | 'chrono' | 'carnet' | 'retour' | 'reglages' | 'son' | 'etoile' | 'cadenas', string> = {
  montre: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2M10 2h4',
  carnet: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M9 8h6M9 12h6M9 16h4',
  lettre: 'M3 6h18v12H3zM3 6l9 7l9-7',
  cendre: 'M4 16h16l-2 4H6zM8 16c0-3 2-3 2-6M13 16c0-2 2-3 1-6M6 12h12',
  cle: 'M8 14a4 4 0 1 1 0-8a4 4 0 1 1 0 8M11 11h10M18 11v3M21 11v3',
  verre: 'M6 4h12l-5 8v6h3v2H8v-2h3v-6z',
  trace: 'M8 4c2 0 3 2 3 5s-1 5-3 5s-3-2-3-5s1-5 3-5M16 10c2 0 3 2 3 5s-1 5-3 5s-3-2-3-5s1-5 3-5',
  photo: 'M3 7h4l2-3h6l2 3h4v12H3zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7',
  registre: 'M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z',
  partition: 'M4 7h16M4 10h16M4 13h16M4 16h16M9 18V8l8-2v10M9 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0M17 16a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  gant: 'M7 21v-8L5 9l2-1l2 3V4h2v7V3h2v8V4h2v8l2-3l2 1l-3 6v5z',
  fiole: 'M10 3h4M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10',
  plan: 'M3 6l6-2l6 2l6-2v14l-6 2l-6-2l-6 2zM9 4v14M15 6v14',
  bougie: 'M10 10h4v11h-4zM12 3c1 2 2 3 0 6c-2-3-1-4 0-6',
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  loupe: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.5 14.5L20 20',
  'plan-hotel': 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  temoins: 'M8 11a3 3 0 1 0 0-6a3 3 0 1 0 0 6M2 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M18 14c2 1 4 3 4 6',
  chrono: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5h4',
  retour: 'M15 5l-7 7l7 7',
  reglages: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  son: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12',
  etoile: 'M12 3l2.6 5.6L20 9.5l-4 4l1 6L12 16.8L7 19.5l1-6l-4-4l5.4-.9z',
  cadenas: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, title }: { name: IconName; size?: number; title?: string }) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
