# PRD: Floating Castle Dice Kingdom

## Original problem statement
Build a board game in the browser, full screen for a YouTube video, using three.js r170 from ./three only, with everything made in code and no UI or text. The player throws a dice at the centre and a peg moves by the roll. The scene must include water with ripples and reflections, lily pads with flowers, stones, glowing paper lanterns reflecting on the water, a castle-like 3D board, a camera that moves slowly on its own, drag to orbit and scroll to zoom, and 30 fps or more at 1080p on an M-series Mac. Write NOTES.md.
Update request: change the castle to a floating board in the sky with clouds, following the reference images. It should be a multi-level Escher-style isometric floating castle with a giant ivory dice on a stepped gold-trimmed pedestal in a large central courtyard, red and blue knight pegs, connected stairs, bridges and walkways, floating rock islands, a big ancient tree on the upper right, vines, waterfalls, red fleur-de-lis banners, lanterns, a warm sandstone palette and a light studio-like background.

## Architecture
Static page served at /game/index.html (frontend/public/game). The React root shows it in a full-screen iframe. ES modules: main, castle, nature, dice, peg, game, water, sky, util. The ./three folder holds an unchanged copy of three.js r170.

## Implemented
- 2026-12-15: First version (pond and table scene).
- 2026-12-15: Redesigned as a floating sky castle (clouds, sky lanterns, waterfalls, giant dice, route across levels).
- 2026-12-15: Rebuilt the layout to match the reference images: a compact stacked mass with a high terrace and domed tower, a mid ledge with a colonnade, a three-storey hall with the tree beside it, and lower islands holding the pond and the route start. The route is now 21 squares.
- 2026-12-15: Added filler scenery (not part of the board): 7 extra terraces with houses, towers, trees and hanging foliage to make the castle look bigger.
- 2026-12-16: Phase 2: splash droplets on every peg landing (golden burst at the goal) and shared wind gusts that move pond waves, lanterns, banners and clouds together. Verified with software-rendered stills only.

## Backlog
- P1: real-GPU fps check with ../shot.sh; denser detail (more balconies, wooden walkways)
- P2 (Phase 3): generated sounds; a camera mode that follows the peg
