"""The harbour yard: old paving, a net hung up to dry, crab pots, crates and rope."""

from kit import *
from mathutils import Quaternion as Q
from land import flights, ground1
from land import yard as level
from shop import paving

OAK, SILVER, ROPE = 0xB57B42, 0xB3A187, 0xD2B57C


def on(x, z, up=0.0):
    return V((x, ground1(x, z) + up, z))


def yard(h):
    """Worn stones in front of the dock. The sand has swallowed the outer ones."""
    r = np.random.default_rng(31)
    x, y, z = level

    def keep(u, v):
        back = np.hypot((u - x) / 1.16, v - z) < 1.86 + 0.05 * r.normal()
        return back if v < -0.7 else abs(u - x) < 2.15 + 0.14 * r.normal()

    paving(h, (4.9, 10.7, -3.6, -0.28), y + 0.022, 17, 0.62, 0.52, keep)
    # Stepping stones lead over from the pump.
    for p in arc([(3.95, 0, -1.3), (4.6, 0, -1.55), (5.35, 0, -1.3)], 5):
        k = r.uniform(0.42, 0.56)
        h.stone(on(p.x, p.z, -0.035), (k * 1.15, 0.13, k), vary(0xDCCFB6, 0.06), "Stone", Q(Y, r.uniform(0, 3)), 3.2, 0.09, 5)


ROCK = [0xD9CCB0, 0xCBBB98, 0xE4D9C2, 0xBFAE8C, 0xD8C39A]


def wall(h):
    """A dry-stone wall holds the slope back, with a flight of steps on either side."""
    r = np.random.default_rng(12)
    x, y, z = level
    at = lambda a, k: (x + 1.16 * k * cos(a), z + k * sin(a))

    def stairs(u, v):
        return any((u - x) * ux + (v - z) * uz > 0 and abs((u - x) * uz - (v - z) * ux) < 0.72 for ux, uz, _ in flights)

    for j in range(6):
        k = 2.0 + 0.065 * j
        a = pi * 0.9 + r.uniform(0, 0.1)
        while a < tau * 1.04:
            w = r.uniform(0.26, 0.56)
            mid = a + w / 2 / k / 1.08
            u, v = at(mid, k)
            a += w / k / 1.08
            up = ground1(*at(mid, 2.5)) - y
            tall = 0.24
            if stairs(u, v) or up < tall * (j + 0.35):
                continue
            last = up < tall * (j + 1.35)
            q = X.rotation_difference(V((-sin(mid) * 1.16, 0, cos(mid))).normalized())
            size = (w - 0.02, tall + (0.03 if last else 0.02), r.uniform(0.34, 0.44) + (0.08 if last else 0))
            h.stone((u, y + tall * (j + 0.5) - 0.03, v), size, vary(ROCK[int(r.integers(5))], 0.09), "Stone", q, 4.2, 0.09, 4)
    for ux, uz, long in flights:
        d, side = V((ux, 0, uz)), V((-uz, 0, ux))
        q = X.rotation_difference(side)
        foot = V((x, 0, z)) + d * 2.1
        high = ground1(foot.x + ux * (long + 0.2), foot.z + uz * (long + 0.2)) - y
        n = max(2, round(high / 0.2))
        for i in range(n):
            c = foot + d * (long * (i + 0.5) / n) + Y * (y + high * (i + 1) / n - 0.13)
            h.stone(c, (1.12 + r.uniform(-0.05, 0.05), 0.27, long / n + 0.09), vary(0xE2D7C0, 0.05), "Stone", q, 7, 0.025, 6)
        for s in (-1, 1):
            m = max(2, round(long / 0.36))
            for i in range(m):
                c = foot + d * (long * (i + 0.5) / m) + side * s * 0.73
                top = y + high * min(1, (i + 1.2) / m) + 0.06
                h.stone((c.x, (top + y) / 2 - 0.05, c.z), (0.3, top - y + 0.14, long / m + 0.05), vary(ROCK[int(r.integers(5))], 0.08), "Stone", q, 4.6, 0.07, 5)


def shore(h):
    """What the tide left on the little beach, and what the modelmaker built there."""
    r = np.random.default_rng(44)
    count = 0
    while count < 170:
        x, z = 3.7 + 1.25 * r.normal(), 1.9 + 0.95 * r.normal()
        y = ground1(x, z)
        # The pier and the sea wall cut the beach off in front.
        if not (0.05 < y < 1.45) or x < 2.35 or x > 5.9 or (z > 0.9 and x > 5.1) or z > 2.55 - (x - 2.7) * 0.571 or np.hypot(x - 3.72, z - 1.42) < 0.5:
            continue
        count += 1
        k = 0.028 + 0.075 * r.random() ** 3
        h.stone((x, y + k * 0.14, z), (k * 2.3, k * 1.1, k * 1.7), vary((0xE9E2D2, 0xB9A88C, 0x9C8F7E, 0xC98A62, 0xD8C8A6)[int(r.integers(5))], 0.12), "Stone", Q(Y, r.uniform(0, 3)), 2.6, 0.1, 2)
    # A starfish and a few scallop shells.
    p = on(3.05, 1.72, 0.014)
    lean = Y.rotation_difference(V((ground1(p.x - 0.1, p.z) - ground1(p.x + 0.1, p.z), 0.2, ground1(p.x, p.z - 0.1) - ground1(p.x, p.z + 0.1))).normalized())
    for i in range(5):
        a = tau * i / 5 + 0.3
        line = [p + lean @ V((cos(a + 0.12 * f) * 0.15 * f, 0.016 * (1 - f), sin(a + 0.12 * f) * 0.15 * f)) for f in np.linspace(0, 1, 8)]
        h.tube(line, [0.036, 0.035, 0.032, 0.028, 0.023, 0.018, 0.013, 0.006], rgb(0xE27A3F), "Crumb", 9)
    for x, z, a, tone in ((3.1, 1.2, 0.5, 0xF3D9C4), (4.25, 1.5, 2.1, 0xE9B9A0), (2.75, 1.5, 4.0, 0xF6E9D8), (4.75, 0.95, 1.2, 0xE6A58C)):
        q = Q(Y, a) @ Q(X, 0.5)
        rows = [[tuple(on(x, z, 0.03) + q @ V((k * 0.075 * sin(t), 0.028 * sin(pi * min(1, k * 0.8)) + 0.006 * cos(t * 15) * k, k * 0.08 * cos(t)))) for t in np.linspace(-1.15, 1.15, 33)] for k in np.linspace(0.05, 1, 7)]
        shade = [[[0.9 + 0.12 * cos(t * 15)] * 3 for t in np.linspace(-1.15, 1.15, 33)]] * 7
        h.grid("Paint", rows, tone, shade, face=Y)
        h.grid("Paint", rows, tone, np.array(shade) * 0.7, face=-Y)
    # A bleached branch.
    a, b = on(2.65, 1.12, 0.05), on(3.5, 0.72, 0.09)
    h.tube(arc([a, a.lerp(b, 0.4) + Y * 0.07, b], 12), [0.02, 0.035, 0.04, 0.042, 0.043, 0.045, 0.045, 0.046, 0.045, 0.04, 0.03, 0.012], rgb(0xD5C8B0), "Oak", 9)
    m = a.lerp(b, 0.55) + Y * 0.05
    h.tube([m, m + V((0.05, 0.1, 0.12)), m + V((0.02, 0.17, 0.25))], [0.025, 0.017, 0.006], rgb(0xD5C8B0), "Oak", 7)
    castle(h, on(3.72, 1.42))


def castle(h, p):
    """The lighthouse once more, this time in wet sand."""
    sand, wet = 0xD9B878, 0xC39E62
    r = np.random.default_rng(9)
    lathe(h, "Crumb", p - Y * 0.32, [(0.44, -0.1), (0.37, 0.09), (0.32, 0.235), (0.27, 0.33), (0.225, 0.365), (0.001, 0.375)], rgb(wet), None, 30, [0.6, 0.8, 0.92, 1.0, 1.05, 1.05])
    lathe(h, "Crumb", p + Y * 0.05, [(0.15, 0), (0.135, 0.16), (0.12, 0.3), (0.135, 0.33), (0.165, 0.35), (0.165, 0.39), (0.12, 0.4), (0.115, 0.37), (0.001, 0.37)], rgb(sand), None, 26, [0.75, 0.95, 1, 0.8, 0.9, 1.08, 1.05, 0.8, 0.9])
    for i in range(8):
        a = tau * i / 8
        h.stone(p + V((0.143 * cos(a), 0.465, 0.143 * sin(a))), (0.055, 0.06, 0.055), rgb(sand), "Crumb", Q(Y, -a), 4, 0.06, 2)
    for x, z, k in ((0.25, 0.1, 1.0), (-0.18, 0.21, 0.85)):
        q = p + V((x, 0.03, z))
        lathe(h, "Crumb", q, [(0.075 * k, -0.05), (0.066 * k, 0.12 * k), (0.078 * k, 0.13 * k), (0.078 * k, 0.15 * k), (0.02, 0.23 * k), (0.001, 0.235 * k)], rgb(sand), None, 18, [0.75, 0.95, 0.85, 1.05, 1.1, 1.1])
    h.stone(p + V((0.02, 0.09, 0.155)), (0.07, 0.1, 0.05), rgb(0x8A6A40), "Crumb", None, 3, 0.05, 3)
    # A feather for a flag, a red pail and a spade.
    h.rod(p + Y * 0.41, p + Y * 0.68, 0.005, rgb(0xB98448), "Paint", n=5)
    flag = [[tuple(p + V((0.005 + 0.13 * u, 0.66 - 0.085 * v * (1 - 0.6 * u) - 0.02 * u, 0.02 * sin(5 * u)))) for v in (0, 0.5, 1)] for u in np.linspace(0, 1, 7)]
    h.grid("Cloth", flag, 0xC9432E)
    q = on(p.x + 0.46, p.z - 0.2, -0.012)
    lathe(h, "Gloss", q, [(0.085, 0), (0.09, 0.01), (0.115, 0.19), (0.122, 0.196), (0.115, 0.2), (0.107, 0.19), (0.085, 0.03), (0.001, 0.028)], rgb(0xC9432E), None, 24, [0.8, 1, 1, 1.1, 1.1, 0.7, 0.4, 0.4])
    h.tube([q + V((0.112 * cos(a), 0.19 - 0.1 * abs(sin(a)) * 0.2, 0.112 * sin(a))) + Y * -0.0 for a in np.linspace(0, pi, 12)], 0.005, rgb(0xCDD5DA), "Steel", 5)
    a = on(p.x - 0.4, p.z + 0.16, 0.02)
    b = a + V((-0.09, 0.34, -0.1))
    h.rod(a, b, 0.013, rgb(0xC98F52), "Oak", n=8)
    h.rod(b - X * 0.045, b + X * 0.045, 0.012, rgb(0xC98F52), "Oak", n=8)
    h.board(a - (b - a) * 0.42, a + (b - a) * 0.08, 0.12, 0.014, 0x5F8FA8, "Gloss", Z, 0.004, 2)


def net(h, a, b, high):
    """A brown net over a pole between two posts, with cork floats along its edge."""
    a, b = on(*a), on(*b)
    d = (b - a).normalized()
    out = V((-d.z, 0, d.x))
    long = (b - a).length
    for p, s in ((a, 1), (b, -1)):
        for w in (-1, 1):
            h.board(p + out * 0.34 * w - Y * 0.1, p + out * 0.03 * w + Y * (high + 0.12), 0.07, 0.06, vary(SILVER, 0.08), "Oak", d, 0.012, 3)
        h.pipe(p + Y * (high - 0.02), 0.06, 0.014, rgb(ROPE), "Cloth", Z.rotation_difference(d), 12, k=5)
    h.rod(a - d * 0.16 + Y * high, b + d * 0.16 + Y * high, 0.034, rgb(0xC9A974), "Oak", 0.03, 10)

    def at(u, v):
        """u runs along the pole, v from the hem in front, over the pole, to the hem behind."""
        s = v * 2 - 1
        fall = abs(s) ** 0.9
        swag = 0.09 * sin(u * 9) * fall + 0.05 * sin(u * 23 + 2) * fall
        drop = (0.78 + 0.12 * sin(u * 5.3 + (2 if s > 0 else 0))) * fall
        return a + d * (long * (0.05 + 0.9 * u) + 0.03 * sin(9 * v + 6 * u)) + Y * (high + 0.04 - drop * high * 0.93) + out * (np.sign(s) * (0.05 + 0.2 * fall) + swag)

    tone = 0x9A6B4B
    for i in range(25):
        u = i / 24
        h.tube([at(u, v) for v in np.linspace(0, 1, 23)], 0.0055, vary(tone, 0.12), "Cloth", 4)
    for j in range(19):
        v = j / 18
        h.tube([at(u, v) for u in np.linspace(0, 1, 25)], 0.0055 if 0 < j < 18 else 0.013, vary(tone, 0.12), "Cloth", 4)
    for i in range(9):
        p = at((i + 0.5) / 9, 0.0)
        h.turn("Paint", p - d * 0.045, [(0.02, 0), (0.044, 0.006), (0.047, 0.03), (0.047, 0.06), (0.044, 0.084), (0.02, 0.09)], vary((0xD98F4E, 0xE6C08A, 0xC9553A)[i % 3], 0.08), Z.rotation_difference(d), 14)


def pot(h, at, yaw, k=1.0, tip=0.0):
    """A crab pot of bent willow with a netted belly."""
    q = Q(Y, yaw) @ Q(Z, tip)
    p = lambda x, y, z: V(at) + q @ (V((x, y, z)) * k)
    for s in (-1, 1):
        h.board(p(-0.33, 0.02, 0.17 * s), p(0.33, 0.02, 0.17 * s), 0.05 * k, 0.035 * k, vary(SILVER, 0.1), "Oak", q @ Y, 0.008)
    for i in range(6):
        h.board(p(-0.29 + 0.116 * i, 0.045, -0.2), p(-0.29 + 0.116 * i, 0.045, 0.2), 0.05 * k, 0.018 * k, vary(SILVER, 0.12), "Oak", q @ Y, 0.005)
    for x in (-0.3, 0.0, 0.3):
        h.tube([p(x, 0.04 + 0.32 * sin(t) ** 0.8, 0.185 * cos(t)) for t in np.linspace(0.02, pi - 0.02, 17)], 0.0135 * k, vary(0xA98458, 0.08), "Oak", 7)
    for t in np.linspace(0.25, pi - 0.25, 9):
        h.tube([p(x, 0.04 + 0.318 * sin(t) ** 0.8 - 0.012 * abs(sin(pi * x / 0.3)), 0.183 * cos(t)) for x in np.linspace(-0.3, 0.3, 9)], 0.0042 * k, rgb(0x3F7F78), "Cloth", 4)
    for x in np.linspace(-0.26, 0.26, 10):
        h.tube([p(x, 0.04 + 0.314 * sin(t) ** 0.8, 0.181 * cos(t)) for t in np.linspace(0.05, pi - 0.05, 13)], 0.0042 * k, rgb(0x3F7F78), "Cloth", 4)
    h.pipe(p(0.3, 0.17, 0), 0.07 * k, 0.009 * k, rgb(ROPE), "Cloth", Z.rotation_difference(q @ X), 16, k=5)


def crate(h, at, size, yaw, tone):
    q = Q(Y, yaw)
    w, t, d = (s / 2 for s in size)
    p = lambda x, y, z: V(at) + q @ V((x, y, z))
    for s in (-1, 1):
        for i in range(3):
            y = 0.05 + (2 * t - 0.03) * (i + 0.5) / 3
            high = 2 * t / 3 - 0.022
            h.board(p(-w, y, d * s), p(w, y, d * s), 0.022, high, vary(tone, 0.1), "Oak", Y, 0.005, 2)
            h.board(p(w * s, y, -d + 0.012), p(w * s, y, d - 0.012), 0.022, high, vary(tone, 0.1), "Oak", Y, 0.005)
        for x in (-w + 0.035, w - 0.035):
            h.board(p(x, 0.03, (d - 0.03) * s), p(x, 2 * t + 0.03, (d - 0.03) * s), 0.04, 0.035, vary(tone, 0.1), "Oak", q @ X, 0.006)
    for i in range(4):
        z = -d + 2 * d * (i + 0.5) / 4
        h.board(p(-w + 0.01, 0.045, z), p(w - 0.01, 0.045, z), 2 * d / 4 - 0.012, 0.018, vary(tone, 0.12) * 0.8, "Oak", Y, 0.004)
    return p


def coil(h, at, r, loops, k=0.028):
    for i in range(loops):
        f = i / max(1, loops - 1)
        h.pipe(V(at) + V((0.02 * sin(i * 2.1), k * (0.9 + 1.55 * i), 0.02 * cos(i * 1.7))), r * (1 - 0.12 * f), k, vary(ROPE, 0.06), "Cloth", Z.rotation_difference(Y) @ Q(X, 0.05 * sin(i)), 30, k=7)
    p = V(at) + V((r * 0.9, k, 0))
    h.tube(arc([p, p + V((0.2, 0, 0.12)), p + V((0.42, 0, 0.02)), p + V((0.6, 0, 0.2))], 16), k, rgb(ROPE), "Cloth", 7)


def mooring(h):
    """An iron post at the head of the yard. The boat's chain is made fast to it."""
    p = on(7.8, -3.0)
    h.stone(p + Y * 0.02, (0.52, 0.16, 0.5), vary(0xCDBF9F, 0.04), "Stone", None, 5, 0.05, 5)
    lathe(h, "Steel", p + Y * 0.08, [(0.15, 0), (0.155, 0.03), (0.1, 0.07), (0.085, 0.26), (0.12, 0.32), (0.15, 0.36), (0.145, 0.41), (0.08, 0.45), (0.001, 0.46)], rgb(0x4A4B50), None, 22)
    h.pipe(p + V((0, 0.24, 0.02)), 0.098, 0.017, rgb(0x5E5F64), "Steel", Z.rotation_difference(V((0, 1, 0.12)).normalized()), 24, k=7)


def build():
    h = Make("Quay")
    yard(h)
    mooring(h)
    wall(h)
    shore(h)
    net(h, (4.62, 1.0), (5.28, 0.12), 0.95)
    r = np.random.default_rng(5)
    # Crates by the wall: one with silver fish of painted wood, one with glass floats.
    a = on(5.42, -0.62, -0.02)
    p = crate(h, a, (0.72, 0.36, 0.5), 1.35, 0xC29A63)
    for i in range(11):
        c = p(r.uniform(-0.26, 0.26), 0.3 + 0.05 * r.random(), r.uniform(-0.16, 0.16))
        d = V((r.normal(), 0.12 * r.normal(), r.normal())).normalized()
        q = X.rotation_difference(d)
        h.ball(c, (0.15, 0.038, 0.05), vary(0xB9CBD6, 0.12), "Gloss", q, 12, 7)
        tail = c + d * 0.15
        side = d.cross(Y).normalized()
        for s in (-1, 1):
            h.board(tail - d * 0.015, tail + d * 0.055 + side * 0.035 * s, 0.03, 0.008, vary(0x8FA8B8, 0.1), "Paint", Y, 0.003)
    p = crate(h, on(4.98, -1.22, -0.04), (0.6, 0.34, 0.46), -0.25, 0xB58A56)
    for i, (x, z, k) in enumerate(((-0.13, -0.06, 0.135), (0.13, -0.05, 0.125), (0.0, 0.1, 0.13))):
        h.ball(p(x, 0.32 + 0.03 * i, z), (k, k, k), rgb((0x2F8F86, 0x3F9F8C, 0xC9553A)[i]), "Gloss", n=22, k=14)
    pot(h, on(5.75, -0.05, -0.02), 0.5)
    pot(h, on(9.5, -3.56), -0.15)
    pot(h, on(9.52, -3.57, 0.345), 0.25, 0.92)
    coil(h, on(9.02, -0.5), 0.23, 5)
    h.finish()
