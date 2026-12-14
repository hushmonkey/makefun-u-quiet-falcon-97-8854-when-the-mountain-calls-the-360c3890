// Gear system

import { GEAR_TYPES, GEAR_DESC } from './config.js';

/** All available gear */
export const ALL_GEAR = Object.freeze([
  { id: 'lantern', name: 'Lantern', desc: GEAR_DESC.lantern, glyph: '◇' },
  { id: 'rope', name: 'Climbing Rope', desc: GEAR_DESC.rope, glyph: '◇' },
  { id: 'boots', name: 'Iron Boots', desc: GEAR_DESC.boots, glyph: '◇' },
  { id: 'cloak', name: 'Shadow Cloak', desc: GEAR_DESC.cloak, glyph: '◇' },
  { id: 'pickaxe', name: 'Mining Pick', desc: GEAR_DESC.pickaxe, glyph: '◇' },
  { id: 'compass', name: 'True Compass', desc: GEAR_DESC.compass, glyph: '◇' },
]);

/** Generate gear placement for regions */
export function generateGearPlacement(seed, regions) {
  const rand = createRandom(seed + 0x12345678);
  const placements = new Map(); // regionId -> gearId

  // Place 3-4 gear pieces across regions 1-7 (not entrance/exit)
  const gearCount = rand.nextRange(3, 4);
  const availableRegions = regions.slice(1, -1); // Exclude first and last
  const shuffled = rand.shuffle(availableRegions);
  const gearPool = rand.shuffle(ALL_GEAR.map(g => g.id));

  for (let i = 0; i < gearCount && i < shuffled.length; i++) {
    placements.set(shuffled[i].id, gearPool[i]);
  }

  return placements;
}

/** Get gear at region */
export function getGearAt(placements, regionId) {
  return placements.get(regionId) || null;
}

/** Check if player has gear */
export function hasGear(gear, gearId) {
  return gear.includes(gearId);
}

/** Add gear to player inventory */
export function addGear(gear, gearId) {
  if (!gear.includes(gearId)) {
    gear.push(gearId);
    return true;
  }
  return false;
}

/** Get gear description */
export function getGearDesc(gearId) {
  const gear = ALL_GEAR.find(g => g.id === gearId);
  return gear ? gear.desc : '';
}

/** Get gear name */
export function getGearName(gearId) {
  const gear = ALL_GEAR.find(g => g.id === gearId);
  return gear ? gear.name : gearId;
}

/** Create seeded random for gear */
function createRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state += 0x6D2B79F5;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), 1 | z);
      z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(max) { return Math.floor(this.next() * max); },
    nextRange(min, max) { return min + this.nextInt(max - min + 1); },
    shuffle(array) {
      const arr = array.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = this.nextInt(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    choose(array) { return array[this.nextInt(array.length)]; },
  };
}