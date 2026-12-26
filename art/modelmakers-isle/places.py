"""The places on the island: well, pump and lighthouse, and the clouds on their strings."""

from kit import *
from mathutils import Quaternion as Q
from land import ground1
from dock import boat, bridge, harbour, pier
from garden import garden, trees

OAK, DARK, SILVER, PALE = 0xB57B42, 0x6F452A, 0xB3A187, 0xD9B27A
STONE = [0xE2D6BF, 0xD6C8AC, 0xEBE1CD, 0xCDBF9F, 0xE0CFA9]
BRASS = 0xDDAA4C


def round_wall(h, at, r0, r1, y0, y1, courses, colours, m="Stone", inner=None, count=None, rough=0.05, bond=0.5, skip=None):
    """Courses of curved stones around a shaft that may taper."""
    x, z = at
    for j in range(courses):
        f0, f1 = j / courses, (j + 1) / courses
        ra, rb = r0 + (r1 - r0) * f0, r0 + (r1 - r0) * f1
        ya, yb = y0 + (y1 - y0) * f0, y0 + (y1 - y0) * f1
        n = count or max(7, round(tau * ra / bond))
        turn = random.random() * tau
        cuts = sorted(turn + tau * (i + random.uniform(-0.2, 0.2)) / n for i in range(n))
        for a, b in zip(cuts, cuts[1:] + [cuts[0] + tau]):
            if skip and skip((a + b) / 2, (ya + yb) / 2):
                continue
            tone = vary(random.choice(colours), 0.08)
            gap = 0.011 / ra
            bulge = rough * random.uniform(0.5, 1.2)
            pts, shade = [], []
            nu = max(4, round((b - a) * ra / 0.16))
            for v, dv in ((0.0, 0.0), (0.12, 0.7), (0.5, 1.0), (0.88, 0.75), (1.0, 0.0)):
                row, tones = [], []
                for i in range(nu + 1):
                    u = i / nu
                    t = a + gap + (b - a - 2 * gap) * u
                    e = min(1, 8 * min(u, 1 - u) + 0.12)
                    r = ra + (rb - ra) * v + bulge * dv * e
                    row.append((x + r * cos(t), ya + 0.008 + (yb - ya - 0.016) * v, z + r * sin(t)))
                    tones.append([0.72 + 0.3 * dv * e] * 3)
                pts.append(row)
                shade.append(tones)
            h.grid(m, pts, tone, shade, flip=True)


def well():
    w = layout["well"]
    x, y, z = w["at"]
    r = w["radius"]
    h = Make("Well")
    round_wall(h, (x, z), r + 0.02, r - 0.02, y - 0.25, y + 0.72, 3, STONE, bond=0.52)
    lathe(h, "Stone", (x, 0, z), [(r - 0.02, y - 0.3), (r - 0.03, y + 0.74), (r - 0.22, y + 0.74), (r - 0.24, y + 0.3), (r - 0.24, y - 1.6)], 0xB9AB90, None, 36, [0.7, 0.8, 0.8, 0.4, 0.05])
    n = 9
    for i in range(n):
        a = tau * i / n
        q = Q(Y, -a)
        h.stone((x + (r - 0.1) * cos(a), y + 0.79, z + (r - 0.1) * sin(a)), (0.36, 0.17, tau * (r - 0.1) / n - 0.02), vary(random.choice(STONE), 0.05), "Stone", q, 5, 0.035)
    lathe(h, "Night", (x, 0, z), [(0.001, y + 0.12), (r - 0.24, y + 0.12)], (1, 1, 1), None, 30)
    # Two posts, a windlass and a little tiled roof.
    for s in (-1, 1):
        h.board((x + 0.78 * s, y + 0.5, z), (x + 0.78 * s, y + 2.32, z), 0.14, 0.15, vary(OAK, 0.05), "Oak", X, 0.02, 4)
        for d in (-1, 1):
            h.board((x + 0.78 * s, y + 1.72, z + 0.05 * d), (x + 0.78 * s, y + 2.3, z + 0.5 * d), 0.08, 0.08, DARK, "Oak", X, 0.012)
        h.board((x + 0.78 * s, y + 2.32, z - 0.6), (x + 0.78 * s, y + 2.32, z + 0.6), 0.1, 0.1, OAK, "Oak", Y, 0.014, 2)
    h.board((x - 0.98, y + 2.92, z), (x + 0.98, y + 2.92, z), 0.08, 0.1, DARK, "Oak", Y, 0.012, 3)
    h.rod((x - 0.94, y + 1.5, z), (x + 1.1, y + 1.5, z), 0.035, rgb(0x55504E), "Steel", n=12)
    h.turn("Oak", (x - 0.6, y + 1.5, z), [(0.1, 0), (0.125, 0.01), (0.12, 0.05), (0.105, 0.6), (0.12, 1.15), (0.125, 1.19), (0.1, 1.2)], rgb(PALE), Q(Y, pi / 2), 18)
    for i in range(9):
        h.pipe((x - 0.2 + 0.047 * i, y + 1.5, z), 0.124, 0.022, vary(0xD9C08C, 0.06), "Cloth", Q(Y, pi / 2) @ Q(X, 0.05), 18, k=6)
    crank = [(x + 1.08, y + 1.5, z), (x + 1.1, y + 1.5, z), (x + 1.12, y + 1.28, z + 0.12), (x + 1.13, y + 1.16, z + 0.2), (x + 1.16, y + 1.15, z + 0.2), (x + 1.34, y + 1.15, z + 0.2)]
    h.tube(arc(crank, 22), 0.023, rgb(0x55504E), "Steel", 9)
    h.turn("Oak", (x + 1.18, y + 1.15, z + 0.2), [(0.03, 0), (0.042, 0.02), (0.04, 0.12), (0.03, 0.16)], rgb(0xC58B4E), Q(Y, pi / 2), 12)
    h.tube([(x + 0.0, y + 1.38, z + 0.12), (x + 0.0, y + 1.2, z + 0.125), (x + 0.0, y + 0.98, z + 0.125)], 0.02, rgb(0xD9C08C), "Cloth", 7)
    bucket(h, (x, y + 0.62, z + 0.125), 0.17, 0.27)
    for front in (-1, 1):
        rows = 4
        for j in range(rows):
            for i in range(6):
                u = x - 0.86 + 1.72 * (i + 0.5) / 6
                a = V((u, y + 2.98 - 0.62 * (j + 1.12) / rows, z + front * 0.66 * (j + 1.12) / rows))
                b = V((u, y + 2.98 - 0.62 * max(0, j - 0.1) / rows, z + front * 0.66 * max(0, j - 0.1) / rows))
                small_tile(h, a + Y * 0.02 * random.random(), b, 0.31, front)
        # Boards close the roof from below.
        a, b = V((0, y + 2.92, z + front * 0.02)), V((0, y + 2.27, z + front * 0.7))
        n = V((0, 0.68, front * 0.65)).normalized()
        for i in range(4):
            c = a.lerp(b, (i + 0.5) / 4)
            h.board(c + X * (x - 0.86), c + X * (x + 0.86), 0.225, 0.024, vary(PALE, 0.08), "Oak", n, 0.005, 2)
    for i in range(6):
        a, b = x - 0.92 + 1.84 * i / 6, x - 0.92 + 1.84 * (i + 1.1) / 6
        rows = [[(u, y + 3.0 + r * sin(t), z + r * 1.1 * cos(t)) for t in np.linspace(-0.3, pi + 0.3, 9)] for u, r in ((a, 0.075), (b, 0.066))]
        h.grid("Tile", rows, vary(0xC4653B, 0.1), flip=True)
    h.finish()


def small_tile(h, a, b, w, front):
    pts, shade = [], []
    d = (a - b).normalized()
    n = X.cross(d) * (-front)
    if n.y < 0:
        n = -n
    for f, up, sh in ((1.0, 0.0, 0.5), (1.0, 0.035, 1.0), (0.6, 0.03, 1.0), (0.0, 0.012, 0.75)):
        row, tones = [], []
        for i in range(7):
            u = i / 6
            row.append(tuple(b + (a - b) * f + X * (u - 0.5) * w * 1.06 + n * (up + 0.03 * cos(tau * u))))
            tones.append([sh] * 3)
        pts.append(row)
        shade.append(tones)
    h.grid("Tile", pts, vary(random.choice([0xC9673C, 0xBC5A34, 0xD57B4B]), 0.1), shade, flip=front < 0)


def bucket(h, at, r, t, tone=0xB98448):
    at = V(at)
    n = 12
    for i in range(n):
        a0, a1 = tau * (i + 0.04) / n, tau * (i + 0.96) / n
        rows, shade = [], []
        for y, k, s in ((0, 0.82, 0.7), (t * 0.5, 0.92, 1.0), (t, 1.0, 1.08), (t, 0.88, 0.9), (t * 0.25, 0.74, 0.35)):
            rows.append([tuple(at + V((r * k * cos(a), y, r * k * sin(a)))) for a in (a0, (a0 + a1) / 2, a1)])
            shade.append([[s] * 3] * 3)
        h.grid("Oak", rows, vary(tone, 0.12), shade, face=(cos(a0), 0, sin(a0)))
    for y, k in ((t * 0.2, 0.865), (t * 0.78, 0.97)):
        h.ring(at + Y * y, r * k + 0.008, r * k - 0.004, t * 0.09, rgb(0x5B5552), "Steel", Z.rotation_difference(Y), 24, 0.002)
    h.turn("Night", at + Y * t * 0.28, [(r * 0.76, 0), (0.001, 0.0005)], (1, 1, 1), Z.rotation_difference(Y), 16)
    path = [at + V((r * 1.0 * cos(a), t * 0.93 + r * 1.35 * sin(a), 0)) for a in np.linspace(0, pi, 13)]
    h.tube(path, 0.011, rgb(0x5B5552), "Steel", 6)


hose_path = [(1.9, 2.42, -4.02), (2.2, 2.37, -3.55), (2.45, 2.36, -3.15), (2.55, 2.32, -2.75), (2.35, 2.3, -2.25), (2.5, 2.22, -1.75), (3.0, 2.08, -1.45), (3.35, 1.98, -1.1), (3.36, 1.96, -0.62)]


def hose():
    """A canvas hose brings water from the well to the pump. The rim of the
    glass stands on it, so there is a flat version and a full one."""
    w = layout["well"]["at"]
    path = arc(hose_path, 90)
    path = [V((p.x, ground1(p.x, p.z) + (p.y - ground1(p.x, p.z)) * max(0, 1 - i / 6) + 0.07 * min(1, i / 6), p.z)) for i, p in enumerate(path)]
    for name, pinch in (("HoseFlat", True), ("HoseFull", False)):
        h = Make(name)
        rows, shade, uv = [], [], []
        length = 0
        for i, p in enumerate(path):
            d = (path[min(89, i + 1)] - path[max(0, i - 1)]).normalized()
            side = d.cross(Y).normalized()
            up = side.cross(d)
            far = abs(((p.x - w[0]) ** 2 + (p.z - w[2]) ** 2) ** 0.5 - 1.87)
            flat = 1 - 0.9 * float(np.exp(-((far / 0.16) ** 2))) if pinch else 1.0
            # Beyond the rim an empty hose lies slack.
            slack = 1.0
            if pinch and i > 26:
                slack = 0.52 + 0.1 * sin(i * 0.9)
            r = 0.078 * (1 + (0.12 if pinch and i < 20 else 0))
            tall = r * flat * slack
            wide = r * (1 + 0.55 * (1 - flat * slack))
            low = p.y - 0.07 - (0.03 if flat < 0.5 else 0)
            row, tones, us = [], [], []
            for k in range(12):
                a = tau * k / 12
                row.append(tuple(V((p.x, low + tall, p.z)) + side * wide * cos(a) + up * tall * sin(a)))
                tones.append([(0.8 + 0.2 * sin(a)) * (0.82 if i % 11 == 0 else 1)] * 3)
                us.append((length / 0.8, k / 12 * 0.6))
            if i:
                length += (p - path[i - 1]).length
            rows.append(row)
            shade.append(tones)
            uv.append(us)
        h.grid("Cloth", rows, 0xB5522F, shade, uv, wrap=True, face="out")
        for i in (0, 45, 88):
            d = (path[min(89, i + 1)] - path[max(0, i - 1)]).normalized()
            h.ring(path[i] - Y * (0.0 if not (pinch and i > 26) else 0.01), 0.098, 0.06, 0.13, rgb(BRASS), "Brass", Z.rotation_difference(d), 20, 0.008)
        h.finish()


def pump():
    x, y, z = layout["pump"]
    h = Make("Pump")
    blue = 0x2F6B7A
    h.stone((x, y + 0.03, z), (0.72, 0.16, 0.66), 0xDDD1BA, block=5, rough=0.03)
    lathe(h, "Paint", (x, y + 0.1, z), [(0.2, 0), (0.205, 0.03), (0.17, 0.05), (0.115, 0.08), (0.1, 0.2), (0.098, 0.86), (0.12, 0.88), (0.125, 0.93), (0.105, 0.95), (0.13, 1.0), (0.15, 1.14), (0.155, 1.36), (0.175, 1.38), (0.178, 1.43), (0.15, 1.45), (0.12, 1.5), (0.07, 1.55), (0.045, 1.62), (0.05, 1.66), (0.03, 1.7), (0.001, 1.71)], rgb(blue), None, 28, [0.6, 0.9, 1, 0.8, 0.9, 1, 1.1, 1.1, 0.85, 0.95, 1, 1, 1.1, 1.1, 0.9, 1, 1, 0.9, 1.05, 1, 1])
    for a in range(6):
        t = tau * a / 6
        h.pin((x + 0.185 * cos(t), y + 0.135, z + 0.185 * sin(t)), 0.016, 0xC9C2B4, "Steel", Y)
    # Spout over the trough.
    spout = arc([(x, y + 1.18, z + 0.1), (x, y + 1.24, z + 0.32), (x, y + 1.22, z + 0.55), (x, y + 1.08, z + 0.7), (x, y + 0.98, z + 0.72)], 16)
    h.tube(spout, [0.075] * 3 + [0.066] * 9 + [0.062, 0.062, 0.07, 0.074], rgb(blue), "Paint", 16)
    h.turn("Night", spout[-1] - Y * 0.001, [(0.06, 0), (0.001, 0.0004)], (1, 1, 1), Z.rotation_difference(-Y), 16)
    # The bolt that carries the handle.
    h.rod((x - 0.1, y + 1.62, z - 0.02), (x + 0.1, y + 1.62, z - 0.02), 0.026, rgb(BRASS), "Brass", n=12)
    # A trough hollowed from one stone, with a grating to stand things on.
    trough(h, (x, y, z + 0.76), 0.92, 0.5, 0.62)
    for i in range(5):
        u = x - 0.22 + 0.11 * i
        h.board((u, y + 0.47, z + 0.5), (u, y + 0.47, z + 1.02), 0.06, 0.03, vary(SILVER, 0.08), "Oak", Y, 0.006)
    h.finish()


def handle():
    """The long curved handle of the pump and its link, turning on the bolt."""
    x, y, z = layout["pump"]
    at = (x, y + 1.62, z - 0.02)
    h = Make("PumpHandle", at)
    lever = arc([(0, 0.1, 0.15), (0, 0.04, 0), (0, -0.06, -0.28), (0, -0.42, -0.53), (0, -0.8, -0.64), (0, -0.92, -0.78)], 26)
    h.tube(lever, [0.03] * 8 + [0.026] * 12 + [0.025, 0.028, 0.034, 0.036, 0.034, 0.02], rgb(0x274F5B), "Paint", 12)
    h.rod((0, 0.1, 0.14), (0, -0.18, 0.05), 0.017, rgb(0xC9C2B4), "Steel", n=8)
    h.finish()


def trough(h, at, w, t, d):
    x, y, z = at
    def loop(a, b, r, yy):
        return [(x + a / 2 * np.sign(cos(u)) * abs(cos(u)) ** r, yy, z + b / 2 * np.sign(sin(u)) * abs(sin(u)) ** r) for u in np.linspace(0, tau, 40, endpoint=False)]
    rows = [loop(w * 0.94, d * 0.94, 0.3, y - 0.05), loop(w, d, 0.3, y + 0.06), loop(w, d, 0.3, y + t - 0.05), loop(w * 0.97, d * 0.96, 0.32, y + t), loop(w * 0.82, d * 0.72, 0.36, y + t), loop(w * 0.78, d * 0.66, 0.4, y + t - 0.05), loop(w * 0.72, d * 0.58, 0.45, y + t * 0.35)]
    shade = [[[k] * 3] * 40 for k in (0.6, 0.85, 1.0, 1.1, 1.05, 0.6, 0.35)]
    h.grid("Stone", rows, 0xD9CDB6, shade, wrap=True, flip=True)
    h.part("Night", loop(w * 0.735, d * 0.6, 0.44, y + t * 0.5), [tuple(range(39, -1, -1))], smooth=True, normals=[Y] * 40)


def tower():
    t = layout["tower"]
    x, y, z = t["at"]
    top = t["top"]
    h = Make("Tower")
    white = [0xF9F4EA, 0xF4ECDC, 0xFBF7EF, 0xEFE5D2]
    r = lambda v: 1.78 - 0.42 * ((v - y) / (top - y)) ** 0.85
    door = lambda a, v: v < y + 1.55 and abs(((a - 2.3 + pi) % tau) - pi) < 0.33
    # A foot of bare stone, a limewashed shaft and corbels under the gallery.
    round_wall(h, (x, z), 1.98, 1.86, y - 0.25, y + 0.62, 2, STONE, "Stone", bond=0.6, rough=0.07, skip=door)
    k = 12
    ya, yb = y + 0.62, top - 0.62
    for j in range(k):
        a, b = ya + (yb - ya) * j / k, ya + (yb - ya) * (j + 1) / k
        round_wall(h, (x, z), r(a), r(b), a, b, 1, white if random.random() < 0.9 else STONE, "Lime", bond=0.62, rough=0.03, skip=door)
    lathe(h, "Lime", (x, 0, z), [(1.9, y - 0.3), (1.83, y + 0.6), (r(ya) - 0.004, ya)] + [(r(v) - 0.004, v) for v in np.linspace(ya + 0.2, yb, 9)] + [(r(yb) + 0.05, yb + 0.1), (r(yb) + 0.03, yb + 0.2), (r(yb) + 0.03, top - 0.168), (t["radius"] - 0.05, top - 0.166)], 0xEDE3D0, None, 56, [1] * 12 + [1, 0.8, 0.5, 0.62])
    band = 0xC4532F
    for v0, v1 in ((y + 2.72, y + 3.42),):
        round_wall(h, (x, z), r(v0) + 0.02, r(v1) + 0.02, v0, v1, 2, [band, 0xCB5A34, 0xBC4C2B], "Lime", bond=0.62, rough=0.03)
    n = 18
    for i in range(n):
        a = tau * i / n
        c, s = cos(a), sin(a)
        for k, (u, v, w) in enumerate(((1.42, top - 0.56, 0.2), (1.58, top - 0.39, 0.22), (1.76, top - 0.235, 0.24))):
            h.stone((x + u * c, v, z + u * s), (0.44 + 0.02 * k, 0.19, w), vary(0xEDE2CB, 0.05), "Stone", Q(Y, -a), 5, 0.03, 3)
    # The platform is a ring of slabs around one great flat stone. Nothing stands on it.
    m = 14
    R = t["radius"]
    for i in range(m):
        a = tau * (i + 0.5) / m
        wedge(h, (x, top, z), 1.32, R, tau * i / m + 0.006, tau * (i + 1) / m - 0.006, 0.17, vary(0xE4D8C2, 0.05))
    lathe(h, "Stone", (x, 0, z), [(R - 0.035, top - 0.16), (R - 0.035, top - 0.028), (1.29, top - 0.024)], 0xA39478, None, 44)
    lathe(h, "Stone", (x, 0, z), [(1.31, top - 0.17), (1.31, top - 0.015), (1.28, top + 0.0), (0.6, top + 0.012), (0.001, top + 0.014)], 0xDCCFB6, None, 44)
    lathe(h, "Paint", (x, top + 0.0015, z), [(1.0, 0.0), (0.96, 0.0125)], 0xC4532F, None, 44)
    # An iron rail, low enough to step over, with a gap for the ladder.
    posts = 16
    for i in range(posts):
        a = tau * i / posts + 0.08
        p = V((x + (R - 0.09) * cos(a), top, z + (R - 0.09) * sin(a)))
        lathe(h, "Steel", p, [(0.05, -0.01), (0.05, 0.02), (0.022, 0.035), (0.02, 0.5), (0.032, 0.52), (0.04, 0.56), (0.026, 0.6), (0.001, 0.61)], rgb(0x3F4A52), None, 10)
    for v, w in ((0.27, 0.012), (0.5, 0.019)):
        h.pipe((x, top + v, z), R - 0.09, w, rgb(0x3F4A52), "Steel", Z.rotation_difference(Y), 64, k=7)
    # The blue door with its hood, and small windows that climb with the stair.
    a = 2.3
    out, side = V((cos(a), 0, sin(a))), V((sin(a), 0, -cos(a)))
    base = V((x, y, z)) + out * 1.9
    for i in range(5):
        u = (i - 2) * 0.19
        h.board(base + side * u - out * 0.17, base + side * u - out * 0.17 + Y * (1.46 + 0.06 * (2 - abs(i - 2))), 0.05, 0.18, vary(0x2E6F9E, 0.06), "Paint", side, 0.01, 2)
    for v in (0.35, 1.12):
        h.board(base - side * 0.42 - out * 0.135 + Y * v, base + side * 0.2 - out * 0.135 + Y * v, 0.014, 0.06, 0x3F4A52, "Steel", Y, 0.004)
    h.ball(base + side * 0.32 - out * 0.12 + Y * 0.75, (0.035, 0.035, 0.035), rgb(BRASS), "Brass", n=12, k=8)
    for s in (-1, 1):
        for j in range(4):
            h.stone(base + side * s * 0.56 - out * 0.12 + Y * (0.2 + 0.38 * j), (0.26 if j % 2 else 0.34, 0.36, 0.4), vary(random.choice(STONE), 0.05), "Stone", X.rotation_difference(side), 6, 0.03)
    for j in range(5):
        b = (j - 2) * 0.36
        h.stone(base + side * 0.62 * sin(b) - out * 0.12 + Y * (1.42 + 0.34 * cos(b)), (0.27, 0.32, 0.42), vary(random.choice(STONE), 0.05), "Stone", X.rotation_difference(side) @ Q(Z, -b), 6, 0.03)
    for i, w in enumerate((1.1, 0.92, 0.74)):
        h.stone(base + out * (0.15 + 0.3 * (2 - i) * 0.6) + Y * (-0.16 + 0.08 * i), (w + 0.2, 0.13, 0.5), vary(0xE2D6BF, 0.05), "Stone", X.rotation_difference(side), 7, 0.02)
    for b, v in ((1.35, y + 1.9), (2.55, y + 2.35), (1.75, y + 3.75), (3.3, y + 3.3), (5.2, y + 2.4)):
        window(h, V((x, v, z)) + V((cos(b), 0, sin(b))) * r(v), V((cos(b), 0, sin(b))), V((sin(b), 0, -cos(b))))
    h.finish()
    # The gull keeps a nest up here.
    h = Make("GullNest", (x + 0.0, top + 0.014, z))
    s = np.random.default_rng(21)
    for i in range(130):
        a = s.uniform(0, tau)
        w = 0.33 + 0.075 * s.normal()
        p = V((w * cos(a), 0.02 + 0.13 * s.random(), w * sin(a)))
        d = V((-sin(a) + s.normal() * 0.35, s.uniform(-0.25, 0.25), cos(a) + s.normal() * 0.35)) * s.uniform(0.1, 0.22)
        h.rod(p - d, p + d, 0.0095, vary(random.choice([0x9A7748, 0x7C5B38, 0xC2A468, 0xB7B09A]), 0.12), "Paint", 0.005, 5)
    h.finish()


def window(h, c, out, side):
    """A small arched window: dressed stone around a blue frame and dark old glass."""
    q = X.rotation_difference(side)
    stone = lambda p, size: h.stone(p, size, vary(random.choice(STONE), 0.05), "Stone", q, 6, 0.02)
    stone(c - Y * 0.35 + out * 0.05, (0.62, 0.11, 0.3))
    for s in (-1, 1):
        for j in range(3):
            stone(c + side * 0.235 * s + Y * (-0.21 + 0.17 * j), (0.15 if j % 2 else 0.2, 0.165, 0.24))
    for j in range(5):
        a = (j - 2) * 0.6
        h.stone(c + side * 0.235 * sin(a) + Y * (0.22 + 0.235 * cos(a)), (0.155, 0.15, 0.24), vary(random.choice(STONE), 0.05), "Stone", q @ Q(Z, -a), 6, 0.02)
    arch = [(-0.15, -0.29), (0.15, -0.29), (0.15, 0.2)] + [(0.15 * cos(a), 0.2 + 0.15 * sin(a)) for a in np.linspace(0.3, pi - 0.3, 8)] + [(-0.15, 0.2)]
    pane = [c + out * 0.05 + side * u + Y * w for u, w in arch]
    f = tuple(range(len(pane)))
    if (pane[1] - pane[0]).cross(pane[2] - pane[1]).dot(out) < 0:
        f = f[::-1]
    h.part("Gloss", pane, [f], 0x24323E, normals=[out + V((0.05 * u, 0.1 * w, 0)) for u, w in arch], smooth=True)
    blue = 0x2E6F9E
    for a, b in zip(pane, pane[1:] + pane[:1]):
        d = (b - a).normalized() * 0.012
        h.board(a - d + out * 0.012, b + d + out * 0.012, 0.035, 0.036, blue, "Paint", out, 0.006)
    h.board(c + out * 0.066 - Y * 0.28, c + out * 0.066 + Y * 0.33, 0.022, 0.022, blue, "Paint", out, 0.004)
    for w in (-0.08, 0.13):
        h.board(c + out * 0.066 + Y * w - side * 0.145, c + out * 0.066 + Y * w + side * 0.145, 0.022, 0.022, blue, "Paint", out, 0.004)


def wedge(h, at, r0, r1, a0, a1, t, tone):
    x, y, z = at
    n = 6
    rows, shade = [], []
    for r, v, k in ((r1 - 0.03, -t, 0.6), (r1, -t + 0.03, 0.85), (r1, -0.03, 1.0), (r1 - 0.03, 0.0, 1.1), (r0 + 0.01, 0.0, 1.0), (r0, -0.02, 0.7)):
        rows.append([(x + r * cos(a), y + v, z + r * sin(a)) for a in np.linspace(a0, a1, n)])
        shade.append([[k] * 3] * n)
    h.grid("Stone", rows, tone, shade, flip=True)
    rows = [[(x + r * cos(a), y - t, z + r * sin(a)) for a in np.linspace(a0, a1, n)] for r in (r0, r1 - 0.03)]
    h.grid("Stone", rows, tone, 0.55 * np.ones((2, n, 3)), face=-Y)


def clouds():
    """Cotton wool on brass wires. From far away they are simply clouds."""
    from sculpt import Clay

    r = np.random.default_rng(77)
    h = Make("Clouds")
    for (x, y, z), size, foot in (((-12.4, 10.7, -10.4), 1.2, (-12.7, -11.0)), ((13.6, 11.6, -10.2), 1.4, (13.3, -11.0))):
        c = Clay((-2.1 * size, -0.75 * size, -1.05 * size), (2.1 * size, 1.25 * size, 1.05 * size), 0.075 * size)
        for i in range(17):
            t = r.uniform(-1, 1)
            k = (0.36 + 0.36 * (1 - t * t)) * r.uniform(0.75, 1.15) * size
            c.press((t * 1.38 * size, (0.1 + 0.42 * (1 - t * t) * r.uniform(-0.3, 1)) * size, r.uniform(-0.3, 0.3) * size), (k, k * 0.86, k * 0.9), soft=0.12 * size)
        q = c.p.reshape(-1, 3)
        c.d += (0.075 * size * noise(q, 0.42 * size, 4) + 0.045 * size * noise(q, 0.19 * size, 7)).reshape(c.d.shape).astype(np.float32)
        c.cut(c.p[..., 1] * 1.0 + 0.24 * size, 0.2 * size)
        p, faces, n = c.skin(9000, 2)
        shade = 0.86 + 0.14 * step(-0.2 * size, 0.5 * size, p[:, 1])
        h.part("Cotton", p, faces, 0xFFFFFF, colors=np.repeat(shade[:, None], 3, 1), normals=n, smooth=True, at=(x, y, z))
        wire = arc([(foot[0], -0.6, foot[1]), (foot[0] + 0.1, 3.4, foot[1] + 0.1), (x + 0.35 * (foot[0] - x), y * 0.72, z + 0.35 * (foot[1] - z)), (x, y - 0.1, z)], 36)
        h.tube(wire, 0.02, rgb(BRASS), "Brass", 7)
        # The wire ends in a turned foot on the bed of the sea.
        lathe(h, "Brass", (foot[0], -0.05, foot[1]), [(0.3, 0), (0.3, 0.05), (0.2, 0.09), (0.09, 0.14), (0.05, 0.24)], rgb(BRASS), None, 24)
    h.finish()


def build():
    well()
    hose()
    pump()
    handle()
    garden()
    harbour()
    boat()
    bridge()
    tower()
    pier()
    clouds()
    trees()
