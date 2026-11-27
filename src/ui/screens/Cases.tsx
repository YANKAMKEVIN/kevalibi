import { audio } from '../../audio/audio';
import { CASES } from '../../data/cases';
import { starsFor } from '../../engine/scoring';
import { isUnlocked } from '../../save/save';
import { Art } from '../components/Art';
import { Stars, TopBar } from '../components/Common';
import { Icon } from '../components/Icons';
import { navigate, useStore } from '../store';

export function CasesScreen() {
  const { data } = useStore();
  return (
    <main class="screen cases-screen">
      <TopBar title="Les affaires" sub="Grand Hôtel Céleste" onBack={() => navigate({ screen: 'titre' })} />
      <div class="cases-list">
        {CASES.map((c) => {
          const open = isUnlocked(data, c.id);
          const p = data.progress[c.id];
          const best = data.best[c.id];
          const status = best ? 'Résolue' : p && p.phase !== 'briefing' ? 'En cours' : open ? 'Nouvelle' : 'Verrouillée';
          return (
            <button
              key={c.id}
              class={`case-card ${open ? '' : 'locked'}`}
              disabled={!open}
              data-testid={`affaire-${c.id}`}
              onClick={() => {
                audio.unlock();
                audio.play('page');
                if (p && p.phase === 'enquete') navigate({ screen: 'enquete', caseId: c.id, tab: 'hotel' });
                else navigate({ screen: 'briefing', caseId: c.id });
              }}
            >
              <Art name={`affaire-${c.id}`} hue={[215, 30, 260][c.number - 1] ?? 200} label={c.title} class="case-art" />
              <div class="case-info">
                <span class="case-num">Affaire n° {c.number} · {c.subtitle}</span>
                <h2>{open ? c.title : '? ? ?'}</h2>
                <span class="case-night">{c.night}</span>
                <span class={`case-status status-${status.toLowerCase().replace(' ', '-')}`}>
                  {!open && <Icon name="cadenas" size={14} />} {status}
                </span>
                {best !== undefined && <Stars n={starsFor(best)} />}
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
