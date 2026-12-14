// Main game entry point: boot, seed handling, turn loop, frame rendering

import { BEST_KEY } from './config.js';
import { createInput, ACTION_MOVE, ACTION_WAIT, ACTION_CONFIRM, ACTION_MENU_UP, ACTION_MENU_DOWN, ACTION_RESTART } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { createWorld, resetWorld, stepWorld, getCurrentEncounter } from './world.js';
import { createRandom, hashSeed } from './random.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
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
  world = createWorld(seedFrom(seed), seed);
  screen = SCREEN_TITLE;
  if (shotParam) {
    screen = shotParam === 'end' ? SCREEN_WIN : SCREEN_PLAY;
    stageShot(shotParam, world);
  }
}

function handleActions(actions) {
  if (!world) return;

  // Decode direction from actions (bits 4-7)
  let dir = 0;
  if (actions & ACTION_MOVE) {
    dir = (actions >> 4) & 0xF;
  }

  const isConfirm = !!(actions & ACTION_CONFIRM);
  const isWait = !!(actions & ACTION_WAIT);
  const isRestart = !!(actions & ACTION_RESTART);

  // Title screen
  if (screen === SCREEN_TITLE) {
    if (isConfirm || isWait) {
      screen = SCREEN_PLAY;
    }
    return;
  }

  // Game over / win screens
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    if (isConfirm || isRestart) {
      newRun(seedFrom(params.get('seed')));
    }
    return;
  }

  // Encounter screen
  if (screen === SCREEN_ENCOUNTER) {
    if (actions & ACTION_MENU_UP) {
      // Handled in world step
    } else if (actions & ACTION_MENU_DOWN) {
      // Handled in world step
    } else if (isConfirm) {
      // Confirm choice
    }
    // The world handles the actual encounter logic
    stepWorld(world, dir === 0 ? (isConfirm ? 5 : 0) : dir, false);
    return;
  }

  // Play screen - movement
  if (screen === SCREEN_PLAY) {
    if (isRestart) {
      newRun(seedFrom(params.get('seed')));
      return;
    }
    stepWorld(world, dir, false);
    return;
  }
}

let lastBlink = 0;
let playerBlink = true;

newRun(shotParam ? SHOT_SEED : seedFrom(seedParam));

function frame() {
  const actions = input.takeActions();
  handleActions(actions);

  // Player blink animation
  const now = performance.now();
  if (now - lastBlink > 500) {
    playerBlink = !playerBlink;
    lastBlink = now;
  }

  renderer.draw(world, screen, bestTurns(), playerBlink);
  requestAnimationFrame(frame);
}

// Shot mode for dossier screenshots
if (shotParam) {
  let painted = 0;
  const paint = () => {
    renderer.draw(world, screen, bestTurns(), true);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}

// Debug hook
window.__mountain = () => ({ world, screen });