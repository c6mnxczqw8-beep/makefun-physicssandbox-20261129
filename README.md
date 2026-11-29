[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/c6mnxczqw8-beep/makefun-physicssandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/c6mnxczqw8-beep/makefun-physicssandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Cratefall Yard — a physics sandbox game

A physics sandbox in a sunny yard. Pick a tool from the toolbar
(or keys 1–6) and click the yard:

- **Crate**, **Ball** and **Plank** spawn building pieces;
- **Heavy ball** drops a 6-tonne wrecking ball;
- **Bomb** blows a hole in whatever you built;
- **Grab** picks a body up and flings it.

A small impulse solver (gravity, stacking, friction, sleeping
bodies) runs the yard, so towers stand, lean and collapse. The
yard opens with a demo pyramid; the HUD counts the bodies and
the tallest stack, and pressing **F** shows the result panel
over your finished creation. **C** clears the yard.

The game is plain static files under `game/` (no build step, no
network). `main.ts` hands it in: it copies `game/` and
`screenshots/` to the output directory and writes the dossier.
Serve it locally with `node serve.ts`, then open
http://localhost:8080.

The screenshots are real renders of this code, staged with the
game's own `?shot=` scenes: the title over the demo pyramid, a
bomb blast caught mid-collapse, and the result panel over a
finished build.
