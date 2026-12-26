"""Large smooth meshes from arrays. Same frame and paint as studio.Model."""

import bpy
import numpy as np
from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt
import form
import studio
from paint import linear


def tone(c):
    return np.array(linear(c) if isinstance(c, int) else c, dtype=np.float32)


def blend(a, b, w):
    a, b = np.asarray(a, dtype=np.float32), np.asarray(b, dtype=np.float32)
    return a + (b - a) * np.clip(np.asarray(w), 0, 1)[..., None]


def noise(p, size, seed=0):
    from sculpt import noise as grain

    return grain(np.asarray(p, dtype=np.float32), size, seed)


def knots(x, pairs, tight=True):
    """A smooth curve through a few points. A tight one never overshoots them."""
    k, y = np.array(pairs, dtype=float).T
    h, d = np.diff(k), np.diff(y) / np.diff(k)
    m = np.r_[d[0], (d[:-1] * h[1:] + d[1:] * h[:-1]) / (h[:-1] + h[1:]), d[-1]]
    if tight:
        same = d[:-1] * d[1:] > 0
        with np.errstate(divide="ignore", invalid="ignore"):
            a, b = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
            m[1:-1] = np.where(same, (a + b) / (a / d[:-1] + b / d[1:]), 0)
    x = np.clip(np.asarray(x, dtype=float), k[0], k[-1])
    i = np.clip(np.searchsorted(k, x, side="right") - 1, 0, len(h) - 1)
    f = (x - k[i]) / h[i]
    return (
        (2 * f**3 - 3 * f**2 + 1) * y[i]
        + (f**3 - 2 * f**2 + f) * h[i] * m[i]
        + (3 * f**2 - 2 * f**3) * y[i + 1]
        + (f**3 - f**2) * h[i] * m[i + 1]
    )


class Shell:
    """Collects patches of one rigid part and writes them as one mesh."""

    def __init__(self, name, at=(0, 0, 0), rot=None, parent=None):
        self.root = studio.frame(name, at, rot, parent)
        self.p, self.f, self.c, self.uv, self.m, self.slots, self.sharp = [], [], [], [], [], [], []
        self.n = 0

    def add(self, material, points, faces, colour=0xFFFFFF, uv=None, smooth=True):
        points = np.asarray(points, dtype=np.float32).reshape(-1, 3)
        colour = np.asarray(tone(colour) if isinstance(colour, int) else colour, dtype=np.float32)
        if colour.ndim == 1:
            colour = np.tile(colour, (len(points), 1))
        if uv is None:
            uv = np.c_[points[:, 0] * 0.31 + points[:, 1] * 0.17, points[:, 2] * 0.31 + points[:, 1] * 0.23]
        if material not in self.slots:
            self.slots.append(material)
        self.p.append(points)
        self.c.append(colour.reshape(-1, 3))
        self.uv.append(np.asarray(uv, dtype=np.float32))
        k = self.slots.index(material)
        for face in faces:
            self.f.append(tuple(int(i) + self.n for i in face))
            self.m.append(k)
            self.sharp.append(smooth)
        self.n += len(points)
        return self

    def loft(self, material, rows, colour=0xFFFFFF, uv=None, closed=True, caps=(False, False), flip=False, smooth=True):
        """A skin over rows of points that all have the same count."""
        rows = np.asarray(rows, dtype=np.float32)
        k, n = rows.shape[:2]
        a = np.arange(k * n).reshape(k, n)
        right = np.roll(a, -1, 1) if closed else a[:, 1:]
        left = a if closed else a[:, :-1]
        quads = np.stack((left[:-1], right[:-1], right[1:], left[1:]), axis=-1).reshape(-1, 4)
        if uv is None:
            along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rows, axis=0), axis=2).mean(1))]
            step = np.linalg.norm(np.diff(rows, axis=1), axis=2).mean(0)
            across = np.r_[0, np.cumsum(step)]
            uv = np.stack(np.meshgrid(along, across, indexing="ij"), axis=-1).reshape(-1, 2) * 0.3
        faces = [tuple(q[::-1]) if flip else tuple(q) for q in quads]
        if caps[0]:
            faces.append(tuple(a[0]) if flip else tuple(a[0][::-1]))
        if caps[1]:
            faces.append(tuple(a[-1][::-1]) if flip else tuple(a[-1]))
        c = np.asarray(tone(colour) if isinstance(colour, int) else colour, dtype=np.float32)
        if c.ndim == 3:
            c = c.reshape(-1, 3)
        return self.add(material, rows.reshape(-1, 3), faces, c, np.asarray(uv).reshape(-1, 2), smooth)

    def tube(self, material, path, radius, colour=0xFFFFFF, n=10, caps=True, uvs=0.42):
        path = np.asarray(path, dtype=float)
        way = np.gradient(path, axis=0)
        way /= np.linalg.norm(way, axis=1, keepdims=True)
        r = np.broadcast_to(radius, len(path))
        side = np.cross(way[0], (0, 1, 0) if abs(way[0, 1]) < 0.9 else (1, 0, 0))
        t = np.arange(n) * 2 * np.pi / n
        rows = []
        for p, d, q in zip(path, way, r):
            side = side - d * (side @ d)
            side /= np.linalg.norm(side)
            up = np.cross(side, d)
            rows.append(p + q * (np.cos(t)[:, None] * side + np.sin(t)[:, None] * up))
        along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        uv = np.stack(np.meshgrid(along * uvs, t / 6.283, indexing="ij"), axis=-1)
        return self.loft(material, rows, colour, uv, caps=(caps, caps), flip=False)

    def turn(self, material, at, axis, profile, colour=0xFFFFFF, n=48, swell=None, uvs=0.3):
        """A lathe. The profile is radius and way along the axis."""
        axis = V(axis).normalized()
        q = V((0, 0, 1)).rotation_difference(axis).to_matrix()
        q = np.array(q)
        t = np.arange(n) * 2 * np.pi / n
        rows = []
        for r, z in profile:
            k = r * (1 if swell is None else swell(t, r, z))
            rows.append(np.c_[k * np.cos(t), k * np.sin(t), np.full(n, z)] @ q.T + np.asarray(at))
        c = colour
        if not isinstance(c, int) and np.ndim(c) == 2 and len(c) == len(profile):
            c = np.repeat(np.asarray(c)[:, None], n, axis=1)
        z = np.array(profile)
        along = np.r_[0, np.cumsum(np.hypot(*np.diff(z, axis=0).T))]
        uv = np.stack(np.meshgrid(along * uvs, t / 6.283 * 6, indexing="ij"), axis=-1)
        caps = (profile[0][0] > 1e-4, profile[-1][0] > 1e-4)
        return self.loft(material, rows, c, uv, caps=caps)

    def finish(self):
        p = np.concatenate(self.p)
        mesh = bpy.data.meshes.new(self.root.name + "Geometry")
        mesh.from_pydata(np.stack((p[:, 0], -p[:, 2], p[:, 1]), axis=1), [], self.f)
        for m in self.slots:
            mesh.materials.append(studio.materials[m])
        mesh.polygons.foreach_set("material_index", np.array(self.m, dtype=np.int32))
        mesh.polygons.foreach_set("use_smooth", np.array(self.sharp, dtype=bool))
        index = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get("vertex_index", index)
        uv = np.concatenate(self.uv)
        mesh.uv_layers.new(name="Flow").data.foreach_set("uv", uv[index].ravel())
        paint = np.ones((len(p), 4), dtype=np.float32)
        paint[:, :3] = np.clip(np.concatenate(self.c), 0, 1)
        layer = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        layer.data.foreach_set("color", paint.ravel())
        mesh.color_attributes.active_color = layer
        mesh.update()
        obj = bpy.data.objects.new(self.root.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = self.root
        return self.root


def inset(loop, depth, steps=None):
    """Moves a loop inwards by a distance. Its points gather in the corners and
    never cross. A negative depth moves it outwards."""
    p = np.asarray(loop, dtype=float).copy()
    sign = np.sign(depth)
    steps = steps or max(1, int(np.ceil(abs(depth) / 0.03)))
    a, b = np.asarray(loop), np.roll(loop, -1, 0)
    e = b - a
    turn = np.sum(a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1])
    for k in range(1, steps + 1):
        want = abs(depth) * k / steps
        way = np.roll(p, -1, 0) - np.roll(p, 1, 0)
        way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
        normal = np.c_[-way[:, 1], way[:, 0]] * np.sign(turn) * sign
        p = p + normal * abs(depth) / steps
        # Pull every point back until it is exactly as far from the edge as asked.
        for _ in range(3):
            w = p[:, None] - a[None]
            t = np.clip((w * e[None]).sum(2) / (e**2).sum(1)[None], 0, 1)
            off = w - t[..., None] * e[None]
            d = (off**2).sum(2)
            i = d.argmin(1)
            gap = off[np.arange(len(p)), i]
            far = np.sqrt(d[np.arange(len(p)), i])[:, None]
            p = p + gap / np.maximum(far, 1e-6) * (want - far) * 0.9
    return p


def fill(loops, holes=(), spacing=0.09, margin=0.6, box=None):
    """Triangles between closed loops, with even points in the open areas."""
    pts, edges = [], []
    for loop in (*loops, *holes):
        n = len(pts)
        pts += [tuple(p) for p in loop]
        edges += [(n + i, n + (i + 1) % len(loop)) for i in range(len(loop))]
    outer = loops[0]
    low, high = outer.min(0), outer.max(0)
    dz = spacing * 0.8660254
    z = np.arange(low[1], high[1], dz)
    x = np.arange(low[0], high[0] + spacing, spacing)
    X, Z = np.meshgrid(x, z)
    X = X + (np.arange(len(z))[:, None] % 2) * spacing / 2
    inside = np.zeros(X.shape, bool)
    for shift in (0, 1):
        rows = np.arange(len(z)) % 2 == shift
        ins = form.within(outer, x + shift * spacing / 2, z)
        for hole in holes:
            ins &= ~form.within(hole, x + shift * spacing / 2, z)
        inside[rows] = ins[rows]
    p = np.c_[X[inside], Z[inside]]
    clear = np.full(len(p), 9e9)
    for loop in (*loops, *holes):
        clear = np.minimum(clear, form.away(loop, p[:, 0], p[:, 1]))
    pts += [tuple(q) for q in p[clear > spacing * margin]]
    made, _, faces, *_ = delaunay_2d_cdt([V(p) for p in pts], edges, [], 0, 1e-6)
    made = np.array([tuple(p) for p in made])
    f = np.array([f for f in faces if len(f) == 3])
    mid = made[f].mean(1)
    keep = inside_of(outer, mid)
    for hole in holes:
        keep &= ~inside_of(hole, mid)
    f = f[keep]
    a, b, c = made[f[:, 0]], made[f[:, 1]], made[f[:, 2]]
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    # Seen from above, so that the normals point up.
    f = np.where((area > 0)[:, None], f[:, ::-1], f)
    return made, f[np.abs(area) > 1e-9]


def carved(s, material, loop, holes, thick, colour, bevel=0.02, spacing=0.06, uvs=0.5):
    """A board cut to a shape, standing in the XY plane, with rounded edges. Its
    thickness may change with height."""
    loops = [np.asarray(loop, dtype=float)] + [np.asarray(h, dtype=float) for h in holes]
    ways = [bevel] + [-bevel] * len(holes)
    slim = [inset(q, w, 2) for q, w in zip(loops, ways)]
    half = [inset(q, w * 0.3, 1) for q, w in zip(loops, ways)]
    flat, faces = fill([slim[0]], slim[1:], spacing, 0.6)

    def place(q, side, deep=0.0):
        return np.c_[q[:, 0], q[:, 1], side * (thick(q[:, 1]) / 2 - deep)]

    def paint(p):
        return colour(p) if callable(colour) else np.tile(tone(colour), (len(p), 1))

    for side in (1, -1):
        p = place(flat, side)
        s.add(material, p, faces[:, ::-1] if side > 0 else faces, paint(p), p[:, 1::-1] * uvs)
    for k, (a, b, c) in enumerate(zip(slim, half, loops)):
        area = np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])
        rows = [place(a, 1), place(b, 1, bevel * 0.3), place(c, 1, bevel), place(c, -1, bevel), place(b, -1, bevel * 0.3), place(a, -1)]
        along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))] * uvs
        uv = np.stack([np.c_[along, r[:, 2] * uvs + 0.3] for r in rows])
        # The way round tells which side is the outside.
        out = (area > 0) == (k == 0)
        s.loft(material, rows, np.stack([paint(r) for r in rows]), uv, flip=not out)


def inside_of(loop, p):
    odd = np.zeros(len(p), bool)
    for (x0, z0), (x1, z1) in zip(loop, np.roll(loop, -1, 0)):
        if z0 == z1:
            continue
        hit = (p[:, 1] >= min(z0, z1)) & (p[:, 1] < max(z0, z1))
        odd ^= hit & (p[:, 0] > x0 + (p[:, 1] - z0) / (z1 - z0) * (x1 - x0))
    return odd


class Ground:
    """Height of the belly at any point, from the same table the game reads."""

    def __init__(self):
        self.x = np.linspace(-7.2, 7.2, 289)
        self.z = np.linspace(-11.6, 11.6, 465)
        self.h, self.d, self.inside = form.arch(self.x, self.z)

    def __call__(self, x, z):
        u = np.clip((np.asarray(x) + 7.2) / 14.4 * 288, 0, 287.999)
        v = np.clip((np.asarray(z) + 11.6) / 23.2 * 464, 0, 463.999)
        i, j = u.astype(int), v.astype(int)
        f, g = u - i, v - j
        h = self.h
        return (h[j, i] * (1 - f) + h[j, i + 1] * f) * (1 - g) + (h[j + 1, i] * (1 - f) + h[j + 1, i + 1] * f) * g


_ground = None


def ground():
    global _ground
    if _ground is None:
        _ground = Ground()
    return _ground
