// Input handling

export const ACTION_MOVE = 1;
export const ACTION_WAIT = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MENU_UP = 16;
export const ACTION_MENU_DOWN = 32;
export const ACTION_RESTART = 64;

const KEY_MAP = {
  'ArrowUp': 2, 'ArrowDown': 8, 'ArrowLeft': 4, 'ArrowRight': 6,
  'KeyW': 2, 'KeyS': 8, 'KeyA': 4, 'KeyD': 6,
  'KeyH': 4, 'KeyJ': 8, 'KeyK': 2, 'KeyL': 6, // vim
  'Numpad8': 2, 'Numpad2': 8, 'Numpad4': 4, 'Numpad6': 6,
  'Numpad7': 1, 'Numpad9': 3, 'Numpad1': 7, 'Numpad3': 9,
  'Numpad5': 5, 'Numpad0': 0,
  'Space': 0, 'Enter': 5, 'KeyE': 5,
  'KeyP': 0, 'Escape': 0,
  'KeyR': 0,
};

export function createInput(canvas) {
  const pressed = new Set();
  const actions = 0;
  let lastActions = 0;

  function onKeyDown(e) {
    const code = e.code;
    if (KEY_MAP[code] !== undefined) {
      e.preventDefault();
      pressed.add(code);
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    pressed.delete(code);
  }

  function onBlur() {
    pressed.clear();
  }

  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // Touch/mouse for mobile - simple click to move toward cursor
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    if (Math.abs(dx) > Math.abs(dy)) {
      pressed.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      setTimeout(() => pressed.delete(dx > 0 ? 'ArrowRight' : 'ArrowLeft'), 100);
    } else {
      pressed.add(dy > 0 ? 'ArrowDown' : 'ArrowUp');
      setTimeout(() => pressed.delete(dy > 0 ? 'ArrowDown' : 'ArrowUp'), 100);
    }
  });

  return {
    takeActions() {
      let a = 0;
      for (const code of pressed) {
        const action = KEY_MAP[code];
        if (action !== undefined) {
          if (action >= 1 && action <= 9) {
            a |= ACTION_MOVE | (action << 4); // encode direction in bits 4-7
          } else if (action === 0) {
            a |= ACTION_CONFIRM | ACTION_WAIT;
          }
        }
      }
      // Detect new presses for menu navigation
      const newActions = a & ~lastActions;
      lastActions = a;
      return a | (newActions << 16);
    },
    direction() {
      for (const code of pressed) {
        const dir = KEY_MAP[code];
        if (dir >= 1 && dir <= 9) return dir;
      }
      return 0;
    },
    destroy() {
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}