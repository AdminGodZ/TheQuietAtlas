"""The white peacock.

One skin sculpted in clay, some two thousand feathers laid over it like tiles,
folded wings, a crown of plumes and two scaled legs. Every point also knows
which joint it hangs on, so the browser can bow the neck and lift a foot.
The train is a single feather here. The browser lays more than a hundred of
them behind the bird, or opens them to a wheel.
"""

import numpy as np
from math import cos, pi, sin, tau
from mathutils import Quaternion as Q
from sculpt import Clay, bell, curve, ramp
from mason import *

# Everything below is modelled for a bird of 1.2 and then enlarged.
BIG = 1.95
NECK = [(0, 0.63, 0.155), (0, 0.735, 0.262), (0, 0.86, 0.297), (0, 0.98, 0.264), (0, 1.072, 0.254), (0, 1.116, 0.302)]
# The head was drawn around a point of its own and then set on the neck, a little larger.
DRAWN, WORN, GROWN = np.array((0, 1.1, 0.318)), np.array((0, 1.123, 0.313)), 1.18
EYE = (0.0207, 1.1075, 0.3435)
HIP, KNEE, HOCK, FOOT = (0.066, 0.5, 0.0), (0.082, 0.36, 0.055), (0.078, 0.275, -0.045), (0.078, 0.03, 0.012)


def head(x, y, z):
    return tuple(WORN + (np.array((x, y, z)) - DRAWN) * GROWN)


def bare(p):
    """Skin without feathers: around the eye, a patch on the cheek, a stripe over
    the brow and a narrow rim at the root of the bill."""
    x, y, z = (DRAWN + (p - WORN) / GROWN).T
    x = np.abs(x)
    # Feathers point backwards, so the ones before the eye would hang over it.
    ring = ((y - EYE[1]) / 0.0135) ** 2 + ((z - EYE[2] - 0.006) / 0.0215) ** 2 < 1
    cheek = ((y - 1.0915 + 0.12 * (z - 0.34)) / 0.0115) ** 2 + ((z - 0.336) / 0.0285) ** 2 < 1
    brow = ((y - 1.1215 + 0.1 * (z - 0.34)) / 0.006) ** 2 + ((z - 0.336) / 0.027) ** 2 < 1
    return ((ring | cheek | brow) & (x > 0.0095) & (z > 0.3)) | ((z > 0.3745) & (y > 1.084))


def clay():
    c = Clay((-0.26, 0.2, -0.46), (0.26, 1.24, 0.5), 0.005)
    tilt = Q((1, 0, 0), 0.3)
    c.press((0, 0.555, -0.02), (0.128, 0.142, 0.25), soft=0.05, rot=tilt)
    # Breast, deep and round, carried in front of the legs.
    c.press((0, 0.575, 0.12), (0.122, 0.142, 0.145), soft=0.08, rot=tilt)
    c.press((0, 0.52, -0.2), (0.088, 0.075, 0.17), soft=0.08, rot=Q((1, 0, 0), 0.12))
    # Wide where it leaves the breast, and thinnest right under the head.
    path = curve([(*p, r) for p, r in zip(NECK, (0.118, 0.072, 0.042, 0.028, 0.0212, 0.0225))], 26)
    for i, (a, b) in enumerate(zip(path, path[1:])):
        # A soft joint adds to the girth, so only the root of the neck has one.
        c.press(tuple(a[:3]), tuple(b[:3]), a[3], b[3], soft=0.026 if i < 5 else 0.005)

    def add(at, r, soft, both=False, turn=0.0, cut=False):
        r = tuple(q * GROWN for q in r)
        (c.carve if cut else c.press)(head(*at), r, soft=soft, both=both, rot=Q((1, 0, 0), turn))

    # Head: a rounded crown that falls to a narrow face, full cheeks, a chin.
    add((0, 1.109, 0.309), (0.0315, 0.034, 0.049), 0.012, turn=0.14)
    add((0, 1.096, 0.35), (0.0195, 0.0215, 0.036), 0.018, turn=0.12)
    add((0.0135, 1.0895, 0.322), (0.0178, 0.0195, 0.031), 0.014, True)
    add((0, 1.079, 0.332), (0.0165, 0.0135, 0.031), 0.014)
    # The eye lies in a hollow, under the edge of the brow.
    add((0.0352, 1.1075, 0.3455), (0.0125, 0.0098, 0.0145), 0.008, True, cut=True)
    add((0.0175, 1.1205, 0.341), (0.0095, 0.0055, 0.022), 0.007, True, turn=0.1)
    # Thighs, feathered down to the heel.
    c.press(HIP, KNEE, 0.072, 0.036, soft=0.05, both=True)
    c.press(KNEE, HOCK, 0.034, 0.0165, soft=0.02, both=True)
    return c.skin(30000, smooth=2)


def neck_share(p):
    """0 on the breast, 3 on the head, along the line of the neck."""
    path = curve(NECK, 60)
    d = np.linalg.norm(p[:, None] - path[None, :, :3], axis=2)
    t = d.argmin(1) / 59
    return np.interp(t, (0.1, 0.4, 0.74, 0.9), (0, 1, 2, 3))


def rig(shape, joint, weight=1.0):
    """Hang a shape on a joint."""
    k = len(shape.p)
    shape.rig = np.zeros((k, 4))
    shape.rig[:, 0] = joint
    shape.rig[:, 1] = weight
    # The last two say where a barb of the feather runs, and how clearly.
    if hasattr(shape, "barb"):
        shape.rig[:, 2], shape.rig[:, 3] = shape.barb, 1
    return shape


def lengths(p):
    x, y, z = p.T
    share = neck_share(p)
    long = np.interp(share, (0, 0.4, 1, 1.5, 2, 2.6, 3), (0.062, 0.05, 0.035, 0.0265, 0.0195, 0.0145, 0.0115))
    back = ramp(0.08, -0.25, z) * (share < 0.3)
    long = long + 0.034 * back
    thigh = (y < 0.47) & (share < 0.1)
    long = np.where(thigh, np.interp(y, (0.27, 0.36, 0.47), (0.014, 0.024, 0.05)), long)
    return np.where(bare(p), 0, long)


def combing(p, n):
    """The way the feathers lie: from the head down the neck, then to the tail."""
    path = curve(NECK, 60)
    d = np.linalg.norm(p[:, None] - path[None, :, :3], axis=2)
    way = -unit(np.gradient(path[:, :3], axis=0))[d.argmin(1)]
    body = unit(np.stack((p[:, 0] * 0.35, -0.24 - 0.4 * bell(p[:, 2], 0.17, 0.13), np.full(len(p), -1.0)), 1))
    share = np.clip(neck_share(p) / 0.7, 0, 1)[:, None]
    way = way * share + body * (1 - share)
    leg = ramp(0.48, 0.38, p[:, 1])[:, None]
    way = way * (1 - leg) + np.array((0, -1, -0.25)) * leg
    return unit(way - n * (way * n).sum(1, keepdims=True))


ROWS = ((0.0, 0.4, 0.34), (0.38, 0.95, 0.5), (0.68, 1.0, 0.68), (0.89, 0.68, 0.84), (1.0, 0.24, 0.95))


def plumage(points, faces, normals, seed=4, gap=0.4, width=0.36):
    """Lay small cupped feathers over a skin, each covering the root of the next."""
    r = np.random.default_rng(seed)
    f = np.array([t[:3] for t in faces])
    a, b, c = points[f[:, 0]], points[f[:, 1]], points[f[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    long = lengths(points)
    lf = long[f].min(1)
    chance = np.where(lf > 0.005, area / np.maximum(lf, 0.005) ** 2, 0)
    tries = int(chance.sum() / (0.7 * gap * gap) * 8)
    pick = r.choice(len(f), tries, p=chance / chance.sum())
    u, v = np.sqrt(r.random(tries)), r.random(tries)
    w = np.stack((1 - u, u * (1 - v), u * v), 1)[..., None]
    p = (points[f[pick]] * w).sum(1)
    n = unit((normals[f[pick]] * w).sum(1))
    size = (long[f[pick]] * w[..., 0]).sum(1)
    cell, taken, keep = 0.03, {}, []
    for i in range(tries):
        s = gap * size[i]
        k = np.floor(p[i] / cell).astype(int)
        far = int(np.ceil(s / cell))
        near = [
            q
            for x in range(-far, far + 1)
            for y in range(-far, far + 1)
            for z in range(-far, far + 1)
            for q in taken.get((k[0] + x, k[1] + y, k[2] + z), ())
        ]
        if near and (((np.array(near) - p[i]) ** 2).sum(1) < s * s).any():
            continue
        taken.setdefault(tuple(k), []).append(p[i])
        keep.append(i)
    p, n, size = p[keep], n[keep], size[keep]
    m = len(p)
    d = combing(p, n)
    side = np.cross(d, n)
    twist = (r.random(m) - 0.5)[:, None] * 0.26
    d = unit(d + side * twist)
    side = np.cross(d, n)
    size = size * (0.92 + 0.22 * r.random(m))
    half = size * width * (0.92 + 0.18 * r.random(m))
    tone = (r.random(m) - 0.5) * 0.24
    P, N, V = [], [], []
    for t, wide, shade in ROWS:
        for x in (-1, -0.5, 0, 0.5, 1):
            e = x * wide
            back = t - 0.09 * x * x
            out = size * (0.02 + 0.25 * t - 0.12 * t * t) - np.abs(e) ** 1.6 * half * 0.3
            P.append(p + d * (size * back)[:, None] + side * (half * e)[:, None] + n * out[:, None])
            N.append(unit(n + side * e * 0.5 + d * 0.22 * t))
            V.append(np.clip(shade + tone + (0.07 if x == 0 else 0), 0, 1))
    P, N, V = (np.array(q) for q in (P, N, V))
    quads = [(5 * i + j, 5 * i + j + 1, 5 * i + j + 6, 5 * i + j + 5) for i in range(4) for j in range(4)]
    tri = np.array([t for q in quads for t in ((q[0], q[2], q[1]), (q[0], q[3], q[2]))])
    index = (tri[None] + np.arange(m)[:, None, None] * 25).reshape(-1, 3)
    shape = Shape(P.transpose(1, 0, 2), N.transpose(1, 0, 2), index, "feather")
    shape.v[:] = V.T.ravel()
    across = np.tile(np.array((1, 0.5, 0, 0.5, 1)), len(ROWS)) * np.repeat([w for _, w, _ in ROWS], 5)
    along_ = np.repeat([t for t, _, _ in ROWS], 5)
    shape.barb = ((along_[None] * size[:, None] - 0.8 * across[None] * half[:, None]) / 0.0056).ravel()
    root = np.repeat(p, 25, 0)
    return shape, root


def quill(base, tip, wide, up, sag=0.0, camber=0.18, n=13, tone=0.55, paint="feather", blunt=0.3, side=0.0, curl=0.0):
    """A long feather: a shaft with a narrow and a broad side, gently domed.
    It bows sideways and lifts its rounded end a little, like carved acanthus."""
    base, tip, up = (np.array(q, dtype=float) for q in (base, tip, up))
    way = tip - base
    long = np.linalg.norm(way)
    way = way / long
    across = unit(np.cross(way, up))
    up = np.cross(across, way)
    t = 1 - (1 - np.linspace(0, 1, n + 1)) ** 1.55
    root = np.minimum(1, 0.35 + 0.65 * ramp(0, 0.3, t))
    round_ = np.sqrt(np.clip(1 - np.clip((t - 1 + blunt) / blunt, 0, 1) ** 2.2, 0, 1))
    outline = root * round_
    outline[-1] = 0.1
    s = np.array((-1.0, -0.86, -0.5, -0.07, 0.0, 0.07, 0.5, 0.86, 1.0))
    P, N = np.zeros((n + 1, len(s), 3)), np.zeros((n + 1, len(s), 3))
    for i in range(n + 1):
        half = wide * outline[i]
        x = s * half * np.where(s < 0, 0.75, 1.1)
        slant = np.abs(s) * half * 0.35
        end = ramp(0.6, 1.0, t[i])
        h = -camber * wide * s * s + np.where(np.abs(s) < 0.03, 0.05 * wide, 0) + sag * sin(pi * t[i]) + curl * end**2
        P[i] = base + way * (t[i] * long - slant * (t[i] > 0.05))[:, None] + across * (x + side * t[i] ** 2)[:, None] + up * h[:, None]
        N[i] = unit(up + across * (2 * camber * s * 0.9)[:, None] - way * (0.05 + 8 * curl * end * (1 - 0.4 * end)))
    g = grid(P, N, paint, tone)
    # Barbs run from the shaft to the edge and lean towards the tip.
    reach = np.outer(wide * outline, np.abs(s))
    g.barb = ((t[:, None] - 0.5) * long / 0.0064 - 0.8 * reach / 0.0064).ravel()
    g.v = np.clip(g.v + np.tile(np.array((0.2, 0.06, -0.05, -0.12, 0.3, -0.12, -0.03, 0.08, 0.24)), n + 1) + np.repeat(np.interp(t, (0, 0.6, 1), (-0.22, -0.04, 0.2)), len(s)), 0, 1)
    return g


def gather(parts):
    """Join feathers and keep the count of their barbs."""
    barb = np.concatenate([getattr(q, "barb", np.zeros(len(q.p))) for q in parts])
    whole = join(parts)
    whole.barb = barb
    return whole


def wing():
    """One folded wing, left side. The long quills lie at the bottom, and row
    after row of shorter and rounder feathers covers the root of the last."""
    parts = []
    r = Random(12)

    def skin(z, y):
        # The flank of the body at a height, a little proud of the feathers.
        q = max(0.0, 1 - ((z + 0.02) / 0.34) ** 2) ** 0.5
        h = max(0.0, 1 - ((y - 0.557 - 0.3 * z) / 0.152) ** 2) ** 0.5
        return 0.012 + 0.13 * q * h

    def lay(count, zs, ys, long, wide, down, lift, tone, blunt, droop, curl, camber=0.15, bow=0.0):
        for i in range(count):
            t = i / max(1, count - 1)
            z = zs[0] + (zs[1] - zs[0]) * t + bow * sin(pi * t) + r.uniform(-0.004, 0.004)
            y = ys[0] + (ys[1] - ys[0]) * t
            l = (long[0] + (long[1] - long[0]) * t) * r.uniform(0.95, 1.05)
            # The wing opens like a fan, the lowest feathers hang the most.
            angle = down[0] + (down[1] - down[0]) * t + r.uniform(-0.03, 0.03)
            zt, yt = z - l * cos(angle), y - l * sin(angle)
            a = (skin(z, y) + lift, y, z)
            b = (skin(max(zt, -0.33), yt) * 0.92 + lift + 0.003, yt, zt)
            up = unit((1.0, 0.42 + 0.5 * (y - 0.55) / 0.12, 0.0))
            parts.append(quill(a, b, wide * r.uniform(0.92, 1.08), up, 0.008, camber, 13, tone + r.uniform(-0.09, 0.09), blunt=blunt, side=droop, curl=curl))

    lay(7, (-0.02, -0.08), (0.512, 0.566), (0.33, 0.27), 0.019, (0.2, 0.06), 0.001, 0.44, 0.28, 0.018, 0.006)
    lay(11, (0.05, -0.08), (0.492, 0.638), (0.245, 0.2), 0.0255, (0.31, 0.04), 0.008, 0.5, 0.34, 0.016, 0.006)
    lay(12, (0.095, -0.01), (0.487, 0.655), (0.14, 0.135), 0.0245, (0.38, 0.08), 0.0145, 0.55, 0.5, 0.01, 0.006, bow=0.012)
    lay(12, (0.13, 0.03), (0.49, 0.665), (0.098, 0.1), 0.0225, (0.44, 0.11), 0.0195, 0.58, 0.55, 0.006, 0.005, bow=0.016)
    lay(12, (0.158, 0.068), (0.498, 0.67), (0.07, 0.074), 0.0195, (0.5, 0.15), 0.0235, 0.6, 0.6, 0.004, 0.004, bow=0.018)
    lay(11, (0.18, 0.1), (0.51, 0.672), (0.05, 0.055), 0.0168, (0.55, 0.2), 0.0265, 0.62, 0.62, 0.003, 0.003, bow=0.018)
    lay(9, (0.196, 0.13), (0.526, 0.672), (0.036, 0.042), 0.0142, (0.6, 0.25), 0.029, 0.63, 0.65, 0.002, 0.002, bow=0.016)
    # Feathers of the back lie over the upper edge of the wing.
    lay(8, (0.12, -0.09), (0.692, 0.664), (0.075, 0.12), 0.021, (0.1, 0.12), 0.012, 0.6, 0.6, 0.0, 0.004)
    lay(7, (0.1, -0.1), (0.7, 0.676), (0.07, 0.11), 0.02, (0.02, 0.06), 0.009, 0.62, 0.6, 0.0, 0.004)
    return gather(parts)


def crown():
    """A crest of bare shafts, each with a little plume at its end. They stand
    in a shallow bowl: a wide fan from the side, a slender one from the front."""
    parts = []
    r = Random(3)
    count = 25
    for i in range(count):
        far, turn = ((i + 0.5) / count) ** 0.5, i * 2.39996
        a = -0.2 + 0.92 * far * cos(turn) + r.uniform(-0.03, 0.03)
        b = 0.56 * far * sin(turn) + r.uniform(-0.03, 0.03)
        base = np.array((0.011 * far * sin(turn), 1.137 - 0.003 * far, 0.305 + 0.017 * far * cos(turn)))
        way = unit((sin(b), cos(a) * cos(b), sin(a) * cos(b)))
        end = base + way * 0.142 * r.uniform(0.95, 1.05)
        # They bow outwards a little under their plumes.
        bow = np.array((0.012 * b, 0, 0.012 * (a + 0.2)))
        path = [base + (end - base) * q - bow * sin(pi * q) for q in np.linspace(0, 1, 7)]
        parts.append(tube(path, np.linspace(0.002, 0.0011, 7), 6, "quill", 0.7, caps=False))
        d = unit(path[-1] - path[-2])
        # The plume: a small round fan that faces outwards like the outside of a
        # bowl, and a finer one across it, so that no side looks thin.
        out = np.array((sin(b), 0, sin(a + 0.2)))
        out = unit(out - d * (out @ d))
        side = np.cross(d, out)
        for across, face_, fine, long, wide_ in ((side, out, 19, 0.034, 0.0029), (out, side, 11, 0.029, 0.0026)):
            for k in range(fine):
                lean = (k / (fine - 1) * 2 - 1) * 1.2
                w = d * cos(lean) + across * sin(lean)
                m = long * (1 - 0.26 * (lean / 1.2) ** 2) * r.uniform(0.94, 1.05)
                e = np.cross(w, face_) * wide_
                pts = []
                for u, wide in ((0, 0.35), (0.4, 0.85), (0.8, 1.0), (1, 0.25)):
                    q = end - d * 0.008 + w * m * u + face_ * (0.0045 * u * u * (1 - 1.6 * sin(lean) ** 2))
                    pts.append((q - e * wide, q + e * wide))
                nn = np.array([[unit(face_ * 0.75 + w * 0.5 * u + (0, 0.35, 0))] * 2 for u in (0, 0.4, 0.8, 1)])
                g = grid(np.array(pts), nn, "feather", 0.74)
                g.v += np.repeat((-0.22, -0.04, 0.12, 0.26), 2)
                parts.append(g)
    return seat(join(parts))


def seat(shape):
    """Bring something that was drawn with the head to where the head is worn."""
    return shape.move(-DRAWN).move(WORN, None, GROWN)


def face():
    whole = []
    for s in (-1, 1):
        parts = []
        eye = np.array((s * EYE[0], EYE[1], EYE[2]))
        out = unit((s * 1.0, 0.08, 0.36))
        turned = aim(out)
        # Ball, iris and pupil are three domes, one inside the other.
        parts.append(ball(0.0118, 28, 18, "eye", 0.5).move(eye))
        iris = lathe([(0.0098, 0.0067), (0.0088, 0.0086), (0.0062, 0.0106), (0.0056, 0.0109)][::1], 28, "iris", 0.6, smooth=1.2)
        rot = np.stack((turned[:, 0], turned[:, 2], -turned[:, 1]), 1)
        parts.append(iris.move(eye, rot))
        parts.append(ball((0.0021, 0.0021, 0.0009), 10, 8, "dial", 1).move(eye + turned @ (0.0032 * s, 0.0044, 0.0114)))
        # Lids, a rim of fine skin that hugs the eye, the upper one heavier.
        rim = [(0.0128 * cos(a), 0.0112 * sin(a), 0.0042 - 0.0022 * abs(cos(a))) for a in np.linspace(0, tau, 37)]
        parts.append(tube(np.array(rim) @ turned.T + eye, [0.0021 + 0.0013 * max(0, sin(a)) for a in np.linspace(0, tau, 37)], 8, "horn", 0.72, caps=False))
        # The upper lid rests on the eye. This bird has seen everything before.
        lid = ball(0.0128, 28, 20, "cheek", 0.62)
        keep = lid.p[:, 1] > 0.0062 + 0.1 * np.abs(lid.p[:, 0])
        lid.f = lid.f[keep[lid.f].all(1) & (lid.p[lid.f][..., 2].max(1) > -0.002)]
        parts.append(lid.move(eye, turned))
        edge = [(0.0112 * sin(b), 0.0061 + 0.0112 * abs(sin(b)) * 0.1, 0.0112 * cos(b)) for b in np.linspace(-1.0, 1.0, 15)]
        parts.append(tube(np.array(edge) @ turned.T + eye, 0.0009, 6, "cheek", 0.45))
        whole.append(join(parts).move(-eye).move(eye, None, 0.86))
    parts = whole
    # Bill: fine and gently arched, closed by a slim lower half that ends a
    # little earlier, with a dark line between.
    n = 12

    def ridge(z):
        t = (z - 0.366) / 0.054
        return 1.0945 + 0.0022 * sin(pi * min(1, max(0, t))) - 0.0105 * max(0, t) ** 3

    for upper in (True, False):
        P, N = np.zeros((n + 1, 13, 3)), np.zeros((n + 1, 13, 3))
        for i in range(n + 1):
            t = i / n
            z = 0.366 + 0.054 * t if upper else 0.364 + 0.049 * t
            mid = np.array((0, ridge(z) - (0 if upper else 0.0002), z))
            if upper:
                w, h = 0.0122 * (1 - t) ** 0.7 + 0.0008, 0.0142 * (1 - t**1.6) + 0.0012
                a = np.linspace(-0.12, pi + 0.12, 13)
            else:
                w, h = 0.0112 * (1 - t) ** 0.68 + 0.0005, 0.0085 * (1 - t**1.5) + 0.0006
                a = np.linspace(pi - 0.1, tau + 0.1, 13)
            P[i] = mid + np.stack((w * np.cos(a), h * np.sin(a), 0 * a), 1)
            N[i] = unit(np.stack((np.cos(a) / w, np.sin(a) / h, 0.4 * t / 0.01 + 0 * a), 1))
        g = grid(P, N, "horn", 0.62 if upper else 0.5)
        g.v += np.repeat(np.linspace(0.12, -0.3, n + 1), 13)
        parts.append(g)
    for s in (-1, 1):
        parts.append(ball((0.0012, 0.0014, 0.0042), 10, 6, "eye", 0.2).move((s * 0.0082, 1.1035, 0.3885)))
    return seat(join(parts))


def leg(s):
    """Scaled shank and toes. The foot stands flat, the claws just touch."""
    parts, joints = [], []

    def keep(shape, joint):
        parts.append(rig(shape, joint))

    hock, foot = np.array(HOCK), np.array(FOOT)
    n = 34
    path = [hock + (foot - hock) * t + np.array((0, 0, -0.006 * sin(pi * t))) for t in np.linspace(-0.04, 1, n)]
    # Broad scales down the front, each a small step.
    radius = [0.0125 + 0.0035 * bell(t, 0, 0.13) + 0.003 * bell(t, 1, 0.1) + 0.0011 * ((i % 3) == 0) for i, t in enumerate(np.linspace(0, 1, n))]
    shank = tube(path, radius, 14, "horn", 0.5)
    shank.v = np.clip(0.5 + 0.12 * np.sin(np.linspace(0, n * tau / 3, len(shank.v))), 0, 1)
    keep(shank, 5.0)
    spur = [hock + (foot - hock) * 0.6 + np.array((0, 0, -0.01)) + np.array((0.2 * q * -0.02, 0.006 * q, -0.024 * q)) for q in np.linspace(0, 1, 5)]
    keep(tube(spur, np.linspace(0.006, 0.0008, 5), 8, "horn", 0.7), 5.0)
    for angle, long in ((-0.52, 0.082), (0.03, 0.1), (0.55, 0.08), (pi - 0.12, 0.045)):
        d = np.array((sin(angle), 0, cos(angle)))
        pts, rad = [], []
        m = 13
        for i in range(m):
            t = i / (m - 1)
            y = 0.03 * (1 - t) ** 1.6 + 0.0095 + 0.0022 * sin(t * pi * 3) ** 2
            pts.append(np.array((foot[0], 0, foot[2])) + d * long * t + np.array((0, y, 0)))
            rad.append(0.0092 * (1 - 0.42 * t) + 0.0011 * (i % 2))
        keep(tube(pts, rad, 10, "horn", 0.52), 6.0)
        tip = pts[-1]
        claw = [tip + d * 0.021 * q + np.array((0, 0.0035 * sin(pi * q) - 0.0085 * q**2, 0)) for q in np.linspace(-0.15, 1, 7)]
        keep(tube(claw, np.linspace(0.0052, 0.0007, 7), 8, "claw", 0.45), 6.0)
    keep(ball((0.0145, 0.011, 0.0165), 16, 10, "horn", 0.5).move((foot[0], 0.026, foot[2])), 6.0)
    if s < 0:
        for q in parts:
            q.mirror(0)
            q.rig[:, 0] += 3
    return parts


def cradle():
    """The plumes on the back that rise and hold a light."""
    parts = []
    r = Random(31)
    for ring, (count, radius, high, curl) in enumerate(((9, 0.082, 0.17, 0.035), (8, 0.06, 0.13, 0.012))):
        for i in range(count):
            a = tau * (i + 0.5 * ring) / count
            out = np.array((sin(a), 0, cos(a)))
            n = 9
            P, N = np.zeros((n, 7, 3)), np.zeros((n, 7, 3))
            side = np.array((cos(a), 0, -sin(a)))
            for k in range(n):
                t = k / (n - 1)
                rr = radius * (0.35 + 1.15 * t - 0.12 * t * t) + curl * max(0, t - 0.62) * 3.2
                y = 0.655 - 0.05 * abs(out[2]) + high * (t - 0.55 * max(0, t - 0.7) ** 1.3) * r.uniform(0.98, 1.02)
                w = 0.03 * sin(0.35 + 2.45 * t) ** 0.8 * (1.0 if t < 0.99 else 0.4)
                for j, x in enumerate((-1, -0.6, -0.08, 0, 0.08, 0.6, 1)):
                    P[k, j] = out * (rr - 0.012 * x * x + (0.002 if x == 0 else 0)) + side * w * x + np.array((0, y - 0.01 * abs(x), -0.035))
                    N[k, j] = unit(out * 0.8 + side * x * 0.5 + np.array((0, 0.35 + 0.6 * t, 0)))
            g = grid(P, N, "feather", 0.62 + 0.06 * (i % 2))
            g.v += np.repeat(np.linspace(-0.25, 0.22, n), 7)
            parts.append(g)
    return join(parts)


def train_feather():
    """One long feather of the train, a metre in length, lying along Z.

    Loose barbs like lace, then the eye: four nested shells of close vanes.
    """
    parts = []
    r = Random(8)
    n = 26
    t = np.linspace(0, 0.93, n)
    P, N = np.zeros((n, 5, 3)), np.zeros((n, 5, 3))
    for i in range(n):
        w = 0.0052 * (1 - 0.72 * t[i])
        P[i] = [(x * w, w * (0.75 - 0.75 * abs(x)), t[i]) for x in (-1, -0.5, 0, 0.5, 1)]
        N[i] = [unit((x, 0.8, 0)) for x in (-1, -0.5, 0, 0.5, 1)]
    parts.append(grid(P, N, "quill", 0.75))
    eye = 0.905
    count = 62
    for s in (-1, 1):
        for i in range(count):
            q = i / (count - 1)
            z = 0.03 + 0.85 * q
            long = (0.022 + 0.05 * ramp(0.0, 0.35, q) + 0.022 * ramp(0.55, 0.9, q)) * (1 + 0.1 * r.uniform(-1, 1))
            lean = 0.95 - 0.45 * q + 0.08 * r.uniform(-1, 1)
            droop = 0.012 + 0.012 * r.random()
            pts, nor = [], []
            for k, u in enumerate((0, 0.4, 0.78, 1)):
                a = lean - 0.42 * u
                c = np.array((s * sin(a + 0.2) * long * u, -droop * u * u + 0.002, z + cos(a) * long * u))
                w = (0.0062, 0.0058, 0.0036, 0.0007)[k]
                e = np.array((0, 0, 1.0)) * w
                pts.append((c - e, c + e))
                nor.append([unit((s * 0.35 * u, 1, 0.0))] * 2)
            g = grid(np.array(pts), np.array(nor), "feather", 0.56 + 0.22 * r.random())
            g.v[:2] -= 0.22
            parts.append(g)
    # Around the eye the barbs close to a rounded leaf.
    ring = 30
    shells = ((0.052, 0.066, "feather", 0.62, 0.0), (0.039, 0.049, "pearl", 0.6, 0.0014), (0.0275, 0.034, "opal", 0.6, 0.0027), (0.017, 0.0195, "lagoon", 0.6, 0.0039))
    for m, (w, h, paint, tone, lift) in enumerate(shells):
        P = np.zeros((4, ring + 1, 3))
        N = np.zeros((4, ring + 1, 3))
        for j in range(ring + 1):
            a = tau * j / ring
            notch = 1 + (0.035 * (-1) ** j if m == 0 else 0)
            for k, u in enumerate((0.0, 0.5, 0.85, 1.0)):
                rr = u * notch
                x, z = w * sin(a) * rr, h * cos(a) * rr
                # The innermost patch is a heart, open towards the root.
                if m == 3:
                    z += 0.0045 * abs(sin(a)) * u
                P[k, j] = (x, lift - 0.012 * (x / 0.052) ** 2 + 0.0012 * (1 - u), eye + z)
                N[k, j] = unit((x * 5, 1, (z) * 1.5))
        g = grid(P, N, paint, tone)
        # Barbs run outwards from the shaft and lean towards the tip.
        x, z = P[..., 0], P[..., 2] - eye
        g.barb = ((z - 0.8 * np.abs(x)) / 0.0062).ravel()
        parts.append(g)
    return gather(parts)


def tail():
    """Short stiff feathers that carry the train from below, and the cover on top."""
    parts = []
    r = Random(77)
    for row, (count, long, wide, fan, y, tone) in enumerate(((9, 0.25, 0.03, 0.36, 0.485, 0.42), (9, 0.2, 0.033, 0.62, 0.575, 0.6), (8, 0.15, 0.032, 0.6, 0.6, 0.64))):
        for i in range(count):
            a = (i / (count - 1) * 2 - 1) * fan
            z = -0.22 + 0.035 * row
            base = (0.075 * sin(a) * 1.4, y - 0.05 * abs(a) ** 1.5, z)
            fall = 0.5 if row == 0 else 0.42
            tip = np.array(base) + long * np.array((sin(a) * 0.75, -fall - 0.25 * abs(a), -cos(a)))
            up = unit((sin(a) * 1.1, 0.9, -0.35))
            parts.append(quill(base, tip, wide, up, 0.012, 0.25, 11, tone + r.uniform(-0.05, 0.05), blunt=0.3, curl=0.008))
    return gather(parts)


def shade(shapes, count=30, far=0.16):
    """Close corners, so that the feathers lie on the body and not in front of it."""
    from mathutils import Vector as V
    from mathutils.bvhtree import BVHTree
    from light import rays

    points = np.vstack([s.p for s in shapes])
    sizes = np.cumsum([0] + [len(s.p) for s in shapes])
    faces = np.vstack([s.f + b for s, b in zip(shapes, sizes)])
    tree = BVHTree.FromPolygons([V(p) for p in points], [tuple(map(int, f)) for f in faces], epsilon=0.0)
    dome = rays(count)
    for s in shapes:
        near = np.ones(len(s.p))
        for j, (p, n) in enumerate(zip(s.p, s.n)):
            ref = np.array((0.0, 1, 0)) if abs(n[1]) < 0.9 else np.array((1.0, 0, 0))
            x = unit(np.cross(ref, n))
            way = dome @ np.stack((x, np.cross(n, x), n))
            loss = 0.0
            at = V(p + n * 0.006)
            for d in way:
                t = tree.ray_cast(at, V(d), far)[3]
                if t is not None:
                    loss += (1 - t / far) ** 1.2
            near[j] = max(0.0, 1 - 1.3 * loss / count)
        s.light = np.column_stack((near, np.ones(len(near)), s.rig))


def build(dims):
    points, faces, normals = clay()
    points, normals = points.astype(float), normals.astype(float)
    tri = [t[:3] for t in faces] + [(t[0], t[2], t[3]) for t in faces if len(t) == 4]

    def joints(p):
        """Neck joints along the neck, legs for everything below the belly."""
        share = neck_share(p)
        down = ramp(0.5, 0.4, p[:, 1]) * (share < 0.3)
        shank = np.interp(p[:, 1], (0.3, 0.38), (1.0, 0.0))
        side = np.where(p[:, 0] > 0, 4.0, 7.0)
        j = np.where(down > 0, side + shank, share)
        return j, np.where(down > 0, down, 1.0)

    skin = Shape(points, normals, tri, "feather", 0.3)
    naked = bare(points)
    # One paint for every triangle. Halfway between two paints lies a third one.
    f = skin.f
    some = naked[f].any(1)
    base = len(skin.p)
    extra = f[some].ravel()
    skin.f = np.vstack((f[~some], base + np.arange(len(extra)).reshape(-1, 3)))
    cheek = np.arange(base + len(extra)) >= base
    points, normals = np.vstack((skin.p, skin.p[extra])), np.vstack((skin.n, skin.n[extra]))
    skin.p, skin.n = points, normals
    skin.c = np.where(cheek, paints["cheek"], paints["feather"]).astype(float)
    skin.v = np.where(cheek, 0.6, 0.3)
    rig(skin, *joints(points))
    coat, root = plumage(points, tri, normals)
    rig(coat, *joints(root))
    print("Feathers:", len(root) // 25)
    left = wing()
    right = left.copy().mirror(0)
    right.barb = left.barb
    crest = rig(crown(), 3)
    parts = [skin, coat, rig(left, 0), rig(right, 0), rig(tail(), 0), crest, rig(face(), 3)]
    parts += leg(1) + leg(-1)
    shade(parts)
    # Light falls through the open plumes from all sides.
    crest.light[:, 0] = 0.62 + 0.38 * crest.light[:, 0]
    for s in parts:
        s.move((0, 0, 0), None, BIG)
        put(s, "Feather", node="Peacock")
    held = rig(cradle(), 0).move((0, 0, 0), None, BIG)
    held.light = np.column_stack((np.interp(held.p[:, 1] / BIG, (0.62, 0.75), (0.35, 1)), np.ones(len(held.p)), held.rig))
    put(held, "Feather", node="Cradle")
    one = train_feather()
    one.light = np.ones((len(one.p), 6))
    one.light[:, 2] = one.barb
    put(one, "Plumage", node="Quill")
