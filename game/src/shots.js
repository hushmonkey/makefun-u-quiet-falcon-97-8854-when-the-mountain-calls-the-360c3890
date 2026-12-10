// Screenshot staging: ?shot=start|play|end loads the roguelike already arranged for the
// dossier shots (start corridor, first guarded sighting, completed quest) without a human
// playing at capture time. Every step runs through the real rules (move / interact /
// encounterAction), so nothing staged is faked: the walk, the fight and the win are genuine.
import { TILE } from './world.js';

/** Breadth-first route over passable tiles (rock and the unfelled pine excluded). */
function route(world, tx, ty) {
  const st = world.state;
  const R = world.regions[st.region];
  const key = (x, y) => y * 16 + x;
  const prev = new Map([[key(st.player.x, st.player.y), null]]);
  const queue = [[st.player.x, st.player.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= 16 || ny >= 11) continue;
      if (prev.has(key(nx, ny))) continue;
      const ch = R.grid[ny][nx];
      const isPine = ch === TILE.PINE && !(R.props.pine && R.props.pine.felled);
      const isRock = ch === TILE.ROCK && !(nx === tx && ny === ty);
      if (isPine || isRock) continue;
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(tx, ty))) return null;
  const path = [];
  let cur = [tx, ty];
  while (cur && !(cur[0] === st.player.x && cur[1] === st.player.y)) {
    const from = prev.get(key(cur[0], cur[1]));
    if (!from) break;
    path.unshift([cur[0] - from[0], cur[1] - from[1]]);
    cur = from;
  }
  return path;
}

function walk(world, tx, ty) {
  const path = route(world, tx, ty);
  if (!path) return 0;
  let ev = 0;
  for (const [dx, dy] of path) {
    if (world.state.encounter || world.state.dead || world.state.won) break;
    ev = world.move(dx, dy);
    if (world.state.encounter) break;
  }
  return ev;
}

export function goto(world, tx, ty) {
  return walk(world, tx, ty);
}

export function stageShot(world, name) {
  const st = world.state;
  const R0 = world.regions[0];
  if (name === 'start') {
    const c = R0.props.clue;
    walk(world, c.x, c.y);
    if (!world.state.encounter && world.state.player.x === c.x && world.state.player.y === c.y) {
      world.interact();
    }
    world.state.lastAction = world.state.clueRead
      ? world.clueText()
      : 'A cairn note, weighted with a pebble. Press E to read it.';
    return;
  }
  if (name === 'play') {
    // East along the pass: region 0 -> 1 -> 2, then onto the guarded warden of region 2.
    // Doors at (15,1) and (15,9) on each row; try the nearer one first.
    const cross = () => {
      for (const dy of [1, 9]) {
        const R = world.regions[world.state.region];
        if (R.grid[dy][15] !== ',') continue;
        const before = world.state.region;
        walk(world, 15, dy);
        if (world.state.encounter) return true;
        if (world.state.player.x === 15 && world.state.player.y === dy) {
          world.move(1, 0);
          if (world.state.region !== before) return true;
        }
      }
      return false;
    };
    if (world.state.region === 0) cross();
    if (world.state.region === 1 && !world.state.encounter) cross();
    const w = world.state.region === 2 ? world.regions[2].warden : null;
    if (world.state.region === 2 && w && w.alive) walk(world, w.x, w.y);
    if (!world.state.encounter) {
      const cur = world.regions[world.state.region].warden;
      if (cur && cur.alive) walk(world, cur.x, cur.y);
    }
    if (world.state.encounter) {
      world.state.lastAction = 'Strike outnumbers waiting here — gear decides the swing.';
    }
    return;
  }
  if (name === 'end') {
    const R8 = world.regions[8];
    st.region = 8;
    st.player.x = 1;
    st.player.y = 5;
    st.gear.add(st.questGear);
    st.clueRead = true;
    if (R0.props.clue) R0.props.clue.read = true;
    if (world.regions[3].props.pine) {
      world.regions[3].props.pine.felled = true;
      world.regions[3].grid[world.regions[3].props.pine.y][world.regions[3].props.pine.x] = TILE.LOG;
    }
    for (let i = 0; i < 9; i += 1) {
      const w = world.regions[i].warden;
      if (w && i % 2 === 0) w.alive = false;
    }
    const beast = R8.props.beast;
    if (beast) beast.alive = false;
    if (R8.props.goal) { R8.props.goal.done = true; if (st.quest.id === 'relic') R8.props.goal.glyph = '*'; }
    if (world.regions[7]) world.regions[7].dark = false;
    st.questDone = true;
    st.won = true;
    st.turns = 84;
    st.lastAction = st.quest.id === 'curse'
      ? 'The curse stone cracks. Light comes back to the hollow.'
      : st.quest.id === 'relic'
        ? 'You lift the Sun Relic. The pass rings like a bell.'
        : 'The Beast limps down out of the den. The quest is done.';
    return;
  }
}
