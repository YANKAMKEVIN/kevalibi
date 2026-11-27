import type { Character, Room, RoomId } from '../engine/types';

/** Le Grand Hôtel Céleste, ses neuf pièces disposées sur un plan de 3 × 3. */
export const ROOMS: Record<RoomId, Room> = {
  serre: { id: 'serre', name: "Jardin d'hiver", short: 'Serre', x: 0, y: 0, hue: 150, description: 'Orchidées, palmiers en pot et verrière couverte de givre.' },
  observatoire: { id: 'observatoire', name: 'Observatoire', short: 'Observ.', x: 1, y: 0, hue: 220, description: 'Sous la coupole de cuivre, le grand télescope du professeur Kort.' },
  fumoir: { id: 'fumoir', name: 'Fumoir', short: 'Fumoir', x: 2, y: 0, hue: 25, description: 'Cuir patiné, boiseries sombres et odeur de tabac froid.' },
  salon: { id: 'salon', name: 'Salon de musique', short: 'Salon', x: 0, y: 1, hue: 330, description: 'Un piano à queue, un gramophone et des fauteuils de velours rose.' },
  hall: { id: 'hall', name: 'Grand hall', short: 'Hall', x: 1, y: 1, hue: 45, description: "Le comptoir du concierge, l'horloge monumentale et l'escalier d'apparat." },
  biblio: { id: 'biblio', name: 'Bibliothèque', short: 'Biblio.', x: 2, y: 1, hue: 280, description: 'Trois étages de livres reliés et une échelle sur rail.' },
  cuisines: { id: 'cuisines', name: 'Cuisines', short: 'Cuisines', x: 0, y: 2, hue: 10, description: 'Fourneaux de fonte, cuivres pendus et chambre froide.' },
  bar: { id: 'bar', name: 'Bar américain', short: 'Bar', x: 1, y: 2, hue: 190, description: 'Comptoir en laque noire, miroirs biseautés et piano droit.' },
  bal: { id: 'bal', name: 'Salle de bal', short: 'Bal', x: 2, y: 2, hue: 0, description: 'Lustres de cristal sous housse, parquet ciré et grandes baies.' },
};

/** Deux pièces sont voisines si elles se touchent sur le plan (pas en diagonale). */
export const ADJACENCY: Record<RoomId, RoomId[]> = Object.fromEntries(
  Object.values(ROOMS).map((a) => [
    a.id,
    Object.values(ROOMS)
      .filter((b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1)
      .map((b) => b.id),
  ]),
);

export const CAST: Record<string, Character> = {
  odile: { id: 'odile', name: 'Odile Marchetti', role: 'Cantatrice', initials: 'OM', hue: 340, bio: "Soprano adulée de la Scala, en convalescence pour sa voix. Elle ne quitte jamais son étole de renard argenté." },
  brassac: { id: 'brassac', name: 'Colonel Hector Brassac', role: 'Officier en retraite', initials: 'HB', hue: 20, bio: "Moustache cirée, canne à pommeau d'argent et cigares de La Havane. Il parle fort et joue gros." },
  lucien: { id: 'lucien', name: 'Lucien Vey', role: "Pianiste de l'hôtel", initials: 'LV', hue: 200, bio: "Vingt-quatre ans, des doigts de virtuose et des poches toujours vides. Il joue au bar tous les soirs." },
  margot: { id: 'margot', name: 'Margot Delisle', role: "Directrice de l'hôtel", initials: 'MD', hue: 0, bio: "Héritière du Céleste, fondé par son grand-père. Rouge à lèvres carmin, registre toujours sous le bras." },
  kort: { id: 'kort', name: 'Pr Anselme Kort', role: 'Astronome', initials: 'AK', hue: 230, bio: "Il loue l'observatoire de l'hôtel chaque hiver pour traquer les comètes. Distrait, sauf quand il s'agit de lumière." },
  iris: { id: 'iris', name: 'Iris Navarre', role: 'Photographe de presse', initials: 'IN', hue: 160, bio: "Reporter pour L'Illustration, toujours un appareil en bandoulière. Elle remarque tout et ne dit presque rien." },
  felix: { id: 'felix', name: 'Félix Arnaud', role: 'Chef des cuisines', initials: 'FA', hue: 40, bio: "Ancien cuisinier de paquebot, colosse au tablier immaculé. Il lit des romans policiers entre deux services." },
  rosa: { id: 'rosa', name: 'Rosa Lindqvist', role: 'Femme de chambre', initials: 'RL', hue: 300, bio: "Venue de Stockholm il y a deux saisons. Elle a les clés de toutes les portes et la mémoire de tous les secrets." },
};
