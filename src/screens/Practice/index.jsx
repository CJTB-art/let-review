import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { useMockStore } from '../../store/mockStore';
import { parseQuiz, choiceLetter, buildResult } from '../../lib/scoring';
import { PASSING_SCORE } from '../../lib/constants';
import { BackBtn } from '../../components/BackBtn';
import { emitSfx } from '../../lib/audioEvents';
import { autoMathifyNotes as renderMathNotes } from '../../lib/mathNotation';

const PROBLEM_MEMORY_KEY = 'let-practice-problem-memory-v1';
const PRACTICE_ATTEMPTS_KEY = 'let-practice-attempts-v1';
const EMPTY_PROBLEM_MEMORY = { note: '', highlights: [], images: [] };
const WRONG_ANSWER_MESSAGE = 'Read carefully. Future depends on it.';
const NOTE_IMAGE_MAX_EDGE = 1400;
const NOTE_IMAGE_QUALITY = 0.84;
const COPY_PROMPT_TEXT = `Before answering, first identify what subject area
this problem belongs to:
- Math Major (Calculus, Algebra, Geometry, Statistics,
  Trigonometry, Number Theory, etc.)
- Professional Education / ProfEd (Principles of
  Teaching, Curriculum, Assessment, Child Development,
  Facilitating Learning, etc.)
- General Education / GenEd (English, Filipino, Science,
  Social Studies, Logic, etc.)

If it is Math Major:
- Check if a calculator technique or shortcut exists
  using a Karce KC-S991 (PRC-allowed for Philippine LET)
- If yes, show it first
- If no, just say none
- Then solve step by step using this notation:
  Subscripts: xsub1, ysub2, xsubp
  Superscripts: xsup2, rsup3
  Fractions: frac(a,b)
  Square roots: sqrt(expr)
  Greek: mu, sigma, theta, pi, alpha, beta
  Operators: · ≠ ≈ ≤ ≥ ± → ∞
  Limits: lim(x→a)
  Log base: logsubb(x)
  Combinations/Permutations: C(n,r), P(n,r)
  Each step on its own line. Align = signs.
  End with: Answer: [letter] — [value]

If it is ProfEd or GenEd:
- No calculator section needed
- Identify the key concept or theory being tested
- Give the best answer and explain why in 2-3 sentences
- Mention the theorist, law, or principle if applicable
- End with: Answer: [letter] — [value]

For all types:
- If it is multiple choice, always end with the letter
- Be direct, no fluff
- Keep explanations brief and LET-focused

Problem:`;
const NOTE_SYMBOLS = [
  { label: '√', title: 'Square root', insert: 'sqrt(|)', selection: 'sqrt({selection})' },
  { label: 'ⁿ√', title: 'Nth root', insert: 'root(|, )', selection: 'root(, {selection})' },
  { label: 'a/b', title: 'Fraction', insert: 'frac(|, )', selection: 'frac({selection}, |)' },
  { label: 'xⁿ', title: 'Power', insert: '^(|)', selection: '{selection}^(|)' },
  { label: 'xᵢ', title: 'Subscript', insert: 'sub(|)', selection: '{selection}sub(|)' },
  { label: '|x|', title: 'Absolute value', insert: 'abs(|)', selection: 'abs({selection})' },
  { label: 'sin', title: 'Sine', insert: 'sin(|)', selection: 'sin({selection})' },
  { label: 'cos', title: 'Cosine', insert: 'cos(|)', selection: 'cos({selection})' },
  { label: 'tan', title: 'Tangent', insert: 'tan(|)', selection: 'tan({selection})' },
  { label: 'log', title: 'Logarithm', insert: 'log(|)', selection: 'log({selection})' },
  { label: 'Σ', title: 'Summation', insert: 'sum(i=1, n, |)' },
  { label: '∫', title: 'Integral', insert: 'int(a, b, |)' },
  { label: 'lim', title: 'Limit', insert: 'lim(x->a, |)' },
  { label: 'π', title: 'Pi', insert: 'pi' },
  { label: 'θ', title: 'Theta', insert: 'theta' },
  { label: '∞', title: 'Infinity', insert: '∞' },
  { label: '≤', title: 'Less than or equal', insert: '≤' },
  { label: '≥', title: 'Greater than or equal', insert: '≥' },
  { label: '≠', title: 'Not equal', insert: '≠' },
  { label: '≈', title: 'Approximately equal', insert: '≈' },
  { label: '±', title: 'Plus or minus', insert: '±' },
  { label: '×', title: 'Times', insert: '×' },
  { label: '÷', title: 'Divide', insert: '÷' },
  { label: '°', title: 'Degree', insert: '°' },
  { label: '→', title: 'Arrow', insert: '→' },
  { label: '∠', title: 'Angle', insert: 'angle(|)' },
  { label: 'vec', title: 'Vector', insert: 'vec(|)', selection: 'vec({selection})' },
  { label: 'bar', title: 'Overline', insert: 'bar(|)', selection: 'bar({selection})' },
];
const cssHighlightRanges = new Map();
let cssHighlightStyleReady = false;

function supportsCssHighlights() {
  return Boolean(window.CSS?.highlights && window.Highlight);
}

function ensureCssHighlightStyle() {
  if (cssHighlightStyleReady || !document.head) return;
  const style = document.createElement('style');
  style.dataset.practiceHighlight = 'true';
  style.textContent = `
    ::highlight(practice-highlight) {
      background-color: rgba(240,216,152,0.24);
      color: inherit;
      text-shadow: none;
    }
  `;
  document.head.appendChild(style);
  cssHighlightStyleReady = true;
}

function refreshCssHighlights() {
  if (!supportsCssHighlights()) return;
  ensureCssHighlightStyle();
  const ranges = [...cssHighlightRanges.values()].flat();
  if (!ranges.length) {
    window.CSS.highlights.delete('practice-highlight');
    return;
  }
  window.CSS.highlights.set('practice-highlight', new window.Highlight(...ranges));
}

function getTextNodeEntries(root, options = {}) {
  if (!root || !window.NodeFilter) return [];
  const { ignoreMarks = false } = options;
  const walker = document.createTreeWalker(root, window.NodeFilter.SHOW_TEXT);
  const entries = [];
  let cursor = 0;
  let node = walker.nextNode();

  while (node) {
    if (ignoreMarks && node.parentElement?.closest('.practice-mark')) {
      node = walker.nextNode();
      continue;
    }

    const text = node.nodeValue || '';
    entries.push({
      node,
      start: cursor,
      end: cursor + text.length,
    });
    cursor += text.length;
    node = walker.nextNode();
  }

  return entries;
}

function getCollapsedTextMap(text) {
  const normalized = [];
  const rawIndexes = [];
  let previousWasSpace = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (/\s/.test(character)) {
      if (previousWasSpace) continue;
      normalized.push(' ');
      rawIndexes.push(index);
      previousWasSpace = true;
      continue;
    }

    normalized.push(character.toLowerCase());
    rawIndexes.push(index);
    previousWasSpace = false;
  }

  return {
    text: normalized.join('').trim(),
    indexes: rawIndexes,
  };
}

function findEntryForOffset(entries, offset, preferEnd = false) {
  return entries.find(entry => (
    preferEnd
      ? offset > entry.start && offset <= entry.end
      : offset >= entry.start && offset < entry.end
  ));
}

function createRangeFromOffsets(entries, startOffset, endOffset) {
  const startEntry = findEntryForOffset(entries, startOffset);
  const endEntry = findEntryForOffset(entries, endOffset, true);
  if (!startEntry || !endEntry) return null;

  const range = document.createRange();
  range.setStart(startEntry.node, startOffset - startEntry.start);
  range.setEnd(endEntry.node, endOffset - endEntry.start);
  return range;
}

function buildCssHighlightRanges(root, highlights) {
  const cleanHighlights = getNormalizedHighlights(highlights);
  if (!supportsCssHighlights() || !cleanHighlights.length || !root) return [];

  const entries = getTextNodeEntries(root, { ignoreMarks: true });
  const source = entries.map(entry => entry.node.nodeValue || '').join('');
  const collapsed = getCollapsedTextMap(source);
  const ranges = [];

  for (const highlight of cleanHighlights) {
    const needle = normalizeHighlight(highlight).toLowerCase();
    const normalizedIndex = collapsed.text.indexOf(needle);
    if (normalizedIndex < 0) continue;

    const rawStart = collapsed.indexes[normalizedIndex];
    const rawEnd = (collapsed.indexes[normalizedIndex + needle.length - 1] ?? rawStart) + 1;
    const range = createRangeFromOffsets(entries, rawStart, rawEnd);
    if (range) ranges.push(range);
  }

  return ranges;
}

function getMathDelimiterRanges(text) {
  const source = String(text || '');
  const ranges = [];
  let cursor = 0;

  while (cursor < source.length) {
    const candidates = [
      { start: source.indexOf('$$', cursor), open: '$$', close: '$$' },
      { start: source.indexOf('\\[', cursor), open: '\\[', close: '\\]' },
      { start: source.indexOf('\\(', cursor), open: '\\(', close: '\\)' },
      { start: source.indexOf('$', cursor), open: '$', close: '$' },
    ]
      .filter(candidate => candidate.start >= 0)
      .sort((a, b) => a.start - b.start || b.open.length - a.open.length);

    const next = candidates[0];
    if (!next) break;

    const contentStart = next.start + next.open.length;
    const end = source.indexOf(next.close, contentStart);
    if (end < 0) break;

    ranges.push({ start: next.start, end: end + next.close.length });
    cursor = end + next.close.length;
  }

  return ranges;
}

function rangesOverlap(start, end, ranges) {
  return ranges.some(range => start < range.end && end > range.start);
}

function getRenderedHighlightTargets(text, highlights, blockedRanges = []) {
  const source = String(text || '');
  return getNormalizedHighlights(highlights).reduce((targets, highlight) => {
    const matcher = new RegExp(escapeRegExp(highlight), 'gi');
    let hasDomMatch = false;
    let hasBlockedMatch = false;
    let match;

    while ((match = matcher.exec(source)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (rangesOverlap(start, end, blockedRanges)) {
        hasBlockedMatch = true;
      } else {
        hasDomMatch = true;
      }
    }

    if (hasDomMatch) targets.dom.push(highlight);
    if (!hasDomMatch || hasBlockedMatch) targets.css.push(highlight);
    return targets;
  }, { dom: [], css: [] });
}

function getTextOffsetFromPoint(root, clientX, clientY, options = {}) {
  if (!root || typeof document === 'undefined') return null;

  let node = null;
  let offset = 0;

  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(clientX, clientY);
    node = position?.offsetNode || null;
    offset = position?.offset ?? 0;
  } else if (document.caretRangeFromPoint) {
    const range = document.caretRangeFromPoint(clientX, clientY);
    node = range?.startContainer || null;
    offset = range?.startOffset ?? 0;
  }

  if (!node || !root.contains(node)) return null;

  const entries = getTextNodeEntries(root, options);
  const entry = entries.find(item => item.node === node);
  if (!entry) return null;

  const textLength = (node.nodeValue || '').length;
  return entry.start + Math.max(0, Math.min(offset, textLength));
}

function findCssHighlightAtOffset(root, highlights, offset) {
  if (offset === null || offset === undefined || !root) return '';

  const entries = getTextNodeEntries(root, { ignoreMarks: true });
  const source = entries.map(entry => entry.node.nodeValue || '').join('');
  const collapsed = getCollapsedTextMap(source);

  for (const highlight of getNormalizedHighlights(highlights)) {
    const needle = normalizeHighlight(highlight).toLowerCase();
    let normalizedIndex = collapsed.text.indexOf(needle);

    while (normalizedIndex >= 0) {
      const rawStart = collapsed.indexes[normalizedIndex];
      const rawEnd = (collapsed.indexes[normalizedIndex + needle.length - 1] ?? rawStart) + 1;
      if (offset >= rawStart && offset <= rawEnd) return highlight;
      normalizedIndex = collapsed.text.indexOf(needle, normalizedIndex + 1);
    }
  }

  return '';
}

function normalizeMathComparableText(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[−–—]/g, '-')
    .replace(/[·⋅×]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[{}]/g, '')
    .replace(/\[/g, '')
    .replace(/\]/g, '')
    .replace(/\\/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function isComparableMathMatch(containerText, highlightText) {
  const source = normalizeMathComparableText(containerText);
  const target = normalizeMathComparableText(highlightText);
  if (source.length < 2 || target.length < 2) return false;
  if (source.includes(target) || target.includes(source)) return true;

  const compactSource = source.replace(/\//g, '');
  const compactTarget = target.replace(/\//g, '');
  return compactSource.length > 1 &&
    compactTarget.length > 1 &&
    (compactSource.includes(compactTarget) || compactTarget.includes(compactSource));
}

function applyMathContainerHighlights(root, highlights) {
  if (!root) return;
  const cleanHighlights = getNormalizedHighlights(highlights);
  const containers = root.querySelectorAll?.('mjx-container') || [];

  containers.forEach(container => {
    container.classList.remove('practice-math-highlight');
    const shouldHighlight = cleanHighlights.some(highlight => (
      isComparableMathMatch(container.textContent || '', highlight)
    ));
    if (shouldHighlight) {
      container.classList.add('practice-math-highlight');
    }
  });
}

function setCssHighlightRanges(id, root, highlights) {
  applyMathContainerHighlights(root, highlights);
  if (!supportsCssHighlights()) return;
  cssHighlightRanges.set(id, buildCssHighlightRanges(root, highlights));
  refreshCssHighlights();
}

function clearCssHighlightRanges(id) {
  if (!supportsCssHighlights()) return;
  cssHighlightRanges.delete(id);
  refreshCssHighlights();
}

function loadProblemMemory() {
  try { return JSON.parse(localStorage.getItem(PROBLEM_MEMORY_KEY)) || {}; }
  catch { return {}; }
}

function saveProblemMemory(memory) {
  localStorage.setItem(PROBLEM_MEMORY_KEY, JSON.stringify(memory));
}

function loadPracticeAttemptStore() {
  try { return JSON.parse(localStorage.getItem(PRACTICE_ATTEMPTS_KEY)) || {}; }
  catch { return {}; }
}

function savePracticeAttemptStore(store) {
  localStorage.setItem(PRACTICE_ATTEMPTS_KEY, JSON.stringify(store));
}

function getPracticeSessionKey(sourceKey) {
  return String(sourceKey || 'practice');
}

function getPracticeProblemId(problem, index, sourceKey) {
  return String(problem?.id || `${getPracticeSessionKey(sourceKey)}-${index + 1}`);
}

function normalizePracticeProblems(problems, sourceKey) {
  return (problems || []).map((problem, index) => {
    const id = getPracticeProblemId(problem, index, sourceKey);
    return problem?.id === id ? problem : { ...problem, id };
  });
}

function normalizePracticeAttempts(problems, rawAttempts) {
  const next = {};
  for (const problem of problems) {
    const attempt = rawAttempts?.[problem.id];
    if (!attempt || !Number.isInteger(attempt.selectedIndex)) continue;
    if (attempt.selectedIndex < 0 || attempt.selectedIndex > 3) continue;
    next[problem.id] = {
      selectedIndex: attempt.selectedIndex,
      answeredAt: attempt.answeredAt || new Date().toISOString(),
    };
  }
  return next;
}

function loadPracticeAttempts(sourceKey, problems) {
  const store = loadPracticeAttemptStore();
  return normalizePracticeAttempts(problems, store[getPracticeSessionKey(sourceKey)]?.attempts || {});
}

function savePracticeAttempts(sourceKey, attempts) {
  const sessionKey = getPracticeSessionKey(sourceKey);
  const store = loadPracticeAttemptStore();
  if (!Object.keys(attempts || {}).length) {
    delete store[sessionKey];
  } else {
    store[sessionKey] = {
      attempts,
      updatedAt: new Date().toISOString(),
    };
  }
  savePracticeAttemptStore(store);
}

function getResumeQuestionIndex(problems, attempts) {
  let lastAnsweredIndex = -1;
  problems.forEach((problem, index) => {
    if (attempts?.[problem.id]) lastAnsweredIndex = index;
  });
  if (lastAnsweredIndex < 0) return 0;
  return Math.min(lastAnsweredIndex + 1, Math.max(0, problems.length - 1));
}

function getInitialPracticeState(problems, sourceKey) {
  const attempts = loadPracticeAttempts(sourceKey, problems);
  const current = getResumeQuestionIndex(problems, attempts);
  const currentProblem = problems[current];
  return {
    attempts,
    current,
    revealed: Boolean(currentProblem && attempts[currentProblem.id]),
  };
}

function buildCopyPrompt(problemText) {
  return `${COPY_PROMPT_TEXT} ${String(problemText || '').trim()}`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-1000px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    if (!document.execCommand('copy')) {
      throw new Error('Copy command failed.');
    }
  } finally {
    document.body.removeChild(textarea);
  }
}

function makeId() {
  return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function prepareNoteImage(file) {
  const rawSrc = await readFileAsDataUrl(file);

  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, NOTE_IMAGE_MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      resolve({
        id: makeId(),
        name: file.name || 'Pasted image',
        src: canvas.toDataURL('image/jpeg', NOTE_IMAGE_QUALITY),
        createdAt: new Date().toISOString(),
      });
    };
    image.onerror = () => resolve({
      id: makeId(),
      name: file.name || 'Pasted image',
      src: rawSrc,
      createdAt: new Date().toISOString(),
    });
    image.src = rawSrc;
  });
}

function getProblemMemoryKey(problem, sourceKey) {
  return `${sourceKey || 'practice'}::${problem?.id || problem?.question || ''}`;
}

function normalizeHighlight(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderFractions(text, keyPrefix) {
  const parts = [];
  const matcher = /(-?\d+)\s*\/\s*(-?\d+)/g;
  let cursor = 0;
  let match;

  while ((match = matcher.exec(String(text || ''))) !== null) {
    if (match.index > cursor) {
      parts.push(String(text).slice(cursor, match.index));
    }
    parts.push(
      <span className="practice-auto-fraction" key={`${keyPrefix}-fraction-${match.index}`}>
        <span>{match[1]}</span>
        <span>{match[2]}</span>
      </span>,
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < String(text || '').length) {
    parts.push(String(text).slice(cursor));
  }

  return parts.length ? parts : [String(text || '')];
}

function buildHighlightedParts(text, highlights, blockedRanges = []) {
  const source = String(text || '');
  const clean = [...new Set((highlights || []).map(normalizeHighlight).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  if (!clean.length) return [{ text: source, highlighted: false }];

  const matcher = new RegExp(`(${clean.map(escapeRegExp).join('|')})`, 'gi');
  const parts = [];
  let cursor = 0;
  let match;

  while ((match = matcher.exec(source)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (rangesOverlap(start, end, blockedRanges)) continue;

    if (start > cursor) {
      parts.push({ text: source.slice(cursor, start), highlighted: false });
    }
    parts.push({ text: source.slice(start, end), highlighted: true });
    cursor = end;
  }

  if (cursor < source.length) {
    parts.push({ text: source.slice(cursor), highlighted: false });
  }

  return parts.length ? parts : [{ text: source, highlighted: false }];
}

function HighlightedText({
  text,
  highlights,
  canRemoveHighlight = false,
  onRemoveHighlight,
  blockedRanges = [],
  renderInlineFractions = true,
}) {
  const renderPart = (part, keyPrefix) => (
    renderInlineFractions ? renderFractions(part, keyPrefix) : part
  );

  return buildHighlightedParts(text, highlights, blockedRanges).map((part, index) => (
    part.highlighted
      ? (
        <mark
          className="practice-mark"
          key={`${part.text}-${index}`}
          title={canRemoveHighlight ? 'Click to remove highlight' : undefined}
          onMouseDown={canRemoveHighlight ? event => event.preventDefault() : undefined}
          onClick={canRemoveHighlight ? event => {
            event.preventDefault();
            event.stopPropagation();
            onRemoveHighlight?.(part.text);
          } : undefined}
        >
          {renderPart(part.text, `mark-${index}`)}
        </mark>
      )
      : <span key={`${part.text}-${index}`}>{renderPart(part.text, `text-${index}`)}</span>
  ));
}

function getNormalizedHighlights(highlights) {
  return [...new Set((highlights || []).map(normalizeHighlight).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
}

function SmartMathText({
  as: Tag = 'span',
  className,
  text,
  highlights,
  canRemoveHighlight = false,
  onRemoveHighlight,
}) {
  const ref = useRef(null);
  const highlightIdRef = useRef(makeId());
  const renderedText = renderMathNotes(text);
  const mathRanges = useMemo(() => getMathDelimiterRanges(renderedText), [renderedText]);
  const highlightTargets = useMemo(
    () => getRenderedHighlightTargets(renderedText, highlights, mathRanges),
    [renderedText, highlights, mathRanges],
  );
  const domHighlightSignature = highlightTargets.dom.join('\n');
  const cssHighlightSignature = highlightTargets.css.join('\n');
  const cssHighlightsRef = useRef(highlightTargets.css);

  useEffect(() => {
    cssHighlightsRef.current = highlightTargets.css;
  }, [highlightTargets.css]);

  useEffect(() => {
    if (!ref.current) return;

    if (!window.MathJax?.typesetPromise) {
      setCssHighlightRanges(highlightIdRef.current, ref.current, cssHighlightsRef.current);
      return;
    }

    window.MathJax.typesetClear?.([ref.current]);
    window.MathJax.typesetPromise([ref.current])
      .then(() => setCssHighlightRanges(highlightIdRef.current, ref.current, cssHighlightsRef.current))
      .catch(() => {});
  }, [renderedText, domHighlightSignature]);

  useEffect(() => {
    window.requestAnimationFrame(() => {
      setCssHighlightRanges(highlightIdRef.current, ref.current, cssHighlightsRef.current);
    });
  }, [cssHighlightSignature]);

  useEffect(() => (
    () => clearCssHighlightRanges(highlightIdRef.current)
  ), []);

  function handleRemoveCssHighlight(event) {
    if (!canRemoveHighlight || !ref.current || !highlightTargets.css.length) return;

    const mathContainer = event.target.closest?.('mjx-container.practice-math-highlight');
    if (mathContainer && ref.current.contains(mathContainer)) {
      const mathHighlight = highlightTargets.css.find(highlight => (
        isComparableMathMatch(mathContainer.textContent || '', highlight)
      ));
      if (mathHighlight) {
        event.preventDefault();
        event.stopPropagation();
        onRemoveHighlight?.(mathHighlight);
        return;
      }
    }

    const offset = getTextOffsetFromPoint(
      ref.current,
      event.clientX,
      event.clientY,
      { ignoreMarks: true },
    );
    const highlight = findCssHighlightAtOffset(ref.current, highlightTargets.css, offset);
    if (!highlight) return;

    event.preventDefault();
    event.stopPropagation();
    onRemoveHighlight?.(highlight);
  }

  return (
    <Tag
      className={className}
      ref={ref}
      onClick={canRemoveHighlight ? handleRemoveCssHighlight : undefined}
    >
      <HighlightedText
        text={renderedText}
        highlights={highlightTargets.dom}
        canRemoveHighlight={canRemoveHighlight}
        onRemoveHighlight={onRemoveHighlight}
        blockedRanges={mathRanges}
        renderInlineFractions={false}
      />
    </Tag>
  );
}

function PracticeRenderedText({
  as: Tag = 'span',
  className,
  text,
  highlights,
  canRemoveHighlight = false,
  onRemoveHighlight,
}) {
  const rawText = String(text || '');
  const renderedText = renderMathNotes(rawText);
  const shouldRenderMath = renderedText !== rawText;

  if (shouldRenderMath) {
    return (
      <SmartMathText
        as={Tag}
        className={className}
        text={rawText}
        highlights={highlights}
        canRemoveHighlight={canRemoveHighlight}
        onRemoveHighlight={onRemoveHighlight}
      />
    );
  }

  return (
    <Tag className={className}>
      <HighlightedText
        text={rawText}
        highlights={highlights}
        canRemoveHighlight={canRemoveHighlight}
        onRemoveHighlight={onRemoveHighlight}
      />
    </Tag>
  );
}

function formatFeedbackExplanation(text) {
  const source = String(text || '').trim();
  if (!source) return '';

  const formulaMatch = source.match(/\busing\s+(?:the\s+)?([^:.]*formula)\s*:/i);
  if (formulaMatch?.[1]) {
    const formulaName = formulaMatch[1].trim().replace(/\s+/g, ' ');
    return `Formula used: ${formulaName.charAt(0).toUpperCase()}${formulaName.slice(1)}.`;
  }

  const explicitMatch = source.match(/\bformula\s+used\s*:\s*([^\n.]+)/i);
  if (explicitMatch?.[1]) {
    return `Formula used: ${explicitMatch[1].trim()}.`;
  }

  return source;
}

function isNoteSectionHeader(text) {
  const line = String(text || '').trim();
  return !line.includes('\n') && /^[A-Za-z][A-Za-z0-9\s.,'"()/-]{0,80}:\s*$/.test(line);
}

function splitRenderedNoteBlocks(text) {
  const rawBlocks = String(text || '')
    .trim()
    .split(/\n\s*\n+/)
    .map(block => block.trim())
    .filter(Boolean);
  const blocks = [];

  for (let index = 0; index < rawBlocks.length; index += 1) {
    const block = rawBlocks[index];
    const nextBlock = rawBlocks[index + 1];

    if (isNoteSectionHeader(block) && nextBlock) {
      blocks.push(`${block}\n${nextBlock}`);
      index += 1;
      continue;
    }

    blocks.push(block);
  }

  return blocks.length ? blocks : [String(text || '')];
}

function MathNoteEditor({ value, onChange }) {
  const ref = useRef(null);
  const textareaRef = useRef(null);
  const [isEditing, setIsEditing] = useState(!String(value || '').trim());
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  const text = String(value || '');
  const renderedText = renderMathNotes(text);
  const renderedBlocks = splitRenderedNoteBlocks(text);
  const hasText = Boolean(text.trim());

  useEffect(() => {
    if (isEditing || !ref.current || !window.MathJax?.typesetPromise) return;
    window.MathJax.typesetClear?.([ref.current]);
    window.MathJax.typesetPromise([ref.current]).catch(() => {});
  }, [isEditing, renderedText]);

  function insertSymbol(symbol) {
    setIsEditing(true);

    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      const start = textarea?.selectionStart ?? text.length;
      const end = textarea?.selectionEnd ?? text.length;
      const selectedText = text.slice(start, end);
      const template = selectedText && symbol.selection
        ? symbol.selection.replace('{selection}', selectedText)
        : symbol.insert;
      const markerIndex = template.indexOf('|');
      const cleanTemplate = template.replace('|', '');
      const nextValue = `${text.slice(0, start)}${cleanTemplate}${text.slice(end)}`;
      const cursor = start + (markerIndex >= 0 ? markerIndex : cleanTemplate.length);

      onChange(nextValue);

      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(cursor, cursor);
      });
    });
  }

  return (
    <div className="practice-note-editor">
      <div className="practice-symbol-toolbar">
        <button
          type="button"
          className={`practice-symbol-toggle ${symbolsOpen ? 'is-on' : ''}`}
          onMouseDown={event => event.preventDefault()}
          onClick={() => {
            setSymbolsOpen(open => !open);
            setIsEditing(true);
          }}
        >
          Σ Symbols
        </button>
      </div>

      {symbolsOpen && (
        <div className="practice-symbol-grid" onMouseDown={event => event.preventDefault()}>
          {NOTE_SYMBOLS.map(symbol => (
            <button
              type="button"
              key={symbol.title}
              title={symbol.title}
              onClick={() => insertSymbol(symbol)}
            >
              {symbol.label}
            </button>
          ))}
        </div>
      )}

      {(isEditing || !hasText) ? (
      <textarea
        ref={textareaRef}
        className="practice-note-input"
        value={text}
        placeholder="Notes..."
        autoFocus={hasText}
        onChange={event => onChange(event.target.value)}
        onBlur={() => {
          if (text.trim()) setIsEditing(false);
        }}
      />
      ) : (
        <div
          className="practice-note-input practice-note-rendered"
          ref={ref}
          role="button"
          tabIndex={0}
          title="Click to edit notes"
          onClick={() => setIsEditing(true)}
          onKeyDown={event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            setIsEditing(true);
          }}
        >
          <div className="practice-note-block-grid">
            {renderedBlocks.map((block, index) => (
              <div className="practice-note-block" key={`${block}-${index}`}>
                {renderMathNotes(block)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function HighlighterIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M15.04 3.5a1.75 1.75 0 0 1 2.47 0l3 3a1.75 1.75 0 0 1 0 2.47l-9.8 9.8a.75.75 0 0 1-.38.2l-4.5 1a.75.75 0 0 1-.9-.9l1-4.5a.75.75 0 0 1 .2-.38l8.91-8.91Zm1.41 1.06-1.87 1.87 3.99 3.99 1.87-1.87a.25.25 0 0 0 0-.35l-3.64-3.64a.25.25 0 0 0-.35 0ZM13.52 7.49l-6.16 6.16 3.99 3.99 6.16-6.16-3.99-3.99ZM7.33 15.24l-.65 2.91 2.91-.65-2.26-2.26ZM3.75 20h16.5a.75.75 0 0 1 0 1.5H3.75a.75.75 0 0 1 0-1.5Z"/>
    </svg>
  );
}

function ProblemNotesPanel({
  memory,
  highlighterOn,
  onToggleHighlighter,
  onNoteChange,
  onAddImages,
  onRemoveImage,
}) {
  const imageInputRef = useRef(null);
  const images = memory.images || [];

  async function addImageFiles(fileList) {
    const files = Array.from(fileList || []).filter(file => file.type.startsWith('image/'));
    if (!files.length) return;
    const prepared = await prepareNoteImage(files[0]);
    onAddImages([prepared]);
  }

  function handlePaste(event) {
    const files = Array.from(event.clipboardData?.files || []);
    if (!files.some(file => file.type.startsWith('image/'))) return;
    event.preventDefault();
    addImageFiles(files);
  }

  function handleDrop(event) {
    event.preventDefault();
    addImageFiles(event.dataTransfer?.files);
  }

  return (
    <aside className="practice-notes-panel" onPaste={handlePaste} onDrop={handleDrop} onDragOver={event => event.preventDefault()}>
      <div className="practice-notes-head">
        <span>Notes</span>
        <button
          className={`practice-note-action ${highlighterOn ? 'is-on' : ''}`}
          onClick={onToggleHighlighter}
          aria-pressed={highlighterOn}
          title="Highlight pen"
        >
          <HighlighterIcon />
          Pen
        </button>
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={event => {
          addImageFiles(event.target.files);
          event.target.value = '';
        }}
      />

      {images[0] ? (
        <figure className="practice-image-card practice-image-card-main">
          <img src={images[0].src} alt={images[0].name || 'Saved note'} />
          <figcaption>
            <span>{images[0].name || 'Image'}</span>
            <button onClick={() => onRemoveImage(images[0].id)}>Remove</button>
          </figcaption>
        </figure>
      ) : (
        <div className="practice-image-tools">
        <button className="practice-image-add" onClick={() => imageInputRef.current?.click()}>
          Add picture
        </button>
        <span>Paste or drop one picture here</span>
        </div>
      )}

      <MathNoteEditor value={memory.note || ''} onChange={onNoteChange} />
    </aside>
  );
}

function ResultScreen({ problems, attempts, onBack, onSendToMock }) {
  const result = buildResult(problems, attempts);
  const hasPassed = result.scorePercent >= PASSING_SCORE;

  return (
    <div className="result-screen">
      <div className="result-card">
        <span className="result-score">{result.scorePercent}%</span>
        <span className="result-label">
          {hasPassed ? 'Passed!' : 'Keep Reviewing'}
        </span>
        <span className="result-subtitle">
          {result.correct} correct out of {result.total} questions
        </span>
        <div className="result-breakdown">
          <div className="result-stat">
            <strong>{result.correct}</strong>
            <span>Correct</span>
          </div>
          <div className="result-stat">
            <strong>{result.total - result.correct}</strong>
            <span>Wrong</span>
          </div>
          <div className="result-stat">
            <strong>{result.scorePercent}%</strong>
            <span>Score</span>
          </div>
        </div>
      </div>
      <div className="result-actions">
        <button className="result-btn primary" onClick={onSendToMock}>Send to Mock Board</button>
        <button className="result-btn" onClick={onBack}>Back to Schedule</button>
      </div>
    </div>
  );
}

export default function Practice() {
  const { practiceProblems, practicePdfTitle, practiceSourceKey, goSchedule } = useAppStore();
  const { importProblems } = useMockStore();

  return (
    <PracticeSession
      key={practiceSourceKey || 'empty'}
      practiceProblems={practiceProblems}
      practicePdfTitle={practicePdfTitle}
      practiceSourceKey={practiceSourceKey}
      goSchedule={goSchedule}
      importProblems={importProblems}
    />
  );
}

function PracticeSession({
  practiceProblems,
  practicePdfTitle,
  practiceSourceKey,
  goSchedule,
  importProblems,
}) {
  const problems = normalizePracticeProblems(practiceProblems, practiceSourceKey);
  const [initialSession] = useState(() => getInitialPracticeState(problems, practiceSourceKey));
  const [current, setCurrent] = useState(initialSession.current);
  const [attempts, setAttempts] = useState(initialSession.attempts);
  const [revealed, setRevealed] = useState(initialSession.revealed);
  const [done, setDone] = useState(false);
  const [problemMemory, setProblemMemory] = useState(loadProblemMemory);
  const [highlighterOn, setHighlighterOn] = useState(false);
  const [copyPromptCopied, setCopyPromptCopied] = useState(false);
  const [wrongWarningVisible, setWrongWarningVisible] = useState(false);
  const problemAreaRef = useRef(null);
  const copyPromptResetRef = useRef(null);
  const wrongWarningResetRef = useRef(null);
  const total = problems.length;

  const problem = problems[current];
  const quiz = problem ? parseQuiz(problem) : null;
  const attempt = problem ? attempts[problem.id] : null;
  const memoryKey = problem ? getProblemMemoryKey(problem, practiceSourceKey) : '';
  const memory = memoryKey ? problemMemory[memoryKey] || EMPTY_PROBLEM_MEMORY : EMPTY_PROBLEM_MEMORY;
  const highlights = memory.highlights || [];

  const pct = total ? Math.round((Object.keys(attempts).length / total) * 100) : 0;
  const canGoPrevious = current > 0;

  useEffect(() => (
    () => {
      if (copyPromptResetRef.current) {
        clearTimeout(copyPromptResetRef.current);
        copyPromptResetRef.current = null;
      }
      if (wrongWarningResetRef.current) {
        clearTimeout(wrongWarningResetRef.current);
        wrongWarningResetRef.current = null;
      }
    }
  ), []);

  function updateProblemMemory(partial) {
    if (!memoryKey) return;
    setProblemMemory(prev => {
      const currentMemory = prev[memoryKey] || EMPTY_PROBLEM_MEMORY;
      const nextMemory = {
        note: partial.note ?? currentMemory.note ?? '',
        highlights: partial.highlights ?? currentMemory.highlights ?? [],
        images: (partial.images ?? currentMemory.images ?? []).slice(0, 1),
      };
      const next = { ...prev };
      if (!nextMemory.note.trim() && nextMemory.highlights.length === 0 && nextMemory.images.length === 0) {
        delete next[memoryKey];
      } else {
        next[memoryKey] = nextMemory;
      }
      saveProblemMemory(next);
      return next;
    });
  }

  function resetWrongWarning() {
    if (wrongWarningResetRef.current) {
      clearTimeout(wrongWarningResetRef.current);
      wrongWarningResetRef.current = null;
    }
    setWrongWarningVisible(false);
  }

  function showWrongWarning() {
    setWrongWarningVisible(true);
    if (wrongWarningResetRef.current) clearTimeout(wrongWarningResetRef.current);
    wrongWarningResetRef.current = setTimeout(() => {
      setWrongWarningVisible(false);
      wrongWarningResetRef.current = null;
    }, 2200);
  }

  function resetCopyPromptButton() {
    if (copyPromptResetRef.current) {
      clearTimeout(copyPromptResetRef.current);
      copyPromptResetRef.current = null;
    }
    setCopyPromptCopied(false);
  }

  function goToQuestion(index) {
    const nextIndex = Math.max(0, Math.min(total - 1, index));
    const nextProblem = problems[nextIndex];
    resetCopyPromptButton();
    resetWrongWarning();
    setCurrent(nextIndex);
    setRevealed(Boolean(nextProblem && attempts[nextProblem.id]));
  }

  function toggleHighlight(text) {
    const highlight = normalizeHighlight(text);
    if (!highlight) return;
    const existingIndex = highlights.findIndex(item => normalizeHighlight(item).toLowerCase() === highlight.toLowerCase());
    if (existingIndex >= 0) {
      updateProblemMemory({ highlights: highlights.filter((_, index) => index !== existingIndex) });
      return;
    }
    updateProblemMemory({ highlights: [...highlights, highlight] });
  }

  function removeHighlight(text) {
    const highlight = normalizeHighlight(text);
    if (!highlight) return;
    const nextHighlights = highlights.filter(item => normalizeHighlight(item).toLowerCase() !== highlight.toLowerCase());
    if (nextHighlights.length !== highlights.length) {
      updateProblemMemory({ highlights: nextHighlights });
    }
  }

  function addImages(images) {
    if (!images.length) return;
    updateProblemMemory({ images: images.slice(0, 1) });
  }

  function removeImage(imageId) {
    updateProblemMemory({
      images: (memory.images || []).filter(image => image.id !== imageId),
    });
  }

  function captureSelectionHighlight() {
    if (!highlighterOn) return;
    const selection = window.getSelection?.();
    const text = selection?.toString() || '';
    if (!normalizeHighlight(text)) return;
    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;
    const problemArea = problemAreaRef.current;
    if (!problemArea || !anchorNode || !focusNode) return;
    if (!problemArea.contains(anchorNode) || !problemArea.contains(focusNode)) return;
    toggleHighlight(text);
    selection.removeAllRanges();
  }

  function answer(selectedIndex) {
    if (!problem || attempt) return;
    const next = { ...attempts, [problem.id]: { selectedIndex, answeredAt: new Date().toISOString() } };
    setAttempts(next);
    savePracticeAttempts(practiceSourceKey, next);
    if (selectedIndex !== quiz.correctIndex) showWrongWarning();
    else resetWrongWarning();
    setRevealed(true);
    emitSfx(selectedIndex === quiz.correctIndex ? 'correct' : 'wrong');
  }

  async function handleCopyPrompt() {
    if (!problem) return;

    try {
      await copyTextToClipboard(buildCopyPrompt(problem.question));
      setCopyPromptCopied(true);
      if (copyPromptResetRef.current) clearTimeout(copyPromptResetRef.current);
      copyPromptResetRef.current = setTimeout(() => {
        setCopyPromptCopied(false);
        copyPromptResetRef.current = null;
      }, 1400);
    } catch (error) {
      console.error('Could not copy prompt.', error);
    }
  }

  function next() {
    if (current < total - 1) {
      goToQuestion(current + 1);
    } else {
      setDone(true);
    }
  }

  function previous() {
    if (!canGoPrevious) return;
    goToQuestion(current - 1);
  }

  function sendToMock() {
    const normed = problems.map((p, i) => ({
      ...p,
      id: p.id || `${practiceSourceKey}-${i}`,
      category: p.category || 'GenEd',
    }));
    importProblems(normed);
    emitSfx('success');
    alert(`${normed.length} questions added to the Mock Board!`);
    goSchedule();
  }

  if (!total) {
    return (
      <div className="practice-screen">
        <header className="practice-header">
          <BackBtn onClick={goSchedule} />
          <span className="practice-title">Practice</span>
        </header>
        <div className="practice-body">
          <p className="practice-empty-copy">
            No questions found. Import a JSON file for this PDF.
          </p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="practice-screen">
        <header className="practice-header">
          <BackBtn onClick={goSchedule} />
          <span className="practice-title">{practicePdfTitle}</span>
        </header>
        <ResultScreen
          problems={problems}
          attempts={attempts}
          onBack={goSchedule}
          onSendToMock={sendToMock}
        />
      </div>
    );
  }

  if (!quiz || !quiz.isQuiz) {
    return (
      <div className="practice-screen">
        <header className="practice-header">
          <BackBtn onClick={goSchedule} />
          <span className="practice-title">{practicePdfTitle}</span>
          <span className="practice-count">{current + 1} / {total}</span>
        </header>
        <div className="practice-body practice-body-with-notes">
          <ProblemNotesPanel
            key={memoryKey}
            memory={memory}
            highlighterOn={highlighterOn}
            onToggleHighlighter={() => setHighlighterOn(value => !value)}
            onNoteChange={note => updateProblemMemory({ note })}
            onAddImages={addImages}
            onRemoveImage={removeImage}
          />
          <div
            className={`practice-question-column ${highlighterOn ? 'is-highlighting' : ''}`}
            ref={problemAreaRef}
            onMouseUp={captureSelectionHighlight}
          >
            <p className="practice-empty-copy">
              Problem {current + 1} has invalid format. Skipping...
            </p>
            <div className="practice-nav-row">
              <button className="practice-nav-btn" onClick={previous} disabled={!canGoPrevious}>
                Previous
              </button>
              <button className="practice-nav-btn is-primary" onClick={next}>
                {current < total - 1 ? 'Next' : 'Results'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="practice-screen">
      <header className="practice-header">
        <BackBtn onClick={goSchedule} />
        <span className="practice-title">{practicePdfTitle}</span>
        <span className="practice-count">{current + 1} / {total}</span>
      </header>

      <div className="practice-progress-bar-wrap">
        <div className="practice-progress-bar" style={{ width: `${pct}%` }} />
      </div>

      {wrongWarningVisible && (
        <div className="practice-wrong-warning" role="alert">
          {WRONG_ANSWER_MESSAGE}
        </div>
      )}

      <div className="practice-body practice-body-with-notes">
        <ProblemNotesPanel
          key={memoryKey}
          memory={memory}
          highlighterOn={highlighterOn}
          onToggleHighlighter={() => setHighlighterOn(value => !value)}
          onNoteChange={note => updateProblemMemory({ note })}
          onAddImages={addImages}
          onRemoveImage={removeImage}
        />

        <div
          className={`practice-question-column ${highlighterOn ? 'is-highlighting' : ''}`}
          ref={problemAreaRef}
          onMouseUp={captureSelectionHighlight}
        >
          <div className="question-card" key={problem.id}>
            <div className="question-card-header">
              <span className="question-num">Question {current + 1} of {total}</span>
              <button
                type="button"
                className={`practice-copy-prompt ${copyPromptCopied ? 'is-copied' : ''}`}
                onClick={handleCopyPrompt}
              >
                {copyPromptCopied ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
            <PracticeRenderedText
              as="p"
              className="question-text"
              text={problem.question}
              highlights={highlights}
              canRemoveHighlight={highlighterOn}
              onRemoveHighlight={removeHighlight}
            />
          </div>

          <div className="choices-list">
            {quiz.choices.map((choice, i) => {
              let cls = '';
              if (attempt) {
                if (i === quiz.correctIndex) cls = 'is-correct';
                else if (i === attempt.selectedIndex) cls = 'is-wrong';
                else cls = 'is-muted';
              }
              return (
                <button
                  key={i}
                  className={`choice-btn ${cls}`}
                  onClick={() => answer(i)}
                  disabled={!!attempt}
                >
                  <span className="choice-letter">{choiceLetter(i)}</span>
                  <PracticeRenderedText
                    className="choice-text"
                    text={choice}
                    highlights={highlights}
                    canRemoveHighlight={highlighterOn}
                    onRemoveHighlight={removeHighlight}
                  />
                </button>
              );
            })}
          </div>

          {revealed && attempt && (
            <div className={`answer-feedback ${attempt.selectedIndex === quiz.correctIndex ? 'is-correct' : 'is-wrong'}`}>
              <span className="feedback-label">
                {attempt.selectedIndex === quiz.correctIndex ? 'Correct' : `Answer: ${choiceLetter(quiz.correctIndex)}`}
              </span>
              {quiz.explanation && (
                <PracticeRenderedText
                  as="p"
                  className="feedback-text"
                  text={formatFeedbackExplanation(quiz.explanation)}
                />
              )}
            </div>
          )}

          <div className="practice-nav-row">
            <button className="practice-nav-btn" onClick={previous} disabled={!canGoPrevious}>
              Previous
            </button>
            <button className="practice-nav-btn is-primary" onClick={next}>
              {current < total - 1 ? 'Next' : 'Results'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
