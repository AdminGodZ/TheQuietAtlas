"""The traveller: a pangolin on its way through all four directions. It stands on
its hind legs as the ground pangolins do, leans forward and lets the tail balance it.
Every scale is a piece of its own. A chart of the stars runs over all of them: "Chart"
says where on the chart a point lies, and the browser engraves it in gold.

It looks towards +z, about a metre and a half high. Parts that move hang from their
own joint: Head, ArmLeft, ArmRight, LegLeft, LegRight, LidLeft, LidRight."""

from math import cos, pi, sin, tau, radians
import numpy as np
from mathutils import Vector as V, Euler
from mathutils.bvhtree import BVHTree
import sculpt
from mesh import Shell, blend, frames, noise, ramp, spline, tone, unit

# Dry, grey-brown skin, a little warmer where the light falls on it.
SKIN, SHADE, WARM = 0xA69A8D, 0x665A50, 0xBFB1A2
# Joints.
NECK = np.array((0.0, 1.10, 0.20))
# The scarf lies in a ring that leans with the neck.
COLLAR = np.array((0.0, 1.075, 0.185))
AXIS = np.array((0.0, 0.70, 0.714))
RISE = np.array((0.0, 0.714, -0.70))
SHOULDER = np.array((0.165, 0.97, 0.15))
HIP = np.array((0.15, 0.42, -0.03))


def solid(clay, triangles, smooth=2):
    points, faces, normals = clay.skin(triangles, smooth)
    return points, faces, normals, BVHTree.FromPolygons([V(p) for p in points], faces)


class Hide:
    """The skin around a line, rolled out flat: s metres along the line, a the angle
    around it, nothing on top. Scales are cut from this sheet and laid back on, so
    they follow the body wherever it bends."""

    def __init__(self, tree, line, top, m=96):
        line = np.asarray(line, dtype=float)
        way = unit(np.gradient(line, axis=0))
        ups = unit(top - way * (top * way).sum(1, keepdims=True))
        sides = np.cross(ups, way)
        self.n, self.m = len(line), m
        self.long = np.linalg.norm(np.diff(line, axis=0), axis=1).sum()
        angles = np.arange(m) / m * tau - pi
        far = np.zeros((self.n, m))
        for i in range(self.n):
            for j, a in enumerate(angles):
                d = ups[i] * cos(a) + sides[i] * sin(a)
                hit = tree.ray_cast(V(line[i]), V(d), 1.0)
                far[i, j] = np.nan if hit[0] is None else hit[3]
        # Where a ray slips through a seam its neighbours know better.
        for i in range(self.n):
            row = far[i]
            bad = np.isnan(row)
            row[bad] = np.nanmedian(row) if not bad.all() else 0.03
        for _ in range(2):
            p = np.pad(far, ((1, 1), (0, 0)), mode="edge")
            far = 0.25 * p[:-2] + 0.5 * far + 0.25 * p[2:]
            far = 0.25 * np.roll(far, 1, 1) + 0.5 * far + 0.25 * np.roll(far, -1, 1)
        d = ups[:, None] * np.cos(angles)[None, :, None] + sides[:, None] * np.sin(angles)[None, :, None]
        self.far = far
        self.skin = line[:, None] + d * far[..., None]
        wrap = np.concatenate((self.skin[:, -1:], self.skin, self.skin[:, :1]), 1)
        along, round_ = np.gradient(self.skin, axis=0), (wrap[:, 2:] - wrap[:, :-2])
        out = unit(np.cross(along, round_))
        self.out = np.where((out * d).sum(-1, keepdims=True) < 0, -out, out)

    def read(self, sheet, s, a):
        i = np.clip(np.asarray(s) / self.long, 0, 1) * (self.n - 1.001)
        j = ((np.asarray(a) + pi) / tau % 1) * self.m
        i0, j0 = i.astype(int), j.astype(int) % self.m
        f, g = i - i0, j - np.floor(j)
        if sheet.ndim == 3:
            f, g = f[..., None], g[..., None]
        j1 = (j0 + 1) % self.m
        return (sheet[i0, j0] * (1 - g) + sheet[i0, j1] * g) * (1 - f) + (sheet[i0 + 1, j0] * (1 - g) + sheet[i0 + 1, j1] * g) * f

    def girth(self, s, half):
        """How far the skin is from the line there, over the part that carries scales."""
        return float(self.read(self.far, np.full(9, s), np.linspace(-half, half, 9)).mean())


# The outline of a scale: a broad shovel with a blunt point. Half its width, its length.
OUTLINE = [(0.40, 0.06, 0), (0.485, 0.26, 0), (0.50, 0.48, 0), (0.455, 0.69, 0), (0.30, 0.875, 0), (0.11, 0.978, 0), (0.0, 1.0, 0)]


def shovel(n):
    half = spline(OUTLINE, n)[:, :2]
    return np.concatenate((half * (-1, 1), half[-2::-1]))


ROOT = np.array((0.0, 0.10))
RINGS = np.array((0.0, 0.76, 1.0))


def scale(s, hide, at, a0, wide, long, uv, seed, thick, rise, hue, form):
    """One horny scale, flat and wide, with a keel. Its root lies on the skin, its tip
    on the scales behind it."""
    r = np.random.default_rng(seed)
    p = ROOT + (form[None] - ROOT) * RINGS[:, None, None]
    x, y = p[..., 0] * wide * r.normal(1, 0.025), p[..., 1] * long * r.normal(1, 0.03)
    tilt = r.normal(0, 0.03)
    x, y = x + (y - 0.1 * long) * tilt, y - x * tilt
    where = at + y
    reach = np.maximum(hide.read(hide.far, where, np.full_like(x, a0)), 0.012)
    a = a0 + x / reach
    keel = np.exp(-((x / (0.10 * wide)) ** 2)) * ramp(0.05, 0.6, y / long)
    h = 0.0015 + rise * np.clip(y / long, 0, 1.2) ** 0.8 + 0.075 * wide * (1 - (2 * x / wide) ** 2) + 0.034 * wide * keel
    h[-1] -= thick * 0.35
    top = hide.read(hide.skin, where, a) + hide.read(hide.out, where, a) * h[..., None]
    low = hide.read(hide.skin, where[-1], a[-1]) + hide.read(hide.out, where[-1], a[-1]) * (h[-1] - thick)[..., None]
    root = blend(0x3A2A20, 0x55402F, np.clip(0.4 + hue + r.normal(0, 0.2), 0, 1))
    tip = blend(0x7C6148, 0xAA8A62, np.clip(0.4 + hue + r.normal(0, 0.22), 0, 1))
    c = root + (tip - root) * np.clip(y / long, 0, 1)[..., None] ** 1.7
    c = c * (0.90 + 0.22 * keel)[..., None]
    k = len(form)
    e = np.broadcast_to(RINGS[:, None], (len(RINGS), k))
    chart = lambda where, a: uv(where / hide.long, a)
    s.grid("Scale", top, c, closed=False, flip=True, extra=e, uv=chart(where, a))
    rim = chart(where[-1], a[-1])
    s.grid("Scale", [top[-1], low], np.array([c[-1] * 1.16, c[-1] * 0.42]), closed=False, flip=True, extra=1.0, uv=np.array([rim, rim]))


CLOTH = {}


def covered(p):
    """Whether the cloak hides this place, seen from the middle of the body."""
    d = np.array([p[0], 0.0, p[2] + 0.03])
    far = np.linalg.norm(d)
    return CLOTH["tree"].ray_cast(V(p), V(d / max(far, 1e-6)), 0.4)[0] is not None


def cover(s, hide, columns, half, seed, chart, start=0.0, end=1.0, ratio=1.3, show=0.43, hue=0.0, keep=None, small=0.0, broad=1.06, fine=6):
    """Rows of scales like the tiles of a roof: every second row is shifted by half a
    tile, and their number stays the same, so they grow and shrink with the body.
    half(t): how far around it they reach."""
    at, j, count = start * hide.long, 0, 0
    step, form = tau / columns, shovel(fine)
    while at < end * hide.long:
        t = at / hide.long
        reach = half(t)
        wide = step * hide.girth(at, min(reach, 2.4)) * broad
        long = ratio * wide
        for q in range(-columns // 2 - 1, columns // 2 + 2):
            a = (q + 0.5 * (j % 2)) * step
            if abs(a) > min(reach, pi - 0.45 * step * (j % 2 == 0)):
                continue
            shrink = 1 - small * (abs(a) / reach) ** 3
            p = hide.read(hide.skin, np.array([at, at + long * 0.8]), np.array([a, a]))
            o = hide.read(hide.out, np.array([at, at + long * 0.8]), np.array([a, a]))
            if keep and not keep(p[1], a, t):
                continue
            if covered(p[0] + o[0] * 0.004) and covered(p[1] + o[1] * 0.012):
                continue
            scale(s, hide, at, a, wide * shrink, long * shrink, chart, seed * 1000 + j * 40 + q, 0.05 * wide + 0.0012, 0.13 * wide, hue, form)
            count += 1
        at += show * long
        j += 1
    return count


def skin_paint(points, normals, warm=0.0):
    c = np.tile(tone(SKIN), (len(points), 1))
    n = noise(points, 0.05, 3) * 0.5 + 0.5
    c = c + (tone(SHADE) - c) * (0.30 * n)[:, None]
    c = c + (tone(WARM) - c) * (0.40 * ramp(0.2, 1, normals[:, 1]))[:, None]
    return c


HIDE = 0x33261E


def under(paint, weight):
    """Between the scales the hide is dark."""
    return paint + (tone(HIDE) - paint) * np.clip(weight, 0, 1)[:, None]


def body():
    s = Shell("Pangolin")
    c = sculpt.Clay((-0.62, -0.05, -1.35), (0.85, 1.35, 0.55), 0.0175)
    # Hips, belly, chest, shoulders and neck. The back is one long arch.
    c.press((0, 0.47, -0.12), (0.235, 0.24, 0.235), soft=0.1)
    c.press((0, 0.66, -0.08), (0.245, 0.27, 0.245), soft=0.12)
    c.press((0, 0.84, -0.01), (0.215, 0.22, 0.215), soft=0.12)
    c.press((0, 0.98, 0.08), (0.175, 0.15, 0.165), soft=0.1)
    c.press((0, 0.98, 0.09), (0, 1.13, 0.25), 0.135, 0.098, soft=0.08)
    c.press((0, 0.60, 0.055), (0.16, 0.2, 0.15), soft=0.08)
    # The tail is as broad as the body where it starts.
    tail = np.array([(0, 0.46, -0.20, 0.215), (0.0, 0.31, -0.38, 0.188), (0.045, 0.185, -0.545, 0.156), (0.175, 0.115, -0.655, 0.126), (0.345, 0.088, -0.655, 0.099), (0.490, 0.072, -0.555, 0.073), (0.575, 0.060, -0.405, 0.047), (0.600, 0.050, -0.275, 0.022)])
    q = spline(tail, 26)
    for a, b in zip(q[:-1], q[1:]):
        e, d = sculpt.rows(a[:3]), sculpt.rows(b[:3] - a[:3])
        p = c.p - e
        t = np.clip(p @ d / (d @ d), 0, 1)
        off = p - t[..., None] * d
        off[..., 1] *= 1.45
        c.add((np.linalg.norm(off, axis=-1) - (a[3] + (b[3] - a[3]) * t)) / 1.25, 0.05)
    c.floor(0.012, 0.02)
    points, faces, normals, tree = solid(c, 5200)
    # The cloak goes around the shoulders and the hips as well.
    c.press((0.165, 0.97, 0.13), (0.088, 0.102, 0.095), soft=0.04, both=True)
    c.press((0.175, 0.95, 0.14), (0.238, 0.775, 0.205), 0.090, 0.072, soft=0.04, both=True)
    c.press((0.155, 0.40, -0.03), (0.150, 0.215, 0.195), soft=0.05, both=True)
    CLOTH["rows"] = drape(solid(c, 5200)[3])
    CLOTH["tree"] = skin_of(CLOTH["rows"][0])
    x, y, z = points.T
    bare = 0.02 + 0.10 * ramp(0.6, 1.05, y)
    dark = np.maximum(ramp(0.03, -0.04, z - bare), ramp(0.24, 0.30, np.abs(x)))
    s.add("Skin", points, faces, under(skin_paint(points, normals) * (0.7 + 0.3 * ramp(0.05, 0.4, y))[:, None], dark), extra=0.0)
    # One line from the neck over the back to the tip of the tail.
    line = spline([(0, 1.155, 0.235), (0, 1.06, 0.10), (0, 0.92, 0.0), (0, 0.74, -0.09), (0, 0.55, -0.16), *[tuple(p[:3]) for p in q[2::3]], tuple(q[-1, :3])], 240)
    way = unit(np.gradient(line, axis=0))
    top = np.cross(way, np.array([1.0, 0, 0]))
    flat = np.array([(0.0, 1.0, 0.0)] * len(line))
    share = ramp(0.40, 0.58, np.linspace(0, 1, len(line)))[:, None]
    up = np.where(top[:, 1:2] < 0, -top, top)
    up[: len(line) // 3] = np.where((up[: len(line) // 3, 2:] > 0), -up[: len(line) // 3], up[: len(line) // 3])
    up = unit(up * (1 - share) + flat * share)

    hide = Hide(tree, line, up)
    chart = lambda t, a: np.stack((0.5 + a / tau, np.broadcast_to(t, np.shape(a))), -1)
    half = lambda t: np.interp(t, (0, 0.12, 0.35, 0.5, 0.62, 0.75, 1), (1.7, 1.75, 1.95, 2.1, 2.2, 2.7, 3.1))
    # The belly is bare, and nobody sees what the cloak covers.
    front = lambda p, a, t: not ((p[2] > 0.02 + 0.10 * ramp(0.6, 1.05, p[1]) and p[1] < 1.02 and abs(p[0]) < 0.24 and abs(a) > 1.5) or (0.76 < p[1] < 1.17 and p[2] < 0.235))
    cover(s, hide, 14, half, 3, chart, end=0.985, keep=front)
    return s


# Where the eyes sit: far back and low on the side of the head, small and dark.
EYE = np.array((0.0645, 1.146, 0.412))
GAZE = unit(np.array((0.86, 0.12, 0.50)))


def eye(s, side):
    """A dark bead in thick, folded lids."""
    at, look = EYE * (side, 1, 1), GAZE * (side, 1, 1)
    r = 0.0145
    s.ball("Eye", at, r, tone(0x0C0807), 20, 13, extra=1.0)
    u = unit(np.cross((0, 1, 0), look))
    v = np.cross(look, u)
    a = np.arange(30) * tau / 30
    # The upper lid hangs a little. That makes it look old and patient.
    heavy = 1 - 0.30 * np.clip(np.sin(a), 0, 1) ** 1.5
    for f, h, w, c in ((1.05, 0.50, 0.0036, 0x2E221C), (1.33, 0.26, 0.0050, 0x5F4E42), (1.66, 0.02, 0.0040, 0x6E5C4E)):
        p = at + look * r * h + (np.cos(a)[:, None] * u * 1.16 + (np.sin(a) * (heavy if f < 1.5 else 1))[:, None] * v) * r * f
        s.tube("Skin", np.r_[p, p[:1]], w, tone(c), 7, caps=(False, False), extra=0.0)


def head(parent):
    """One long, narrow cone. The scales run from the back over the forehead almost
    to the nose; only cheeks and throat show the skin."""
    s = Shell("Head")
    c = sculpt.Clay((-0.2, 0.92, 0.08), (0.2, 1.36, 0.80), 0.0046)
    c.press((0, 1.155, 0.275), (0, 1.092, 0.590), 0.097, 0.031, soft=0.05)
    c.press((0, 1.11, 0.20), (0, 1.15, 0.29), 0.092, 0.095, soft=0.05)
    # The forehead rises a little over the eyes.
    c.press((0, 1.190, 0.335), (0.066, 0.052, 0.090), soft=0.06)
    # A slender jaw.
    c.press((0, 1.100, 0.36), (0, 1.068, 0.565), 0.058, 0.021, soft=0.03)
    c.press((0, 1.0865, 0.612), (0.0285, 0.0235, 0.026), soft=0.018)
    c.carve(EYE + GAZE * 0.008, (0.0215, 0.018, 0.0215), soft=0.016, both=True)
    c.carve((0.0125, 1.0905, 0.640), (0.0052, 0.0058, 0.012), soft=0.005, both=True)
    lips = spline([(0.0, 1.0635, 0.628), (0.0165, 1.0645, 0.612), (0.0255, 1.0665, 0.580), (0.034, 1.071, 0.545), (0.0415, 1.0775, 0.512)], 14)
    for a, b in zip(lips[:-1], lips[1:]):
        c.carve(tuple(a), tuple(b), 0.0034, 0.0034, soft=0.008, both=True)
    points, faces, normals, tree = solid(c, 14000, 2)
    p = points
    paint = skin_paint(points, normals)
    nose = ramp(0.590, 0.624, p[:, 2])
    paint = paint + (tone(0x3F332E) - paint) * (0.85 * nose)[:, None]
    folded = np.c_[np.abs(p[:, 0]), p[:, 1:]]
    near_eye = np.exp(-((np.linalg.norm(folded - EYE, axis=1) / 0.034) ** 2))
    paint = paint + (tone(0x4C3D33) - paint) * (0.75 * near_eye)[:, None]
    pit = np.exp(-(((np.abs(p[:, 0]) - 0.0125) / 0.006) ** 2 + ((p[:, 1] - 1.0905) / 0.006) ** 2 + ((p[:, 2] - 0.636) / 0.012) ** 2))
    paint = paint * (1 - 0.8 * pit)[:, None]
    mouth = np.exp(-((np.linalg.norm(folded[:, None] - lips[None], axis=2).min(axis=1) / 0.005) ** 2))
    paint = paint * (1 - 0.6 * mouth)[:, None]
    # From the tip of the snout to the neck, on the way a hand would stroke it.
    line = spline([(0, 1.084, 0.610), (0, 1.098, 0.560), (0, 1.125, 0.42), (0, 1.140, 0.31), (0, 1.115, 0.22), (0, 1.05, 0.13)], 150)
    way = unit(np.gradient(line, axis=0))
    up = np.cross(way, np.tile((-1.0, 0, 0), (len(line), 1)))
    hide = Hide(tree, line, up)
    # The edge of the armour: narrow on the nose, over the eye, then down behind the cheek.
    reach = lambda t: np.interp(t, (0, 0.08, 0.20, 0.34, 0.43, 0.52, 0.62, 0.74, 1), (0.95, 1.02, 1.05, 1.02, 1.00, 1.38, 1.86, 2.05, 2.1))
    bare = np.zeros(len(p))
    for i, q in enumerate(p):
        k = int(np.argmin(((line - q) ** 2).sum(1)))
        d = q - line[k]
        angle = abs(np.arctan2(d @ np.cross(up[k], way[k]), d @ up[k]))
        bare[i] = angle - float(reach(k / (len(line) - 1)))
    paint = under(paint, ramp(0.0, -0.45, bare) * ramp(0.605, 0.575, p[:, 2]))
    s.add("Skin", points, faces, paint, extra=0.0)
    chart = lambda t, a: np.stack((0.5 + a / tau, 0.0 - 0.2 * (1 - np.broadcast_to(t, np.shape(a)))), -1)
    cover(s, hide, 13, reach, 5, chart, start=0.085, end=0.97, ratio=1.32, show=0.44, small=0.12, fine=9)
    for side in (1, -1):
        eye(s, side)
        # The ear is hardly more than a fold behind the cheek.
        w = np.sin(np.linspace(0.35, pi - 0.2, 16))
        q = spline([(side * 0.086, 1.160, 0.322), (side * 0.0985, 1.150, 0.308), (side * 0.1005, 1.128, 0.303), (side * 0.0935, 1.106, 0.309), (side * 0.080, 1.094, 0.322)], 16)
        s.tube("Skin", q, 0.0080 * w**0.8, blend(0x5A4A3E, 0x8E7A69, w), 9, extra=0.0)
    s.moved(lambda q: q - NECK)
    root = s.finish(parent)
    place(root, NECK)
    # Lids: a cap that turns down over the eye.
    for side, name in ((1, "LidLeft"), (-1, "LidRight")):
        lid = Shell(name)
        t = np.linspace(0, pi / 2 * 1.08, 8)
        a = np.linspace(0, pi, 17)
        rr = 0.0166
        rows = np.stack((np.cos(a)[None] * np.ones((8, 1)) * rr, np.sin(a)[None] * np.cos(t)[:, None] * rr, np.sin(a)[None] * np.sin(t)[:, None] * rr), -1)
        shade = np.repeat(blend(0x7E6A5A, 0x43352C, ramp(0.7, 1.0, t / t[-1]))[:, None], 17, 1)
        lid.grid("Skin", rows, shade, closed=False, extra=0.0)
        joint = lid.finish(root)
        place(joint, EYE * (side, 1, 1) - NECK, (-1.15, side * 1.045, 0))
    return root


def place(obj, at, turn=(0, 0, 0)):
    """Y up on paper, Z up in Blender."""
    obj.location = (at[0], -at[2], at[1])
    obj.rotation_mode = "XYZ"
    obj.rotation_euler = (turn[0], -turn[2], turn[1])


def claw(s, line, r, colour=0xC9B694):
    q = spline(line, 11)
    rad = r * np.array([0.92, 1.03, 1.05, 1.02, 0.95, 0.86, 0.74, 0.60, 0.44, 0.26, 0.07])
    s.tube("Claw", q, rad, blend(0x4E3D31, colour, np.linspace(0, 1, 11) ** 0.8), 10, shape=lambda t, a: 1 - 0.26 * np.cos(2 * a), extra=np.linspace(0, 1, 11))


def limb_chart(u0):
    return lambda t, a: np.stack((u0 + 0.10 * a, 0.35 + 0.18 * np.broadcast_to(t, np.shape(a))), -1)


def arm(side, parent):
    name = "ArmLeft" if side > 0 else "ArmRight"
    s = Shell(name)
    m = lambda x, y, z: (side * x, y, z)
    c = sculpt.Clay((min(side * -0.03, side * 0.36), 0.58, 0.0), (max(side * -0.03, side * 0.36), 1.14, 0.60), 0.0085)
    c.press(m(0.165, 0.97, 0.13), (0.078, 0.092, 0.085), soft=0.03)
    c.press(m(0.175, 0.95, 0.14), m(0.232, 0.775, 0.215), 0.078, 0.062, soft=0.04)
    c.press(m(0.232, 0.775, 0.215), m(0.100, 0.800, 0.375), 0.060, 0.046, soft=0.035)
    # A broad digging paw that hangs from the wrist.
    c.press(m(0.070, 0.795, 0.412), (0.046, 0.043, 0.047), soft=0.03)
    for k in (-1, 0, 1):
        c.press(m(0.060 + 0.025 * k, 0.776 - 0.004 * abs(k), 0.436 - 0.004 * abs(k)), (0.0165, 0.024, 0.021), soft=0.014)
    points, faces, normals, tree = solid(c, 3200)
    out = side * points[:, 0] - np.interp(points[:, 2], (0.1, 0.22, 0.42), (0.15, 0.205, 0.075))
    top = np.maximum(ramp(0.0, 0.02, out + 0.4 * (points[:, 1] - 0.79) * (points[:, 2] > 0.24)), ramp(0.79, 0.82, points[:, 1]))
    s.add("Skin", points, faces, under(skin_paint(points, normals), top * ramp(0.452, 0.43, points[:, 2])), extra=0.0)
    # Three long claws, curved like sickles, folded downwards.
    for k, l, r in ((-1, 0.105, 0.0145), (0, 0.135, 0.0180), (1, 0.115, 0.0150)):
        a = np.array(m(0.060 + 0.027 * k, 0.774 - 0.003 * abs(k), 0.446 - 0.004 * abs(k)))
        drift = -side * 0.006 * (1 + 0.6 * k)
        claw(s, [a, a + (drift * 0.3, -0.10 * l, 0.17 * l), a + (drift, -0.45 * l, 0.27 * l), a + (drift * 1.8, -0.82 * l, 0.12 * l), a + (drift * 2.2, -1.02 * l, -0.16 * l)], r)
    # Scales on the outer side and over the back of the paw.
    line = spline([m(0.17, 0.97, 0.13), m(0.208, 0.85, 0.18), m(0.222, 0.785, 0.225), m(0.165, 0.790, 0.305), m(0.100, 0.800, 0.380), m(0.066, 0.790, 0.436)], 110)
    up = np.tile(np.array(m(0.75, 0.0, 0.0)), (110, 1)) + np.array([0, 0.25, 0]) + np.linspace(0, 1, 110)[:, None] ** 1.5 * np.array([-side * 0.5, 0.95, 0.55])
    cover(s, Hide(tree, line, up), 11, lambda t: 1.5 + 0.1 * t, 7 if side > 0 else 8, limb_chart(0.25 if side > 0 else 0.75), start=0.36, end=0.86, keep=lambda p, a, t: p[2] > 0.235, small=0.1)
    j = SHOULDER * (side, 1, 1)
    s.moved(lambda q: q - j)
    place(s.finish(parent), j)


def leg(side, parent):
    name = "LegLeft" if side > 0 else "LegRight"
    s = Shell(name)
    m = lambda x, y, z: (side * x, y, z)
    c = sculpt.Clay((min(side * 0.01, side * 0.38), -0.03, -0.27), (max(side * 0.01, side * 0.38), 0.66, 0.36), 0.0095)
    c.press(m(0.155, 0.40, -0.03), (0.125, 0.185, 0.165), soft=0.05)
    c.press(m(0.17, 0.33, 0.02), m(0.195, 0.225, 0.075), 0.128, 0.098, soft=0.06)
    c.press(m(0.195, 0.225, 0.075), m(0.19, 0.095, 0.025), 0.094, 0.076, soft=0.05)
    c.press(m(0.19, 0.055, 0.075), (0.086, 0.058, 0.135), soft=0.05)
    c.press(m(0.19, 0.045, 0.16), (0.080, 0.045, 0.07), soft=0.04)
    for x in (-0.052, -0.018, 0.018, 0.052):
        c.press(m(0.19 + x, 0.040, 0.212 - abs(x) * 0.5), (0.0195, 0.026, 0.032), soft=0.015)
    c.floor(0.004, 0.012)
    points, faces, normals, tree = solid(c, 3600)
    s.add("Skin", points, faces, under(skin_paint(points, normals) * (0.72 + 0.28 * ramp(0.0, 0.12, points[:, 1]))[:, None], ramp(0.0, 0.03, side * points[:, 0] - np.interp(points[:, 1], (0.1, 0.25, 0.5), (0.20, 0.185, 0.12))) * ramp(0.10, 0.14, points[:, 1])), extra=0.0)
    for x in (-0.054, -0.0185, 0.0185, 0.054):
        z = 0.236 - abs(x) * 0.55
        claw(s, [m(0.19 + x, 0.046, z - 0.006), m(0.19 + x * 1.03, 0.044, z + 0.018), m(0.19 + x * 1.06, 0.034, z + 0.036), m(0.19 + x * 1.08, 0.018, z + 0.047), m(0.19 + x * 1.08, 0.008, z + 0.048)], 0.0150)
    line = spline([m(0.10, 0.55, -0.06), m(0.13, 0.40, -0.01), m(0.175, 0.26, 0.05), m(0.19, 0.16, 0.05), m(0.19, 0.075, 0.05)], 90)
    up = np.tile(np.array(m(1.0, 0.0, 0.1)), (90, 1))
    cover(s, Hide(tree, line, up), 11, lambda t: 1.65, 11 if side > 0 else 12, limb_chart(0.2 if side > 0 else 0.8), start=0.02, end=0.90, small=0.1)
    j = HIP * (side, 1, 1)
    s.moved(lambda q: q - j)
    place(s.finish(parent), j)


def smoothed(x, times, wrap=False):
    for _ in range(times):
        p = np.pad(x, 1, mode="wrap" if wrap else "edge")
        x = 0.25 * p[:-2] + 0.5 * p[1:-1] + 0.25 * p[2:]
    return x


def skin_of(rows):
    """A grid of points as something rays can meet."""
    m, n = rows.shape[:2]
    faces = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(m - 1) for j in range(n - 1)]
    return BVHTree.FromPolygons([V(p) for p in rows.reshape(-1, 3)], faces)


def drape(tree):
    """The cloth hangs from the shoulders by its own weight, so it is laid over the
    body from the top down."""
    n, m = 85, 28
    a = np.linspace(-radians(138), radians(138), n)
    high = np.linspace(0, 1, m)
    hem = 0.60 + 0.055 * np.cos(a) + 0.05 * np.sin(a) + 0.02 * np.sin(2.3 * a + 1)
    rows = np.zeros((m, n, 3))
    # It starts at a ring that leans forward with the neck.
    ring = COLLAR + 0.140 * (np.sin(a)[:, None] * np.array([1.0, 0, 0]) + np.cos(a)[:, None] * RISE)
    rows[0] = ring
    last = np.hypot(ring[:, 0], ring[:, 2] - COLLAR[2])
    folds = np.sin(9.0 * a + 1.3 * np.sin(2.1 * a)) * 0.62 + np.sin(15.5 * a + 0.7) * 0.26 + np.sin(5 * a + 2) * 0.35
    for i, t in enumerate(high[1:], 1):
        y = ring[:, 1] + (hem - ring[:, 1]) * t**0.95
        mid = np.array([0, 0, COLLAR[2] - 0.20 * min(1, t * 1.25)])
        r = np.zeros(n)
        for j in range(n):
            d = np.array([sin(a[j]), 0, -cos(a[j])])
            o = np.array([0, y[j], mid[2]])
            hit = tree.ray_cast(V(o + d * 1.2), V(-d), 1.2)
            r[j] = 0.10 if hit[0] is None else (np.array(hit[0]) - o) @ d
        # Shoulders push the cloth out at the sides.
        r = np.maximum(r, (0.10 + 0.16 * ramp(0, 0.34, t)) * (0.75 + 0.42 * np.sin(np.abs(a)) ** 2))
        r = smoothed(r, 7) + 0.026 + 0.018 * t
        r = np.maximum(r, last * 0.99)
        last = r
        k = r + folds * 0.032 * ramp(0.05, 1.0, t) * (0.7 + 0.5 * np.abs(np.sin(a * 0.5)))
        rows[i] = np.c_[np.sin(a) * k, y, mid[2] - np.cos(a) * k]
    return rows, a, high, folds


def cloak(parent):
    """A short travelling cloak of indigo cotton with white stitches."""
    s = Shell("Cloak")
    rows, a, high, folds = CLOTH["rows"]
    m, n = rows.shape[:2]
    du, dv = np.gradient(rows, axis=0), np.gradient(rows, axis=1)
    out = unit(np.cross(du, dv))
    if (out[m // 2, n // 2] @ np.array([0, 0, -1])) < 0:
        out = -out
    crest = ramp(-0.8, 0.9, folds)[None] * high[:, None] + (1 - high[:, None]) * 0.7
    c = blend(0x18225A, 0x3A4C9C, crest)
    chart = np.stack((np.broadcast_to(a[None] * 0.33, (m, n)), np.broadcast_to(high[:, None] * 0.52, (m, n))), -1)
    edge = np.minimum(1, np.minimum((1 - high)[:, None] * 0.52, (np.minimum(a - a[0], a[-1] - a) * 0.3)[None]) / 0.10)
    s.grid("Cloth", rows, c, closed=False, flip=False, extra=edge, uv=chart)
    # Lined with apricot silk.
    s.grid("Cloth", rows - out * 0.011, blend(0xC98F72, 0xF2CDAA, crest), closed=False, flip=True, extra=1.0, uv=chart + (3, 3))
    loop = np.concatenate((rows[:, 0], rows[-1, 1:-1], rows[::-1, -1]))
    nor = np.concatenate((out[:, 0], out[-1, 1:-1], out[::-1, -1]))
    s.tube("Cloth", loop - nor * 0.0055, 0.0090, tone(0xF0E6D2), 6, extra=0.0)
    # A thick soft scarf, wound twice around the neck.
    n = 190
    b = np.linspace(0.4, 0.4 + tau * 2.15, n)
    wind = b / tau
    w = COLLAR + (0.124 + 0.008 * np.sin(3 * b))[:, None] * (np.sin(b)[:, None] * np.array([1.0, 0, 0]) + np.cos(b)[:, None] * RISE) + (0.032 * (wind - 1.2) + 0.006 * np.sin(5 * b + 1))[:, None] * AXIS
    body_ = np.sin(np.linspace(0.2, pi - 0.2, n)) ** 0.25
    s.tube("Cloth", w, 0.039 * body_, blend(0x5C6C9E, 0xAEB9DA, 0.5 + 0.35 * np.sin(b * 6.5) + 0.15 * np.sin(b * 15)), 20, extra=1.0, uv=4.0, shape=lambda t, a: 1 + 0.09 * np.cos(2 * a + t * 17) + 0.055 * np.cos(4 * a - t * 31 + 1) + 0.03 * np.cos(7 * a + t * 43))
    # The clasp is a small round gate of brass, held by a pin.
    at, f = np.array([0.0, 0.982, 0.318]), unit(np.array((0, -0.35, 1.0)))
    u, v = np.array([1.0, 0, 0]), np.cross(f, (1.0, 0, 0))
    k = np.arange(29) * tau / 28
    s.tube("Brass", at + (np.cos(k)[:, None] * u + np.sin(k)[:, None] * v) * 0.027, 0.0058, tone(0xF1BE68), 10, caps=(False, False))
    s.tube("Brass", [at + u * x + f * (0.004 - 9 * x * x) + v * 0.35 * x for x in np.linspace(-0.040, 0.040, 7)], np.array((0.0042, 0.0036, 0.0036, 0.0036, 0.0034, 0.0026, 0.0010)), tone(0xF1BE68), 8)
    s.finish(parent)


def luggage(parent):
    """A bamboo stick across the back with a small paper lantern."""
    s = Shell("Stick")
    a, b = np.array((-0.36, 0.58, -0.335)), np.array((0.40, 1.52, -0.235))
    way = unit(b - a)
    q = np.array([a + (b - a) * t for t in np.linspace(0, 1, 33)])
    q[:, 1] -= 0.03 * np.linspace(-1, 1, 33) ** 2 * (np.linspace(-1, 1, 33) > 0)
    node = np.abs(((np.linspace(0, 1, 33) * 5 + 0.4) % 1) - 0.5) < 0.05
    s.tube("Wood", q, 0.0155 + 0.0035 * node, blend(0x9A7A3E, 0xD6B870, np.linspace(0.2, 1, 33)) * np.where(node, 0.7, 1.0)[:, None], 10)
    top = q[-1]
    hang = top + (0.022, -0.075, 0.0)
    s.tube("Wood", spline([top - way * 0.02 + (0, 0.012, 0), top + (0.016, -0.02, 0), hang], 7), 0.0038, tone(0x6A3A2A), 6)
    s.finish(parent)
    # The lantern swings from the end of the stick.
    s = Shell("Lamp")
    y = -0.150
    prof = [(0.030, 0.092), (0.062, 0.084), (0.086, 0.064), (0.101, 0.034), (0.106, 0.0), (0.101, -0.034), (0.086, -0.064), (0.062, -0.084), (0.030, -0.092)]
    fine = spline([(r, h, 0) for r, h in prof], 34)
    ribs = 1 + 0.018 * np.cos(np.linspace(0, tau * 9, 34))
    s.turn("Paper", np.c_[fine[:, 0] * ribs, fine[:, 1] + y][::-1], np.array((1.0, 0.95, 0.86)), 28)
    for h, d in ((0.092, 1), (-0.092, -1)):
        s.turn("Wood", np.array([(0.036, h + y - d * 0.006), (0.040, h + y), (0.040, h + y + d * 0.014), (0.032, h + y + d * 0.02), (0.004, h + y + d * 0.021)])[:: d], tone(0x3A2018), 20)
    s.tube("Wood", [(0, y + 0.11, 0), (0, y + 0.13, 0), (0, 0, 0)], 0.0036, tone(0x6A3A2A), 6)
    s.tube("Cloth", spline([(0, y - 0.11, 0), (0, y - 0.13, 0), (0.002, y - 0.185, 0)], 6), np.array([0.004, 0.010, 0.012, 0.013, 0.014, 0.015]), blend(0xB8432E, 0xE0764E, np.linspace(0, 1, 6)), 8, extra=0.0)
    place(s.finish(parent), hang)


def rolled(parent):
    """Rolled up: the back lies outside in one spiral, the tail goes over the head, and
    the cloak is wound around it. It turns about the x axis."""
    s = Shell("Ball")
    turns = np.linspace(0, 1.27, 150)
    thick = np.interp(turns, (0, 0.2, 0.5, 0.75, 1.0, 1.15, 1.27), (0.17, 0.20, 0.20, 0.155, 0.090, 0.055, 0.022))
    wide = np.interp(turns, (0, 0.2, 0.5, 0.75, 1.0, 1.15, 1.27), (1.62, 1.72, 1.72, 1.62, 1.75, 1.75, 1.5))
    middle = np.interp(turns, (0, 0.2, 0.5, 0.75, 0.95, 1.1, 1.27), (0.18, 0.20, 0.20, 0.245, 0.345, 0.405, 0.385))
    middle = np.convolve(np.pad(middle, 9, mode="edge"), np.ones(19) / 19, "valid")
    a = 1.9 - turns * tau
    line = np.stack((np.zeros(150), np.sin(a) * middle, np.cos(a) * middle), -1)
    top = np.stack((np.zeros(150), np.sin(a), np.cos(a)), -1)
    trees = []
    for last in (100, 150):
        c = sculpt.Clay((-0.42, -0.56, -0.56), (0.42, 0.56, 0.56), 0.0165)
        for i in range(0, last - 3, 3):
            e, d = sculpt.rows(line[i]), sculpt.rows(line[min(i + 3, last - 1)] - line[i])
            q = c.p - e
            k = np.clip(q @ d / (d @ d), 0, 1)
            off = q - k[..., None] * d
            off[..., 0] /= wide[i]
            c.add((np.linalg.norm(off, axis=-1) - thick[i]) * 1.15, 0.02)
        trees.append(solid(c, 2600))
    points, faces, normals, _ = trees[1]
    s.add("Skin", points, faces, under(skin_paint(points, normals) * 0.6, np.ones(len(points))), extra=0.0)
    hide, tail = Hide(trees[0][3], line, top), Hide(trees[1][3], line, top)
    for sheet in ("skin", "out", "far"):
        getattr(hide, sheet)[96:] = getattr(tail, sheet)[96:]
    chart = lambda t, a: np.stack((0.5 + a / tau, np.broadcast_to(t, np.shape(a))), -1)
    bare = CLOTH.pop("tree")
    CLOTH["tree"] = skin_of(np.array([[(9, 9, 9), (9.1, 9, 9)], [(9, 9.1, 9), (9.1, 9.1, 9)]], dtype=float))
    cover(s, hide, 15, lambda t: np.interp(t, (0, 0.6, 0.8, 1), (2.3, 2.3, 2.1, 2.2)), 21, chart, end=0.985, ratio=1.25)
    CLOTH["tree"] = bare
    # The cloak, wound around it as a sash.
    n, m = 60, 9
    b = np.linspace(-2.3, 2.3, n)
    k = np.linspace(-1, 1, m)
    where = hide.long * 0.33 + 0.075 * k[:, None] + 0.03 * np.sin(1.4 * b)[None]
    fold = 0.046 + 0.006 * np.cos(9 * k)[:, None] + 0.004 * np.sin(4 * b + 5 * k[:, None])
    ang = np.broadcast_to(b[None], (m, n))
    rows = hide.read(hide.skin, where, ang) + hide.read(hide.out, where, ang) * fold[..., None]
    c = blend(0x18225A, 0x3A4C9C, 0.5 + 0.5 * np.cos(9 * k[:, None] + 0.4 * np.sin(3 * b)))
    s.grid("Cloth", rows, c, closed=False, flip=True, extra=1.0, uv=np.stack((ang * 0.33, np.broadcast_to(0.1 * k[:, None], (m, n))), -1))
    for row in (0, -1):
        s.tube("Cloth", rows[row], 0.010, tone(0xF0E6D2), 6, extra=0.0)
    root = s.finish(parent)
    place(root, (0, 0.485, 0))


def build():
    s = body()
    root = s.finish()
    arm(1, root)
    arm(-1, root)
    leg(1, root)
    leg(-1, root)
    head(root)
    cloak(root)
    luggage(root)
    rolled(root)
