/**
 * Pont avec l'appli Android (Capacitor). Dans le navigateur, rien ne change. Dans l'appli, le
 * bouton retour suit actionRetour() au lieu de fermer l'appli en pleine enquête, et le son se
 * coupe quand l'appli passe derrière (l'enquête est sauvegardée).
 */
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { audio } from '../audio/audio';
import { flushSave, getState, navigate } from '../ui/store';
import { actionRetour } from './retour';
import { VERSION } from './version';

/** Vrai dans l'appli Android. */
export const isNative = (): boolean => Capacitor.isNativePlatform();

/** Branche le bouton retour et la mise en arrière-plan (sans effet dans le navigateur). */
export function initNatif(): void {
  if (!isNative()) return;
  document.documentElement.classList.add('natif');
  void CapApp.addListener('backButton', () => {
    const a = actionRetour(getState().route, !!document.querySelector('.sheet[role=dialog]'));
    console.info(`KEVALIBI retour : ${typeof a === 'string' ? a : a.screen}`);
    if (a === 'fermer') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    else if (a === 'quitter') void CapApp.exitApp();
    else navigate(a);
  });
  const veille = (active: boolean) => {
    audio.veille(active);
    if (active) flushSave();
  };
  // « pause » arrive dès que l'activité passe derrière (bouton accueil, appel) ; appStateChange
  // peut n'arriver qu'au retour dans l'appli.
  void CapApp.addListener('pause', () => veille(true));
  void CapApp.addListener('resume', () => veille(false));
  void CapApp.addListener('appStateChange', ({ isActive }) => veille(!isActive));
  console.info(`KEVALIBI natif prêt v${VERSION}`);
}
