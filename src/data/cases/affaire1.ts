import type { CaseDef } from '../../engine/types';

export const AFFAIRE_1: CaseDef = {
  id: 'valse',
  number: 1,
  title: 'La Valse interrompue',
  subtitle: 'Première nuit',
  night: 'Nuit du 14 janvier 1931',
  times: ['21 h', '22 h', '23 h'],
  rooms: ['salon', 'bar', 'biblio', 'hall'],
  suspects: ['odile', 'brassac', 'lucien'],
  victim: {
    name: 'Victor Sorel',
    description: "Joaillier parisien. Il était monté au Céleste pour vendre l'Étoile de Céleste, un diamant bleu de quarante carats.",
  },
  murder: { room: 'biblio', time: 1 },
  moveRule: false,
  briefing: [
    "L'avalanche a coupé la route du col à la tombée de la nuit. Le Grand Hôtel Céleste est seul au monde, et vous n'êtes qu'un client parmi d'autres, venu chercher le repos.",
    "À 23 h 30, un cri traverse les étages. Victor Sorel, joaillier, gît au pied des rayonnages de la bibliothèque. Son écrin est ouvert. Vide.",
    "La directrice vous supplie : la gendarmerie ne montera pas avant trois jours. Trois invités étaient encore debout ce soir-là. Reconstituez leur soirée, heure par heure. Celui qui était seul avec Sorel à 22 h est votre assassin.",
  ],
  facts: [
    {
      id: 'v-f-medecin',
      title: 'Constat du médecin',
      text: "Sorel a été frappé à la bibliothèque. Sa montre, brisée dans la chute, s'est arrêtée à 22 h 10. Il était seul avec son agresseur.",
      constraints: [{ k: 'count', r: 'biblio', t: 1, n: 1 }],
    },
    {
      id: 'v-f-pieces',
      title: 'Ce soir-là',
      text: "Le reste de l'hôtel était fermé pour la nuit. Les trois invités ne sont allés qu'au salon, au bar, à la bibliothèque ou dans le hall.",
      constraints: [],
    },
  ],
  clues: [
    {
      id: 'v-c-programme',
      room: 'salon',
      title: 'Programme de la soirée',
      icon: 'partition',
      text: "Posé sur le piano : « 21 h, récital de Mme Odile Marchetti, accompagnée au piano par M. Lucien Vey. » Le public a applaudi, paraît-il.",
      constraints: [
        { k: 'at', s: 'odile', t: 0, r: 'salon' },
        { k: 'at', s: 'lucien', t: 0, r: 'salon' },
      ],
    },
    {
      id: 'v-c-etole',
      room: 'salon',
      title: "Poil de renard argenté",
      icon: 'gant',
      text: "Accroché au tabouret du piano, un poil de l'étole de Mme Marchetti. Elle est donc bien passée par ici, ce que personne ne conteste.",
      constraints: [{ k: 'visited', s: 'odile', r: 'salon' }],
    },
    {
      id: 'v-c-ardoise',
      room: 'bar',
      title: 'Ardoise du barman',
      icon: 'verre',
      text: "« Col. Brassac : cognac, 21 h. Cognac, 23 h. » Le barman note tout, surtout ce qu'on oublie de payer.",
      constraints: [
        { k: 'at', s: 'brassac', t: 0, r: 'bar' },
        { k: 'at', s: 'brassac', t: 2, r: 'bar' },
      ],
    },
    {
      id: 'v-c-registre',
      room: 'hall',
      title: 'Registre du concierge',
      icon: 'registre',
      text: "D'une belle écriture penchée : « 23 h 05 — Mme Marchetti réclame la clé de la suite 12. »",
      constraints: [{ k: 'at', s: 'odile', t: 2, r: 'hall' }],
    },
    {
      id: 'v-c-basile',
      room: 'hall',
      title: 'Déclaration de Basile',
      icon: 'carnet',
      text: "Basile, le vieux concierge, est formel : « Je n'ai pas quitté mon comptoir. Personne n'a traversé le hall à 21 h ni à 22 h. » Il ajoute, plus bas, qu'il a « vu des choses » cette nuit. Il refuse d'en dire plus.",
      constraints: [
        { k: 'count', r: 'hall', t: 0, n: 0 },
        { k: 'count', r: 'hall', t: 1, n: 0 },
      ],
    },
    {
      id: 'v-c-cendre',
      room: 'biblio',
      title: 'Cendre de havane',
      icon: 'cendre',
      text: "Près du corps, une cendre de cigare encore tiède. Un havane, roulé à la main. Au Céleste, un seul client fume ces cigares-là : le colonel Brassac.",
      constraints: [{ k: 'visited', s: 'brassac', r: 'biblio' }],
    },
    {
      id: 'v-c-ecrin',
      room: 'biblio',
      title: 'Écrin vide',
      icon: 'lettre',
      text: "Un écrin de velours bleu nuit, frappé d'une étoile d'or. Vide. Quelqu'un a pris l'Étoile de Céleste, mais quand ? Sorel est tombé à 22 h ; le corps n'a été découvert qu'à 23 h 30.",
      constraints: [],
    },
  ],
  statements: [
    {
      id: 'v-s-odile-22',
      speaker: 'odile',
      text: "Après le récital, je suis restée au salon pour mes vocalises. Seule, Dieu merci : je ne supporte pas qu'on m'écoute travailler.",
      constraints: [
        { k: 'at', s: 'odile', t: 1, r: 'salon' },
        { k: 'alone', s: 'odile', t: 1 },
      ],
    },
    {
      id: 'v-s-lucien-22',
      speaker: 'lucien',
      text: "À 22 h, je suis descendu au bar. Il était vide, pas un chat. Pas même le colonel, pour une fois.",
      constraints: [
        { k: 'at', s: 'lucien', t: 1, r: 'bar' },
        { k: 'alone', s: 'lucien', t: 1 },
      ],
    },
    {
      id: 'v-s-lucien-23',
      speaker: 'lucien',
      text: "J'y suis resté jusqu'à minuit, à jouer pour les miroirs.",
      constraints: [{ k: 'at', s: 'lucien', t: 2, r: 'bar' }],
    },
    {
      id: 'v-s-brassac',
      speaker: 'brassac',
      text: "Je n'ai pas quitté le bar de la soirée, monsieur. Et je n'ai jamais mis les pieds dans cette bibliothèque : je ne lis pas, je chasse.",
      constraints: [
        { k: 'at', s: 'brassac', t: 1, r: 'bar' },
        { k: 'never', s: 'brassac', r: 'biblio' },
      ],
      lie: {
        brokenBy: ['v-c-cendre', 'v-s-lucien-22'],
        confession: "… Fort bien. J'y suis allé, à 22 h. Sorel m'avait donné rendez-vous pour parler de mes dettes. Mais je vous jure que je ne l'ai pas tué pour un caillou !",
        corrected: [{ k: 'at', s: 'brassac', t: 1, r: 'biblio' }],
        correctedText: 'Brassac avoue : à 22 h, il était à la bibliothèque avec Sorel.',
      },
    },
  ],
  chats: [
    { id: 'v-t-brassac', speaker: 'brassac', question: 'Vous connaissiez Victor Sorel ?', answer: "Un vautour. Il a racheté les dettes de jeu de mon fils, puis il l'a saigné jusqu'au dernier sou. Le garçon s'est engagé dans la Légion pour fuir la honte." },
    { id: 'v-t-odile', speaker: 'odile', question: 'Sorel vous a-t-il parlé, ce soir ?', answer: "Il voulait me vendre son diamant, l'Étoile de Céleste. Une pierre maudite, mon cher : elle a appartenu à la famille qui a bâti cet hôtel. J'ai refusé." },
    { id: 'v-t-lucien', speaker: 'lucien', question: 'Que pensiez-vous de la victime ?', answer: "Il ne laissait jamais de pourboire. Mais il a regardé Mlle Navarre toute la soirée, la photographe. Et elle le regardait aussi." },
    { id: 'v-t-brassac-diamant', speaker: 'brassac', question: "Et l'Étoile de Céleste ?", answer: "Quand je suis sorti de cette bibliothèque, l'écrin était encore fermé sur la table. Je ne suis pas un voleur, monsieur. Cherchez qui est passé après moi.", requires: 'v-s-brassac' },
  ],
  motives: [
    { id: 'dette', text: 'Sorel avait ruiné sa famille par une dette de jeu' },
    { id: 'diamant', text: "Il voulait voler l'Étoile de Céleste" },
    { id: 'jalousie', text: 'Une jalousie amoureuse' },
  ],
  solution: {
    odile: ['salon', 'salon', 'hall'],
    brassac: ['bar', 'biblio', 'bar'],
    lucien: ['salon', 'bar', 'bar'],
  },
  culprit: 'brassac',
  motive: 'dette',
  confession: [
    "Le colonel s'affaisse dans son fauteuil. Sa canne roule sur le tapis.",
    "« Je voulais seulement qu'il rende la reconnaissance de dette de mon fils. Il a ri. Ma canne est partie toute seule. »",
    "« Mais le diamant, je ne l'ai pas touché. Sur l'honneur. »",
  ],
  epilogue: [
    "On enferme le colonel dans la cave à vins, faute de mieux. Il répète qu'il n'a pas volé l'Étoile.",
    "Et vous le croyez. Entre 22 h et 23 h 30, quelqu'un d'autre est entré dans la bibliothèque. Basile, le concierge, a « vu des choses ».",
    "Demain, vous lui parlerez.",
  ],
};
