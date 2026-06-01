import { create } from 'zustand';
import {
  deleteUploadedProblemsForPdf,
  getUploadedProblemPaths,
  loadPdfManifest,
  loadProblemsForPdf,
  parseProblemsJson,
  saveUploadedProblemsForPdf,
} from '../lib/pdfManifest';

export const usePdfStore = create((set, get) => ({
  files:      [],   // [{ path, url, title, size }]
  loaded:     false,
  error:      null,
  scanning:   false,
  scanError:  null,

  // question counts per pdf path
  questionCounts: {},   // { [path]: number }
  uploadedQuestionPaths: getUploadedProblemPaths(), // { [path]: true }

  async scanReviewers({ silent = false } = {}) {
    set({ scanning: true, scanError: null });
    try {
      const res = await fetch('/api/scan-reviewers', {
        method: 'POST',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      const message = 'Could not scan the reviewers folder from this app.';
      if (!silent) set({ scanError: message });
      throw error;
    } finally {
      set({ scanning: false });
    }
  },

  async load(options = {}) {
    try {
      if (!options.skipScan) {
        try {
          await get().scanReviewers({ silent: true });
        } catch {
          // Static builds cannot scan local folders; they use the existing manifest.
        }
      }
      const files = await loadPdfManifest();
      set({ files, loaded: true, error: null, uploadedQuestionPaths: getUploadedProblemPaths() });
      // Load question counts in background
      get().loadCounts(files);
    } catch {
      set({ loaded: true, error: 'Could not load PDF library.' });
    }
  },

  async loadCounts(files) {
    const counts = {};
    await Promise.all(
      files.map(async (f) => {
        const problems = await loadProblemsForPdf(f.path);
        counts[f.path] = problems.length;
      })
    );
    set({ questionCounts: counts });
  },

  getCount(path) {
    return get().questionCounts[path] ?? null;
  },

  async scanAndReload() {
    await get().scanReviewers();
    await get().load({ skipScan: true });
  },

  uploadProblems(path, text) {
    const parsed = parseProblemsJson(text, path);
    if (!parsed.length) throw new Error('No valid problems found.');
    const problems = saveUploadedProblemsForPdf(path, parsed);
    set({
      questionCounts: {
        ...get().questionCounts,
        [path]: problems.length,
      },
      uploadedQuestionPaths: {
        ...get().uploadedQuestionPaths,
        [path]: true,
      },
    });
    return problems;
  },

  async deleteUploadedProblems(path) {
    const deleted = deleteUploadedProblemsForPdf(path);
    const remaining = await loadProblemsForPdf(path);
    const uploadedQuestionPaths = { ...get().uploadedQuestionPaths };
    delete uploadedQuestionPaths[path];
    set({
      questionCounts: {
        ...get().questionCounts,
        [path]: remaining.length,
      },
      uploadedQuestionPaths,
    });
    return deleted;
  },
}));
