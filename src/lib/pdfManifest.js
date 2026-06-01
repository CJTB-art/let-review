import { MANIFEST_URL, REVIEWERS_PATH } from './constants';

const UPLOADED_PROBLEMS_KEY = 'let-uploaded-pdf-problems-v1';

/** Normalise a raw manifest entry into a clean file object */
function normaliseFile(raw) {
  const path = typeof raw === 'string'
    ? raw
    : String(raw?.path || raw?.url || '');

  if (!path || !/\.pdf$/i.test(path)) return null;

  // Strip leading slash or reviewers/ prefix so path is always relative
  const clean = path.replace(/^\//, '').replace(/^reviewers\//, '');

  const title = typeof raw === 'object' && raw?.title
    ? String(raw.title).trim()
    : titleFromPath(clean);

  return {
    path:  clean,          // e.g. "math/algebra.pdf"
    url:   `${REVIEWERS_PATH}${clean}`, // full URL for iframe / fetch
    title,
    size:  typeof raw === 'object' ? Number(raw?.size || 0) : 0,
  };
}

export function titleFromPath(path) {
  const file = String(path || '').split('/').pop() || '';
  return file
    .replace(/\.pdf$/i, '')
    .replace(/^\d+[-_\s]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
}

/** Load manifest.json; falls back to an empty library gracefully */
export async function loadPdfManifest() {
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    const raw = Array.isArray(json)
      ? json
      : Array.isArray(json?.files)
      ? json.files
      : [];

    return raw.map(normaliseFile).filter(Boolean);
  } catch {
    return [];
  }
}

function getUploadedProblemMap() {
  if (typeof localStorage === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(UPLOADED_PROBLEMS_KEY)) || {}; }
  catch { return {}; }
}

function saveUploadedProblemMap(map) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(UPLOADED_PROBLEMS_KEY, JSON.stringify(map));
}

export function getUploadedProblemPaths() {
  return Object.fromEntries(
    Object.entries(getUploadedProblemMap())
      .filter(([, problems]) => Array.isArray(problems) && problems.length > 0)
      .map(([path]) => [path, true])
  );
}

export function hasUploadedProblemsForPdf(pdfPath) {
  const problems = getUploadedProblemMap()[pdfPath];
  return Array.isArray(problems) && problems.length > 0;
}

function correctIndexFrom(raw) {
  if (Number.isInteger(raw?.correctIndex)) return raw.correctIndex;
  if (Number.isInteger(raw?.answerIndex)) return raw.answerIndex;
  const answer = String(raw?.answer || raw?.correctAnswer || '').trim();
  if (/^[A-D]$/i.test(answer)) return answer.toUpperCase().charCodeAt(0) - 65;
  const numeric = Number(answer);
  if (Number.isInteger(numeric)) return numeric >= 1 && numeric <= 4 ? numeric - 1 : numeric;
  return 0;
}

export function normalizeProblems(raw, sourceKey = '') {
  const arr = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.problems)
    ? raw.problems
    : [];

  return arr
    .map((problem, index) => {
      const question = String(problem?.question || problem?.prompt || '').trim();
      const choices = Array.isArray(problem?.choices)
        ? problem.choices.map(choice => String(choice).trim()).filter(Boolean)
        : [];
      const correctIndex = correctIndexFrom(problem);
      if (!question || choices.length !== 4 || correctIndex < 0 || correctIndex > 3) return null;

      const explanation = String(problem?.explanation || problem?.reason || problem?.rationale || '').trim();
      const category = String(problem?.category || 'GenEd').trim();
      const id = String(problem?.id || `${sourceKey || 'pdf'}-${index + 1}`).trim();

      return {
        ...problem,
        id,
        sourcePdf: problem?.sourcePdf || sourceKey,
        category,
        question,
        choices,
        correctIndex,
        explanation,
        notes: JSON.stringify({ choices, correctIndex, explanation }),
      };
    })
    .filter(Boolean);
}

export function parseProblemsJson(text, sourceKey = '') {
  return normalizeProblems(JSON.parse(text), sourceKey);
}

export function loadUploadedProblemsForPdf(pdfPath) {
  return normalizeProblems(getUploadedProblemMap()[pdfPath] || [], pdfPath);
}

export function saveUploadedProblemsForPdf(pdfPath, problems) {
  const normalized = normalizeProblems(problems, pdfPath);
  const map = getUploadedProblemMap();
  map[pdfPath] = normalized;
  saveUploadedProblemMap(map);
  return normalized;
}

export function deleteUploadedProblemsForPdf(pdfPath) {
  const map = getUploadedProblemMap();
  const deleted = normalizeProblems(map[pdfPath] || [], pdfPath);
  delete map[pdfPath];
  saveUploadedProblemMap(map);
  return deleted;
}

/**
 * Given a PDF path ("math/algebra.pdf"), try to load its companion
 * JSON problem file ("math/algebra.json").
 * Returns [] if the file doesn't exist or is invalid.
 */
export async function loadProblemsForPdf(pdfPath) {
  const jsonPath = pdfPath.replace(/\.pdf$/i, '.json');
  const url = `${REVIEWERS_PATH}${jsonPath}`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = await res.json();
    const raw = Array.isArray(json)
      ? json
      : Array.isArray(json?.problems)
      ? json.problems
      : [];
    const problems = normalizeProblems(raw, pdfPath);
    return problems.length ? problems : loadUploadedProblemsForPdf(pdfPath);
  } catch {
    return loadUploadedProblemsForPdf(pdfPath);
  }
}
