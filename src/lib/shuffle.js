/**
 * Simple seeded PRNG (mulberry32).
 * Same seed → same sequence, so the shuffle is stable all day.
 */
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dayToSeed(dayKey) {
  // e.g. "2026-09-20" → integer
  return Number(dayKey.replace(/-/g, '')) || 20260920;
}

/**
 * Returns a shuffled copy of `arr` using today's date as seed.
 * Same array + same day → same order every call.
 */
export function dailyShuffle(arr, dayKey) {
  const rand = mulberry32(dayToSeed(dayKey));
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
