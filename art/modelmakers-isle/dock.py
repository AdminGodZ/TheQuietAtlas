"""The dock with its boat, the broken bridge and the pier."""

from kit import *

OAK, SILVER = 0xB57B42, 0xB3A187
STONE = [0xE2D6BF, 0xD6C8AC, 0xEBE1CD, 0xCDBF9F, 0xE0CFA9]


def harbour():
    d = layout["dock"]
    x0, x1 = d["x"]
    z0, z1 = d["z"]
    top, low = d["quay"], d["floor"]
    h = Make("Harbour")
    wall = [0xE6DAC2, 0xDCCDAF, 0xEFE6D3, 0xD2C3A2]
    # Two arms and the head of the dock, faced with big squared stones.
    high = top - 0.16 - (low - 0.35)
    base = low - 0.35
    arm = 0.95
    for a, u, w in (
        ((x0, base, z1 + 0.55), -Z, z1 - z0 + 0.55), ((x1, base, z0), Z, z1 - z0 + 0.55),
        ((x0 - arm, base, z0 - 0.7), Z, z1 - z0 + 1.25), ((x1 + arm, base, z1 + 0.55), -Z, z1 - z0 + 1.25),
        ((x0 - arm, base, z1 + 0.55), X, arm), ((x1, base, z1 + 0.55), X, arm),
    ):
        h.masonry(a, u, Y, w, high, wall, (), 0.42, 0.045, "Stone", 0xCBBB9A, 0.95)
    h.masonry((x0, base, z0), X, Y, x1 - x0, high, wall, (), 0.42, 0.045, "Stone", 0xCBBB9A, 0.95)
    # Coping, rounded by ropes.
    def coping(a, b, w):
        a, b = V(a), V(b)
        n = max(1, round((b - a).length / 0.82))
        q = X.rotation_difference((b - a).normalized())
        for i in range(n):
            c = a.lerp(b, (i + 0.5) / n)
            h.stone(c, ((b - a).length / n - 0.015, 0.24, w), vary(random.choice(wall), 0.05), "Stone", q, 7, 0.02)
    y = top - 0.12
    for x in (x0 - 0.2, x1 + 0.2):
        coping((x, y, z0 - 0.35), (x, y, z1 + 0.6), 0.46)
    for x in (x0 - arm + 0.17, x1 + arm - 0.17):
        coping((x, y - 0.01, z0 - 0.6), (x, y - 0.01, z1 + 0.6), 0.4)
    coping((x0 + 0.02, y, z0 - 0.21), (x1 - 0.02, y, z0 - 0.21), 0.48)
    # A bed of mortar fills the joints between them.
    h.board((x0 - 0.3, top - 0.115, z0 - 0.21), (x1 + 0.3, top - 0.115, z0 - 0.21), 0.42, 0.17, 0xB5A584, "Stone", Y, 0.01, 6)
    for x in (x0 - 0.2, x1 + 0.2):
        h.board((x, top - 0.115, z0 - 0.35), (x, top - 0.115, z1 + 0.58), 0.4, 0.17, 0xB5A584, "Stone", Y, 0.01, 8)
    for x in (x0 - arm / 2, x1 + arm / 2):
        h.board((x, top - 0.16, z0 - 0.6), (x, top - 0.16, z1 + 0.5), 0.5, 0.1, 0xD8C9A8, "Stone", Y, 0.01, 8)
    # Iron rings, bollards, a ladder.
    for x, z in ((x0 - 0.45, 1.4), (x0 - 0.45, 4.2), (x1 + 0.45, 1.4), (x1 + 0.45, 4.2)):
        lathe(h, "Steel", (x, top - 0.1, z), [(0.13, 0), (0.135, 0.03), (0.09, 0.06), (0.08, 0.2), (0.12, 0.26), (0.135, 0.3), (0.1, 0.345), (0.001, 0.36)], rgb(0x4A4B50), None, 18)
    x = x1 - 0.03
    for s in (-1, 1):
        h.rod((x, top + 0.05, 1.05 + 0.17 * s), (x, low + 0.1, 1.05 + 0.17 * s), 0.018, rgb(0x5A5552), "Steel", n=8)
    for i in range(7):
        h.rod((x, low + 0.25 + 0.27 * i, 0.88), (x, low + 0.25 + 0.27 * i, 1.22), 0.014, rgb(0x5A5552), "Steel", n=7)
    # The bed of the dock: ribbed mud with weed, shells and a forgotten anchor.
    rows, shade = [], []
    for i in range(34):
        z = z0 + (z1 - z0) * i / 33
        row, tones = [], []
        for j in range(20):
            x = x0 + (x1 - x0) * j / 19
            p = np.array([x, 0, z])
            u = abs(j / 9.5 - 1)
            y = low + 0.2 * u**2.4 + 0.035 * sin(9 * z + 2.2 * sin(1.4 * x)) + 0.07 * float(noise(p, 0.8, 3))
            row.append((x, y, z))
            tones.append(blend(0xC2A373, 0x7E6A4B, float(step(-0.3, 0.7, noise(p, 0.9, 6)))) * (0.85 + 0.15 * u))
        rows.append(row)
        shade.append(tones)
    h.grid("Mud", rows, colors=np.array(shade), flip=True)
    r = np.random.default_rng(12)
    for i in range(34):
        x, z = r.uniform(x0 + 0.15, x1 - 0.15), r.uniform(z0 + 0.15, z1 - 0.15)
        size = r.uniform(0.05, 0.16)
        h.stone((x, low + 0.05 + 0.1 * abs(x - 7.8) / 1.4, z), (size, size * 0.6, size * 0.85), vary(random.choice([0xCDBE9E, 0x9C8E74, 0xE8DCC6]), 0.1), "Stone", None, 2.6, 0.08, 2)
    # Cradle blocks for the keel.
    b = layout["boat"]["dry"]
    for z in (-0.95, 0.0, 0.95):
        h.slab((b[0], low + 0.03, b[2] + z), (0.7, 0.14, 0.2), vary(0x9C7A52, 0.1), "Oak", None, 0.014)
    # Stop logs keep the sea out. Iron straps and a lifting ring on each leaf.
    h.finish()
    for side, name in ((-1, "GateWest"), (1, "GateEast")):
        x = x0 if side < 0 else x1
        g = Make(name, (x, 0, z1 + 0.2))
        w = (x1 - x0) / 2 - 0.01
        s = -side
        for i in range(5):
            u = s * w * (i + 0.5) / 5
            g.board((u, low - 0.05, 0), (u, top - 0.12 + 0.02 * (i % 2), 0), 0.13, w / 5 - 0.008, vary(0x8E5F37, 0.09), "Oak", X, 0.012, 3)
        for y in (low + 0.3, 0.02, top - 0.42):
            g.board((0, y, -0.1), (s * w, y, -0.1), 0.07, 0.15, 0x7A4F2D, "Oak", Y, 0.014, 2)
            g.board((0, y, 0.071), (s * w * 0.86, y, 0.071), 0.012, 0.075, 0x4A4B50, "Steel", Y, 0.004)
            for i in range(5):
                g.pin((s * w * (0.08 + 0.17 * i), y, 0.078), 0.018, 0x6A6A6C, "Steel", Z)
        g.board((s * 0.05, low, -0.02), (s * 0.05, top + 0.02, -0.02), 0.17, 0.17, 0x7A4F2D, "Oak", X, 0.03, 3)
        # The balance beam that swings the leaf.
        g.board((-s * 0.5, top + 0.12, -0.02), (s * w * 0.8, top + 0.06, -0.02), 0.15, 0.17, 0xA9764A, "Oak", Y, 0.024, 3)
        g.board((-s * 0.56, top + 0.121, -0.02), (-s * 0.2, top + 0.111, -0.02), 0.172, 0.192, 0xE9E1CF, "Paint", Y, 0.02, 2)
        for u in (0.0, 0.62):
            g.board((s * (u - 0.03), top + 0.105 - 0.045 * u, -0.02), (s * (u + 0.03), top + 0.105 - 0.045 * u, -0.02), 0.166, 0.186, 0x4A4B50, "Steel", Y, 0.004)
        g.finish()


def boat():
    """A clinker boat with a mast. Its planks overlap and its paint is worn."""
    long = layout["boat"]["length"]
    h = Make("Boat")
    L = long / 2
    def half(f):
        # f from -1 at the stern to 1 at the stem: beam, keel and sheer.
        beam = 0.6 * (1 - max(0, f) ** 2.6) ** 0.8 * (1 - 0.34 * max(0, -f) ** 2.4)
        keel = 0.03 + 0.17 * max(0, f) ** 7 + 0.07 * max(0, -f) ** 3
        sheer = 0.62 + 0.2 * max(0, f) ** 2 + 0.1 * max(0, -f) ** 2
        return beam, keel, sheer

    def rake(f, y):
        """The planks end on a stem that curves back under the bow."""
        return f * L - 0.2 * L * max(0, 1 - max(0, y) / 0.62) ** 2.2 * max(0, (f - 0.25) / 0.75) ** 2

    strakes = 7
    fs = np.linspace(-1, 1, 33)
    tones = [0x8E3524, 0x8E3524, 0xF3ECDC, 0xF6F0E2, 0xF3ECDC, 0xF6F0E2, 0x2E6F9E]
    for side in (-1, 1):
        for k in range(strakes):
            rows, shade = [], []
            for f in fs:
                beam, keel, sheer = half(f)
                def at(t, lift=0):
                    w = beam * sin(min(1, t) * pi / 2) ** 0.8
                    y = keel + (sheer - keel) * (1 - cos(min(1, t) * pi / 2)) ** 0.92
                    return w + lift, y
                a, b = at(k / strakes, 0.016), at((k + 1) / strakes, 0.0)
                m = ((a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2)
                rows.append([(side * u, v, rake(f, v)) for u, v in ((a[0], a[1] - 0.006), (a[0] + 0.005, a[1] + 0.002), m, b)])
                worn = 0.95 + 0.06 * sin(11 * f + k * 3)
                shade.append([[0.55] * 3, [1.02 * worn] * 3, [worn] * 3, [0.92 * worn] * 3])
            h.grid("Paint", rows, tones[k], shade, face=X * side - Y * 0.3)
        # Inside skin and ribs.
        rows = []
        for f in fs:
            beam, keel, sheer = half(f)
            up = [keel + 0.03 + (sheer - keel - 0.03) * (1 - cos(t * pi / 2)) ** 0.92 for t in np.linspace(0, 1, 8)]
            rows.append([(side * max(0, beam * sin(t * pi / 2) ** 0.8 - 0.022), y, rake(f, y) * 0.985) for t, y in zip(np.linspace(0, 1, 8), up)])
        h.grid("Oak", rows, 0xC08A50, face=Y - X * side)
        for f in np.linspace(-0.82, 0.8, 11):
            beam, keel, sheer = half(f)
            path = [V((side * max(0.0, beam * sin(t * pi / 2) ** 0.8 - 0.035), keel + 0.035 + (sheer - keel - 0.03) * (1 - cos(t * pi / 2)) ** 0.92, f * L)) for t in np.linspace(0, 1, 8)]
            h.tube(path, 0.016, rgb(0xA8743F), "Oak", 6)
        rail = []
        for f in fs:
            beam, keel, sheer = half(f)
            rail.append(V((side * (beam + 0.006), sheer + 0.008, f * L)))
        h.tube(rail, 0.026, rgb(0xC98F52), "Oak", 8)
    # Stem, keel, transom.
    beam, keel, sheer = half(1)
    stem = [V((0, half(f)[1] - 0.014, rake(f, half(f)[1]))) for f in np.linspace(0.5, 1, 14)]
    stem += [V((0, y, rake(1, y) + 0.012 + 0.03 * max(0, (y - sheer) / 0.13))) for y in np.linspace(keel + 0.03, sheer + 0.13, 14)]
    h.tube(stem, 0.036, rgb(0xA8743F), "Oak", 8)
    h.board((0, -0.02, -L * 1.0), (0, -0.02, L * 0.6), 0.06, 0.08, 0xA8743F, "Oak", Y, 0.012, 4)
    beam, keel, sheer = half(-1)
    h.board((0, keel + 0.03, -L - 0.005), (0, sheer + 0.02, -L - 0.005), 0.045, beam * 1.8, 0x2E6F9E, "Paint", X, 0.012, 3)
    # Thwarts, a mast with its boom, the furled sail and a coil of rope.
    for f in (-0.55, 0.05, 0.45):
        beam, keel, sheer = half(f)
        h.board((-beam + 0.04, sheer - 0.18, f * L), (beam - 0.04, sheer - 0.18, f * L), 0.2, 0.035, vary(0xC98F52, 0.06), "Oak", Y, 0.01)
    # A small deck in the bow for whoever is on the look-out, and a crook for the lamp.
    for i in range(-3, 4):
        x = i * 0.118
        ends = [f for f in np.linspace(0.55, 0.985, 60) if half(f)[0] - 0.03 > abs(x) + 0.045]
        if ends:
            h.board((x, half(0.55)[2] - 0.075, 0.55 * L), (x, half(ends[-1])[2] - 0.1, ends[-1] * L), 0.112, 0.026, vary(0xC98F52, 0.07), "Oak", Y, 0.006, 3)
    beam, keel, sheer = half(0.55)
    h.board((-beam + 0.03, sheer - 0.11, 0.55 * L), (beam - 0.03, sheer - 0.11, 0.55 * L), 0.05, 0.07, 0xA8743F, "Oak", Y, 0.008)
    top = half(1)[2] + 0.1
    hook = arc([(0, top - 0.22, L * 1.0), (0, top + 0.12, L * 1.055), (0, top + 0.4, L * 1.09), (0, top + 0.52, L * 1.16), (0, top + 0.47, L * 1.225), (0, top + 0.4, L * 1.215)], 26)
    h.tube(hook, 0.0135, rgb(0x4A4B50), "Steel", 8)
    # A pair of oars lies ready on the thwarts.
    for x, tone in ((-0.3, 0xE8E0CE), (-0.4, 0x3F8076)):
        a, b = V((x, 0.545, -0.74 * L)), V((x * 0.62, 0.5, 0.52 * L))
        h.rod(a.lerp(b, 0.24), b, 0.021, rgb(0xD9B27A), "Oak", 0.018, 9)
        h.board(a, a.lerp(b, 0.27), 0.115, 0.02, tone, "Paint", Y, 0.008, 4)
    # The ring for the chain in the stern.
    h.pipe((0, 0.5, -L - 0.045), 0.05, 0.012, rgb(0x5E5F64), "Steel", None, 18, k=6)
    h.ball((0, 0.55, -L - 0.03), (0.024, 0.024, 0.02), rgb(0x5E5F64), "Steel", n=10, k=7)
    m = V((0, 0.12, 0.45 * L))
    h.turn("Oak", m, [(0.045, 0), (0.05, 0.4), (0.044, 1.6), (0.03, 2.5), (0.04, 2.52), (0.036, 2.58), (0.001, 2.61)], rgb(0xD9B27A), Z.rotation_difference(V((0, 1, -0.05)).normalized()), 14)
    boom0, boom1 = m + V((0, 0.78, -0.09)), V((0, 0.98, -L * 0.92))
    h.rod(boom0, boom1, 0.026, rgb(0xD9B27A), "Oak", 0.02, 10)
    n = 26
    roll = [boom0.lerp(boom1, 0.03 + 0.9 * i / n) + Y * (0.075 + 0.01 * sin(i * 1.9)) for i in range(n + 1)]
    h.tube(roll, [0.03 + 0.045 * sin(pi * min(1, 0.12 + i / n)) * (1 - 0.2 * (i % 4 == 0)) for i in range(n + 1)], rgb(0xE9DFC8), "Cloth", 10)
    for i in range(3, n, 4):
        d = (roll[min(n, i + 1)] - roll[i - 1]).normalized()
        h.pipe(roll[i] - Y * 0.02, 0.066, 0.007, rgb(0xC94F3A), "Cloth", Z.rotation_difference(d), 14, k=5)
    for a in (V((0.56, 0.62, 0.35 * L)), V((-0.56, 0.62, 0.35 * L)), V((0, 0.92, L))):
        h.rod(m + V((0, 2.38, -0.12)), a, 0.006, rgb(0xB59A6B), "Cloth", n=5)
    h.tube([m + V((0, 2.38, -0.12)), boom1], 0.006, rgb(0xB59A6B), "Cloth", 5)
    flag = [[tuple(m + V((0.05 * sin(5.2 * u + 0.6) * u, 2.5 - 0.2 * v * (1 - 0.82 * u) - 0.05 * u + 0.02 * sin(6 * u), -0.16 - 0.72 * u))) for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 22)]
    shade = [[rgb(0xC94F3A)[:3] if v < 2 or v > 2 else rgb(0xF3ECDC)[:3] for v in range(5)] for _ in range(22)]
    h.grid("Cloth", flag, colors=np.array(shade))
    h.finish()


def bridge():
    b = layout["bridge"]
    a0, a1 = V(b["from"]), V(b["to"])
    d = (a1 - a0).normalized()
    side = d.cross(Y).normalized()
    h = Make("Bridge")
    q = X.rotation_difference(d)
    for end, s in ((a0, 1), (a1, -1)):
        # Abutments of squared stone with a sill for the planks.
        for j in range(4):
            for i in (-1, 0, 1):
                h.stone(end - d * s * 0.28 + side * i * 0.55 - Y * (0.16 + 0.36 * j) + d * s * 0.05 * j, (0.72, 0.35, 0.54), vary(random.choice(STONE), 0.06), "Stone", q, 6, 0.03)
        for i in (-1, 1):
            p = end - d * s * 0.1 + side * i * 0.76
            h.board(p - Y * 0.3, p + Y * 0.86, 0.16, 0.16, vary(OAK, 0.06), "Oak", X, 0.026, 3)
            h.ball(p + Y * 0.9, (0.1, 0.06, 0.1), rgb(0x7A4F2D), "Oak", n=14, k=8)
            # The old hand ropes hang down, frayed where they broke.
            rope = arc([p + Y * 0.72, p + d * s * 0.18 + Y * 0.42, p + d * s * 0.26 - Y * 0.1, p + d * s * (0.3 + 0.05 * i) - Y * 0.75], 14)
            h.tube(rope, 0.026, rgb(0xC9AA6E), "Cloth", 7)
            for k in range(6):
                h.rod(rope[-1], rope[-1] + V((random.gauss(0, 0.05), -0.13, random.gauss(0, 0.05))), 0.007, rgb(0xDCC38C), "Cloth", 0.002, 4)
            h.pipe(p + Y * 0.72, 0.105, 0.026, rgb(0xC9AA6E), "Cloth", Z.rotation_difference(Y), 14, k=6)
        # What is left of the deck: a few planks, the last one snapped.
        for k, (u, drop, long) in enumerate(((0.1, 0, 1.3), (0.31, 0.012, 1.26), (0.53, 0.06, 0.72))):
            c = end + d * s * u - Y * (0.02 + drop)
            shift = side * (0.28 if k == 2 else 0)
            h.board(c - side * long / 2 + shift, c + side * long / 2 + shift - Y * 0.14 * (k == 2), 0.19, 0.05, vary(SILVER, 0.1), "Oak", Y, 0.01, 2)
    h.finish()


pier_line = ((1.66, 4.62), (5.05, 7.05))


def pier():
    h = Make("Pier")
    a, b = V((pier_line[0][0], 0, pier_line[0][1])), V((pier_line[1][0], 0, pier_line[1][1]))
    d = (b - a).normalized()
    side = V((-d.z, 0, d.x))
    long = (b - a).length
    y = 1.4
    n = 21
    for i in range(n):
        p = a + d * (long * (i + 0.5) / n)
        w = 1.2 + random.uniform(-0.05, 0.05)
        h.board(p - side * w / 2 + Y * y, p + side * w / 2 + Y * (y + random.gauss(0, 0.006)), long / n - 0.02, 0.055, vary(0xC2AE8E, 0.1), "Oak", Y, 0.01, 2)
        for s in (-1, 1):
            h.pin(p + side * 0.46 * s + Y * (y + 0.028), 0.012, 0x6A6A6C, "Steel", Y)
    for s in (-1, 1):
        h.board(a + side * 0.46 * s + Y * (y - 0.09), b + side * 0.46 * s + Y * (y - 0.09), 0.12, 0.13, 0x8A6844, "Oak", Y, 0.014, 6)
        for f in (0.12, 0.5, 0.94):
            p = a + d * long * f + side * 0.52 * s
            high = y + (0.42 if f > 0.2 else 0.3)
            lean = V((random.gauss(0, 0.02), 0, random.gauss(0, 0.02)))
            rows = [(0.105, -0.9), (0.105, 0.15), (0.1, 0.4), (0.096, high - 0.05), (0.075, high), (0.001, high + 0.012)]
            lathe(h, "Oak", p + lean, rows, vary(0x9C7C56, 0.08), None, 16, [0.4, 0.45, 0.85, 1.05, 1.15, 1.15])
            h.board(p - Y * 0.1 - side * 0.04 * s, p - side * (1.0 * s) + Y * (y - 0.18), 0.05, 0.09, 0x7D5F3E, "Oak", Y, 0.01) if s > 0 and f > 0.2 else None
    # A mooring rope, and a crab pot at the far end.
    p = a + d * long * 0.94 - side * 0.52
    for i in range(4):
        h.pipe(p + Y * (y + 0.16 + 0.04 * i), 0.122, 0.021, vary(0xD9C08C, 0.05), "Cloth", Z.rotation_difference(Y), 18, k=6)
    c = a + d * long * 0.86 + side * 0.24 + Y * (y + 0.03)
    ribs = 7
    for i in range(ribs):
        u = (i / (ribs - 1) - 0.5) * 0.5
        h.tube([c + d * u + side * 0.17 * cos(t) + Y * 0.24 * sin(t) for t in np.linspace(0, pi, 10)], 0.011, rgb(0x9C7C56), "Oak", 6)
    for t in np.linspace(0, pi, 7):
        q = side * 0.172 * cos(t) + Y * 0.243 * sin(t)
        h.rod(c + q - d * 0.26, c + q + d * 0.26, 0.006, rgb(0xC7B486), "Cloth", n=5)
    h.finish()
