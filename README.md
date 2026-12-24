<h1 align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/readme/title-phone.webp">
    <img src="docs/readme/title.webp" width="100%" alt="The Quiet Atlas. A lamplit observatory with a globe on its roof, on a small island in a lake at night.">
  </picture>
</h1>

<p align="center"><strong>Seventeen miniature islands. Each one is a puzzle.</strong><br>Peek inside a clockwork giant, slip backstage at a floating theatre or visit a bathhouse built into a teapot. Play in any order in your browser.</p>

<p align="center"><a href="docs/atlas.md">All 17 islands</a> &nbsp; · &nbsp; <a href="docs/field-guide.md">Controls</a> &nbsp; · &nbsp; <a href="docs/development.md">Development</a> &nbsp; · &nbsp; <a href="docs/credits.md">Credits</a></p>

## Play locally

You’ll need **Node.js** (tested with Node 26), npm and a browser with **WebGL 2**.

```sh
git clone https://github.com/AdminGodZ/TheQuietAtlas.git
cd TheQuietAtlas
npm ci
npm run dev
```

Follow the link Vite prints. Choose **Open atlas**, pick an island and press **Play**.

## Chapter I · Familiar Shores

A fox is asleep on the roof of the boathouse in **Still Water**. Drag the scene to look behind it, scroll or pinch to move closer, and try pulling the boat by its bow.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/readme/familiar-shores-phone.webp">
    <img src="docs/readme/familiar-shores.webp" width="100%" alt="A night sea chart with Still Water, The Blossom Line, Winter Quarters and The Velvet Tide, joined by a dotted route.">
  </picture>
</p>

Choose **Explore → Boathouse** to step inside. Press **Space** or tap the crosshair to return to the overview.

Solve an island to earn its medal. Your browser saves the collection. To move your collection to another device, use **Settings → Transfer progress** on the title screen.

[Explore all four chapters and their medals](docs/atlas.md)

## Behind the islands

Vue and TypeScript power the atlas. Three.js draws each island in real time, Rapier handles collisions and Web Audio plays the score. The repository includes the models and recordings, so you can build the game without Blender.

- [Build, test or host the game](docs/development.md)
- [Make an island and its medal](docs/islands.md)
- [Compare first-play times for Chapter I](benchmarks/2026-12-22/)
