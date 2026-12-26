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

SKIN, SHADE, BLUSH = 0xC9A48F, 0x7E5A4C, 0xE3B7A6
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


def scale(s, at, tip, out, long, wide, uv, seed, thick=0.011, lift=0.10, hue=0.0, m=6, k=7):
    """One horny scale. It grows from under the one before, bends with the body and
    ends in a blunt point. uv(points) says where it lies on the chart."""
    out = unit(out)
    tip = unit(tip - out * (tip @ out))
    side = np.cross(out, tip)
    t = np.linspace(0, 1, m) ** 0.85
    u = np.linspace(-1, 1, k)
    w = wide * 0.5 * (0.80 + 0.32 * t - 0.12 * t**2) * np.clip(1 - t**3.4, 0, 1) ** 0.52
    w[-1] = wide * 0.03
    # Across: a soft roof with a keel. Along: a low arch, the tip a little lifted.
    x = u[None] * w[:, None]
    y = (t * long)[:, None] - 0.10 * long * (np.abs(u)[None] ** 2.2) * t[:, None] ** 2
    z = 0.004 + long * lift * t[:, None] + 0.012 * np.sin(t * pi)[:, None] - 1.25 * x**2 / wide - 0.0
    z = z + 0.0065 * np.exp(-((u[None] / 0.16) ** 2)) * (0.25 + 0.75 * t[:, None])
    top = np.asarray(at) + x[..., None] * side + y[..., None] * tip + z[..., None] * out
    r = np.random.default_rng(seed)
    base = blend(0x33211C, 0x5A3D2E, np.clip(0.35 + hue + r.normal(0, 0.16), 0, 1))
    end = blend(0x7A5338, 0xB98C5C, np.clip(0.4 + hue + r.normal(0, 0.2), 0, 1))
    c = base + (end - base) * (t[:, None, None] ** 2.3)
    c = c * (0.86 + 0.2 * np.exp(-((u / 0.3) ** 2)))[None, :, None]
    e = np.broadcast_to(0.04 + 0.9 * t[:, None] + 0.06 * np.abs(u)[None] * t[:, None], (m, k))
    s.grid("Scale", top, np.broadcast_to(c, (m, k, 3)).copy(), closed=False, flip=True, extra=e, uv=uv(top))
    # The rim gives it thickness.
    rim = np.concatenate((top[:, 0], top[-1, 1:-1], top[::-1, -1]))
    rc = np.concatenate((c[:, 0] * np.ones((m, 3)), np.repeat(c[-1:, 0], k - 2, 0) * np.ones((k - 2, 3)), c[::-1, 0] * np.ones((m, 3))))
    s.grid("Scale", [rim, rim - out * thick], np.array([rc * 1.18, rc * 0.45]), closed=False, extra=1.0, uv=np.array([uv(rim), uv(rim)]))


CLOTH = {}


def covered(p):
    """Whether the cloak hides this place, seen from the middle of the body."""
    d = np.array([p[0], 0.0, p[2] + 0.03])
    far = np.linalg.norm(d)
    return CLOTH["tree"].ray_cast(V(p), V(d / max(far, 1e-6)), 0.4)[0] is not None


def cover(s, tree, line, top, spans, rows, seed, chart, back=-1.0, lift=0.10, hue=0.0, skip=None, m=6, k=7):
    """Rows of scales around a path. "line" leads the way the scales point.
    top: the upper side at each point. spans(t): half the angle they cover, their
    length and width. chart(t, angle): place on the chart of the stars."""
    line = np.asarray(line, dtype=float)
    way = unit(np.gradient(line, axis=0))
    ups = unit(top - way * (top * way).sum(1, keepdims=True))
    sides = np.cross(ups, way)
    n = len(line)
    stops = np.asarray(rows)
    for j, t in enumerate(stops):
        i = min(int(t * (n - 1)), n - 1)
        half, long, wide = spans(t)
        probe = tree.ray_cast(V(line[i] + ups[i] * 1.0), V(-ups[i]), 2.0)
        girth = 0.12 if probe[0] is None else max(0.03, (np.array(probe[0]) - line[i]) @ ups[i])
        count = max(1, int(round(2 * half * girth / (wide * 0.86))))
        for q in range(count):
            a = (q + (0.5 if j % 2 else 0.0)) / count * 2 * half - half + half / count * 0.5
            if abs(a) > half:
                continue
            d = ups[i] * cos(a) + sides[i] * sin(a)
            hit = tree.ray_cast(V(line[i] + d * 1.0), V(-d), 1.0)
            if hit[0] is None:
                continue
            at, normal = np.array(hit[0]), np.array(hit[1])
            if skip and skip(at, a, t):
                continue
            if covered(at + normal * 0.004) and covered(at + way[i] * long * 0.8 + normal * 0.012):
                continue
            # Look a little further along for the slope of the skin.
            i2 = min(i + max(1, int(0.035 * n)), n - 1)
            d2 = ups[i2] * cos(a) + sides[i2] * sin(a)
            next_ = tree.ray_cast(V(line[i2] + d2 * 1.0), V(-d2), 1.0)
            lie = way[i] if next_[0] is None or i2 == i else np.array(next_[0]) - at
            grow = 1 - 0.18 * (abs(a) / half) ** 2

            def uv(p, i=i, a=a, t=t):
                p = np.asarray(p)
                rel = p - line[i]
                along = (rel @ way[i]) / max(1e-6, np.linalg.norm(np.diff(line, axis=0), axis=1).sum())
                ang = np.arctan2(rel @ sides[i], rel @ ups[i])
                return chart(t + along, ang)

            scale(s, at - normal * 0.004, lie, normal, long * grow, wide * grow, uv, seed * 1000 + j * 60 + q, lift=lift, hue=hue, m=m, k=k)


def skin_paint(points, normals, warm=0.0):
    c = np.tile(tone(SKIN), (len(points), 1))
    n = noise(points, 0.05, 3) * 0.5 + 0.5
    c = c + (tone(SHADE) - c) * (0.30 * n)[:, None]
    c = c + (tone(BLUSH) - c) * (0.35 * ramp(0.2, 1, normals[:, 1]))[:, None]
    return c


HIDE = 0x3E2A22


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
    tail = np.array([(0, 0.46, -0.20, 0.215), (0.0, 0.32, -0.42, 0.19), (0.03, 0.19, -0.64, 0.158), (0.13, 0.115, -0.84, 0.125), (0.31, 0.085, -0.97, 0.095), (0.51, 0.07, -0.95, 0.066), (0.65, 0.06, -0.82, 0.036)])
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

    def spans(t):
        half = np.interp(t, (0, 0.12, 0.35, 0.5, 0.62, 0.75, 1), (1.7, 1.75, 1.95, 2.1, 2.2, 2.6, 2.9))
        long = np.interp(t, (0, 0.15, 0.4, 0.7, 0.9, 1), (0.10, 0.145, 0.190, 0.180, 0.130, 0.085))
        wide = np.interp(t, (0, 0.15, 0.4, 0.7, 0.9, 1), (0.095, 0.140, 0.176, 0.158, 0.105, 0.062))
        return half, long, wide

    stops, t = [], 0.0
    total = np.linalg.norm(np.diff(line, axis=0), axis=1).sum()
    while t < 0.985:
        stops.append(t)
        t += spans(t)[1] * 0.40 / total
    chart = lambda t, a: np.stack((0.5 + a / tau, np.broadcast_to(t, np.shape(a))), -1)
    # The belly is bare, and nobody sees what the cloak covers.
    front = lambda p, a, t: (p[2] > 0.02 + 0.10 * ramp(0.6, 1.05, p[1]) and p[1] < 1.02 and abs(p[0]) < 0.24 and abs(a) > 1.5) or (0.76 < p[1] < 1.17 and p[2] < 0.235)
    cover(s, tree, line, up, spans, stops, 3, chart, skip=front)
    # The last scale covers the tip.
    return s


def eye(s, at, side, r):
    """A dark, wet eye that looks forwards and a little down."""
    look = unit(np.array([side * 0.80, 0.10, 0.60]))
    s.ball("Eye", at, r, tone(0x140C0A), 20, 13, extra=1.0)
    u = unit(np.cross((0, 1, 0), look))
    v = np.cross(look, u)
    a = np.arange(26) * tau / 26
    for (f, h, w, c) in ((1.02, 0.35, 0.0052, 0x5A3A30), (1.22, 0.20, 0.0075, 0xA98270), (1.48, 0.0, 0.0062, 0xBF9782)):
        p = np.asarray(at) + look * r * h + (np.cos(a)[:, None] * u * 1.08 + np.sin(a)[:, None] * v * (0.90 if f < 1.1 else 0.96)) * r * f * 0.94
        s.tube("Skin", np.r_[p, p[:1]], w, tone(c), 7, caps=(False, False), extra=0.0)
    return look, u, v


def head(parent):
    s = Shell("Head")
    c = sculpt.Clay((-0.2, 0.92, 0.08), (0.2, 1.36, 0.76), 0.0068)
    c.press((0, 1.165, 0.30), (0.108, 0.100, 0.125), soft=0.05)
    c.press((0, 1.11, 0.20), (0, 1.15, 0.29), 0.092, 0.095, soft=0.05)
    c.press((0, 1.155, 0.36), (0, 1.092, 0.575), 0.079, 0.036, soft=0.05)
    c.press((0, 1.118, 0.38), (0, 1.075, 0.56), 0.056, 0.030, soft=0.04)
    c.press((0, 1.088, 0.592), (0.037, 0.031, 0.034), soft=0.025)
    c.press((0.052, 1.125, 0.345), (0.042, 0.045, 0.06), soft=0.045, both=True)
    # Brows shade the eyes.
    c.press((0.045, 1.206, 0.385), (0.028, 0.013, 0.036), soft=0.03, both=True)
    c.carve((0.076, 1.163, 0.412), (0.027, 0.025, 0.027), soft=0.02, both=True)
    c.carve((0.0165, 1.094, 0.627), (0.0075, 0.0065, 0.014), soft=0.006, both=True)
    # A small mouth that turns up at its ends.
    lips = spline([(0.0, 1.0575, 0.622), (0.020, 1.0585, 0.606), (0.034, 1.064, 0.570), (0.044, 1.072, 0.530), (0.052, 1.086, 0.498)], 14)
    for a, b in zip(lips[:-1], lips[1:]):
        c.carve(tuple(a), tuple(b), 0.0042, 0.0042, soft=0.010, both=True)
    points, faces, normals, tree = solid(c, 13000, 2)
    p = points
    paint = skin_paint(points, normals)
    nose = ramp(0.52, 0.62, p[:, 2])
    paint = paint + (tone(0xB57F74) - paint) * (0.75 * nose)[:, None]
    round_eye = np.exp(-(((np.abs(p[:, 0]) - 0.07) / 0.035) ** 2 + ((p[:, 1] - 1.163) / 0.035) ** 2 + ((p[:, 2] - 0.42) / 0.05) ** 2))
    paint = paint + (tone(0x6E4A40) - paint) * (0.6 * round_eye)[:, None]
    pit = np.exp(-(((np.abs(p[:, 0]) - 0.0165) / 0.008) ** 2 + ((p[:, 1] - 1.094) / 0.008) ** 2 + ((p[:, 2] - 0.622) / 0.012) ** 2))
    paint = paint * (1 - 0.8 * pit)[:, None]
    folded = np.c_[np.abs(p[:, 0]), p[:, 1:]]
    mouth = np.exp(-((np.linalg.norm(folded[:, None] - lips[None], axis=2).min(axis=1) / 0.0075) ** 2))
    paint = paint * (1 - 0.55 * mouth)[:, None]
    brow = np.interp(p[:, 2], (0.2, 0.30, 0.38, 0.46), (1.11, 1.185, 1.222, 1.225))
    s.add("Skin", points, faces, under(paint, ramp(-0.012, 0.012, p[:, 1] - brow) * ramp(0.475, 0.45, p[:, 2])), extra=0.0)
    for side in (1, -1):
        eye(s, (side * 0.069, 1.163, 0.4115), side, 0.0235)
        # The ear is a small folded rim.
        q = spline([(side * 0.093, 1.235, 0.300), (side * 0.122, 1.215, 0.272), (side * 0.130, 1.170, 0.262), (side * 0.112, 1.128, 0.278)], 12)
        s.tube("Skin", q, 0.011 * np.sin(np.linspace(0.35, pi - 0.35, 12)), tone(0xB88A78), 8, extra=0.0)
    # Small scales from between the eyes to the neck.
    line = spline([(0, 1.150, 0.462), (0, 1.165, 0.40), (0, 1.165, 0.30), (0, 1.135, 0.21), (0, 1.09, 0.13)], 120)
    up = np.tile((0.0, 1.0, 0.0), (120, 1)) + np.linspace(0, 1, 120)[:, None] * np.array((0, 0, -0.75))
    spans = lambda t: (np.interp(t, (0, 0.18, 0.45, 1), (0.42, 0.95, 1.72, 1.9)), np.interp(t, (0, 0.4, 1), (0.050, 0.086, 0.115)), np.interp(t, (0, 0.4, 1), (0.040, 0.072, 0.100)))
    stops, t = [], 0.0
    while t < 0.93:
        stops.append(t)
        t += spans(t)[1] * 0.38 / 0.36
    clear = lambda p, a, t: abs(p[0]) > 0.045 and p[2] > 0.365 and p[1] < 1.205
    chart = lambda t, a: np.stack((0.5 + a / tau, 0.0 - 0.2 * (1 - np.broadcast_to(t, np.shape(a)))), -1)
    cover(s, tree, line, up, spans, stops, 5, chart, lift=0.07, skip=clear, m=7, k=7)
    s.moved(lambda q: q - NECK)
    root = s.finish(parent)
    place(root, NECK)
    # Lids: a cap that turns down over the eye.
    for side, name in ((1, "LidLeft"), (-1, "LidRight")):
        lid = Shell(name)
        t = np.linspace(0, pi / 2 * 1.08, 8)
        a = np.linspace(0, pi, 17)
        rr = 0.0262
        rows = np.stack((np.cos(a)[None] * np.ones((8, 1)) * rr, np.sin(a)[None] * np.cos(t)[:, None] * rr, np.sin(a)[None] * np.sin(t)[:, None] * rr), -1)
        shade = np.repeat(blend(0xB88C7A, 0x7A5346, ramp(0.7, 1.0, t / t[-1]))[:, None], 17, 1)
        lid.grid("Skin", rows, shade, closed=False, extra=0.0)
        joint = lid.finish(root)
        place(joint, np.array((side * 0.069, 1.163, 0.4115)) - NECK, (-0.72, side * 0.93, 0))
    return root


def place(obj, at, turn=(0, 0, 0)):
    """Y up on paper, Z up in Blender."""
    obj.location = (at[0], -at[2], at[1])
    obj.rotation_mode = "XYZ"
    obj.rotation_euler = (turn[0], -turn[2], turn[1])


def claw(s, line, r, colour=0xD9C3A4):
    q = spline(line, 9)
    rad = r * np.array([1.0, 1.02, 0.98, 0.9, 0.78, 0.62, 0.44, 0.25, 0.06])
    s.tube("Claw", q, rad, blend(0x9A7A60, colour, np.linspace(0.1, 1, 9)), 9, shape=lambda t, a: 1 - 0.22 * np.cos(2 * a), extra=np.linspace(0, 1, 9))


def limb_chart(u0):
    return lambda t, a: np.stack((u0 + 0.10 * a, 0.35 + 0.18 * np.broadcast_to(t, np.shape(a))), -1)


def arm(side, parent):
    name = "ArmLeft" if side > 0 else "ArmRight"
    s = Shell(name)
    m = lambda x, y, z: (side * x, y, z)
    c = sculpt.Clay((min(side * 0.02, side * 0.36), 0.6, 0.0), (max(side * 0.02, side * 0.36), 1.14, 0.58), 0.0085)
    c.press(m(0.165, 0.97, 0.13), (0.078, 0.092, 0.085), soft=0.03)
    c.press(m(0.175, 0.95, 0.14), m(0.232, 0.775, 0.215), 0.078, 0.062, soft=0.04)
    c.press(m(0.232, 0.775, 0.215), m(0.098, 0.795, 0.385), 0.060, 0.043, soft=0.035)
    c.press(m(0.072, 0.800, 0.418), (0.040, 0.046, 0.044), soft=0.03)
    points, faces, normals, tree = solid(c, 2600)
    out = side * points[:, 0] - np.interp(points[:, 2], (0.1, 0.22, 0.42), (0.15, 0.205, 0.075))
    s.add("Skin", points, faces, under(skin_paint(points, normals), ramp(0.0, 0.02, out + 0.4 * (points[:, 1] - 0.79) * (points[:, 2] > 0.24)) * ramp(0.41, 0.37, points[:, 2])), extra=0.0)
    # Three long claws, laid over those of the other hand.
    lie = 0.012 if side > 0 else -0.012
    for i, (dx, dy, l, r) in enumerate(((-0.004, 0.030, 0.118, 0.0135), (0.006, 0.002, 0.145, 0.0165), (0.014, -0.026, 0.112, 0.013))):
        a = np.array(m(0.064 + dx, 0.800 + dy, 0.448 - 0.006 * i))
        claw(s, [a, a + (-side * 0.018, -0.004 + lie * 0.6, 0.032), a + (-side * 0.050, -l * 0.28 + lie, 0.050), a + (-side * 0.066, -l * 0.62 + lie, 0.040), a + (-side * 0.062, -l * 0.92 + lie, 0.012)], r)
    # Scales on the outer side, as far as the cloak leaves it bare.
    line = spline([m(0.17, 0.97, 0.13), m(0.208, 0.85, 0.18), m(0.225, 0.785, 0.225), m(0.165, 0.788, 0.305), m(0.095, 0.798, 0.395)], 90)
    up = np.tile(np.array(m(0.75, 0.0, 0.0)), (90, 1)) + np.array([0, 0.25, 0]) + np.linspace(0, 1, 90)[:, None] * np.array([0, 0.75, 0.35])
    spans = lambda t: (1.45, 0.098 - 0.030 * t, 0.090 - 0.030 * t)
    cover(s, tree, line, up, spans, np.arange(0.40, 0.93, 0.068), 7 if side > 0 else 8, limb_chart(0.25 if side > 0 else 0.75), lift=0.08, skip=lambda p, a, t: p[2] < 0.245, m=6, k=7)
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
        claw(s, [m(0.19 + x, 0.046, z), m(0.19 + x * 1.03, 0.044, z + 0.018), m(0.19 + x * 1.06, 0.034, z + 0.034), m(0.19 + x * 1.08, 0.018, z + 0.043), m(0.19 + x * 1.08, 0.008, z + 0.044)], 0.0145)
    line = spline([m(0.10, 0.55, -0.06), m(0.13, 0.40, -0.01), m(0.175, 0.26, 0.05), m(0.19, 0.16, 0.05), m(0.19, 0.07, 0.03)], 90)
    up = np.tile(np.array(m(1.0, 0.0, 0.1)), (90, 1))
    spans = lambda t: (1.55, np.interp(t, (0, 1), (0.150, 0.080)), np.interp(t, (0, 1), (0.135, 0.078)))
    cover(s, tree, line, up, spans, np.r_[0.02, 0.12, 0.22, 0.32, 0.41, 0.50, 0.58, 0.66, 0.74, 0.81, 0.87], 11 if side > 0 else 12, limb_chart(0.2 if side > 0 else 0.8), lift=0.08, m=6, k=7)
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
    c = blend(0x10173A, 0x2C3A80, crest)
    chart = np.stack((np.broadcast_to(a[None] * 0.33, (m, n)), np.broadcast_to(high[:, None] * 0.52, (m, n))), -1)
    edge = np.minimum(1, np.minimum((1 - high)[:, None] * 0.52, (np.minimum(a - a[0], a[-1] - a) * 0.3)[None]) / 0.10)
    s.grid("Cloth", rows, c, closed=False, flip=False, extra=edge, uv=chart)
    s.grid("Cloth", rows - out * 0.011, blend(0x8E7F9C, 0xC2B4C4, crest) * 0.55, closed=False, flip=True, extra=1.0, uv=chart + (3, 3))
    loop = np.concatenate((rows[:, 0], rows[-1, 1:-1], rows[::-1, -1]))
    nor = np.concatenate((out[:, 0], out[-1, 1:-1], out[::-1, -1]))
    s.tube("Cloth", loop - nor * 0.0055, 0.0085, tone(0xD9CDB8), 6, extra=0.0)
    # A thick soft scarf, wound twice around the neck.
    n = 130
    b = np.linspace(0.4, 0.4 + tau * 2.15, n)
    wind = b / tau
    w = COLLAR + (0.124 + 0.012 * np.sin(3 * b))[:, None] * (np.sin(b)[:, None] * np.array([1.0, 0, 0]) + np.cos(b)[:, None] * RISE) + (0.030 * (wind - 1.2) + 0.010 * np.sin(5 * b + 1))[:, None] * AXIS
    body_ = np.sin(np.linspace(0.2, pi - 0.2, n)) ** 0.25
    s.tube("Cloth", w, 0.040 * body_, blend(0x4A5478, 0x8A93B4, 0.5 + 0.5 * np.sin(b * 6.5)), 14, extra=1.0, shape=lambda t, a: 1 + 0.12 * np.sin(3 * a + t * 60) + 0.07 * np.sin(5 * a - t * 90))
    # The clasp: a full and a new moon in brass.
    s.moved(lambda q: q)
    for x, r in ((0.020, 0.030), (-0.024, 0.022)):
        at = np.array([x, 0.985, 0.312])
        f = np.array([(0, -0.35, 1.0)]) / np.linalg.norm((0, -0.35, 1.0))
        u, v = np.array([1.0, 0, 0]), np.cross(f[0], (1.0, 0, 0))
        k = np.arange(20) * tau / 20
        disc = [at + f[0] * z + (np.cos(k)[:, None] * u + np.sin(k)[:, None] * v) * rr for rr, z in ((r, -0.006), (r, 0.004), (r * 0.8, 0.009), (r * 0.1, 0.012))]
        s.grid("Brass", disc, tone(0xF1BE68), caps=(False, True))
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
