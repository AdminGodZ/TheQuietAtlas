"""Leaves out what nobody can ever see: the backs of frames, the undersides
of tiles, everything inside a wall. A face stays if one straight line leads
from it out into the open."""

from math import cos, pi, sin, sqrt
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

golden = pi * (3 - sqrt(5))
sphere = []
for i in range(56):
    y = 1 - (2 * i + 1) / 56
    r = sqrt(1 - y * y)
    sphere.append(V((r * cos(golden * i), r * sin(golden * i), y)))
# Far apart directions first, so that most faces are done after one or two.
sphere = [sphere[(i * 23) % 56] for i in range(56)]


def strip(h, ground=0.0, rock=None):
    """Takes a model that is not finished yet, whose corners are Z up. The rock
    it stands on is a tree of faces that are Y up."""
    verts = [V(p) for p in h.verts]
    faces = list(h.faces)
    tree = BVHTree.FromPolygons(verts, faces, epsilon=0.0)

    def leads_out(p, d):
        if tree.ray_cast(p, d, 40)[3] is not None:
            return False
        if rock and rock.ray_cast(V((p.x, p.z, -p.y)), V((d.x, d.z, -d.y)), 40)[3] is not None:
            return False
        # The ground is not part of the model, but it hides just as well.
        return d.z >= 0 or (p.z - ground) / -d.z > 4

    def seen(face):
        ring = [verts[i] for i in face]
        middle = sum(ring, V()) / len(ring)
        n = V()
        for a, b in zip(ring, ring[1:] + ring[:1]):
            n += (a - middle).cross(b - middle)
        if n.length < 1e-10:
            return False
        n.normalize()
        for i, p in enumerate([middle] + [middle.lerp(q, 0.82) for q in ring[:: max(1, len(ring) // 4)]]):
            for d in sphere if i == 0 else sphere[(i * 9) % 20 :: 3]:
                s = 1 if d.dot(n) > 0 else -1
                if abs(d.dot(n)) > 0.06 and leads_out(p + n * 0.0015 * s, d):
                    return True
        return False

    keep = [seen(f) for f in faces]
    place, order = {}, []
    out = []
    for f, k in zip(faces, keep):
        if not k:
            continue
        for i in f:
            if i not in place:
                place[i] = len(order)
                order.append(i)
        out.append(tuple(place[i] for i in f))
    gone = 1 - len(out) / len(faces)
    h.faces = out
    h.inds = [m for m, k in zip(h.inds, keep) if k]
    h.smooth = [m for m, k in zip(h.smooth, keep) if k]
    h.verts = [h.verts[i] for i in order]
    h.tex = [h.tex[i] for i in order]
    h.col = [h.col[i] for i in order]
    print(h.root.name, "hidden", round(100 * gone), "percent of", len(faces))
