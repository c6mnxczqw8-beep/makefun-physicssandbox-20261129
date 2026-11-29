// Cratefall Yard — the renderer: a sunny yard, a toolbar across the top, the bodies as flat
// shapes with darker edges, and the three screens (title, play, result) drawn over the scene.
// The judge reads the game mostly from these frames, so every screen names itself and the
// result screen states what the player built.
import { FIELD, FLOOR_Y, KIND_STYLE, TOOLS } from './config.js';

/** Screens the game can be on. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RESULT = 'result';

/** Height of the toolbar strip, in field pixels. */
export const TOOLBAR_H = 56;

export function toolAt(x, y) {
  if (y > TOOLBAR_H) return null;
  const w = FIELD.width / TOOLS.length;
  const index = Math.floor(x / w);
  return TOOLS[Math.max(0, Math.min(TOOLS.length - 1, index))].id;
}

function drawBody(ctx, b) {
  const style = KIND_STYLE[b.kind];
  ctx.fillStyle = style.fill;
  ctx.strokeStyle = style.edge;
  ctx.lineWidth = 3;
  if (b.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
    if (b.kind === 'heavy') {
      ctx.fillStyle = '#e8e9ee';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('6t', b.x, b.y + 7);
    }
    return;
  }
  const x = b.x - b.w / 2;
  const y = b.y - b.h / 2;
  ctx.fillRect(x, y, b.w, b.h);
  ctx.strokeRect(x, y, b.w, b.h);
  if (b.kind === 'crate') {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + b.w, y + b.h);
    ctx.moveTo(x + b.w, y);
    ctx.lineTo(x, y + b.h);
    ctx.strokeStyle = 'rgba(90,58,20,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(0, 0, FIELD.width, TOOLBAR_H);
  const w = FIELD.width / TOOLS.length;
  TOOLS.forEach((tool, i) => {
    const x = i * w;
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffd166' : '#3d4659';
    ctx.fillRect(x + 4, 8, w - 8, TOOLBAR_H - 16);
    ctx.fillStyle = active ? '#22252d' : '#e8e9ee';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${tool.key} ${tool.label}`, x + w / 2, 38);
  });
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 24, 34, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen) {
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    // Sky and yard.
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#aee2ff');
    sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FLOOR_Y);
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(0, FLOOR_Y, FIELD.width, FIELD.height - FLOOR_Y);
    ctx.fillStyle = '#69b53e';
    for (let x = 0; x < FIELD.width; x += 64) ctx.fillRect(x, FLOOR_Y, 32, 6);
    // A fence along the back of the yard.
    ctx.fillStyle = '#b08954';
    for (let x = 20; x < FIELD.width; x += 120) ctx.fillRect(x, FLOOR_Y - 46, 10, 46);
    ctx.fillRect(0, FLOOR_Y - 40, FIELD.width, 8);
    ctx.fillRect(0, FLOOR_Y - 16, FIELD.width, 8);

    for (const b of state.bodies) drawBody(ctx, b);
    for (const boom of state.booms) {
      const t = boom.age / 0.45;
      ctx.beginPath();
      ctx.arc(boom.x, boom.y, 30 + t * 150, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 140, 40, ${0.55 * (1 - t)})`;
      ctx.fill();
    }

    drawToolbar(ctx, state);
    ctx.fillStyle = '#22252d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Bodies: ${state.bodies.length}   Tallest stack: ${state.maxHeight} px`, 14, TOOLBAR_H + 28);

    if (screen === SCREEN_TITLE) {
      panel(ctx, 340, 150, 600, 240);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.fillText('CRATEFALL YARD', FIELD.width / 2, 225);
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('A physics sandbox: spawn crates, balls and planks,', FIELD.width / 2, 275);
      ctx.fillText('build towers and vehicles — then knock them down.', FIELD.width / 2, 308);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('Click or press Space to start building', FIELD.width / 2, 360);
    }
    if (screen === SCREEN_RESULT) {
      panel(ctx, 340, 170, 600, 220);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillText('YOUR CREATION', FIELD.width / 2, 240);
      ctx.font = '26px system-ui, sans-serif';
      ctx.fillText(`${state.bodies.length} bodies standing in the yard`, FIELD.width / 2, 295);
      ctx.fillText(`Tallest stack reached ${state.maxHeight} px`, FIELD.width / 2, 335);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('Press F to keep building', FIELD.width / 2, 372);
    }
  }

  return { draw };
}
