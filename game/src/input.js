// Keyboard and mouse for Starlight Cartographer.
// WASD or arrows thrust (with drift), Space scans, Enter confirms,
// P pauses, R restarts from an end screen. Clicking a planet targets it
// (and scans it when in range); clicking the station targets home.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_RESTART = 8;

const THRUST_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let mouseHeld = false;

  function keyName(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(keyName(event));
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    mouseHeld = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    mouseHeld = false;
  });

  return {
    /** The thrust vector this frame, each axis in -1..1. */
    thrust() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = THRUST_KEYS[code];
        if (dir) {
          x += dir[0];
          y += dir[1];
        }
      }
      return { x, y };
    },
    /** Whether Space or the mouse button is held: holding either runs the scan beam. */
    scanHeld() {
      return keys.has('Space') || mouseHeld;
    },
    /** One-shot actions since the last call, as a bitmask. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest click in canvas pixels, or null; cleared when read. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
