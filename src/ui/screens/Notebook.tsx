import { CAST } from '../../data/hotel';
import { presentableEvidence, type CaseProgress } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { Icon } from '../components/Icons';
import { viewEvidence } from '../evidence';

export function NotebookTab({ c, p }: { c: CaseDef; p: CaseProgress }) {
  const views = presentableEvidence(c, p)
    .map((id) => viewEvidence(c, id, p.broken))
    .filter((v): v is NonNullable<typeof v> => !!v);
  const chats = c.chats.filter((t) => p.chatsRead.includes(t.id));
  const lies = c.statements.filter((s) => s.lie).length;
  return (
    <section class="notebook">
      <div class="panel paper">
        <h2 class="case-title">Carnet de l'enquête</h2>
        <dl class="stats">
          <div><dt>Indices</dt><dd>{p.discovered.length}/{c.clues.length}</dd></div>
          <div><dt>Mensonges démontés</dt><dd>{p.broken.length}/{lies}</dd></div>
          <div><dt>Témoins vus</dt><dd>{p.met.length}/{c.suspects.length}</dd></div>
        </dl>
        <p class="victim-line">
          <strong>{c.victim.name}</strong> — {c.victim.description}
        </p>
        {(['fact', 'clue', 'statement'] as const).map((kind) => {
          const vs = views.filter((v) => v.kind === kind);
          if (!vs.length) return null;
          return (
            <>
              <h3 class="section-title">{kind === 'fact' ? 'Faits établis' : kind === 'clue' ? 'Indices matériels' : 'Déclarations'}</h3>
              <ul class="note-list">
                {vs.map((v) => (
                  <li class={`note note-${v.kind} ${v.unverified ? 'unverified' : ''} ${v.corrected ? 'corrected' : ''}`}>
                    <Icon name={v.icon} size={16} />
                    <div>
                      <strong>{v.title}</strong>
                      <p>{v.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          );
        })}
        {chats.length > 0 && <h3 class="section-title">Confidences</h3>}
        <ul class="note-list">
          {chats.map((t) => (
            <li class="note">
              <Icon name="temoins" size={16} />
              <div>
                <strong>{CAST[t.speaker]!.name} : {t.question}</strong>
                <p>« {t.answer} »</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
