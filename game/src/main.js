// Boot and the one loop: the world advances in fixed 1/60 s steps (several in a slow frame,
// none in a fast one) and the renderer paints what is there. Clicks on the toolbar pick a
// tool; clicks in the yard use it — spawn a body, drop a bomb, or grab a body and fling it.
// F (or the Finish button state) shows the result panel over the finished build.
//
// ?seed=N fixes any randomness. ?shot=start|play|end (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, KIND_BALL, KIND_CRATE } from './world.js';
import { ACTION_CLEAR, ACTION_CONFIRM, ACTION_FINISH, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_RESULT, SCREEN_TITLE, toolAt, TOOLBAR_H } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let drag = null; // {body, lastX, lastY, vx, vy}
  world.reset();

  canvas.addEventListener('toolkey', (event) => {
    world.state.tool = event.detail;
  });

  function announce(message) {
    status.textContent = message;
  }

  function handlePointer() {
    const p = input.pointer();
    if (!p) return;
    if (p.down) {
      const tool = toolAt(p.x, p.y);
      if (tool) {
        world.state.tool = tool;
        announce(`Tool: ${TOOLS.find((t) => t.id === tool).label}.`);
        return;
      }
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        announce('Building. Click the yard to spawn; F shows your creation.');
        return;
      }
      if (screen !== SCREEN_PLAY) return;
      const tool2 = world.state.tool;
      if (tool2 === 'bomb') {
        world.explode(p.x, p.y);
        announce('Boom.');
      } else if (tool2 === 'grab') {
        const body = world.bodyAt(p.x, p.y);
        if (body) {
          drag = { body, lastX: p.x, lastY: p.y, vx: 0, vy: 0 };
          body.asleep = false;
          world.state.grabbedId = body.id;
        }
      } else {
        world.spawn(tool2, p.x, Math.max(p.y, TOOLBAR_H + 30));
      }
      return;
    }
    if (p.released && drag) {
      drag.body.vx = drag.vx;
      drag.body.vy = drag.vy;
      world.state.grabbedId = 0;
      drag = null;
    }
  }

  function moveDrag() {
    if (!drag) return;
    const p = input.peekPointer();
    if (!p || !p.down) return;
    drag.vx = (p.x - drag.lastX) * 22;
    drag.vy = (p.y - drag.lastY) * 22;
    drag.body.x = p.x;
    drag.body.y = p.y;
    drag.body.vx = 0;
    drag.body.vy = 0;
    drag.lastX = p.x;
    drag.lastY = p.y;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      announce('Building.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) {
      world.spawn(Math.random() < 0.5 ? KIND_CRATE : KIND_BALL, 140 + Math.random() * 1000, 90);
    }
    if (actions & ACTION_FINISH) {
      screen = screen === SCREEN_RESULT ? SCREEN_PLAY : SCREEN_RESULT;
      announce(screen === SCREEN_RESULT ? 'Your creation.' : 'Building.');
    }
    if (actions & ACTION_CLEAR && screen === SCREEN_PLAY) {
      world.clear();
      announce('Yard cleared.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handlePointer();
    moveDrag();
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen);
  }

  announce('Cratefall Yard. Click or press Space to start building.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
