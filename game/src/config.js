// When the Mountain Calls - Game Configuration
export const FIELD = { width: 80, height: 45 }; // Terminal grid size

export const SCREEN = {
  TITLE: 'title',
  PLAY: 'play',
  PAUSED: 'paused',
  OVER: 'over',
  VICTORY: 'victory',
  INVENTORY: 'inventory',
  ENCOUNTER: 'encounter',
  RETURN: 'return',
};

export const REGIONS = 9;
export const MAX_FLOOR = 5;

export const TILE = {
  WALL: '#',
  FLOOR: '.',
  DOOR: '+',
  STAIRS_DOWN: '>',
  STAIRS_UP: '<',
  PLAYER: '@',
  ENEMY: 'E',
  ITEM: '*',
  CHEST: 'C',
  ALTAR: 'A',
  SIGN: '?',
  FOG: '░',
};

export const COLORS = {
  bg: '#0a0a0f',
  wall: '#3a3f4a',
  floor: '#1a1f2e',
  player: '#4fc3f7',
  enemy: '#e5534b',
  item: '#f2c94c',
  chest: '#ce93d8',
  altar: '#81c784',
  sign: '#fff176',
  text: '#eef1f5',
  muted: '#8b93a3',
  panel: '#151a24',
  panelBorder: '#2a3040',
  hp: '#ef5350',
  mp: '#64b5f6',
  gear: '#ffb74d',
  quest: '#ba68c8',
  danger: '#ff8a65',
  safe: '#81c784',
};

export const REGION_NAMES = [
  'Foothills', 'Whispering Pines', 'Echo Caves', 'Sunken Ruins',
  'Crystal Vein', 'Windward Pass', 'Ashen Wastes', 'Frostpeak', 'Summit Shrine'
];

export const REGION_THEMES = [
  { wall: '#4a453a', floor: '#2a2720', accent: '#d4a574' }, // Foothills - sandy
  { wall: '#3a4a3a', floor: '#202a20', accent: '#74d474' }, // Pines - green
  { wall: '#4a3a4a', floor: '#2a202a', accent: '#d474d4' }, // Caves - purple
  { wall: '#3a3a4a', floor: '#20202a', accent: '#7474d4' }, // Ruins - blue
  { wall: '#3a4a4a', floor: '#202a2a', accent: '#74d4d4' }, // Crystal - cyan
  { wall: '#4a4a3a', floor: '#2a2a20', accent: '#d4d474' }, // Pass - yellow
  { wall: '#4a3a3a', floor: '#2a2020', accent: '#d47474' }, // Wastes - red
  { wall: '#3a4a4a', floor: '#202a2a', accent: '#74b4d4' }, // Frostpeak - ice blue
  { wall: '#4a4a4a', floor: '#2a2a2a', accent: '#f4f4f4' }, // Summit - white
];

export const ENEMY_TYPES = [
  { name: 'Goblin', hp: 8, atk: 3, def: 1, xp: 5, glyph: 'g', color: '#81c784', desc: 'A scrappy ambusher.' },
  { name: 'Wolf', hp: 10, atk: 4, def: 1, xp: 7, glyph: 'w', color: '#a1887f', desc: 'Fast and hungry.' },
  { name: 'Skeleton', hp: 12, atk: 5, def: 2, xp: 10, glyph: 's', color: '#e0e0e0', desc: 'Ancient bones animated.' },
  { name: 'Orc', hp: 18, atk: 7, def: 3, xp: 18, glyph: 'O', color: '#a5d6a7', desc: 'Brute strength.' },
  { name: 'Wraith', hp: 15, atk: 6, def: 2, xp: 20, glyph: 'W', color: '#b39ddb', desc: 'Phasing through walls.' },
  { name: 'Troll', hp: 30, atk: 9, def: 4, xp: 35, glyph: 'T', color: '#66bb6a', desc: 'Regenerates each turn.' },
  { name: 'Golem', hp: 40, atk: 11, def: 6, xp: 50, glyph: 'G', color: '#90a4ae', desc: 'Stone skin, heavy blows.' },
  { name: 'Dragonkin', hp: 35, atk: 13, def: 5, xp: 60, glyph: 'D', color: '#ef5350', desc: 'Breathes fire.' },
  { name: 'Avatar', hp: 50, atk: 16, def: 7, xp: 100, glyph: '☠', color: '#f06292', desc: 'The mountain\'s champion.' },
];

export const ITEM_TYPES = [
  { name: 'Health Potion', type: 'consumable', effect: 'heal', value: 15, glyph: '!', color: '#ef5350', desc: 'Restores 15 HP.' },
  { name: 'Mana Potion', type: 'consumable', effect: 'mana', value: 10, glyph: '!', color: '#64b5f6', desc: 'Restores 10 MP.' },
  { name: 'Iron Sword', type: 'weapon', slot: 'weapon', atk: 5, glyph: '/', color: '#b0bec5', desc: '+5 Attack.' },
  { name: 'Steel Sword', type: 'weapon', slot: 'weapon', atk: 9, glyph: '/', color: '#eceff1', desc: '+9 Attack.' },
  { name: 'Runeblade', type: 'weapon', slot: 'weapon', atk: 14, glyph: '/', color: '#ba68c8', desc: '+14 Attack, magic.' },
  { name: 'Leather Armor', type: 'armor', slot: 'armor', def: 3, glyph: '[', color: '#a1887f', desc: '+3 Defense.' },
  { name: 'Chainmail', type: 'armor', slot: 'armor', def: 6, glyph: '[', color: '#b0bec5', desc: '+6 Defense.' },
  { name: 'Plate Armor', type: 'armor', slot: 'armor', def: 10, glyph: '[', color: '#eceff1', desc: '+10 Defense.' },
  { name: 'Amulet of Vitality', type: 'accessory', slot: 'accessory', hp: 10, glyph: '"', color: '#f2c94c', desc: '+10 Max HP.' },
  { name: 'Ring of Power', type: 'accessory', slot: 'accessory', atk: 3, glyph: '=', color: '#ffb74d', desc: '+3 Attack.' },
  { name: 'Cloak of Shadows', type: 'accessory', slot: 'accessory', def: 3, glyph: '}', color: '#78909c', desc: '+3 Defense, stealth.' },
];

export const QUESTS = [
  { id: 'relic', name: 'The Heartstone', desc: 'Retrieve the Heartstone from the Summit Shrine.', clue: 'The path splits at region 5; the upper road bears the old sigil.' },
  { id: 'tome', name: 'The Lost Tome', desc: 'Find the Tome of Winds in the Crystal Vein.', clue: 'Blue crystals glow where the tome rests, past the third turning.' },
  { id: 'crown', name: 'The Old Crown', desc: 'Claim the Crown of the First King in the Sunken Ruins.', clue: 'Water reflects the crown\'s gleam in the deepest chamber.' },
];

export const GEAR_SLOTS = ['weapon', 'armor', 'accessory'];

export const CLUES = [
  'The mountain remembers those who climb with purpose.',
  'Old paths fade; new ones are made by the bold.',
  'At the crossroads, the wind sings the true way.',
  'What goes up changed may not come down the same.',
  'The summit watches. The roots remember.',
];

export const CREDITS = [
  'When the Mountain Calls',
  'ASCII Roguelike for make.fun',
  '',
  'Design & Code: Original work',
  'Inspired by: Rogue, Brogue, Caves of Qud',
  'Font: JetBrains Mono (Google Fonts)',
  'Colors: Material Design palette',
  '',
  'Built for "When the Mountain Calls" competition',
  'Harness: program/v1',
];

export const BEST_KEY = 'mountain-calls.best';
export const SEED_KEY = 'mountain-calls.seed';