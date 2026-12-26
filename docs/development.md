# Developer guide

## Getting started

From the repository root, run the following commands with Node.js and npm. Node 26 is the tested version.

```sh
npm ci
npm run dev
```

Open the link from Vite with hardware acceleration and WebGL 2 enabled. The repository includes the models and audio for all 27 islands.

## Where things live

| Directory | Contents |
| --- | --- |
| [src/game](../src/game/) | Atlas catalogue, progress and badges |
| [src/levels](../src/levels/) | Puzzle rules and scene builders |
| [src/world](../src/world/) | Shared scene management |
| [src/physics](../src/physics/) | Simulation helpers |
| [src/assets](../src/assets/) | Models, previews, pages of the book, badges and the faces of the difficulties |
| [art](../art/) | Tools for [modelling islands, drawing the pages](islands.md) and [building sound banks](credits.md) |
| [test](../test/) | Browser and mechanics tests |

## Check your changes

Run `npm run check` for the TypeScript check. For the full suite, install Playwright's Chromium and WebKit, then run the tests.

```sh
npx playwright install chromium webkit
npm test
```

The tests build the app and exercise it on a static server, including a subdirectory with no fallback rewrites. They cover navigation, preview isolation, touch picking, keyboard interaction, camera transitions, puzzle completion, replays, legacy saves and direct links. The mechanics tests also check energy loss, momentum transfer, motion limits, buoyancy, gear clearance and frame-rate independence. Tests use the shipping GLBs to check triangle intersections over the travel of moving parts. The island tests also check puzzle reachability, saved positions and playthroughs using projected touch coordinates.

## Build and host

```sh
npm run build
npm run preview
```

Publish the **contents of `dist/`** together over HTTP or HTTPS. Use `npm run build` as the build command and `dist` as the output directory. Relative URLs and hash routes allow deployment under a subdirectory without rewrite rules.

Cache `index.html` briefly and fingerprinted files in `assets/` for longer. Enable compression for JavaScript, CSS and SVG.

[quietatlas.admingod.ch](https://quietatlas.admingod.ch) runs on Vercel, which publishes every change to `main`. `vercel.json` holds its cache rules.

| File | Content type |
| --- | --- |
| `.wasm` | `application/wasm` |
| `.glb` | `model/gltf-binary` |
| `.bin` | `application/octet-stream` |
| `.mp3` | `audio/mpeg` |

The build already compresses the models and the physics engine with gzip and the game unpacks them. Keep the shared texture files in `assets/` with the models.

## Direct links

Append the route to the site's base URL.

| Route | Destination |
| --- | --- |
| `#/` | Observatory |
| `#/atlas` | Island selection |
| `#/atlas/winter-quarters` | Winter Quarters preview |
| `#/level/winter-quarters` | Winter Quarters in play |

Use any [island ID](islands.md) in place of `winter-quarters`.
