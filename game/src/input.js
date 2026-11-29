// Cratefall Yard — input: the mouse works the toolbar and the yard (click to spawn, drag to
// grab and fling), the number keys and Q/E switch tools, and Space drops a crate from the sky.
// Positions are reported in field coordinates; the renderer owns the scale.
import { FIELD, TOOLS } from './config.js';

/** One-shot actions takeActions() can report (bit flags). */
export const ACTION_CONFIRM = 1;
export const ACTION_FINISH = 2;
export const ACTION_CLEAR = 4;

export function createInput(canvas) {
  let actions = 0;
  let pointer = null; // {x, y, down, downX, downY, downAt}
  const keys = new Set();

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    pointer = { ...p, down: true, downX: p.x, downY: p.y, downAt: performance.now() };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointer) return;
    const p = toField(event);
    pointer.x = p.x; pointer.y = p.y;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointer) return;
    const p = toField(event);
    pointer = { ...p, down: false, downX: pointer.downX, downY: pointer.downY, downAt: pointer.downAt, released: true };
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyF') actions |= ACTION_FINISH;
    if (event.code === 'KeyC') actions |= ACTION_CLEAR;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) canvas.dispatchEvent(new CustomEvent('toolkey', { detail: tool.id }));
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    pointer() {
      const p = pointer;
      if (p && p.released) pointer = null;
      return p;
    },
    peekPointer() {
      return pointer;
    },
  };
}
