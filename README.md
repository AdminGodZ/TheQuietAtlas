# The Quiet Atlas

A browser puzzle game built with Vue 3, Vue Router, TypeScript, Vite and Three.js. Choose **Open atlas** at the observatory to browse the islands. Drag the miniature to inspect the island, then play. All 17 levels are playable independently.

- **Chapter I · Familiar Shores** includes Still Water, The Blossom Line, Winter Quarters and The Velvet Tide.
- **Chapter II · The Curious Isles** includes The Porcelain Spring, Mooncap Hollow, The Sunloom, The Sounding Deep and The Ember Archive.
- **Chapter III · Beyond the Horizon** includes Cloudbreak Quay, The Rain Bell, The Saffron Sphinx, The Ivory Fjord and The Last Meridian.
- **Chapter IV · The Uncharted** includes The Sunken Crown, The Verdant Rift and The Diamond Phoenix.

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

Publish the **contents of `dist/`** together on a static host. Set the build command to `npm run build` and the output directory to `dist`. The build uses relative asset URLs and hash routes, so refreshing a level link under a subdirectory works without server rewrites. Serve the site over HTTP or HTTPS. Use short caching for `index.html` and long caching for fingerprinted files in `assets/`. Serve `.wasm` as `application/wasm`, `.glb` as `model/gltf-binary`, `.bin` as `application/octet-stream` and `.mp3` as `audio/mpeg`. Enable compression for WebAssembly, JavaScript, CSS and SVG. The `.glb` files leave the build already gzipped and the game unpacks them, so the host does not need to. The build extracts identical textures into fingerprinted `.bin` files shared by the islands that use them. Keep these beside the models.

- `#/` opens the title.
- `#/atlas` opens the atlas. Append an island ID to select a specific page, such as `#/atlas/winter-quarters`.
- `#/level/<id>` goes straight to an island. The IDs in the first chapter are `still-water`, `blossom-line`, `winter-quarters` and `velvet-tide`. The second chapter starts at `#/level/porcelain-spring`. Chapter III starts at `#/level/cloudbreak-quay`. Chapter IV starts at `#/level/sunken-crown`. The tables below list the remaining IDs.

## Controls and saves

At the observatory, drag the globe sideways to spin it or the telescope up and down to tilt it.

Click or tap objects. Drag the background or use the right mouse button to orbit. Scroll or pinch to zoom. Shift-drag or use two fingers to pan. Double-click scenery to inspect it. Repeated taps on controls keep the camera in place. With the canvas focused, Space recenters the view. The crosshair does the same. Escape backs out of a close view, then returns to the atlas and the title.

**Explore** offers five to seven viewpoints per island. In Still Water, choose **Boathouse** to step inside or **Quay** to reach the dock easily on a phone. Try pulling a boat by the bow, moving a drawer or swinging a pendulum. Right-drag or drag empty space to move the camera while inspecting an object. Each island has a **Slow orbit** that keeps the island in view on a continuous 12-second arc. The **Scenic tour** in that menu is optional. It hides the controls for a slow camera pass. Click, tap or press Escape to leave it. Reduced motion skips camera flights and shows a new pose after each gesture. Both camera moves are available with reduced motion off.

Use Tab and Enter to interact from the keyboard. In the level index the arrow keys move between islands, including across chapter boundaries. On a phone, turn the chapter page with the round arrows next to its title and move between individual islands with the arrows next to the selected level. With the scene focused, arrows orbit and plus and minus zoom. The settings panel includes sound, volume and reduced motion.

Progress belongs to the current browser and origin. Completing a level keeps its completion seal through replays. **Settings → Transfer progress** on the title screen lets you download and import a save when changing devices, hostnames or ports. Existing saves from the old version on the same origin are read automatically. To recover a save from the single-file build, open the rebuilt `dist/index.html` from disk at its previous location in the same browser. If the browser still exposes that save, a download link appears. Import it on the served site.

## Music and sound

Enable sound with the speaker control. The observatory, the open atlas and all 17 islands have separate scores. Each location has its own ensemble, rhythm, order of sections and closing phrase. The outgoing score and its reverb fade together before the next ensemble starts. Web Audio plays the parts from two shared, locally served MP3 banks. The recordings load only after sound is enabled. Still Water also loads its own shore loop. The score softens during pitched clues, and turning pages keeps the atlas theme playing. Hidden tabs suspend audio.

The bank files and their sample offsets are checked in. To rebuild them, use Python with numpy, scipy and soundfile, plus FFmpeg with libmp3lame. Run `python3 art/audio/recordings.py /path/to/sample-cache`. The first run downloads the selected recordings at pinned revisions. The regular game build does not need these tools.

- The instruments and percussion come from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE), recorded by Sam Gossner and Simon Dalzell, with sample editing by Elan Hickler (CC0).
- The interaction recordings are from Kenney’s [RPG Audio](https://kenney.nl/assets/rpg-audio) and [Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0).
- The [Blanket field recordings](https://github.com/rafaelmardojai/blanket/blob/15b0f6c42e76f44493f2284e443eda75b3ca0671/SOUNDS_LICENSING.md) include birds by kvgarlic, boat by Falcet, stream by gluckose and wind by Félix Blume (CC0), plus fireplace by ezwa and summer night by Lisa Redfern (public domain). Short splashes also use the Still Water recording credited below.

## Difficulty and badges

The atlas shows a rank mask, its name and a row of ten bars beneath the selected miniature. More lit bars mean a harder puzzle, and the masks grow less friendly with every rank. The ranks run from Easy through Normal, Hard, Very Hard, Extreme, Insane, Nightmare, Hell and Godlike to Impossible. Every puzzle can be solved.

Open **Badges** on the title screen or in the atlas to inspect the individual designs. The **Difficulty ranks** tab shows all ten masks and the levels at each rank. Select a medal and choose **View in atlas** to open its page. Use the left and right arrow keys to browse, Home and End to jump, and Escape to close.

Each island awards a named medal the first time you finish it. Its character, frame, colors and props all come from the world it belongs to. Move a mouse over the large medal to tilt it. Earned medals appear in color. Replaying keeps the original award. The collection uses the completion records in your save, including older saves and those imported through Settings.

### Badge and mask art

The ten rank masks are hand-drawn SVG files in `src/assets/ranks`, named `rank-1.svg` to `rank-10.svg`. Each rank must look larger than the one before it, which a test checks. Adjust the `viewBox` of a file to change its size. The seventeen level medals are the SVG files in `src/assets/badges`, each designed after its own map and not its rank. They are drawn by the scripts in `art/badges`, one per level, with shared tools in `kit.mjs`.

```sh
npm run art:badges
npm run art:badges -- still-water sunken-crown
```

## Still Water assets and physics

A normal build uses the checked-in, compressed `src/assets/still-water/boathouse.glb`. The Three.js scene adds the foliage, moving water, ropes, fine fur, weather, lighting and interactive mechanisms. To rebuild the model, put Blender on your PATH and install the project dependencies. The asset scripts have been tested with Blender 5.3.1.

```sh
npm run art:water
npm run art:water -- --source "/path/to/Still Water Studio.blend"
```

Each command runs a fresh background Blender process and regenerates the GLB. The second command also saves an editable assembly with packed textures and a resting pose of the procedural scenery. Set the output path to an existing directory and a new filename. For a quick local test, `--draft` skips the visibility bake. Run the normal command again before shipping.

The Blender scripts and Rapier bodies use metres and share dimensions in `src/levels/still-water/dimensions.json`. The simulation advances at 120 Hz with smaller collision steps for fast contacts. A grab applies a bounded force. Visual geometry can be much finer than its contact shape. The moored hull and buoy sample the wave field that drives the water surface. Two ropes limit the skiff’s travel. Vegetation and spray use lighter contact calculations. Browser and Node bindings of Rapier are pinned to the same release.

Sound starts on request. The local mix combines Web Audio with a trimmed, filtered loop of [Water lapping at shore on McClintock Bay](https://freesound.org/people/SoundsLikeYukon/sounds/758708/) by SoundsLikeYukon, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## The Blossom Line

The second island keeps its original puzzle, in-progress saves and completion seals. In **Explore**, try **Roof garden** for the sleeping red panda, **Mill race** to reach the far bank or **Jetty** to pull the boat against its moorings.

The game streams `src/assets/blossom-line/railway.glb`. Use the optional Blender commands to regenerate it or export a packed resting pose.

```sh
npm run art:blossom
npm run art:blossom -- --source "/path/to/The Blossom Line Studio.blend"
```

The constrained lift and its collision stops run in metres at 120 Hz. The boat, wheel and hanging bells use Rapier. Hull sections shared by the model, water surface and buoyancy simulation are stored in `src/levels/blossom-line/layout.json`. Three.js adds the trees, drifting blossoms, moving water, lights and camera. Web Audio supplies the music, birds and mechanical sounds.

## Winter Quarters assets and physics

The revised third island keeps previous completion seals. An unfinished attempt from the earlier version starts with the new puzzle in its initial position. Play with sound on or off. Try moving the sledge, swinging the bridge or nudging a piece of floating ice. Each inspection view also supports touch.

The browser loads the checked-in `src/assets/winter-quarters/north.glb`. The optional Blender build uses the same workflow as Still Water.

```sh
npm run art:winter
npm run art:winter -- --source "/path/to/Winter Quarters Studio.blend"
```

The Blender file is an editable still scene. The browser runs the animation, sound, ice, snowfall, shadows and changing sky. The geometry scripts and the game share the pivots and clearances in `src/levels/winter-quarters/layout.json`. Rapier handles collisions on the river and the moving sledge and trunk. The river calculates buoyancy from the submerged part of each ice floe. The suspension and clockwork use separate mechanical models.

## The Velvet Tide

Visit a travelling puppet theatre on a lagoon at dusk. Drag a floating lantern, spin the paddle wheel or play the piano in the musicians’ cabin. All four islands are available from the atlas and progress is saved separately. Sound is optional.

A regular build uses `src/assets/velvet-tide/theatre.glb`. To regenerate it, run one of the following commands with Blender on your PATH.

```sh
npm run art:tide
npm run art:tide -- --source "/path/to/The Velvet Tide Studio.blend"
```

The second command also creates an editable still scene with packed textures. Three.js supplies the moving silk, live lights, reflections, weather and sound. The Blender scripts and the browser use the same dimensions in `src/levels/velvet-tide/layout.json`. The bell, wheel and moored lanterns use Rapier. The fabric simulation uses constraints on the warp, weft and diagonal threads. The waltz steps back during rehearsals so the actors’ cues and the stage bell are clear.

## The Porcelain Spring

Chapter II opens with a working bathhouse in blue-and-white china. Turn the atlas page or open `#/atlas/porcelain-spring` to visit it. Try sliding the screens, nudging a yuzu or listening to the chimes. Each level is playable independently.

The browser loads `src/assets/porcelain-spring/spring.glb` on demand. The optional studio file includes the resting scenery, carved porcelain, pools and waterfalls. Three.js animates the cloth, flowers, wildlife, steam and water. The game uses Rapier, the dimensions in `src/levels/porcelain-spring/layout.json` and a shared wave function for the floating objects and pool surfaces. The flute, marimba and harp accompany the valves, porcelain and running water.

```sh
npm run art:spring
npm run art:spring -- --source "/path/to/The Porcelain Spring Studio.blend"
```

## The rest of The Curious Isles

The browser loads one compressed island model at a time. Each of these islands has seven inspection views, a 38.4-second scenic tour, a 12-second orbit and its own chamber score. You can play all four with sound off. Starting a camera tour leaves puzzle progress alone.

| Level | Island | Route ID | Optional model build |
| --- | --- | --- | --- |
| 6 | Mooncap Hollow | `mooncap-hollow` | `npm run art:mooncap` |
| 7 | The Sunloom | `sunloom` | `npm run art:sunloom` |
| 8 | The Sounding Deep | `sounding-deep` | `npm run art:shell` |
| 9 | The Ember Archive | `ember-archive` | `npm run art:ember` |

The normal web build uses the committed models. To edit an island in Blender, run the corresponding model build with a destination for its studio scene.

```sh
npm run art:mooncap -- --source "/path/to/Mooncap Hollow Studio.blend"
npm run art:sunloom -- --source "/path/to/The Sunloom Studio.blend"
npm run art:shell -- --source "/path/to/The Sounding Deep Studio.blend"
npm run art:ember -- --source "/path/to/The Ember Archive Studio.blend"
```

The studio files include the assembled resting pose and packed textures. The browser supplies live shaders, sound and motion. Each `layout.json` shares dimensions between Blender, Three.js and the physics code. The chapter's scene lifecycle is in `src/world/isles/stage.ts`. A pending checkpoint lets a reload resume an interrupted finale before the game grants the completion seal.

## Chapter III · Beyond the Horizon

Open `#/atlas/cloudbreak-quay` for the third page. You can visit them in any order. Every island has seven inspection views, an orbit and a scenic tour. Puzzle feedback works with sound off.

| Level | Island | Difficulty | Route ID | Optional model build |
| --- | --- | --- | --- | --- |
| 10 | Cloudbreak Quay | Extreme | `cloudbreak-quay` | `npm run art:cloud` |
| 11 | The Rain Bell | Insane | `rain-bell` | `npm run art:rain` |
| 12 | The Saffron Sphinx | Insane | `saffron-sphinx` | `npm run art:sphinx` |
| 13 | The Ivory Fjord | Nightmare | `ivory-fjord` | `npm run art:fjord` |
| 14 | The Last Meridian | Nightmare | `last-meridian` | `npm run art:meridian` |

The level folders contain the checkpoint logic, scene assembly and camera paths. Each `layout.json` also supplies dimensions for the corresponding Blender scripts. Add `-- --source "/path/to/island.blend"` to any model build above to save the packed studio scene. The web build loads the compressed GLBs on demand and needs no Blender installation.

## Chapter IV · The Uncharted

Open `#/atlas/sunken-crown` for the fourth page. Each of the three islands has seven inspection views, its own score, a 12-second orbit and a 38.4-second scenic tour. In The Diamond Phoenix, choose **Explore → Phoenix in flight** to see the full articulated bird against the night sky. The crosshair returns to the valley.

| Level | Island | Rank | Badge | Route ID | Optional model build |
| --- | --- | --- | --- | --- | --- |
| 15 | The Sunken Crown | Hell | Sovereign of the Abyss | `sunken-crown` | `npm run art:coral` |
| 16 | The Verdant Rift | Godlike | The Emerald Oath | `verdant-rift` | `npm run art:rift` |
| 17 | The Diamond Phoenix | Impossible | Wings of Eternity | `diamond-phoenix` | `npm run art:phoenix` |

Each optional art command accepts `-- --source "/path/to/island.blend"` to export an editable studio pose with packed assets. The browser adds animation, light effects and sound. The badge definitions live in `src/game/honours.json`. Run `npm run art:badges` to redraw the SVG medals from the scripts in `art/badges/`.

The atlas shows a photograph of an island as soon as you pick it. The live miniature takes its place once its shaders and textures are ready. The photographs in `src/assets/previews` are taken from the live atlas, so they match it exactly. Take them again after changing an island, its opening camera or the finish:

```sh
npm run art:previews
npm run art:previews -- still-water sunken-crown
```

## Add an island

Start with something the player can change in the world. Give that action a visible consequence the player can investigate. Vary where the first clue appears, how the player experiments and where the result becomes visible.

Try turning the island halfway around from the starting view. If that reveals another self-contained puzzle board, rethink the interaction itself. Moving the board to a different side still repeats the same discovery.

1. Add its rules and Three.js builder under `src/levels/<id>/`. See `src/levels/still-water/` and the contracts in `src/game/types.ts`. Keep the saved state compact and validate it before use.
2. Register a stable ID, title, validation and keyboard controls in `src/game/atlas.ts`. Load the builder with a dynamic import. Catalogue order sets the displayed level number. Saves and URLs use the ID.
3. Add the badge name and rank to `src/game/honours.json`. Draw its medal in `art/badges/<id>.mjs`, after the look of the map, and run `npm run art:badges -- <id>`.
4. Call `world.checkpoint` on puzzle changes. The preview uses the same model, disables puzzle actions and hides the puzzle reflections. The stage owns the camera, input, animation loop and WebGL resources. Write the builder as a generator and `yield` between its larger parts, so the page stays responsive while it builds.
5. Run `npm run art:previews -- <id>` to photograph the island for the atlas.

The paintings in `src/art/` are concept references. The observatory and all 17 islands are rendered in real time. The simulation uses fixed 120 Hz steps. The islands combine Rapier rigid bodies, analytic motion and constrained animation according to the interaction.

## Verification

```sh
npx playwright install chromium webkit
npm test
```

The tests build the app and exercise it on a static server, including a subdirectory with no fallback rewrites. They cover navigation, preview isolation, touch picking, keyboard interaction, camera transitions, puzzle completion, replays, legacy saves and direct links. The mechanics tests also check energy loss, momentum transfer, motion limits, buoyancy, gear clearance and frame-rate independence. Tests use the shipping GLBs to check triangle intersections over the travel of moving parts. The island tests also check puzzle reachability, saved positions and playthroughs using projected touch coordinates.
