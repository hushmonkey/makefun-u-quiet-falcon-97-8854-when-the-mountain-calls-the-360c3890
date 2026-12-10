// Every tuning number, glyph and colour in one place. The canvas is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The tile map drawn for the current region: 16 by 11 tiles, 40 px cells, origin at (28, 96). */
export const MAP = { width: 16, height: 11, cell: 40, ox: 28, oy: 96 };

export const SIDE = { x: 700, width: 552 };

export const PLAYER = { maxHp: 12 };

/** The one quest each seed sets, chosen by seed % 3. questGear is the gear that gates its danger. */
export const QUESTS = [
  { id: 'relic', title: "Recover the Sun Relic", goalVerb: 'take the Sun Relic', questGear: 'crampons' },
  { id: 'curse', title: 'Break the Hollow Curse', goalVerb: 'break the curse stone', questGear: 'lantern' },
  { id: 'beast', title: 'Drive Out the Beast', goalVerb: 'drive out the Beast', questGear: 'axe' },
];

/** Gear found in the pass. weapon adds strike damage; boots/crampons cancel a hazard; the lantern lights a dark region. */
export const GEAR = {
  axe:      { name: 'Iron Axe',      glyph: 'A', weapon: 3, desc: 'Strikes hit +3. Chops the fallen pine at the den.' },
  spear:    { name: 'Long Spear',    glyph: 'S', weapon: 2, firstStrike: 2, desc: 'Strikes hit +2, +2 more on your first blow.' },
  boots:    { name: 'Rain Boots',    glyph: 'B', desc: 'River tiles stop hurting you.' },
  crampons: { name: 'Crampons',      glyph: 'C', desc: 'Scree stops hurting you. The relic shrine needs these.' },
  lantern:  { name: 'Storm Lantern', glyph: 'L', desc: 'Lights the dark hollow. The curse stone needs this light.' },
  flare:    { name: 'Signal Flare',  glyph: 'F', desc: 'One use: scares wolves and ravens in an encounter.' },
  rope:     { name: 'Climbing Rope', glyph: 'R', desc: 'Side-stepping in an encounter never fails.' },
};
export const GEAR_ORDER = ['axe', 'spear', 'boots', 'crampons', 'lantern', 'flare', 'rope'];

/** Ordinary dangers of the pass, plus the Beast that guards one quest. */
export const MONSTERS = {
  wolf:  { name: 'Pass Wolf', glyph: 'w', hp: 6,  dmg: 2, intent: 'lunges' },
  raven: { name: 'Scree Raven', glyph: 'r', hp: 4, dmg: 1, intent: 'dart-dives' },
  yak:   { name: 'Stone Yak', glyph: 'y', hp: 11, dmg: 3, intent: 'charges' },
  beast: { name: 'The Beast', glyph: 'B', hp: 18, dmg: 4, intent: 'mauls' },
};

export const REGION_NAMES = [
  'Emberfoot', 'Pine Hollow', 'Mirror Ford',
  'Scree Stairs', 'Lantern Bog', 'Raven Roost',
  'High Shelf', 'The Hollow', 'Summit Den',
];

export const PALETTE = {
  backdrop: '#0d1117',
  panel: '#171e28',
  panelLine: '#2e3a4a',
  text: '#e8eef4',
  muted: '#8fa3b8',
  dim: '#54657a',
  floor: '#93a7b8',
  path: '#d8c493',
  tree: '#5fce7a',
  blossom: '#f2a7c3',
  rock: '#7d8ea3',
  river: '#5cb8f5',
  scree: '#c9a86a',
  exit: '#ffd75e',
  gear: '#ffb84d',
  clue: '#6ee7e0',
  goal: '#ff7ad9',
  start: '#9be15d',
  player: '#ffffff',
  hpGood: '#7bd88a',
  hpBad: '#f26d6d',
  wolf: '#e8b4b8',
  raven: '#b8c7e8',
  yak: '#d8b48a',
  beast: '#ff8a5e',
  accent: '#ffd75e',
};

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'mountain-calls.best';

/** Art credit, shown in the game itself where its screenshots can show it (title, sidebar foot). */
export const ART_CREDIT = 'Glyphs & monster portraits: original ASCII by the author, CC0. No itch.io pack used.';
