// The screenshot scenes behind ?shot=start|play|end. Each builds a real scene with the game's
// own rules and steps the physics forward, so the frame is what play really looks like and the
// same seed always gives the same frame: the title over the demo pyramid, a heavy ball caught
// mid-collapse through that pyramid, and the result panel over a finished build.
import { FIELD, STEP } from './config.js';
import { KIND_HEAVY } from './world.js';
import { SCREEN_PLAY, SCREEN_RESULT, SCREEN_TITLE } from './render.js';

function settle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    settle(world, 0.4);
    // Set a bomb off at the pyramid's base and catch the wreck mid-flight: the solver's
    // stacks are sturdy enough that dropped balls balance on them, but a blast throws
    // crates through the air exactly as it does in play.
    world.explode(FIELD.width / 2 - 130, 664 - 30);
    settle(world, 0.38);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    settle(world, 0.4);
    // A second, taller tower beside the pyramid: the finished creation.
    const base = 664;
    for (let row = 0; row < 6; row += 1) {
      const b = world.spawn('crate', 1050, base - 22 - row * 45);
      b.asleep = true;
    }
    const cap = world.spawn('plank', 1050, base - 22 - 6 * 45 + 14);
    cap.asleep = true;
    settle(world, 0.3);
    return { screen: SCREEN_RESULT };
  }
  settle(world, 0.4);
  return { screen: SCREEN_TITLE };
}
