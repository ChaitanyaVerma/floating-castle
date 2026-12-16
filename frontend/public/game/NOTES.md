# Floating Castle Dice Kingdom

A full-screen three.js (r170) scene of a multi-level castle board game floating in the sky above the clouds. Its layout follows the user's isometric reference images, with Escher-style stairs and bridges.
Click the giant ivory dice on the centre pedestal, or wait about 8 s. It leaps up, tumbles and lands showing a face from 1 to 6, then the red knight peg hops that many squares. Its route starts at the lower-right island, climbs the stairs into the courtyard and runs around to the pedestal. At the goal the peg jumps three times with a glow pulse, then leaps back to the start. The game loops forever.

## Layout (castle.js): compact and stacked, following the reference images
- **Courtyard** (centre, y=0): a 7x7 grid of tiles, a stepped gold-trimmed pedestal for the giant dice with corner lantern pillars, a gold floor frame, railings, banners and guard pegs.
- **Upper-left terrace** (y=3): a tall tower with a teal dome, a stone archway with lanterns and a waterfall off the side. A big staircase climbs to it from the courtyard and passes over the mid ledge on support columns.
- **Mid ledge** (left, y=-1.6): a colonnade and a blue knight. Short stairs come down from the courtyard, and a long stair continues down to the lower-left island.
- **Upper-right hall**: three storeys (an open colonnade, a walled first floor with windows, a balcony and wooden awnings, and a roof terrace with a corner tower), with outside stairs and a ladder. The ancient tree grows at its right side, with roots draping over the edge.
- **Lower-left island** (y=-4.6): a reflective lily pond (ripples, lily pads, flowers, stones and floating lanterns) that spills off the edge as a waterfall, plus a small tower.
- **Lower-right island** (y=-4): the start of the route (red square), two turrets, and the route stairs up to the courtyard.
- **Islands**: every platform rests on a tapering floating rock island with loose bobbing stones. Two Escher-like clusters of tall stone columns sit at the back-left and right, one with a waterfall. A second waterfall pours from the courtyard edge.
- **Pegs**: red and blue knight pegs on round bases stand on every level.
- **Filler scenery** (not part of the board): seven extra terraces fill the gaps so the castle reads as one big mass. They are a front garden island with a cottage and trees, a right terrace with a tower, a tall back wall with two towers, a bell tower and two houses behind the domed terrace, a cottage terrace at the back-left and a hanging garden on the far left. Clumps of foliage and vines hang from the main platform corners.

## Files
- `index.html`, `style.css`: import map, full-window canvas, no text or UI.
- `js/main.js`: renderer, camera (24 degree lens, 35 degrees down, three-quarter view), OrbitControls with slow auto-drift, bloom, resize, auto-quality and the frame loop.
- `js/castle.js`: all architecture; roughly 4,000 rounded blocks in one InstancedMesh.
- `js/nature.js`: clouds and cloud sea, sky lanterns, pond decoration, waterfalls, fireflies.
- `js/dice.js`, `js/peg.js`, `js/game.js`: dice, knight pegs, game rules.
- `js/splash.js`: droplet bursts where the peg lands (a pool of 160 points; golden burst at the goal).
- `js/water.js`: reflective pond shader (waves, ripple rings, fresnel, glint).
- `js/sky.js`: sky dome, sun, moon, stars, lights and the 2-minute day-night cycle.
- `js/util.js`: seeded random, easing, block builder, GLSL noise.

Everything is generated in code. There are no images, textures, models, sounds or network requests.

## Wind and splashes (Phase 2)
- `main.js` computes one gust value (0 calm to 1 strong) each frame. It drives the pond waves (bigger, with extra choppy waves running downwind), the lanterns (pushed downwind and leaning), the banners (flap harder and faster), the clouds (drift faster) and the splash droplets.
- Every hop throws up a small burst of droplets; the last hop of a move is bigger and reaching the pedestal gives a golden burst.

## Test hooks
- `?phase=0..1` sets the starting time of day (0.25 noon, 0.5 sunset, 0.75 midnight). The default is 0.28.
- `?still=S` simulates S seconds, renders one frame and stops. It is used for screenshots without a GPU.

## Known problems
- Phase 2 was checked only with software-rendered still frames (`shots/phase2_wind.png`). The splash and wind motion have not been watched live, and the frame rate was not re-measured after adding them.
- The `./three` folder is the official three.js r170 npm package. Unused third-party files were removed because the project's linter rejected them: `examples/jsm/animation/MMDPhysics.js`, `examples/jsm/exporters/DRACOExporter.js`, `examples/jsm/loaders/3DMLoader.js` and the whole `examples/jsm/libs/` folder. Nothing in this scene uses them. If you copy in your own original `./three` folder instead, it works the same.
- `../shot.sh` and a GPU were not available in this environment. Screenshots in `./shots` were taken in software-rendered headless Chrome, so the real 1920x1080 frame rate on an M-series Mac has not been measured. The pixel ratio is capped at 1.25 and drops automatically if the frame rate falls below 40 fps.
- Banner cloth is animated on the CPU each frame. This is cheap for about 15 banners.
- The camera drift slowly circles the castle, so after a few minutes the view shows its other sides.
