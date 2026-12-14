// Region generation: 9 connected regions forming a mountain pass

import { createRandom } from './random.js';
import { REGIONS, MIN_REGION_SIZE, MAX_REGION_SIZE, MAP_W, MAP_H, REGION_NAMES, TILES, DIRS } from './config.js';

/** Generate the mountain pass with 9 connected regions */
export function generateRegions(seed) {
  const rand = createRandom(seed);
  const regions = [];
  const grid = new Array(MAP_H).fill(null).map(() => new Array(MAP_W).fill(0));
  const regionIdGrid = new Array(MAP_H).fill(null).map(() => new Array(MAP_W).fill(-1));
  const connections = new Map();

  // Start from bottom-center (entrance)
  const startX = Math.floor(MAP_W / 2);
  const startY = MAP_H - 2;

  // Generate 9 regions using a directed random walk
  let currentX = startX;
  let currentY = startY;
  let currentRegionId = 0;

  for (let r = 0; r < REGIONS; r++) {
    const size = rand.nextRange(MIN_REGION_SIZE, MAX_REGION_SIZE);
    const region = {
      id: r,
      name: REGION_NAMES[r],
      cells: [],
      center: { x: currentX, y: currentY },
      connections: [],
      isEntrance: r === 0,
      isExit: r === REGIONS - 1,
    };

    // Grow region from current position
    const queue = [{ x: currentX, y: currentY }];
    const visited = new Set();
    let grown = 0;

    while (queue.length > 0 && grown < size) {
      const { x, y } = queue.shift();
      const key = `${x},${y}`;
      if (visited.has(key)) continue;
      if (x < 1 || x >= MAP_W - 1 || y < 1 || y >= MAP_H - 1) continue;
      if (grid[y][x] !== 0) continue;

      visited.add(key);
      grid[y][x] = TILES.floor;
      regionIdGrid[y][x] = r;
      region.cells.push({ x, y });
      grown++;

      // Add neighbors to queue with some randomness
      const dirs = DIRS.slice();
      rand.shuffle(dirs);
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 1 && nx < MAP_W - 1 && ny >= 1 && ny < MAP_H - 1 && grid[ny][nx] === 0) {
          if (rand.next() < 0.7) queue.push({ x: nx, y: ny });
        }
      }
    }

    // Find next region start position (at edge of current region)
    if (r < REGIONS - 1) {
      const edgeCells = region.cells.filter(c => {
        for (const [dx, dy] of DIRS) {
          const nx = c.x + dx;
          const ny = c.y + dy;
          if (nx >= 0 && nx < MAP_W && ny >= 0 && ny < MAP_H && grid[ny][nx] === 0) return true;
        }
        return false;
      });

      if (edgeCells.length > 0) {
        const next = rand.choose(edgeCells);
        currentX = next.x;
        currentY = next.y;
        // Move further in a generally upward direction
        currentY -= rand.nextRange(2, 4);
        currentX += rand.nextRange(-2, 2);
        currentX = Math.max(5, Math.min(MAP_W - 6, currentX));
        currentY = Math.max(5, Math.min(MAP_H - 6, currentY));
      }
    }

    regions.push(region);
  }

  // Connect regions with paths
  for (let r = 0; r < REGIONS - 1; r++) {
    const regionA = regions[r];
    const regionB = regions[r + 1];
    connectRegions(grid, regionIdGrid, regionA, regionB, rand);
    regionA.connections.push(r + 1);
    regionB.connections.push(r);
    connections.set(`${r}-${r+1}`, true);
  }

  // Add some cross-connections for complexity
  for (let r = 0; r < REGIONS - 2; r++) {
    if (rand.next() < 0.3) {
      const regionA = regions[r];
      const regionB = regions[r + 2];
      connectRegions(grid, regionIdGrid, regionA, regionB, rand);
      regionA.connections.push(r + 2);
      regionB.connections.push(r);
      connections.set(`${r}-${r+2}`, true);
    }
  }

  // Place entrance and exit
  const entranceRegion = regions[0];
  const exitRegion = regions[REGIONS - 1];

  // Entrance at bottom of first region
  const entranceCell = entranceRegion.cells.find(c => c.y === Math.max(...entranceRegion.cells.map(cc => cc.y)));
  if (entranceCell) {
    grid[entranceCell.y][entranceCell.x] = TILES.entrance;
  }

  // Exit at top of last region
  const exitCell = exitRegion.cells.find(c => c.y === Math.min(...exitRegion.cells.map(cc => cc.y)));
  if (exitCell) {
    grid[exitCell.y][exitCell.x] = TILES.exit;
  }

  return { regions, grid, regionIdGrid, connections };
}

/** Connect two regions with a path */
function connectRegions(grid, regionIdGrid, regionA, regionB, rand) {
  // Find closest cells between regions
  let bestDist = Infinity;
  let bestA = null;
  let bestB = null;

  for (const ca of regionA.cells) {
    for (const cb of regionB.cells) {
      const dist = Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestA = ca;
        bestB = cb;
      }
    }
  }

  if (!bestA || !bestB) return;

  // Carve path from A to B
  let x = bestA.x;
  let y = bestA.y;
  const targetX = bestB.x;
  const targetY = bestB.y;

  while (x !== targetX || y !== targetY) {
    const dx = Math.sign(targetX - x);
    const dy = Math.sign(targetY - y);

    // Prefer moving toward target, with some randomness
    if (rand.next() < 0.7) {
      if (dx !== 0) x += dx;
      else if (dy !== 0) y += dy;
    } else {
      if (dy !== 0) y += dy;
      else if (dx !== 0) x += dx;
    }

    if (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H) {
      if (grid[y][x] === 0 || grid[y][x] === TILES.wall) {
        grid[y][x] = TILES.path;
      }
    }
  }
}

/** Get region at position */
export function getRegionAt(regionIdGrid, x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return -1;
  return regionIdGrid[y][x];
}

/** Check if position is walkable */
export function isWalkable(grid, x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return false;
  const tile = grid[y][x];
  return tile === TILES.floor || tile === TILES.path || tile === TILES.entrance || tile === TILES.exit;
}