import { audio } from '../../audio/audio';
import { ROOMS } from '../../data/hotel';
import { availableClues, caseAdjacency } from '../../engine/casefile';
import { guideStep } from '../../engine/guide';
import { discover, unlockedSet, visitRoom, type CaseProgress } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { RoomArt } from '../components/Art';
import { Tip } from '../components/Common';
import { Icon } from '../components/Icons';
import { navigate, toast, updateProgress } from '../store';

/** Main fantôme du premier geste (index pointé vers le haut). */
export const HAND_PATH =
  'M24 30V12a5 5 0 0110 0v14l12.6 3.2A6 6 0 0151 35.6L49 50a8 8 0 01-8 7H30.5a8 8 0 01-6.400-3.2L13.6 39.7a4.4 4.4 0 016.8-5.5L24 38z';

/** Plan Art déco de l'hôtel : 3 × 3 pièces, celles de l'affaire sont ouvertes. */
export function HotelMap({
  c,
  p,
  onPick,
  compact = false,
  guide,
}: {
  c: CaseDef;
  p?: CaseProgress;
  onPick?: (room: string) => void;
  compact?: boolean;
  /** Pièce que la main désigne au tout premier geste ; les autres s'assombrissent. */
  guide?: string | null;
}) {
  const adj = caseAdjacency(c);
  const rooms = Object.values(ROOMS);
  const cellW = 100;
  const gap = 18;
  const pos = (x: number) => x * (cellW + gap) + 9;
  const corridors: [string, string][] = [];
  for (const a of c.rooms) for (const b of adj[a] ?? []) if (a < b) corridors.push([a, b]);
  return (
    <svg class={`hotel-map ${compact ? 'compact' : ''} ${guide ? 'guide' : ''}`} viewBox="0 0 372 372" role="group" aria-label="Plan de l'hôtel">
      <rect x="1" y="1" width="370" height="370" rx="6" class="map-frame" />
      {c.moveRule &&
        corridors.map(([a, b]) => {
          const ra = ROOMS[a]!;
          const rb = ROOMS[b]!;
          return (
            <line
              class="map-corridor"
              x1={pos(ra.x) + cellW / 2}
              y1={pos(ra.y) + cellW / 2}
              x2={pos(rb.x) + cellW / 2}
              y2={pos(rb.y) + cellW / 2}
            />
          );
        })}
      {rooms.map((r) => {
        const open = c.rooms.includes(r.id);
        const murder = c.murder.room === r.id;
        const total = c.clues.filter((k) => k.room === r.id).length;
        const found = p ? p.discovered.filter((id) => c.clues.find((k) => k.id === id)?.room === r.id).length : 0;
        const x = pos(r.x);
        const y = pos(r.y);
        return (
          <g
            class={`map-room ${open ? 'open' : 'closed'} ${murder ? 'murder' : ''} ${guide === r.id ? 'cible' : ''}`}
            style={{ '--hue': r.hue }}
            tabIndex={open && onPick ? 0 : -1}
            role={open && onPick ? 'button' : undefined}
            aria-label={open ? `${r.name}${murder ? ', lieu du crime' : ''}` : `${r.name}, fermé`}
            data-testid={open ? `piece-${r.id}` : undefined}
            onClick={() => open && onPick?.(r.id)}
            onKeyDown={(e) => open && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick?.(r.id))}
          >
            <rect x={x} y={y} width={cellW} height={cellW} rx="4" />
            <rect x={x + 5} y={y + 5} width={cellW - 10} height={cellW - 10} rx="2" class="inner" />
            <text x={x + cellW / 2} y={y + cellW / 2 - (compact ? 0 : 6)} class="map-label">
              {r.short}
            </text>
            {!compact && open && total > 0 && (
              <text x={x + cellW / 2} y={y + cellW / 2 + 16} class="map-count">
                {found}/{total} indice{total > 1 ? 's' : ''}
              </text>
            )}
            {!open && !compact && (
              <text x={x + cellW / 2} y={y + cellW / 2 + 16} class="map-count">
                fermé
              </text>
            )}
            {murder && <circle cx={x + cellW - 14} cy={y + 14} r="7" class="map-seal" />}
          </g>
        );
      })}
      {guide && ROOMS[guide] && (
        <g class="map-hand" data-testid="main-guide" transform={`translate(${pos(ROOMS[guide]!.x) + cellW / 2 - 22} ${pos(ROOMS[guide]!.y) + cellW / 2 + 14})`}>
          <path class="hand-shape" transform="scale(0.9)" d={HAND_PATH} />
        </g>
      )}
    </svg>
  );
}

export function HotelTab({ c, p, room }: { c: CaseDef; p: CaseProgress; room?: string }) {
  if (room) return <RoomView c={c} p={p} room={room} />;
  const totalFound = p.discovered.length;
  const g = guideStep(c, p);
  return (
    <section class="hotel-tab">
      {c.number === 1 && totalFound < 3 && (
        <Tip>Commencez par fouiller les pièces ouvertes. Un indice matériel ne ment jamais : c'est votre meilleure arme contre les menteurs.</Tip>
      )}
      <div class="panel">
        <p class="lead">
          Touchez une pièce pour la fouiller. <span class="muted">{totalFound}/{c.clues.length} indices trouvés.</span>
        </p>
        <HotelMap
          c={c}
          p={p}
          guide={g?.kind === 'piece' ? g.room : null}
          onPick={(r) => {
            audio.play('page');
            updateProgress(c, (q) => visitRoom(q, r));
            navigate({ screen: 'enquete', caseId: c.id, tab: 'hotel', room: r });
          }}
        />
        <p class="legend">
          <span class="legend-seal" /> Lieu du crime {c.moveRule && <> · <span class="legend-corridor" /> Couloirs praticables</>}
        </p>
      </div>
    </section>
  );
}

function RoomView({ c, p, room }: { c: CaseDef; p: CaseProgress; room: string }) {
  const r = ROOMS[room]!;
  const clues = availableClues(c, room, unlockedSet(c, p));
  const g = guideStep(c, p, room);
  const target = g?.kind === 'indice' ? g.clue : null;
  return (
    <section class="room-view">
      <button class="link-back" onClick={() => navigate({ screen: 'enquete', caseId: c.id, tab: 'hotel' })} data-testid="retour-plan">
        <Icon name="retour" size={16} /> Plan de l'hôtel
      </button>
      <div class="room-hero">
        <RoomArt id={room} eager />
        <div class="room-hero-text">
          <h2>{r.name}</h2>
          <p>{r.description}</p>
          {c.murder.room === room && <p class="murder-tag">Lieu du crime · {c.times[c.murder.time]}</p>}
        </div>
      </div>
      {clues.length === 0 && <p class="panel muted">Rien d'utile ici. Ce soir, la pièce n'a rien à vous dire.</p>}
      <ul class="clue-list">
        {clues.map((k) => {
          const found = p.discovered.includes(k.id);
          return (
            <li key={k.id}>
              {found ? (
                <article class="clue-card found" data-testid={`indice-${k.id}`}>
                  <span class="clue-icon">
                    <Icon name={k.icon} size={26} />
                  </span>
                  <div>
                    <h3>{k.title}</h3>
                    <p>{k.text}</p>
                  </div>
                </article>
              ) : (
                <button
                  class={`clue-card hidden ${target === k.id ? 'cible' : target ? 'attenue' : ''}`}
                  data-testid={`examiner-${k.id}`}
                  onClick={() => {
                    audio.play('page');
                    updateProgress(c, (q) => discover(c, q, k.id));
                    toast(`Indice ajouté au carnet : ${k.title}`, 'succes');
                  }}
                >
                  <span class="clue-icon">
                    <Icon name="loupe" size={26} />
                  </span>
                  <div>
                    <h3>Quelque chose attire votre regard…</h3>
                    <p class="muted">Examiner</p>
                  </div>
                  {target === k.id && (
                    <svg class="hand" data-testid="main-guide" viewBox="0 0 64 64" aria-hidden="true">
                      <path class="hand-shape" d={HAND_PATH} />
                    </svg>
                  )}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
