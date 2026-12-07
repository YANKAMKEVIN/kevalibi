import { useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { defaultSave, type Settings } from '../../save/save';
import { Sheet, TopBar } from '../components/Common';
import { navigate, replaceData, toast, updateSettings, useStore, type Route } from '../store';

export function SettingsScreen({ from }: { from: Route }) {
  const { data } = useStore();
  const s = data.settings;
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<Settings>) => {
    updateSettings(patch);
    const n = { ...s, ...patch };
    audio.setVolumes(n.music, n.sfx);
  };
  return (
    <main class="screen settings-screen">
      <TopBar title="Réglages" onBack={() => navigate(from)} />
      <div class="registre-page settings">
        <header class="registre-page-tete" aria-hidden="true">
          <span>Registre</span>
          <span>Réglages</span>
        </header>
        <label class="field">
          <span>Musique et ambiance</span>
          <input type="range" min="0" max="1" step="0.05" value={s.music} onInput={(e) => set({ music: +(e.target as HTMLInputElement).value })} />
        </label>
        <label class="field">
          <span>Bruitages</span>
          <input
            type="range" min="0" max="1" step="0.05" value={s.sfx}
            onInput={(e) => set({ sfx: +(e.target as HTMLInputElement).value })}
            onChange={() => audio.play('clic')}
          />
        </label>
        <fieldset class="field">
          <legend>Vitesse du texte</legend>
          <div class="segmented">
            {(['lente', 'normale', 'instantanee'] as const).map((v) => (
              <button class={s.textSpeed === v ? 'on' : ''} aria-pressed={s.textSpeed === v} onClick={() => set({ textSpeed: v })}>
                {v === 'instantanee' ? 'Immédiate' : v === 'lente' ? 'Lente' : 'Normale'}
              </button>
            ))}
          </div>
        </fieldset>
        <label class="field toggle">
          <span>Réduire les animations</span>
          <input type="checkbox" checked={s.reduceMotion} onChange={(e) => set({ reduceMotion: (e.target as HTMLInputElement).checked })} />
        </label>
        <label class="field toggle">
          <span>Contraste renforcé</span>
          <input type="checkbox" checked={s.highContrast} onChange={(e) => set({ highContrast: (e.target as HTMLInputElement).checked })} />
        </label>
        <button class="btn btn-danger" onClick={() => setConfirm(true)} data-testid="effacer">
          Effacer la sauvegarde
        </button>
        <p class="muted small">Kevalibi · version {__APP_VERSION__} · sauvegarde automatique sur cet appareil.</p>
      </div>
      {confirm && (
        <Sheet title="Tout effacer ?" onClose={() => setConfirm(false)}>
          <p>Les trois affaires et vos meilleurs scores seront perdus. Les réglages sont conservés.</p>
          <div class="row">
            <button class="btn" onClick={() => setConfirm(false)}>Annuler</button>
            <button
              class="btn btn-danger"
              data-testid="confirmer-effacer"
              onClick={() => {
                replaceData({ ...defaultSave(), settings: s });
                setConfirm(false);
                toast('Sauvegarde effacée.');
              }}
            >
              Effacer
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
