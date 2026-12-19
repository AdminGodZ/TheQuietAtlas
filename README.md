# The Quiet Atlas

A browser puzzle game built with Vue 3, Vue Router, TypeScript, Vite and Three.js. From the observatory, select a level to open the atlas. Drag the miniature to inspect the island, then play. **Still Water** and **The Blossom Line** are the first two playable islands.

## Run locally

Use Node.js and npm. The current toolchain has been tested with Node 26.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The game needs WebGL 2. Use a browser with hardware acceleration enabled.

## Build and host

```sh
npm run build
npm run preview
```

Publish the **contents of `dist/`** together on a static host. Set the build command to `npm run build` and the output directory to `dist`. The build uses relative asset URLs and hash routes, so refreshing a level link under a subdirectory works without server rewrites. Serve the site over HTTP or HTTPS. Use short caching for `index.html` and long caching for fingerprinted files in `assets/`.

- `#/` opens the title.
- `#/atlas` opens the atlas. Use `#/atlas/still-water` or `#/atlas/blossom-line` for a specific page.
- `#/level/still-water` and `#/level/blossom-line` open the playable islands directly.

## Controls and saves

Click or tap objects. Drag the background or use the right mouse button to orbit. Scroll or pinch to zoom. Shift-drag or use two fingers to pan. Double-click to inspect a detail. With the canvas focused, Space recenters the view. The crosshair does the same. Escape backs out of a close view, then returns to the atlas and the title.

In The Blossom Line, **Explore** offers four viewpoints. The **Scenic tour** in that menu is optional. It hides the controls for a slow camera pass. Click, tap or press Escape to leave it. Reduced motion skips camera moves and settles the simulation immediately. The tour is available with reduced motion off.

Tab and Enter offer keyboard interaction. Arrow keys navigate the level index. With the scene focused, arrows orbit and plus and minus zoom. The settings panel includes sound, volume and reduced motion.

Progress belongs to the current browser and origin. Completing a level keeps its completion seal through replays. **Settings → Transfer progress** on the title screen lets you download and import a save when changing devices, hostnames or ports. Existing saves from the old version on the same origin are read automatically. To recover a save from the single-file build, open the rebuilt `dist/index.html` from disk at its previous location in the same browser. If the browser still exposes that save, a download link appears. Import it on the served site.

## Add an island

1. Add its rules and Three.js builder under `src/levels/<id>/`. See `src/levels/still-water/` and the contracts in `src/game/types.ts`. Keep the saved state compact and validate it before use.
2. Register a stable ID, title, validation and keyboard controls in `src/game/atlas.ts`. Load the builder with a dynamic import. Catalogue order sets the displayed level number. Saves and URLs use the ID.
3. Call `world.checkpoint` on puzzle changes. The preview uses the same model, disables puzzle actions and hides the puzzle reflections. The stage owns the camera, input, animation loop and WebGL resources.

The paintings in `src/art/` are concept references. The observatory and both islands are rendered in real time. Level 2 uses a 120 Hz fixed simulation step. The moving water combines ballistic trajectories, particles and shaders. Sound is synthesized locally and starts on request.

## Verification

```sh
npx playwright install chromium webkit
npm test
```

The tests build the app and exercise it on a static server, including a subdirectory with no fallback rewrites. They cover navigation, preview isolation, touch picking, keyboard interaction, camera transitions, puzzle completion, replays, legacy saves and direct links. The mechanics tests also check energy loss, momentum transfer, motion limits and frame-rate independence.
