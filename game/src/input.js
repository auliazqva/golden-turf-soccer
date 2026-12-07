// Keyboard and mouse input: movement keys, sprint, pass, shoot, tackle, restart.
// The game reads a plain snapshot each step, so staged (autopilot) play can feed
// the very same shape in place of a human.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  function code(event) {
    return event.code || event.key;
  }

  window.addEventListener('keydown', (event) => {
    const c = code(event);
    if (!keys.has(c)) pressed.add(c);
    keys.add(c);
    if (c.startsWith('Arrow') || c === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(code(event)));
  window.addEventListener('blur', () => keys.clear());

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('pointermove', toGame);
  canvas.addEventListener('pointerdown', (event) => {
    toGame(event);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    /** Snapshot for one simulation step; `consume` clears one-shot presses. */
    read() {
      const moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const moveY = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return {
        moveX,
        moveY,
        sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        pass: pressed.has('KeyK') || pressed.has('Space'),
        shoot: pressed.has('KeyL') || mouse.clicked,
        tackle: pressed.has('KeyJ'),
        start: pressed.has('Enter') || pressed.has('Space'),
        restart: pressed.has('KeyR'),
        mouseX: mouse.x,
        mouseY: mouse.y,
        mouseDown: mouse.down,
      };
    },
    consume() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}

/** An idle input snapshot, for staged scenes that drive players themselves. */
export function idleInput() {
  return {
    moveX: 0, moveY: 0, sprint: false, pass: false, shoot: false,
    tackle: false, start: false, restart: false, mouseX: 0, mouseY: 0, mouseDown: false,
  };
}
