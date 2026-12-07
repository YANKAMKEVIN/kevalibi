import { useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { CAST, ROOMS } from '../../data/hotel';
import { accuse, boardSolved } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { Portrait } from '../components/Art';
import { DecoRule, TopBar } from '../components/Common';
import { navigate, progressOf, recordBest, toast, updateProgress, useStore } from '../store';

export function AccusationScreen({ c }: { c: CaseDef }) {
  useStore();
  const p = progressOf(c);
  const [who, setWho] = useState<string | null>(null);
  const [motive, setMotive] = useState<string | null>(null);

  if (!boardSolved(c, p)) {
    return (
      <main class="screen">
        <TopBar title="Accusation" onBack={() => navigate({ screen: 'enquete', caseId: c.id, tab: 'chrono' })} />
        <p class="panel">Établissez d'abord la chronologie complète.</p>
      </main>
    );
  }

  const submit = () => {
    if (!who || !motive) return;
    const r = accuse(c, p, who, motive);
    updateProgress(c, () => r.progress);
    if (r.ok) {
      audio.play('tampon');
      setTimeout(() => audio.play('succes'), 300);
      recordBest(c, r.progress.score ?? 0);
      navigate({ screen: 'verdict', caseId: c.id });
    } else {
      audio.play('erreur');
      toast(
        r.reason === 'coupable'
          ? `${CAST[who]!.name} a un alibi solide. Relisez votre chronologie.`
          : 'Le coupable ricane : ce mobile ne tient pas. Relisez les confidences.',
        'erreur',
        4500,
      );
    }
  };

  return (
    <main class="screen accusation-screen">
      <TopBar title="L'accusation" sub={c.title} onBack={() => navigate({ screen: 'enquete', caseId: c.id, tab: 'chrono' })} />
      <div class="panel paper">
        <p class="lead">
          Tout le monde est réuni au grand hall. {ROOMS[c.murder.room]!.name}, {c.times[c.murder.time]} : qui était avec {c.victim.name} ?
        </p>
        <DecoRule />
        <h3 class="section-title">Le coupable</h3>
        <div class="accuse-grid" role="radiogroup" aria-label="Coupable">
          {c.suspects.map((s) => (
            <button role="radio" aria-checked={who === s} class={`accuse-card ${who === s ? 'on' : ''}`} data-testid={`accuser-${s}`} onClick={() => (audio.play('clic'), setWho(s))}>
              <Portrait id={s} />
              <span>{CAST[s]!.name}</span>
            </button>
          ))}
        </div>
        <h3 class="section-title">Le mobile</h3>
        <div class="motives" role="radiogroup" aria-label="Mobile">
          {c.motives.map((m) => (
            <button role="radio" aria-checked={motive === m.id} class={`motive ${motive === m.id ? 'on' : ''}`} data-testid={`mobile-${m.id}`} onClick={() => (audio.play('clic'), setMotive(m.id))}>
              {m.text}
            </button>
          ))}
        </div>
        <button class="btn btn-plaque btn-big" disabled={!who || !motive} onClick={submit} data-testid="accuser">
          J'accuse !
        </button>
        {p.wrongAccusations > 0 && <p class="muted small">Fausses accusations : {p.wrongAccusations}. Chacune coûte cher.</p>}
      </div>
    </main>
  );
}
