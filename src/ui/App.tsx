import { useEffect } from 'preact/hooks';
import { audio } from '../audio/audio';
import { getCase } from '../data/cases';
import { Toasts } from './components/Common';
import { AccusationScreen } from './screens/Accusation';
import { BriefingScreen } from './screens/Briefing';
import { CasesScreen } from './screens/Cases';
import { InvestigationScreen } from './screens/Investigation';
import { SettingsScreen } from './screens/Settings';
import { TitleScreen } from './screens/Title';
import { EndScreen, VerdictScreen } from './screens/Verdict';
import { navigate, useStore, type Route } from './store';

function Screen({ route }: { route: Route }) {
  if ('caseId' in route) {
    const c = getCase(route.caseId);
    if (!c) {
      navigate({ screen: 'affaires' });
      return null;
    }
    switch (route.screen) {
      case 'briefing':
        return <BriefingScreen c={c} />;
      case 'enquete':
        return <InvestigationScreen c={c} tab={route.tab} room={route.room} suspect={route.suspect} />;
      case 'accusation':
        return <AccusationScreen c={c} />;
      case 'verdict':
        return <VerdictScreen c={c} />;
    }
  }
  switch (route.screen) {
    case 'affaires':
      return <CasesScreen />;
    case 'reglages':
      return <SettingsScreen from={route.from} />;
    case 'fin':
      return <EndScreen />;
    default:
      return <TitleScreen />;
  }
}

export function App() {
  const { route, data } = useStore();
  const s = data.settings;

  useEffect(() => {
    audio.setVolumes(s.music, s.sfx);
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', s.reduceMotion);
    root.classList.toggle('high-contrast', s.highContrast);
  }, [s.music, s.sfx, s.reduceMotion, s.highContrast]);

  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }, []);

  const key = JSON.stringify(route);
  return (
    <>
      <div class="screen-wrap" key={key}>
        <Screen route={route} />
      </div>
      <Toasts />
    </>
  );
}
