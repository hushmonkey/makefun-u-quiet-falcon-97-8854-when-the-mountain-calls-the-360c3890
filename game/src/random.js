// Seeded random number generator (Mulberry32) with helpers
export function createRandom(seed) {
  let state = seed >>> 0;
  const rand = {
    next() {
      state += 0x6D2B79F5;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), 1 | z);
      z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(max) {
      return Math.floor(rand.next() * max);
    },
    nextRange(min, max) {
      return min + rand.nextInt(max - min + 1);
    },
    shuffle(array) {
      const arr = array.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = rand.nextInt(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    choose(array) {
      return array[rand.nextInt(array.length)];
    },
  };
  return rand;
}

/** Fold any string seed into a 32-bit integer seed. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}