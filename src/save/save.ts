import { CASES, getCase } from '../data/cases';
import { emptyGrid } from '../engine/constraints';
import { newProgress, type CaseProgress, type Phase } from '../engine/progress';
import type { Grid } from '../engine/types';

export const SAVE_VERSION = 2;
export const SAVE_KEY = 'kevalibi.save';
export const BACKUP_KEY = 'kevalibi.save.bak';

export interface Settings {
  music: number;
  sfx: number;
  textSpeed: 'lente' | 'normale' | 'instantanee';
  reduceMotion: boolean;
  highContrast: boolean;
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  savedAt: number;
  settings: Settings;
  progress: Record<string, CaseProgress>;
  best: Record<string, number>;
  currentCase: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  music: 0.6,
  sfx: 0.8,
  textSpeed: 'normale',
  reduceMotion: false,
  highContrast: false,
};

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, savedAt: 0, settings: { ...DEFAULT_SETTINGS }, progress: {}, best: {}, currentCase: null };
}

/** Accès minimal au stockage, pour pouvoir tester sans navigateur. */
export interface KeyValueStore {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function memoryStore(init: Record<string, string> = {}): KeyValueStore {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

export function browserStore(): KeyValueStore {
  try {
    const ls = globalThis.localStorage;
    const probe = '__kevalibi_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return memoryStore();
  }
}

// ——— Migrations ———————————————————————————————————————————————

type Raw = Record<string, unknown>;
const isObj = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);

/** v1 (préversion) : `cases` au lieu de `progress`, pas d'indices ni de réglage de vitesse. */
function migrate1to2(d: Raw): Raw {
  const cases = isObj(d.cases) ? d.cases : {};
  const progress: Raw = {};
  for (const [k, v] of Object.entries(cases)) progress[k] = isObj(v) ? { hints: 0, ...v } : v;
  const settings = isObj(d.settings) ? { textSpeed: 'normale', ...d.settings } : {};
  return { ...d, version: 2, progress, settings, cases: undefined };
}

const MIGRATIONS: Record<number, (d: Raw) => Raw> = { 1: migrate1to2 };

export function migrate(d: Raw): Raw {
  let cur = d;
  let v = typeof cur.version === 'number' ? cur.version : 1;
  if (v > SAVE_VERSION) throw new Error(`Sauvegarde d'une version future (${v})`);
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`Migration manquante depuis la version ${v}`);
    cur = step(cur);
    v = cur.version as number;
  }
  return cur;
}

// ——— Validation ————————————————————————————————————————————————

const num = (x: unknown, d: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : d;
const strArr = (x: unknown, allowed?: readonly string[]) =>
  Array.isArray(x) ? [...new Set(x.filter((v): v is string => typeof v === 'string' && (!allowed || allowed.includes(v))))] : [];

function sanitizeSettings(x: unknown): Settings {
  const s = isObj(x) ? x : {};
  const speeds = ['lente', 'normale', 'instantanee'] as const;
  return {
    music: num(s.music, DEFAULT_SETTINGS.music, 0, 1),
    sfx: num(s.sfx, DEFAULT_SETTINGS.sfx, 0, 1),
    textSpeed: speeds.includes(s.textSpeed as never) ? (s.textSpeed as Settings['textSpeed']) : DEFAULT_SETTINGS.textSpeed,
    reduceMotion: typeof s.reduceMotion === 'boolean' ? s.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
    highContrast: typeof s.highContrast === 'boolean' ? s.highContrast : DEFAULT_SETTINGS.highContrast,
  };
}

function sanitizeProgress(caseId: string, x: unknown): CaseProgress | null {
  const c = getCase(caseId);
  if (!c || !isObj(x)) return null;
  const base = newProgress(c);
  const phases: Phase[] = ['briefing', 'enquete', 'resolue'];
  const grid: Grid = emptyGrid(c.suspects, c.times.length);
  const g = isObj(x.grid) ? x.grid : {};
  for (const s of c.suspects) {
    const row = Array.isArray(g[s]) ? (g[s] as unknown[]) : [];
    grid[s] = c.times.map((_, t) => {
      const v = row[t];
      return typeof v === 'string' && c.rooms.includes(v) ? v : null;
    });
  }
  const p: CaseProgress = {
    ...base,
    phase: phases.includes(x.phase as Phase) ? (x.phase as Phase) : base.phase,
    discovered: strArr(x.discovered, c.clues.map((k) => k.id)),
    broken: strArr(x.broken, c.statements.filter((s) => s.lie).map((s) => s.id)),
    chatsRead: strArr(x.chatsRead, c.chats.map((t) => t.id)),
    visited: strArr(x.visited, c.rooms),
    met: strArr(x.met, c.suspects),
    grid,
    locked: strArr(x.locked, c.suspects),
    checks: num(x.checks, 0, 0, 999),
    wrongContests: num(x.wrongContests, 0, 0, 999),
    hints: num(x.hints, 0, 0, 999),
    wrongAccusations: num(x.wrongAccusations, 0, 0, 999),
    score: typeof x.score === 'number' ? num(x.score, 0, 0, 100) : null,
  };
  // Une ligne verrouillée doit être exacte : sinon, on la déverrouille.
  p.locked = p.locked.filter((s) => (c.solution[s] ?? []).every((r, i) => p.grid[s]?.[i] === r));
  if (p.phase === 'resolue' && p.score === null) p.phase = 'enquete';
  return p;
}

export function sanitize(x: unknown): SaveData {
  if (!isObj(x)) throw new Error('Sauvegarde illisible');
  const d = migrate(x);
  const progress: Record<string, CaseProgress> = {};
  if (isObj(d.progress)) {
    for (const [k, v] of Object.entries(d.progress)) {
      const p = sanitizeProgress(k, v);
      if (p) progress[k] = p;
    }
  }
  const best: Record<string, number> = {};
  if (isObj(d.best)) for (const [k, v] of Object.entries(d.best)) if (getCase(k)) best[k] = num(v, 0, 0, 100);
  return {
    version: SAVE_VERSION,
    savedAt: num(d.savedAt, 0),
    settings: sanitizeSettings(d.settings),
    progress,
    best,
    currentCase: typeof d.currentCase === 'string' && getCase(d.currentCase) ? d.currentCase : null,
  };
}

// ——— Lecture / écriture ——————————————————————————————————————————

export interface LoadResult {
  data: SaveData;
  source: 'principale' | 'secours' | 'neuve';
}

function tryParse(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    return sanitize(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function load(store: KeyValueStore): LoadResult {
  const main = tryParse(store.getItem(SAVE_KEY));
  if (main) return { data: main, source: 'principale' };
  const bak = tryParse(store.getItem(BACKUP_KEY));
  if (bak) return { data: bak, source: 'secours' };
  return { data: defaultSave(), source: 'neuve' };
}

/** Écrit la sauvegarde ; l'ancienne version valide devient la copie de secours. */
export function save(store: KeyValueStore, data: SaveData, now = Date.now()): boolean {
  try {
    const prev = store.getItem(SAVE_KEY);
    if (prev && tryParse(prev)) store.setItem(BACKUP_KEY, prev);
    store.setItem(SAVE_KEY, JSON.stringify({ ...data, savedAt: now }));
    return true;
  } catch {
    return false;
  }
}

export function reset(store: KeyValueStore): void {
  store.removeItem(SAVE_KEY);
  store.removeItem(BACKUP_KEY);
}

/** Une affaire est jouable si c'est la première ou si la précédente est résolue. */
export function isUnlocked(d: SaveData, caseId: string): boolean {
  const i = CASES.findIndex((c) => c.id === caseId);
  if (i <= 0) return i === 0;
  const prev = CASES[i - 1]!;
  return d.progress[prev.id]?.phase === 'resolue' || (d.best[prev.id] ?? 0) > 0;
}
