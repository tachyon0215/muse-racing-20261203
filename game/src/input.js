// Velocity Vale GP — keyboard and mouse input. One job: turn DOM events into a polled input state.
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'boostKey', Enter: 'confirm',
  KeyP: 'pause', KeyR: 'restart', Escape: 'pause',
};
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const state = {
    mouseX: null, mouseY: null, mouseDown: false,
    get up() { return held.has('up'); },
    get down() { return held.has('down'); },
    get left() { return held.has('left'); },
    get right() { return held.has('right'); },
    consumePressed(name) {
      if (!pressed.has(name)) return false;
      pressed.delete(name);
      return true;
    },
  };
  window.addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!held.has(name)) pressed.add(name);
    held.add(name);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) held.delete(name);
  });
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    state.mouseX = p.x; state.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    state.mouseDown = true;
    const p = toLocal(e);
    state.mouseX = p.x; state.mouseY = p.y;
    pressed.add('confirm');
  });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });
  canvas.addEventListener('mouseleave', () => { state.mouseX = null; state.mouseY = null; });
  return state;
}
