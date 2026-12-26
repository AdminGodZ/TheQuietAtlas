"""The mason's yard: shapes that carry their own normals.

Every corner keeps the exact normal of its face, and the narrow strip that
rounds an edge runs from one to the other. Large plain walls stay perfectly
flat that way while all their edges catch the light, which is what this island
is made of. A shape also stores which paint covers it and how light or dark
this one stone is, so the browser can draw the whole town in a few calls and
repaint it for each of the five worlds.

Metres, Y up, +Z towards the viewer.
"""

from math import atan2, ceil, cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

rng = Random(1914)
paints = {}
# (name of the node, material) -> shapes
heap = {}


def vec(*a):
    return np.array(a, dtype=float)


def unit(a):
    a = np.asarray(a, dtype=float)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def turn(axis, angle):
    x, y, z = unit(axis)
    c, s = cos(angle), sin(angle)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) * c + s * k + (1 - c) * np.outer((x, y, z), (x, y, z))


def aim(direction, up=(0, 1, 0)):
    """A rotation that carries Z onto a direction."""
    z = unit(direction)
    u = np.asarray(up, dtype=float)
    if abs(z @ u) > 0.98:
        u = vec(1, 0, 0)
    x = unit(np.cross(u, z))
    return np.stack((x, np.cross(z, x), z), axis=1)


class Shape:
    def __init__(self, p, n, f, paint="wall", value=0.5):
        self.p = np.asarray(p, dtype=float).reshape(-1, 3)
        self.n = np.asarray(n, dtype=float).reshape(-1, 3)
        self.f = np.asarray(f, dtype=int).reshape(-1, 3)
        k = len(self.p)
        self.c = np.full(k, paints[paint] if isinstance(paint, str) else paint, dtype=float)
        self.v = np.broadcast_to(np.asarray(value, dtype=float), (k,)).copy()

    def move(self, at=(0, 0, 0), rot=None, size=1):
        self.p = self.p * size
        if rot is not None:
            self.p, self.n = self.p @ rot.T, self.n @ rot.T
        self.p = self.p + np.asarray(at, dtype=float)
        return self

    def copy(self):
        s = Shape(self.p.copy(), self.n.copy(), self.f.copy())
        s.c, s.v = self.c.copy(), self.v.copy()
        return s

    def mirror(self, axis=0):
        m = np.ones(3)
        m[axis] = -1
        self.p, self.n = self.p * m, self.n * m
        return self

    def bend(self, change):
        """Push the points through a function and let the normals follow it."""
        e = 1e-3
        t = aim_each(self.n)
        here = change(self.p)
        a = change(self.p + e * t[:, :, 0]) - here
        b = change(self.p + e * t[:, :, 1]) - here
        n = unit(np.cross(a, b))
        self.p = here
        self.n = n * np.sign((n * self.n).sum(1, keepdims=True) + 1e-9)
        return self


def aim_each(n):
    ref = np.where(np.abs(n[:, 1:2]) < 0.9, vec(0, 1, 0), vec(1, 0, 0))
    x = unit(np.cross(ref, n))
    return np.stack((x, np.cross(n, x), n), axis=2)


def join(shapes):
    shapes = [s for s in shapes if s is not None and len(s.f)]
    base, f = 0, []
    for s in shapes:
        f.append(s.f + base)
        base += len(s.p)
    out = Shape(np.vstack([s.p for s in shapes]), np.vstack([s.n for s in shapes]), np.vstack(f))
    out.c = np.concatenate([s.c for s in shapes])
    out.v = np.concatenate([s.v for s in shapes])
    return out


def put(shape, material="Stone", worlds=31, node="Town"):
    """Hand a shape over. "worlds" has a bit for every world that contains it."""
    if isinstance(shape, (list, tuple)):
        shape = join(shape)
    # Wind the triangles the way their normals point.
    a, b, c = (shape.p[shape.f[:, k]] for k in range(3))
    out = np.cross(b - a, c - a)
    area = np.linalg.norm(out, axis=1)
    back = (out * shape.n[shape.f].sum(1)).sum(1) < 0
    shape.f[back] = shape.f[back][:, ::-1]
    shape.f = shape.f[area > 1e-10]
    key = (f"{node}-{worlds}", material)
    heap.setdefault(key, []).append(shape)
    return shape


def noise(p, size, seed=0):
    """Smooth value noise in [-1, 1]."""
    lattice = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32))
    q = np.asarray(p, dtype=float) / size + 100.37
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = 0
    for corner in range(8):
        o = np.array([corner & 1, corner >> 1 & 1, corner >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        c = (i + o) % 32
        total = total + w * lattice[c[..., 0], c[..., 1], c[..., 2]]
    return total


def by_hand(shape, amount=0.008, size=0.9, seed=5):
    """Nothing here was drawn with a ruler."""
    p = shape.p
    d = np.stack([noise(p, size, seed + k) for k in range(3)], axis=1)
    shape.p = p + d * amount
    return shape


def grid(p, n, paint="wall", value=0.5, wrap=(False, False)):
    """A surface from rows and columns of points."""
    p, n = np.asarray(p, dtype=float), np.asarray(n, dtype=float)
    rows, cols = p.shape[:2]
    i, j = np.meshgrid(
        np.arange(rows if wrap[0] else rows - 1), np.arange(cols if wrap[1] else cols - 1), indexing="ij"
    )
    i, j = i.ravel(), j.ravel()
    a, b = i * cols + j, i * cols + (j + 1) % cols
    c, d = (i + 1) % rows * cols + (j + 1) % cols, (i + 1) % rows * cols + j
    return Shape(p, n, np.vstack((np.stack((a, b, c), 1), np.stack((a, c, d), 1))), paint, value)


# Outlines in the plane ------------------------------------------------------


def split(loop, step, closed=True):
    """Cut long edges, so that light has places to settle."""
    out = []
    k = len(loop)
    for i in range(k if closed else k - 1):
        a, b = np.asarray(loop[i], dtype=float), np.asarray(loop[(i + 1) % k], dtype=float)
        m = max(1, ceil(np.linalg.norm(b - a) / step - 1e-6))
        out += [a + (b - a) * j / m for j in range(m)]
    if not closed:
        out.append(np.asarray(loop[-1], dtype=float))
    return np.array(out)


def edges_of(loop, closed=True):
    """Outward normals of the edges of an outline that keeps its solid on the left."""
    d = (np.roll(loop, -1, axis=0) if closed else np.vstack((loop[1:], loop[-1:]))) - loop
    if not closed:
        d[-1] = d[-2]
    return unit(np.stack((d[:, 1], -d[:, 0]), axis=1))


def inset(loop, amount, closed=True):
    """Move an outline into its solid, with mitred corners."""
    e = edges_of(loop, closed)
    before = np.roll(e, 1, axis=0) if closed else np.vstack((e[:1], e[:-1]))
    m = unit(e + before)
    return loop - m * (amount / np.maximum((m * e).sum(1, keepdims=True), 0.3))


def inside(points, loops):
    odd = np.zeros(len(points), dtype=bool)
    x, y = points[:, 0], points[:, 1]
    for loop in loops:
        a, b = loop, np.roll(loop, -1, axis=0)
        for (x0, y0), (x1, y1) in zip(a, b):
            if y0 != y1:
                cross = (y0 > y) != (y1 > y)
                odd ^= cross & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return odd


def sheet(loops, step):
    """Fill outlines with even triangles. Holes run the other way round."""
    pts, edges = [], []
    for loop in loops:
        base = len(pts)
        pts += [tuple(p) for p in loop]
        edges += [(base + i, base + (i + 1) % len(loop)) for i in range(len(loop))]
    rim = np.array(pts)
    lo, hi = rim.min(0), rim.max(0)
    count = np.maximum(1, np.ceil((hi - lo) / step)).astype(int)
    if count.max() > 1:
        u = np.stack(
            np.meshgrid(*[lo[k] + (np.arange(count[k]) + 0.5) * (hi - lo)[k] / count[k] for k in (0, 1)]), -1
        ).reshape(-1, 2)
        u = u[inside(u, loops)]
        if len(u):
            near = np.array([np.min(((rim - q) ** 2).sum(1)) for q in u])
            pts += [tuple(q) for q in u[near > (0.38 * step) ** 2]]
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 1, 1e-6)
    v = np.array([tuple(p) for p in v])
    f = np.array([t for t in f if len(t) == 3], dtype=int)
    return v, f[inside(v[f].mean(1), loops)]


ROUND = ((1.0, 0.0), (0.29, 0.29), (0.0, 1.0))


def prism(loops, depth, bevel=0.018, step=0.42, paint="wall", value=0.5, back=True, smooth=0.6):
    """A thick plate with rounded edges, standing in the XY plane, centred on Z."""
    parts = []
    loops = [np.asarray(l, dtype=float) for l in loops]
    faces = [inset(l, bevel) for l in loops]
    v, f = sheet(faces, step)
    h = depth / 2
    for s in (1, -1) if back else (1,):
        p = np.column_stack((v, np.full(len(v), s * h)))
        parts.append(Shape(p, np.tile((0, 0, s), (len(v), 1)), f, paint, value))
    for loop in loops:
        parts.append(rim(loop, h, bevel, step, paint, value, back, smooth))
    return join(parts)


def rim(loop, h, bevel, step, paint, value, back=True, smooth=0.6):
    k = len(loop)
    e = edges_of(loop)
    before = np.roll(e, 1, axis=0)
    soft = (e * before).sum(1) > cos(smooth)
    start = np.where(soft[:, None], unit(e + before), e)
    after, soon = np.roll(e, -1, axis=0), np.roll(soft, -1)
    end = np.where(soon[:, None], unit(e + after), e)
    flat = max(1, ceil((2 * h - 2 * bevel) / step))
    ring = [(o * bevel, h - d * bevel, 1 - 0.5 * i) for i, (o, d) in enumerate(ROUND)]
    ring += [(0, h - bevel - (2 * h - 2 * bevel) * j / flat, 0) for j in range(1, flat)]
    if back:
        ring += [(o, -z, -t) for o, z, t in reversed(ring[:3])]
    else:
        ring += [(0, -h, 0)]
    levels = {o: inset(loop, o) for o in {r[0] for r in ring}}
    P = np.zeros((len(ring), k, 2, 3))
    N = np.zeros((len(ring), k, 2, 3))
    for i, (o, z, t) in enumerate(ring):
        l = levels[o]
        for side, (at, n) in enumerate(((l, start), (np.roll(l, -1, axis=0), end))):
            P[i, :, side, :2], P[i, :, side, 2] = at, z
            N[i, :, side, :2] = n * cos(t * pi / 2)
            N[i, :, side, 2] = sin(t * pi / 2)
    base = np.arange(len(ring) - 1)[:, None] * 2 * k + np.arange(k)[None] * 2
    a, b, c, d = base, base + 1, base + 1 + 2 * k, base + 2 * k
    f = np.stack((a, b, c, a, c, d), -1).reshape(-1, 3)
    return Shape(P.reshape(-1, 3), N.reshape(-1, 3), f, paint, value)


def block(size, bevel=0.015, step=9, paint="wall", value=0.5):
    """A dressed stone, centred on its origin."""
    half = np.asarray(size, dtype=float) / 2
    b = min(bevel, half.min() * 0.6)
    parts = []
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        nu, nw = (max(1, ceil(2 * half[k] / step)) for k in (u, w))
        for s in (1, -1):
            x = np.linspace(-half[u] + b, half[u] - b, nu + 1)
            y = np.linspace(-half[w] + b, half[w] - b, nw + 1)
            p = np.zeros((nu + 1, nw + 1, 3))
            p[..., u], p[..., w] = np.meshgrid(x, y, indexing="ij")
            p[..., axis] = s * half[axis]
            n = np.zeros_like(p)
            n[..., axis] = s
            parts.append(grid(p, n, paint, value))
    if b > 0:
        for axis in range(3):
            u, w = (axis + 1) % 3, (axis + 2) % 3
            m = max(1, ceil(2 * half[axis] / step))
            run = np.linspace(-half[axis] + b, half[axis] - b, m + 1)
            for su in (1, -1):
                for sw in (1, -1):
                    p, n = np.zeros((3, m + 1, 3)), np.zeros((3, m + 1, 3))
                    for i, (o, d) in enumerate(ROUND):
                        p[i, :, u] = su * (half[u] - o * b)
                        p[i, :, w] = sw * (half[w] - d * b)
                        n[i, :, u], n[i, :, w] = su * sin(i * pi / 4), sw * cos(i * pi / 4)
                    p[..., axis] = run
                    parts.append(grid(p, n, paint, value))
        for corner in range(8):
            s = np.array([1 if corner >> k & 1 else -1 for k in range(3)])
            p = [s * (half - b * (1 - np.eye(3)[k])) for k in range(3)]
            n = [np.eye(3)[k] * s for k in range(3)]
            # Halfway along each of the three edges that meet here.
            for k in range(3):
                off = np.full(3, 0.29)
                off[k] = 1
                p.append(s * (half - b * off))
                n.append(unit((off < 1) * s))
            parts.append(Shape(p, n, [(0, 5, 4), (1, 3, 5), (2, 4, 3), (3, 4, 5)], paint, value))
    return join(parts)


def corners(line, closed, smooth):
    """Split a polyline into segments with a normal at both of their ends."""
    line = np.asarray(line, dtype=float)
    e = edges_of(line, closed)
    k = len(line) if closed else len(line) - 1
    out = []
    for i in range(k):
        a, b = line[i], line[(i + 1) % len(line)]
        before = e[i - 1] if closed or i else e[i]
        after = e[(i + 1) % len(line)] if closed or i < k - 1 else e[i]
        na = unit(e[i] + before) if e[i] @ before > cos(smooth) else e[i]
        nb = unit(e[i] + after) if e[i] @ after > cos(smooth) else e[i]
        out.append((a, b, na, nb))
    return out


def moulding(path, profile, closed=False, paint="trim", value=0.5, step=0.5, smooth=0.7, caps=True):
    """Draw a profile along a line in the XY plane.

    The profile lists (outwards, along Z) and is traversed with its solid on
    the left. Outwards is the right hand side of the path.
    """
    path = split(np.asarray(path, dtype=float), step, closed)
    k = len(path)
    e = edges_of(path, closed)
    before = np.roll(e, 1, axis=0) if closed else np.vstack((e[:1], e[:-1]))
    if not closed:
        e[-1] = before[-1]
    m = unit(e + before)
    m = m / np.maximum((m * e).sum(1, keepdims=True), 0.3)
    soft = (e * before).sum(1) > cos(0.55)
    parts = []
    segments = k if closed else k - 1
    for a, b, na, nb in corners(profile, False, smooth):
        P, N = np.zeros((segments, 2, 2, 3)), np.zeros((segments, 2, 2, 3))
        for i in range(segments):
            j = (i + 1) % k
            for end, at in ((0, i), (1, j)):
                face = unit(e[at] + before[at]) if soft[at] or (not closed and at in (0, k - 1)) else e[i]
                for side, (q, n) in enumerate(((a, na), (b, nb))):
                    P[i, end, side, :2] = path[at] + m[at] * q[0]
                    P[i, end, side, 2] = q[1]
                    N[i, end, side, :2] = face * n[0]
                    N[i, end, side, 2] = n[1]
        base = np.arange(segments)[:, None] * 4
        f = (base + np.array([[0, 1, 3, 0, 3, 2]])).reshape(-1, 3)
        parts.append(Shape(P.reshape(-1, 3), N.reshape(-1, 3), f, paint, value))
    if caps and not closed:
        flat = np.asarray(profile, dtype=float)
        v, _, f, *_ = delaunay_2d_cdt(
            [Vector(p) for p in flat], [(i, (i + 1) % len(flat)) for i in range(len(flat))], [], 1, 1e-6
        )
        v = np.array([tuple(p) for p in v])
        f = np.array([t for t in f if len(t) == 3], dtype=int).reshape(-1, 3)
        for at, s in ((0, -1), (k - 1, 1)):
            way = np.array([-e[at][1], e[at][0], 0]) * s
            p = np.column_stack((path[at] + v[:, :1] * m[at], v[:, 1]))
            parts.append(Shape(p, np.tile(way, (len(p), 1)), f, paint, value))
    return join(parts)


def lathe(profile, n=32, paint="wall", value=0.5, smooth=0.7, sweep=tau, start=0.0, wave=None):
    """Turn a profile of (radius, height), listed upwards on the outside."""
    a = start + np.linspace(0, sweep, n + 1)
    parts = []
    for p, q, np_, nq in corners(np.asarray(profile, dtype=float), False, smooth):
        P, N = np.zeros((2, n + 1, 3)), np.zeros((2, n + 1, 3))
        for i, (at, m) in enumerate(((p, np_), (q, nq))):
            r = at[0] * (wave(a, at[1]) if wave else 1)
            P[i, :, 0], P[i, :, 1], P[i, :, 2] = r * np.sin(a), at[1], r * np.cos(a)
            N[i, :, 0], N[i, :, 1], N[i, :, 2] = m[0] * np.sin(a), m[1], m[0] * np.cos(a)
        parts.append(grid(P, N, paint, value))
    return join(parts)


def ball(r, n=24, k=14, paint="wall", value=0.5):
    r = np.broadcast_to(np.asarray(r, dtype=float), (3,))
    a, t = np.linspace(0, tau, n + 1), np.linspace(-pi / 2, pi / 2, k + 1)
    d = np.stack(
        (np.outer(np.cos(t), np.sin(a)), np.outer(np.sin(t), np.ones(n + 1)), np.outer(np.cos(t), np.cos(a))), -1
    )
    return grid(d * r, unit(d / r), paint, value)


def smooth_path(knots, count):
    """An even curve through its knots. Extra columns are carried along."""
    k = np.asarray(knots, dtype=float)
    k = np.vstack((2 * k[0] - k[1], k, 2 * k[-1] - k[-2]))
    t = np.linspace(0, len(knots) - 1 - 1e-9, count * 6)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = k[i], k[i + 1], k[i + 2], k[i + 3]
    out = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]
    at = np.linspace(0, s[-1], count)
    return np.stack([np.interp(at, s, out[:, j]) for j in range(out.shape[1])], axis=1)


def tube(path, r, n=10, paint="iron", value=0.5, caps=True, flat=1.0, up=None):
    """A round bar along a path, or a flat one with "flat" below one."""
    path = np.asarray(path, dtype=float)
    k = len(path)
    r = np.broadcast_to(np.asarray(r, dtype=float), (k,))
    way = unit(np.gradient(path, axis=0))
    u = np.asarray(up, dtype=float) if up is not None else (vec(0, 0, 1) if abs(way[0][2]) < 0.9 else vec(1, 0, 0))
    P, N = np.zeros((k, n + 1, 3)), np.zeros((k, n + 1, 3))
    a = np.linspace(0, tau, n + 1)
    for i in range(k):
        w = unit(np.cross(way[i], u))
        u = np.cross(w, way[i])
        P[i] = path[i] + r[i] * (np.outer(np.cos(a), u) + flat * np.outer(np.sin(a), w))
        N[i] = unit(np.outer(np.cos(a), u) + np.outer(np.sin(a), w) / flat)
    parts = [grid(P, N, paint, value)]
    if caps:
        for i, s in ((0, -1), (k - 1, 1)):
            if r[i] < 1e-4:
                continue
            p = np.vstack((path[i], P[i, :-1]))
            f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
            parts.append(Shape(p, np.tile(way[i] * s, (n + 1, 1)), f, paint, value))
    return join(parts)


def arch(centre, half, spring, foot=0.0, n=18):
    """The line of a round arch from the foot of one jamb to the other."""
    a = np.linspace(pi, 0, n + 1)
    arc = np.stack((centre + half * np.cos(a), spring + half * np.sin(a)), 1)
    return np.vstack(([[centre - half, foot]], arc, [[centre + half, foot]]))


def upright(at, axis):
    """Stand a drawing made in the XY plane against a wall that faces X or Z."""
    rot = np.eye(3) if axis == "z" else turn((0, 1, 0), pi / 2)
    return dict(at=at, rot=rot)


FLAT = turn((1, 0, 0), -pi / 2)


def ground(shape, y):
    """Lay a drawing made in the XY plane on the floor. Its Y runs to the back."""
    return shape.move((0, y, 0), FLAT)
