// When the Mountain Calls - Main Entry Point
import { BEST_KEY, SEED_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_VICTORY, SCREEN_INVENTORY, SCREEN_ENCOUNTER, SCREEN_RETURN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world.state);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();

  // Screen readers (and anyone watching the page's text) hear the screen changes
  function announce(message) {
    status.textContent = message;
  }

  function restartGame() {
    // Create new world with same seed for replayability, or new seed
    const newSeed = world.state.seed;
    const newWorld = createWorld(createRandom(newSeed));
    Object.assign(world, newWorld);
    screen = SCREEN_TITLE;
    announce('When the Mountain Calls. Press Space to begin.');
  }

  function handleAction(action) {
    if (!action) return;

    const { state } = world;

    // Global actions
    if (action === 'restart') {
      restartGame();
      return;
    }

    // Screen-specific actions
    if (screen === SCREEN_TITLE) {
      if (action === 'interact') {
        screen = SCREEN_PLAY;
        announce(`Seed: ${state.seed}. Region 1: ${state.mountain.regions[0].name}. Quest: ${state.quest.name}`);
      }
      return;
    }

    if (screen === SCREEN_OVER || screen === SCREEN_VICTORY) {
      if (action === 'interact') {
        restartGame();
      }
      return;
    }

    if (screen === SCREEN_INVENTORY) {
      if (action === 'inventory' || action === 'interact') {
        screen = state.previousScreen || SCREEN_PLAY;
        return;
      }
      // Handle inventory keys (a-z for items)
      if (/^[a-z]$/.test(action)) {
        const idx = action.charCodeAt(0) - 97;
        const item = state.player.inventory[idx];
        if (item) {
          if (event && event.shiftKey) {
            // Drop
            world.handleAction(`drop_${idx}`);
          } else if (item.type === 'consumable') {
            world.handleAction(`use_${idx}`);
          } else {
            world.handleAction(`equip_${idx}`);
          }
        }
        return;
      }
      // Shift+key for drop
      if (/^[A-Z]$/.test(action)) {
        const idx = action.charCodeAt(0) - 65;
        const item = state.player.inventory[idx];
        if (item) {
          world.handleAction(`drop_${idx}`);
        }
        return;
      }
      return;
    }

    if (screen === SCREEN_ENCOUNTER) {
      if (/^[a-z]$/.test(action)) {
        const idx = action.charCodeAt(0) - 97;
        const choice = state.encounterChoices[idx];
        if (choice) {
          world.handleAction(choice.id);
        }
        return;
      }
      return;
    }

    if (screen === SCREEN_RETURN) {
      if (action === 'return') {
        // Already in return journey, this means continue
        world.handleAction('wait');
      } else if (action === 'interact') {
        // Confirm return journey from prompt
        world.handleAction('return');
      }
      return;
    }

    // Play screen - pass to world
    world.handleAction(action);
  }

  function frame(now) {
    requestAnimationFrame(frame);

    // Process input queue
    let action;
    while ((action = input.takeAction())) {
      handleAction(action);
    }

    // Step world
    if (screen === SCREEN_PLAY || screen === SCREEN.RETURN) {
      world.step();
    }

    // Check screen transitions from world
    if (world.state.screen !== screen && [SCREEN_PLAY, SCREEN_RETURN, SCREEN_ENCOUNTER, SCREEN_INVENTORY, SCREEN_OVER, SCREEN_VICTORY].includes(world.state.screen)) {
      screen = world.state.screen;
    }

    // Check for victory
    if (world.state.victory && screen !== SCREEN_VICTORY) {
      screen = SCREEN_VICTORY;
      if (world.state.player.level > 0) {
        const score = world.state.player.level * 100 + world.state.player.kills * 10 + world.state.player.gold;
        if (score > best) {
          best = score;
          saveBest(best);
        }
      }
      announce('Victory! You have reached the summit.');
    }

    // Check for game over
    if (world.state.gameOver && screen !== SCREEN_OVER) {
      screen = SCREEN_OVER;
      announce('Game over. Press R to restart.');
    }

    // Render
    renderer.draw(world.state, screen, best);
  }

  announce('When the Mountain Calls. Press Space to begin your ascent.');
  requestAnimationFrame(frame);
}

if (shot) {
  runShot(shot);
} else {
  runGame();
}