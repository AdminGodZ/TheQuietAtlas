"""Where the thousand small lamps of the last night stand: on ledges, steps, sills and roofs."""

from math import cos, pi, sin
from random import Random
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from ground import lamps
from studio import V, Model, white

places = ["Mountain", "Monastery", "Facade", "Gable", "Hermitages", "Ridge", "Bastions", "Kitchen", "WheelHouse", "GongFrame"]
# Towards the visitor, who has to see nearly all of them.
yaw, pitch = -0.16, 0.13


def build():
    trees = []
    for name in places:
        mesh = bpy.data.objects[name + "Surface"].data
        trees.append(BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices for p in mesh.polygons]))

    def cast(p, d, far=80):
        """The first thing in the way, in the coordinates of Blender, where z is up."""
        best = (None, None, far)
        for tree in trees:
            at, normal, _, away = tree.ray_cast(p, d, best[2])
            if at:
                best = (at, normal, away)
        return best

    down = Vector((0, 0, -1))
    eye = Vector((sin(yaw) * cos(pitch), -cos(yaw) * cos(pitch), sin(pitch)))
    r = Random(1000)
    bowls = [Vector((p.x, -p.z, p.y)) for p in lamps()]
    chosen, cells = [], {}
    shown, others = 0, 0
    for _ in range(90000):
        if shown >= 860 and others >= 140:
            break
        p = Vector((r.uniform(-14, 14), r.uniform(-7.5, 8.5), 26))
        while True:
            at, normal, _ = cast(p, down)
            if not at or at.z < 0.7:
                break
            p = at - Vector((0, 0, 0.02))
            if normal.z < 0.8:
                continue
            spot = at + Vector((0, 0, 0.03))
            # There must be room above, and no other lamp too close.
            if cast(spot, -down, 0.5)[0]:
                continue
            cell = tuple(int(c // 0.4) for c in spot)
            near = [q for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) for q in cells.get((cell[0] + i, cell[1] + j, cell[2] + k), ())]
            if any((q - spot).length < 0.38 for q in near) or any((q - spot).length < 0.85 for q in bowls):
                continue
            free = not cast(spot + Vector((0, 0, 0.06)), eye)[0]
            if (shown >= 860) if free else (others >= 140):
                continue
            shown, others = shown + free, others + (not free)
            cells.setdefault(cell, []).append(spot)
            chosen.append(at)
    print("small lamps on the mountain:", shown, "+", others)
    # Each is only a mark. The browser reads the marks and lights a flame there.
    h = Model("Thousand")
    for p in chosen:
        o = V((p.x, p.z, -p.y))
        h.part("Flame", [o + V((0.02 * cos(a), 0, 0.02 * sin(a))) for a in (0, 2 * pi / 3, 4 * pi / 3)], [(0, 2, 1)], white)
    h.finish()
