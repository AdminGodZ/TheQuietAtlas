# The Quiet Atlas

A browser puzzle game where each place contains the clues to its own rules. This first build includes an animated home screen and one playable room, *Still Water*.

Open `dist/index.html` in a browser after building. Sound starts muted. The game saves your unfinished puzzle, volume and motion preferences in the current browser when local storage is available. Escape returns to the menu. Tab and Enter work throughout the game.

## Development

Use Node.js and npm. Install dependencies with `npm ci`, then run `npm run dev`. The portable build comes from `npm run build`. The browser tests use `npx playwright install chromium webkit` once and `npm test` for each run.

## Scenes

The source paintings are in `src/art`. Both use a 1672 × 941 coordinate system for aligning interactive objects and animated details. The ambient effects live in `src/air.ts`, the first room in `src/ferry.ts` and the synthesized audio in `src/sound.ts`. The game embeds the paintings, sounds, fonts and font licenses in the build and makes no external requests.
