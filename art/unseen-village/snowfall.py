"""Lets snow settle on a finished model. Every upward face that can see the
sky collects a layer, the layer is softened as a volume, and its skin is taken
off. So the snow keeps the shape of a house that is not drawn at all."""

from math import atan2, cos, hypot, sin, tau
from random import Random
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from sculpt import Clay
from studio import UP, Model, white


# Snow falls through what is fine or soft, and lies on what is below.
FINE = ("Leaf", "Petal", "Rope", "Cloth", "Wrought", "Brass")


def triangles(h):
    p = np.array(h.verts, dtype=np.float64)
    p = np.stack((p[:, 0], p[:, 2], -p[:, 1]), axis=1)
    fine = [i for i, name in enumerate(h.slots) if name in FINE]
    t = np.array([(f[0], f[i], f[i + 1]) for f, m in zip(h.faces, h.inds) if m not in fine for i in range(1, len(f) - 1)])
    return p, t


def blur(a, sigma):
    r = int(np.ceil(sigma * 2.6))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    for axis in range(3):
        total = np.zeros_like(a)
        n = a.shape[axis]
        for i, w in enumerate(k):
            s = i - r
            src = [slice(None)] * 3
            dst = [slice(None)] * 3
            src[axis] = slice(max(0, -s), n - max(0, s))
            dst[axis] = slice(max(0, s), n - max(0, -s))
            total[tuple(dst)] += w * a[tuple(src)]
        a = total
    return a


def pieces(count, faces):
    """A number for every corner that is the same all over one piece."""
    f = np.array([t[:3] for t in faces])
    mark = np.arange(count)
    while True:
        low = np.minimum.reduce([mark[f[:, 0]], mark[f[:, 1]], mark[f[:, 2]]])
        new = mark.copy()
        for i in range(3):
            np.minimum.at(new, f[:, i], low)
        new = new[new]
        if (new == mark).all():
            return mark
        mark = new


def settle(h, name, at, rot, thick=0.16, voxel=0.024, share=0.3, steep=0.36, icy=True, only=None, seed=3, crumb=0.075, fine=0.1):
    p, t = triangles(h)
    a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]
    n = np.cross(b - a, c - a)
    size = np.linalg.norm(n, axis=1)
    keep = (size > 1e-9) & (n[:, 1] / np.maximum(size, 1e-12) > steep)
    if only is not None:
        keep &= only((a + b + c) / 3)
    a, b, c, up, size = a[keep], b[keep], c[keep], n[keep][:, 1] / size[keep], size[keep] / 2
    rng = np.random.default_rng(seed)
    count = np.maximum(1, np.ceil(size / (voxel * 0.72) ** 2)).astype(int)
    which = np.repeat(np.arange(len(a)), count)
    u, v = rng.random(len(which)), rng.random(len(which))
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    pts = a[which] + (b - a)[which] * u[:, None] + (c - a)[which] * v[:, None]
    lean = up[which]
    tree = BVHTree.FromPolygons([V(q) for q in p], [tuple(map(int, f)) for f in t], epsilon=0.0)
    rays = [V((0, 1, 0))] + [V((0.36 * cos(tau * i / 6), 1, 0.36 * sin(tau * i / 6))).normalized() for i in range(6)]
    open_ = np.zeros(len(pts), dtype=np.float32)
    for i, q in enumerate(pts):
        s = V(q) + V((0, 0.012, 0))
        # A point below another tile sees nothing at all.
        if tree.ray_cast(s, rays[0], 2.4)[3] is not None:
            clear = sum(tree.ray_cast(s, d, 2.4)[3] is None for d in rays[1:]) * 0.5
        else:
            clear = 1 + sum(tree.ray_cast(s, d, 2.4)[3] is None for d in rays[1:])
        open_[i] = clear / 7
    ok = open_ > 0.2
    pts, lean, open_ = pts[ok], lean[ok], open_[ok]
    if not len(pts):
        return None
    # A ledge at a wall sees half the sky and still gathers a full pillow.
    deep = thick * np.clip(open_ * 1.75, 0, 1) ** 0.8 * np.clip((lean - 0.3) / 0.45, 0.25, 1)
    pad = voxel * 6
    low, high = pts.min(axis=0) - pad, pts.max(axis=0) + pad + (0, thick, 0)
    clay = Clay.__new__(Clay)
    clay.low, clay.voxel = low, voxel
    shape = np.ceil((high - low) / voxel).astype(int) + 1
    full = np.zeros(shape, dtype=np.float32)
    cell = np.rint((pts - low) / voxel).astype(int)
    tall = np.maximum(1, np.rint(deep / voxel)).astype(int)
    for k in range(int(tall.max()) + 1):
        on = tall >= k
        full[cell[on, 0], cell[on, 1] + k, cell[on, 2]] = 1
    soft = blur(full, 1.25)
    del full
    clay.d = (share - soft) * voxel * 3
    solid = int((soft > share).sum())
    skin = int(np.abs(np.diff((soft > share).astype(np.int8), axis=1)).sum()) * 2
    co, faces, no = clay.skin(max(500, int(skin * fine)), 2)
    # Crumbs on knobs and petals would only look like dust in the air.
    mark = pieces(len(co), faces)
    names, mark = np.unique(mark, return_inverse=True)
    lowest, highest = np.full((len(names), 3), 9e9), np.full((len(names), 3), -9e9)
    np.minimum.at(lowest, mark, co)
    np.maximum.at(highest, mark, co)
    span = highest - lowest
    good = span[:, 0] * span[:, 2] > crumb
    keep = good[mark]
    index = np.cumsum(keep) - 1
    faces = [tuple(int(index[i]) for i in f) for f in faces if keep[f[0]]]
    kept = np.zeros(shape + 2, dtype=bool)
    k = np.rint((co[keep] - low) / voxel).astype(int)
    for dx in (-2, 0, 2):
        for dz in (-2, 0, 2):
            q = np.clip(k + (dx, 0, dz), 0, shape)
            kept[q[:, 0], q[:, 1], q[:, 2]] = True
            kept[q[:, 0], np.maximum(q[:, 1] - 2, 0), q[:, 2]] = True
    co = co[keep]
    held = kept[cell[:, 0], cell[:, 1], cell[:, 2]] | kept[cell[:, 0], cell[:, 1] + 1, cell[:, 2]]
    pts, deep = pts[held], deep[held]
    # For the thaw: how far each corner has grown from what lies under it, how
    # steep that is, and which way it slopes.
    tones = []
    for q in co:
        _, n, _, d = tree.ray_cast(V(map(float, q)) + V((0, 0.004, 0)), V((0, -1, 0)), 0.5)
        if n is None:
            tones.append((0.0, 0.0, 0.0))
            continue
        n = n if n.y > 0 else -n
        tones.append((min(1.0, d / 0.35), min(1.0, hypot(n.x, n.z)), (atan2(n.z, n.x) / tau) % 1))
    s = Model(name, at, rot)
    s.part("Snow", [tuple(map(float, q)) for q in co], faces, white, colors=tones, smooth=True)
    if icy:
        icicles(s, h, pts, deep, tree, Random(seed))
    s.finish()
    print(name, solid, "cells", len(faces), "faces")
    return s


def icicles(s, h, pts, deep, tree, r):
    """Hang ice where a snowy edge has nothing below it."""
    order = list(range(len(pts)))
    r.shuffle(order)
    taken = []
    for i in order[: 9000]:
        if len(taken) > 90:
            break
        p = V(pts[i])
        if deep[i] < 0.05:
            continue
        # Step out over the edge in one of four directions.
        for d in (V((1, 0, 0)), V((-1, 0, 0)), V((0, 0, 1)), V((0, 0, -1))):
            q = p + d * 0.035
            if tree.ray_cast(q + V((0, 0.02, 0)), V((0, -1, 0)), 0.75)[3] is not None:
                continue
            if any((q - o).length < 0.085 for o in taken):
                break
            taken.append(q)
            long = r.uniform(0.05, 0.2) * (1.5 if r.random() < 0.2 else 1)
            w = 0.011 + long * 0.05
            root = p + d * 0.012 - V((0, 0.004, 0))
            s.turn("Ice", root, [(w * 1.4, 0.015), (w * 0.8, -long * 0.35), (0.0012, -long)][::-1], white, UP, 5)
            break

