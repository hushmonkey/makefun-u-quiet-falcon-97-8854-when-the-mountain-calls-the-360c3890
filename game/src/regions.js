// Region/Map Generation for When the Mountain Calls
import { createRandom } from './random.js';
import { FIELD, REGIONS, MAX_FLOOR, TILE, REGION_NAMES, REGION_THEMES } from './config.js';

const MAP_W = FIELD.width;
const MAP_H = FIELD.height;

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Generate a complete mountain map with 9 regions, each with multiple floors */
export function generateMountain(seed) {
  const rand = createRandom(seed);
  const mountain = {
    seed,
    regions: [],
    currentRegion: 0,
    currentFloor: 0,
    playerStart: { x: 0, y: 0 },
    summitPos: { x: 0, y: 0 },
  };

  // Generate 9 regions vertically stacked
  for (let r = 0; r < REGIONS; r++) {
    const region = generateRegion(r, rand, mountain);
    mountain.regions.push(region);
  }

  // Connect regions with stairs
  for (let r = 0; r < REGIONS - 1; r++) {
    connectRegions(mountain.regions[r], mountain.regions[r + 1], rand);
  }

  // Set player start at entrance of region 0
  const entrance = findTile(mountain.regions[0].map, TILE.STAIRS_DOWN);
  if (entrance) {
    mountain.playerStart = { x: entrance.x, y: entrance.y, region: 0, floor: 0 };
  }

  // Set summit at region 8, floor 0 (top floor)
  const summit = findTile(mountain.regions[REGIONS - 1].floors[0].map, TILE.STAIRS_UP);
  if (summit) {
    mountain.summitPos = { x: summit.x, y: summit.y, region: REGIONS - 1, floor: 0 };
  }

  return mountain;
}

/** Generate a single region with multiple floors */
function generateRegion(regionIndex, rand, mountain) {
  const floors = [];
  const floorCount = regionIndex === REGIONS - 1 ? 1 : rand.int(2, MAX_FLOOR);
  const theme = REGION_THEMES[regionIndex];

  for (let f = 0; f < floorCount; f++) {
    const map = generateFloorMap(regionIndex, f, floorCount, rand, theme);
    const entities = populateFloor(map, regionIndex, f, rand, mountain);
    floors.push({ map, entities, theme, floorIndex: f, regionIndex });
  }

  return {
    index: regionIndex,
    name: REGION_NAMES[regionIndex],
    floors,
    floorCount,
    theme,
    visited: false,
    cleared: false,
  };
}

/** Generate a single floor map using cellular automata */
function generateFloorMap(regionIndex, floorIndex, totalFloors, rand, theme) {
  const map = new Array(MAP_H).fill(null).map(() => new Array(MAP_W).fill(TILE.WALL));

  // Initial random fill
  const fillProb = 0.45;
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      map[y][x] = rand.float() < fillProb ? TILE.FLOOR : TILE.WALL;
    }
  }

  // Cellular automata smoothing
  for (let iter = 0; iter < 4; iter++) {
    const newMap = map.map(row => [...row]);
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        let walls = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (map[y + dy][x + dx] === TILE.WALL) walls++;
          }
        }
        newMap[y][x] = walls >= 5 ? TILE.WALL : TILE.FLOOR;
      }
    }
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        map[y][x] = newMap[y][x];
      }
    }
  }

  // Ensure connectivity - find largest connected component
  const visited = new Array(MAP_H).fill(null).map(() => new Array(MAP_W).fill(false));
  let largestComponent = [];
  let largestSize = 0;

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === TILE.FLOOR && !visited[y][x]) {
        const component = floodFill(map, visited, x, y);
        if (component.length > largestSize) {
          largestSize = component.length;
          largestComponent = component;
        }
      }
    }
  }

  // Keep only largest component, fill rest with walls
  const keep = new Set(largestComponent.map(({ x, y }) => `${x},${y}`));
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (!keep.has(`${x},${y}`)) {
        map[y][x] = TILE.WALL;
      }
    }
  }

  // Place stairs
  if (floorIndex === 0 && regionIndex > 0) {
    // Stairs up from previous region
    const pos = findRandomFloor(map, rand);
    if (pos) map[pos.y][pos.x] = TILE.STAIRS_UP;
  }
  if (floorIndex === totalFloors - 1 && regionIndex < REGIONS - 1) {
    // Stairs down to next region
    const pos = findRandomFloor(map, rand, { avoid: largestComponent[0] });
    if (pos) map[pos.y][pos.x] = TILE.STAIRS_DOWN;
  }
  if (regionIndex === REGIONS - 1 && floorIndex === 0) {
    // Summit altar
    const pos = findRandomFloor(map, rand, { avoid: largestComponent[0] });
    if (pos) map[pos.y][pos.x] = TILE.ALTAR;
  }
  if (regionIndex === 0 && floorIndex === 0) {
    // Entrance
    const pos = findRandomFloor(map, rand, { preferEdge: 'bottom' });
    if (pos) map[pos.y][pos.x] = TILE.STAIRS_DOWN;
  }

  return map;
}

function floodFill(map, visited, startX, startY) {
  const component = [];
  const queue = [[startX, startY]];
  visited[startY][startX] = true;

  while (queue.length > 0) {
    const [x, y] = queue.pop();
    component.push({ x, y });
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && nx < MAP_W - 1 && ny > 0 && ny < MAP_H - 1 &&
          map[ny][nx] === TILE.FLOOR && !visited[ny][nx]) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }
  return component;
}

function findRandomFloor(map, rand, options = {}) {
  const floors = [];
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === TILE.FLOOR) {
        if (options.avoid && x === options.avoid.x && y === options.avoid.y) continue;
        if (options.preferEdge === 'bottom' && y < MAP_H * 0.7) continue;
        floors.push({ x, y });
      }
    }
  }
  return floors.length > 0 ? rand.pick(floors) : null;
}

function findTile(map, tile) {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (map[y][x] === tile) return { x, y };
    }
  }
  return null;
}

/** Populate floor with enemies, items, chests, signs */
function populateFloor(map, regionIndex, floorIndex, rand, mountain) {
  const entities = [];
  const floorCount = mountain.regions[regionIndex]?.floorCount || 3;
  const depth = regionIndex * 3 + floorIndex;
  const dangerLevel = Math.min(8, Math.floor(depth / 1.5));

  // Count floor tiles
  let floorTiles = 0;
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === TILE.FLOOR) floorTiles++;
    }
  }

  // Enemies
  const enemyCount = Math.max(1, Math.floor(floorTiles / 200) + dangerLevel);
  for (let i = 0; i < enemyCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      const enemyType = pickEnemyType(rand, dangerLevel);
      entities.push({
        type: 'enemy',
        ...enemyType,
        x: pos.x,
        y: pos.y,
        hp: enemyType.hp,
        maxHp: enemyType.hp,
        id: `enemy_${regionIndex}_${floorIndex}_${i}`,
      });
      map[pos.y][pos.x] = TILE.ENEMY;
    }
  }

  // Items
  const itemCount = Math.max(1, Math.floor(floorTiles / 300) + 1);
  for (let i = 0; i < itemCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      const itemType = pickItemType(rand, depth);
      entities.push({
        type: 'item',
        ...itemType,
        x: pos.x,
        y: pos.y,
        id: `item_${regionIndex}_${floorIndex}_${i}`,
      });
      map[pos.y][pos.x] = TILE.ITEM;
    }
  }

  // Chests (rarer)
  const chestCount = rand.bool(0.3) ? 1 : 0;
  for (let i = 0; i < chestCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      entities.push({
        type: 'chest',
        x: pos.x,
        y: pos.y,
        loot: generateChestLoot(rand, depth),
        opened: false,
        id: `chest_${regionIndex}_${floorIndex}_${i}`,
      });
      map[pos.y][pos.x] = TILE.CHEST;
    }
  }

  // Signs with clues
  const signCount = rand.bool(0.4) ? 1 : 0;
  for (let i = 0; i < signCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      entities.push({
        type: 'sign',
        x: pos.x,
        y: pos.y,
        text: rand.pick([
          'The mountain remembers those who climb with purpose.',
          'Old paths fade; new ones are made by the bold.',
          'At the crossroads, the wind sings the true way.',
          'What goes up changed may not come down the same.',
          'The summit watches. The roots remember.',
          `Region ${regionIndex + 1}: ${REGION_NAMES[regionIndex]}.`,
          'Beware the guardians of the deep.',
          'Rest at the altar; the mountain heals the faithful.',
        ]),
        read: false,
        id: `sign_${regionIndex}_${floorIndex}_${i}`,
      });
      map[pos.y][pos.x] = TILE.SIGN;
    }
  }

  return entities;
}

function pickEnemyType(rand, dangerLevel) {
  const { ENEMY_TYPES } = require('./config.js');
  const available = ENEMY_TYPES.filter((_, i) => i <= dangerLevel);
  return rand.pick(available);
}

function pickItemType(rand, depth) {
  const { ITEM_TYPES } = require('./config.js');
  // Higher depth = better items
  const available = ITEM_TYPES.filter((item, i) => {
    if (item.type === 'weapon') return i <= Math.min(2, depth);
    if (item.type === 'armor') return i <= Math.min(2, depth);
    if (item.type === 'accessory') return i <= Math.min(2, depth);
    return true; // consumables always available
  });
  return rand.pick(available);
}

function generateChestLoot(rand, depth) {
  const loot = [];
  const count = rand.int(1, 3);
  for (let i = 0; i < count; i++) {
    loot.push(pickItemType(rand, depth + 2));
  }
  return loot;
}

/** Connect two adjacent regions via stairs */
function connectRegions(regionA, regionB, rand) {
  // Stairs already placed in generateFloorMap
  // This function could add extra connections
}

/** Get region data at position */
export function getRegionAt(mountain, regionIdx, floorIdx) {
  if (regionIdx < 0 || regionIdx >= mountain.regions.length) return null;
  const region = mountain.regions[regionIdx];
  if (floorIdx < 0 || floorIdx >= region.floors.length) return null;
  return region.floors[floorIdx];
}