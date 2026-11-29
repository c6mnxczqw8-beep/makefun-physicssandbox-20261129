// Cratefall Yard — the physics world: bodies (crates, balls, planks, heavy balls) fall, stack,
// slide and topple under a small impulse solver. Boxes are axis-aligned and circles are true
// circles; collisions push bodies apart along the smallest overlap and trade velocity by mass,
// with a little friction so towers can stand and a sleep rule so they settle.
import { FIELD, FLOOR_Y, GRAVITY, SLEEP_SPEED } from './config.js';

/** Body kinds. */
export const KIND_CRATE = 'crate';
export const KIND_BALL = 'ball';
export const KIND_PLANK = 'plank';
export const KIND_HEAVY = 'heavy';

/** Events step() can report (bit flags). */
export const EVENT_BOOM = 1;
export const EVENT_SPAWN = 2;

let nextId = 1;

function makeBody(kind, x, y) {
  const id = nextId;
  nextId += 1;
  if (kind === KIND_BALL) return { id, kind, shape: 'circle', x, y, r: 22, vx: 0, vy: 0, mass: 1, rest: 0.25, asleep: false };
  if (kind === KIND_HEAVY) return { id, kind, shape: 'circle', x, y, r: 26, vx: 0, vy: 0, mass: 6, rest: 0.1, asleep: false };
  if (kind === KIND_PLANK) return { id, kind, shape: 'box', x, y, w: 150, h: 18, vx: 0, vy: 0, mass: 1.4, rest: 0.05, asleep: false };
  return { id, kind: KIND_CRATE, shape: 'box', x, y, w: 44, h: 44, vx: 0, vy: 0, mass: 1.6, rest: 0.05, asleep: false };
}

function halfExtents(b) {
  return b.shape === 'circle' ? { hw: b.r, hh: b.r } : { hw: b.w / 2, hh: b.h / 2 };
}

/** Push two overlapping bodies apart and trade their velocities along the push direction. */
function collidePair(a, b) {
  const ea = halfExtents(a);
  const eb = halfExtents(b);
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  const overlapX = ea.hw + eb.hw - Math.abs(dx);
  const overlapY = ea.hh + eb.hh - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return;
  // Circles use the true centre distance when they overlap deeply on both axes.
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dist = Math.hypot(dx, dy) || 0.001;
    const need = a.r + b.r - dist;
    if (need <= 0) return;
    dx /= dist; dy /= dist;
    separate(a, b, dx * need, dy * need);
    impulse(a, b, dx, dy);
    return;
  }
  if (overlapX < overlapY) {
    separate(a, b, Math.sign(dx || 1) * overlapX, 0);
    impulse(a, b, Math.sign(dx || 1), 0);
  } else {
    separate(a, b, 0, Math.sign(dy || 1) * overlapY);
    impulse(a, b, 0, Math.sign(dy || 1));
  }
}

function separate(a, b, px, py) {
  const total = a.mass + b.mass;
  const aShare = b.mass / total;
  const bShare = a.mass / total;
  a.x -= px * aShare; a.y -= py * aShare;
  b.x += px * bShare; b.y += py * bShare;
  a.asleep = false; b.asleep = false;
}

function impulse(a, b, nx, ny) {
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const rel = rvx * nx + rvy * ny;
  if (rel > 0) return;
  const rest = Math.min(a.rest, b.rest);
  const j = (-(1 + rest) * rel) / (1 / a.mass + 1 / b.mass);
  a.vx -= (j / a.mass) * nx; a.vy -= (j / a.mass) * ny;
  b.vx += (j / b.mass) * nx; b.vy += (j / b.mass) * ny;
  // Friction along the contact: bleed sideways speed so stacks do not skate.
  const tx = -ny; const ty = nx;
  const slide = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
  const f = slide * 0.12;
  a.vx += f * tx * (b.mass / (a.mass + b.mass)); a.vy += f * ty * (b.mass / (a.mass + b.mass));
  b.vx -= f * tx * (a.mass / (a.mass + b.mass)); b.vy -= f * ty * (a.mass / (a.mass + b.mass));
}

/** A demo structure for the title screen and the screenshot scenes: a pyramid with a plank roof. */
export function buildDemoScene(world) {
  const s = world.state;
  s.bodies.length = 0;
  const base = FLOOR_Y;
  const cx = FIELD.width / 2;
  for (let row = 0; row < 4; row += 1) {
    const n = 5 - row;
    for (let i = 0; i < n; i += 1) {
      const b = makeBody(KIND_CRATE, cx + (i - (n - 1) / 2) * 47, base - 22 - row * 45);
      b.asleep = true;
      s.bodies.push(b);
    }
  }
  const roof = makeBody(KIND_PLANK, cx, base - 22 - 4 * 45 + 14);
  roof.asleep = true;
  s.bodies.push(roof);
  const ball = makeBody(KIND_BALL, cx - 330, base - 22);
  ball.asleep = true;
  s.bodies.push(ball);
  const ball2 = makeBody(KIND_BALL, cx + 330, base - 22);
  ball2.asleep = true;
  s.bodies.push(ball2);
}

export function createWorld(random) {
  const state = {
    bodies: [],
    tool: KIND_CRATE,
    booms: [], // {x, y, age} explosion flashes, purely visual
    spawned: 0,
    maxHeight: 0,
    grabbedId: 0,
  };

  function spawn(kind, x, y) {
    const b = makeBody(kind, x, y);
    state.bodies.push(b);
    state.spawned += 1;
    return b;
  }

  function explode(x, y) {
    state.booms.push({ x, y, age: 0 });
    const radius = 170;
    state.bodies = state.bodies.filter((b) => Math.hypot(b.x - x, b.y - y) > radius * 0.45);
    for (const b of state.bodies) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius * 1.6) {
        const push = (1 - d / (radius * 1.6)) * 620;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push - 180;
        b.asleep = false;
      }
    }
  }

  function step(dt) {
    let events = 0;
    for (const boom of state.booms) boom.age += dt;
    state.booms = state.booms.filter((b) => b.age < 0.45);

    for (const b of state.bodies) {
      if (b.asleep) continue;
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const e = halfExtents(b);
      if (b.x < e.hw) { b.x = e.hw; b.vx = Math.abs(b.vx) * b.rest; }
      if (b.x > FIELD.width - e.hw) { b.x = FIELD.width - e.hw; b.vx = -Math.abs(b.vx) * b.rest; }
      if (b.y > FLOOR_Y - e.hh) {
        b.y = FLOOR_Y - e.hh;
        b.vy = -Math.abs(b.vy) * b.rest;
        b.vx *= 0.82;
        if (Math.abs(b.vy) < 26) b.vy = 0;
      }
      if (b.y < e.hh) { b.y = e.hh; b.vy = Math.abs(b.vy) * b.rest; }
    }
    // Two relaxation passes are enough for yard-sized stacks.
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < state.bodies.length; i += 1) {
        for (let j = i + 1; j < state.bodies.length; j += 1) {
          collidePair(state.bodies[i], state.bodies[j]);
        }
      }
    }
    for (const b of state.bodies) {
      if (b.id === state.grabbedId) continue;
      const resting = b.y + halfExtents(b).hh >= FLOOR_Y - 1 || state.bodies.some((o) => o !== b && o.asleep && Math.abs(o.x - b.x) < (halfExtents(o).hw + halfExtents(b).hw) && Math.abs((o.y - halfExtents(o).hh) - (b.y + halfExtents(b).hh)) < 3);
      if (resting && Math.hypot(b.vx, b.vy) < SLEEP_SPEED) {
        b.vx = 0; b.vy = 0; b.asleep = true;
      }
    }
    let top = 0;
    for (const b of state.bodies) top = Math.max(top, FLOOR_Y - (b.y - halfExtents(b).hh));
    state.maxHeight = Math.max(state.maxHeight, Math.round(top));
    return events;
  }

  return {
    state,
    random,
    reset() {
      state.bodies = [];
      state.booms = [];
      state.spawned = 0;
      state.maxHeight = 0;
      state.grabbedId = 0;
      buildDemoScene(this);
    },
    spawn,
    explode,
    step,
    bodyAt(x, y) {
      for (let i = state.bodies.length - 1; i >= 0; i -= 1) {
        const b = state.bodies[i];
        const e = halfExtents(b);
        if (Math.abs(x - b.x) <= e.hw && Math.abs(y - b.y) <= e.hh) return b;
      }
      return null;
    },
    clear() {
      state.bodies = [];
      state.booms = [];
    },
  };
}
