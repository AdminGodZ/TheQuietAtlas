"""The six household things. They are modelled at the size they have in the
hand, but finely enough to stand on the island as giants."""

from kit import *
from mathutils import Quaternion as Q
import json
import studio


def sizes():
    return layout["things"]


def circle(r, n=40, squash=1.0, at=(0, 0)):
    return [(at[0] + r * cos(tau * i / n), at[1] + squash * r * sin(tau * i / n)) for i in range(n)]


def outlines():
    """Pencil lines on the bench, drawn around each thing as it stands there."""
    s = sizes()
    k = s["key"]["length"] / 2
    # The bow has three loops, so its outline is where the outermost of them runs.
    loops = ((-k + 0.077, 0, 0.082), (-k + 0.137, 0.066, 0.062), (-k + 0.137, -0.066, 0.062), (-k + 0.012, 0, 0.022))
    heart = -k + 0.11
    bow = []
    for i in range(72):
        a = tau * (i + 0.5) / 72
        far = 0.05
        for x, y, r in loops:
            d = (x - heart) * cos(a) + y * sin(a)
            off = r * r - ((x - heart) ** 2 + y * y - d * d)
            if off > 0:
                far = max(far, d + off**0.5)
        bow.append((heart + far * cos(a), far * sin(a)))
    bow = [q for q in bow if q[0] < -k + 0.2 or abs(q[1]) > 0.03]
    shaft = [(-k + 0.196, -0.024), (k - 0.21, -0.024), (k - 0.2, -0.024), (k, -0.024), (k, 0.024), (k - 0.02, 0.024), (k - 0.02, 0.13), (k - 0.09, 0.13), (k - 0.09, 0.08), (k - 0.12, 0.08), (k - 0.12, 0.13), (k - 0.19, 0.13), (k - 0.19, 0.024), (-k + 0.196, 0.024)]
    r = s["teapot"]["radius"]
    bent = lambda line, n: [(q.x, q.z) for q in arc([(u, 0, v) for u, v in line], n)]
    spout = bent([(0.203, 0.058), (0.235, 0.036), (0.28, 0.026), (0.315, 0.024), (0.324, 0.0), (0.315, -0.024), (0.28, -0.026), (0.235, -0.036), (0.203, -0.058)], 28)
    handle = bent([(-0.209, 0.022), (-0.26, 0.019), (-0.292, 0.016), (-0.303, 0.0), (-0.292, -0.016), (-0.26, -0.019), (-0.209, -0.022)], 22)
    a, _, b = s["ruler"]["size"]
    return [
        [(circle(s["glass"]["rim"] + 0.012, 48), True), (circle(s["glass"]["foot"] - 0.03, 40), True)],
        [(bow, True), (shaft, True)],
        [(circle(r + 0.01, 44), True), (circle(0.135, 36), True), (spout, False), (handle, False)],
        [(circle(s["candle"]["radius"] + 0.03, 32), True)],
        [(circle(s["biscuit"]["radius"] + 0.012, 44), True)],
        [([(-a / 2 - 0.01, -b / 2 - 0.01), (a / 2 + 0.01, -b / 2 - 0.01), (a / 2 + 0.01, b / 2 + 0.01), (-a / 2 - 0.01, b / 2 + 0.01)], True)],
    ]


def cast(h, clay, triangles, mat, paint, smooth=1):
    """Take the skin off a sculpted volume and paint it.

    "paint" gets the points, the normals and how deep each point lies in a
    hollow, from 0 on open faces to 1 in a corner.
    """
    p, faces, n = clay.skin(triangles, smooth)
    d = clay.voxel * 4
    hollow = np.clip(1 - clay.sample(p + n * d) / d, 0, 1)
    ridge = np.clip(1 + clay.sample(p - n * d) / d, 0, 1)
    colour = paint(p, n, hollow, ridge)
    slot, tones = (mat, colour) if isinstance(mat, str) else mat(p, colour)
    h.part(slot, p, faces, colors=np.clip(tones, 0, 1), normals=n, smooth=True)
    return p, faces, n


def torus(clay, at, big, small, squash=1.0, flat=1.0):
    q = clay.p - np.array(at, dtype=np.float32)
    r = np.hypot(q[..., 0], q[..., 2] / squash) - big
    return np.hypot(r, q[..., 1] / flat) - small


def box(clay, at, half, soft=0.004):
    q = np.abs(clay.p - np.array(at, dtype=np.float32)) - (np.array(half, dtype=np.float32) - soft)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(axis=-1), 0) - soft


def glass():
    """A pressed tumbler, standing on its rim, with a fluted and very thick foot."""
    g = sizes()["glass"]
    rim, foot, tall = g["rim"], g["foot"], g["height"]
    h = Make("Glass")
    n = 96
    # From the rim up the outside to the middle of the foot.
    outer = [(0.0, rim - 0.004), (0.003, rim), (0.012, rim + 0.001)]
    outer += [(y, rim + (foot + 0.012 - rim) * (y / tall) ** 0.9) for y in np.linspace(0.03, tall - 0.075, 34)]
    outer += [(tall - 0.05, foot + 0.022), (tall - 0.03, foot + 0.03), (tall - 0.012, foot + 0.024), (tall - 0.002, foot + 0.006), (tall, foot - 0.018), (tall - 0.004, foot - 0.04), (tall - 0.016, foot - 0.075), (tall - 0.02, 0.06), (tall - 0.02, 0.002)]
    rows, body = [], []
    for y, r in outer:
        row = []
        # Eleven flat panels with arched tops, pressed into the lower half.
        lift = step(0.36 * tall, 0.5 * tall, y) * (1 - step(tall - 0.085, tall - 0.06, y))
        for j in range(n):
            a = tau * j / n
            u = ((a * 11 / tau) % 1 - 0.5) * 2
            arch = float(step(0, 0.045, y - 0.4 * tall - 0.05 * tall * u * u * 2.0)) * float(lift)
            flute = arch * (0.017 * (1 - abs(u) ** 2.2) - 0.003)
            k = r - flute
            row.append((k * cos(a), y, k * sin(a)))
        rows.append(row)
        body.append([[1.0, min(1.0, y / tall), float(y > tall - 0.115)]] * n)
    h.grid("Glass", rows, colors=body, wrap=True, flip=True)
    wall = 0.017
    inner = [(0.0, rim - 0.004), (0.002, rim - wall * 0.7), (0.012, rim - wall)]
    inner += [(y, rim - wall + (foot - 0.03 - rim + wall) * (y / tall) ** 0.95) for y in np.linspace(0.03, tall - 0.155, 16)]
    inner += [(tall - 0.13, foot - 0.045), (tall - 0.113, foot - 0.075), (tall - 0.106, 0.07), (tall - 0.104, 0.002)]
    rows = [[(r * cos(tau * j / n), y, r * sin(tau * j / n)) for j in range(n)] for y, r in inner]
    body = [[[0.0, min(1.0, y / tall), float(y > tall - 0.14)]] * n for y, _ in inner]
    h.grid("Glass", rows, colors=body, wrap=True)
    r = np.random.default_rng(4)
    for i in range(22):
        a, k = r.uniform(0, tau), foot * 0.85 * r.uniform(0.05, 1) ** 0.5
        size = r.uniform(0.0022, 0.0062)
        h.ball((k * cos(a), tall - r.uniform(0.035, 0.09), k * sin(a)), (size, size * r.uniform(1, 1.7), size), (0.5, 0.9, 1.0), "Glass", n=10, k=6)
    h.finish()


def key():
    from sculpt import Clay

    long = sizes()["key"]["length"]
    k = long / 2
    c = Clay((-k - 0.03, -0.055, -0.16), (k + 0.03, 0.055, 0.18), 0.0031)
    # The bow: three loops around an open heart, as on old cupboard keys.
    b = -k + 0.105
    c.add(torus(c, (b - 0.028, 0, 0), 0.062, 0.0165, 1.0), 0.012)
    for s in (-1, 1):
        c.add(torus(c, (b + 0.032, 0, 0.066 * s), 0.043, 0.0155), 0.02)
    c.press((b + 0.05, 0, 0), (0.03, 0.022, 0.03), soft=0.03)
    c.press((b - 0.098, 0, 0), (0.017, 0.019, 0.022), soft=0.012)
    # Collars, the shaft and its hollow end.
    x0 = b + 0.075
    c.press((x0, 0, 0), (k - 0.004, 0, 0), 0.0245, 0.022, soft=0.012)
    for x, r, w in ((x0 + 0.005, 0.034, 0.012), (x0 + 0.032, 0.041, 0.009), (x0 + 0.055, 0.034, 0.009), (k - 0.225, 0.031, 0.009)):
        c.press((x, 0, 0), (w, r, r), soft=0.007)
    c.carve((k - 0.05, 0, 0), (k + 0.05, 0, 0), 0.0115, 0.0115, soft=0.004)
    # The bit, with its wards cut like steps.
    c.add(box(c, (k - 0.115, 0, 0.078), (0.074, 0.0125, 0.068), 0.004), 0.007)
    for x, z, w, d in ((k - 0.115, 0.125, 0.0095, 0.045), (k - 0.075, 0.147, 0.0085, 0.022), (k - 0.155, 0.147, 0.0085, 0.02), (k - 0.187, 0.075, 0.008, 0.009), (k - 0.042, 0.082, 0.008, 0.009)):
        c.cut(box(c, (x, 0, z), (w, 0.05, d), 0.002), 0.004)

    def paint(p, n, hollow, ridge):
        worn = blend(0xE9BE66, 0xC08A3A, step(-0.3, 0.6, noise(p, 0.09, 3)))
        dark = step(0.12, 0.75, hollow + 0.12 * noise(p, 0.02, 7))
        t = blend(worn, 0x4E3A20, 0.85 * dark)
        green = step(0.35, 0.8, noise(p, 0.05, 11) + 0.8 * hollow - 0.2)
        t = blend(t, 0x5F8E78, 0.55 * green)
        return blend(t, 0xFBE3A2, 0.6 * step(0.35, 0.8, ridge) * (1 - dark))

    h = Make("Key")
    cast(h, c, 15000, "Brass", paint)
    # A tag on a string, with a little drawing of what the key belongs to.
    z = 0.128
    string = arc([(b - 0.075, 0.018, 0.02), (b - 0.1, 0.004, 0.055), (b - 0.085, -0.012, 0.1), (b - 0.055, -0.017, z)], 18)
    for off in (0, 0.006):
        h.tube([p + V((off, off * 0.5, 0)) for p in string], 0.0028, rgb(0xC94F3A), "Cloth", 6)
    q = Q(Y, -0.5) @ Q(X, 0.0)
    at = V((b - 0.05, -0.0195, z))
    shape = [(-0.014, 0), (0.014, 0), (0.036, 0.024), (0.036, 0.142), (-0.036, 0.142), (-0.036, 0.024)]
    for y, flip in ((0.0032, False), (0, True)):
        pts = [at + q @ V((u, y, v)) for u, v in shape]
        h.part("Paint", pts, [tuple(range(5, -1, -1)) if not flip else tuple(range(6))], 0xEADBB4, smooth=False)
    edge = [at + q @ V((u, y, v)) for y in (0, 0.0032) for u, v in shape]
    h.part("Paint", edge, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i)[::-1] for i in range(6)], 0xC8B388)
    ink = lambda pts, w=0.0016: h.tube([at + q @ V((u, 0.0036, v)) for u, v in pts], w, rgb(0x3B5E86), "Paint", 5)
    ink([(-0.022, 0.045), (0.022, 0.045), (0.022, 0.118), (-0.022, 0.118), (-0.022, 0.045)])
    ink([(0.0, 0.045), (0.0, 0.118)])
    ink([(-0.026, 0.04), (0.026, 0.04)], 0.0022)
    ink([(-0.017, 0.118), (-0.017, 0.126)])
    ink([(0.017, 0.118), (0.017, 0.126)])
    h.ball(at + q @ V((0.007, 0.004, 0.084)), (0.004, 0.002, 0.006), rgb(0xC94F3A), "Paint", q, 8, 5)
    h.ball(at + q @ V((0, 0.003, 0.012)), (0.007, 0.002, 0.007), rgb(0xD8A648), "Brass", q, 10, 5)
    h.finish()
    nest()


def nest():
    """Swallows have built between the loops, as this key has lain there for years."""
    h = Make("KeyNest")
    k = sizes()["key"]["length"] / 2
    at = V((-k + 0.112, 0.012, 0.0))
    r = np.random.default_rng(9)
    for i in range(70):
        a = r.uniform(0, tau)
        w = 0.026 + 0.006 * r.uniform(-1, 1)
        y = r.uniform(0, 0.017)
        p = at + V((w * cos(a), y, w * sin(a)))
        d = V((-sin(a), r.uniform(-0.25, 0.25), cos(a))) * r.uniform(0.01, 0.022)
        h.rod(p - d, p + d, 0.0011, vary(random.choice([0x9A7748, 0x7C5B38, 0xC2A468, 0x5F4730]), 0.12), "Paint", 0.0007, 5)
    h.turn("Paint", at, [(0.026, 0.0), (0.022, 0.004), (0.001, 0.006)], rgb(0x6A4C30), Z.rotation_difference(Y), 14)
    for i in range(3):
        a = tau * i / 3 + 0.4
        h.ball(at + V((0.0095 * cos(a), 0.0095, 0.0095 * sin(a))), (0.0062, 0.0055, 0.008), rgb(0xF3E7D5), "Paint", Q(Y, a), 12, 8)
    h.finish()


def teapot():
    from sculpt import Clay, curve

    g = sizes()["teapot"]
    r, tall = g["radius"], g["height"]
    c = Clay((-0.36, -0.01, -0.235), (0.4, tall + 0.03, 0.235), 0.0042)
    p = c.p
    d = np.hypot(p[..., 0], p[..., 2])
    y = p[..., 1]
    # The body as the envelope of a turned profile.
    knots = curve([(0.0, 0.155, 0), (0.02, 0.178, 0), (0.1, 0.2, 0), (0.17, 0.196, 0), (0.26, 0.163, 0), (0.33, 0.132, 0), (0.36, 0.126, 0)], 40)
    out = np.interp(y, knots[:, 0], knots[:, 1])
    side = (d - out) * 0.93
    c.add(np.maximum(side, np.maximum(-y, y - 0.36)), 0.004)
    path = curve([(0.15, 0.1, 0, 0.052), (0.21, 0.13, 0, 0.044), (0.255, 0.2, 0, 0.035), (0.285, 0.275, 0, 0.0285), (0.315, 0.325, 0, 0.026), (0.345, 0.345, 0, 0.0245)], 16)
    for a, b in zip(path, path[1:]):
        c.press(a[:3], b[:3], a[3], b[3], soft=0.018)
    grip = curve([(-0.17, 0.275, 0, 0.018), (-0.225, 0.31, 0, 0.0165), (-0.292, 0.29, 0, 0.0165), (-0.315, 0.215, 0, 0.0165), (-0.285, 0.135, 0, 0.0165), (-0.225, 0.09, 0, 0.0165), (-0.185, 0.085, 0, 0.018)], 22)
    for a, b in zip(grip, grip[1:]):
        c.press((a[0], a[1], 0), (b[0], b[1], 0), a[3], b[3], soft=0.012)
    c.add(torus(c, (0, 0.362, 0), 0.126, 0.0085), 0.008)
    c.add(torus(c, (0, 0.012, 0), 0.158, 0.0095), 0.01)
    inner = np.interp(y, knots[:, 0], knots[:, 1]) - 0.0135
    c.cut(np.maximum(d - inner, 0.02 - y), 0.004)
    for a, b in zip(path[2:], path[3:]):
        c.carve(a[:3], b[:3], a[3] - 0.0105, b[3] - 0.0105, soft=0.003)
    c.carve(path[-1][:3], path[-1][:3] + np.array([0.05, 0.035, 0]), 0.0145, 0.018, soft=0.003)
    chips = [((0.055, 0.045, 0.19), 0.034), ((-0.1, 0.355, 0.09), 0.022), ((0.34, 0.362, 0.012), 0.017), ((0.13, 0.012, 0.105), 0.021), ((-0.31, 0.19, 0.012), 0.014)]

    def paint(q, n, hollow, ridge):
        radius = np.hypot(q[:, 0], q[:, 2])
        inside = (radius < np.interp(q[:, 1], knots[:, 0], knots[:, 1]) - 0.0075) & (q[:, 1] > 0.018) & (q[:, 1] < 0.372)
        t = blend(0x1F5FB4, 0x174A95, step(-0.4, 0.6, noise(q, 0.17, 2)))
        t = blend(t, 0xF7F2E4, inside.astype(float))
        rim = np.maximum(np.exp(-(((q[:, 1] - 0.364) / 0.0075) ** 2)) * (radius > 0.112) * (radius < 0.16), np.exp(-(((q[:, 1] - 0.012) / 0.009) ** 2)) * (radius > 0.12))
        t = blend(t, 0x14264A, np.clip(1.3 * rim, 0, 1))
        for at, size in chips:
            e = np.linalg.norm(q - np.array(at), axis=1) / size + 0.42 * noise(q, 0.016, 8) + 0.2 * noise(q, 0.007, 9)
            t = blend(t, 0xE9E2D0, step(1.08, 0.98, e))
            t = blend(t, 0x9C5227, step(0.92, 0.8, e))
            t = blend(t, 0x2A2524, step(0.72, 0.5, e))
        return t * (1 - 0.35 * hollow)[:, None]

    h = Make("Teapot")
    cast(h, c, 21000, "Gloss", paint, 2)
    for y in (0.285, 0.09):
        for s in (-1, 1):
            h.pin((-0.172 if y > 0.2 else -0.193, y, 0.016 * s), 0.0065, 0xCDD5DA, "Steel", -X)
    h.finish()
    # The lid is hinged at the handle and stands open.
    h = Make("TeapotLid", (-0.13, 0.374, 0))
    shape = [(0.131, 0.0), (0.137, 0.004), (0.132, 0.012), (0.118, 0.018), (0.1, 0.035), (0.07, 0.052), (0.035, 0.062), (0.02, 0.066), (0.0125, 0.075), (0.015, 0.084), (0.024, 0.093), (0.026, 0.103), (0.019, 0.113), (0.001, 0.117)]
    tone = [0.4, 0.4, 0.45, 1, 1, 1, 1, 0.9, 0.3, 0.2, 0.25, 0.28, 0.32, 0.32]
    lathe(h, "Gloss", (0.13, 0, 0), shape, rgb(0x1F5FB4), None, 52, tone)
    lathe(h, "Gloss", (0.13, 0, 0), [(0.131, 0.0), (0.122, 0.004), (0.1, 0.022), (0.05, 0.045), (0.001, 0.05)][::-1], rgb(0xF7F2E4), None, 52)
    h.rod((-0.004, 0.0, -0.03), (-0.004, 0.0, 0.03), 0.0065, rgb(0xCDD5DA), "Steel", n=12)
    h.finish()


def candle():
    from sculpt import Clay

    g = sizes()["candle"]
    r, tall = g["radius"], g["height"]
    c = Clay((-0.16, -0.012, -0.16), (0.16, tall + 0.03, 0.16), 0.0035)
    p = c.p
    d = np.hypot(p[..., 0], p[..., 2])
    c.add(np.maximum(d - r, np.maximum(-p[..., 1], p[..., 1] - tall)), 0.006)
    c.press((0, 0.0, 0), (0.128, 0.014, 0.12), soft=0.03)
    s = np.random.default_rng(31)
    for i in range(15):
        a = tau * (i + s.uniform(-0.3, 0.3)) / 15
        top, low = tall - s.uniform(-0.004, 0.012), tall * (1 - s.uniform(0.2, 1.0) ** 0.8)
        w = s.uniform(0.0075, 0.0135)
        x, z = cos(a), sin(a)
        c.press((x * (r - 0.004), top, z * (r - 0.004)), (x * (r + 0.004), max(0.01, low), z * (r + 0.004)), w * 0.75, w, soft=0.012)
        c.press((x * (r + 0.005), max(0.012, low), z * (r + 0.005)), (w * 1.25, w * 1.7, w * 1.25), soft=0.008)
    # The pool under the flame, open on one side where it ran over.
    c.carve((0, tall + 0.012, 0), (r * 0.8, 0.034, r * 0.8), soft=0.014)
    c.carve((r * 0.85, tall + 0.012, 0.02), (0.03, 0.022, 0.024), soft=0.014)

    def paint(q, n, hollow, ridge):
        t = blend(0xE9AE45, 0xD8902F, step(-0.5, 0.6, noise(q, 0.12, 4)))
        t = blend(t, 0xF7D184, 0.75 * step(tall * 0.72, tall, q[:, 1]))
        t = blend(t, 0xFBE5AE, 0.35 * step(0.3, 0.8, ridge))
        return t * (1 - 0.3 * hollow)[:, None]

    h = Make("Candle")
    cast(h, c, 10500, "Wax", paint, 2)
    wick = arc([(0, tall - 0.03, 0), (0.001, tall + 0.012, 0.001), (0.006, tall + 0.034, 0.003), (0.016, tall + 0.048, 0.006)], 10)
    h.tube(wick, [0.0052] * 7 + [0.0058, 0.006, 0.004], rgb(0x33241C), "Crumb", 8)
    h.finish()


def biscuit():
    from sculpt import Clay

    g = sizes()["biscuit"]
    r, tall = g["radius"], g["height"]
    c = Clay((-r - 0.02, -0.006, -r - 0.02), (r + 0.02, tall + 0.014, r + 0.02), 0.0026)
    p = c.p
    d = np.hypot(p[..., 0], p[..., 2])
    a = np.arctan2(p[..., 2], p[..., 0])
    edge = r - 0.0075 + 0.0075 * np.abs(np.cos(a * 13)) ** 0.7
    dome = tall * (1 - 0.13 * (d / r) ** 4)
    c.add(np.maximum((d - edge) * 0.9, np.maximum(-p[..., 1], p[..., 1] - dome)), 0.006)
    c.cut(torus(c, (0, tall + 0.004, 0), r * 0.83, 0.0075), 0.004)
    for ring, count in ((0.0, 1), (0.055, 6), (0.108, 12)):
        for i in range(count):
            t = tau * (i + 0.5 * (ring > 0.1)) / max(1, count)
            c.carve((ring * cos(t), tall * 0.3, ring * sin(t)), (ring * cos(t), tall + 0.02, ring * sin(t)), 0.0048, 0.0062, soft=0.004)
    q = p.reshape(-1, 3)
    c.d += (0.0015 * noise(q, 0.011, 6) + 0.0022 * np.maximum(0, noise(q, 0.02, 7) - 0.25)).reshape(c.d.shape).astype(np.float32)

    def paint(q, n, hollow, ridge):
        w = np.hypot(q[:, 0], q[:, 2]) / r
        t = blend(0xE5AE62, 0xC98440, step(-0.3, 0.7, noise(q, 0.045, 3) + 0.3 * noise(q, 0.012, 2)))
        t = blend(t, 0x9A5A28, 0.8 * step(0.86, 1.0, w))
        t = blend(t, 0xF3CF90, 0.5 * step(0.5, 0.9, noise(q, 0.02, 5)))
        return t * (1 - 0.6 * hollow)[:, None]

    h = Make("Biscuit")
    cast(h, c, 14000, "Crumb", paint, 0)
    h.finish()
    s = np.random.default_rng(3)
    h = Make("Crumbs")
    for i in range(26):
        t, k = s.uniform(0, tau), r + s.uniform(0.004, 0.075)
        size = s.uniform(0.004, 0.0125)
        h.stone((k * cos(t), size * 0.4, k * sin(t)), (size, size * 0.8, size * 0.9), vary(0xDDA35A, 0.15), "Crumb", None, 3, 0.25, 2)
    h.finish()


def ruler():
    a, t, b = sizes()["ruler"]["size"]
    h = Make("Ruler")
    n = 40
    # A flat stick with a bevelled drawing edge, slightly bowed with age.
    section = [(-b / 2 + 0.003, 0.0), (-b / 2, 0.003), (-b / 2, t - 0.004), (-b / 2 + 0.004, t), (b / 2 - 0.05, t), (b / 2 - 0.004, t * 0.42), (b / 2, t * 0.3), (b / 2, 0.003), (b / 2 - 0.003, 0.0)]
    x0, x1 = -a / 2 + 0.02, a / 2 - 0.02
    top = lambda z: t if z < b / 2 - 0.05 else t + (0.42 * t - t) * (z - b / 2 + 0.05) / 0.046
    rows, shade, uv = [], [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        rows.append([(x, y, z) for z, y in section])
        shade.append([[0.98 + 0.03 * sin(7 * x + j)] * 3 for j in range(len(section))])
        uv.append([(x / 1.1, j * 0.045 + 0.2) for j in range(len(section))])
    # Flat faces keep hard edges, so give every strip its own corners.
    for j in range(len(section)):
        k = (j + 1) % len(section)
        h.grid("Oak", [[r[j], r[k]] for r in rows], 0xF0CD82, [[s[j], s[k]] for s in shade], [[u[j], (u[k][0], u[j][1] + 0.05)] for u in uv], flip=False)
    ink = 0x3A2A1E

    def mark(x, z0, z1, w=0.0016):
        y = lambda z: top(z) + 0.0004
        zs = np.linspace(z0, z1, 4)
        h.grid("Paint", [[(x - w / 2, y(z), z) for z in zs], [(x + w / 2, y(z), z) for z in zs]], ink, face=Y)
    units, small = 8, 10
    span = (x1 - x0 - 0.03) / units
    for i in range(units * small + 1):
        x = x0 + 0.015 + span * i / small
        long = 0.052 if i % small == 0 else (0.037 if i % (small // 2) == 0 else 0.024)
        mark(x, b / 2 - 0.0035 - long, b / 2 - 0.0035, 0.0023 if i % small == 0 else 0.0013)
        if i % small == 0:
            for j in range(min(i // small, 8)):
                u, v = j % 4, j // 4
                h.turn("Paint", (x + (u - 0) * 0.0088 + 0.007, t + 0.0003, -0.008 - 0.0105 * v), [(0.0031, 0), (0.0029, 0.0004), (0.0002, 0.0005)], ink, Z.rotation_difference(Y), 10)
    for z in (-b / 2 + 0.014, -b / 2 + 0.018):
        h.grid("Paint", [[(x0 + 0.004, t + 0.0004, z), (x0 + 0.004, t + 0.0004, z + 0.0012)], [(x1 - 0.004, t + 0.0004, z), (x1 - 0.004, t + 0.0004, z + 0.0012)]], 0x7A5630, face=Y)
    for s in (-1, 1):
        x = s * (a / 2 - 0.012)
        cap = [(z * 1.012, y + (0.0009 if y > t * 0.2 else -0.0005)) for z, y in section]
        for j in range(len(cap)):
            k = (j + 1) % len(cap)
            h.grid("Brass", [[(x - 0.012, cap[j][1], cap[j][0]), (x - 0.012, cap[k][1], cap[k][0])], [(x + 0.012, cap[j][1], cap[j][0]), (x + 0.012, cap[k][1], cap[k][0])]], 0xE0B056)
        for e in (-1, 1):
            f = [(x + 0.012 * e, y, z) for z, y in cap]
            h.part("Brass", f, [tuple(range(len(f)))[:: -e]], 0xC89A48)
        for z in (-0.045, 0.0):
            h.pin((x, t + 0.0009, z), 0.004, 0xF0CB7A, "Brass", Y)
    # A hole to hang it by, with a brass eye and a loop of cord.
    x = -a / 2 + 0.052
    h.pipe((x, t + 0.0008, -0.03), 0.0095, 0.0022, rgb(0xE0B056), "Brass", Z.rotation_difference(Y), 20)
    h.turn("Paint", (x, t + 0.0004, -0.03), [(0.0085, 0), (0.0001, 0.0002)], 0x1D140E, Z.rotation_difference(Y), 16)
    h.finish()


def build():
    glass()
    key()
    teapot()
    candle()
    biscuit()
    ruler()


def parade():
    """Side by side, to look at them in Blender."""
    import bpy
    build()
    for i, name in enumerate(["Glass", "Key", "KeyNest", "Teapot", "TeapotLid", "Candle", "Biscuit", "Crumbs", "Ruler"]):
        o = bpy.data.objects[name]
        x = {"Glass": -1.2, "Key": -0.45, "KeyNest": -0.45, "Teapot": 0.35, "TeapotLid": 0.35 - 0.13, "Candle": 0.85, "Biscuit": 0.1, "Crumbs": 0.1, "Ruler": 0.75}[name]
        z = {"Key": 0.1, "KeyNest": 0.1, "Biscuit": 0.55, "Crumbs": 0.55, "Ruler": 0.55}.get(name, 0)
        o.location = (x, -z, o.location.z + (0.03 if name.startswith("Key") else 0))
        if name == "TeapotLid":
            o.rotation_mode = "XYZ"
            o.rotation_euler = (0, -1.2, 0)
