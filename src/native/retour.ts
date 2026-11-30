import type { Route } from '../ui/store';

/** Ce que fait le bouton retour : fermer le panneau ouvert, quitter l'appli, ou aller à un écran. */
export type ActionRetour = 'fermer' | 'quitter' | Route;

/**
 * Bouton retour du téléphone, calqué sur la flèche « Retour » de chaque écran : un panneau
 * ouvert (pièce à conviction, contestation) se ferme d'abord ; une pièce ou un témoin ramène au
 * plan ou à la liste ; l'enquête ramène aux affaires (tout est sauvegardé) ; au titre, on quitte.
 */
export function actionRetour(route: Route, panneau: boolean): ActionRetour {
  if (panneau) return 'fermer';
  switch (route.screen) {
    case 'titre':
      return 'quitter';
    case 'affaires':
    case 'fin':
      return { screen: 'titre' };
    case 'reglages':
      return route.from;
    case 'briefing':
    case 'verdict':
      return { screen: 'affaires' };
    case 'enquete':
      if (route.room) return { screen: 'enquete', caseId: route.caseId, tab: 'hotel' };
      if (route.suspect) return { screen: 'enquete', caseId: route.caseId, tab: 'temoins' };
      return { screen: 'affaires' };
    case 'accusation':
      return { screen: 'enquete', caseId: route.caseId, tab: 'chrono' };
  }
}
