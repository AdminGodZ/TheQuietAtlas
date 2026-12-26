"""What fills the workshop: tools, models of other islands, the blue cabinet and the stove."""

from kit import *
from mathutils import Quaternion as Q
import studio
from garden import leafy
from places import bucket
from table import chisel, curl, jar, knob, plane

OAK, DARK, WARM, PALE = 0xB57B42, 0x6F452A, 0xC98F52, 0xDDB47C
BRASS, IRON, BLUE = 0xDDAA4C, 0x3D3B3C, 0x2E6F9E
FLOOR = 1.97


def long_bench(h):
    """The bench under the north windows, with models that wait for paint."""
    x0, x1, z0, z1, top = -9.1, -2.75, -6.02, -5.12, 2.86
    for j in range(3):
        w = (z1 - z0) / 3
        h.board((x0, top - 0.045, z0 + w * (j + 0.5)), (x1, top - 0.045, z0 + w * (j + 0.5)), w - 0.008, 0.09, vary(WARM, 0.08), "Oak", Y, 0.012, 8)
    for x in np.linspace(x0 + 0.2, x1 - 0.2, 5):
        for z in (z0 + 0.14, z1 - 0.14):
            h.board((x, FLOOR, z), (x, top - 0.09, z), 0.12, 0.12, vary(OAK, 0.06), "Oak", X, 0.016, 2)
        h.board((x, FLOOR + 0.24, z0 + 0.14), (x, FLOOR + 0.24, z1 - 0.14), 0.05, 0.1, OAK, "Oak", Y, 0.01)
    h.board((x0 + 0.1, top - 0.19, z1 - 0.12), (x1 - 0.1, top - 0.19, z1 - 0.12), 0.05, 0.18, OAK, "Oak", Y, 0.012, 8)
    # Boxes and timber underneath.
    for i, x in enumerate(np.arange(x0 + 0.6, x1 - 0.4, 0.72)):
        w, t = random.uniform(0.46, 0.6), random.uniform(0.26, 0.4)
        tone = [0xB98A55, 0x8C5B35, 0xC7A06A, 0x55798A, 0xA9713C][i % 5]
        for y in np.arange(0, t, 0.13):
            h.board((x - w / 2, FLOOR + 0.07 + y, z1 - 0.2), (x + w / 2, FLOOR + 0.07 + y, z1 - 0.2), 0.03, 0.12, vary(tone, 0.08), "Oak", Y, 0.008)
        h.board((x - w / 2, FLOOR + t, z1 - 0.42), (x + w / 2, FLOOR + t, z1 - 0.42), 0.46, 0.03, vary(tone, 0.08), "Oak", Y, 0.008)
    # A mushroom house, a frame for a pagoda, a spire of ice and a dome of ribs.
    mushroom(h, (-8.35, top, -5.6), 1.0)
    pagoda(h, (-6.0, top, -5.62))
    ice(h, (-4.45, top, -5.55))
    dome(h, (-3.35, top, -5.6))
    jar(h, (-7.25, top, -5.72), 0.08, 0.18, 0xC94F3A)
    jar(h, (-7.02, top, -5.62), 0.06, 0.12, 0xE6B24C)
    jar(h, (-5.25, top, -5.8), 0.07, 0.2, 0x5E8F73)
    plane(h, (-5.2, top, -5.32), -0.3, 0.9)
    for i in range(16):
        curl(h, (random.uniform(-7.2, -4.8), top, random.uniform(-5.5, -5.15)), random.uniform(0.025, 0.04), 1.4, 0.05)
    for i in range(46):
        curl(h, (random.uniform(-8.8, -3.4), FLOOR + 0.005, random.uniform(-5.0, -4.2)), random.uniform(0.03, 0.055), random.uniform(0.8, 1.7), random.uniform(0.04, 0.07), 0xE2B77C)


def plate(h, at, w, d, tone=OAK):
    h.slab(V(at) + Y * 0.025, (w, 0.05, d), tone, "Oak", None, 0.012)


def mushroom(h, at, k):
    plate(h, at, 0.9, 0.62)
    p = V(at) + Y * 0.05
    lathe(h, "Lime", p, [(0.26, 0), (0.2, 0.02), (0.13, 0.08), (0.105, 0.2), (0.1, 0.34), (0.13, 0.43), (0.16, 0.46)], 0xF3E8D2, None, 26)
    lathe(h, "Gloss", p + Y * 0.41, [(0.1, 0.02), (0.26, 0.0), (0.34, 0.015), (0.36, 0.05), (0.33, 0.13), (0.24, 0.22), (0.12, 0.28), (0.001, 0.3)], 0xC8432E, None, 34, [0.5, 0.65, 0.8, 1, 1.05, 1.1, 1.1, 1.1])
    for i in range(13):
        a, r = i * 2.4, 0.09 + 0.017 * i
        y = 0.3 - 1.65 * max(0, r - 0.05) ** 2 - 0.02
        h.ball(p + V((r * cos(a), 0.41 + y, r * sin(a))), (0.03, 0.03, 0.011), rgb(0xFBF5E6), "Paint", n=10, k=5)
    h.board(p + V((0.02, 0.0, 0.118)), p + V((0.02, 0.16, 0.108)), 0.075, 0.015, 0x7A4A28, "Oak", X, 0.004)
    for x, y in ((-0.05, 0.24), (0.07, 0.29)):
        h.ball(p + V((x, y, 0.095)), (0.025, 0.012, 0.03), rgb(0xF6C35C), "Paint", n=10, k=6)
    # A smaller one that is still bare wood.
    q = p + V((0.3, 0, 0.12))
    h.turn("Oak", q, [(0.07, 0), (0.045, 0.02), (0.035, 0.1), (0.05, 0.15), (0.12, 0.15), (0.115, 0.18), (0.06, 0.24), (0.001, 0.25)], rgb(PALE), Z.rotation_difference(Y), 22)


def pagoda(h, at):
    plate(h, at, 0.8, 0.66)
    p = V(at) + Y * 0.05
    y, w = 0.0, 0.42
    for j in range(3):
        for sx in (-1, 1):
            for sz in (-1, 1):
                h.board(p + V((sx * w * 0.4, y, sz * w * 0.4)), p + V((sx * w * 0.4, y + 0.2, sz * w * 0.4)), 0.022, 0.022, PALE, "Oak", X, 0.004)
        for s in (-1, 1):
            for v in (0.1, 0.19):
                h.board(p + V((-w * 0.45, y + v, s * w * 0.4)), p + V((w * 0.45, y + v, s * w * 0.4)), 0.016, 0.02, PALE, "Oak", Y, 0.004)
                h.board(p + V((s * w * 0.4, y + v, -w * 0.45)), p + V((s * w * 0.4, y + v, w * 0.45)), 0.016, 0.02, PALE, "Oak", Y, 0.004)
        # Only the lowest roof has its shingles; the others are still ribs.
        rows = []
        for f in np.linspace(0, 1, 6):
            k = w * 0.78 * (1 - f) + w * 0.3 * f
            yy = y + 0.2 + 0.09 * f**1.6 + 0.0
            row = []
            for i in range(32):
                a = tau * i / 32 + pi / 4
                m = max(abs(cos(a)), abs(sin(a)))
                corner = max(0, abs(sin(2 * a)) ** 8)
                row.append(tuple(p + V((k * cos(a) / m, yy + 0.03 * (1 - corner) * 0 + 0.035 * (abs(cos(a) * sin(a)) * 2) ** 6 * (1 - f), k * sin(a) / m))))
            rows.append(row)
        if j == 0:
            h.grid("Paint", rows, 0x4F7F78, wrap=True, flip=True)
            h.grid("Paint", rows, 0x9A6A3C, wrap=True)
        else:
            for i in range(0, 32, 2):
                h.tube([V(r[i]) for r in rows], 0.006, rgb(PALE), "Oak", 5)
            for r in (rows[0], rows[3]):
                h.tube([V(q) for q in r] + [V(r[0])], 0.006, rgb(PALE), "Oak", 5)
        y += 0.27
        w *= 0.78
    h.rod(p + Y * y, p + Y * (y + 0.2), 0.008, rgb(BRASS), "Brass", 0.003, 8)


def ice(h, at):
    plate(h, at, 0.72, 0.6)
    p = V(at) + Y * 0.05
    for x, z, t, r in ((0, 0, 0.62, 0.13), (-0.15, 0.06, 0.38, 0.1), (0.14, 0.05, 0.46, 0.1), (0.04, 0.16, 0.24, 0.09), (-0.24, 0.12, 0.17, 0.07), (0.25, 0.13, 0.2, 0.07)):
        n = 7
        pts, sh = [], []
        for f, k in ((0, 1.0), (0.45, 0.8), (0.8, 0.45), (1.0, 0.02)):
            pts.append([tuple(p + V((x + r * k * cos(tau * i / n + t * 9) * (1 + 0.2 * sin(i * 3 + t * 20)), t * f, z + r * k * sin(tau * i / n + t * 9)))) for i in range(n)])
            sh.append([[0.75 + 0.3 * f] * 3] * n)
        h.grid("Paint", pts, 0xCFE6EC, sh, wrap=True, face="out")
    lathe(h, "Paint", p, [(0.3, 0), (0.29, 0.02), (0.001, 0.035)], 0x6FA9BC, None, 22)


def dome(h, at):
    plate(h, at, 0.66, 0.62)
    p = V(at) + Y * 0.05
    for i in range(12):
        a = tau * i / 12
        h.tube([p + V((0.24 * cos(a) * cos(t), 0.12 + 0.26 * sin(t), 0.24 * sin(a) * cos(t))) for t in np.linspace(0, pi / 2, 8)], 0.007, rgb(PALE), "Oak", 5)
        h.rod(p + V((0.24 * cos(a), 0, 0.24 * sin(a))), p + V((0.24 * cos(a), 0.12, 0.24 * sin(a))), 0.012, rgb(PALE), "Oak", n=8)
    for t in (0.0, 0.5, 0.95):
        h.pipe(p + Y * (0.12 + 0.26 * sin(t)), 0.24 * cos(t), 0.008, rgb(PALE), "Oak", Z.rotation_difference(Y), 26, k=5)
    lathe(h, "Brass", p + Y * 0.38, [(0.05, 0), (0.03, 0.03), (0.05, 0.05), (0.02, 0.09), (0.001, 0.13)], rgb(BRASS), None, 14)


def airship(h):
    """An airship that will belong to another island: half its ribs are covered."""
    c = V((-7.35, 4.02, -2.35))
    q = Q(Y, 0.42) @ Q(Z, 0.07)
    at = lambda x, y, z: c + q @ V((x, y, z))
    L, R = 0.98, 0.34
    shape = lambda f: R * (1 - abs(f) ** 2.5) ** 0.62 * (1 - 0.12 * f)
    n = 24
    fs = np.linspace(-1, 1, 21)
    skin = [[tuple(at(L * f, shape(f) * sin(tau * i / n) * 0.98, shape(f) * cos(tau * i / n))) for i in range(n)] for f in fs[:13]]
    tone = [[rgb(0xE6DCC2 if (i // 3) % 2 else 0xC9553A) * (0.9 + 0.1 * sin(i))] * 1 for i in range(n)]
    h.grid("Cloth", skin, 0xFFFFFF, [[t[0] for t in tone]] * 13, wrap=True, face="out")
    within = [[tuple(c + (V(p) - c) * 0.975) for p in row] for row in skin]
    h.grid("Cloth", within, 0x8E7A5C, wrap=True, face="in")
    for i in range(0, n, 2):
        h.tube([at(L * f, shape(f) * sin(tau * i / n) * 0.965, shape(f) * cos(tau * i / n) * 0.985) for f in fs[11:]], 0.007, rgb(PALE), "Oak", 5)
    for f in (0.3, 0.52, 0.72, 0.88):
        k = shape(f)
        h.tube([at(L * f, k * sin(t) * 0.97, k * cos(t) * 0.985) for t in np.linspace(0, tau, 25)], 0.008, rgb(PALE), "Oak", 5)
    # Fins, a gondola like a rowing boat and four threads.
    for a in (0, pi / 2, pi, -pi / 2):
        d = V((0, sin(a), cos(a)))
        p = lambda u, v: at(-L * u, d.y * v, d.z * v)
        side = q @ V((0, cos(a), -sin(a))) * 0.007
        pts = [p(0.72, 0.2), p(1.06, 0.24), p(1.12, 0.42), p(0.92, 0.4)]
        h.part("Paint", [v + side for v in pts] + [v - side for v in pts], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 0x2E6F9E)
    hull = [[tuple(at(0.42 * f, -R - 0.17 + 0.1 * abs(v) ** 2, 0.1 * v * (1 - abs(f) ** 2.4) ** 0.6)) for v in np.linspace(-1, 1, 9)] for f in np.linspace(-1, 1, 13)]
    h.grid("Oak", hull, 0xA9693A)
    h.grid("Oak", hull, 0x8A5733, flip=True)
    for f in (-0.36, -0.12, 0.12, 0.36):
        for s in (-1, 1):
            h.rod(at(f, -R - 0.07, 0.08 * s), at(f, -R * 0.86, 0.13 * s), 0.004, rgb(0xCDB27C), "Paint", n=5)
    for f in (-0.6, 0.62):
        top = at(L * f, shape(f), 0)
        h.rod(top, V((top.x, 4.95, top.z)), 0.004, rgb(0xCDB27C), "Paint", n=5)
        h.board((top.x, 4.93, top.z - 0.5), (top.x, 4.93, -1.0), 0.05, 0.05, DARK, "Oak", Y, 0.01, 2)


def commission(h):
    """The next island, half built: cut contours on trestles, some still loose."""
    c = V((-6.6, 2.72, -3.55))
    for x in (-0.75, 0.75):
        for z in (-0.42, 0.42):
            for d in (-1, 1):
                h.board(c + V((x + 0.2 * d, -0.75, z * 1.1)), c + V((x + 0.03 * d, -0.06, z)), 0.05, 0.07, vary(OAK, 0.08), "Oak", X, 0.01)
        h.board(c + V((x, -0.04, -0.55)), c + V((x, -0.04, 0.55)), 0.08, 0.09, vary(OAK, 0.06), "Oak", Y, 0.012)
    h.slab(c + Y * 0.03, (2.1, 0.05, 1.3), WARM, "Oak", None, 0.012, 3)
    y = 0.056
    for j in range(8):
        k = 1 - 0.1 * j - 0.02 * j * j
        n = 44
        ring = []
        for i in range(n):
            a = tau * i / n
            r = k * (1 + 0.14 * sin(2 * a + 0.4) + 0.09 * sin(3 * a + 0.35 * j) + 0.04 * sin(7 * a + j))
            ring.append((0.86 * r * cos(a) - 0.05 * j, 0.52 * r * sin(a) - 0.02 * j))
        t = 0.062
        tone = vary([0xDDB47C, 0xC99A5E, 0xE7C795][j % 3], 0.05)
        rows = [[tuple(c + V((u * s, y + v, w * s))) for u, w in ring] for v, s in ((0, 0.995), (0.006, 1), (t - 0.006, 1), (t, 0.995))]
        h.grid("Oak", rows, tone, [[[q] * 3] * n for q in (0.6, 0.9, 1, 1.1)], wrap=True, face="out")
        h.part("Oak", rows[-1], [tuple(range(n - 1, -1, -1))], vary(PALE, 0.05), normals=[Y] * n, smooth=True)
        y += t
    # A few layers wait beside the hill; three trees are being tried on.
    for i, (x, z) in enumerate(((0.5, 0.28), (0.36, 0.33), (0.62, 0.1))):
        p = c + V((x, 0.18 + 0.03 * i, z))
        h.rod(p - Y * 0.02, p + Y * 0.1, 0.008, rgb(0x7A5636), "Paint", n=6)
        h.ball(p + Y * 0.15, (0.07, 0.07, 0.08), vary(0x5E9A35, 0.1), "Leaf", n=12, k=8)
    chisel(h, c + V((0.72, 0.075, 0.42)), c + V((0.35, 0.07, 0.52)))


def tools(h):
    """Tools on the wall between the windows, each on its own pegs."""
    z = -6.02
    x0, x1, y0, y1 = -6.52, -4.78, 3.12, 4.5
    h.board((x0, (y0 + y1) / 2 - 0.35, z), (x1, (y0 + y1) / 2 - 0.35, z), 0.04, 0.66, 0xB98A55, "Oak", Y, 0.012, 4)
    h.board((x0, (y0 + y1) / 2 + 0.34, z), (x1, (y0 + y1) / 2 + 0.34, z), 0.04, 0.68, 0xC29460, "Oak", Y, 0.012, 4)
    z += 0.035
    # Two saws.
    for at, long, turn in (((-6.05, 4.28, z), 0.72, -0.12), ((-5.95, 3.98, z), 0.6, 0.06)):
        q = Q(Z, turn)
        p = lambda u, v: V(at) + q @ V((u, v, 0))
        pts = [p(-long / 2, -0.03), p(long / 2, -0.075), p(long / 2, 0.075), p(-long / 2, 0.035)]
        n = len(pts)
        h.part("Steel", [v + Z * 0.004 for v in pts], [(0, 1, 2, 3)], 0xC8CDD0, normals=[Z] * 4, smooth=True)
        h.tube(arc([p(long / 2 - 0.02, 0.06), p(long / 2 + 0.08, 0.1), p(long / 2 + 0.17, 0.05), p(long / 2 + 0.16, -0.06), p(long / 2 + 0.06, -0.1), p(long / 2 - 0.02, -0.06)], 16), 0.022, rgb(0x8A4F2B), "Oak", 8)
    # Gouges in a rack, by size.
    for i in range(8):
        x = -5.38 + 0.072 * i
        k = 0.26 + 0.018 * i
        h.turn("Oak", (x, 4.36, z + 0.03), [(0.008, 0), (0.014, 0.01), (0.013, 0.09), (0.008, 0.11)], vary([0xC58B4E, 0x9C5E31, 0xD9A968][i % 3], 0.06), Z.rotation_difference(Y), 9)
        h.board((x, 4.36, z + 0.03), (x, 4.36 - k, z + 0.03), 0.013 + 0.001 * i, 0.007, 0xC3C8CC, "Steel", Z, 0.002)
    h.board((-5.44, 4.33, z + 0.03), (-4.82, 4.33, z + 0.03), 0.05, 0.025, DARK, "Oak", Y, 0.006)
    # A square, a mallet, two hammers, dividers and a coil of string.
    h.board((-6.42, 3.3, z + 0.01), (-6.42, 3.72, z + 0.01), 0.055, 0.02, 0x8A4F2B, "Oak", X, 0.005)
    h.board((-6.42, 3.7, z + 0.012), (-6.08, 3.7, z + 0.012), 0.045, 0.006, 0xC8CDD0, "Steel", Z, 0.002)
    h.rod((-5.86, 3.2, z + 0.05), (-5.86, 3.56, z + 0.05), 0.016, rgb(0xD9A968), "Oak", 0.013, 9)
    h.slab((-5.86, 3.64, z + 0.06), (0.24, 0.13, 0.11), 0xA9713C, "Oak", None, 0.014)
    for x, t in ((-5.62, 0.36), (-5.45, 0.3)):
        h.rod((x, 3.24, z + 0.04), (x, 3.24 + t, z + 0.04), 0.012, rgb(0xD9A968), "Oak", 0.01, 8)
        h.rod((x - 0.07, 3.24 + t, z + 0.04), (x + 0.06, 3.24 + t, z + 0.04), 0.021, rgb(0x55504E), "Steel", 0.012, 10)
    for d in (-1, 1):
        h.rod((-5.2, 3.72, z + 0.02), (-5.2 + 0.1 * d, 3.3, z + 0.02), 0.009, rgb(BRASS), "Brass", 0.003, 7)
    h.ball((-5.2, 3.72, z + 0.02), (0.022, 0.022, 0.022), rgb(BRASS), "Brass", n=10, k=6)
    for i in range(5):
        h.pipe((-4.95, 3.48, z + 0.02 + 0.012 * i), 0.09 + 0.004 * (i % 2), 0.009, vary(0xC94F3A, 0.06), "Cloth", None, 20, k=5)


def rack(h):
    """Long timber leans in the west corner, and a ladder goes up to the loft."""
    for i in range(13):
        x = -9.0 + 0.09 * (i % 7)
        z = -4.9 + 0.2 * (i % 5)
        h.board((x + 0.24, FLOOR, z + 0.1), (x - 0.02, FLOOR + random.uniform(2.1, 2.9), z), random.uniform(0.1, 0.2), 0.04, vary(random.choice([PALE, WARM, 0xE7C795, 0xA9713C]), 0.1), "Oak", X, 0.008, 3)
    for s in (-1, 1):
        h.board((-2.75, FLOOR, -4.2 + 0.24 * s), (-3.35, 5.2, -4.2 + 0.24 * s), 0.05, 0.09, OAK, "Oak", X, 0.01, 4)
    for i in range(9):
        f = (i + 0.7) / 9.6
        p = V((-2.75, FLOOR, -4.2)).lerp(V((-3.35, 5.2, -4.2)), f)
        h.rod(p - Z * 0.25, p + Z * 0.25, 0.021, vary(PALE, 0.06), "Oak", n=9)


def lantern(h, at):
    at = V(at)
    h.rod(at, at + Y * 0.42, 0.008, rgb(IRON), "Steel", n=6)
    lathe(h, "Brass", at - Y * 0.3, [(0.07, 0), (0.1, 0.015), (0.1, 0.04), (0.05, 0.055)], rgb(BRASS), None, 18)
    lathe(h, "Brass", at - Y * 0.06, [(0.105, 0), (0.1, 0.02), (0.05, 0.06), (0.03, 0.08), (0.001, 0.085)], rgb(BRASS), None, 18)
    lathe(h, "Pane", at - Y * 0.245, [(0.055, 0), (0.085, 0.06), (0.09, 0.12), (0.075, 0.19)], (1, 1, 1), None, 20)
    for i in range(4):
        a = tau * i / 4 + 0.4
        h.rod(at + V((0.098 * cos(a), -0.27, 0.098 * sin(a))), at + V((0.098 * cos(a), -0.05, 0.098 * sin(a))), 0.006, rgb(BRASS), "Brass", n=6)


CASE = {"x": (-3.84, -2.2), "z": (-1.86, -1.16), "y": (FLOOR, 4.44)}


def cabinet():
    """The blue cabinet. Its glass doors show what is locked away."""
    x0, x1 = CASE["x"]
    z0, z1 = CASE["z"]
    y0, y1 = CASE["y"]
    mid = 2.86
    h = Make("Cabinet")
    deep = (z0 + z1) / 2
    b = lambda a, c, w, t, tone=BLUE, m="Paint", up=Y, e=0.01, seg=2: h.board(a, c, w, t, vary(tone, 0.025, 0.01), m, up, e, seg)
    for x in (x0 + 0.03, x1 - 0.03):
        b((x, y0 + 0.1, deep), (x, y1 - 0.12, deep), z1 - z0, 0.06, up=X, seg=4)
    for y in (y0 + 0.14, mid - 0.03, 3.62, y1 - 0.15):
        b((x0 + 0.05, y, deep), (x1 - 0.05, y, deep), z1 - z0 - 0.06, 0.045, 0x6C9DB8 if y > 2.9 else BLUE)
    b((x0 + 0.05, (y0 + mid) / 2, z0 + 0.02), (x1 - 0.05, (y0 + mid) / 2, z0 + 0.02), 0.03, mid - y0 - 0.1)
    for i in range(6):
        w = (x1 - x0 - 0.1) / 6
        b((x0 + 0.05 + w * (i + 0.5), mid, z0 + 0.03), (x0 + 0.05 + w * (i + 0.5), y1 - 0.14, z0 + 0.03), 0.02, w - 0.006, 0xE9DCC0, up=Z)
    # Plinth with a cut-out, moulded top and a cornice.
    b((x0 - 0.02, y0 + 0.07, z1 - 0.01), (x1 + 0.02, y0 + 0.07, z1 - 0.01), 0.06, 0.15)
    for x in (x0 + 0.06, x1 - 0.06):
        h.turn("Paint", (x, y0 + 0.0, z1 - 0.03), [(0.05, 0), (0.062, 0.02), (0.05, 0.05), (0.06, 0.07)], rgb(BLUE) * 0.8, Z.rotation_difference(Y), 14)
    section = [(0.0, -0.13), (0.02, -0.13), (0.03, -0.09), (0.06, -0.05), (0.085, -0.035), (0.1, -0.03), (0.1, 0.0), (0.02, 0.012), (-0.2, 0.014)]
    rows = []
    for x, z, dx, dz in ((x0, z0, -1, 0), (x0, z1, -1, 1), (x1, z1, 1, 1), (x1, z0, 1, 0)):
        rows.append([(x + dx * u, y1 + v, z + dz * u) for u, v in section])
    h.grid("Paint", rows, 0x2A6592, [[[k] * 3 for k in (0.6, 0.8, 1, 0.8, 0.9, 1.1, 1.15, 1, 1)]] * 4, flip=True)
    h.part("Paint", [(x0 - 0.02, y1 + 0.013, z0), (x0 - 0.02, y1 + 0.013, z1), (x1 + 0.02, y1 + 0.013, z1), (x1 + 0.02, y1 + 0.013, z0)], [(0, 1, 2, 3)], 0x2A6592)
    # The lower half: two panelled doors, painted with a wreath of leaves.
    w = (x1 - x0 - 0.12) / 2
    for s in (-1, 1):
        c = (x0 + x1) / 2 + s * (w / 2 + 0.004)
        lo, hi = y0 + 0.18, mid - 0.07
        panel(h, c, lo, hi, w - 0.01, z1, None)
        for i in range(15):
            a = tau * i / 15
            p = V((c + 0.19 * cos(a), (lo + hi) / 2 + 0.17 * sin(a), z1 + 0.012))
            d = V((-sin(a + 0.5 * (-1) ** i), cos(a + 0.5 * (-1) ** i), 0))
            n = V((-d.y, d.x, 0))
            h.part("Paint", [p - d * 0.035, p + n * 0.014, p + d * 0.035, p - n * 0.014], [(0, 3, 2, 1)], [0xE8D9A8, 0xC9D08A, 0xD8C66A][i % 3], normals=[Z] * 4, smooth=True)
            if i % 3 == 0:
                h.ball(p + V((cos(a), sin(a), 0)) * 0.04, (0.013, 0.013, 0.006), rgb(0xC9432E), "Paint", n=8, k=5)
    # Things that live on its top.
    jar(h, (x0 + 0.3, y1 + 0.014, deep), 0.11, 0.26, 0xD9CDB6, "Gloss", 0.9)
    for i in range(3):
        h.turn("Cloth", (x1 - 0.55 + 0.1 * i, y1 + 0.06 + 0.09 * (i == 2) , deep - 0.25), [(0.045, 0), (0.046, 0.01), (0.046, 0.5), (0.03, 0.505)], vary(0xEFE4C8, 0.05), None, 14)
    h.finish()
    # Glazed doors. The lock sits on the right leaf and overlaps the left.
    lo, hi = mid + 0.0, y1 - 0.15
    for s, name in ((-1, "DoorLeft"), (1, "DoorRight")):
        hinge = (x0 + 0.05) if s < 0 else (x1 - 0.05)
        d = Make(name, (hinge, 0, z1 + 0.012))
        k = -s
        e = 0.085
        b2 = lambda a, c, ww, t, up=Y: d.board(a, c, ww, t, vary(0x3379A8, 0.02, 0.01), "Paint", up, 0.012, 2)
        b2((k * e / 2, lo, 0), (k * e / 2, hi, 0), 0.05, e, X)
        b2((k * (w - e / 2), lo, 0), (k * (w - e / 2), hi, 0), 0.05, e, X)
        b2((k * e, lo + e / 2, 0), (k * (w - e), lo + e / 2, 0), 0.05, e)
        b2((k * e, hi - e / 2, 0), (k * (w - e), hi - e / 2, 0), 0.05, e)
        b2((k * e, 3.62, 0), (k * (w - e), 3.62, 0), 0.035, 0.035)
        b2((k * w / 2, lo + e, 0), (k * w / 2, hi - e, 0), 0.03, 0.028, X)
        rows = [[(k * (e + (w - 2 * e) * i / 6), lo + e + (hi - lo - 2 * e) * j / 8, 0.004 * sin(i * 2 + j)) for i in range(7)] for j in range(9)]
        d.grid("Pane", rows, flip=k < 0)
        for y in (lo + 0.2, hi - 0.2):
            d.rod((0, y - 0.05, 0.018), (0, y + 0.05, 0.018), 0.017, rgb(BRASS), "Brass", n=10)
        if s > 0:
            lock(d, layout["places"]["lock"], hinge, z1 + 0.012)
        d.finish()


def lock(d, at, x, z):
    """A brass lock plate, far too grand for the cabinet, so nobody can miss it."""
    c = V((at[0] - x, at[1], 0.03))
    n = 48
    pts = []
    for i in range(n):
        a = tau * i / n
        r = 0.15 * (1 + 0.1 * cos(2 * a) * -1 + 0.13 * abs(cos(a * 3 + pi / 2)) ** 3)
        pts.append((r * cos(a) * 0.86, r * sin(a) * 1.28))
    rows = [[tuple(c + V((u * k, v * k, w))) for u, v in pts] for k, w in ((1.0, -0.006), (1.0, 0.01), (0.96, 0.018), (0.8, 0.019), (0.75, 0.026), (0.34, 0.032), (0.3, 0.03))]
    d.grid("Brass", rows, BRASS, [[[k] * 3] * n for k in (0.6, 0.9, 1.1, 0.9, 1.1, 1.05, 0.5)], wrap=True)
    d.turn("Night", c + Z * 0.029, [(0.047, 0), (0.001, 0.0005)], (0.6, 0.5, 0.4), None, 24)
    d.part("Night", [c + V(p) for p in ((-0.019, -0.03, 0.0305), (0.019, -0.03, 0.0305), (0.026, -0.105, 0.0305), (-0.026, -0.105, 0.0305))], [(3, 2, 1, 0)], (0.6, 0.5, 0.4))
    for a, k in ((0, 0.108), (pi, 0.108), (pi / 2, 0.165), (-pi / 2, 0.165)):
        d.pin(c + V((cos(a) * k, sin(a) * k, 0.018)), 0.013, 0xF0CD84, "Brass", Z)


def panel(h, c, lo, hi, w, z, tone):
    e = 0.09
    t = rgb(0x2E6F9E if tone is None else tone)
    for x in (c - w / 2 + e / 2, c + w / 2 - e / 2):
        h.board((x, lo, z), (x, hi, z), 0.05, e, vary(t, 0.02, 0.01), "Paint", X, 0.012, 2)
    for y in (lo + e / 2, hi - e / 2):
        h.board((c - w / 2 + e, y, z), (c + w / 2 - e, y, z), 0.05, e, vary(t, 0.02, 0.01), "Paint", Y, 0.012, 2)
    h.board((c, lo + e, z - 0.012), (c, hi - e, z - 0.012), w - 2 * e, 0.03, blend(t, 0x7FB0C4, 0.35), "Paint", Z, 0.01, 2)


def stove():
    """A small round stove of cast iron, with its door ajar and a fire inside."""
    x, top, z = layout["places"]["stove"]
    h = Make("Stove")
    y = FLOOR
    h.stone((x, y - 0.0, z), (1.15, 0.1, 1.05), 0xB9A98E, block=7, rough=0.02)
    y += 0.05
    r = 0.33
    for i in range(3):
        a = tau * i / 3 + 0.5
        h.tube(arc([(x + 0.33 * cos(a), y, z + 0.33 * sin(a)), (x + 0.38 * cos(a), y + 0.05, z + 0.38 * sin(a)), (x + 0.27 * cos(a), y + 0.2, z + 0.27 * sin(a))], 8), [0.045, 0.036, 0.033, 0.033, 0.035, 0.04, 0.046, 0.05], rgb(IRON), "Steel", 10)
    t = top - y
    # The barrel is left open in front, where the fire looks out.
    prof = [(0.2, 0.15), (0.31, 0.17), (0.35, 0.2), (0.35, 0.24), (0.325, 0.27), (0.315, 0.32), (0.315, 0.42), (0.315, 0.56), (0.32, 0.66), (0.345, 0.69), (0.35, 0.72), (0.345, 0.75), (0.32, 0.79), (0.3, 0.87), (0.33, t - 0.1), (0.375, t - 0.08), (0.385, t - 0.055), (0.375, t - 0.03)]
    prof = [(a, min(b, t - 0.02)) for a, b in prof]
    n = 48
    front = 0.55
    gap = 0.5
    rows, shade = [], []
    for rr, yy in prof:
        rows.append([(x + rr * sin(tau * i / n + front), y + yy, z + rr * cos(tau * i / n + front)) for i in range(n)])
        shade.append([[1.0]*3] * n)
    p = np.array(rows).reshape(-1, 3)
    fs = []
    for i in range(len(rows) - 1):
        for j in range(n):
            a = tau * (j + 0.5) / n
            a = min(a, tau - a)
            if a < gap and 5 <= i < 8:
                continue
            q = i * n + j
            k = i * n + (j + 1) % n
            fs.append((q, k, k + n, q + n))
    h.part("Steel", p, fs, IRON, smooth=True)
    # Fire bed and the frame of the opening.
    out = V((sin(front), 0, cos(front)))
    side = V((cos(front), 0, -sin(front)))
    lathe(h, "Glow", (x, y + 0.29, z), [(0.3, 0.0), (0.25, 0.03), (0.1, 0.06), (0.001, 0.06)], 0xFF8A30, None, 24)
    rows = [[(x + 0.3 * sin(front + a), y + v, z + 0.3 * cos(front + a)) for a in np.linspace(0.6, tau - 0.6, 24)] for v in (0.28, 0.68)]
    h.grid("Glow", rows, 0x8A2E10, face="in")
    for i in range(5):
        a = front + (i - 2) * 0.2
        h.rod((x + 0.325 * sin(a), y + 0.3, z + 0.325 * cos(a)), (x + 0.325 * sin(a), y + 0.4, z + 0.325 * cos(a)), 0.011, rgb(IRON), "Steel", n=7)
    for v in (0.3, 0.4, 0.575):
        h.tube([(x + 0.328 * sin(front + a), y + v, z + 0.328 * cos(front + a)) for a in np.linspace(-0.54, 0.54, 9)], 0.015, rgb(IRON), "Steel", 8)
    for a in (-0.54, 0.54):
        h.rod((x + 0.328 * sin(front + a), y + 0.3, z + 0.328 * cos(front + a)), (x + 0.328 * sin(front + a), y + 0.575, z + 0.328 * cos(front + a)), 0.017, rgb(IRON), "Steel", n=8)
    # Its little door stands open on two hinges.
    d0 = V((x, y, z)) + out * 0.3 - side * 0.2
    turn = (out * 0.85 - side * 0.5).normalized()
    rows = [[tuple(d0 + turn * (0.28 * u) + Y * (0.32 + 0.26 * v) + out.cross(Y) * 0.03 * sin(pi * u)) for u in np.linspace(0, 1, 6)] for v in (0, 1)]
    for f in (True, False):
        h.grid("Steel", rows, IRON, flip=f)
    h.ball(d0 + turn * 0.27 + Y * 0.45, (0.024, 0.024, 0.024), rgb(BRASS), "Brass", n=10, k=6)
    # The hot plate with its rings, the place for something small.
    lathe(h, "Steel", (x, top - 0.03, z), [(0.385, -0.02), (0.39, 0.0), (0.38, 0.02), (0.24, 0.022), (0.235, 0.016), (0.225, 0.016), (0.22, 0.026), (0.12, 0.028), (0.115, 0.02), (0.108, 0.02), (0.104, 0.029), (0.001, 0.03)], 0x4B494A, None, 40, [0.8, 1, 1.1, 1.05, 0.5, 0.5, 1.1, 1.05, 0.5, 0.5, 1.1, 1.1])
    # Pipe: up behind the plate, one elbow, through the porch roof with a hat.
    bx, bz = x + 0.0, z - 0.29
    pipe = [(bx, top - 0.06, bz), (bx, 3.9, bz), (bx, 4.4, bz), (bx, 4.86, bz), (bx, 5.35, bz), (bx, 5.7, bz)]
    h.tube(pipe, 0.085, rgb(IRON), "Steel", 18)
    for v in (top + 0.02, 3.62, 4.32, 5.62):
        h.ring((bx, v, bz), 0.105, 0.075, 0.05, rgb(IRON) * 1.2, "Steel", Z.rotation_difference(Y), 24, 0.01)
    for i in range(3):
        a = tau * i / 3
        h.rod((bx + 0.075 * cos(a), 5.68, bz + 0.075 * sin(a)), (bx + 0.075 * cos(a), 5.82, bz + 0.075 * sin(a)), 0.01, rgb(IRON), "Steel", n=6)
    lathe(h, "Steel", (bx, 5.8, bz), [(0.18, 0), (0.17, 0.012), (0.03, 0.1), (0.001, 0.105)], IRON, None, 22)
    # Logs beside it, and a poker.
    for j in range(4):
        for i in range(4 - (j > 1)):
            c = V((x - 0.86 - 0.17 * i - 0.08 * (j % 2), FLOOR + 0.12 + 0.145 * j, z - 0.02 + random.uniform(-0.03, 0.03)))
            rr = random.uniform(0.068, 0.084)
            h.turn("Oak", c - Z * 0.24, [(rr * 0.94, 0), (rr, 0.01), (rr * 1.03, 0.24), (rr, 0.47), (rr * 0.94, 0.48)], vary(0x7A5A40, 0.12), None, 11)
            for s in (0.482,):
                h.turn("Oak", c + Z * (s - 0.24), [(rr * 0.9, 0), (rr * 0.5, 0.002), (0.001, 0.003)], vary(0xE0BC86, 0.08), None, 11)
    h.finish()


def pots(h):
    """Geraniums at the posts, a rain barrel and a broom."""
    y = layout["terrace"]["y"] + 0.02
    for x, z, k, tone in ((-9.75, 0.35, 1.0, 0xD9402F), (-9.2, 0.62, 0.75, 0xE98A9A), (-5.75, -0.38, 0.8, 0xD9402F), (-1.6, -0.36, 0.95, 0xE8604A), (-1.15, -0.62, 0.7, 0xF3E9DA)):
        r = 0.2 * k
        lathe(h, "Tile", (x, y, z), [(r * 0.66, 0), (r * 0.7, 0.01), (r * 0.94, r * 1.5), (r * 1.08, r * 1.52), (r * 1.1, r * 1.82), (r * 0.96, r * 1.84), (r * 0.9, r * 1.66), (0.001, r * 1.66)], vary(0xC9673C, 0.08), None, 26, [0.7, 0.9, 1, 0.8, 1.1, 1.1, 0.5, 0.35])
        c = V((x, y + r * 1.75, z))
        g = np.random.default_rng(int(abs(x) * 100))
        for i in range(48):
            u = V((g.normal(), abs(g.normal()) * 0.8 + 0.1, g.normal())).normalized()
            leafy(h, c + V((u.x * r * 1.05, u.y * r * 1.25, u.z * r * 1.05)) * g.uniform(0.5, 1), r * 0.42, [0x4F8A34, 0x6BA046, 0x3F7430][i % 3])
        for i in range(8):
            a = i * 2.4
            p = c + V((r * 0.78 * cos(a) * (0.4 + 0.08 * i), r * (1.75 - 0.09 * i), r * 0.78 * sin(a) * (0.4 + 0.08 * i)))
            h.rod(c + (p - c) * 0.3, p, 0.006, rgb(0x5E8F45), "Leaf", n=5)
            for j in range(9):
                b = V((g.normal(), g.normal() * 0.7 + 0.2, g.normal())).normalized() * r * 0.23
                h.ball(p + b, (r * 0.11, r * 0.11, r * 0.09), vary(tone, 0.1), "Leaf", n=5, k=3)
    # The barrel takes the rain from the roof.
    x, z = -1.35, -1.35
    n = 14
    for i in range(n):
        a0, a1 = tau * (i + 0.03) / n, tau * (i + 0.97) / n
        rows, sh = [], []
        for v, k, s in ((0, 0.86, 0.6), (0.25, 0.97, 0.95), (0.5, 1.0, 1.0), (0.75, 0.97, 1.0), (0.98, 0.87, 1.05), (0.98, 0.79, 0.9), (0.8, 0.82, 0.3)):
            rows.append([(x + 0.36 * k * cos(a), y + 0.95 * v, z + 0.36 * k * sin(a)) for a in (a0, (a0 + a1) / 2, a1)])
            sh.append([[s] * 3] * 3)
        h.grid("Oak", rows, vary(0x9C7048, 0.1), sh, face=(cos(a0), 0, sin(a0)))
    for v, k in ((0.12, 0.93), (0.36, 0.995), (0.64, 0.995), (0.87, 0.93)):
        h.ring((x, y + 0.95 * v, z), 0.36 * k + 0.008, 0.36 * k - 0.012, 0.045, rgb(0x5B5552), "Steel", Z.rotation_difference(Y), 32, 0.003)
    h.turn("Night", (x, y + 0.78, z), [(0.3, 0), (0.001, 0.0005)], (1, 1, 1), Z.rotation_difference(Y), 24)
    # A broom against the west post, and a bucket of offcuts.
    a, b = V((-7.32, y + 0.02, 0.0)), V((-7.12, y + 1.55, -0.72))
    h.rod(a.lerp(b, 0.26), b, 0.016, rgb(PALE), "Oak", 0.014, 9)
    d = (a - b).normalized()
    for i in range(44):
        s = V((random.gauss(0, 0.05), 0, random.gauss(0, 0.03)))
        h.rod(a.lerp(b, 0.3) + s * 0.25, a + s * 1.6 + d * random.uniform(-0.05, 0.03), 0.006, vary(0xC9A256, 0.12), "Paint", 0.004, 4)
    h.pipe(a.lerp(b, 0.26), 0.035, 0.012, rgb(0xC94F3A), "Cloth", Z.rotation_difference(d), 14, k=5)
    bucket(h, (-6.35, y, -0.42), 0.2, 0.34, 0x9C7048)
    for i in range(9):
        a = i * 2.4
        h.board((-6.35 + 0.06 * cos(a), y + 0.08, -0.42 + 0.06 * sin(a)), (-6.35 + 0.17 * cos(a), y + 0.45 + 0.03 * (i % 4), -0.42 + 0.17 * sin(a)), 0.05, 0.025, vary(PALE, 0.1), "Oak", X, 0.005)


def build():
    h = Make("Inside")
    long_bench(h)
    airship(h)
    commission(h)
    tools(h)
    rack(h)
    lantern(h, (-3.75, 4.45, 0.08))
    lantern(h, (-8.3, 4.4, 0.08))
    pots(h)
    h.finish()
    cabinet()
    stove()
