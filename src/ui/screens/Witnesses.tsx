import { useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { CAST } from '../../data/hotel';
import { availableChats, availableStatements, statementText } from '../../engine/casefile';
import { contest, meet, presentableEvidence, readChat, unlockedSet, type CaseProgress } from '../../engine/progress';
import type { CaseDef, Statement } from '../../engine/types';
import { Portrait } from '../components/Art';
import { Sheet, Tip } from '../components/Common';
import { Icon } from '../components/Icons';
import { viewEvidence } from '../evidence';
import { getState, navigate, progressOf, toast, updateProgress } from '../store';

export function WitnessesTab({ c, p, suspect }: { c: CaseDef; p: CaseProgress; suspect?: string }) {
  if (suspect) return <Interrogation c={c} p={p} who={suspect} />;
  return (
    <section class="witnesses">
      {c.number === 1 && p.broken.length === 0 ? (
        <Tip>Quelqu'un ment forcément. Écoutez chaque suspect, puis touchez « Contester » sous la déclaration suspecte et présentez la preuve qui la contredit : un indice, ou la déclaration d'un autre témoin.</Tip>
      ) : (
        <p class="lead panel">Interrogez chaque suspect. Quand une déclaration contredit une preuve, contestez-la.</p>
      )}
      <div class="witness-grid">
        {c.suspects.map((s) => {
          const ch = CAST[s]!;
          const sts = availableStatements(c, s, unlockedSet(c, p));
          const lies = sts.filter((x) => x.lie && p.broken.includes(x.id)).length;
          return (
            <button
              key={s}
              class="witness-card"
              data-testid={`temoin-${s}`}
              onClick={() => {
                audio.play('page');
                updateProgress(c, (q) => meet(q, s));
                navigate({ screen: 'enquete', caseId: c.id, tab: 'temoins', suspect: s });
              }}
            >
              <Portrait id={s} />
              <strong>{ch.name}</strong>
              <small>{ch.role}</small>
              <span class="badge">{p.met.includes(s) ? (lies ? `${lies} mensonge${lies > 1 ? 's' : ''} démonté${lies > 1 ? 's' : ''}` : 'Interrogé') : 'Pas encore vu'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Interrogation({ c, p, who }: { c: CaseDef; p: CaseProgress; who: string }) {
  const ch = CAST[who]!;
  const unlocked = unlockedSet(c, p);
  const statements = availableStatements(c, who, unlocked);
  const chats = availableChats(c, who, unlocked);
  const [target, setTarget] = useState<Statement | null>(null);
  const [reveal, setReveal] = useState<{ ok: boolean; text: string } | null>(null);

  const present = (evidenceId: string) => {
    if (!target) return;
    const before = progressOf(c);
    const r = contest(c, before, target.id, evidenceId);
    updateProgress(c, () => r.progress);
    setTarget(null);
    if (r.ok) {
      audio.play('tampon');
      setTimeout(() => audio.play('succes'), 250);
      setReveal({ ok: true, text: target.lie!.confession });
    } else {
      audio.play('erreur');
      setReveal({ ok: false, text: 'Cela ne prouve rien.' });
      toast('Mauvaise pioche : votre crédibilité en prend un coup.', 'erreur');
    }
  };

  return (
    <section class="interrogation">
      <button class="link-back" onClick={() => navigate({ screen: 'enquete', caseId: c.id, tab: 'temoins' })} data-testid="retour-temoins">
        <Icon name="retour" size={16} /> Tous les témoins
      </button>
      <header class="suspect-head panel">
        <Portrait id={who} size="l" />
        <div>
          <h2>{ch.name}</h2>
          <p class="role">{ch.role}</p>
          <p class="bio">{ch.bio}</p>
        </div>
      </header>

      {reveal && (
        <div class={`reveal ${reveal.ok ? 'ok' : 'ko'}`} data-testid={reveal.ok ? 'aveu' : 'rate'} onClick={() => setReveal(null)}>
          <span class="stamp">{reveal.ok ? 'Mensonge !' : 'Raté'}</span>
          <p>« {reveal.text} »</p>
          <small>Toucher pour continuer</small>
        </div>
      )}

      <h3 class="section-title">Déclarations</h3>
      <ul class="statements">
        {statements.map((s) => {
          const broken = p.broken.includes(s.id);
          return (
            <li key={s.id} class={`statement ${broken ? 'broken' : ''}`} data-testid={`declaration-${s.id}`}>
              <blockquote>
                {broken && <s class="struck">{s.text}</s>}
                <p>{broken ? statementText(s, p.broken) : `« ${s.text} »`}</p>
              </blockquote>
              {!broken && (
                <button
                  class="btn btn-small"
                  data-testid={`contester-${s.id}`}
                  onClick={() => {
                    audio.play('clic');
                    setTarget(s);
                  }}
                >
                  Contester
                </button>
              )}
              {broken && <span class="badge badge-red">Démenti</span>}
            </li>
          );
        })}
      </ul>

      {chats.length > 0 && <h3 class="section-title">Questions</h3>}
      <ul class="chats">
        {chats.map((t) => {
          const read = p.chatsRead.includes(t.id);
          return (
            <li key={t.id}>
              <button
                class={`chat ${read ? 'read' : ''}`}
                data-testid={`question-${t.id}`}
                aria-expanded={read}
                onClick={() => {
                  audio.play('clic');
                  updateProgress(c, (q) => readChat(q, t.id));
                }}
              >
                <strong>{t.question}</strong>
                {read && <p>« {t.answer} »</p>}
              </button>
            </li>
          );
        })}
      </ul>

      {target && <EvidencePicker c={c} statement={target} onPick={present} onClose={() => setTarget(null)} />}
    </section>
  );
}

function EvidencePicker({ c, statement, onPick, onClose }: { c: CaseDef; statement: Statement; onPick: (id: string) => void; onClose: () => void }) {
  const p = progressOf(c);
  const ids = presentableEvidence(c, p).filter((id) => id !== statement.id);
  const views = ids.map((id) => viewEvidence(c, id, p.broken)).filter((v): v is NonNullable<typeof v> => !!v);
  const groups: [string, typeof views][] = [
    ['Faits établis', views.filter((v) => v.kind === 'fact')],
    ['Indices', views.filter((v) => v.kind === 'clue')],
    ['Déclarations', views.filter((v) => v.kind === 'statement')],
  ];
  const big = getState().data.settings.highContrast;
  return (
    <Sheet title="Quelle preuve présenter ?" onClose={onClose} testid="choix-preuve">
      <p class="muted quote">« {statement.text} »</p>
      {groups.map(([label, vs]) =>
        vs.length ? (
          <div class="ev-group">
            <h4>{label}</h4>
            {vs.map((v) => (
              <button class={`ev-item ${big ? 'big' : ''}`} data-testid={`preuve-${v.id}`} onClick={() => onPick(v.id)}>
                <Icon name={v.icon} size={20} />
                <span>
                  <strong>{v.title}</strong>
                  <small>{v.text}</small>
                </span>
              </button>
            ))}
          </div>
        ) : null,
      )}
      {views.length === 0 && <p>Votre carnet est vide. Fouillez l'hôtel d'abord.</p>}
    </Sheet>
  );
}
