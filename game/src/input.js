// Keyboard and pointer input for ASCII roguelike
export const ACTION_START = 1;
export const ACTION_INVENTORY = 2;
export const ACTION_PICKUP = 4;
export const ACTION_INTERACT = 8;
export const ACTION_WAIT = 16;
export const ACTION_DESCEND = 32;
export const ACTION_ASCEND = 64;
export const ACTION_RETURN = 128;
export const ACTION_RESTART = 256;

const KEY_MAP = {
  // Movement
  'ArrowUp': 'up',
  'ArrowDown': 'down',
  'ArrowLeft': 'left',
  'ArrowRight': 'right',
  'KeyW': 'up',
  'KeyS': 'down',
  'KeyA': 'left',
  'KeyD': 'right',
  // Actions
  'Space': 'interact',
  'Enter': 'interact',
  'KeyI': 'inventory',
  'KeyG': 'pickup',
  'KeyZ': 'wait',
  'Period': 'wait',
  'KeyD': 'descend', // D for descend (also right)
  'KeyU': 'ascend',  // U for ascend
  'KeyR': 'return',
  'Escape': 'inventory', // Escape closes inventory or opens it
};

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const RESTART_KEYS = new Set(['KeyR', 'KeyN']);

export function createInput(target) {
  const actionQueue = [];
  let lastAction = 0;

  const handleKeyDown = (event) => {
    const action = KEY_MAP[event.code];
    if (action) {
      event.preventDefault();
      // For movement, don't queue if it's a repeat
      if (['up', 'down', 'left', 'right'].includes(action)) {
        if (!event.repeat) {
          actionQueue.push(action);
        }
      } else {
        actionQueue.push(action);
      }
    } else if (CONFIRM_KEYS.has(event.code)) {
      event.preventDefault();
      if (!event.repeat) actionQueue.push('interact');
    } else if (RESTART_KEYS.has(event.code) && event.shiftKey) {
      // Shift+R or Shift+N for restart
      event.preventDefault();
      if (!event.repeat) actionQueue.push('restart');
    }
  };

  const handleKeyUp = (event) => {
    // Could track held keys for repeat movement
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', () => {
    // Clear on blur
  });

  // Click/tap to confirm
  target.addEventListener('pointerdown', () => {
    actionQueue.push('interact');
  });

  return {
    /** Get the next action from the queue. */
    takeAction() {
      return actionQueue.shift() || null;
    },

    /** Check if an action is available without consuming it. */
    peekAction() {
      return actionQueue[0] || null;
    },

    /** Clear the action queue. */
    clear() {
      actionQueue.length = 0;
    },
  };
}