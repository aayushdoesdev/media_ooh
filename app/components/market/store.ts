'use client';
// Browser-side state for the marketplace: catalogue data, the visitor's plan and their artwork.
// The plan lives in localStorage and the artwork in IndexedDB — both stay on the visitor's device.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { MarketConfig, PublicSite } from './model';

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------
type Catalogue = { sites: PublicSite[]; config: MarketConfig | null };
let cataloguePromise: Promise<Catalogue> | null = null;
function fetchCatalogue(): Promise<Catalogue> {
  cataloguePromise ??= Promise.all([
    fetch('/api/marketplace/sites').then(response => { if (!response.ok) throw new Error('catalogue'); return response.json() as Promise<{ sites: PublicSite[] }>; }),
    fetch('/api/marketplace/config').then(response => response.ok ? response.json() as Promise<MarketConfig> : null).catch(() => null),
  ]).then(([catalogue, config]) => ({ sites: catalogue.sites ?? [], config })).catch(error => { cataloguePromise = null; throw error; });
  return cataloguePromise;
}
export function useCatalogue() {
  const [data, setData] = useState<Catalogue | null>(null), [error, setError] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setError(false);
    fetchCatalogue().then(result => { if (live) setData(result); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [attempt]);
  return { sites: data?.sites ?? null, config: data?.config ?? null, error, retry: useCallback(() => setAttempt(value => value + 1), []) };
}

// ---------------------------------------------------------------------------
// Plan: the sites a visitor is considering, and their campaign dates
// ---------------------------------------------------------------------------
export type Plan = { ids: string[]; start: string | null; end: string | null };
const PLAN_KEY = 'ad-media-plan-v1', MAX_PLAN = 30, EMPTY: Plan = { ids: [], start: null, end: null };
let plan: Plan = EMPTY, planLoaded = false;
const listeners = new Set<() => void>();
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
function readPlan(): Plan {
  try {
    const stored = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null') as Partial<Plan> | null;
    if (!stored || !Array.isArray(stored.ids)) return EMPTY;
    return { ids: [...new Set(stored.ids.filter((id): id is string => typeof id === 'string' && id.length < 120))].slice(0, MAX_PLAN), start: isDay(stored.start) ? stored.start : null, end: isDay(stored.end) ? stored.end : null };
  } catch { return EMPTY; }
}
function writePlan(next: Plan) {
  plan = next;
  try { localStorage.setItem(PLAN_KEY, JSON.stringify(next)); } catch { /* private mode: the plan still works for this page */ }
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  if (!planLoaded) { plan = readPlan(); planLoaded = true; }
  listeners.add(listener);
  const sync = (event: StorageEvent) => { if (event.key === PLAN_KEY) { plan = readPlan(); listener(); } };
  addEventListener('storage', sync);
  return () => { listeners.delete(listener); removeEventListener('storage', sync); };
}
const snapshot = () => { if (!planLoaded && typeof localStorage !== 'undefined') { plan = readPlan(); planLoaded = true; } return plan; };
export const planActions = {
  toggle(id: string) { const current = snapshot(); writePlan({ ...current, ids: current.ids.includes(id) ? current.ids.filter(item => item !== id) : current.ids.length >= MAX_PLAN ? current.ids : [...current.ids, id] }); },
  remove(id: string) { const current = snapshot(); writePlan({ ...current, ids: current.ids.filter(item => item !== id) }); },
  setDates(start: string | null, end: string | null) { writePlan({ ...snapshot(), start, end: start && end && end < start ? start : end }); },
  keepOnly(ids: string[]) { const current = snapshot(), kept = current.ids.filter(id => ids.includes(id)); if (kept.length !== current.ids.length) writePlan({ ...current, ids: kept }); },
  clear() { writePlan(EMPTY); },
};
export const PLAN_LIMIT = MAX_PLAN;
export function usePlan(): Plan { return useSyncExternalStore(subscribe, snapshot, () => EMPTY); }

// ---------------------------------------------------------------------------
// Artwork: one image or video, kept on this device so it follows the visitor from site to site
// ---------------------------------------------------------------------------
export type Creative = { file: File; url: string; kind: 'image' | 'video' } | null;
let creative: Creative = null, creativeLoaded = false;
const creativeListeners = new Set<() => void>();
const DB = 'ad-media-creative', STORE = 'creative';
function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise(resolve => {
    try {
      const open = indexedDB.open(DB, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onerror = () => resolve(undefined);
      open.onsuccess = () => {
        try {
          const request = run(open.result.transaction(STORE, mode).objectStore(STORE));
          request.onsuccess = () => resolve(request.result); request.onerror = () => resolve(undefined);
        } catch { resolve(undefined); }
      };
    } catch { resolve(undefined); }
  });
}
function publish(next: Creative) {
  if (creative && creative.url !== next?.url) URL.revokeObjectURL(creative.url);
  creative = next; creativeListeners.forEach(listener => listener());
}
function adopt(file: File): Creative {
  const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null;
  return kind ? { file, url: URL.createObjectURL(file), kind } : null;
}
export const CREATIVE_TYPES = 'image/jpeg,image/png,image/webp,video/mp4,video/webm';
export const creativeActions = {
  /** Returns an error message, or null when the file was accepted. */
  set(file: File | null, persist = true): string | null {
    if (!file) { publish(null); if (persist) void withStore('readwrite', store => store.delete('current')); return null; }
    if (creative?.file === file) return null;
    if (!CREATIVE_TYPES.split(',').includes(file.type)) return 'Use a JPG, PNG or WebP image, or an MP4 or WebM video.';
    if (file.size > 300 * 1024 * 1024) return 'That file is larger than 300 MB. Choose a smaller one for the preview.';
    publish(adopt(file));
    // Large videos are kept for this page only; everything else is remembered on this device.
    if (persist && file.size <= 60 * 1024 * 1024) void withStore('readwrite', store => store.put(file, 'current'));
    return null;
  },
};
function subscribeCreative(listener: () => void) {
  creativeListeners.add(listener);
  if (!creativeLoaded) {
    creativeLoaded = true;
    void withStore<unknown>('readonly', store => store.get('current')).then(stored => { if (!creative && stored instanceof File) publish(adopt(stored)); });
  }
  return () => { creativeListeners.delete(listener); };
}
export function useCreative(): Creative { return useSyncExternalStore(subscribeCreative, () => creative, () => null); }
