"""Folds the finished book in small steps and lists the sheets that cut into each other:
npm run art:paper -- --check"""

import json
import subprocess
from math import cos, pi, sin
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
import card, studio

# Pieces that are glued, slotted or pinned to each other may touch.
FAMILY = ("Tower", "Lantern", "Roof", "Gallery", "Rail", "Finial", "CottageA", "CottageB", "Tabs", "Page")
GLUED = (("Crane", "Wing"), ("Wing", "Tip"), ("Crane", "Tip"), ("Pull", "Crane"), ("Beacon", "Flame"), ("Crown", "Wheel"), ("Crown", "Mill"), ("Gate", "Door"), ("Gate", "Awning"))


def kin(a, b):
    lantern = ("Tower", "Lantern", "Roof", "Gallery", "Rail", "Finial")
    if a.startswith(lantern) and b.startswith(lantern):
        return True
    if any(a.startswith(f) and b.startswith(f) for f in FAMILY) or a.startswith("Tabs") or b.startswith("Tabs"):
        return True
    if any((a.startswith(p) and b.startswith(q)) or (a.startswith(q) and b.startswith(p)) for p, q in GLUED):
        return True
    # Two halves of a V meet in its crease.
    return a.replace("Left", "").replace("Right", "") == b.replace("Left", "").replace("Right", "") and a != b


def flexed(v, bend, wide):
    """The same bend as in folding.ts, for a page that is one piece."""
    x, y, z = v.T
    u = np.maximum(x, 0) / wide
    a = np.arctan(2 * bend * u / wide)
    return np.stack((x - y * np.sin(a), bend * u * u + y * np.cos(a), z), axis=1)


def thinned(v, f, most=2600):
    """Enough of a rounded part to notice that something touches it."""
    step = max(1, len(f) // most)
    return v, f[::step]


def run():
    """Follows the book while it is shut and opened again, with the mouse on
    every place in turn, and lists all that goes through something else."""
    text = subprocess.run(["node", str(card.here / "pose.mjs"), "fold"], cwd=studio.ROOT, check=True, capture_output=True, text=True).stdout
    frames = json.loads(text)
    wide, deep = studio.dims["book"]["wide"], studio.dims["book"]["deep"]
    shapes = {}
    for c in card.cards:
        mesh = bpy.data.objects[c.name + "Surface"].data
        shapes[c.name] = (np.array([(p.co.x, p.co.z, -p.co.y) for p in mesh.vertices]), [tuple(q.vertices) for q in mesh.polygons])
    names = [n for n in shapes if n in frames[0]["cards"]]
    limbs = {n: thinned(*shapes[n]) for n in frames[0]["mice"]["0"]}
    found, through, touched, out = {}, {}, {}, {}
    worst = 0.0

    def placed(v, e):
        m = np.array(e).reshape(4, 4).T
        return v @ m[:3, :3].T + m[:3, 3]

    def pages(name, v, half, bend, limit):
        """How deep something is inside a page. The left one stays level."""
        turn = pi - 2 * half
        sides = [("left", v[:, 1])]
        x, y = v[:, 0] * cos(turn) + v[:, 1] * sin(turn), v[:, 1] * cos(turn) - v[:, 0] * sin(turn)
        sides.append(("right", y - bend * (np.clip(x, 0, wide) / wide) ** 2))
        for page, up in sides:
            low = -float(up.min())
            if low > limit:
                through.setdefault((name, page), []).append((round(half / (pi / 2), 2), round(low, 2)))

    for f in frames:
        half, bend = f["half"], f["bend"]
        when = f["push"] + " " + str(round(half / (pi / 2), 2))
        trees, boxes, points = {}, {}, {}
        for name in names:
            v, faces = shapes[name]
            v = placed(flexed(v, bend, wide) if name == "TabsRight" else v, f["cards"][name])
            trees[name] = BVHTree.FromPolygons([tuple(p) for p in v], faces)
            boxes[name] = (v.min(axis=0), v.max(axis=0))
            points[name] = v
            pages(name, v, half, bend, 0.12)
        # In the last degrees all the sheets come to lie on each other. That is
        # what a shut book looks like inside, and nobody can see it.
        flat = half < 0.05
        # Page against page.
        turn = pi - 2 * half
        v = flexed(shapes["PageRight"][0], bend, wide)
        worst = max(worst, -float((v[:, 0] * sin(turn) + v[:, 1] * cos(turn)).min()))
        for i, a in enumerate(names):
            for b in names[i + 1 :]:
                if flat or kin(a, b) or (boxes[a][0] > boxes[b][1]).any() or (boxes[b][0] > boxes[a][1]).any():
                    continue
                n = len(trees[a].overlap(trees[b]))
                if n:
                    found.setdefault((a, b), []).append((when, n))
        for place, mouse in f["mice"].items():
            parts = [placed(limbs[n][0], mouse[n]) for n in limbs]
            v = np.concatenate(parts)
            faces, base = [], 0
            for n, p in zip(limbs, parts):
                faces += [tuple(base + k for k in q) for q in limbs[n][1]]
                base += len(p)
            pages("Mouse on " + place, v, half, bend, 0.06)
            lo, hi = v.min(axis=0), v.max(axis=0)
            tree = None
            for name in names:
                if flat or name.startswith("Tabs") or (lo > boxes[name][1]).any() or (boxes[name][0] > hi).any():
                    continue
                tree = tree or BVHTree.FromPolygons([tuple(p) for p in v], faces)
                n = len(tree.overlap(trees[name]))
                if n:
                    touched.setdefault((place, name), []).append((when, n))
            if half < 0.001:
                over = max(float(np.abs(v[:, 2]).max()) - deep / 2, -float(v[:, 0].min()) - wide)
                if over > 0.02:
                    out["Mouse on " + place] = over
        if half < 0.001:
            # The shut book hides everything but the crane's tab and the grip.
            for name in names:
                v = points[name]
                over = max(float(np.abs(v[:, 2]).max()) - deep / 2, -float(v[:, 0].min()) - wide)
                if over > 0.02 and not name.startswith(("Tabs", "Pull")):
                    out[name] = over
    for (a, b), hits in sorted(found.items(), key=lambda e: -len(e[1])):
        print("Meet", a, b, "from", hits[0][0], "to", hits[-1][0], "most", max(n for _, n in hits), "in", len(hits), "steps")
    for (a, b), hits in sorted(touched.items(), key=lambda e: -len(e[1])):
        print("Mouse on", a, "meets", b, "from", hits[0][0], "to", hits[-1][0], "most", max(n for _, n in hits), "in", len(hits), "steps")
    for (a, page), hits in through.items():
        print("Goes through the", page, "page:", a, "from", hits[0][0], "to", hits[-1][0], "by", max(n for _, n in hits))
    for name, over in out.items():
        print("Sticks out of the shut book:", name, round(over, 2))
    print("The pages meet with", round(worst, 3), "m of paper in each other")
    print("Folded in", len(frames), "steps,", len(found), "pairs meet,", len(touched), "touch the mouse,", len(through), "go through a page,", len(out), "stick out")
