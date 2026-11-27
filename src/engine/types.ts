/** Identifiants lisibles, utilisés dans les données et la sauvegarde. */
export type SuspectId = string;
export type RoomId = string;
/** Index d'un créneau horaire dans `CaseDef.times`. */
export type TimeIndex = number;

/**
 * Contrainte formelle sur la grille de chronologie.
 * Chaque indice et chaque témoignage porte une ou plusieurs contraintes :
 * c'est ce qui permet au solveur de prouver qu'une affaire n'a qu'une seule solution.
 */
export type Constraint =
  | { k: 'at'; s: SuspectId; t: TimeIndex; r: RoomId }
  | { k: 'notAt'; s: SuspectId; t: TimeIndex; r: RoomId }
  | { k: 'oneOf'; s: SuspectId; t: TimeIndex; rs: RoomId[] }
  | { k: 'with'; a: SuspectId; b: SuspectId; t: TimeIndex }
  | { k: 'apart'; a: SuspectId; b: SuspectId; t: TimeIndex }
  | { k: 'alone'; s: SuspectId; t: TimeIndex }
  | { k: 'count'; r: RoomId; t: TimeIndex; n: number }
  | { k: 'never'; s: SuspectId; r: RoomId }
  | { k: 'visited'; s: SuspectId; r: RoomId }
  | { k: 'stayed'; s: SuspectId; t1: TimeIndex; t2: TimeIndex }
  | { k: 'moved'; s: SuspectId; t1: TimeIndex; t2: TimeIndex };

export type ConstraintKind = Constraint['k'];

/** Grille : pour chaque suspect, la pièce occupée à chaque créneau (null = pas encore placé). */
export type Grid = Record<SuspectId, (RoomId | null)[]>;

export interface Room {
  id: RoomId;
  name: string;
  short: string;
  /** Position sur le plan de l'hôtel, en pourcentage (0-100). */
  x: number;
  y: number;
  /** Teinte d'accent utilisée sur le plan et les jetons. */
  hue: number;
  description: string;
}

export interface Character {
  id: SuspectId;
  name: string;
  role: string;
  /** Initiales affichées quand le portrait n'est pas disponible. */
  initials: string;
  hue: number;
  bio: string;
}

/** Un indice matériel, découvert en fouillant une pièce. Toujours vrai. */
export interface Clue {
  id: string;
  room: RoomId;
  title: string;
  /** Ce que l'inspecteur·rice remarque, à la première personne. */
  text: string;
  icon: ClueIcon;
  constraints: Constraint[];
  /** Indice qui n'apparaît qu'après une autre découverte (indice ou aveu). */
  requires?: string;
}

export type ClueIcon =
  | 'montre' | 'carnet' | 'lettre' | 'cendre' | 'cle' | 'verre' | 'trace'
  | 'photo' | 'registre' | 'partition' | 'gant' | 'fiole' | 'plan' | 'bougie' | 'ticket';

/** Un fait établi d'emblée (rapport du médecin, constat de l'hôtel…). Toujours vrai. */
export interface Fact {
  id: string;
  title: string;
  text: string;
  constraints: Constraint[];
}

export interface Lie {
  /** Pièces (indices, faits ou déclarations) qui démontent ce mensonge. */
  brokenBy: string[];
  confession: string;
  corrected: Constraint[];
  /** Texte de la déclaration corrigée, tel qu'il apparaît au carnet. */
  correctedText: string;
}

export interface Statement {
  id: string;
  speaker: SuspectId;
  text: string;
  constraints: Constraint[];
  lie?: Lie;
  /** La déclaration n'est obtenue qu'après cette découverte. */
  requires?: string;
}

export interface Chat {
  id: string;
  speaker: SuspectId;
  question: string;
  answer: string;
  requires?: string;
}

export interface Motive {
  id: string;
  text: string;
}

export interface CaseDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  night: string;
  times: string[];
  rooms: RoomId[];
  suspects: SuspectId[];
  victim: { name: string; description: string };
  murder: { room: RoomId; time: TimeIndex };
  /** Si vrai : d'une heure à l'autre, on ne peut passer que dans une pièce voisine (ou rester). */
  moveRule: boolean;
  briefing: string[];
  facts: Fact[];
  clues: Clue[];
  statements: Statement[];
  chats: Chat[];
  motives: Motive[];
  solution: Grid;
  culprit: SuspectId;
  motive: string;
  /** Réaction du coupable quand on l'accuse à juste titre. */
  confession: string[];
  epilogue: string[];
}

export type Evidence =
  | { kind: 'fact'; item: Fact }
  | { kind: 'clue'; item: Clue }
  | { kind: 'statement'; item: Statement; corrected: boolean };
