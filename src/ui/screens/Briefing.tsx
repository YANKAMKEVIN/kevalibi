import { useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { CAST } from '../../data/hotel';
import { startInvestigation } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { Art, Portrait } from '../components/Art';
import { DecoRule, TopBar, Typewriter } from '../components/Common';
import { navigate, updateProgress } from '../store';

export function BriefingScreen({ c }: { c: CaseDef }) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(false);
  const last = step >= c.briefing.length - 1;

  const next = () => {
    audio.play('page');
    if (!last) {
      setStep(step + 1);
      setTyped(false);
      return;
    }
    updateProgress(c, startInvestigation);
    navigate({ screen: 'enquete', caseId: c.id, tab: 'hotel' });
  };

  return (
    <main class="screen briefing-screen">
      <TopBar title={`Affaire n° ${c.number}`} sub={c.night} onBack={() => navigate({ screen: 'affaires' })} />
      <article class="briefing">
        <Art name={`affaire-${c.id}`} hue={[215, 30, 260][c.number - 1] ?? 200} label={c.title} class="briefing-art" eager />
        <div class="briefing-body panel paper">
          <h2 class="case-title">{c.title}</h2>
          <DecoRule />
          <div class="briefing-text" aria-live="polite">
            {c.briefing.slice(0, step).map((t) => (
              <p>{t}</p>
            ))}
            <Typewriter key={step} text={c.briefing[step]!} onDone={() => setTyped(true)} />
          </div>
          {last && typed && (
            <section class="victim">
              <div class="victim-seal">✝</div>
              <div>
                <strong>{c.victim.name}</strong>
                <p>{c.victim.description}</p>
              </div>
            </section>
          )}
          {last && typed && (
            <section class="cast-strip" aria-label="Les suspects">
              {c.suspects.map((s) => (
                <figure>
                  <Portrait id={s} size="s" />
                  <figcaption>{CAST[s]!.name.split(' ').slice(-1)[0]}</figcaption>
                </figure>
              ))}
            </section>
          )}
          <button class="btn btn-gold" onClick={next} data-testid="briefing-suite">
            {last ? "Ouvrir l'enquête" : 'Suite'}
          </button>
        </div>
      </article>
    </main>
  );
}
