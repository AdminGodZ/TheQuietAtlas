# Building the islands

A normal game build uses the checked-in models. To regenerate a model, put Blender on your PATH and run the corresponding command from the project root. Blender 5.3.1 is the tested version. The island ID also identifies the route, folder and badge.

| Island | ID | Rebuild |
| --- | --- | --- |
| Still Water | `still-water` | `npm run art:water` |
| The Blossom Line | `blossom-line` | `npm run art:blossom` |
| Winter Quarters | `winter-quarters` | `npm run art:winter` |
| The Velvet Tide | `velvet-tide` | `npm run art:tide` |
| The Porcelain Spring | `porcelain-spring` | `npm run art:spring` |

The chapter tables below cover the remaining islands.

## Add an island

Start with something the player can change in the world. Give that action a visible consequence the player can investigate. Vary where the first clue appears, how the player experiments and where the result becomes visible.

Try turning the island halfway around from the starting view. If that reveals another self-contained puzzle board, rethink the interaction itself. Moving the board to a different side still repeats the same discovery.

1. Add its rules and Three.js builder under `src/levels/<id>/`. See `src/levels/still-water/` and the contracts in `src/game/types.ts`. Keep the saved state compact and validate it before use.
2. Register a stable ID, title, validation and keyboard controls in `src/game/atlas.ts`. Load the builder with a dynamic import. Catalogue order sets the displayed level number. Saves and URLs use the ID.
3. Add the badge name and rank to `src/game/honours.json`. Draw its medal in `art/badges/<id>.mjs`, after the look of the map, and run `npm run art:badges -- <id>`.
4. Call `world.checkpoint` on puzzle changes. The preview uses the same model, disables puzzle actions and hides the puzzle reflections. The stage owns the camera, input, animation loop and WebGL resources. Write the builder as a generator and `yield` between its larger parts, so the page stays responsive while it builds.
5. Run `npm run art:previews -- <id>` to photograph the island for the atlas.

The paintings in `src/art/` are concept references. The observatory and all 27 islands are rendered in real time. The simulation uses fixed 120 Hz steps. The islands combine Rapier rigid bodies, analytic motion and constrained animation according to the interaction.

## Keep an island light

Every island runs at 60 frames a second and never more. These habits keep it there.

- **Solid surfaces are single-sided.** `art/common/solids.json` lists the materials of each island that never show a back face from anywhere the camera can go. Each model build applies the list, and `node art/common/sides.mjs` applies it to the checked-in models. A material that is not listed stays double-sided, which is always safe. Check a new one from all inspection views before you add it.
- **Small things are drawn plainly.** `Detail` in `src/world/detail.ts` swaps something for a simpler version once it spans only a few pixels. Coats do this by themselves. Use `thrifty` for thousands of copies of a leaf or a flower.
- **Fur and feathers grow in a worker.** `groom` returns the empty shape of a coat right away and fills it in later. Don't read its vertices while the island is being built.

## Badge and mask art

The ten rank masks are hand-drawn SVG files in `src/assets/ranks`, named `rank-1.svg` to `rank-10.svg`. Each rank must look larger than the one before it, which a test checks. Adjust the `viewBox` of a file to change its size. The twenty-seven level medals are the SVG files in `src/assets/badges`, each designed after its own map and not its rank. They are drawn by the scripts in `art/badges`, one per level, with shared tools in `kit.mjs`.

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

Visit a travelling puppet theatre on a lagoon at dusk. Drag a floating lantern, spin the paddle wheel or play the piano in the musicians’ cabin. Sound is optional.

A regular build uses `src/assets/velvet-tide/theatre.glb`. To regenerate it, run one of the following commands with Blender on your PATH.

```sh
npm run art:tide
npm run art:tide -- --source "/path/to/The Velvet Tide Studio.blend"
```

The second command also creates an editable still scene with packed textures. Three.js supplies the moving silk, live lights, reflections, weather and sound. The Blender scripts and the browser use the same dimensions in `src/levels/velvet-tide/layout.json`. The bell, wheel and moored lanterns use Rapier. The fabric simulation uses constraints on the warp, weft and diagonal threads. The waltz steps back during rehearsals so the actors’ cues and the stage bell are clear.

## The Porcelain Spring

Chapter II opens with a working bathhouse in blue-and-white china. Turn the atlas page or open `#/atlas/porcelain-spring` to visit it. Try the sliding doors, nudge a yuzu or listen to the chimes. Each level is playable independently.

The browser loads `src/assets/porcelain-spring/spring.glb` on demand. The optional studio file includes the resting scenery, carved porcelain, pools and waterfalls. Three.js animates the cloth, flowers, wildlife, steam and water. The game uses Rapier, the dimensions in `src/levels/porcelain-spring/layout.json` and a shared wave function for the floating objects and pool surfaces. The flute, marimba and harp accompany the porcelain, the bells and the running water.

The paintings on the island are pictures of their own, drawn by `art/porcelain-spring/paintings.py`. The browser lays them over the finished materials. When the island first appears, it measures from each painter's position what lies in front, so that paint never lands on something the painter could not see.

```sh
npm run art:paintings
npm run art:spring
npm run art:spring -- --source "/path/to/The Porcelain Spring Studio.blend"
```

## The Curious Isles, levels 6–9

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

The atlas shows a photograph of an island as soon as you pick it. Until it has arrived, a small copy of it stands in. Nothing else loads while you leaf through the book. The live miniature takes the place of the photograph once a pointer comes to rest on it or on **Play**, or after a short stay on the page. The photographs in `src/assets/previews` are taken from the live atlas, so they match it exactly. Take them again after changing an island, its opening camera or the finish:

```sh
npm run art:previews
npm run art:previews -- still-water sunken-crown
```

## Chapter V · The Second Voyage

Open `#/atlas/paper-harbour` for the fifth page. The ranks begin again at Easy.

The Paper Harbour is a pop-up book the size of an island, lying open on a bright morning sea. A paper mouse in a striped jumper lives between its pages, among a folded town, a card ship on its quay and a lighthouse that has gone dark. Everything on it is cut, creased and glued.

The Unseen Village stands on rosy rocks around a small canal, and nobody has ever seen it. Lamps hang in the air, washing dries on a line between nothing and nothing, and an orange cat sleeps on a windowsill that is not there. A badger in a top hat waits on the pier with a long lighter, next to a weather house whose four small lodgers take turns at the door.

The Modelmaker's Isle belongs to a very old tortoise in brass spectacles, who has spent three hundred years on a single piece of work. On the table in front of the workshop stands a model of the whole island, with its tiled roof, its little harbour and its lighthouse. A mouse in yellow oilskins waits in a boat that has run dry, a mole with a lantern would like to go home, and a gull is convinced that the lighthouse is hers.

The Silent Violin is a violin as large as an island. It has drifted out to sea and lies there without a sound, its strings rolled up on the neck and its tailpiece afloat behind it. Sand covers its belly, two small pines have taken root on its edge, and a fiddler crab in lacquer and ivory walks about on it, always sideways. In the evening light everything on it answers to a touch, from the hermit crab in its shell to the feather that sails a round of its own.

Arcades of Elsewhere is a town of seven empty squares, a station where nobody arrives and a red tower, all in the long shadows of a painted morning. A white peacock lives there alone. Look through the arches before you walk under them: noon, a storm, winter and night are all at home behind them.

| Level | Island | Rank | Badge | Route ID | Optional model build |
| --- | --- | --- | --- | --- | --- |
| 18 | The Paper Harbour | Easy | Mouse of the Margins | `paper-harbour` | `npm run art:paper` |
| 19 | The Unseen Village | Normal | Warden of the Weather | `unseen-village` | `npm run art:village` |
| 20 | The Modelmaker’s Isle | Hard | Master of Small Things | `modelmakers-isle` | `npm run art:model` |
| 21 | The Silent Violin | Very Hard | Virtuoso of Silence | `silent-violin` | `npm run art:violin` |
| 22 | Arcades of Elsewhere | Extreme | Citizen of Nowhere | `arcades-of-elsewhere` | `npm run art:arcades` |

## Chapter VI · Where Maps End

Open `#/atlas/hare-hill` for the sixth page.

Hare Hill is a green hill in a night sea, with a hare cut into its chalk and a ring of old stones on top. The moon crosses the sky, the shadow of the tallest stone walks with it, and a family of hares sleeps in the burrow below. Look for the barn owl, the dew pond and the rowing boat, and walk around to the quiet side.

The Whistling Cliffs rise from a warm sea, with a natural arch, dragon trees on the crown and a painted cave at the foot. Three goats stand on the ledges, and six weathered stones on the beach whistle when the wind goes through them. Seven bee-eaters watch from a dead branch, and a turtle comes by.

A Thousand Lamps is a monastery built into a mountain above the clouds. Butter lamps stand on its ledges, joined by strings of prayer flags, and a very old abbot waits beside a gong. The novices are busy everywhere, and somewhere above them a snow leopard is watching.

The Fourth Shore is a garden cut from stone, afloat in a pearl-coloured nowhere. A pangolin in an indigo cloak walks its raked gravel among planters where every step is another season, and pale gardens drift in the distance like mirages of this one.

The Mantis Court is a flooded glasshouse in the last light of the evening, with flowering vines hanging from its broken ribs. An orchid mantis with impeccable manners receives its guests on a giant lily pad, and a hummingbird carries the gilt scissors. Look around the gardener's bench, the pond and the dome, and come back after dark.

| Level | Island | Rank | Badge | Route ID | Optional model build |
| --- | --- | --- | --- | --- | --- |
| 23 | Hare Hill | Insane | Herald of Dawn | `hare-hill` | `npm run art:hare` |
| 24 | The Whistling Cliffs | Nightmare | Friend of the Herd | `whistling-cliffs` | `npm run art:cliffs` |
| 25 | A Thousand Lamps | Hell | Lamplighter of the Summit | `thousand-lamps` | `npm run art:lamps` |
| 26 | The Fourth Shore | Godlike | Beyond All Compass | `fourth-shore` | `npm run art:shore` |
| 27 | The Mantis Court | Impossible | The Last Cut | `mantis-court` | `npm run art:mantis` |
