import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { CAST } from '../../data/hotel';
import { startInvestigation } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { Art, Portrait } from '../components/Art';
import { DecoRule, TopBar, Typewriter } from '../components/Common';
import { navigate, updateProgress } from '../store';

export function BriefingScreen({ c }: { c: CaseDef }) {
  const [step, setStep] = useState(0);
  // Tout le récit tient sur un seul écran : il se tape tout seul, un toucher l'affiche en entier.
  const [all, setAll] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const last = step >= c.briefing.length - 1;

  const typed = () => {
    if (last) setAll(true);
    else timer.current = setTimeout(() => setStep((s) => Math.min(c.briefing.length - 1, s + 1)), 350);
  };

  const open = () => {
    audio.play('page');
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
          <div class="briefing-text" aria-live="polite" onClick={() => setAll(true)}>
            {c.briefing.map((t, i) =>
              all || i < step ? <p>{t}</p> : i === step ? <Typewriter key={i} text={t} onDone={typed} /> : <p class="a-venir" aria-hidden="true">{t}</p>,
            )}
          </div>
          <section class="victim">
            <div class="victim-seal">✝</div>
            <div>
              <strong>{c.victim.name}</strong>
              <p>{c.victim.description}</p>
            </div>
          </section>
          <section class="cast-strip" aria-label="Les suspects">
            {c.suspects.map((s) => (
              <figure>
                <Portrait id={s} size="s" />
                <figcaption>{CAST[s]!.name.split(' ').slice(-1)[0]}</figcaption>
              </figure>
            ))}
          </section>
          <div class="briefing-cta">
            <button class="btn btn-plaque btn-big" onClick={open} data-testid="briefing-suite">
              Ouvrir l'enquête
            </button>
          </div>
        </div>
      </article>
    </main>
  );
}
