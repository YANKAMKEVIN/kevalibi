import { audio } from '../../audio/audio';
import { cleDuTitre, registreDuTitre } from '../accueil';
import { Art } from '../components/Art';
import { CleChambre } from '../components/CleChambre';
import { DecoRule, Snow } from '../components/Common';
import { Registre } from '../components/Registre';
import { navigate, useStore } from '../store';

export function TitleScreen() {
  const { data, loadedFrom } = useStore();
  const cle = cleDuTitre(data);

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
        <div class="title-menu">
          <CleChambre cle={cle} onPrendre={go(() => navigate(cle.route))} />
          <Registre lignes={registreDuTitre(data)} onChoisir={(l) => go(() => navigate(l.route))()} />
        </div>
        {loadedFrom === 'secours' && <p class="notice">Sauvegarde abîmée : la copie de secours a été restaurée.</p>}
      </div>
    </main>
  );
}
