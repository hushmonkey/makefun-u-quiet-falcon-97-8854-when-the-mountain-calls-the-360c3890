// Seeded pseudo-random number generator (Mulberry32)
export function createRandom(seed = Date.now()) {
  let s = seed >>> 0;
  return {
    next: () => {
      s += 0x6D2B79F5;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int: (min, max) => Math.floor(this.next() * (max - min + 1)) + min,
    float: () => this.next(),
    bool: (p = 0.5) => this.next() < p,
    pick: (arr) => arr[Math.floor(this.next() * arr.length)],
    shuffle: (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    getSeed: () => s,
  };
}