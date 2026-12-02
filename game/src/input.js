// Keyboard and mouse: held keys for walking, a one-shot queue for verbs, and the pointer's
// canvas position so a click on a bed does the same thing E does.

export const held = new Set();
const queue = [];
export const pointer = { x: 640, y: 360, down: false };
let canvasEl = null;

const VERB_KEYS = new Set(['KeyE', 'KeyB', 'KeyN', 'KeyF', 'KeyR', 'Space', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8']);

export function attachInput(canvas) {
  canvasEl = canvas;
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    if (VERB_KEYS.has(event.code)) queue.push(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    window.__lastPointerEvent = [event.clientX, event.clientY];
    const p = toCanvas(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    queue.push('PointerDown');
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

function toCanvas(event) {
  const rect = canvasEl.getBoundingClientRect();
  const sx = canvasEl.width / rect.width;
  const sy = canvasEl.height / rect.height;
  return { x: (event.clientX - rect.left) * sx, y: (event.clientY - rect.top) * sy };
}

/** One-shot verbs since the last frame, in order. */
export function drainQueue() {
  const copy = queue.slice();
  queue.length = 0;
  return copy;
}

export const debugQueue = queue;

export function clearQueue() {
  queue.length = 0;
}

export function axis() {
  let dx = 0;
  let dy = 0;
  if (held.has('KeyA') || held.has('ArrowLeft')) dx -= 1;
  if (held.has('KeyD') || held.has('ArrowRight')) dx += 1;
  if (held.has('KeyW') || held.has('ArrowUp')) dy -= 1;
  if (held.has('KeyS') || held.has('ArrowDown')) dy += 1;
  return { dx, dy };
}
