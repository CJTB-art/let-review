export function normalizeTopics(value) {
  const raw = Array.isArray(value) ? value : (value ? [value] : []);
  const seen = new Set();

  return raw
    .map(topic => String(topic).trim())
    .filter(Boolean)
    .filter(topic => {
      const key = topic.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function getAssignmentTopics(assignment) {
  if (!assignment) return [];
  return normalizeTopics(
    Array.isArray(assignment.topics) ? assignment.topics : assignment.topic
  );
}

export function formatTopicSummary(assignment, emptyText = 'No topic set') {
  const topics = getAssignmentTopics(assignment);
  return topics.length ? topics.join(', ') : emptyText;
}
