# The Quiet Atlas

A browser puzzle game where the world itself supplies the clues. The title observatory and the first puzzle, *Still Water*, are real-time Three.js scenes.

## Play

Open `dist/index.html` in a browser with WebGL 2 and hardware acceleration. The build works offline. Click or tap to interact. Drag the background or use the right mouse button to orbit, scroll or pinch to zoom, and use Shift-drag or two fingers to pan. Double-click to inspect a detail. Space or the crosshair recenters the view. Escape returns to the title.

Tab and Enter offer keyboard interaction. With the scene focused, arrow keys orbit and the plus and minus keys zoom. Settings include sound, volume and reduced motion. The current browser stores the lantern arrangement, volume and motion preference when local storage is available.

## Development

Use Node.js and npm. Install dependencies with `npm ci`, then run `npm run dev`. Create the self-contained build with `npm run build`. Install the test browsers once with `npx playwright install chromium webkit`, then run `npm test`.

- `src/world/craft.ts` builds indexed meshes from individually placed parts. Moving assemblies have separate local pivots.
- `src/world/house.ts`, `harbor.ts` and `observatory.ts` define the architecture and mechanisms.
- `src/world/garden.ts` and `understory.ts` generate the canopy and plant cover. `fox.ts` and `kingfisher.ts` model and animate the animals.
- `src/world/lake.ts`, `weather.ts`, `materials.ts` and `finish.ts` handle water, reflections, surface textures, particles and atmospheric lighting.
- `src/world/scene.ts` and `view.ts` handle rendering, object animation, camera controls and picking. `src/ferry.ts` owns the puzzle state.
- The two paintings in `src/art` are concept references. All geometry and surface textures are generated in code. No separate art assets are needed at runtime.
