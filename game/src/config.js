// Cratefall Yard — shared constants: the field, the fixed physics step, gravity and the tools.
// The yard is a 1280x720 stage; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };
/** The ground line every body lands on. */
export const FLOOR_Y = 664;
/** Fixed physics step, seconds: the world only ever advances by this much at a time. */
export const STEP = 1 / 60;
/** Downward pull, pixels per second squared. */
export const GRAVITY = 1500;
/** Bodies slower than this (px/s) while resting are put to sleep so stacks settle. */
export const SLEEP_SPEED = 8;

/** The spawn tools, in toolbar order. Keys 1-6 select them too. */
export const TOOLS = [
  { id: 'crate', label: 'Crate', key: '1' },
  { id: 'ball', label: 'Ball', key: '2' },
  { id: 'plank', label: 'Plank', key: '3' },
  { id: 'heavy', label: 'Heavy ball', key: '4' },
  { id: 'bomb', label: 'Bomb', key: '5' },
  { id: 'grab', label: 'Grab', key: '6' },
];

/** Body colours by kind, drawn flat with a darker edge. */
export const KIND_STYLE = {
  crate: { fill: '#c98d4b', edge: '#8a5a24' },
  ball: { fill: '#5aa2e0', edge: '#2f6db0' },
  plank: { fill: '#a9713a', edge: '#6f451c' },
  heavy: { fill: '#5a5f6e', edge: '#33363f' },
};
