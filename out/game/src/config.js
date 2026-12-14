// Game configuration constants

/** Canvas and rendering */
export const CELL_W = 12;
export const CELL_H = 20;
export const MAP_W = 80;
export const MAP_H = 40;
export const HUD_H = 6;

/** Game rules */
export const MAX_HP = 10;
export const START_HP = 10;
export const REGIONS = 9;
export const MIN_REGION_SIZE = 8;
export const MAX_REGION_SIZE = 15;

/** Quest types */
export const QUEST_TYPES = Object.freeze(['relic', 'curse', 'beast']);

/** Gear types */
export const GEAR_TYPES = Object.freeze(['lantern', 'rope', 'boots', 'cloak', 'pickaxe', 'compass']);

/** Encounter choices */
export const ENCOUNTER_CHOICES = Object.freeze(['fight', 'flee', 'parley', 'sneak']);

/** Screens */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ENCOUNTER = 'encounter';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Directions */
export const DIRS = Object.freeze([
  [-1, -1], [0, -1], [1, -1],
  [-1,  0],         [1,  0],
  [-1,  1], [0,  1], [1,  1],
]);

/** Tile characters */
export const TILES = Object.freeze({
  wall: '#',
  floor: '.',
  path: '≈',
  player: '@',
  gear: '◇',
  clue: '?',
  objective: '★',
  beast: '▲',
  cursed: '☠',
  relic: '◈',
  entrance: '◀',
  exit: '▶',
  changed: '~',
  danger: '⚡',
  safe: '☐',
});

/** Region names */
export const REGION_NAMES = Object.freeze([
  'Foothills', 'Whispering Pines', 'Echo Ridge', 'Frost Cleft',
  'Shadow Gulch', 'Stone Heart', 'Veiled Summit', 'Ancient Pass', 'Mountain Crown'
]);

/** Quest descriptions */
export const QUEST_DESC = Object.freeze({
  relic: 'Recover the Star Relic',
  curse: 'Break the Ancient Curse',
  beast: 'Drive Out the Mountain Beast',
});

/** Gear descriptions */
export const GEAR_DESC = Object.freeze({
  lantern: 'Lantern — reveals hidden paths',
  rope: 'Climbing Rope — cross vertical shafts',
  boots: 'Iron Boots — traverse unstable ground',
  cloak: 'Shadow Cloak — evade beast awareness',
  pickaxe: 'Mining Pick — break through walls',
  compass: 'True Compass — never lose your way',
});

/** Encounter templates */
export const ENCOUNTERS = Object.freeze({
  relic: Object.freeze([
    { text: 'A glimmering shard blocks your path. The air hums with power.', danger: 3, clueHint: 'The relic pulses toward the summit.' },
    { text: 'Ancient wards flare as you approach the relic\'s resting place.', danger: 4, clueHint: 'Wards weaken where the curse took hold.' },
  ]),
  curse: Object.freeze([
    { text: 'The ground bleeds shadow. A cursed sigil pulses beneath your feet.', danger: 4, clueHint: 'The curse originates from the beast\'s lair.' },
    { text: 'Whispers rise from cracked stone. The curse fights to remain.', danger: 3, clueHint: 'Three anchors bind the curse to this pass.' },
  ]),
  beast: Object.freeze([
    { text: 'A massive shape shifts in the darkness. The beast stirs.', danger: 5, clueHint: 'The beast fears the lantern\'s true light.' },
    { text: 'Clawed prints lead deeper. The beast hunts even now.', danger: 4, clueHint: 'Its den lies where the pass folds back on itself.' },
  ]),
});

/** Backtrack changes */
export const BACKTRACK_CHANGES = Object.freeze([
  'The path you came from has collapsed. A new fissure opens elsewhere.',
  'Stones have shifted. What was wall is now passage.',
  'The air grows colder. Frost patterns trace new routes.',
  'Echoes return distorted. The pass remembers your passing.',
  'Veins of crystal glow where you stepped. The mountain awakens.',
]);