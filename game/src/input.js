import { clamp } from './damageModel.js';

const blocked = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function installInput(canvas, gesture, action) {
  const input = {
    keys: new Set(),
    presses: new Set(),
    scheme: 'mouse',
    invert: false,
    muted: false,
    mouseX: 0,
    mouseY: 0,
    wheel: 0,
    lastJ: -Infinity,
    jettison: false,
  };

  function localPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height,
    };
  }

  function keyDown(event) {
    if (blocked.has(event.code)) {
      event.preventDefault();
    }
    gesture();
    input.keys.add(event.code);
    if (event.repeat) {
      return;
    }
    input.presses.add(event.code);
    if (event.code === 'KeyJ') {
      const now = performance.now();
      input.jettison = now - input.lastJ < 450;
      input.lastJ = input.jettison ? -Infinity : now;
    }
    action({ key: event.code });
  }

  function keyUp(event) {
    input.keys.delete(event.code);
  }

  function move(event) {
    const position = localPosition(event);
    input.mouseX = clamp((position.x - 640) / 310, -1, 1);
    input.mouseY = clamp((360 - position.y) / 210, -1, 1);
  }

  function pointerDown(event) {
    canvas.focus({ preventScroll: true });
    gesture();
    action(localPosition(event));
  }

  function wheel(event) {
    event.preventDefault();
    const amount = event.deltaMode === 0 ? Math.abs(event.deltaY) / 320 : 0.2;
    const travel = clamp(amount, 0.12, 0.42);
    input.wheel = clamp(input.wheel + Math.sign(event.deltaY) * travel, -1, 1);
  }

  function reset() {
    input.keys.clear();
    input.presses.clear();
    input.mouseX = 0;
    input.mouseY = 0;
    input.wheel = 0;
    input.jettison = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', reset);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return input;
}

export function neutralControls() {
  return {
    bank: 0,
    pitch: 0,
    throttle: 0,
    yaw: 0,
    winch: 0,
    brake: false,
    interact: false,
    interactPress: false,
    jettison: false,
    goAround: false,
  };
}

function axis(keys, positive, negative) {
  return Number(keys.has(positive)) - Number(keys.has(negative));
}

function deadZone(value) {
  return Math.abs(value) < 0.075 ? 0 : value;
}

export function readControls(input, dt) {
  const { keys, presses } = input;
  const arrowBank = axis(keys, 'ArrowRight', 'ArrowLeft');
  const arrowPitch = axis(keys, 'ArrowUp', 'ArrowDown');
  const mouse = input.scheme === 'mouse';
  const pitch = arrowPitch || (mouse ? deadZone(input.mouseY) : 0);
  const keyboardWinch = axis(keys, 'KeyF', 'KeyR');
  const controls = {
    bank: arrowBank || (mouse ? deadZone(input.mouseX) : 0),
    pitch: pitch * (input.invert ? -1 : 1),
    throttle: axis(keys, 'KeyW', 'KeyS'),
    yaw: axis(keys, 'KeyD', 'KeyA'),
    winch: keyboardWinch || Math.sign(input.wheel),
    brake: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    interact: keys.has('Space'),
    interactPress: presses.has('Space'),
    jettison: input.jettison,
    goAround: presses.has('KeyG'),
  };
  input.wheel = Math.sign(input.wheel) * Math.max(0, Math.abs(input.wheel) - dt);
  input.jettison = false;
  presses.clear();
  return controls;
}
