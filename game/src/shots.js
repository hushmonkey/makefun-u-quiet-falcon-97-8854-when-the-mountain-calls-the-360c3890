// Screenshot staging for When the Mountain Calls
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ENCOUNTER, SCREEN_RETURN, SCREEN_VICTORY, SCREEN_OVER } from './render.js';
import { stageShot as worldStageShot } from './world.js';

/**
 * Set up the world for a specific screenshot scene.
 * Scenes: start, play, encounter, return, end
 */
export function stageShot(name, state) {
  switch (name) {
    case 'start':
      state.screen = SCREEN_TITLE;
      return { screen: SCREEN_TITLE, best: 0 };

    case 'play':
      // Mid-game: region 3, floor 1, with some gear
      worldStageShot('play', state);
      return { screen: SCREEN_PLAY, best: 1250 };

    case 'encounter':
      // Tactical encounter with Orc
      worldStageShot('encounter', state);
      return { screen: SCREEN_ENCOUNTER, best: 1800 };

    case 'return':
      // Return journey - corrupted floors
      worldStageShot('return', state);
      return { screen: SCREEN_RETURN, best: 2500 };

    case 'end':
      // Victory at summit
      worldStageShot('end', state);
      return { screen: SCREEN_VICTORY, best: 3500 };

    default:
      state.screen = SCREEN_TITLE;
      return { screen: SCREEN_TITLE, best: 0 };
  }
}