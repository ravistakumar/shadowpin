# Contributing

New example shows are the most welcome contributions. So are photos of real puppets, with a note on how well they move.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/shapes.js` holds the shapes. `src/core/grid.js` puts them on a grid of 1 mm squares to find edges, thin spots and loose pieces.
- `src/core/puppet.js` makes real card out of a drawing: holes, windows, swings, sticks. `src/core/body.js` lets the puppets swing, and `src/core/play.js` says when everything happens.
- `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/pack.js` and `src/core/sheets.js` make the printed pages.
- `src/core/prompt.js` is what every AI reads. If you add a shape or a movement, explain it there.
- `src/web` is the page, and `src/web/scene.js` draws the theatre. `npm run build` joins everything into `shadowpin.html` and refreshes `skills/shadowpin/SKILL.md`. Commit both.
- `npm test` runs all the checks. `test/measure.mjs` measures the finished pieces from their outlines only, so a mistake in `puppet.js` can't hide.

If a puppet you made doesn't move properly, please open an issue with the recipe and a photo.
