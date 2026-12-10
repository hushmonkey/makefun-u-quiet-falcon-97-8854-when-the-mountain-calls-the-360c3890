// The mountain itself: nine connected regions on a 3-by-3 grid, generated from one seed.
// One region at a time is walked tile by tile; crossing a border tile moves to the neighbouring
// region and the region you leave keeps its state, so backtracking shows the pass changed
// (a felled pine, a driven-off beast, a broken curse).
//
// Every seed deals the same skeleton with different dressing, so a run is always completable
// and the quest's danger is always gated by its one piece of gear:
//   region 0 start `S` and the true clue `?`; region 2 the quest gear; region 8 the goal;
//   the other gear scattered in regions 1, 3, 4, 5, 6, 7, each region holding one warden.
import { GEAR, GEAR_ORDER, MAP, MONSTERS, PLAYER, QUESTS, REGION_NAMES } from './config.js';
import { createRandom, intBetween, pick, shuffled } from './random.js';

export const TILE = {
  FLOOR: '.', PATH: ',', TREE: 'T', BLOSSOM: 'b', ROCK: '#', RIVER: '~', SCREE: ':', PINE: 'P', LOG: '=',
};

export const EVENT = {
  NONE: 0, MOVED: 1, REGION: 2, GEAR: 4, CLUE: 8, HAZARD: 16, ENCOUNTER: 32, QUEST: 64, DEAD: 128, WIN: 256,
};

const WARDEN_BY_REGION = { 1: 'wolf', 3: 'yak', 4: 'wolf', 5: 'raven', 6: 'yak', 7: 'raven' };

/** The neighbours of region i on the 3x3 grid: [north, south, west, east], null off the edge. */
function neighbours(i) {
  const row = Math.floor(i / 3);
  const col = i % 3;
  return [
    row > 0 ? i - 3 : null,
    row < 2 ? i + 3 : null,
    col > 0 ? i - 1 : null,
    col < 2 ? i + 1 : null,
  ];
}

function blankRegion(random, theme) {
  const grid = [];
  for (let y = 0; y < MAP.height; y += 1) {
    const row = [];
    for (let x = 0; x < MAP.width; x += 1) {
      let ch = TILE.FLOOR;
      if (x === 0 || y === 0 || x === MAP.width - 1 || y === MAP.height - 1) ch = TILE.ROCK;
      row.push(ch);
    }
    grid.push(row);
  }
  const free = [];
  for (let y = 1; y < MAP.height - 1; y += 1) {
    for (let x = 1; x < MAP.width - 1; x += 1) free.push([x, y]);
  }
  const take = () => free.splice(Math.floor(random() * free.length), 1)[0];
  const reserved = new Set();
  const reserve = (cell) => reserved.add(cell[1] * MAP.width + cell[0]);

  // A winding path of commas from the west door to the east door, then along its top and
  // bottom edges from the north and south doors: every region reads as one connected pass.
  let x = 1;
  let y = intBetween(random, 2, MAP.height - 3);
  grid[y][0] = TILE.PATH;
  while (x < MAP.width - 1) {
    grid[y][x] = TILE.PATH;
    reserve([x, y]);
    if (random() < 0.4 && y > 1 && y < MAP.height - 2) y += random() < 0.5 ? -1 : 1;
    else x += 1;
  }
  grid[y][MAP.width - 1] = TILE.PATH;
  const midX = Math.floor(MAP.width / 2);
  for (let yy = 1; yy < MAP.height - 1; yy += 1) {
    if (grid[yy][midX] === TILE.FLOOR) grid[yy][midX] = TILE.PATH;
    reserve([midX, yy]);
  }
  grid[0][midX] = TILE.PATH;
  grid[MAP.height - 1][midX] = TILE.PATH;
  // Side doors: join the east walk at both ends so every region lines up with its neighbours.
  grid[1][0] = grid[1][0] === TILE.ROCK ? TILE.PATH : grid[1][0];
  grid[MAP.height - 2][MAP.width - 1] = TILE.PATH;
  grid[MAP.height - 2][0] = TILE.PATH;
  grid[1][MAP.width - 1] = TILE.PATH;

  // Theme dressing on the free floor only, never on the path.
  const dressing = theme === 'river' ? [TILE.RIVER, TILE.RIVER, TILE.TREE]
    : theme === 'scree' ? [TILE.SCREE, TILE.SCREE, TILE.ROCK]
    : theme === 'forest' ? [TILE.TREE, TILE.TREE, TILE.BLOSSOM]
    : [TILE.TREE, TILE.ROCK];
  let made = 0;
  let guard = 0;
  while (made < 15 && guard < 200) {
    guard += 1;
    const [dx, dy] = take();
    if (reserved.has(dy * MAP.width + dx) || grid[dy][dx] !== TILE.FLOOR) continue;
    if (dx <= 1 || dy <= 1 || dx >= MAP.width - 2 || dy >= MAP.height - 2) continue;
    grid[dy][dx] = pick(random, dressing);
    made += 1;
  }
  return { grid, take, reserve, free, reserved };
}

export function createWorld(seedText) {
  const seed = seedText;
  const random = createRandom(seed);
  const questIndex = ((seed % 3) + 3) % 3;
  const quest = QUESTS[questIndex];
  const questGear = quest.questGear;

  const gearProps = {};
  for (const [id, def] of Object.entries(GEAR)) {
    gearProps[id] = { id, glyph: def.glyph, x: -1, y: -1, region: -1, taken: false };
  }

  /** Place `thing` on a free floor/path tile of `region`, clear of what is already reserved. */
  function placeIn(region, thing) {
    const R = regions[region];
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      const [px, py] = R.take();
      if (R.reserved.has(py * MAP.width + px)) continue;
      const ch = R.grid[py][px];
      if (ch !== TILE.FLOOR && ch !== TILE.PATH) continue;
      R.reserve([px, py]);
      thing.x = px;
      thing.y = py;
      thing.region = region;
      return thing;
    }
    throw new Error(`no room in region ${region} for ${thing.id}`);
  }

  const regions = [];
  for (let i = 0; i < 9; i += 1) {
    const theme = i === 2 ? 'river' : i === 5 || i === 6 ? 'scree' : i === 1 || i === 4 ? 'forest' : 'rock';
    const built = blankRegion(random, theme);
    regions.push({
      index: i,
      name: REGION_NAMES[i],
      grid: built.grid,
      take: built.take,
      reserve: built.reserve,
      free: built.free,
      reserved: built.reserved,
      dark: i === 7,
      props: {},
      warden: WARDEN_BY_REGION[i] && gearProps != null ? null : null,
    });
  }

  // Wardens: one per gear region (the pocket watch is guarded in region 1 by a wolf).
  for (const [regionText, kind] of Object.entries(WARDEN_BY_REGION)) {
    const region = Number(regionText);
    const w = { kind, ...MONSTERS[kind], x: -1, y: -1, region, alive: true };
    placeIn(region, w);
    regions[region].warden = w;
  }

  // Mask off doors with no neighbour (a one-cell rock at the border), and reserve the real ones.
  for (let i = 0; i < 9; i += 1) {
    const n = neighbours(i);
    const carved = [];
    const clears = [[8, 0, n[0]], [8, 10, n[1]], [0, 1, n[2]], [0, 9, n[2]], [15, 1, n[3]], [15, 9, n[3]]];
    for (const [cx, cy, to] of clears) {
      if (to === null) regions[i].grid[cy][cx] = TILE.ROCK;
      else carved.push([cx, cy]);
    }
    for (const [cx, cy] of carved) regions[i].reserve([cx, cy]);
  }

  // The quest gear sits in region 2, guarded by the region's own warden.
  const questWarden = { kind: 'wolf', ...MONSTERS.wolf, x: -1, y: -1, region: 2, alive: true, guards: questGear };
  placeIn(2, questWarden);
  regions[2].warden = questWarden;
  placeIn(2, gearProps[questGear]);

  // The remaining six gear pieces, one per region, shuffled.
  const rest = shuffled(random, GEAR_ORDER.filter((id) => id !== questGear));
  [1, 3, 4, 5, 6, 7].forEach((region, i) => placeIn(region, gearProps[rest[i]]));

  // Region 0: the start and the one true clue.
  const start = { x: 2, y: 5 };
  regions[0].reserve([start.x, start.y]);
  const clue = { x: -1, y: -1, region: 0, read: false };
  placeIn(0, clue);
  regions[0].props.clue = clue;
  regions[0].props.start = start;

  // Region 8: the goal, inside its scree ring, and the Beast in front of it.
  const goalProp = { kind: quest.id, x: 13, y: 2, glyph: quest.id === 'relic' ? '$' : quest.id === 'curse' ? 'O' : '!', region: 8, done: false };
  regions[8].props.goal = goalProp;
  regions[8].reserve([goalProp.x, goalProp.y]);
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const gx = goalProp.x + dx;
      const gy = goalProp.y + dy;
      if (gx > 0 && gy > 0 && gx < MAP.width - 1 && gy < MAP.height - 1 && regions[8].grid[gy][gx] === TILE.FLOOR) {
        regions[8].grid[gy][gx] = TILE.SCREE;
      }
    }
  }
  const beast = { kind: 'beast', ...MONSTERS.beast, x: 10, y: 5, region: 8, alive: false, guards: null };
  regions[8].props.beast = beast;

  // The felled pine the axe can chop, in region 3, sealing its direct line to the goal.
  const pine = { x: 8, y: 2, region: 3, felled: false };
  regions[3].grid[pine.y][pine.x] = TILE.PINE;
  regions[3].reserve([pine.x, pine.y]);
  regions[3].props.pine = pine;

  const state = {
    seed,
    quest,
    questIndex,
    questGear,
    regions,
    region: 0,
    player: { x: start.x, y: start.y, hp: PLAYER.maxHp, maxHp: PLAYER.maxHp },
    gear: new Set(),
    flareUsed: false,
    turns: 0,
    clueRead: false,
    questDone: false,
    dead: false,
    won: false,
    lastAction: `The pass is quiet. Head north-east to region 2.`,
    lastHazard: '',
    encounter: null,
  };

  function gearHas(id) {
    return state.gear.has(id);
  }

  function hasLanternLight() {
    return gearHas('lantern');
  }

  function tileAt(region, x, y) {
    if (x < 0 || y < 0 || x >= MAP.width || y >= MAP.height) return TILE.ROCK;
    return regions[region].grid[y][x];
  }

  function isDoor(region, x, y) {
    const n = neighbours(region);
    if (y === 0 && n[0] !== null) return { to: n[0], from: 'north' };
    if (y === MAP.height - 1 && n[1] !== null) return { to: n[1], from: 'south' };
    if (x === 0 && n[2] !== null) return { to: n[2], from: 'west' };
    if (x === MAP.width - 1 && n[3] !== null) return { to: n[3], from: 'east' };
    return null;
  }

  function gearOn(region, x, y) {
    for (const prop of Object.values(gearProps)) {
      if (!prop.taken && prop.region === region && prop.x === x && prop.y === y) return prop;
    }
    return null;
  }

  function wardenOn(region, x, y) {
    const w = regions[region].warden;
    return w && w.alive && w.x === x && w.y === y ? w : null;
  }

  function openEncounter(warden, why) {
    state.encounter = {
      warden,
      why,
      log: [`${warden.name} blocks the pass — ${why}.`],
      firstStrikeUsed: false,
      turn: 0,
    };
    return EVENT.ENCOUNTER;
  }

  function strikeDamage() {
    let dmg = 1;
    if (gearHas('axe')) dmg += GEAR.axe.weapon;
    if (gearHas('spear')) dmg += GEAR.spear.weapon;
    return dmg;
  }

  function hurt(amount, note) {
    const p = state.player;
    p.hp = Math.max(0, p.hp - amount);
    state.lastHazard = note;
    if (p.hp <= 0) {
      state.dead = true;
      return EVENT.DEAD;
    }
    return EVENT.HAZARD;
  }

  /** One keyboard turn: move (or wait with `.`), pick up, fight, read, act. */
  function move(dx, dy) {
    if (state.dead || state.won || state.encounter) return EVENT.NONE;
    const p = state.player;
    const waiting = dx === 0 && dy === 0;
    if (!waiting) {
      const nx = p.x + dx;
      const ny = p.y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP.width || ny >= MAP.height) {
        state.lastAction = 'Rock. The pass does not go that way.';
        return EVENT.NONE;
      }
      const region = state.region;
      const door = isDoor(region, nx, ny);
      if (door) {
        state.region = door.to;
        const entry = door.from === 'north' ? { x: p.x, y: MAP.height - 2 }
          : door.from === 'south' ? { x: p.x, y: 1 }
          : door.from === 'west' ? { x: MAP.width - 2, y: p.y }
          : { x: 1, y: p.y };
        p.x = entry.x;
        p.y = entry.y;
        state.turns += 1;
        state.lastAction = `Region ${door.to + 1} of 9 — ${regions[door.to].name}.`;
        return EVENT.REGION;
      }
      const tile = tileAt(region, nx, ny);
      const R = regions[region];

      if (tile === TILE.ROCK) {
        state.lastAction = 'Solid rock. Pick another way.';
        return EVENT.NONE;
      }
      if (tile === TILE.PINE && !R.props.pine.felled) {
        state.lastAction = gearHas('axe')
          ? 'The fallen pine blocks the scree. Press E to chop it clear.'
          : 'A fallen pine blocks the scree. You need an axe to clear it.';
        return EVENT.NONE;
      }
      const warden = wardenOn(region, nx, ny);
      if (warden) {
        const why = warden.guards && gearProps[warden.guards] && !gearProps[warden.guards].taken
          ? `it circles the ${GEAR[warden.guards].name}`
          : `it will not let you pass`;
        return openEncounter(warden, why);
      }
      const gear = gearOn(region, nx, ny);
      if (gear) {
        gear.taken = true;
        state.gear.add(gear.id);
        p.x = nx;
        p.y = ny;
        state.turns += 1;
        state.lastAction = `Picked up the ${GEAR[gear.id].name}. ${GEAR[gear.id].desc}`;
        return EVENT.GEAR;
      }
      if (R.props.clue && !R.props.clue.read && R.props.clue.x === nx && R.props.clue.y === ny) {
        R.props.clue.read = true;
        state.clueRead = true;
        p.x = nx;
        p.y = ny;
        state.turns += 1;
        state.lastAction = 'A cairn note, weighted with a pebble. Press E to read it.';
        return EVENT.CLUE;
      }
      const goal = R.props.goal;
      if (goal && !goal.done && goal.x === nx && goal.y === ny) {
        return tryQuest();
      }
      if (R.props.beast && R.props.beast.alive && R.props.beast.x === nx && R.props.beast.y === ny) {
        return openEncounter(R.props.beast, 'it guards the summit den');
      }
      p.x = nx;
      p.y = ny;
      state.turns += 1;
      if (tile === TILE.RIVER && !gearHas('boots')) {
        const ev = hurt(2, 'Icy river water. Rain Boots would keep you dry.');
        if (ev === EVENT.DEAD) return ev;
        state.lastAction = `The ford bites at your ankles (-2 HP). ${state.lastHazard}`;
        return ev;
      }
      if (tile === TILE.SCREE && !gearHas('crampons')) {
        const ev = hurt(1, 'Loose scree twists your ankle. Crampons would hold.');
        if (ev === EVENT.DEAD) return ev;
        state.lastAction = `Scree gives way underfoot (-1 HP). ${state.lastHazard}`;
        return ev;
      }
      state.lastAction = waiting ? 'You wait, listening to the wind.' : 'Step.';
      return EVENT.MOVED;
    }
    state.turns += 1;
    state.lastAction = 'You wait, listening to the wind.';
    return EVENT.MOVED;
  }

  function tryQuest() {
    const goal = regions[8].props.goal;
    if (!gearHas(state.questGear)) {
      state.lastAction = `The ${state.quest.id === 'relic' ? 'shrine' : state.quest.id === 'curse' ? 'stone' : 'den'} will not yield without the ${GEAR[state.questGear].name}.`;
      return EVENT.NONE;
    }
    if (state.quest.id === 'beast') {
      const beast = regions[8].props.beast;
      beast.alive = true;
      return openEncounter(beast, 'the quest itself is waiting');
    }
    if (state.quest.id === 'curse') {
      goal.done = true;
      state.questDone = true;
      regions[7].dark = false;
      state.won = true;
      state.lastAction = 'The curse stone cracks. Light comes back to the hollow.';
      return EVENT.QUEST | EVENT.WIN;
    }
    goal.done = true;
    goal.glyph = '*';
    state.questDone = true;
    state.won = true;
    state.lastAction = 'You lift the Sun Relic. The pass rings like a bell.';
    return EVENT.QUEST | EVENT.WIN;
  }

  /** The one true clue, or an honest hint before it is read. */
  function clueText() {
    const gearName = GEAR[state.questGear].name;
    if (state.clueRead) {
      const qg = Object.values(gearProps).find((g) => g.id === state.questGear);
      const where = qg ? `region ${qg.region + 1}` : 'the pass';
      if (state.quest.id === 'relic') return `TRUE CLUE: "The relic in region 9 rests in scree — only ${gearName.toLowerCase()} keep your feet there. Yours waits in ${where}."`;
      if (state.quest.id === 'curse') return `TRUE CLUE: "Darkness is the curse's lock. Carry the ${gearName.toLowerCase()} (${where}) to region 9 and the stone will break."`;
      return `TRUE CLUE: "The Beast fears the ${gearName.toLowerCase()}'s bite. Take it in ${where}, then drive the Beast out of region 9."`;
    }
    return 'A cairn note sits in region 1 (the start). Step on ? and press E.';
  }

  /** Standing on the clue or the pine: press E. */
  function interact() {
    if (state.dead || state.won || state.encounter) return EVENT.NONE;
    const p = state.player;
    const R = regions[state.region];
    if (R.props.clue && !R.props.clue.read && R.props.clue.x === p.x && R.props.clue.y === p.y) {
      R.props.clue.read = true;
      state.clueRead = true;
      state.turns += 1;
      state.lastAction = clueText();
      return EVENT.CLUE;
    }
    if (R.props.pine && !R.props.pine.felled && Math.abs(R.props.pine.x - p.x) + Math.abs(R.props.pine.y - p.y) === 1 && gearHas('axe')) {
      R.props.pine.felled = true;
      R.grid[R.props.pine.y][R.props.pine.x] = TILE.LOG;
      state.turns += 1;
      state.lastAction = 'Three swings. The pine splits and rolls aside — the scree above is open.';
      return EVENT.GEAR;
    }
    if (R.props.pine && !R.props.pine.felled && Math.abs(R.props.pine.x - p.x) + Math.abs(R.props.pine.y - p.y) === 1) {
      state.lastAction = 'The pine is too heavy bare-handed. Bring an axe (region 3).';
      return EVENT.NONE;
    }
    return EVENT.NONE;
  }

  /**
   * One ordinary encounter, resolved with a real choice: strike, sidestep, flare or flee.
   * Every option can fail in a way the gear you carry changes, and the warden answers back.
   */
  function encounterAction(action) {
    const enc = state.encounter;
    if (!enc) return EVENT.NONE;
    const w = enc.warden;
    const isBeast = w.kind === 'beast';
    enc.turn += 1;
    let ev = EVENT.NONE;

    if (action === 'strike') {
      let dmg = strikeDamage();
      if (gearHas('spear') && !enc.firstStrikeUsed) dmg += GEAR.spear.firstStrike;
      enc.firstStrikeUsed = true;
      w.hp -= dmg;
      enc.log.push(`You strike: ${dmg} damage (${w.hp > 0 ? `${w.hp} HP left` : 'down'}).`);
      if (w.hp <= 0) {
        w.alive = false;
        if (isBeast) {
          regions[8].props.goal.done = true;
          state.questDone = true;
          state.won = true;
          enc.log.push('The Beast limps down out of the den. The quest is done.');
          state.encounter = null;
          return EVENT.QUEST | EVENT.WIN;
        }
        enc.log.push(`${w.name} is driven off.`);
        state.encounter = null;
        state.lastAction = `${w.name} driven off. The way is clear.`;
        return EVENT.GEAR;
      }
    } else if (action === 'sidestep') {
      const roll = ((enc.turn * 7919 + state.turns * 31 + state.seed) % 100 + 100) % 100;
      const ok = gearHas('rope') ? true : roll < 55;
      if (ok) {
        enc.log.push(`You sidestep behind the rocks. ${w.name} loses your scent.`);
        w.alive = false;
        state.encounter = null;
        state.lastAction = `${w.name} left behind. No blood, no noise.`;
        return EVENT.GEAR;
      }
      enc.log.push(`${w.name} is faster than you reckoned.`);
    } else if (action === 'flare') {
      if (gearHas('flare') && !state.flareUsed) {
        state.flareUsed = true;
        w.alive = false;
        enc.log.push(`The flare blooms white. ${w.name} bolts for the rocks.`);
        state.encounter = null;
        state.lastAction = `${w.name} scared off by the flare.`;
        return EVENT.GEAR;
      }
      enc.log.push(gearHas('flare') ? 'The flare is spent.' : 'You have no flare to burn.');
    } else if (action === 'flee') {
      const roll = ((enc.turn * 104729 + state.seed) % 100 + 100) % 100;
      if (!isBeast && roll < 70) {
        enc.log.push(`You break away down the path. ${w.name} does not follow.`);
        state.encounter = null;
        state.lastAction = 'You slipped away. The pass is yours again.';
        return EVENT.MOVED;
      }
      enc.log.push(isBeast ? 'The Beast cuts across your path.' : `${w.name} circles back in front of you.`);
    }

    // The warden answers.
    const p = state.player;
    p.hp = Math.max(0, p.hp - w.dmg);
    enc.log.push(`${w.name} ${isBeast ? 'mauls' : w.intent} you for ${w.dmg}. HP ${p.hp}/${p.maxHp}.`);
    if (enc.log.length > 7) enc.log.splice(0, enc.log.length - 7);
    if (p.hp <= 0) {
      state.dead = true;
      state.encounter = null;
      return EVENT.DEAD;
    }
    return ev | EVENT.ENCOUNTER;
  }

  /** The return changes the pass: every felled pine, dead warden and lit hollow shows again. */
  function changedPassLines() {
    const lines = [];
    for (const R of regions) {
      if (R.props.pine && R.props.pine.felled) lines.push(`Region ${R.index + 1}: the pine lies chopped aside (=).`);
      if (R.warden && !R.warden.alive && R.warden.kind !== 'beast') lines.push(`Region ${R.index + 1}: no warden — ${R.warden.name} gone.`);
      if (R.index === 7 && !R.dark && gearHas('lantern')) lines.push('Region 8: the hollow is lit again.');
      if (R.index === 8 && R.props.beast && !R.props.beast.alive && state.questDone) lines.push('Region 9: the den stands empty.');
    }
    return lines;
  }

  function outcomeLines() {
    const gearHere = GEAR_ORDER.filter((id) => state.gear.has(id)).map((id) => GEAR[id].name).join(', ') || 'bare hands';
    if (state.won) {
      return [
        'QUEST COMPLETE — THE PASS IS OPEN',
        `Seed ${state.seed}. Quest: ${state.quest.title}. Turns: ${state.turns}.`,
        `Gear carried home: ${gearHere}.`,
        ...changedPassLines(),
        'Press Space to walk it again.',
      ];
    }
    return [
      'THE MOUNTAIN KEEPS YOU',
      `Seed ${state.seed}. Quest: ${state.quest.title} — unfinished at turn ${state.turns}.`,
      `Gear you carried: ${gearHere}.`,
      `Last: ${state.lastAction}`,
      ...changedPassLines(),
      'Press Space to try another seed.',
    ];
  }

  return {
    state, regions, gearProps, move, interact, encounterAction,
    clueText, changedPassLines, outcomeLines, gearHas, hasLanternLight,
    tileAt, isDoor, gearOn, wardenOn,
  };
}
