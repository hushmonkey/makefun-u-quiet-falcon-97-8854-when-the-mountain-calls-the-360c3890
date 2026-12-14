// Screenshot staging for dossier: stages three scenes (start, play, end) using real game logic

import { createRandom } from './random.js';
import { generateRegions, isWalkable } from './regions.js';
import { generateQuest } from './quest.js';
import { generateGearPlacement, getGearAt, addGear, getGearName, getGearDesc } from './gear.js';
import { MAX_HP, START_HP, REGIONS, MAP_W, MAP_H, TILES, SCREEN_TITLE, SCREEN_PLAY, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_WIN, DIRS, REGION_NAMES, QUEST_DESC } from './config.js';

/** Simulate a game to a specific scene for screenshots */
export function stageShot(name, state) {
  const seed = state.seed;

  if (name === 'start') {
    // Start scene: at the entrance, near the cairn clue
    state.log = [`Seed: ${seed}. The mountain calls...`, 'Found the cairn. Press E to read the true clue.'];
    state.quest.trueClueFound = true;
    state.log.push(`Clue revealed: ${state.quest.clueText}`);
    return;
  }

  if (name === 'play') {
    // Play scene: mid-pass, encounter with gear visible
    // Simulate walking to region 3-4 and having an encounter
    const rand = createRandom(seed + 0xABCDEF);
    const { regions, grid, regionIdGrid } = generateRegions(seed);
    const quest = generateQuest(seed);
    const gearPlacements = generateGearPlacement(seed, regions);

    // Simulate a path through regions 0-3
    let x = regions[0].cells.find(c => grid[c.y][c.x] === TILES.entrance).x;
    let y = regions[0].cells.find(c => grid[c.y][c.x] === TILES.entrance).y;

    // Walk toward region 3
    for (let step = 0; step < 30; step++) {
      const currentRegion = getRegionAt(regionIdGrid, x, y);
      if (currentRegion >= 3) break;

      // Move generally upward
      const dirs = DIRS.slice();
      rand.shuffle(dirs);
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (isWalkable(grid, nx, ny)) {
          x = nx;
          y = ny;
          break;
        }
      }
    }

    // Set up encounter
    const encounter = getEncounter(quest, Math.min(3, REGIONS - 2), rand);
    if (encounter) {
      state.encounter = encounter;
      state.encounterChoice = 0;
    }

    // Add some gear
    const gear1 = getGearAt(gearPlacements, 1);
    const gear2 = getGearAt(gearPlacements, 2);
    if (gear1) addGear(state.gear, gear1);
    if (gear2) addGear(state.gear, gear2);

    state.log = [
      `Seed: ${seed}. Region ${Math.min(3, REGIONS - 2) + 1} — ${REGION_NAMES[Math.min(3, REGIONS - 2)]}.`,
      `Quest: ${QUEST_DESC[quest.type]}`,
      `Gear: ${state.gear.map(g => getGearName(g)).join(', ')}`,
      encounter ? `Encounter: ${encounter.text}` : 'The pass is quiet.',
    ];
    state.player.x = x;
    state.player.y = y;
    state.currentRegion = Math.min(3, REGIONS - 2);
    return;
  }

  if (name === 'end') {
    // End scene: victory at the objective
    state.victory = true;
    state.screen = SCREEN_WIN;
    state.quest.completed = true;
    state.log = [
      `Seed: ${seed}. Quest complete! ${QUEST_DESC[state.quest.type]}.`,
      `Turns: ${state.turnCount || 84}`,
      `Gear carried home: ${state.gear.length > 0 ? state.gear.map(g => getGearName(g)).join(', ') : 'None'}`,
      'The pass changed on your return: paths shifted, new fissures opened.',
      'The mountain awakens where you walked.',
    ];
    return;
  }
}

/** Get region at position (helper) */
function getRegionAt(regionIdGrid, x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return -1;
  return regionIdGrid[y][x];
}