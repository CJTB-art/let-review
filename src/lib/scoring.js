import { PASSING_SCORE } from './constants';

export function scorePercent(correct, total) {
  if (!total) return 0;
  return Math.round((correct / total) * 100);
}

export function passed(percent) {
  return percent >= PASSING_SCORE;
}

/**
 * Summarise attempts for a list of problems.
 * attempts: { [problemId]: { selectedIndex, answeredAt } }
 */
export function summariseAttempts(problems, attempts) {
  let total = 0, answered = 0, correct = 0;

  for (const p of problems) {
    const quiz = parseQuiz(p);
    if (!quiz.isQuiz) continue;
    total++;
    const att = attempts?.[p.id];
    if (!att) continue;
    answered++;
    if (Number(att.selectedIndex) === quiz.correctIndex) correct++;
  }

  return {
    total,
    answered,
    correct,
    unanswered: total - answered,
    scorePercent: scorePercent(correct, answered),
    completionPercent: scorePercent(answered, total),
    passed: passed(scorePercent(correct, answered)),
  };
}

/** Parse the notes JSON on a problem into quiz shape */
export function parseQuiz(problem) {
  try {
    const parsed = JSON.parse(problem?.notes || '');
    const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
    const isQuiz = choices.length === 4 && choices.every(Boolean);
    return {
      choices,
      correctIndex: Number.isInteger(parsed.correctIndex) ? parsed.correctIndex : 0,
      explanation: String(parsed.explanation || '').trim(),
      isQuiz,
    };
  } catch {
    return { choices: [], correctIndex: 0, explanation: '', isQuiz: false };
  }
}

export function choiceLetter(i) {
  return String.fromCharCode(65 + i);
}

/** Build a result summary object for the result screen */
export function buildResult(problems, attempts) {
  const s = summariseAttempts(problems, attempts);
  const passMark = passed(s.scorePercent);

  const categoryMap = {};
  for (const p of problems) {
    const quiz = parseQuiz(p);
    if (!quiz.isQuiz) continue;
    const cat = p.category || 'General';
    if (!categoryMap[cat]) categoryMap[cat] = { total: 0, correct: 0 };
    categoryMap[cat].total++;
    const att = attempts?.[p.id];
    if (att && Number(att.selectedIndex) === quiz.correctIndex) {
      categoryMap[cat].correct++;
    }
  }

  return {
    ...s,
    passMark,
    categories: Object.entries(categoryMap).map(([cat, v]) => ({
      cat,
      correct: v.correct,
      total: v.total,
      pct: scorePercent(v.correct, v.total),
    })),
  };
}
