import { render } from 'preact';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import './styles/polices.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/game.css';
import './styles/cle.css';
import './styles/registre.css';
import { App } from './ui/App';
import { initNatif, isNative } from './native/natif';
import { getState } from './ui/store';
import { CASES } from './data/cases';

render(<App />, document.getElementById('app')!);
initNatif();

// Point d'observation pour le parcours automatisé de l'appli Android (lecture seule).
(window as unknown as { __kevalibi: unknown }).__kevalibi = { route: () => getState().route, data: () => getState().data, affaires: CASES };

// Hors ligne : service worker sur le web ; l'appli Android embarque déjà tous ses fichiers.
if ('serviceWorker' in navigator && import.meta.env.PROD && !navigator.webdriver && !isNative()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
