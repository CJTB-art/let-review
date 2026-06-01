import { create } from 'zustand';
import { localDayKey } from '../lib/dateUtils';
import { getAssignmentTopics, normalizeTopics } from '../lib/topicUtils';

const STORAGE_KEYS = {
  assignments: 'let-schedule-assignments-v2',
  done:        'let-schedule-done-v2',
  topicDone:   'let-schedule-topic-done-v1',
  notes:       'let-schedule-notes-v2',
  pdfs:        'let-schedule-pdfs-v2',
};

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}
function completedTopicsFromState(state, dayKey, topics) {
  const explicit = state.topicDone[dayKey];
  if (!explicit && state.done.has(dayKey)) return topics;
  return normalizeTopics(explicit || []).filter(topic => topics.includes(topic));
}
function syncDayDone(done, dayKey, topics, completedTopics) {
  if (topics.length > 0 && topics.every(topic => completedTopics.includes(topic))) {
    done.add(dayKey);
  } else {
    done.delete(dayKey);
  }
}

/**
 * assignments: { [dayKey]: { category: string, topics: string[] } }
 * done:        Set<dayKey>  (stored as array)
 * topicDone:   { [dayKey]: string[] }
 * notes:       { [dayKey]: string }
 * pdfs:        { [dayKey]: string[] }  — array of pdf paths
 */
export const useScheduleStore = create((set, get) => ({
  assignments: load(STORAGE_KEYS.assignments, {}),
  done:        new Set(load(STORAGE_KEYS.done, [])),
  topicDone:   load(STORAGE_KEYS.topicDone, {}),
  notes:       load(STORAGE_KEYS.notes, {}),
  pdfs:        load(STORAGE_KEYS.pdfs, {}),

  selectedDay: localDayKey(),
  monthKey:    localDayKey().slice(0, 7),

  setSelectedDay(dayKey) {
    set({ selectedDay: dayKey, monthKey: dayKey.slice(0, 7) });
  },
  setMonthKey(mk) { set({ monthKey: mk }); },

  setAssignment(dayKey, category, topics = []) {
    const normalizedTopics = normalizeTopics(topics);
    const next = { ...get().assignments };
    const nextTopicDone = { ...get().topicDone };
    const nextDone = new Set(get().done);

    if (!category) {
      delete next[dayKey];
      delete nextTopicDone[dayKey];
      nextDone.delete(dayKey);
    } else {
      const completedTopics = normalizeTopics(nextTopicDone[dayKey] || [])
        .filter(topic => normalizedTopics.includes(topic));
      next[dayKey] = { category, topics: normalizedTopics };
      if (completedTopics.length) nextTopicDone[dayKey] = completedTopics;
      else delete nextTopicDone[dayKey];
      syncDayDone(nextDone, dayKey, normalizedTopics, completedTopics);
    }

    save(STORAGE_KEYS.assignments, next);
    save(STORAGE_KEYS.topicDone, nextTopicDone);
    save(STORAGE_KEYS.done, [...nextDone]);
    set({ assignments: next, topicDone: nextTopicDone, done: nextDone });
  },

  setTopics(dayKey, topics) {
    const cur = get().assignments[dayKey] || {};
    const normalizedTopics = normalizeTopics(topics);
    const completedTopics = completedTopicsFromState(get(), dayKey, getAssignmentTopics(cur))
      .filter(topic => normalizedTopics.includes(topic));
    const nextTopicDone = { ...get().topicDone };
    const nextDone = new Set(get().done);
    const next = {
      ...get().assignments,
      [dayKey]: { ...cur, topics: normalizedTopics },
    };
    delete next[dayKey].topic;
    if (completedTopics.length) nextTopicDone[dayKey] = completedTopics;
    else delete nextTopicDone[dayKey];
    syncDayDone(nextDone, dayKey, normalizedTopics, completedTopics);
    save(STORAGE_KEYS.assignments, next);
    save(STORAGE_KEYS.topicDone, nextTopicDone);
    save(STORAGE_KEYS.done, [...nextDone]);
    set({ assignments: next, topicDone: nextTopicDone, done: nextDone });
  },

  addTopic(dayKey, topic) {
    const cur = get().assignments[dayKey] || {};
    const topics = normalizeTopics([...getAssignmentTopics(cur), topic]);
    const completedTopics = completedTopicsFromState(get(), dayKey, getAssignmentTopics(cur))
      .filter(t => topics.includes(t));
    const nextTopicDone = { ...get().topicDone };
    const nextDone = new Set(get().done);
    const next = { ...get().assignments, [dayKey]: { ...cur, topics } };
    delete next[dayKey].topic;
    if (completedTopics.length) nextTopicDone[dayKey] = completedTopics;
    else delete nextTopicDone[dayKey];
    syncDayDone(nextDone, dayKey, topics, completedTopics);
    save(STORAGE_KEYS.assignments, next);
    save(STORAGE_KEYS.topicDone, nextTopicDone);
    save(STORAGE_KEYS.done, [...nextDone]);
    set({ assignments: next, topicDone: nextTopicDone, done: nextDone });
  },

  removeTopic(dayKey, topicToRemove) {
    const cur = get().assignments[dayKey] || {};
    const topics = getAssignmentTopics(cur).filter(topic => topic !== topicToRemove);
    const completedTopics = completedTopicsFromState(get(), dayKey, getAssignmentTopics(cur))
      .filter(topic => topics.includes(topic));
    const nextTopicDone = { ...get().topicDone };
    const nextDone = new Set(get().done);
    const next = { ...get().assignments, [dayKey]: { ...cur, topics } };
    delete next[dayKey].topic;
    if (completedTopics.length) nextTopicDone[dayKey] = completedTopics;
    else delete nextTopicDone[dayKey];
    syncDayDone(nextDone, dayKey, topics, completedTopics);
    save(STORAGE_KEYS.assignments, next);
    save(STORAGE_KEYS.topicDone, nextTopicDone);
    save(STORAGE_KEYS.done, [...nextDone]);
    set({ assignments: next, topicDone: nextTopicDone, done: nextDone });
  },

  toggleTopicDone(dayKey, topic) {
    const assignment = get().assignments[dayKey] || {};
    const topics = getAssignmentTopics(assignment);
    const completedTopics = completedTopicsFromState(get(), dayKey, topics);
    const nextCompleted = completedTopics.includes(topic)
      ? completedTopics.filter(t => t !== topic)
      : normalizeTopics([...completedTopics, topic]).filter(t => topics.includes(t));
    const nextTopicDone = { ...get().topicDone };
    const nextDone = new Set(get().done);

    if (nextCompleted.length) nextTopicDone[dayKey] = nextCompleted;
    else delete nextTopicDone[dayKey];
    syncDayDone(nextDone, dayKey, topics, nextCompleted);

    save(STORAGE_KEYS.topicDone, nextTopicDone);
    save(STORAGE_KEYS.done, [...nextDone]);
    set({ topicDone: nextTopicDone, done: nextDone });
  },

  isTopicDone(dayKey, topic) {
    const topics = getAssignmentTopics(get().assignments[dayKey]);
    return completedTopicsFromState(get(), dayKey, topics).includes(topic);
  },

  isDayDone(dayKey) {
    const topics = getAssignmentTopics(get().assignments[dayKey]);
    const completedTopics = completedTopicsFromState(get(), dayKey, topics);
    return topics.length > 0 && topics.every(topic => completedTopics.includes(topic));
  },

  setNote(dayKey, text) {
    const next = { ...get().notes };
    if (text.trim()) next[dayKey] = text;
    else delete next[dayKey];
    save(STORAGE_KEYS.notes, next);
    set({ notes: next });
  },

  addPdf(dayKey, pdfPath) {
    const cur = get().pdfs[dayKey] || [];
    if (cur.includes(pdfPath)) return;
    const next = { ...get().pdfs, [dayKey]: [...cur, pdfPath] };
    save(STORAGE_KEYS.pdfs, next);
    set({ pdfs: next });
  },

  removePdf(dayKey, pdfPath) {
    const cur = get().pdfs[dayKey] || [];
    const next = { ...get().pdfs, [dayKey]: cur.filter(p => p !== pdfPath) };
    save(STORAGE_KEYS.pdfs, next);
    set({ pdfs: next });
  },
}));
