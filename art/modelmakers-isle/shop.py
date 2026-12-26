"""The open workshop: an oak frame under a sagging tiled roof, and its terrace."""

from kit import *
from mathutils import Quaternion as Q
import studio

s = {}
OAK, DARK, SILVER, FRESH = 0xB9824A, 0x7A4E2C, 0xB8A78C, 0xD9A968
LIME = [0xF6EFE2, 0xF1E6D2, 0xEBDCC0, 0xF7F2E8]
FLOOR = 1.97


def beam(h, a, b, w, t, tone=DARK, seg=5, up=Y, edge=0.03):
    """An adzed timber: a board with a slow twist to its faces."""
    h.board(a, b, w, t, vary(tone, 0.07), "Oak", up, edge, seg, random.uniform(-0.012, 0.012))


def brace(h, a, b, bend, w=0.17, t=0.15, tone=DARK):
    """A naturally curved oak brace between a post and a beam."""
    a, b, bend = V(a), V(b), V(bend)
    mid = (a + b) / 2 + bend
    n = 9
    path = [(a * (1 - f) ** 2 + mid * 2 * f * (1 - f) + b * f * f) for f in [i / n for i in range(n + 1)]]
    side = (b - a).cross(bend).normalized()
    rows, tones = [], []
    base = vary(tone, 0.06)
    for i, p in enumerate(path):
        d = (path[min(n, i + 1)] - path[max(0, i - 1)]).normalized()
        out = d.cross(side).normalized()
        rows.append([p + side * (w / 2) * x + out * (t / 2) * y for x, y in
                     ((0.82, 1), (-0.82, 1), (-1, 0.8), (-1, -0.8), (-0.82, -1), (0.82, -1), (1, -0.8), (1, 0.8))])
        tones.append([[0.98 + 0.05 * sin(i)] * 3] * 8)
    uv = [[(i / n * (b - a).length / 3.1, j * 0.13) for j in range(8)] for i in range(n + 1)]
    h.grid("Oak", [[tuple(q) for q in r] for r in rows], base, tones, uv, wrap=True, face="out")


def profile(front):
    """The slope of the roof as (z, y), from the ridge down to the drip."""
    z0, z1 = s["z"]
    mid = (z0 + z1) / 2
    if front:
        pts = [(mid, s["ridge"]), (mid + 1.0, s["ridge"] - 1.02), (z1 - 0.5, s["eaves"] + 0.52), (z1, s["eaves"] + 0.13), (s["porch"] + 0.02, 4.72)]
    else:
        pts = [(mid, s["ridge"]), (mid - 1.0, s["ridge"] - 1.02), (z0 + 0.5, s["eaves"] + 0.52), (z0, s["eaves"] + 0.13), (z0 - 0.62, 4.82)]
    return [(p.x, p.y) for p in arc([(z, y, 0) for z, y in pts], 60)]


def sag(x, f=0.0):
    u = (x - s["x"][0]) / (s["x"][1] - s["x"][0])
    return -0.13 * max(0, sin(pi * min(1, max(0, u)))) ** 1.3 * (1 - 0.5 * f) + 0.02 * sin(x * 2.3)


def tiles(h, front):
    line = np.array(profile(front))
    length = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    rows = int(length[-1] / 0.37)
    left, right = s["x"][0] - 0.42, s["x"][1] + 0.42
    wide = 0.36
    count = int((right - left) / wide)
    wide = (right - left) / count
    point = lambda t: np.array([np.interp(t, length, line[:, 0]), np.interp(t, length, line[:, 1])])
    clay = [0xC9673C, 0xBC5A34, 0xD57B4B, 0xB65130, 0xD98A5C, 0xC16039]
    for j in range(rows):
        t1 = length[-1] - j * (length[-1] - 0.05) / rows
        t0 = max(0.0, t1 - 0.5)
        for i in range(count):
            x = left + (i + 0.5) * wide
            slip = 0.07 * max(0, random.gauss(0, 1) - 1.4)
            tilt = random.gauss(0, 0.012)
            lift = random.uniform(0, 0.012)
            a, b = point(min(length[-1], t1 + slip)), point(t0 + slip)
            if t1 + slip > length[-1]:
                a = a + (point(length[-1]) - point(length[-1] - 0.1)) / 0.1 * (t1 + slip - length[-1])
            d = unit(a - b)
            n = np.array([-d[1], d[0]]) * (1 if front else -1)
            tone = vary(random.choice(clay), 0.1, 0.05)
            if random.random() < 0.045:
                tone = blend(tone, 0x9A7A3E, 0.45)
            if random.random() < 0.035:
                tone = blend(tone, 0xE9C9A0, 0.4)
            across = 9
            pts, shade, uv = [], [], []
            for k, (f, up) in enumerate(((1.0, 0.0), (1.0, 0.055), (0.985, 0.07), (0.6, 0.058), (0.0, 0.026))):
                p = b + (a - b) * f
                for m in range(across):
                    u = m / (across - 1)
                    # A pantile: a wide trough that rolls into a narrow crest.
                    wave = 0.052 * cos(tau * (u * 0.92 + 0.02)) + 0.018 * cos(2 * tau * u)
                    q = p + n * (wave + up + lift + tilt * (u - 0.5) * 3)
                    dx = (u - 0.5) * wide * 1.08
                    pts.append((x + dx, q[1] + sag(x + dx, 0.6 * (t1 / length[-1])), q[0]))
                    shade.append((0.5, 0.95, 1.1, 1.0, 0.72)[k] * (1.04 + 1.7 * wave))
                    uv.append((u * 0.3 + i * 0.37, f * 0.4 + j * 0.31))
            fs = []
            for k in range(4):
                for m in range(across - 1):
                    q = k * across + m
                    f = (q, q + 1, q + across + 1, q + across)
                    fs.append(f if front else f[::-1])
            h.part("Tile", pts, fs, tone, uv, shade, smooth=True)


def ridge(h):
    z = (s["z"][0] + s["z"][1]) / 2
    left, right = s["x"][0] - 0.46, s["x"][1] + 0.46
    n = 19
    for i in range(n):
        x0, x1 = left + (right - left) * i / n, left + (right - left) * (i + 1.12) / n
        tone = vary(0xC4653B, 0.12)
        rows, shade = [], []
        for x, r in ((x0, 0.17), (x0 + 0.03, 0.185), ((x0 + x1) / 2, 0.172), (x1, 0.155)):
            rows.append([(x, s["ridge"] + 0.05 + sag(x) + r * sin(a) * 0.95, z + r * 1.15 * cos(a)) for a in np.linspace(-0.35, pi + 0.35, 11)])
            shade.append([[1.0 if r > 0.16 else 0.8] * 3] * 11)
        h.grid("Tile", rows, tone, shade, flip=True)
        if i % 3 == 0:
            h.stone((x0, s["ridge"] - 0.05 + sag(x0), z + 0.2), (0.2, 0.1, 0.12), 0xE9DEC9, "Lime", None, 2.6, 0.2, 2)


def frame(h):
    x0, x1 = s["x"]
    z0, z1 = s["z"]
    y0, top = FLOOR - 0.05, s["eaves"]
    posts = [x0 + 0.16, -7.05, -4.62 + 0.0, x1 - 0.16]
    posts[2] = -5.35
    for x in posts:
        h.stone((x, y0 + 0.02, z1 - 0.12), (0.44, 0.26, 0.44), 0xE3D6BE, block=5, rough=0.03)
        beam(h, (x, y0 + 0.13, z1 - 0.12), (x, top - 0.2, z1 - 0.12), 0.27, 0.27, OAK)
        beam(h, (x, y0, z0 + 0.3), (x, top - 0.2, z0 + 0.3), 0.22, 0.22, DARK)
        # The tie beam runs through and shows its end under the porch.
        beam(h, (x, top - 0.12, z0 - 0.1), (x, top - 0.12, z1 + 0.16), 0.22, 0.24, OAK, 8)
        # Principal rafters under the line of the roof, a collar and a king post.
        mid = (z0 + z1) / 2
        for front in (True, False):
            line = profile(front)
            for a, b in ((1, 16), (16, 32), (32, 47)):
                (za, ya), (zb, yb) = line[a], line[b]
                beam(h, (x, ya - 0.36 + sag(x), za), (x, yb - 0.36 + sag(x, 0.5), zb), 0.17, 0.2, DARK, 2)
        beam(h, (x, top, mid), (x, s["ridge"] - 0.42, mid), 0.17, 0.17, DARK, 3)
        beam(h, (x, top + 1.0, mid - 1.25), (x, top + 1.0, mid + 1.25), 0.14, 0.16, DARK, 3)
        for d in (-1, 1):
            brace(h, (x, top + 0.3, mid + 0.06 * d), (x, top + 0.95, mid + 0.8 * d), (0, 0.1, 0.05 * d), 0.1, 0.11)
        # Pegs in the joints.
        for y in (top - 0.33, top - 0.12):
            for dx in (-0.06, 0.06):
                h.rod((x + dx, y, z1 + 0.0), (x + dx, y + 0.004, z1 + 0.055), 0.02, rgb(0x6B4326), "Oak", n=8)
    # Wall plates and the long front beam, with curved braces.
    beam(h, (x0 - 0.3, top - 0.24, z1 - 0.12), (x1 + 0.3, top - 0.24, z1 - 0.12), 0.24, 0.3, OAK, 14)
    beam(h, (x0 - 0.3, top - 0.22, z0 + 0.3), (x1 + 0.3, top - 0.22, z0 + 0.3), 0.22, 0.26, DARK, 8)
    for i, x in enumerate(posts):
        for d in (-1, 1):
            if (i == 0 and d < 0) or (i == len(posts) - 1 and d > 0):
                continue
            brace(h, (x + 0.11 * d, top - 1.15, z1 - 0.12), (x + 0.82 * d, top - 0.38, z1 - 0.12), (0.12 * d, -0.14, 0), 0.15, 0.17, OAK)
    # Purlins, common rafters and the boards under the tiles.
    for front in (True, False):
        line = profile(front)
        for f in (0.33, 0.62):
            z, y = line[int(f * 59)]
            beam(h, (x0 - 0.36, y - 0.28, z), (x1 + 0.36, y - 0.28, z), 0.13, 0.15, DARK, 8)
        n = 17
        for i in range(n):
            x = x0 - 0.3 + (x1 - x0 + 0.6) * i / (n - 1)
            for a, b in ((2, 14), (14, 26), (26, 36), (36, 47), (47, 59)):
                (za, ya), (zb, yb) = line[a], line[b]
                h.board((x, ya - 0.125 + sag(x), za), (x, yb - 0.125 + sag(x, 0.6), zb), 0.085, 0.1, vary(DARK, 0.1), "Oak", (0, 1, 0.4 if front else -0.4), 0.01, 1)
        rows = []
        for z, y in line[::4] + [line[-1]]:
            rows.append([(x, y - 0.018 + sag(x, 0.5), z) for x in np.linspace(x0 - 0.38, x1 + 0.38, 12)])
        h.grid("Oak", rows, 0x9C6B40, face=-Y)
        z, y = line[-1]
        h.board((x0 - 0.42, y - 0.055, z - (0.03 if front else -0.03)), (x1 + 0.42, y - 0.055, z - (0.03 if front else -0.03)), 0.045, 0.15, SILVER, "Oak", Y, 0.01, 10)
    # Barge boards along the gables.
    for x, d in ((x0 - 0.43, -1), (x1 + 0.43, 1)):
        for front in (True, False):
            line = profile(front)
            for a, b in ((0, 20), (20, 44), (44, 59)):
                (za, ya), (zb, yb) = line[a], line[b]
                h.board((x, ya - 0.02 + sag(x), za), (x, yb - 0.02 + sag(x), zb), 0.05, 0.24, SILVER, "Oak", (0, 1, 0.5 if front else -0.5), 0.012, 3)
        mid = (z0 + z1) / 2
        beam(h, (x - 0.02 * d, s["ridge"] - 0.75, mid), (x - 0.02 * d, s["ridge"] + 0.62, mid), 0.09, 0.09, SILVER, 3)
        h.ball((x - 0.02 * d, s["ridge"] + 0.66, mid), (0.085, 0.085, 0.1), rgb(0xD8A648), "Brass", n=14, k=9)


def walls(h):
    x0, x1 = s["x"]
    z0, z1 = s["z"]
    y0, top = FLOOR - 0.3, s["eaves"] - 0.1
    high, deep = top - y0, z1 - z0
    # West gable, seen from the sea: limewashed stones with two windows.
    west = [(1.2, 2.25, 1.35, 2.6), (3.35, 4.4, 1.35, 2.6)]
    h.masonry((x0, y0, z0), Z, Y, deep, high, LIME, west, 0.33, 0.05, "Lime", 0xF3EADB, 0.6)
    plaster(h, (x0 + 0.3, y0, z1), -Z, deep, high, [(deep - b, deep - a, c, d) for a, b, c, d in west])
    for a, b, c, d in west:
        window(h, (x0 + 0.1, y0 + c, z0 + a), Z, b - a, d - c, -X)
    # North wall.
    north = [(1.3, 2.5, 1.35, 2.55), (4.6, 5.8, 1.35, 2.55)]
    wide = x1 - x0
    h.masonry((x1, y0, z0), -X, Y, wide, high, LIME, north, 0.33, 0.05, "Lime", 0xF3EADB, 0.6)
    plaster(h, (x0, y0, z0 + 0.32), X, wide, high, [(wide - b, wide - a, c, d) for a, b, c, d in north])
    for a, b, c, d in north:
        window(h, (x1 - a, y0 + c, z0 + 0.1), -X, b - a, d - c, -Z)
    # The east side is boarded above a low wall, with one wide window.
    h.masonry((x1, y0, z1 - 0.1), -Z, Y, deep - 0.1, 1.15, LIME, (), 0.3, 0.05, "Lime", 0xF3EADB, 0.6)
    plaster(h, (x1 - 0.28, y0, z0), Z, deep, 1.15, ())
    h.board((x1 - 0.14, y0 + 1.18, z0), (x1 - 0.14, y0 + 1.18, z1 - 0.25), 0.36, 0.08, OAK, seg=4)
    z = z0 + 0.05
    while z < z1 - 0.2:
        w = random.uniform(0.2, 0.32)
        if not (-4.3 < z + w / 2 < -2.6):
            h.board((x1 - 0.06, y0 + 1.22, z + w / 2), (x1 - 0.06, top + 0.05, z + w / 2), 0.045, w - 0.012, vary(SILVER, 0.12), "Oak", Z, 0.01, 3)
        else:
            for a, b in ((y0 + 1.22, y0 + 1.5), (y0 + 2.75, top + 0.05)):
                h.board((x1 - 0.06, a, z + w / 2), (x1 - 0.06, b, z + w / 2), 0.045, w - 0.012, vary(SILVER, 0.12), "Oak", Z, 0.01, 1)
        z += w
    window(h, (x1 - 0.1, y0 + 1.5, -2.56), -Z, 1.76, 1.25, X, 3)
    h.board((x1 - 0.13, y0 + 0.02, z1 - 0.16), (x1 - 0.13, top + 0.04, z1 - 0.16), 0.3, 0.3, OAK, "Oak", X, 0.03, 5)
    # Boarded gables under the roof, each with a round window.
    line = [np.array(profile(f)) for f in (True, False)]
    for x, d in ((x0 + 0.02, -1), (x1 - 0.02, 1)):
        z = z0 - 0.02
        while z < z1:
            w = random.uniform(0.2, 0.31)
            f = line[0] if z + w / 2 > (z0 + z1) / 2 else line[1]
            order = np.argsort(f[:, 0])
            up = np.interp(z + w / 2, f[order, 0], f[order, 1]) - 0.1
            mid = z + w / 2 - (z0 + z1) / 2
            spans = [(top + 0.02, up)]
            if abs(mid) < 0.47:
                r = (0.47**2 - mid**2) ** 0.5
                spans = [(top + 0.02, 6.28 - r), (6.28 + r, up)]
            for a, b in spans:
                if b - a > 0.05:
                    h.board((x, a, z + w / 2), (x, b, z + w / 2), 0.05, w - 0.012, vary(SILVER, 0.13), "Oak", Z, 0.01, 2)
            z += w
        mid = (z0 + z1) / 2
        q = Z.rotation_difference(V((d, 0, 0)))
        h.ring((x + 0.03 * d, 6.28, mid), 0.55, 0.44, 0.14, rgb(OAK), "Oak", q, 40, 0.02)
        h.turn("Pane", (x, 6.28, mid), [(0.45, 0), (0.44, 0.012), (0.001, 0.02)], (1, 1, 1), q, 32)
        for a in (0, pi / 2):
            v = V((0, cos(a), sin(a))) * 0.45
            h.board(V((x + 0.03 * d, 6.28, mid)) - v, V((x + 0.03 * d, 6.28, mid)) + v, 0.05, 0.05, OAK, up=(d, 0, 0), edge=0.008)


def plaster(h, origin, across, wide, high, holes):
    """Hand-laid plaster with rounded reveals around the windows."""
    origin, out = V(origin), V(across).cross(Y)
    us = sorted({0.0, wide, *[c for a in holes for c in a[:2]], *np.linspace(0, wide, 16)})
    vs = sorted({0.0, high, *[c for a in holes for c in a[2:]], *np.linspace(0, high, 9)})
    pts = [origin + V(across) * u + Y * v + out * (0.02 * sin(2.3 * u + v) * sin(1.7 * v + 1)) for u in us for v in vs]
    fs = []
    n = len(vs)
    for i in range(len(us) - 1):
        for j in range(n - 1):
            if any(a - 1e-6 <= us[i] and us[i + 1] <= b + 1e-6 and c - 1e-6 <= vs[j] and vs[j + 1] <= d + 1e-6 for a, b, c, d in holes):
                continue
            q = i * n + j
            fs.append((q, q + n, q + n + 1, q + 1))
    shade = [0.86 + 0.14 * min(1, v / 1.2) for u in us for v in vs]
    h.part("Lime", pts, fs, 0xF6EEDF, colors=shade, smooth=True)
    for a, b, c, d in holes:
        for p, q, k, up in (((a, c), (b, c), 1, Y), ((a, d), (b, d), 1, Y), ((a, c), (a, d), 1, across), ((b, c), (b, d), 1, across)):
            u, v = origin + V(across) * p[0] + Y * p[1] - out * 0.09, origin + V(across) * q[0] + Y * q[1] - out * 0.09
            h.board(u, v, 0.2, 0.03, 0xF6EEDF, "Lime", up, 0.012)


def window(h, corner, across, w, t, out, panes=2):
    """A casement with a stone sill, an oak frame and old, slightly bulging panes."""
    corner, across, out = V(corner), V(across), V(out)
    e = 0.075
    for a, b in (((0, 0), (w, 0)), ((0, t), (w, t))):
        h.board(corner + across * a[0] + Y * a[1], corner + across * b[0] + Y * b[1], 0.14, e, vary(0x8FA9A8, 0.03), "Oak", Y, 0.012)
    for u in (0, w):
        h.board(corner + across * u, corner + across * u + Y * t, 0.14, e, vary(0x8FA9A8, 0.03), "Oak", across, 0.012)
    for i in range(1, panes):
        h.board(corner + across * (w * i / panes), corner + across * (w * i / panes) + Y * t, 0.09, 0.05, 0x8FA9A8, "Oak", across, 0.01)
    rows = max(2, round(t / 0.42))
    for j in range(1, rows):
        h.board(corner + Y * (t * j / rows), corner + across * w + Y * (t * j / rows), 0.07, 0.035, 0x8FA9A8, "Oak", Y, 0.008)
    pts = [[tuple(corner + across * (w * i / 8) + Y * (t * j / 8) + out * (0.012 * sin(i * 2.1 + j * 1.3))) for i in range(9)] for j in range(9)]
    h.grid("Pane", pts, face=out)
    h.stone(corner + across * (w / 2) - Y * 0.1 + out * 0.09, V((abs(across.x) * (w + 0.36), 0.15, abs(across.z) * (w + 0.36))) + V((abs(out.x), 0, abs(out.z))) * 0.34, 0xE8DDC8, block=6, rough=0.02)


def paving(h, box, y0, seed, dx=0.86, dz=0.72, keep=None):
    """Split stone, fitted like a puzzle, with sand in the joints."""
    x0, x1, z0, z1 = box
    r = np.random.default_rng(seed)
    pts = []
    for z in np.arange(z0 - 0.7, z1 + 0.8, dz):
        for x in np.arange(x0 - 0.7, x1 + 0.8, dx):
            pts.append((x + r.uniform(-0.29, 0.29) * dx + 0.465 * dx * (round(z / dz) % 2), z + r.uniform(-0.278, 0.278) * dz))
    pts = np.array(pts)
    for i, p in enumerate(pts):
        if keep and not keep(*p):
            continue
        near = np.argsort(((pts - p) ** 2).sum(1))[1:15]
        cell = [V((x0, z0, 0)), V((x1, z0, 0)), V((x1, z1, 0)), V((x0, z1, 0))]
        for j in near:
            q = pts[j]
            mid, d = (p + q) / 2, unit(q - p)
            out = []
            for a, b in zip(cell, cell[1:] + cell[:1]):
                fa, fb = (a.x - mid[0]) * d[0] + (a.y - mid[1]) * d[1] + 0.022, (b.x - mid[0]) * d[0] + (b.y - mid[1]) * d[1] + 0.022
                if fa <= 0:
                    out.append(a)
                if fa * fb < 0:
                    out.append(a.lerp(b, fa / (fa - fb)))
            cell = out
            if len(cell) < 3:
                break
        if len(cell) < 3:
            continue
        c = sum(cell, V()) / len(cell)
        # Round the corners of the cell a little.
        loop = []
        for a, b, d in zip(cell[-1:] + cell[:-1], cell, cell[1:] + cell[:1]):
            k = min(0.35, 0.1 / max(0.02, (a - b).length))
            m = min(0.35, 0.1 / max(0.02, (d - b).length))
            loop += [b.lerp(a, k), b.lerp(a, k * 0.3).lerp(b.lerp(d, m * 0.3), 0.5), b.lerp(d, m)]
        n = len(loop)
        lean = V((r.normal(0, 0.012), 0, r.normal(0, 0.012)))
        lift = r.uniform(-0.012, 0.014)
        tone = vary(random.choice([0xE2D7C2, 0xD8CBB2, 0xEAE1CF, 0xCFC3AE, 0xDCCDAE]), 0.05)
        vs, fs, shade = [], [], []
        for k, (f, y, sh) in enumerate(((1.0, -0.09, 0.5), (1.0, -0.018, 0.82), (0.955, 0.0, 1.0), (0.5, 0.004, 1.04))):
            for q in loop:
                w = c + (q - c) * f
                vs.append((w.x, (y0(w.x, w.y) if callable(y0) else y0) + y + lift + lean.x * (w.x - c.x) + lean.z * (w.y - c.y), w.y))
                shade.append(sh)
        for k in range(3):
            for j in range(n):
                a, b = k * n + j, k * n + (j + 1) % n
                fs.append((a, a + n, b + n, b))
        vs.append((c.x, (y0(c.x, c.y) if callable(y0) else y0) + 0.004 + lift, c.y))
        shade.append(1.05)
        for j in range(n):
            fs.append((3 * n + j, 4 * n, 3 * n + (j + 1) % n))
        h.part("Stone", vs, fs, tone, colors=shade, smooth=True)


def flags(h):
    t = layout["terrace"]
    x0, x1 = t["x"]
    z0, z1 = t["z"]
    paving(h, (x0, x1, z0, z1), t["y"], 8)

    # A kerb of long stones where the terrace meets the drop.
    def kerb(a, b, w=0.34, y=1.93):
        a, b = V(a), V(b)
        length = (b - a).length
        u = 0
        d = (b - a).normalized()
        q = X.rotation_difference(d)
        while u < length - 0.05:
            k = min(length - u, random.uniform(0.6, 1.1))
            h.stone(a + d * (u + k / 2) + Y * (y - 0.13 + random.uniform(-0.015, 0.015)), (k - 0.02, 0.3, w), vary(0xE6DBC6, 0.06), "Stone", q, 6, 0.025)
            u += k
    kerb((x0, 0, z1), (x1, 0, z1))
    kerb((x0, 0, z0 + 0.3), (x0, 0, z1 - 0.2))
    kerb((x1, 0, z0 + 1.6), (x1, 0, 4.1))


def inner(h):
    x0, x1 = s["x"]
    z0, z1 = s["z"]
    # Wide floor boards, worn pale along the bench.
    z = z0 + 0.3
    while z < z1 + 0.05:
        w = random.uniform(0.26, 0.38)
        x = x0 + 0.05
        while x < x1 - 0.05:
            k = min(x1 - x - 0.05, random.uniform(2.0, 3.6))
            h.board((x, FLOOR - 0.03, z + w / 2), (x + k - 0.008, FLOOR - 0.03, z + w / 2), w - 0.01, 0.06, vary(0xC79A66, 0.09), "Oak", Y, 0.008, 2)
            x += k
        z += w


def build():
    s.update(layout["workshop"])
    h = Make("Workshop")
    frame(h)
    walls(h)
    inner(h)
    h.finish()
    h = Make("Roof")
    tiles(h, True)
    tiles(h, False)
    ridge(h)
    h.finish()
    h = Make("Terrace")
    flags(h)
    h.finish()
