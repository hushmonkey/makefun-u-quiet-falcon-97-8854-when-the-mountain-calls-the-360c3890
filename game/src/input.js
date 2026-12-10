// Keyboard and pointer input for a turn-based game: one press is one turn, so presses are
// queued as one-shot actions and taken once by the loop. Held keys never auto-repeat a move
// (the browser's key repeat is ignored), which keeps every step deliberate.

export const ACTION = {
  NONE: 0, NORTH: 1, SOUTH: 2, WEST: 4, EAST: 8, USE: 16, WAIT: 32,
  OPT1: 64, OPT2: 128, OPT3: 256, OPT4: 512, CONFIRM: 1024, PAUSE: 2048,
};

const KEYS = new Map([
  ['ArrowUp', ACTION.NORTH], ['KeyW', ACTION.NORTH],
  ['ArrowDown', ACTION.SOUTH], ['KeyS', ACTION.SOUTH],
  ['ArrowLeft', ACTION.WEST], ['KeyA', ACTION.WEST],
  ['ArrowRight', ACTION.EAST], ['KeyD', ACTION.EAST],
  ['KeyE', ACTION.USE], ['Enter', ACTION.USE],
  ['Period', ACTION.WAIT],
  ['Digit1', ACTION.OPT1], ['Digit2', ACTION.OPT2], ['Digit3', ACTION.OPT3], ['Digit4', ACTION.OPT4],
  ['Space', ACTION.CONFIRM],
  ['KeyP', ACTION.PAUSE], ['Escape', ACTION.PAUSE],
]);

export function createInput(target) {
  let queued = 0;

  window.addEventListener('keydown', (event) => {
    const action = KEYS.get(event.code);
    if (action === undefined) return;
    if (!event.repeat) queued |= action;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    queued = 0;
  });
  target.addEventListener('pointerdown', () => {
    queued |= ACTION.CONFIRM;
  });

  return {
    /** The queued one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = queued;
      queued = 0;
      return taken;
    },
  };
}
