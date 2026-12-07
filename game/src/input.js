// Starlight Survey — input.js
// One job: keyboard and mouse state, plus the on-screen buttons the
// renderer draws (SCAN, dock actions). The game loop reads this, never
// the DOM directly.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last consume (edge trigger)
    mouse: { x: 0, y: 0, clicked: false, down: false },
    buttons: [], // {x, y, w, h, id} registered each frame by the renderer
  };

  const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];

  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    input.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (e) => {
    updateMouse(e);
    input.mouse.down = true;
  });
  window.addEventListener('mouseup', (e) => {
    updateMouse(e);
    if (input.mouse.down) input.mouse.clicked = true;
    input.mouse.down = false;
  });

  return input;
}

export function keyDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

export function keyPressed(input, ...names) {
  return names.some((n) => input.pressed.has(n));
}

// Consume the edge-triggered presses after each frame.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.buttons = [];
}

// Which registered button (if any) the mouse just clicked.
export function clickedButton(input) {
  if (!input.mouse.clicked) return null;
  for (const b of input.buttons) {
    if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
      && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
      return b.id;
    }
  }
  return null;
}

export function registerButton(input, id, x, y, w, h) {
  input.buttons.push({ id, x, y, w, h });
}

export function hoverButton(input, id) {
  const b = input.buttons.find((bb) => bb.id === id);
  if (!b) return false;
  return input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
    && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h;
}
