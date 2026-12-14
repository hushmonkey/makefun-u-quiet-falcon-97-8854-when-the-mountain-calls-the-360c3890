// Core game world state and logic

import { createRandom } from './random.js';
import { generateRegions, getRegionAt, isWalkable } from './regions.js';
import { generateQuest, getEncounter, resolveEncounter, checkQuestComplete, getBacktrackChange } from './quest.js';
import { generateGearPlacement, getGearAt, addGear, getGearName, getGearDesc } from './gear.js';
import { MAX_HP, START_HP, REGIONS, MAP_W, MAP_H, TILES, SCREEN_TITLE, SCREEN_PLAY, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_WIN, DIRS, REGION_NAMES, QUEST_DESC } from './config.js';

/** Create initial game state */
export function createWorld(rand, seed) {
  const { regions, grid, regionIdGrid, connections } = generateRegions(seed);
  const quest = generateQuest(seed);
  const gearPlacements = generateGearPlacement(seed, regions);

  // Find starting position (entrance region)
  const entranceRegion = regions[0];
  const startCell = entranceRegion.cells.find(c => grid[c.y][c.x] === TILES.entrance) ||
                     entranceRegion.cells[Math.floor(entranceRegion.cells.length / 2)];

  const state = {
    seed,
    rand: createRandom(seed),
    regions,
    grid,
    regionIdGrid,
    connections,
    quest,
    gearPlacements,
    gear: [],
    player: {
      x: startCell.x,
      y: startCell.y,
      region: 0,
      hp: START_HP,
      maxHp: MAX_HP,
    },
    currentRegion: 0,
    visitedRegions: new Set([0]),
    backtrackHistory: [], // {regionId, gridSnapshot}
    screen: SCREEN_TITLE,
    encounter: null,
    encounterChoice: 0,
    log: ['Welcome to the Mountain Pass. Press any key to begin.'],
    gameOver: false,
    victory: false,
    turnCount: 0,
    lastRegionChange: 0,
  };

  // Initialize backtrack history with initial grid
  state.backtrackHistory[0] = cloneGrid(grid);

  return state;
}

/** Deep clone grid */
function cloneGrid(grid) {
  return grid.map(row => row.slice());
}

/** Reset world to initial state */
export function resetWorld(state) {
  const seed = state.seed;
  const { regions, grid, regionIdGrid, connections } = generateRegions(seed);
  const quest = generateQuest(seed);
  const gearPlacements = generateGearPlacement(seed, regions);

  const entranceRegion = regions[0];
  const startCell = entranceRegion.cells.find(c => grid[c.y][c.x] === TILES.entrance) ||
                     entranceRegion.cells[Math.floor(entranceRegion.cells.length / 2)];

  state.regions = regions;
  state.grid = grid;
  state.regionIdGrid = regionIdGrid;
  state.connections = connections;
  state.quest = quest;
  state.gearPlacements = gearPlacements;
  state.gear = [];
  state.player.x = startCell.x;
  state.player.y = startCell.y;
  state.player.region = 0;
  state.player.hp = START_HP;
  state.currentRegion = 0;
  state.visitedRegions = new Set([0]);
  state.backtrackHistory = [cloneGrid(grid)];
  state.screen = SCREEN_PLAY;
  state.encounter = null;
  state.encounterChoice = 0;
  state.log = [`Seed: ${seed}. The mountain calls...`];
  state.gameOver = false;
  state.victory = false;
  state.turnCount = 0;
  state.lastRegionChange = 0;

  return state;
}

/** Step the world */
export function stepWorld(state, inputDir, isTitleScreen) {
  if (state.screen === SCREEN_TITLE) return { events: 0 };
  if (state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) return { events: 0 };

  if (state.screen === SCREEN_ENCOUNTER) {
    return handleEncounterInput(state, inputDir);
  }

  // Movement
  let moved = false;
  if (inputDir !== 0) {
    const [dx, dy] = DIRS[inputDir - 1];
    const newX = state.player.x + dx;
    const newY = state.player.y + dy;

    if (isWalkable(state.grid, newX, newY)) {
      state.player.x = newX;
      state.player.y = newY;
      moved = true;
      state.turnCount++;

      // Check region change
      const newRegion = getRegionAt(state.regionIdGrid, newX, newY);
      if (newRegion !== state.currentRegion && newRegion >= 0) {
        handleRegionChange(state, newRegion);
      }

      // Check for gear
      const gear = getGearAt(state.gearPlacements, state.currentRegion);
      if (gear && !state.gear.includes(gear)) {
        addGear(state.gear, gear);
        state.log.push(`Found: ${getGearName(gear)}! ${getGearDesc(gear)}`);
      }

      // Check for objective
      if (state.currentRegion === state.quest.objectiveRegion) {
        const tile = state.grid[state.player.y][state.player.x];
        if (tile === TILES.objective || tile === TILES.relic || tile === TILES.cursed || tile === TILES.beast) {
          if (checkQuestComplete(state.quest, state.currentRegion, true)) {
            state.victory = true;
            state.screen = SCREEN_WIN;
            state.log.push(`Quest complete! ${QUEST_DESC[state.quest.type]}.`);
            return { events: 1 }; // EVENT_WIN
          }
        }
      }

      // Random encounter check
      if (moved && state.rand.next() < 0.15 && state.currentRegion !== state.quest.objectiveRegion) {
        const encounter = getEncounter(state.quest, state.currentRegion, state.rand);
        if (encounter) {
          state.encounter = encounter;
          state.screen = SCREEN_ENCOUNTER;
          state.encounterChoice = 0;
          state.log.push(`Encounter: ${encounter.text}`);
          return { events: 2 }; // EVENT_ENCOUNTER
        }
      }
    }
  }

  return { events: 0 };
}

/** Handle region change */
function handleRegionChange(state, newRegion) {
  const oldRegion = state.currentRegion;
  state.currentRegion = newRegion;
  state.player.region = newRegion;
  state.visitedRegions.add(newRegion);
  state.lastRegionChange = state.turnCount;

  // Check if backtracking
  const isBacktrack = state.visitedRegions.has(newRegion) && newRegion < oldRegion;
  if (isBacktrack) {
    // Apply backtrack change
    applyBacktrackChange(state);
    state.log.push(getBacktrackChange(state.rand));
  }

  state.log.push(`Entered ${REGION_NAMES[newRegion]}.`);
}

/** Apply backtrack change - modify the pass */
function applyBacktrackChange(state) {
  const rand = state.rand;
  const grid = state.grid;
  const changes = rand.nextRange(2, 5);

  for (let i = 0; i < changes; i++) {
    const x = rand.nextRange(5, MAP_W - 6);
    const y = rand.nextRange(5, MAP_H - 6);
    const tile = grid[y][x];

    if (tile === TILES.wall && rand.next() < 0.5) {
      grid[y][x] = TILES.changed;
    } else if (tile === TILES.floor && rand.next() < 0.3) {
      grid[y][x] = TILES.changed;
    } else if (tile === TILES.path && rand.next() < 0.2) {
      grid[y][x] = TILES.wall;
    }
  }

  // Store new grid snapshot for this region
  state.backtrackHistory[state.currentRegion] = cloneGrid(grid);
}

/** Handle encounter input */
function handleEncounterInput(state, inputDir) {
  const choices = ['fight', 'flee', 'parley', 'sneak'];

  if (inputDir === 0) return { events: 0 }; // Wait doesn't change choice

  // Map directions to choices: up/down for choice selection
  if (inputDir === 2) { // Up
    state.encounterChoice = (state.encounterChoice - 1 + choices.length) % choices.length;
  } else if (inputDir === 8) { // Down
    state.encounterChoice = (state.encounterChoice + 1) % choices.length;
  } else if (inputDir === 5) { // Center/confirm
    const choice = choices[state.encounterChoice];
    const result = resolveEncounter(state.encounter, choice, state.gear, state.rand);

    state.log.push(`> ${choice.toUpperCase()}: ${result.message}`);
    state.player.hp -= result.damage;

    if (result.clueRevealed && !state.quest.trueClueFound) {
      state.quest.trueClueFound = true;
      state.log.push(`Clue revealed: ${state.encounter.clueHint}`);
    }

    if (state.player.hp <= 0) {
      state.gameOver = true;
      state.screen = SCREEN_OVER;
      state.log.push('Your journey ends here. The mountain claims another.');
      return { events: 4 }; // EVENT_DEATH
    }

    if (state.encounter.isFinal) {
      if (result.success) {
        state.victory = true;
        state.screen = SCREEN_WIN;
        state.quest.completed = true;
        state.log.push(`Victory! ${QUEST_DESC[state.quest.type]}.`);
        return { events: 1 }; // EVENT_WIN
      } else {
        state.log.push('The challenge proves too great. You must retreat.');
        state.screen = SCREEN_PLAY;
        state.encounter = null;
      }
    } else {
      state.screen = SCREEN_PLAY;
      state.encounter = null;
    }

    return { events: 0 };
  }

  return { events: 0 };
}

/** Get encounter for current region (for rendering) */
export function getCurrentEncounter(state) {
  return state.encounter;
}