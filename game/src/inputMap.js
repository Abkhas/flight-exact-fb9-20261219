// Keyboard and mouse input. Held keys give axes; one-shot presses are queued so a
// press between frames is never lost. Mouse coordinates are mapped into the fixed
// 1024x640 logical frame.

const GAME_KEYS = new Set([
  'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyR', 'KeyF', 'Space', 'Enter',
  'Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3',
  'KeyC', 'KeyV', 'KeyG', 'KeyL', 'KeyB', 'KeyN', 'KeyP', 'KeyM', 'Escape',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export function createInput(canvas) {
  const held = new Set();
  let pressed = [];
  const mouse = { x: 512, y: 320, down: false, clicked: false, inside: false };

  function toLogical(event) {
    const r = canvas.getBoundingClientRect();
    const x = ((event.clientX - r.left) / Math.max(1, r.width)) * 1024;
    const y = ((event.clientY - r.top) / Math.max(1, r.height)) * 640;
    return { x, y };
  }

  window.addEventListener('keydown', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    if (!event.repeat) pressed.push(event.code);
    held.add(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow') || event.code === 'Enter') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.inside = true;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // pointer capture is optional
    }
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  const release = (event) => {
    mouse.down = false;
    try {
      if (event && event.pointerId != null) canvas.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });

  return {
    mouse,
    isHeld(code) {
      return held.has(code);
    },
    axis(negCodes, posCodes) {
      const neg = negCodes.some((c) => held.has(c)) ? 1 : 0;
      const pos = posCodes.some((c) => held.has(c)) ? 1 : 0;
      return pos - neg;
    },
    pitchAxis() {
      return (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
    },
    rollAxis() {
      return (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
    },
    throttleAxis() {
      return (held.has('KeyR') ? 1 : 0) - (held.has('KeyF') ? 1 : 0);
    },
    takePressed() {
      const out = pressed;
      pressed = [];
      return out;
    },
    consumePress(code) {
      const idx = pressed.indexOf(code);
      if (idx === -1) return false;
      pressed.splice(idx, 1);
      return true;
    },
    clearPressed() {
      pressed = [];
    },
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y };
    },
    clearClick() {
      mouse.clicked = false;
    },
  };
}
