import { useEffect, useState } from 'preact/hooks';
import { getCase } from '../data/cases';
import { newProgress, type CaseProgress } from '../engine/progress';
import type { CaseDef, RoomId, SuspectId } from '../engine/types';
import { browserStore, load, save, type SaveData, type Settings } from '../save/save';

export type Tab = 'hotel' | 'temoins' | 'chrono' | 'carnet';

export type Route =
  | { screen: 'titre' }
  | { screen: 'affaires' }
  | { screen: 'reglages'; from: Route }
  | { screen: 'briefing'; caseId: string }
  | { screen: 'enquete'; caseId: string; tab: Tab; room?: RoomId; suspect?: SuspectId }
  | { screen: 'accusation'; caseId: string }
  | { screen: 'verdict'; caseId: string }
  | { screen: 'fin' };

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'succes' | 'erreur';
}

export interface AppState {
  data: SaveData;
  route: Route;
  toasts: Toast[];
  loadedFrom: 'principale' | 'secours' | 'neuve';
}

type Listener = () => void;

const kv = browserStore();
const initial = load(kv);

let state: AppState = { data: initial.data, route: { screen: 'titre' }, toasts: [], loadedFrom: initial.source };
const listeners = new Set<Listener>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let toastId = 1;

function emit() {
  for (const l of listeners) l();
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 250);
}

export function flushSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  save(kv, state.data);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}

export function getState(): AppState {
  return state;
}

export function useStore(): AppState {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return state;
}

export function navigate(route: Route) {
  state = { ...state, route };
  if ('caseId' in route && state.data.currentCase !== route.caseId) {
    state = { ...state, data: { ...state.data, currentCase: route.caseId } };
    scheduleSave();
  }
  emit();
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
}

export function updateData(fn: (d: SaveData) => SaveData) {
  state = { ...state, data: fn(state.data) };
  scheduleSave();
  emit();
}

export function updateSettings(patch: Partial<Settings>) {
  updateData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
}

/** Progression de l'affaire (créée à la volée si besoin). */
export function progressOf(c: CaseDef): CaseProgress {
  return state.data.progress[c.id] ?? newProgress(c);
}

export function updateProgress(c: CaseDef, fn: (p: CaseProgress) => CaseProgress) {
  updateData((d) => ({ ...d, progress: { ...d.progress, [c.id]: fn(d.progress[c.id] ?? newProgress(c)) } }));
}

export function restartCase(c: CaseDef) {
  updateData((d) => ({ ...d, progress: { ...d.progress, [c.id]: newProgress(c) } }));
}

export function recordBest(c: CaseDef, score: number) {
  updateData((d) => ({ ...d, best: { ...d.best, [c.id]: Math.max(d.best[c.id] ?? 0, score) } }));
}

export function toast(text: string, tone: Toast['tone'] = 'info', ms = 3200) {
  const id = toastId++;
  state = { ...state, toasts: [...state.toasts.slice(-2), { id, text, tone }] };
  emit();
  setTimeout(() => {
    state = { ...state, toasts: state.toasts.filter((t) => t.id !== id) };
    emit();
  }, ms);
}

export function replaceData(d: SaveData) {
  state = { ...state, data: d };
  flushSave();
  emit();
}

export function caseOrThrow(id: string): CaseDef {
  const c = getCase(id);
  if (!c) throw new Error(`Affaire inconnue : ${id}`);
  return c;
}
