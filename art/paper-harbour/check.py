"""Folds the finished book in small steps and lists the sheets that cut into each other:
npm run art:paper -- --check"""

from math import cos, pi, sin
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
import card, studio

# Pieces that are glued, slotted or pinned to each other may touch.
FAMILY = ("Tower", "Lantern", "Roof", "Gallery", "Rail", "Finial", "CottageA", "CottageB", "Tabs", "Page")
GLUED = (("Crane", "Wing"), ("Beacon", "Flame"), ("Crown", "Wheel"), ("Crown", "Mill"), ("Gate", "Door"), ("Gate", "Awning"))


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


def run(steps=34):
    halves = [pi / 2 * (1 - k / steps) for k in range(steps)]
    poses = card.stand(halves)
    names = [c.name for c in card.cards if c.name in poses[0]]
    shapes = {}
    for name in names:
        mesh = bpy.data.objects[name + "Surface"].data
        shapes[name] = (np.array([(p.co.x, p.co.z, -p.co.y) for p in mesh.vertices]), [tuple(q.vertices) for q in mesh.polygons])
    found, through = {}, {}
    for half, pose in zip(halves, poses):
        trees, boxes = {}, {}
        for name in names:
            v, f = shapes[name]
            m = pose[name]
            v = v @ m[:3, :3].T + m[:3, 3]
            trees[name] = BVHTree.FromPolygons([tuple(p) for p in v], f)
            boxes[name] = (v.min(axis=0), v.max(axis=0))
            # Nothing may go through a page: neither the left one, which stays
            # level, nor the right one on its way over.
            turn = pi - 2 * half
            for page, up in (("left", v[:, 1]), ("right", v[:, 1] * cos(turn) - v[:, 0] * sin(turn))):
                deep = -float(up.min())
                if deep > 0.1:
                    through.setdefault((name, page), []).append((round(half / (pi / 2), 2), round(deep, 2)))
        for i, a in enumerate(names):
            for b in names[i + 1 :]:
                if kin(a, b) or (boxes[a][0] > boxes[b][1]).any() or (boxes[b][0] > boxes[a][1]).any():
                    continue
                n = len(trees[a].overlap(trees[b]))
                if n:
                    found.setdefault((a, b), []).append((round(half / (pi / 2), 2), n))
    for (a, b), hits in sorted(found.items(), key=lambda e: -len(e[1])):
        print("Meet", a, b, "from", hits[0][0], "to", hits[-1][0], "most", max(n for _, n in hits), "in", len(hits), "steps")
    for (a, page), hits in through.items():
        print("Goes through the", page, "page:", a, "from", hits[0][0], "to", hits[-1][0], "by", max(n for _, n in hits))
    # The shut book hides everything but the crane's tab and the grip.
    b = studio.dims["book"]
    out = 0
    for name in names:
        v, _ = shapes[name]
        m = poses[-1][name]
        v = v @ m[:3, :3].T + m[:3, 3]
        over = max(float(np.abs(v[:, 2]).max()) - b["deep"] / 2, -float(v[:, 0].min()) - b["wide"])
        if over > 0.02 and not name.startswith("Tabs"):
            out += 1
            print("Sticks out of the shut book:", name, round(over, 2))
    print("Folded in", steps, "steps,", len(found), "pairs meet,", len(through), "go through a page,", out, "stick out")
