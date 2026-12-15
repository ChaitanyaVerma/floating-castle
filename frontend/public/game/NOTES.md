# Floating Castle Dice Kingdom

A full-screen three.js (r170) scene of a multi-level castle board game floating in the sky above the clouds. Its layout follows the user's isometric reference images, with Escher-style stairs and bridges.
Click the giant ivory dice on the centre pedestal, or wait about 8 s. It leaps up, tumbles and lands showing a face from 1 to 6, then the red knight peg hops that many squares. Its route starts at the lower-right wing, climbs the stairs into the courtyard and runs around to the pedestal. At the goal the peg jumps three times with a glow pulse, then leaps back to the start. The game loops forever.

## Layout (castle.js)
- **Courtyard** (centre, y=0): a 7x7 grid of tiles, a stepped gold-trimmed pedestal with corner lantern pillars, a gold floor frame, railings, banners and guard pegs.
- **Upper-left wing**: a keep with a teal dome, a stone archway over the stairs, a water channel and a waterfall.
- **Upper-right wing**: a two-storey colonnade hall with a ladder, and an ancient tree with a twisted double trunk, roots draping over the edge, hanging vines and a waterfall.
- **Lower-left wing**: a reflective lily pond (Reflector water with ripples, lily pads, flowers, mossy stones and two floating lanterns) that spills off the edge as a waterfall, plus a small tower.
- **Lower-right wing**: the start of the route (red square) and two turrets.
- **Connections**: four stone staircases on support pillars join each wing to the courtyard. A stone bridge runs behind (upper-left to upper-right, passing under the hall), and a wooden bridge runs in front (lower-left to lower-right).
- **Islands**: every platform rests on a tapering floating rock island with loose bobbing stones. Two clusters of tall stone columns, one with a waterfall, fill the side gaps.
- **Pegs**: red and blue knight pegs on round bases stand on several levels.

## Files
- `index.html`, `style.css`: import map, full-window canvas, no text or UI.
- `js/main.js`: renderer, camera (24 degree lens, 35 degrees down, three-quarter view), OrbitControls with slow auto-drift, bloom, resize, auto-quality and the frame loop.
- `js/castle.js`: all architecture; roughly 4,000 rounded blocks in one InstancedMesh.
- `js/nature.js`: clouds and cloud sea, sky lanterns, pond decoration, waterfalls, fireflies.
- `js/dice.js`, `js/peg.js`, `js/game.js`: dice, knight pegs, game rules.
- `js/water.js`: reflective pond shader (waves, ripple rings, fresnel, glint).
- `js/sky.js`: sky dome, sun, moon, stars, lights and the 2-minute day-night cycle.
- `js/util.js`: seeded random, easing, block builder, GLSL noise.

Everything is generated in code. There are no images, textures, models, sounds or network requests.

## Test hooks
- `?phase=0..1` sets the starting time of day (0.25 noon, 0.5 sunset, 0.75 midnight). The default is 0.28.
- `?still=S` simulates S seconds, renders one frame and stops. It is used for screenshots without a GPU.

## Known problems
- The `./three` folder is the official three.js r170 npm package. Two unused files (`examples/jsm/animation/MMDPhysics.js` and `examples/jsm/libs/rhino3dm/`) were removed because the project's linter rejected them. Nothing in this scene uses them. If you copy in your own original `./three` folder instead, it works the same.
- `../shot.sh` and a GPU were not available in this environment. Screenshots in `./shots` were taken in software-rendered headless Chrome, so the real 1920x1080 frame rate on an M-series Mac has not been measured. The pixel ratio is capped at 1.25 and drops automatically if the frame rate falls below 40 fps.
- Banner cloth is animated on the CPU each frame. This is cheap for about 15 banners.
- The camera drift slowly circles the castle, so after a few minutes the view shows its other sides.
