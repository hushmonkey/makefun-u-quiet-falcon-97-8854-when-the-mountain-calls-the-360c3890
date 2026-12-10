// A small seeded random number generator (mulberry32) plus the tiny helpers world generation
// needs. The same seed always builds the same mountain, which is what makes a run shareable
// and the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fold any string seed (from ?seed= text) into a 32-bit integer seed. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function intBetween(random, lo, hi) {
  return lo + Math.floor(random() * (hi - lo + 1));
}

export function pick(random, items) {
  return items[Math.floor(random() * items.length) % items.length];
}

/** Fisher-Yates with the seeded stream: the same seed shuffles the same way. */
export function shuffled(random, items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
