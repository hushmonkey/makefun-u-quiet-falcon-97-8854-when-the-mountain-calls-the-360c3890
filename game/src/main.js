// Boot, seed choice, turn handling and the frame loop. main.ts is the harness entrypoint the
// bundle looks for; this module owns the run and hands the world to render.js every frame.
// A seed can be given as ?seed=42 (or ?seed=ridge) and a screenshot staged with ?shot=.
// The shots use the fixed seed 1861 (quest: Break the Hollow Curse needs the Storm Lantern).
import { BEST_KEY } from './config.js';
import { createInput, ACTION } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createWorld } from './world.js';
import { hashSeed } from './random.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const shotParam = params.get('shot');
const SHOT_SEED = 1861;

function seedFrom(param) {
  if (param === null || param === '') return Math.floor(Math.random() * 900000) + 1000;
  const n = Number(param);
  return Number.isFinite(n) ? (n | 0) : hashSeed(param);
}

function bestTurns() {
  try {
    const v = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

function saveBest(turns) {
  try {
    localStorage.setItem(BEST_KEY, String(turns));
  } catch {
    // storage is a nicety, never a reason to stop the run
  }
}

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

let world;
let screen;

function newRun(seed) {
  world = createWorld(seed);
  screen = SCREEN_TITLE;
  if (shotParam) {
    screen = shotParam === 'end' ? SCREEN_OVER : SCREEN_PLAY;
    stageShot(world, shotParam);
  }
}

function handleActions(actions) {
  const st = world.state;

  if (screen === SCREEN_TITLE) {
    if (actions & ACTION.CONFIRM) screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_OVER) {
    if (actions & ACTION.CONFIRM) newRun(seedFrom(params.get('seed')));
    return;
  }

  if (st.encounter) {
    if (actions & ACTION.OPT1) world.encounterAction('strike');
    else if (actions & ACTION.OPT2) world.encounterAction('sidestep');
    else if (actions & ACTION.OPT3) world.encounterAction('flare');
    else if (actions & ACTION.OPT4) world.encounterAction('flee');
    if (world.state.won || world.state.dead) {
      screen = SCREEN_OVER;
      if (world.state.won) saveBest(world.state.turns);
    }
    return;
  }

  let moved = false;
  if (actions & ACTION.NORTH) { world.move(0, -1); moved = true; }
  else if (actions & ACTION.SOUTH) { world.move(0, 1); moved = true; }
  else if (actions & ACTION.WEST) { world.move(-1, 0); moved = true; }
  else if (actions & ACTION.EAST) { world.move(1, 0); moved = true; }
  else if (actions & ACTION.WAIT) { world.move(0, 0); moved = true; }
  if ((actions & ACTION.USE) && !moved) world.interact();
  if (actions & ACTION.CONFIRM) newRun(seedFrom(params.get('seed')));

  if (world.state.won || world.state.dead) {
    screen = SCREEN_OVER;
    if (world.state.won) saveBest(world.state.turns);
  }
}

newRun(shotParam ? SHOT_SEED : seedFrom(seedParam));

function frame() {
  handleActions(input.takeActions());
  renderer.draw(world, screen, bestTurns());
  requestAnimationFrame(frame);
}

// Shot mode (the kit screenshot harness): stage once, paint twice, then signal ready.
if (shotParam) {
  let painted = 0;
  const paint = () => {
    renderer.draw(world, screen, bestTurns());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}

// A hook for the screenshot script and for anyone curious in the console: the live world.
window.__mountain = () => ({ world, screen });
