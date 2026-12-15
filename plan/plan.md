# Floating Castle Dice Kingdom: a 3D Board Game Scene

A full-screen 3D scene in the browser: a small castle-themed board game sits on water, and a white dice in the centre is thrown to move a red peg along a path toward the centre.
It runs through a full day-night cycle with glowing lanterns. It is built for full-screen YouTube footage, with no text or UI on screen.

## Who it's for
- The creator recording a full-screen YouTube video who needs a scene that looks good and keeps moving with nobody touching it.
- Viewers who open the page and want to click the dice, orbit and zoom.

## Core features and experience
- **Castle board**: a raised square stone board with shading, battlements, corner towers, small stairs, arches, little banners and pillars, based on the reference images but simpler. A path of tiles winds from one corner of the board toward a raised dais in the centre.
- **Dice**: a white dice with rounded edges and dark pips floats above the centre dais. Clicking it throws it: it spins, tumbles and lands showing a random face from 1 to 6. After about 8 seconds with no click, it throws itself.
- **Red peg**: a red knight-style peg starts at a corner tile. After each roll it hops tile by tile, as many tiles as the dice shows. When it reaches the centre it does a short celebration (a glow pulse and a little jump), then goes back to the start corner and the loop repeats.
- **Water**: water surrounds the board on all sides. It is blue, see-through and rippled, with real reflections of the castle, the lanterns and the sky. Small rings ripple out from where the peg lands and around the lily pads.
- **Lily pads and stones**: floating lily pads, some with pink or white flowers, drift gently. Mossy stones sit around the edge of the board and the water.
- **Paper lanterns**: a few glowing paper lanterns float or hang near the board. They sway softly and their light reflects on the water.
- **Extra beauty touches**: two small waterfalls pour off the board edges, ivy covers the walls, fireflies come out at night, mist drifts low over the water, and a soft glow rises around bright lights.
- **Day-night cycle**: the scene loops through day, sunset, night and dawn in about 2 minutes. During the day the sun is warm. At night there is a moon and stars, and the lanterns become the main lights.
- **Table setting**: the whole pond and board sit in a wooden tray on a dark wooden table, so it reads as a board game on a table.
- **Camera**: it starts on a three-quarter view from above, like the reference image, and drifts slowly back and forth on its own. Dragging orbits the scene and scrolling zooms, within limits. About 3 seconds after the viewer lets go, the slow motion picks up again smoothly from where they left it.

## User flow
1. The page opens to the framed scene, filling the window. There is no text or UI.
2. The camera drifts slowly while the day-night cycle runs.
3. The viewer clicks the dice, or waits for an automatic throw. The dice tumbles and lands, then the peg hops that many tiles.
4. The peg reaches the centre, celebrates and goes back to the start. The loop never ends.
5. The viewer can drag or scroll at any time, and the camera motion carries on after they let go.

## UI/UX feel
- A cosy, tabletop miniature look, like a crafted toy: sandstone castle, green ivy, red and gold accents, blue water.
- Motion is gentle and continuous: soft camera sway, swaying lanterns, drifting pads and ripples. The only snappy moments are the dice throw and the peg hops.
- Light does most of the work: warm sunlight by day and lanterns reflecting on the water by night.

## Implementation phases
- **Phase 1 (MVP, built now)**: everything above. The output is index.html plus a few small, well-commented .js and .css files in this folder, made entirely in code with the provided three.js r170. It is tested with `../shot.sh` at 1920x1080 and must run at 30 fps or more, with screenshots saved in `./shots`. NOTES.md describes what was built, how it works and any known problems.
- **Phase 2**: richer castle detail (more towers and bridges, a tree), splash particles when the peg lands, and wind gusts that move the water and lanterns together.
- **Phase 3**: optional generated sound (dice clatter, water ambience) and a camera mode that follows the peg as it moves.

## Assumptions
- The brief's rules (three.js only, no other libraries, no text or UI, everything made in code, no network requests) take priority over general landing-page polish. There is no marketing copy, logo, scroll page or extra libraries.
- One path of about 20 tiles runs from a corner to the centre. A roll that would go past the centre stops exactly on the centre.
- Automatic throws start after about 8 seconds without a click. A full day-night loop takes about 2 minutes.
- The single point light the brief asks for is the warm light above the centre dais. A sun or moon light and the lantern glows are added on top.
- Shadows and reflections are kept at moderate quality so the scene stays at 30 fps or more on an M-series MacBook. Quality is lowered automatically if the frame rate drops.
- The reference images guide the style only. Nothing is copied from them into the folder.
