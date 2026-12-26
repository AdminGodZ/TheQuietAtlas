"""The hummingbird. Every small feather on it is laid by hand, from the tail to the bill."""

from math import cos, pi, sin, tau
from random import Random
from studio import V, Q, Model, tint
from flora import facing
from petals import curve, lance, mixed, oval, shaded, sheet

GEM, SATIN, DOWN = "BirdGem", "BirdSatin", "BirdDown"
JADE, TEAL, GOLDEN, ROSE, IVORY, DUSK = 0x2FA88C, 0x1F7F9C, 0xC9B45A, 0xE03A78, 0xFBEFE6, 0x4B3950


LINE = [(0, -0.062, -0.165), (0, -0.046, -0.1), (0, -0.02, -0.03), (0, 0.022, 0.038), (0, 0.07, 0.082), (0, 0.104, 0.118), (0, 0.112, 0.152), (0, 0.111, 0.171)]


def spine(t):
    """From the root of the tail at 0 to the bill at 1. z looks ahead."""
    global path
    if not path:
        from sculpt import curve as smooth

        path = [V(p) for p in smooth(LINE, 121)]
    x = max(0, min(1, t)) * 120
    i = min(119, int(x))
    return path[i].lerp(path[i + 1], x - i)


path = []


def girth(t):
    rows = ((0, 0.014), (0.14, 0.031), (0.34, 0.054), (0.5, 0.0575), (0.64, 0.045), (0.735, 0.0385), (0.85, 0.0445), (0.94, 0.036), (1.0, 0.011))
    for (a, r), (b, q) in zip(rows, rows[1:]):
        if t <= b:
            f = (t - a) / (b - a)
            f = f * f * (3 - 2 * f)
            return r + (q - r) * f
    return rows[-1][1]


def skin(t, a):
    """A point on the body and the way out of it. a = 0 is the back."""
    e = 0.01
    p = spine(t)
    way = (spine(min(1, t + e)) - spine(max(0, t - e))).normalized()
    side = V((1, 0, 0))
    up = way.cross(side).normalized() * 1.0
    if up.y < 0:
        up = -up
    out = up * cos(a) + side * sin(a)
    return p + out * girth(t), out, way


def coat(t, a):
    """Jade above, a rose throat, an ivory collar and a dusky belly."""
    front = 0.5 - 0.5 * cos(a)
    back = shaded([(0, 0x3E8C86), (0.35, JADE), (0.62, 0x5FB86E), (0.8, GOLDEN), (0.92, JADE), (1, TEAL)], t)
    if t > 0.69:
        belly = mixed(ROSE, 0xF58A5C, max(0, t - 0.88) * 7)
    else:
        belly = shaded([(0, IVORY), (0.2, 0xE9DAD2), (0.45, 0xD2BFC0), (0.6, IVORY), (0.7, 0xFFFFFF)], t)
    return mixed(back, belly, min(1, max(0, front * 2.6 - 0.95)))


def build():
    r = Random(17)
    h = Model("BirdBody")
    n, k = 26, 20
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        for i in range(k):
            a = tau * i / k
            p, out, _ = skin(t, a)
            vs.append(p - out * 0.004)
            tones.append(mixed(coat(t, a), 0x1D1420, 0.45))
            if j:
                b, d = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((b, d, d + k, b + k))
    h.part(DOWN, vs, fs, colors=tones, smooth=True)
    # Small and tight on the head, long and loose below. No two lie quite alike.
    # Each row starts somewhere else and wanders, so that they never line up.
    rows = 58
    for j in range(rows):
        t0 = 0.015 + 0.965 * (j / (rows - 1)) ** 0.94
        start = r.uniform(0, tau)
        mean = 0.0235 - 0.0135 * t0**0.8
        count = max(7, round(tau * girth(t0) / (mean * 0.5)))
        for i in range(count):
            a = start + tau * (i + r.uniform(-0.3, 0.3)) / count
            t = max(0.0, min(0.985, t0 + r.uniform(-0.55, 0.55) / rows + 0.006 * sin(a * 3 + j)))
            p, out, way = skin(t, a)
            front = 0.5 - 0.5 * cos(a)
            throat = t > 0.69 and front > 0.36
            low = max(0, min(1, (front - 0.4) * 3)) * (not throat)
            size = mean * (1 + 0.45 * low) * r.uniform(0.78, 1.28)
            shade = coat(t, a)
            tone = mixed(shade, 0xFFFFFF, r.uniform(0, 0.16)) if r.random() < 0.7 else mixed(shade, 0x1D1420, r.uniform(0, 0.2))
            # They lie back along the body, each over the root of the next, and stray a little.
            stray = Q(out, r.gauss(0, 0.13 + 0.08 * low))
            turn = stray @ facing(out, -way) @ Q((1, 0, 0), -0.1 - r.uniform(0, 0.1) * (1 - low))
            root = 0.34 if throat else 0.4 - 0.32 * low
            slim = 0.42 if not low else 0.42 - 0.12 * low
            sheet(
                h, GEM if throat else DOWN if low > 0.35 else SATIN, p + way * size * 0.42 + out * r.uniform(-0.0006, 0.0008), turn, size, size * slim,
                outline=lambda u: oval(u, 0.55, 0.45, 0.5 + 0.35 * low), bend=0.14, cup=-0.38, crowd=2.0, tip=-0.12 * (1 - low),
                paint=lambda u, x: mixed(mixed(tone, 0x120A18, root * max(0, 0.45 - u) * 2.2), 0xFFFFFF, (0.08 + 0.1 * low) * u), n=4 if low > 0.35 else 5, k=3,
            )
    # Bill, eyes and a white fleck behind each.
    tip, _, way = skin(1.0, 0)
    tip = spine(1.0) - way * 0.006
    ahead = V((0, -0.06, 1)).normalized()
    pts = curve(tip, tip + ahead * 0.05 + V((0, 0.003, 0)), tip + ahead * 0.11 + V((0, 0.001, 0)), tip + ahead * 0.165 + V((0, -0.012, 0)), 12)
    h.tube(pts, [0.0068 * (1 - 0.82 * (j / 12) ** 0.7) + 0.0004 for j in range(13)], 0x2A1B2B, "StemGreen", 9)
    for s in (-1, 1):
        p, out, _ = skin(0.87, s * 1.42)
        h.ball(p - out * 0.001, (0.0115, 0.0115, 0.0115), 0x0B0510, "FloraWax", None, 16, 11)
        h.pipe(p - out * 0.0005, 0.0112, 0.0016, 0x3A5F63, DOWN, V((0, 0, 1)).rotation_difference(out), n=18, k=5)
        h.ball(p + out * 0.0092 + V((s * 0.001, 0.006, 0.003)), (0.0026,) * 3, 0xFFFFFF, "StemStar", None, 8, 5)
        q, out, way = skin(0.812, s * 1.5)
        for k_ in range(3):
            sheet(h, DOWN, q + V((0, 0.0042 * k_ - 0.004, 0)) + out * 0.003, facing(out, -way), 0.0135 - 0.002 * abs(k_ - 1), 0.0032, outline=lambda u: lance(u, 0.4, 0.4), colour=0xE6D8D6, n=3, k=3)
    # Feet that fold round the handles of the scissors.
    for s in (-1, 1):
        a = V((s * 0.02, -0.055, -0.012))
        b = V((s * 0.026, -0.094, 0.008))
        h.tube([a, a.lerp(b, 0.5), b], [0.004, 0.003, 0.003], 0x5B3A46, DOWN, 6)
        for x, z in ((-0.008, 0.012), (0, 0.016), (0.008, 0.012), (0, -0.01)):
            h.tube([b, b + V((x, -0.006, z)), b + V((x * 1.1, -0.016, z * 0.9))], [0.0026, 0.0024, 0.001], 0x5B3A46, DOWN, 5)
    h.finish()

    h = Model("BirdTail")
    for i in range(10):
        f = (i - 4.5) / 4.5
        long = 0.135 + 0.055 * abs(f) ** 1.5
        turn = Q((1, 0, 0), -pi / 2 - 0.1 + 0.05 * abs(f)) @ Q((0, 0, 1), -f * 0.62) @ Q((0, 1, 0), 0.12 * f)
        sheet(h, SATIN, (f * 0.012, 0.0014 * (5 - abs(f) * 5), 0), turn, long, 0.0145, outline=lambda u: 0.5 + 0.5 * min(1, u * 2.2) if u < 0.88 else max(0.05, 1 - ((u - 0.88) / 0.12) ** 2), bend=0.22, cup=0.15, paint=lambda u, x: mixed(shaded([(0, JADE), (0.55, TEAL), (0.82, DUSK), (0.92, 0x2A1430), (1, IVORY)], u), 0xF7E9D8, 0.7 * max(0, 1 - abs(x) * 9)), n=9, k=5)
    h.finish()

    # A wing, spread, with its joint at the origin. x is out, y the way it faces.
    h = Model("BirdWing")
    arm = curve((0, 0, 0), (0.03, 0.008, 0.014), (0.055, 0.008, 0.012), (0.085, 0.002, 0.0), 8)
    h.tube(arm, [0.0055, 0.0055, 0.0052, 0.005, 0.0046, 0.004, 0.0036, 0.003, 0.002], 0x1B5C5A, DOWN, 8)
    for i in range(16):
        f = i / 15
        base = arm[0].lerp(arm[-1], 0.15 + 0.85 * f ** 0.8)
        # From the short ones by the body to the long blade at the tip.
        a = -1.36 + 1.42 * f**1.15
        long = 0.09 + 0.145 * f**1.25
        way = V((cos(a) if a > -pi / 2 else 0.0, 0, sin(a)))
        turn = facing((0, 1, 0), way) @ Q((0, 1, 0), 0.09)
        sheet(h, "BirdVane", base + V((0, 0.0009 * i, 0)), turn, long, 0.0135 + 0.003 * (1 - f), outline=lambda u: (0.55 + 0.45 * min(1, u * 3)) if u < 0.7 else max(0.04, 1 - ((u - 0.7) / 0.3) ** 2.2), bend=0.16, cup=-0.12, paint=lambda u, x: mixed(shaded([(0, 0x2B8C86), (0.22, 0x6F9FA8), (0.5, 0xB79CBE), (0.85, 0xF0CFDA), (1, 0xFFF0EA)], u + 0.12 * x), 0xFFF6EE, 0.7 * max(0, 1 - abs(x + 0.35) * 9)), n=9, k=5)
    for row in range(5):
        for i in range(13):
            f = (i + 0.5 * (row % 2)) / 13
            j = f * 8
            c = arm[min(7, int(j))].lerp(arm[min(8, int(j) + 1)], j - int(j))
            p = c + V((0, 0.0105 - 0.0021 * abs(row - 1), 0.009 - 0.009 * row))
            a = -1.3 + 1.1 * f + r.gauss(0, 0.07)
            sheet(h, SATIN, p, facing((0, 1, 0.2), (cos(a), 0, sin(a))), 0.021 + 0.0055 * row, 0.0072, outline=lambda u: oval(u, 0.5, 0.55, 0.55), bend=0.1, cup=-0.3, paint=lambda u, x: mixed(shaded([(0, 0x1B5C5A), (0.6, JADE), (1, 0x9ED8B0)], u), GOLDEN, 0.3 * (row == 0)), n=4, k=3)
    # The same feathers line it from below, so that no bone shows.
    for row in range(4):
        for i in range(12):
            f = (i + 0.5 * (row % 2)) / 12
            j = f * 8
            c = arm[min(7, int(j))].lerp(arm[min(8, int(j) + 1)], j - int(j))
            a = -1.3 + 1.1 * f + r.gauss(0, 0.07)
            sheet(h, SATIN, c + V((0, -0.0072 + 0.0012 * row, 0.007 - 0.009 * row)), facing((0, -1, 0.3), (cos(a), 0, sin(a))), 0.02 + 0.005 * row, 0.0072, outline=lambda u: oval(u, 0.5, 0.55, 0.55), bend=0.1, cup=-0.3, paint=lambda u, x: mixed(shaded([(0, 0x2A6F78), (0.6, 0x67B7A6), (1, 0xD8E9CE)], u), IVORY, 0.25), n=4, k=3)
    h.finish()


NAMES = ("BirdBody", "BirdTail", "BirdWing")


def extras(surface):
    surface(GEM, 0xFFFFFF, 0.35, 0.34)
    surface(SATIN, 0xFFFFFF, 0.1, 0.5)
    surface(DOWN, 0xFFFFFF, 0.0, 0.7)
    surface("BirdVane", 0xFFFFFF, 0.0, 0.5)
