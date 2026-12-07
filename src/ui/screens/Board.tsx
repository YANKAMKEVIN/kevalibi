import { useMemo, useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { CAST, ROOMS } from '../../data/hotel';
import { findConflicts, statementConstraints } from '../../engine/casefile';
import { suspectsOf } from '../../engine/constraints';
import {
  boardSolved, checkBoard, clearUnlocked, gridComplete, presentableEvidence, setCell, useHint, type CaseProgress,
} from '../../engine/progress';
import type { CaseDef, Constraint } from '../../engine/types';
import { Portrait } from '../components/Art';
import { Sheet, Tip } from '../components/Common';
import { Icon } from '../components/Icons';
import { viewEvidence } from '../evidence';
import { navigate, progressOf, toast, updateProgress } from '../store';
import { HotelMap } from './Hotel';

function constraintsOf(c: CaseDef, id: string, broken: readonly string[]): Constraint[] {
  return (
    c.facts.find((f) => f.id === id)?.constraints ??
    c.clues.find((k) => k.id === id)?.constraints ??
    (() => {
      const s = c.statements.find((x) => x.id === id);
      return s ? statementConstraints(s, broken) : [];
    })()
  );
}

export function BoardTab({ c, p }: { c: CaseDef; p: CaseProgress }) {
  const [pick, setPick] = useState<{ s: string; t: number } | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Set<string> | null>(null);
  const [askHint, setAskHint] = useState(false);
  const complete = gridComplete(c, p);
  const solved = boardSolved(c, p);

  const notes = useMemo(() => {
    const ids = presentableEvidence(c, p);
    return ids
      .map((id) => ({ v: viewEvidence(c, id, p.broken)!, cs: constraintsOf(c, id, p.broken) }))
      .filter((n) => n.v && (n.v.kind === 'fact' || n.cs.length > 0))
      .filter((n) => !focus || n.cs.length === 0 || n.cs.some((k) => k.k === 'count' || suspectsOf(k).includes(focus)));
  }, [c, p, focus]);

  const set = (room: string | null) => {
    if (!pick) return;
    audio.play('clic');
    updateProgress(c, (q) => setCell(q, pick.s, pick.t, room));
    setConflicts(null);
    setPick(null);
  };

  const submit = () => {
    const r = checkBoard(c, progressOf(c));
    updateProgress(c, () => r.progress);
    setConflicts(null);
    if (r.newlyLocked.length) {
      audio.play('verrou');
      const names = r.newlyLocked.map((s) => CAST[s]!.name.split(' ').slice(-1)[0]).join(', ');
      toast(`${r.correct}/${c.suspects.length} lignes exactes. Confirmé : ${names}.`, 'succes', 4200);
    } else {
      audio.play('erreur');
      toast(`${r.correct}/${c.suspects.length} lignes exactes. Aucune nouvelle ligne confirmée.`, 'erreur', 4200);
    }
    if (r.correct === c.suspects.length) {
      setTimeout(() => audio.play('succes'), 300);
    }
  };

  const showConflicts = () => {
    updateProgress(c, useHint);
    const q = progressOf(c);
    const found = findConflicts(c, q.grid, q.discovered, q.broken);
    setConflicts(new Set(found.flatMap((f) => f.cells)));
    setAskHint(false);
    toast(found.length ? `${found.length} contradiction${found.length > 1 ? 's' : ''} avec vos preuves sûres.` : 'Aucune contradiction avec vos preuves sûres.', found.length ? 'erreur' : 'info');
  };

  return (
    <section class="board-tab">
      {c.number === 1 && p.checks === 0 && (
        <Tip>Touchez une case pour y placer une pièce. Appuyez-vous d'abord sur les faits, les indices et les aveux ; les déclarations « à vérifier » peuvent mentir. Touchez un portrait pour filtrer les notes.</Tip>
      )}
      <div class="panel board-panel">
        <p class="lead">
          Placez chaque suspect, heure par heure. Le crime : <strong>{ROOMS[c.murder.room]!.name}</strong>, <strong>{c.times[c.murder.time]}</strong>.
        </p>
        <div class="board-scroll">
          <table class="board" style={{ '--cols': c.times.length }} data-testid="chronologie">
            <thead>
              <tr>
                <th scope="col" class="corner">Suspect</th>
                {c.times.map((t, i) => (
                  <th scope="col" class={i === c.murder.time ? 'murder-col' : ''}>
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.suspects.map((s) => {
                const locked = p.locked.includes(s);
                return (
                  <tr class={`${locked ? 'locked' : ''} ${focus === s ? 'focus' : ''}`}>
                    <th scope="row">
                      <button class="row-head" onClick={() => setFocus(focus === s ? null : s)} aria-pressed={focus === s} title="Filtrer les notes">
                        <Portrait id={s} size="s" />
                        <span>{CAST[s]!.name.split(' ').slice(-1)[0]}</span>
                        {locked && <span class="lock" aria-label="confirmé">✓</span>}
                      </button>
                    </th>
                    {c.times.map((_, t) => {
                      const room = p.grid[s]?.[t] ?? null;
                      const r = room ? ROOMS[room] : null;
                      const bad = conflicts?.has(`${s}|${t}`);
                      return (
                        <td class={t === c.murder.time ? 'murder-col' : ''}>
                          <button
                            class={`cell ${r ? 'filled' : ''} ${bad ? 'bad' : ''}`}
                            style={r ? { '--hue': r.hue } : undefined}
                            disabled={locked}
                            data-testid={`case-${s}-${t}`}
                            aria-label={`${CAST[s]!.name}, ${c.times[t]} : ${r ? r.name : 'inconnu'}`}
                            onClick={() => setPick({ s, t })}
                          >
                            {r ? r.short : '?'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div class="board-actions">
          {solved ? (
            <button class="btn btn-plaque" data-testid="aller-accuser" onClick={() => navigate({ screen: 'accusation', caseId: c.id })}>
              Chronologie établie · Accuser
            </button>
          ) : (
            <>
              <button class="btn btn-plaque" disabled={!complete} data-testid="soumettre" onClick={submit}>
                Soumettre la chronologie
              </button>
              <button class="btn btn-carton" data-testid="verifier" onClick={() => setAskHint(true)}>
                <Icon name="loupe" size={16} /> Relire mes notes
              </button>
              <button class="btn btn-carton" onClick={() => (updateProgress(c, clearUnlocked), setConflicts(null))}>
                Effacer
              </button>
            </>
          )}
        </div>
        <p class="muted small">
          {complete || solved
            ? `Vérifications : ${p.checks} (les deux premières sont gratuites).`
            : 'Remplissez toute la grille pour la soumettre. Les lignes exactes seront confirmées.'}
        </p>
      </div>

      <aside class="panel notes">
        <h3 class="section-title">
          Notes {focus && <button class="chip" onClick={() => setFocus(null)}>{CAST[focus]!.name} ✕</button>}
        </h3>
        {c.moveRule && (
          <div class="notes-map">
            <HotelMap c={c} compact />
            <small>Couloirs dans le noir : d'une heure à l'autre, seulement vers une pièce voisine.</small>
          </div>
        )}
        <ul class="note-list">
          {notes.map(({ v }) => (
            <li class={`note note-${v.kind} ${v.unverified ? 'unverified' : ''} ${v.corrected ? 'corrected' : ''}`}>
              <Icon name={v.icon} size={16} />
              <div>
                <strong>{v.title}</strong>
                {v.unverified && <em> · à vérifier</em>}
                <p>{v.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      {pick && (
        <Sheet title={`${CAST[pick.s]!.name} · ${c.times[pick.t]}`} onClose={() => setPick(null)} testid="choix-piece">
          <div class="room-picker">
            {c.rooms.map((r) => (
              <button
                class={`room-token ${p.grid[pick.s]?.[pick.t] === r ? 'on' : ''}`}
                style={{ '--hue': ROOMS[r]!.hue }}
                data-testid={`choisir-${r}`}
                onClick={() => set(r)}
              >
                {ROOMS[r]!.name}
              </button>
            ))}
            <button class="room-token clear" onClick={() => set(null)}>
              Je ne sais pas
            </button>
          </div>
        </Sheet>
      )}

      {askHint && (
        <Sheet title="Relire mes notes ?" onClose={() => setAskHint(false)} testid="confirmer-aide">
          <p>Je signale les cases qui contredisent vos preuves sûres (faits, indices, aveux). Les témoignages non vérifiés ne comptent pas. Cela coûte quelques points de score.</p>
          <div class="row">
            <button class="btn" onClick={() => setAskHint(false)}>Non merci</button>
            <button class="btn btn-plaque" onClick={showConflicts} data-testid="oui-aide">
              Relire
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
