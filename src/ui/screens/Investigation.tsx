import { audio } from '../../audio/audio';
import { boardSolved } from '../../engine/progress';
import type { CaseDef } from '../../engine/types';
import { TopBar } from '../components/Common';
import { Icon, type IconName } from '../components/Icons';
import { navigate, progressOf, useStore, type Tab } from '../store';
import { BoardTab } from './Board';
import { HotelTab } from './Hotel';
import { NotebookTab } from './Notebook';
import { WitnessesTab } from './Witnesses';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'hotel', label: "L'hôtel", icon: 'plan-hotel' },
  { id: 'temoins', label: 'Témoins', icon: 'temoins' },
  { id: 'chrono', label: 'Chronologie', icon: 'chrono' },
  { id: 'carnet', label: 'Carnet', icon: 'carnet' },
];

export function InvestigationScreen({ c, tab, room, suspect }: { c: CaseDef; tab: Tab; room?: string; suspect?: string }) {
  useStore();
  const p = progressOf(c);
  const solved = boardSolved(c, p);
  const go = (t: Tab) => {
    audio.play('clic');
    navigate({ screen: 'enquete', caseId: c.id, tab: t });
  };
  const sub = (room ? '' : '') + c.night;
  return (
    <main class="screen investigation">
      <TopBar
        title={c.title}
        sub={sub}
        onBack={() => navigate({ screen: 'affaires' })}
        right={
          <button class="btn-icon" aria-label="Réglages" onClick={() => navigate({ screen: 'reglages', from: { screen: 'enquete', caseId: c.id, tab } })}>
            <Icon name="reglages" />
          </button>
        }
      />
      <div class="tab-body">
        {tab === 'hotel' && <HotelTab c={c} p={p} room={room} />}
        {tab === 'temoins' && <WitnessesTab c={c} p={p} suspect={suspect} />}
        {tab === 'chrono' && <BoardTab c={c} p={p} />}
        {tab === 'carnet' && <NotebookTab c={c} p={p} />}
      </div>
      <nav class="tabbar" aria-label="Enquête">
        {TABS.map((t) => (
          <button
            key={t.id}
            class={tab === t.id ? 'on' : ''}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => go(t.id)}
            data-testid={`onglet-${t.id}`}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
            {t.id === 'chrono' && solved && <i class="dot" aria-label="prête" />}
          </button>
        ))}
      </nav>
    </main>
  );
}
