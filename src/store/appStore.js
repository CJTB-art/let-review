import { create } from 'zustand';

/**
 * Screens: 'home' | 'schedule' | 'reader' | 'practice' | 'mock'
 */
export const useAppStore = create((set) => ({
  screen: 'home',

  // Reader context
  readerPdf: null,      // { path, url, title }
  readerDayKey: null,

  // Practice context
  practiceProblems: [], // raw problem objects
  practicePdfTitle: '',
  practiceSourceKey: null, // unique key so state resets per session

  // Audio
  audioEnabled: JSON.parse(localStorage.getItem('let-audio') ?? 'true'),

  // ── actions ──
  goHome:     () => set({ screen: 'home' }),
  goSchedule: () => set({ screen: 'schedule' }),
  goMock:     () => set({ screen: 'mock' }),

  openReader(pdf, dayKey) {
    set({ screen: 'reader', readerPdf: pdf, readerDayKey: dayKey ?? null });
  },

  openPractice(problems, pdfTitle, sourceKey) {
    set({
      screen: 'practice',
      practiceProblems: problems,
      practicePdfTitle: pdfTitle,
      practiceSourceKey: sourceKey ?? Date.now().toString(),
    });
  },

  toggleAudio() {
    set(s => {
      const next = !s.audioEnabled;
      localStorage.setItem('let-audio', JSON.stringify(next));
      return { audioEnabled: next };
    });
  },
}));
