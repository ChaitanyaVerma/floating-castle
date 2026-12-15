# PRD: Floating Castle Dice Kingdom

## Original problem statement
Build a board game in the browser, full screen for a YouTube video, using three.js r170 from ./three only, with everything made in code and no UI or text. The player throws a dice at the centre and a peg moves by the roll. The scene must include water with ripples and reflections, lily pads with flowers, stones, glowing paper lanterns reflecting on the water, a castle-like 3D board, a camera that moves slowly on its own, drag to orbit and scroll to zoom, and 30 fps or more at 1080p on an M-series Mac. Write NOTES.md.
Update request: change the castle to a floating board in the sky with clouds, following the reference images. It should be a multi-level Escher-style isometric floating castle with a giant ivory dice on a stepped gold-trimmed pedestal in a large central courtyard, red and blue knight pegs, connected stairs, bridges and walkways, floating rock islands, a big ancient tree on the upper right, vines, waterfalls, red fleur-de-lis banners, lanterns, a warm sandstone palette and a light studio-like background.

## Architecture
Static page served at /game/index.html (frontend/public/game). The React root shows it in a full-screen iframe. ES modules: main, castle, nature, dice, peg, game, water, sky, util. The ./three folder holds an unchanged copy of three.js r170.

## Implemented
- 2026-12-15: First version (pond and table scene).
- 2026-12-15: Redesigned as a floating sky castle: five platforms, four staircases, two bridges, rock islands, column clusters, tree, keep, hall, reflective lily pond, three waterfalls, clouds, cloud sea, sky lanterns, day-night cycle, giant dice and the 18-square route.

## Backlog
- P1: real-GPU fps check with ../shot.sh; denser detail (more balconies, wooden walkways)
- P2: generated sounds; a camera mode that follows the peg; splash particles
