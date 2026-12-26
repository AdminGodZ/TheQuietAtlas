"""All that has taken over the house: orchids, pitcher plants, lilies, ferns and vines.
Every plant is one unit with its foot at the origin. The garden copies and turns them.
"""

from math import atan2, cos, pi, sin, sqrt, tau
from random import Random
from studio import V, Q, Model, bez, tint
from petals import around, curve, lance, mixed, oval, shaded, sheet, stalk

PETAL, LEAF, WAX, BARK, SILVER = "FloraPetal", "FloraLeaf", "FloraWax", "FloraBark", "StemStar"
UP = Q((1, 0, 0), -pi / 2)


def facing(way, up=(0, 1, 0)):
    """A turn whose z looks along "way" with y as near to "up" as it can be."""
    z = V(way).normalized()
    x = V(up).cross(z)
    x = x.normalized() if x.length > 1e-4 else V((1, 0, 0))
    y = z.cross(x)
    from studio import M

    return M(((x.x, y.x, z.x), (x.y, y.y, z.y), (x.z, y.z, z.z))).to_quaternion()


def veined(stops, line, fans=5, amount=0.35, fade=1.0):
    """Colour from claw to tip with fine veins that spread out from the claw."""

    def paint(t, x):
        tone = shaded(stops, t)
        v = max(0, cos(x * fans * pi)) ** 5
        return mixed(tone, line, amount * v * max(0, 1 - fade * t))

    return paint


# Flowers look along the z of their turn.
def moth(h, at, turn, size, tones, seed=0):
    r = Random(seed)
    face, edge, lip = tones
    paint = veined([(0, lip), (0.14, edge), (0.45, face), (1, 0xFFFDFB)], edge, 5, 0.5, 0.8)
    for a in (0, 2.2, -2.2):
        sheet(h, PETAL, at, around(turn, a, 1.42 + r.uniform(-0.12, 0.1)), size * 0.5, size * 0.17, outline=lambda t: oval(t, 0.2, 0.55, 0.6), bend=0.35, cup=-0.35, paint=paint, n=9, k=6, seed=seed)
    for s in (-1, 1):
        sheet(h, PETAL, V(at) + turn @ V((0, 0, size * 0.02)), around(turn, s * (1.36 + r.uniform(-0.05, 0.05)), 1.34), size * 0.52, size * 0.33, outline=lambda t: oval(t, 0.1, 0.55, 0.5), bend=0.3, cup=-0.2, ruffle=0.05, waves=1.5, paint=paint, n=11, k=8, seed=seed + s)
    c = V(at) + turn @ V((0, 0, size * 0.05))
    for s in (-1, 1):
        sheet(h, PETAL, c, around(turn, s * 1.9, 0.55), size * 0.17, size * 0.075, outline=lambda t: oval(t, 0.3, 0.5, 0.6), bend=-0.7, cup=0.5, colour=lip, n=4, k=4)
    sheet(h, PETAL, c, around(turn, pi, 0.75), size * 0.24, size * 0.07, outline=lambda t: 0.35 + 0.65 * abs(sin(t * 5.2)) * (1 - t * 0.4), bend=-0.9, cup=0.4, paint=lambda t, x: mixed(lip, 0xF2C15A, max(0, 1 - t * 3)), n=6, k=4)
    h.ball(c + turn @ V((0, size * 0.02, size * 0.05)), (size * 0.035, size * 0.035, size * 0.06), 0xFFF3F0, PETAL, turn, 8, 5)


def cattleya(h, at, turn, size, seed=0):
    paint = veined([(0, 0xF6C9D8), (0.4, 0xF29CBE), (1, 0xE777A6)], 0xC64B85, 6, 0.4, 0.4)
    for a in (0, 2.15, -2.15):
        sheet(h, PETAL, at, around(turn, a, 1.35), size * 0.56, size * 0.11, outline=lambda t: lance(t, 0.5, 0.4), bend=0.4, cup=-0.4, paint=paint, n=9, k=5)
    for s in (-1, 1):
        sheet(h, PETAL, at, around(turn, s * 1.2, 1.3), size * 0.55, size * 0.27, outline=lambda t: oval(t, 0.14, 0.6, 0.5), bend=0.45, ruffle=0.2, waves=3.5, paint=paint, n=17, k=11, seed=seed + s)
    c = V(at) + turn @ V((0, 0, size * 0.03))
    throat = lambda t, x: shaded([(0, 0xF9D9A0), (0.35, 0xF0A93A), (0.55, 0x9C1248), (0.86, 0x7A0C3C), (1, 0xF3A9C8)], t + 0.05 * abs(x))
    for k in range(5):
        a = pi + (k - 2) * 0.72
        sheet(h, PETAL, c, around(turn, a, 0.42 + 0.1 * (k == 2)), size * (0.44 if k == 2 else 0.38), size * 0.13, outline=lambda t: oval(t, 0.5, 0.75, 0.45), bend=-0.95, cup=0.45, ruffle=0.22, waves=2.5, paint=throat, n=10, k=7, seed=k)
    h.ball(c + turn @ V((0, size * 0.03, size * 0.09)), (size * 0.03, size * 0.03, size * 0.08), 0xFCE3EA, PETAL, turn, 8, 5)


def slipper(h, at, turn, size, seed=0):
    stripe = lambda t, x: mixed(shaded([(0, 0x6E1431), (0.3, 0xE9C9BF), (0.9, 0xFFF6EC), (1, 0xFFFFFF)], t), 0x7A1738, 0.85 * max(0, cos(x * 13)) ** 3 * (1 - t) ** 0.6)
    sheet(h, PETAL, at, around(turn, 0, 1.2), size * 0.5, size * 0.27, outline=lambda t: oval(t, 0.3, 0.55, 0.6), bend=-0.5, cup=0.3, paint=stripe, n=11, k=15)
    sheet(h, PETAL, at, around(turn, pi, 1.25), size * 0.34, size * 0.13, outline=lambda t: oval(t, 0.3, 0.5, 0.7), cup=0.2, paint=stripe, n=6, k=7)
    spotted = lambda t, x: mixed(shaded([(0, 0x8C2745), (0.5, 0xC98B7D), (1, 0xA23458)], t), 0x4A0C24, 0.8 * max(0, sin(t * 40) * cos(x * 5)) ** 2)
    for s in (-1, 1):
        sheet(h, PETAL, at, around(turn, s * 1.95, 1.15), size * 0.72, size * 0.062, outline=lambda t: lance(t, 0.7, 0.3), bend=0.3, ruffle=0.3, waves=3, twist=s * 2.6, paint=spotted, n=18, k=4)
    # The shoe itself: a glossy pouch with a rolled lip.
    c = V(at) + turn @ V((0, -size * 0.06, size * 0.05))
    n, k = 11, 18
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        r = size * (0.03 + 0.105 * sin(pi * min(1, t * 0.86 + 0.13)) ** 0.7) if t < 0.93 else size * 0.118
        q = Q((1, 0, 0), 0.5 + 0.75 * (1 - t))
        o = V((0, -size * 0.34 * (1 - t), size * 0.13 * sin(pi * (1 - t) * 0.7)))
        for i in range(k):
            a = tau * i / k
            vs.append(c + turn @ (o + q @ V((r * cos(a), 0, r * 0.86 * sin(a)))))
            tones.append(mixed(shaded([(0, 0xB06A3C), (0.4, 0x8E2440), (0.8, 0xB4415A), (1, 0xF0C9A8)], t), 0x5A0F28, 0.35 * max(0, cos(a * 7)) ** 2))
            if j:
                b, d = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((b, b + k, d + k, d))
    fs.append(tuple(range(k)))
    h.part(WAX, vs, fs, colors=tones, smooth=True)
    h.ball(V(at) + turn @ V((0, 0, size * 0.05)), (size * 0.045, size * 0.04, size * 0.025), 0xF2D9A6, WAX, turn, 9, 6)


def strap(h, at, yaw, length, width, colour=(0x4E5455, 0x97A39A), rise=0.9, bend=1.5, seed=0):
    """A fleshy leaf that rises, arches over and shows its keel."""
    r = Random(seed)
    turn = Q((0, 1, 0), yaw) @ Q((1, 0, 0), pi / 2 - rise)
    dark, light = colour

    def paint(t, x):
        rib = max(0, 1 - abs(x) * 9)
        tone = mixed(dark, light, 0.25 + 0.5 * t + 0.25 * cos(x * 3 + t * 9))
        return mixed(tone, 0xE0A9A4, 0.5 * rib + 0.35 * max(0, abs(x) - 0.86) * 7)

    sheet(h, LEAF, at, turn, length, width, outline=lambda t: oval(t, 0.55, 0.45, 0.62), bend=-bend, cup=0.18, fold=0.22, paint=paint, n=10, k=7, twist=r.uniform(-0.3, 0.3))


def spray(name, tones, seed):
    """An arching stem of moth orchids over a rosette of leaves."""
    h = Model(name)
    r = Random(seed)
    for k in range(5):
        strap(h, (0, 0.01, 0), k * 2.4 + r.uniform(-0.3, 0.3), r.uniform(0.32, 0.46), r.uniform(0.055, 0.075), rise=r.uniform(0.5, 1.0), bend=1.3, seed=k)
    for s in range(2):
        a = seed + s * 1.9
        d = V((sin(a), 0, cos(a)))
        tall = 0.98 - 0.22 * s
        a0, b0, c0, d0 = V((0, 0, 0)), V((0, tall * 0.55, 0)) + d * 0.03, V((0, tall * 1.18, 0)) + d * 0.22, V((0, tall * 0.72, 0)) + d * (0.72 - 0.12 * s)
        stalk(h, LEAF, curve(a0, b0, c0, d0, 18), 0.011, 0.005, 0x6B3340, 6)
        flowers = 7 - s
        for k in range(flowers + 3):
            t = 0.42 + 0.58 * k / (flowers + 2)
            p = bez(a0, b0, c0, d0, t)
            side = V((d.z, 0, -d.x)) * (1 if k % 2 else -1)
            if k < flowers:
                size = 0.215 * (1 - 0.045 * k)
                way = d * 0.72 + side * 0.62 + V((0, 0.02 - 0.03 * k, 0))
                e = p + side * 0.05 + d * 0.03 - V((0, 0.03, 0))
                stalk(h, LEAF, [p, p.lerp(e, 0.6) + V((0, 0.012, 0)), e], 0.004, 0.004, 0xC78E98, 4)
                moth(h, e, facing(way) @ Q((0, 0, 1), r.uniform(-0.15, 0.15)), size, tones, seed * 9 + k + s * 40)
            else:
                e = p + side * 0.022 - V((0, 0.025, 0))
                h.ball(e, (0.014, 0.019, 0.014), 0xF0B4C2, PETAL, None, 8, 6)
    return h.finish()


def roots():
    """What an orchid holds on to the iron with."""
    h = Model("AirRoots")
    r = Random(12)
    for k in range(9):
        a = r.uniform(0, tau)
        d = V((cos(a), 0, sin(a)))
        stalk(h, SILVER, curve((0, 0.03, 0), d * 0.1 + V((0, 0.08, 0)), d * 0.17 + V((0, -0.02, 0)), d * r.uniform(0.1, 0.24) - V((0, r.uniform(0.12, 0.34), 0)), 9), 0.009, 0.004, 0xBFB6C2, 5)
    return h.finish()


def bouquet(name, kind, seed, count, size, tall):
    """A pseudobulb plant with a few very large flowers."""
    h = Model(name)
    r = Random(seed)
    for k in range(6):
        a = k * 2.4 + r.uniform(-0.3, 0.3)
        d = V((sin(a), 0, cos(a))) * r.uniform(0.03, 0.1)
        if kind is cattleya:
            h.turn(LEAF, d, [(0.012, 0), (0.024, 0.05), (0.027, 0.13), (0.013, 0.2), (0.01, 0.215)], mixed(0x6E7F78, 0xA9B5A4, r.random()), UP, 9)
            strap(h, d + V((0, 0.2, 0)), a, r.uniform(0.24, 0.36), 0.04, (0x55635F, 0xA3B0A2), rise=1.15, bend=0.6, seed=k)
        else:
            strap(h, d * 0.4, a, r.uniform(0.26, 0.4), 0.036, (0x4A2B36, 0xA79AA6), rise=0.72, bend=1.0, seed=k)
    for k in range(count):
        a = k * tau / count + r.uniform(-0.4, 0.4)
        d = V((sin(a), 0, cos(a)))
        top = V((0, tall * r.uniform(0.75, 1.08), 0)) + d * r.uniform(0.1, 0.2)
        stalk(h, LEAF, curve(d * 0.03 + V((0, 0.1, 0)), d * 0.04 + V((0, tall * 0.5, 0)), top - V((0, 0.1, 0)), top, 8), 0.008, 0.006, 0x7C4A4C, 5)
        kind(h, top, facing(d + V((0, 0.12, 0))), size * r.uniform(0.88, 1.08), seed * 7 + k)
    return h.finish()


def pitcher(h, at, turn, size, seed=0):
    """A hanging jug with a ribbed collar and a lid. y of the turn is up."""
    r = Random(seed)
    n, k = 20, 26
    vs, fs, tones = [], [], []
    rows = [(0.02, 0.0), (0.09, 0.03), (0.15, 0.1), (0.18, 0.22), (0.175, 0.36), (0.145, 0.52), (0.135, 0.66), (0.15, 0.8), (0.165, 0.88)]
    from sculpt import curve as smooth

    line = smooth([(a, b, 0) for a, b in rows], n + 1)
    spots = [(r.uniform(0, tau), r.uniform(0.15, 0.95), r.uniform(0.05, 0.14)) for _ in range(34)]

    def body(p):
        return V(at) + turn @ (V(p) * size)

    for j, (rad, y, _) in enumerate(line):
        lean = 0.16 * (1 - y) ** 2
        for i in range(k):
            a = tau * i / k
            slope = 0.13 * max(0, (y - 0.7) / 0.18) * -sin(a)
            wing = 0.022 * (max(0, sin(a)) ** 14) * sin(pi * min(1, y))
            vs.append(body((rad * cos(a), y + slope * 0.6, (rad + wing) * sin(a) - lean)))
            t = y / 0.88
            tone = shaded([(0, 0xC98A62), (0.3, 0xE7B79B), (0.65, 0xF0C7BB), (0.9, 0xC25C6A), (1, 0x8E1F3B)], t)
            hit = max((max(0, 1 - sqrt((((a - s + pi) % tau - pi) / (w * 5)) ** 2 + ((t - q) / w) ** 2)) for s, q, w in spots), default=0)
            tones.append(mixed(tone, 0x74122E, min(1, hit * 2.4)))
            if j:
                b, d = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((b, b + k, d + k, d))
    h.part(WAX, vs, fs, colors=tones, smooth=True)
    # The collar: a glossy ring of fine ribs, tall at the back.
    m = 44
    ring = []
    for i in range(m + 1):
        a = tau * i / m
        ring.append(body((0.172 * cos(a), 0.88 - 0.078 * sin(a) + 0.09 * max(0, -sin(a)) ** 4, 0.172 * sin(a))))
    h.tube(ring, [size * (0.034 if i % 2 else 0.025) for i in range(m + 1)], 0x8A1534, WAX, 8, shape=lambda t, a, s: (s, mixed(0x6E0F2B, 0xD9566B, 0.5 + 0.5 * cos(a * 1 + 1))))
    sheet(h, WAX, body((0, 0.99, -0.16)), turn @ Q((1, 0, 0), 1.0), size * 0.42, size * 0.19, outline=lambda t: oval(t, 0.4, 0.5, 0.6), bend=-0.35, cup=-0.25, paint=lambda t, x: mixed(shaded([(0, 0xA83A50), (0.6, 0xE8A79A), (1, 0xB8465C)], t), 0x74122E, 0.6 * max(0, sin(x * 9 + 3 * sin(t * 13)) * cos(t * 17)) ** 2), n=8, k=9)


def nepenthes(name, seed):
    h = Model(name)
    r = Random(seed)
    for k in range(9):
        a = k * 2.4 + r.uniform(-0.2, 0.2)
        d = V((sin(a), 0, cos(a)))
        y = 0.1 + 0.05 * k
        long = r.uniform(0.4, 0.56)
        strap(h, V((0, y, 0)), a, long, 0.055, (0x5A3236, 0x9A7360), rise=r.uniform(0.55, 0.85), bend=1.15, seed=seed + k)
        if k % 3 != 2:
            # The leaf runs on as a tendril and lifts the jug at its end.
            tip = d * long * 0.88 + V((0, y + long * 0.24, 0))
            size = r.uniform(0.24, 0.36)
            low = tip + d * 0.12 - V((0, 0.24 + size * 0.7, 0))
            low.y = max(low.y, 0.05)
            stalk(h, LEAF, curve(tip, tip + d * 0.12, low + d * 0.13 - V((0, 0.03, 0)), low + d * 0.0, 11), 0.006, 0.009, 0xA85A55, 5)
            pitcher(h, low, facing(d), size, seed * 5 + k)
    stalk(h, LEAF, [V((0, 0, 0)), V((0, 0.6, 0.02))], 0.022, 0.012, 0x6B3A3C, 7)
    return h.finish()


def trumpets(name, seed):
    """White-topped trumpet pitchers, veined like stained glass."""
    h = Model(name)
    r = Random(seed)
    for k in range(9):
        a = k * 2.4 + r.uniform(-0.3, 0.3)
        d = V((sin(a), 0, cos(a)))
        tall = r.uniform(0.5, 0.98)
        wide = 0.062 * (0.72 + 0.35 * tall)
        foot = d * r.uniform(0.02, 0.14)
        n, m = 18, 20
        vs, fs, tones = [], [], []
        face = facing(d)
        for j in range(n + 1):
            t = j / n
            rad = 0.011 + (wide - 0.011) * t**1.7 + (0.014 if j == n else 0) + 0.006 * max(0, t - 0.93) * 14
            c = foot + d * 0.1 * tall * t * t + V((0, tall * t, 0))
            for i in range(m):
                q = tau * i / m
                y = 0.055 * max(0, (t - 0.85) / 0.15) * -sin(q)
                vs.append(c + face @ V((rad * cos(q), y, rad * sin(q))))
                net = max(max(0, cos(q * 6)) ** 6, 0.85 * max(0, cos(q * 6 + pi) * sin(t * 70 + q * 6)) ** 3)
                tone = shaded([(0, 0x5B2E33), (0.45, 0x9A7466), (0.68, 0xE9D2C4), (1, 0xFFFAF6)], t)
                tones.append(mixed(tone, 0x8F1338, 0.86 * net * min(1, max(0, t - 0.35) * 2.4)))
                if j:
                    b, e = (j - 1) * m + i, (j - 1) * m + (i + 1) % m
                    fs.append((b, b + m, e + m, e))
        h.part(PETAL, vs, fs, colors=tones, smooth=True)
        top = foot + d * 0.1 * tall + V((0, tall + 0.045, 0))
        hood = lambda t, x: mixed(shaded([(0, 0xF6DDD6), (1, 0xFFFFFF)], t), 0x9B1840, 0.8 * max(max(0, cos(x * 9)) ** 5, 0.7 * max(0, sin(t * 26 + x * x * 5)) ** 6) * (1 - 0.35 * t))
        sheet(h, PETAL, top - d * wide * 0.92, face @ Q((1, 0, 0), 0.25), wide * 2.6, wide * 1.45, outline=lambda t: oval(t, 0.42, 0.62, 0.55), bend=-1.15, cup=-0.25, ruffle=0.22, waves=2.5, paint=hood, n=11, k=13, seed=k)
    return h.finish()


def lily(name, tones, open_, seed):
    """A water lily. Whorls of pointed petals round a cup of gold."""
    h = Model(name)
    r = Random(seed)
    outer, face, heart = tones
    whorls = ((11, 0.24, 0.045, 1.0), (10, 0.225, 0.043, 0.72), (9, 0.19, 0.037, 0.48), (7, 0.15, 0.03, 0.28))
    for w, (count, length, width, lean) in enumerate(whorls):
        for i in range(count):
            a = tau * (i + 0.5 * (w % 2)) / count + r.uniform(-0.05, 0.05)
            turn = UP @ Q((0, 0, 1), a) @ Q((1, 0, 0), pi / 2 - (0.16 + 1.16 * lean * open_))
            paint = lambda t, x: mixed(shaded([(0, heart), (0.35, face), (0.85, face), (1, outer)], t), outer, 0.3 * abs(x) ** 3 + 0.18 * max(0, cos(x * 12)) ** 4)
            sheet(h, PETAL, (0.02 * sin(a), 0.03, 0.02 * cos(a)), turn, length * r.uniform(0.94, 1.05), width, outline=lambda t: lance(t, 0.45, 0.42), bend=-0.5, cup=0.75, paint=paint, n=7, k=5, seed=i)
    for i in range(34):
        a, q = i * 2.4, 0.012 + 0.0011 * i
        d = V((cos(a), 0, sin(a)))
        base = V((0, 0.045, 0)) + d * q
        tip = base + V((0, 0.05 - 0.0006 * i, 0)) + d * 0.012 * (1 + i * 0.03)
        h.tube([base, base.lerp(tip, 0.6) + d * 0.004, tip], [0.0032, 0.003, 0.0036], mixed(0xE79A2B, 0xF8D880, i / 34), PETAL, 4)
    return h.finish()


def victoria():
    """A giant pad one metre in radius with a raised rim. It bears a grown mantis."""
    h = Model("Victoria")
    k = 144
    rings = [(0.0, 0.0), (0.1, 0.002), (0.2, 0.004), (0.3, 0.006), (0.4, 0.006), (0.5, 0.006), (0.6, 0.007), (0.7, 0.008), (0.78, 0.009), (0.86, 0.011), (0.93, 0.016), (0.975, 0.034), (0.995, 0.066), (1.008, 0.105), (1.02, 0.112), (1.018, 0.09), (1.0, 0.03), (0.97, -0.01), (0.8, -0.03)]
    vs, fs, tones, uv = [], [], [], []
    for j, (r, y) in enumerate(rings):
        for i in range(k):
            a = tau * (i + 0.5) / k
            # Two small gaps in the rim let the rain run off.
            gap = max(0, 1 - min(abs(sin(a / 2 + 0.6)) * 22, 1)) + max(0, 1 - min(abs(cos(a / 2 + 0.6)) * 22, 1))
            wave = 1 + 0.012 * sin(a * 5) + 0.008 * sin(a * 11 + 1)
            quilt = 0.0065 * max(0, sin(a * 18)) * (0.2 < r < 0.95) * (y < 0.05) + 0.004 * sin(r * 40) * (0.2 < r < 0.9)
            q = r * wave * (1 - 0.09 * gap * (r > 0.9))
            vs.append((q * cos(a), max(y * (1 - 0.75 * gap), -0.03) + quilt * (j < 11), q * sin(a)))
            uv.append((q * cos(a), q * sin(a)))
            rib = max(0, cos(a * 18)) ** 8 + 0.6 * max(0, cos(a * 36)) ** 10 * (r > 0.5)
            if j < 12:
                tone = shaded([(0, 0xE8B7A6), (0.1, 0x7F6A5E), (0.5, 0x5D5450), (0.82, 0x6A4B4C), (0.95, 0x9C4358), (1, 0xC25670)], r)
                # Rings of quilting between the ribs, as if it were blown up from below.
                tone = mixed(tone, 0x8E8576, 0.5 * max(0, sin(a * 18)) * (0.5 + 0.5 * sin(r * 62)) * (0.15 < r < 0.95))
                tones.append(mixed(tone, 0xE6B3A2, 0.75 * rib * (1 - 0.45 * r)))
            else:
                tones.append(shaded([(0, 0xD8607C), (0.35, 0xF0A3AC), (0.7, 0xA02348), (1, 0x5A1130)], (j - 12) / 6))
            if j:
                b, d = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((b, b + k, d + k, d) if j > 1 else (b, b + k, d + k))
    h.part(LEAF, vs, fs, colors=tones, uv=uv, smooth=True)
    for i in range(90):
        a = i * 2.39996
        y = 0.02 + 0.075 * ((i * 0.618) % 1)
        p = V((1.012 * cos(a), y, 1.012 * sin(a)))
        h.rod(p, p + V((cos(a), -0.2, sin(a))) * 0.028, 0.0055, 0x7A1838, LEAF, 0.0008, 4)
    return h.finish()


def pad(name, seed, dark, light):
    """A small lily pad with its notch and a lifted, wine-red edge."""
    h = Model(name)
    r = Random(seed)
    k, n = 38, 7
    cut = 0.16
    blot = [(r.uniform(0, tau), r.uniform(0.25, 0.95), r.uniform(0.1, 0.22)) for _ in range(12)]
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        for i in range(k + 1):
            a = cut + (tau - 2 * cut) * i / k
            edge = 1 + 0.03 * sin(a * 3 + seed) + 0.02 * sin(a * 7)
            q = t * edge
            lift = 0.05 * t**6 * (0.5 + 0.7 * sin(a * 2 + seed)) + 0.012 * sin(a * 4) * t * t
            vs.append((q * cos(a), 0.012 + lift, q * sin(a)))
            vein = max(0, cos(a * 11)) ** 10 * (1 - 0.6 * t)
            stain = max((max(0, 1 - sqrt((((a - s + pi) % tau - pi) * t / w) ** 2 + ((t - p) / w) ** 2)) for s, p, w in blot))
            tone = mixed(mixed(dark, light, 0.3 + 0.6 * t), 0x4A1428, min(0.75, stain * 1.2))
            tones.append(mixed(mixed(tone, 0xE0A79C, 0.6 * vein), 0xB13A58, max(0, t - 0.82) * 4))
            if j and i:
                b = j * (k + 1) + i
                fs.append((b - 1, b, b - k - 1, b - k - 2) if j > 1 else (b - 1, b, b - k - 1))
    h.part(LEAF, vs, fs, colors=tones, smooth=True)
    return h.finish()


def fern(name, seed, count, length, tones, droop=1.5, pairs=27):
    h = Model(name)
    r = Random(seed)
    dark, light = tones
    for k in range(count):
        yaw = tau * k / count + r.uniform(-0.2, 0.2)
        d = V((sin(yaw), 0, cos(yaw)))
        side = V((d.z, 0, -d.x))
        long = length * r.uniform(0.82, 1.12)
        rise = r.uniform(0.75, 1.2)
        a0, b0, c0, d0 = V((0, 0, 0)), V((0, long * 0.5 * rise, 0)) + d * 0.1 * long, V((0, long * 0.82 * rise, 0)) + d * 0.5 * long, V((0, long * (0.82 * rise - 0.3 * droop), 0)) + d * long * 0.95
        stalk(h, LEAF, curve(a0, b0, c0, d0, 12), 0.008 * length**0.5, 0.002, 0x5A2B30, 4)
        for j in range(pairs):
            t = 0.16 + 0.83 * j / (pairs - 1)
            p = bez(a0, b0, c0, d0, t)
            way = (bez(a0, b0, c0, d0, min(1, t + 0.02)) - bez(a0, b0, c0, d0, t - 0.02)).normalized()
            over = side.cross(way).normalized()
            size = long * 0.23 * (sin(pi * min(1, (t - 0.1) * 1.02 + 0.09)) ** 0.75) + 0.012
            for s in (-1, 1):
                q = way * (0.3 + 0.35 * t) + side * s
                x = q.cross(over).normalized()
                from studio import M

                y = q.normalized()
                z = x.cross(y)
                m = M(((x.x, y.x, z.x), (x.y, y.y, z.y), (x.z, y.z, z.z))).to_quaternion()
                tone = mixed(dark, light, 0.25 + 0.55 * t + r.uniform(-0.1, 0.15))
                sheet(h, LEAF, p, m, size, size * 0.085, outline=lambda u: lance(u, 0.9, 0.12), bend=0.8, cup=0.3, paint=lambda u, x: mixed(tone, light, 0.4 * u + 0.25 * abs(x)), n=2, k=3)
    # New fronds, still rolled up like the head of a violin.
    for k in range(3):
        a = r.uniform(0, tau)
        d = V((sin(a), 0, cos(a)))
        tall = length * r.uniform(0.35, 0.5)
        pts = [V((0, tall * j / 8, 0)) + d * 0.05 * (j / 8) ** 2 for j in range(9)]
        c = pts[-1] + d * 0.05 * length
        for j in range(1, 22):
            q = pi - j * 0.5
            w = 0.05 * length * (1 - j / 23)
            pts.append(c + d * w * cos(q) + V((0, w * sin(q), 0)))
        h.tube(pts, [0.009 * length**0.5 * (1 - 0.6 * j / len(pts)) for j in range(len(pts))], 0xA45C50, LEAF, 5)
    return h.finish()


def heart(h, at, turn, size, paint, cup=0.12, n=6, k=26, lobes=0.0):
    """A heart-shaped leaf that hangs from its notch. y runs to the tip, z is the face."""
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        for i in range(k + 1):
            a = -pi + tau * i / k
            # Zero points to the tip, pi to the notch.
            r = 0.52 + 0.26 * cos(a) + 0.22 * max(0, cos(a)) ** 5 + 0.3 * (abs(a) / pi) ** 3 * sin(min(pi, abs(a) * 1.0)) ** 0.6 + lobes * 0.05 * cos(a * 9)
            r *= 0.86 if abs(abs(a) - pi) > 0.05 else 0.34
            x, y = r * sin(a) * t, r * cos(a) * t
            z = cup * (x * x * 2.2 - 0.9 * max(0, y) ** 2 - 0.5 * min(0, y) ** 2) + 0.02 * t * t * sin(a * 7)
            vs.append(V(at) + turn @ (V((x, y, z)) * size))
            tones.append(paint(t, a))
            if j and i:
                b = j * (k + 1) + i
                fs.append((b - 1, b, b - k - 1, b - k - 2) if j > 1 else (b - 1, b, b - k - 1))
    h.part(LEAF, vs, fs, colors=tones, smooth=True)


def caladium(name, seed, count, tones):
    h = Model(name)
    r = Random(seed)
    edge, field_, vein, spot = tones

    def paint(t, a):
        tone = shaded([(0, vein), (0.22, field_), (0.78, field_), (0.93, edge), (1, edge)], t)
        line = max(max(0, cos(a * 4.5)) ** 14, max(0, cos(a * 0.5)) ** 60)
        tone = mixed(tone, vein, 0.85 * line * (1 - 0.55 * t))
        return mixed(tone, spot, 0.6 * max(0, sin(a * 13 + t * 5) * sin(t * 17 + a * 3)) ** 3)

    for k in range(count):
        a = k * 2.4 + r.uniform(-0.3, 0.3)
        d = V((sin(a), 0, cos(a)))
        tall = r.uniform(0.28, 0.62)
        out = r.uniform(0.12, 0.3)
        top = V((0, tall, 0)) + d * out
        stalk(h, LEAF, curve((0, 0, 0), (0, tall * 0.55, 0), top - d * out * 0.3 + V((0, 0.03, 0)), top, 8), 0.007, 0.0045, 0x9C5A66, 5)
        heart(h, top, facing(V((0, 0.75, 0)) + d * 0.55, -d * 1.0 + V((0, 0.1, 0))) @ Q((0, 0, 1), pi + r.uniform(-0.25, 0.25)), r.uniform(0.2, 0.32), paint)
    return h.finish()


def ivy(name, seed, dark, light):
    """One leaf of the creeper, lying flat against what it climbs. z is its face."""
    from sculpt import curve as smooth

    h = Model(name)
    r = Random(seed)
    # Five lobes with soft bays between them, from one side of the stalk to the other.
    tips = [(-2.62, 0.3), (-2.2, 0.55), (-1.86, 0.7), (-1.5, 0.52), (-1.05, 0.84), (-0.86, 0.9), (-0.52, 0.6), (-0.13, 1.02), (0, 1.12)]
    tips += [(-a, l) for a, l in reversed(tips[:-1])]
    line = [(l * sin(a), l * cos(a), 0) for a, l in tips]
    edge = smooth(line, 27)
    vs, tones = [V((0, 0.02, 0.016))], [tint(mixed(light, 0xF0B0A0, 0.4))]
    wave = r.uniform(0, tau)
    # One ring half way out gives the leaf its bulge between the veins.
    for share in (0.52, 1.0):
        for i, (x, y, _) in enumerate(edge):
            l = (x * x + y * y) ** 0.5
            a = tau * i / len(edge)
            vein = max(0, cos(a * 5 + pi)) ** 4
            z = 0.004 - 0.02 * (l * share) ** 2 + (0.004 * sin(a * 3 + wave) if share == 1 else 0.0085 - 0.004 * vein)
            vs.append(V((0.075 * x * share, 0.02 + 0.078 * y * share, z)))
            tones.append(mixed(dark, light, (0.62 if share < 1 else 0.14) - 0.3 * (l > 0.8) * share + 0.35 * vein * (share < 1) + r.uniform(-0.06, 0.06)))
    m = len(edge)
    fs = [(0, i + 2, i + 1) for i in range(m - 1)]
    fs += [(1 + i, 2 + i, 2 + m + i, 1 + m + i) for i in range(m - 1)]
    h.part(LEAF, vs, fs, colors=tones, smooth=True)
    return h.finish()


def grass(name, seed, tones):
    h = Model(name)
    r = Random(seed)
    dark, light = tones
    for k in range(26):
        a = r.uniform(0, tau)
        long = r.uniform(0.35, 0.85)
        at = V((sin(a), 0, cos(a))) * r.uniform(0, 0.07)
        turn = Q((0, 1, 0), a) @ Q((1, 0, 0), r.uniform(0.08, 0.35))
        tone = mixed(dark, light, r.random())
        sheet(h, LEAF, at, turn, long, 0.0085, outline=lambda t: max(0.08, 1 - t**1.6), crowd=1, bend=-r.uniform(0.5, 1.7), fold=0.4, paint=lambda t, x: mixed(tone, 0xF3C9B8, 0.5 * t), n=7, k=3)
    return h.finish()


def cactus():
    """The queen of the night, in her bud. Flat stems spill over the rim of an urn."""
    h = Model("NightCactus")
    r = Random(8)
    for k in range(13):
        a = k * 2.4
        d = V((sin(a), 0, cos(a)))
        long = r.uniform(0.55, 1.0)
        turn = Q((0, 1, 0), a) @ Q((1, 0, 0), r.uniform(0.15, 0.55))
        notch = lambda t: (0.62 + 0.38 * abs(sin(t * 21))) * (1 - 0.6 * max(0, t - 0.8) * 5) * min(1, 0.35 + t * 6)
        sheet(h, LEAF, d * 0.05, turn, long, 0.045, outline=notch, crowd=1, bend=-r.uniform(1.4, 2.3), fold=0.22, paint=lambda t, x: mixed(mixed(0x5E4A4E, 0x8D7A72, t), 0xC46A72, 0.7 * abs(x) ** 6 + 0.5 * max(0, 1 - abs(x) * 8)), n=26, k=7)
    # These three carry the buds, each at its own place along the stem.
    places = []
    for a, at, size in ((0.25, 18, 0.62), (-0.95, 16, 0.52), (1.35, 20, 0.56)):
        d = V((sin(a), 0, cos(a)))
        turn = Q((0, 1, 0), a) @ Q((1, 0, 0), 0.3)
        rib = sheet(h, LEAF, d * 0.05, turn, 0.9, 0.05, outline=notch, crowd=1, bend=-1.9, fold=0.22, paint=lambda t, x: mixed(mixed(0x5E4A4E, 0x9D8478, t), 0xC46A72, 0.7 * abs(x) ** 6 + 0.5 * max(0, 1 - abs(x) * 8)), n=26, k=7)
        places.append((rib[at], a, size))
    h.finish()
    return places


def night(name, open_, places):
    """Its three flowers as they are all year, or as they are for one night."""
    h = Model(name)
    r = Random(3)
    for root, yaw, size in places:
        bloom(h, r, root, Q((0, 1, 0), yaw), size, open_)
    return h.finish()


def bloom(h, r, root, turn, size, open_):
    tube = [(0, 0, 0), (0, -0.06, 0.1), (0, -0.05, 0.22), (0, 0.03, 0.32)]
    pts = [root + turn @ (V(p) * size) for p in curve(*tube, 12)]
    h.tube(pts, [(0.013 + 0.02 * (j / 12) ** 2) * size for j in range(13)], 0xB4566A, WAX, 9)
    end = pts[-1]
    way = facing((pts[-1] - pts[-2]))
    for w, (count, length, width, lean, tones) in enumerate(
        ((14, 0.34, 0.014, 1.75, (0xB04A62, 0xE8A07E)), (13, 0.34, 0.036, 1.25, (0xF7D9C9, 0xFFFFFF)), (11, 0.31, 0.042, 0.95, (0xFFF3EA, 0xFFFFFF)), (9, 0.26, 0.04, 0.7, (0xFFF8F0, 0xFFFFFF)))
    ):
        for i in range(count):
            a = tau * (i + 0.5 * (w % 2)) / count
            # Shut, they lean out a little and close again at the tip, like the hands of a diver.
            shut = 1 - open_
            q = (0.05 + lean + (0.1 if w == 0 else 0)) * open_ + (0.36 if w == 0 else 0.3 - 0.04 * w) * shut
            sheet(h, PETAL, end, around(way, a, q), size * length * (1 - (0.62 if w == 0 else 0.3) * shut), size * width * (1 + (1.2 if w == 0 else 0.5) * shut), outline=lambda t: lance(t, 0.5, 0.45), bend=0.55 * open_ - (0.3 if w == 0 else 0.62 - 0.05 * w) * shut, cup=0.5, paint=lambda t, x: mixed(tones[0], tones[1], t * 1.4), n=8, k=5)
    for i in range(int(46 * (open_ > 0.3))):
        a = i * 2.4
        d = way @ V((cos(a) * 0.012 * i**0.5, sin(a) * 0.012 * i**0.5, 0.13 + 0.0012 * i)) * size
        h.tube([end, end + d * 0.6, end + d], [0.0018 * size, 0.0018 * size, 0.004 * size], 0xFBE7A8, PETAL, 4)


def palm():
    """The trunk of a tree fern that broke through the roof of the far hall."""
    h = Model("FernTrunk")
    r = Random(5)
    n, k = 40, 14
    pts = [bez((0, 0, 0), (0.1, 1.2, 0.02), (-0.18, 2.4, 0.1), (0.05, 3.5, 0.18), j / n) for j in range(n + 1)]
    vs, fs, tones = [], [], []
    for j, p in enumerate(pts):
        t = j / n
        rad = 0.15 - 0.045 * t + 0.05 * max(0, 0.12 - t) * 8
        for i in range(k):
            a = tau * i / k + j * 0.5
            q = rad * (1 + 0.16 * cos(i * 3 + j * 2.2) + r.uniform(-0.05, 0.05))
            vs.append(p + V((q * cos(a), 0, q * sin(a))))
            tones.append(mixed(0x3B2229, 0x8D6259, 0.4 + 0.4 * cos(i * 3 + j * 2.2) + r.uniform(-0.1, 0.2)))
            if j:
                b, d = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((b, b + k, d + k, d))
    h.part(BARK, vs, fs, colors=tones, smooth=True)
    for i in range(110):
        t = r.random()
        j = min(n, int(t * n))
        a = r.uniform(0, tau)
        p = pts[j] + V((cos(a), 0, sin(a))) * (0.14 - 0.04 * t)
        h.rod(p, p + V((cos(a) * 0.05, 0.09, sin(a) * 0.05)), 0.012, mixed(0x5A3436, 0xA0705F, r.random()), BARK, 0.003, 4)
    return h.finish()


def mound():
    """A bank of earth, one metre long, that the planting grows from."""
    h = Model("Bank")
    r = Random(6)
    n, k = 14, 12
    vs, fs = [], []
    for j in range(n + 1):
        for i in range(k + 1):
            x, z = 2 * j / n - 1, 2 * i / k - 1
            d = min(1, sqrt(x * x + z * z))
            y = 0.3 * (1 - d * d) ** 0.8 - 0.05 + 0.03 * sin(x * 7 + z * 3) * (1 - d) + 0.018 * sin(z * 13 - x * 9) * (1 - d)
            q = 1 / max(1, sqrt(x * x + z * z) / max(abs(x), abs(z), 1e-6)) if (x or z) else 1
            vs.append((x * q * 1.0, y, z * q * 0.62))
            if j and i:
                b = j * (k + 1) + i
                fs.append((b - k - 2, b - k - 1, b, b - 1))
    h.part("Earth", vs, fs, smooth=True)
    return h.finish()


NAMES = (
    "MothBlush", "MothIvory", "Cattleya", "Slipper", "Nepenthes", "Trumpets", "LilyBlush", "LilyWine", "LilyBud", "Victoria",
    "PadBronze", "PadPlum", "FernBronze", "FernSilver", "FernTree", "CaladiumIvory", "CaladiumWine", "IvyA", "IvyB", "GrassBronze",
    "AirRoots", "NightCactus", "NightBud", "NightFlower", "FernTrunk", "Bank",
)


def build():
    spray("MothBlush", (0xFBD3DC, 0xF29DB4, 0xA3123F), 2)
    spray("MothIvory", (0xFFF8F2, 0xFBE2DF, 0xC2375A), 5)
    bouquet("Cattleya", cattleya, 3, 3, 0.36, 0.62)
    bouquet("Slipper", slipper, 4, 4, 0.34, 0.6)
    nepenthes("Nepenthes", 6)
    trumpets("Trumpets", 7)
    lily("LilyBlush", (0xF08CA8, 0xFFE9EA, 0xF9D9A8), 1.0, 1)
    lily("LilyWine", (0x8E1238, 0xD8486E, 0xF6B58A), 0.8, 2)
    lily("LilyBud", (0xB0486A, 0xF7C4CE, 0xF9D9A8), 0.16, 3)
    victoria()
    pad("PadBronze", 1, 0x5C4340, 0x8C6A5C)
    pad("PadPlum", 4, 0x4A2B3C, 0x7E4C5C)
    fern("FernBronze", 11, 9, 0.72, (0x5B3230, 0xC08A66))
    fern("FernSilver", 14, 9, 0.7, (0x5F6E72, 0xCBD6CF))
    fern("FernTree", 12, 19, 1.9, (0x6A3E40, 0xC79A80), 1.25, 38)
    caladium("CaladiumIvory", 21, 8, (0x6F8A80, 0xFFF1EA, 0xC83A5E, 0xF6A9B4))
    caladium("CaladiumWine", 22, 9, (0xC9B7BE, 0x7A1E3C, 0xF08A9C, 0xE6CFD4))
    ivy("IvyA", 1, 0x5E1026, 0xB8405A)
    ivy("IvyB", 2, 0x54302E, 0xA8664E)
    grass("GrassBronze", 31, (0x7A4A3E, 0xD3A17E))
    roots()
    places = cactus()
    night("NightBud", 0.0, places)
    night("NightFlower", 1.0, places)
    palm()
    mound()


def extras(surface):
    surface(PETAL, 0xFFFFFF, 0.0, 0.5)
    surface(LEAF, 0xFFFFFF, 0.0, 0.45)
    surface(WAX, 0xFFFFFF, 0.0, 0.25)
    surface(BARK, 0xFFFFFF, 0.0, 0.9)
