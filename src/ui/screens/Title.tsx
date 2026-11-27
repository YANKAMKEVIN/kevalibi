import { audio } from '../../audio/audio';
import { CASES } from '../../data/cases';
import { Art } from '../components/Art';
import { DecoRule, Snow } from '../components/Common';
import { navigate, useStore } from '../store';

export function TitleScreen() {
  const { data, loadedFrom } = useStore();
  const current = data.currentCase ? CASES.find((c) => c.id === data.currentCase) : undefined;
  const p = current ? data.progress[current.id] : undefined;
  const canContinue = current && p && p.phase !== 'resolue';

  const go = (fn: () => void) => () => {
    audio.unlock();
    audio.play('page');
    fn();
  };

  return (
    <main class="screen title-screen">
      <Art name="titre" hue={215} label="Le Grand Hôtel Céleste sous la neige" class="title-bg" eager />
      <div class="title-veil" />
      <Snow count={36} />
      <div class="title-content">
        <p class="title-kicker">Grand Hôtel Céleste · Janvier 1931</p>
        <h1 class="title-logo" aria-label="Kevalibi">
          <span>KEV</span>
          <span class="title-logo-gold">ALIBI</span>
        </h1>
        <DecoRule />
        <p class="title-tagline">Trois nuits. Trois crimes. Chaque minute a un témoin.</p>
        <nav class="title-menu">
          {canContinue && (
            <button class="btn btn-gold" data-testid="continuer" onClick={go(() => navigate(p!.phase === 'briefing' ? { screen: 'briefing', caseId: current!.id } : { screen: 'enquete', caseId: current!.id, tab: 'hotel' }))}>
              Reprendre « {current!.title} »
            </button>
          )}
          <button class={canContinue ? 'btn' : 'btn btn-gold'} data-testid="jouer" onClick={go(() => navigate({ screen: 'affaires' }))}>
            Les affaires
          </button>
          <button class="btn btn-ghost" data-testid="reglages" onClick={go(() => navigate({ screen: 'reglages', from: { screen: 'titre' } }))}>
            Réglages
          </button>
        </nav>
        {loadedFrom === 'secours' && <p class="notice">Sauvegarde abîmée : la copie de secours a été restaurée.</p>}
      </div>
    </main>
  );
}
