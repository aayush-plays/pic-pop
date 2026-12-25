---
name: add-content
description: Adds or changes Pic Pop levels and pictures without breaking saves or existing boards. Use when adding a level, tuning difficulty, or drawing a new picture or look-alike.
---

# Add content

## Add a level

1. Append a row to the end of `LEVELS` in `src/rules.js`. The comment above it names the columns. Saved stars are keyed by level number, so inserting in the middle hands players stars for the wrong level.
2. If the level introduces something new, add a line to `TIPS`.
3. Run `node --test test/*.test.js`. Done when it passes and the printed par for the new level fits the levels around it. `Could not build level N` means the row asks for too much ice for its size: lower the ice or raise the swaps.

## Add a picture

1. Draw it in `DEFS` in `src/pictures.js` on the 100x100 grid, using the helpers at the top of the file. Keep detail in all four quarters: a tile shows only one, and a blank quarter cannot be told apart from others.
2. Add its id to `PICS` in `src/rules.js`. For a look-alike, also add the pair to `TWINS`.
3. Tell the user that every level board changes. Boards are shuffled from `PICS` with a fixed seed, so any edit to that list reshuffles all of them.
4. Run the tests. If one fails only because it expects a detail of an old board, update that expectation. If a level fails to build or solve, tune its row.
5. Look at the picture on a real board with the `playtest` skill. Done when each quarter is recognizable at phone size.
