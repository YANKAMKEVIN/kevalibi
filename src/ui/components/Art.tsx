import { CAST, ROOMS } from '../../data/hotel';

/** Toutes les illustrations présentes dans src/assets/art, détectées à la compilation. */
const FILES = import.meta.glob('../../assets/art/*.{webp,jpg,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const BY_NAME: Record<string, string> = {};
for (const [path, url] of Object.entries(FILES)) {
  const name = path.split('/').pop()!.replace(/\.(webp|jpg|png)$/, '');
  BY_NAME[name] = url;
}

export function artUrl(name: string): string | undefined {
  return BY_NAME[name];
}

interface ArtProps {
  name: string;
  /** Teinte de repli pour le décor peint en CSS quand l'image n'existe pas. */
  hue: number;
  label: string;
  class?: string;
  eager?: boolean;
  motif?: 'piece' | 'portrait' | 'scene';
  initials?: string;
}

/**
 * Affiche une illustration peinte, ou à défaut un décor Art déco dessiné en CSS/SVG,
 * pour que le jeu reste beau même avant l'arrivée des images.
 */
export function Art({ name, hue, label, class: cls = '', eager = false, motif = 'scene', initials }: ArtProps) {
  const url = artUrl(name);
  if (url) {
    return (
      <div class={`art ${cls}`} style={{ '--hue': hue }}>
        <img src={url} alt={label} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      </div>
    );
  }
  return (
    <div class={`art art-fallback art-${motif} ${cls}`} style={{ '--hue': hue }} role="img" aria-label={label}>
      <svg class="art-deco" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={`g-${name}`} cx="50%" cy="38%" r="70%">
            <stop offset="0" stop-color={`hsl(${hue} 55% 42%)`} />
            <stop offset="1" stop-color={`hsl(${hue} 45% 8%)`} />
          </radialGradient>
        </defs>
        <rect width="200" height="120" fill={`url(#g-${name})`} />
        <g stroke="hsl(42 60% 62% / .45)" fill="none" stroke-width=".6">
          {Array.from({ length: 9 }, (_, i) => (
            <line x1="100" y1="128" x2={100 + (i - 4) * 34} y2="-10" />
          ))}
          <circle cx="100" cy="128" r="46" />
          <circle cx="100" cy="128" r="64" />
          <circle cx="100" cy="128" r="84" />
        </g>
      </svg>
      {motif === 'portrait' && <span class="art-initials">{initials}</span>}
      {motif !== 'portrait' && <span class="art-caption">{label}</span>}
    </div>
  );
}

export function Portrait({ id, size = 'm' }: { id: string; size?: 's' | 'm' | 'l' }) {
  const c = CAST[id];
  if (!c) return null;
  return (
    <Art
      name={`portrait-${id}`}
      hue={c.hue}
      label={c.name}
      motif="portrait"
      initials={c.initials}
      class={`portrait portrait-${size}`}
    />
  );
}

export function RoomArt({ id, eager }: { id: string; eager?: boolean }) {
  const r = ROOMS[id];
  if (!r) return null;
  return <Art name={`piece-${id}`} hue={r.hue} label={r.name} motif="piece" class="room-art" eager={eager ?? false} />;
}
