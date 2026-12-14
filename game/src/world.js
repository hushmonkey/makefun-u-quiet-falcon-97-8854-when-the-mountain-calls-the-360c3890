// Game World State and Logic
import { createRandom } from './random.js';
import { generateMountain, getRegionAt } from './regions.js';
import { FIELD, SCREEN, TILE, REGIONS, MAX_FLOOR, ENEMY_TYPES, ITEM_TYPES, QUESTS, GEAR_SLOTS, CLUES, CREDITS } from './config.js';

const MAP_W = FIELD.width;
const MAP_H = FIELD.height;

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Main world state */
export function createWorld(seed) {
  const rand = createRandom(seed);
  const mountain = generateMountain(seed);
  const quest = rand.pick(QUESTS);
  const startRegion = mountain.regions[0];
  const startFloor = startRegion.floors[0];
  const startPos = findTile(startFloor.map, TILE.STAIRS_DOWN) || { x: MAP_W / 2, y: MAP_H - 3 };

  const state = {
    // Core
    seed,
    rand,
    mountain,
    quest,
    screen: SCREEN.TITLE,
    previousScreen: null,
    gameOver: false,
    victory: false,
    turnCount: 0,
    messageLog: [],
    cluesFound: [],

    // Player
    player: {
      x: startPos.x,
      y: startPos.y,
      region: 0,
      floor: 0,
      hp: 30,
      maxHp: 30,
      mp: 10,
      maxMp: 10,
      baseAtk: 4,
      baseDef: 1,
      atk: 4,
      def: 1,
      xp: 0,
      level: 1,
      gold: 0,
      kills: 0,
      steps: 0,
    },

    // Gear
    gear: {
      weapon: null,
      armor: null,
      accessory: null,
    },

    // Inventory
    inventory: [],

    // Current floor data
    currentMap: startFloor.map,
    currentEntities: [...startFloor.entities],
    currentRegion: startRegion,
    currentFloorIndex: 0,
    currentTheme: startRegion.theme,

    // Encounter state
    encounter: null,
    encounterChoices: [],
    encounterEnemy: null,

    // Return journey
    returning: false,
    returnPath: [],
    returnRegion: 0,
    returnFloor: 0,

    // Screenshot staging
    shotScene: null,
  };

  // Recalculate derived stats
  recalcStats(state);

  // Add starting items
  addItem(state, { ...ITEM_TYPES[0], id: 'start_potion_1' }); // Health potion
  addItem(state, { ...ITEM_TYPES[2], id: 'start_sword' }); // Iron Sword

  return { state, rand, step: () => step(state), handleAction: (action) => handleAction(state, action) };
}

function findTile(map, tile) {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (map[y][x] === tile) return { x, y };
    }
  }
  return null;
}

function recalcStats(state) {
  const { player, gear } = state;
  player.atk = player.baseAtk;
  player.def = player.baseDef;
  player.maxHp = 30 + (player.level - 1) * 5;
  player.maxMp = 10 + (player.level - 1) * 2;

  if (gear.weapon) player.atk += gear.weapon.atk || 0;
  if (gear.armor) player.def += gear.armor.def || 0;
  if (gear.accessory) {
    player.atk += gear.accessory.atk || 0;
    player.def += gear.accessory.def || 0;
    player.maxHp += gear.accessory.hp || 0;
  }

  player.hp = Math.min(player.hp, player.maxHp);
  player.mp = Math.min(player.mp, player.maxMp);
}

function addItem(state, item) {
  if (state.inventory.length < 26) {
    state.inventory.push(item);
    addMessage(state, `Found ${item.name}.`);
  } else {
    addMessage(state, 'Inventory full!');
  }
}

function addMessage(state, msg) {
  state.messageLog.unshift(msg);
  if (state.messageLog.length > 10) state.messageLog.pop();
}

/** Main step function */
function step(state) {
  if (state.screen !== SCREEN.PLAY && state.screen !== SCREEN.RETURN) return;

  // Process entities (enemies move, etc.)
  processEntities(state);

  // Check win condition
  if (state.victory) {
    state.screen = SCREEN.VICTORY;
  }
}

/** Process entity AI */
function processEntities(state) {
  const { currentEntities, player } = state;
  for (const entity of currentEntities) {
    if (entity.type === 'enemy' && entity.hp > 0) {
      const dx = Math.sign(player.x - entity.x);
      const dy = Math.sign(player.y - entity.y);

      // Simple pathfinding: try to move toward player
      const nextX = entity.x + (Math.abs(dx) > Math.abs(dy) ? dx : 0);
      const nextY = entity.y + (Math.abs(dy) > Math.abs(dx) ? dy : 0);

      // Check if player is adjacent
      if (Math.abs(player.x - entity.x) <= 1 && Math.abs(player.y - entity.y) <= 1) {
        // Trigger encounter
        startEncounter(state, entity);
        return;
      }

      // Try to move
      if (isWalkable(state.currentMap, nextX, nextY) && !entityAt(state, nextX, nextY)) {
        state.currentMap[entity.y][entity.x] = TILE.FLOOR;
        entity.x = nextX;
        entity.y = nextY;
        state.currentMap[entity.y][entity.x] = TILE.ENEMY;
      }
    }
  }
}

function isWalkable(map, x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return false;
  const tile = map[y][x];
  return tile === TILE.FLOOR || tile === TILE.STAIRS_UP || tile === TILE.STAIRS_DOWN || tile === TILE.ALTAR || tile === TILE.DOOR;
}

function entityAt(state, x, y) {
  return state.currentEntities.some(e => e.x === x && e.y === y && e.hp > 0);
}

/** Handle player action */
function handleAction(state, action) {
  if (state.screen === SCREEN.TITLE) {
    if (action === 'start') {
      state.screen = SCREEN.PLAY;
      addMessage(state, `Seed: ${state.seed}. Region 1: ${state.mountain.regions[0].name}.`);
      addMessage(state, `Quest: ${state.quest.name} - ${state.quest.desc}`);
    }
    return;
  }

  if (state.screen === SCREEN.OVER || state.screen === SCREEN.VICTORY) {
    if (action === 'restart') {
      // Reset handled by main
      return;
    }
    return;
  }

  if (state.screen === SCREEN.ENCOUNTER) {
    handleEncounterChoice(state, action);
    return;
  }

  if (state.screen === SCREEN.INVENTORY) {
    handleInventoryAction(state, action);
    return;
  }

  // Movement actions
  const dirMap = {
    'up': [0, -1],
    'down': [0, 1],
    'left': [-1, 0],
    'right': [1, 0],
  };

  if (dirMap[action]) {
    const [dx, dy] = dirMap[action];
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    tryMove(state, nx, ny);
    return;
  }

  if (action === 'wait') {
    state.turnCount++;
    addMessage(state, 'You wait.');
    return;
  }

  if (action === 'inventory') {
    state.previousScreen = state.screen;
    state.screen = SCREEN.INVENTORY;
    return;
  }

  if (action === 'pickup') {
    tryPickup(state);
    return;
  }

  if (action === 'interact') {
    tryInteract(state);
    return;
  }

  if (action === 'descend') {
    tryChangeFloor(state, 1);
    return;
  }

  if (action === 'ascend') {
    tryChangeFloor(state, -1);
    return;
  }

  if (action === 'return') {
    startReturnJourney(state);
    return;
  }
}

function tryMove(state, nx, ny) {
  if (!isWalkable(state.currentMap, nx, ny)) {
    addMessage(state, 'Blocked.');
    return;
  }

  const entity = state.currentEntities.find(e => e.x === nx && e.y === ny && e.hp > 0);
  if (entity) {
    if (entity.type === 'enemy') {
      startEncounter(state, entity);
    }
    return;
  }

  // Move player
  state.currentMap[state.player.y][state.player.x] = TILE.FLOOR;
  state.player.x = nx;
  state.player.y = ny;
  state.currentMap[state.player.y][state.player.x] = TILE.PLAYER;
  state.player.steps++;
  state.turnCount++;

  // Check tile effects
  const tile = state.currentMap[ny][nx];
  if (tile === TILE.STAIRS_DOWN) {
    addMessage(state, 'Press D to descend.');
  } else if (tile === TILE.STAIRS_UP) {
    addMessage(state, 'Press A to ascend.');
  } else if (tile === TILE.ALTAR) {
    addMessage(state, 'The altar glows. Press Space to pray.');
  }
}

function tryPickup(state) {
  const entity = state.currentEntities.find(e =>
    e.x === state.player.x && e.y === state.player.y && e.type === 'item' && e.hp > 0
  );
  if (entity) {
    addItem(state, { ...entity, id: entity.id + '_picked' });
    entity.hp = 0; // Mark as collected
    state.currentMap[entity.y][entity.x] = TILE.FLOOR;
  } else {
    addMessage(state, 'Nothing to pick up.');
  }
}

function tryInteract(state) {
  // Check adjacent tiles for chests, signs, altar
  for (const [dx, dy] of DIRS) {
    const x = state.player.x + dx;
    const y = state.player.y + dy;
    const entity = state.currentEntities.find(e => e.x === x && e.y === y && e.hp > 0);
    if (entity) {
      if (entity.type === 'chest' && !entity.opened) {
        openChest(state, entity);
        return;
      } else if (entity.type === 'sign' && !entity.read) {
        readSign(state, entity);
        return;
      } else if (entity.type === 'enemy') {
        startEncounter(state, entity);
        return;
      }
    }
  }

  // Check current tile
  const tile = state.currentMap[state.player.y][state.player.x];
  if (tile === TILE.ALTAR) {
    prayAtAltar(state);
  }
}

function openChest(state, chest) {
  chest.opened = true;
  state.currentMap[chest.y][chest.x] = TILE.FLOOR;
  for (const item of chest.loot) {
    addItem(state, { ...item, id: chest.id + '_' + item.name });
  }
  addMessage(state, `Chest opened! Found ${chest.loot.map(l => l.name).join(', ')}.`);
}

function readSign(state, sign) {
  sign.read = true;
  state.cluesFound.push(sign.text);
  addMessage(state, `Sign: "${sign.text}"`);
}

function prayAtAltar(state) {
  const heal = Math.floor(state.player.maxHp * 0.3);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
  state.player.mp = state.player.maxMp;
  addMessage(state, `The mountain heals you (+${heal} HP, MP restored).`);
}

function tryChangeFloor(state, direction) {
  const { player, mountain, currentRegion, currentFloorIndex } = state;
  const tile = state.currentMap[player.y][player.x];

  if (direction > 0 && tile === TILE.STAIRS_DOWN) {
    // Go down to next floor or region
    if (currentFloorIndex < currentRegion.floorCount - 1) {
      changeFloor(state, currentRegion.index, currentFloorIndex + 1);
    } else if (currentRegion.index < REGIONS - 1) {
      changeFloor(state, currentRegion.index + 1, 0);
    }
    return;
  }

  if (direction < 0 && tile === TILE.STAIRS_UP) {
    // Go up
    if (currentFloorIndex > 0) {
      changeFloor(state, currentRegion.index, currentFloorIndex - 1);
    } else if (currentRegion.index > 0) {
      // Find the floor with stairs down in previous region
      const prevRegion = mountain.regions[currentRegion.index - 1];
      const targetFloor = prevRegion.floorCount - 1;
      changeFloor(state, currentRegion.index - 1, targetFloor);
    }
    return;
  }
}

function changeFloor(state, regionIdx, floorIdx) {
  const region = state.mountain.regions[regionIdx];
  const floor = region.floors[floorIdx];

  // Save current floor state
  state.currentRegion.visited = true;

  // Update state
  state.currentRegion = region;
  state.currentFloorIndex = floorIdx;
  state.currentMap = floor.map;
  state.currentEntities = [...floor.entities];
  state.currentTheme = region.theme;
  state.player.region = regionIdx;
  state.player.floor = floorIdx;

  // Place player at appropriate stairs
  let startPos;
  if (floorIdx === 0 && regionIdx > 0) {
    startPos = findTile(floor.map, TILE.STAIRS_UP);
  } else if (floorIdx === region.floorCount - 1 && regionIdx < REGIONS - 1) {
    startPos = findTile(floor.map, TILE.STAIRS_DOWN);
  } else {
    startPos = findRandomFloor(floor.map, state.rand);
  }

  if (startPos) {
    state.player.x = startPos.x;
    state.player.y = startPos.y;
  }

  state.currentMap[state.player.y][state.player.x] = TILE.PLAYER;
  region.visited = true;

  addMessage(state, `Region ${regionIdx + 1}: ${region.name} (Floor ${floorIdx + 1}/${region.floorCount})`);

  // Check for summit
  if (regionIdx === REGIONS - 1 && floorIdx === 0) {
    addMessage(state, 'You have reached the Summit Shrine!');
  }
}

function findRandomFloor(map, rand) {
  const floors = [];
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === TILE.FLOOR) floors.push({ x, y });
    }
  }
  return floors.length > 0 ? rand.pick(floors) : { x: MAP_W / 2, y: MAP_H / 2 };
}

/** Encounter System - Tactical Choices */
function startEncounter(state, enemy) {
  state.screen = SCREEN.ENCOUNTER;
  state.encounterEnemy = enemy;
  state.encounter = {
    enemy,
    playerHp: state.player.hp,
    playerMp: state.player.mp,
    round: 0,
    log: [`Encounter: ${enemy.name} (HP: ${enemy.hp})`],
  };

  // Generate tactical choices based on situation
  generateEncounterChoices(state);
}

function generateEncounterChoices(state) {
  const { player, encounterEnemy } = state;
  const choices = [];

  // Always: Attack
  choices.push({ id: 'attack', name: 'Attack', desc: `Deal ${player.atk} damage`, cost: 0 });

  // Defend
  choices.push({ id: 'defend', name: 'Defend', desc: `Reduce next damage by ${Math.ceil(player.def * 1.5)}`, cost: 0 });

  // Use item (if have consumables)
  const consumables = player.inventory.filter(i => i.type === 'consumable');
  if (consumables.length > 0) {
    choices.push({ id: 'item', name: 'Use Item', desc: 'Use a consumable', cost: 0 });
  }

  // Skill: Power Strike (if MP >= 3)
  if (player.mp >= 3) {
    choices.push({ id: 'power', name: 'Power Strike', desc: `Deal ${player.atk * 2} damage (3 MP)`, cost: 3 });
  }

  // Skill: Heal (if MP >= 5 and HP not full)
  if (player.mp >= 5 && player.hp < player.maxHp) {
    choices.push({ id: 'heal', name: 'Heal', desc: `Restore ${Math.ceil(player.maxHp * 0.3)} HP (5 MP)`, cost: 5 });
  }

  // Flee (if not boss)
  if (!encounterEnemy.name.includes('Avatar') && !encounterEnemy.name.includes('Dragonkin') && !encounterEnemy.name.includes('Golem')) {
    choices.push({ id: 'flee', name: 'Flee', desc: 'Attempt to escape (50%)', cost: 0 });
  }

  state.encounterChoices = choices;
}

function handleEncounterChoice(state, choiceId) {
  const { encounter, encounterEnemy, player } = state;
  const choice = encounter.choices.find(c => c.id === choiceId);
  if (!choice) return;

  let dmg = 0;
  let enemyDmg = 0;
  let fled = false;

  switch (choiceId) {
    case 'attack':
      dmg = Math.max(1, player.atk - encounterEnemy.def);
      encounterEnemy.hp -= dmg;
      encounter.log.push(`You strike for ${dmg} damage.`);
      break;
    case 'defend':
      encounter.log.push('You brace for impact.');
      encounter.defending = true;
      break;
    case 'power':
      player.mp -= 3;
      dmg = Math.max(1, player.atk * 2 - encounterEnemy.def);
      encounterEnemy.hp -= dmg;
      encounter.log.push(`Power Strike deals ${dmg} damage!`);
      break;
    case 'heal':
      player.mp -= 5;
      const heal = Math.ceil(player.maxHp * 0.3);
      player.hp = Math.min(player.maxHp, player.hp + heal);
      encounter.log.push(`You heal for ${heal} HP.`);
      break;
    case 'flee':
      if (state.rand.bool(0.5)) {
        fled = true;
        encounter.log.push('You escaped!');
        endEncounter(state, true);
        return;
      } else {
        encounter.log.push('Failed to flee!');
      }
      break;
    case 'item':
      // Open item submenu - simplified: use first consumable
      const consumable = player.inventory.find(i => i.type === 'consumable');
      if (consumable) {
        useConsumable(state, consumable);
        encounter.log.push(`Used ${consumable.name}.`);
      }
      break;
  }

  // Enemy turn (if not dead and not fled)
  if (encounterEnemy.hp > 0 && !fled) {
    enemyDmg = Math.max(1, encounterEnemy.atk - (encounter.defending ? Math.ceil(player.def * 1.5) : player.def));
    if (encounterEnemy.name === 'Troll') {
      encounterEnemy.hp = Math.min(encounterEnemy.maxHp, encounterEnemy.hp + 2);
      encounter.log.push('The troll regenerates 2 HP!');
    }
    player.hp -= enemyDmg;
    encounter.log.push(`${encounterEnemy.name} hits for ${enemyDmg} damage.`);
  }

  encounter.round++;
  encounter.defending = false;
  recalcStats(state);

  // Check results
  if (encounterEnemy.hp <= 0) {
    // Victory
    const xp = encounterEnemy.xp;
    player.xp += xp;
    player.kills++;
    player.gold += Math.floor(xp * 0.5);
    encounter.log.push(`Victory! +${xp} XP, +${Math.floor(xp * 0.5)} gold.`);
    checkLevelUp(state);
    endEncounter(state, false);
    return;
  }

  if (player.hp <= 0) {
    // Defeat
    encounter.log.push('You have fallen...');
    endEncounter(state, false, true);
    return;
  }

  // Continue encounter
  generateEncounterChoices(state);
}

function useConsumable(state, item) {
  const { player } = state;
  if (item.effect === 'heal') {
    player.hp = Math.min(player.maxHp, player.hp + item.value);
  } else if (item.effect === 'mana') {
    player.mp = Math.min(player.maxMp, player.mp + item.value);
  }
  // Remove from inventory
  const idx = player.inventory.indexOf(item);
  if (idx >= 0) player.inventory.splice(idx, 1);
  recalcStats(state);
}

function checkLevelUp(state) {
  const { player } = state;
  const xpNeeded = player.level * 50;
  if (player.xp >= xpNeeded) {
    player.level++;
    player.xp -= xpNeeded;
    player.baseAtk += 1;
    player.baseDef += 1;
    player.maxHp += 5;
    player.maxMp += 2;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    addMessage(state, `Level up! You are now level ${player.level}.`);
    recalcStats(state);
  }
}

function endEncounter(state, fled, died = false) {
  const { encounterEnemy, currentMap, currentEntities } = state;

  if (!fled && !died) {
    // Remove enemy from map
    currentMap[encounterEnemy.y][encounterEnemy.x] = TILE.FLOOR;
    encounterEnemy.hp = 0;
  }

  state.screen = SCREEN.PLAY;
  state.encounter = null;
  state.encounterEnemy = null;
  state.encounterChoices = [];

  if (died) {
    state.screen = SCREEN.OVER;
    state.gameOver = true;
  }
}

/** Inventory System */
function handleInventoryAction(state, action) {
  if (action === 'close') {
    state.screen = state.previousScreen || SCREEN.PLAY;
    return;
  }

  if (action.startsWith('use_')) {
    const idx = parseInt(action.split('_')[1]);
    const item = state.player.inventory[idx];
    if (item && item.type === 'consumable') {
      useConsumable(state, item);
    }
    return;
  }

  if (action.startsWith('equip_')) {
    const idx = parseInt(action.split('_')[1]);
    const item = state.player.inventory[idx];
    if (item && item.type !== 'consumable' && item.slot) {
      equipItem(state, item);
    }
    return;
  }

  if (action.startsWith('drop_')) {
    const idx = parseInt(action.split('_')[1]);
    const item = state.player.inventory[idx];
    if (item) {
      dropItem(state, item);
    }
    return;
  }
}

function equipItem(state, item) {
  const { gear, player } = state;
  const slot = item.slot;

  // Unequip current
  if (gear[slot]) {
    player.inventory.push(gear[slot]);
  }

  gear[slot] = item;
  const idx = player.inventory.indexOf(item);
  if (idx >= 0) player.inventory.splice(idx, 1);

  recalcStats(state);
  addMessage(state, `Equipped ${item.name}.`);
}

function dropItem(state, item) {
  const { player, currentMap, currentEntities } = state;
  const idx = player.inventory.indexOf(item);
  if (idx >= 0) {
    player.inventory.splice(idx, 1);
    // Place on ground
    currentEntities.push({
      ...item,
      type: 'item',
      x: player.x,
      y: player.y,
      hp: 1,
      id: item.id + '_dropped',
    });
    currentMap[player.y][player.x] = TILE.ITEM;
    addMessage(state, `Dropped ${item.name}.`);
  }
}

/** Return Journey - Changed Path */
function startReturnJourney(state) {
  const { mountain, player, currentRegion, currentFloorIndex } = state;

  if (player.region === 0 && player.floor === 0) {
    addMessage(state, 'You are already at the entrance.');
    return;
  }

  state.returning = true;
  state.screen = SCREEN.RETURN;
  state.returnRegion = player.region;
  state.returnFloor = player.floor;

  // Generate return path - different from ascent
  generateReturnPath(state);

  addMessage(state, 'You begin the descent. The mountain has changed...');
  addMessage(state, 'New threats stir in the deep.');
}

function generateReturnPath(state) {
  const { mountain, rand, returnRegion, returnFloor } = state;
  const path = [];

  // Create a new path down with different regions/floors
  for (let r = returnRegion; r >= 0; r--) {
    const region = mountain.regions[r];
    const startFloor = (r === returnRegion) ? returnFloor : region.floorCount - 1;
    for (let f = startFloor; f >= 0; f--) {
      // On return, some floors are "corrupted" - different layout
      const floor = region.floors[f];
      const corrupted = generateCorruptedFloor(floor.map, rand, r, f);
      path.push({
        region: r,
        floor: f,
        map: corrupted.map,
        entities: corrupted.entities,
        theme: region.theme,
        corrupted: true,
      });
    }
  }

  state.returnPath = path;
  state.currentReturnIndex = 0;
  loadReturnFloor(state, 0);
}

function generateCorruptedFloor(originalMap, rand, regionIdx, floorIdx) {
  // Create a variation of the floor - more enemies, different layout
  const map = originalMap.map(row => [...row]);
  const entities = [];

  // Add corruption: some walls become floors, some floors become walls
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (rand.bool(0.05)) {
        map[y][x] = map[y][x] === TILE.WALL ? TILE.FLOOR : TILE.WALL;
      }
    }
  }

  // More dangerous enemies
  const floorTiles = countFloorTiles(map);
  const enemyCount = Math.max(2, Math.floor(floorTiles / 150) + regionIdx);
  for (let i = 0; i < enemyCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      const enemyType = pickReturnEnemy(rand, regionIdx);
      entities.push({
        type: 'enemy',
        ...enemyType,
        x: pos.x,
        y: pos.y,
        hp: enemyType.hp + Math.floor(enemyType.hp * 0.2), // Stronger
        maxHp: enemyType.hp + Math.floor(enemyType.hp * 0.2),
        id: `return_enemy_${regionIdx}_${floorIdx}_${i}`,
      });
      map[pos.y][pos.x] = TILE.ENEMY;
    }
  }

  // Better loot
  const itemCount = Math.max(1, Math.floor(floorTiles / 250));
  for (let i = 0; i < itemCount; i++) {
    const pos = findRandomFloor(map, rand);
    if (pos) {
      const itemType = pickItemType(rand, regionIdx * 3 + floorIdx + 10);
      entities.push({
        type: 'item',
        ...itemType,
        x: pos.x,
        y: pos.y,
        id: `return_item_${regionIdx}_${floorIdx}_${i}`,
      });
      map[pos.y][pos.x] = TILE.ITEM;
    }
  }

  return { map, entities };
}

function countFloorTiles(map) {
  let count = 0;
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (map[y][x] === TILE.FLOOR) count++;
    }
  }
  return count;
}

function pickReturnEnemy(rand, regionIdx) {
  const { ENEMY_TYPES } = require('./config.js');
  // Higher tier enemies on return
  const available = ENEMY_TYPES.filter((_, i) => i >= Math.max(1, regionIdx - 1));
  return rand.pick(available);
}

function loadReturnFloor(state, index) {
  const floorData = state.returnPath[index];
  state.currentMap = floorData.map;
  state.currentEntities = [...floorData.entities];
  state.currentTheme = floorData.theme;
  state.currentRegion = state.mountain.regions[floorData.region];
  state.currentFloorIndex = floorData.floor;
  state.player.region = floorData.region;
  state.player.floor = floorData.floor;

  const startPos = findRandomFloor(floorData.map, state.rand);
  if (startPos) {
    state.player.x = startPos.x;
    state.player.y = startPos.y;
  }
  state.currentMap[state.player.y][state.player.x] = TILE.PLAYER;
}

/** Screenshot staging */
export function stageShot(name, state) {
  const scenes = {
    start: () => {
      state.screen = SCREEN.TITLE;
      state.shotScene = 'start';
    },
    play: () => {
      state.screen = SCREEN.PLAY;
      state.player.region = 2;
      state.player.floor = 1;
      changeFloor(state, 2, 1);
      state.shotScene = 'play';
    },
    encounter: () => {
      state.screen = SCREEN.ENCOUNTER;
      const enemy = { name: 'Orc', hp: 18, maxHp: 18, atk: 7, def: 3, glyph: 'O', color: '#a5d6a7' };
      state.encounterEnemy = enemy;
      state.encounter = { enemy, choices: [
        { id: 'attack', name: 'Attack', desc: 'Deal 9 damage' },
        { id: 'defend', name: 'Defend', desc: 'Reduce damage' },
        { id: 'power', name: 'Power Strike', desc: 'Deal 18 damage (3 MP)' },
        { id: 'flee', name: 'Flee', desc: 'Attempt escape (50%)' },
      ]};
      state.shotScene = 'encounter';
    },
    return: () => {
      state.screen = SCREEN.RETURN;
      state.returning = true;
      state.shotScene = 'return';
    },
    end: () => {
      state.screen = SCREEN.VICTORY;
      state.victory = true;
      state.shotScene = 'end';
    },
  };
  scenes[name]?.();
  return { screen: state.screen };
}