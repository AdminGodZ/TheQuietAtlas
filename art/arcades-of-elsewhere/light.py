"""Light that has bounced once, worked out ahead for each of the five suns.

The browser casts the sharp shadows itself. What it cannot know is how much sky
a corner sees and how much sunlit ground glows back at it, and that is what
fills the shade under an arcade. Both are kept with the points of the model:
colour.r close corners, colour.g open sky, and one share of returned light for
every world with a sun or a moon in the two sets of texture coordinates.
"""

import time
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mason import paints, unit

LIT = (0, 1, 3, 4)
# How much light each paint sends back. Everything else counts as pale stone.
DULL = {"brick": 0.42, "tile": 0.4, "dark": 0.05, "leaf": 0.22, "engine": 0.1, "iron": 0.15, "pane": 0.2}


def rays(count):
    i = np.arange(count) + 0.5
    z = np.sqrt(i / count)
    r, a = np.sqrt(1 - z * z), i * 2.399963
    return np.stack((r * np.cos(a), r * np.sin(a), z), 1)


def settle(out, faces):
    """A corner that is stuck inside its neighbour takes the light of the points around it."""
    for _ in range(4):
        lost = np.isnan(out[:, 0])
        if not lost.any():
            return out
        total, count = np.zeros_like(out), np.zeros(len(out))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            for i, j in ((faces[:, a], faces[:, b]), (faces[:, b], faces[:, a])):
                good = ~lost[j]
                np.add.at(total, i[good], out[j[good]])
                np.add.at(count, i[good], 1)
        heal = lost & (count > 0)
        out[heal] = total[heal] / count[heal, None]
    out[np.isnan(out[:, 0])] = (0.6, 0.5, *([0.1] * len(LIT)))
    return out


def soften(out, faces, rounds=6):
    """Polished marble shows every speck, so its light is evened out along the skin."""
    a = faces[:, [0, 1, 2]].ravel()
    b = faces[:, [1, 2, 0]].ravel()
    count = np.maximum(1, np.bincount(a, minlength=len(out)))[:, None]
    for _ in range(rounds):
        mean = np.stack([np.bincount(a, out[b, k], len(out)) for k in range(out.shape[1])], 1) / count
        out = 0.35 * out + 0.65 * mean
    return out.astype(np.float32)


def bake(heap, suns, count=44, far=11.0):
    begin = time.monotonic()
    solid = [s for (node, kind), group in heap.items() if node == "Town-31" and kind not in ("Rib", "Fill", "Leaf") for s in group]
    points = np.vstack([s.p for s in solid])
    sizes = np.cumsum([0] + [len(s.p) for s in solid])
    faces = np.vstack([s.f + b for s, b in zip(solid, sizes)])
    tree = BVHTree.FromPolygons([V(p) for p in points], [tuple(map(int, f)) for f in faces], epsilon=0.0)
    paint = np.concatenate([s.c for s in solid])
    glow = np.full(64, 0.72)
    for name, k in DULL.items():
        glow[paints[name]] = k
    corner = points[faces]
    normal = unit(np.cross(corner[:, 1] - corner[:, 0], corner[:, 2] - corner[:, 0]))
    centre = corner.mean(1) + normal * 0.012
    shine = np.zeros((len(faces), len(LIT)))
    for k, w in enumerate(LIT):
        s = V(unit(suns[w]))
        facing = normal @ np.array(s)
        for i in np.nonzero(facing > 0.02)[0]:
            if tree.ray_cast(V(centre[i]), s, 60)[0] is None:
                shine[i, k] = facing[i] * glow[int(paint[faces[i, 0]])]
    dome = rays(count)
    cache = {}
    total = 0
    for (node, kind), group in heap.items():
        if not node.startswith("Town") or kind == "Shade":
            continue
        for shape in group:
            out = np.ones((len(shape.p), 2 + len(LIT)), dtype=np.float32)
            keys = np.column_stack((np.round(shape.p * 90), np.round(shape.n * 5))).astype(int)
            for j, key in enumerate(map(tuple, keys)):
                if key not in cache:
                    n = shape.n[j]
                    ref = np.array((0.0, 1, 0)) if abs(n[1]) < 0.9 else np.array((1.0, 0, 0))
                    x = np.cross(ref, n)
                    x /= max(1e-9, np.linalg.norm(x))
                    way = dome @ np.stack((x, np.cross(n, x), n))
                    at = V(shape.p[j] + n * 0.01)
                    near = sky = 0.0
                    back = np.zeros(len(LIT))
                    stuck = 0
                    for d in way:
                        _, _, f, t = tree.ray_cast(at, V(d), far)
                        if f is None:
                            sky += 1 if d[1] > -0.05 else 0.45
                        else:
                            back += shine[f]
                            stuck += t < 0.022
                            if t < 0.55:
                                near += (1 - t / 0.55) ** 1.5
                    seen = (max(0.0, 1 - 1.15 * near / count) ** 1.25, sky / count, *(back / count))
                    cache[key] = (np.nan,) * len(seen) if stuck > 0.6 * count else seen
                out[j] = cache[key]
            shape.light = settle(out, shape.f)
            if kind == "Marble":
                shape.light = soften(shape.light, shape.f)
            total += len(shape.p)
    print(f"Baked {total} points, {len(cache)} of them different, in {time.monotonic() - begin:.0f} s")
