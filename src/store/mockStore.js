import { create } from 'zustand';
import { localDayKey } from '../lib/dateUtils';
import { dailyShuffle } from '../lib/shuffle';

const STORAGE_KEY = 'let-mock-attempts-v2';

function load(fallback) {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? fallback; }
  catch { return fallback; }
}
function save(val) { localStorage.setItem(STORAGE_KEY, JSON.stringify(val)); }

function emptyStore(dayKey) {
  return { dayKey, attempts: {}, shuffleNonce: 0 };
}

function normalise(raw) {
  const today = localDayKey();
  if (!raw || raw.dayKey !== today) return emptyStore(today);
  return {
    dayKey: today,
    attempts: raw.attempts || {},
    shuffleNonce: Number.isInteger(raw.shuffleNonce) ? raw.shuffleNonce : 0,
  };
}

export const useMockStore = create((set, get) => ({
  ...normalise(load(null)),

  // All imported problems keyed by id, loaded from localStorage
  allProblems: JSON.parse(localStorage.getItem('let-mock-problems-v2') || '[]'),

  activeCategory: 'Math Major',

  setActiveCategory(cat) { set({ activeCategory: cat }); },

  /** Called on app load — refresh store if day changed */
  refresh() {
    const today = localDayKey();
    if (get().dayKey !== today) {
      const fresh = emptyStore(today);
      save(fresh);
      set(fresh);
    }
  },

  /** Merge newly imported problems (dedup by id) */
  importProblems(incoming) {
    const existing = get().allProblems;
    const byId = new Map(existing.map(p => [p.id, p]));
    incoming.forEach(p => { if (p.id) byId.set(p.id, p); });
    const next = [...byId.values()];
    localStorage.setItem('let-mock-problems-v2', JSON.stringify(next));
    set({ allProblems: next });
  },

  removeProblemsByIds(problemIds) {
    const removeIds = new Set((problemIds || []).filter(Boolean));
    if (!removeIds.size) return;

    const nextProblems = get().allProblems.filter(problem => !removeIds.has(problem.id));
    const nextAttempts = Object.fromEntries(
      Object.entries(get().attempts || {}).filter(([problemId]) => !removeIds.has(problemId))
    );

    localStorage.setItem('let-mock-problems-v2', JSON.stringify(nextProblems));
    save({ dayKey: get().dayKey, attempts: nextAttempts, shuffleNonce: get().shuffleNonce });
    set({ allProblems: nextProblems, attempts: nextAttempts });
  },

  /** Answer a problem */
  answer(problemId, selectedIndex) {
    const att = get().attempts;
    if (att[problemId]) return; // already answered
    const next = {
      ...att,
      [problemId]: { selectedIndex, answeredAt: new Date().toISOString() },
    };
    const store = { dayKey: get().dayKey, attempts: next, shuffleNonce: get().shuffleNonce };
    save(store);
    set({ attempts: next });
  },

  /** Get today's shuffled problems for a category */
  getDailyProblems(category) {
    const today = localDayKey();
    const pool = get().allProblems.filter(p => p.category === category);
    return dailyShuffle(pool, `${today}-${get().shuffleNonce || 0}`);
  },

  resetAndReshuffle() {
    const next = {
      dayKey: localDayKey(),
      attempts: {},
      shuffleNonce: (get().shuffleNonce || 0) + 1,
    };
    save(next);
    set(next);
  },

  clearAll() {
    localStorage.removeItem('let-mock-problems-v2');
    const fresh = emptyStore(localDayKey());
    save(fresh);
    set({ ...fresh, allProblems: [] });
  },
}));
