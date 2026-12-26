"""The great gong in its carved frame, the prayer wheel beside it, and the long horns."""

from math import cos, pi, sin, tau
from studio import V, Q, X, Y, Z, UP, Model, between, dims, scale, white
from kit import Town, bar, chance, column, finial, plate, snowcap, sweep, valance
from stuff import cobalt, lime, malachite, maroon, ochre, plank, saffron, shell, slab, soot, vermilion

tilt = Q(Y, 0.1)


def cloud(h, at, s, turn=1, c=cobalt, rim=ochre, deep=0.09):
    """A scroll cloud: three curls cut from thick board, edged with gold."""
    with h.push(at):
        for x, y, r in ((0, 0, 0.2), (0.24, 0.12, 0.17), (0.44, 0.02, 0.13), (0.16, -0.14, 0.12)):
            p = V((x * turn * s, y * s, 0))
            h.turn("Joinery", p - Z * deep / 2, [(r * s * 0.94, 0), (r * s, 0.012), (r * s, deep - 0.012), (r * s * 0.94, deep)], c, None, 26)
            line = []
            for k in range(22):
                f = k / 21
                a = f * tau * 1.35 + 0.4
                q = r * s * (0.9 - 0.72 * f)
                line.append(p + V((turn * q * cos(a), q * sin(a), deep / 2 + 0.006)))
            h.tube(line, 0.013 * s + 0.003, white, "Gilt", 6)


def frame():
    at, r, high = dims["gong"]["at"], dims["gong"]["radius"], dims["gong"]["height"]
    h = Town("GongFrame")
    with h.push(at, tilt):
        w = r + 0.38
        # Stepped plinth with a lotus band.
        for half, deep, y, t, c, m in ((w + 0.5, 0.62, 0, 0.13, slab, "Slab"), (w + 0.38, 0.52, 0.13, 0.12, lime, "Limewash")):
            sweep(h, m, (-half, half, -deep, deep), [(-0.02, y), (0, y + 0.02), (0, y + t - 0.02), (-0.02, y + t), (-deep, y + t + 0.004)], c, 0.06, 0.5, 0.005, cap=True)
        for i in range(22):
            x = ((i + 0.5) / 22 - 0.5) * (2 * w + 0.7)
            h.ball((x, 0.19, 0.525), (0.062, 0.048, 0.022), (vermilion, malachite)[i % 2], "Joinery", n=9, k=5)
        top = high + r + 0.3
        for s in (-1, 1):
            x = s * w
            # Feet like a temple gate: a shoe of wood on each side of the post.
            for z in (-1, 1):
                pts = [(0, 0), (0.42, 0), (0.44, 0.07), (0.34, 0.12), (0.26, 0.24), (0.14, 0.3), (0.09, 0.46), (0, 0.5)]
                plate(h, "Joinery", pts, -0.055, 0.055, cobalt, at=(x, 0.25, 0), rot=Q(Y, -z * pi / 2))
            h.turn("Joinery", (x, 0.25, 0), [(0.125, 0), (0.115, 0.4), (0.1, top - 0.3)], vermilion, UP, 20)
            for y in (0.42, 0.52, 1.35, top - 0.42):
                h.turn("Gilt", (x, 0.25 + y, 0), [(0.118, -0.028), (0.137, 0), (0.118, 0.028)], white, UP, 20)
            # A small dragon's worth of gilded vine climbs each post.
            line = [(x + 0.13 * cos(k * 0.42), 0.85 + k * 0.045, 0.13 * sin(k * 0.42)) for k in range(26)]
            h.tube(line, [0.017 + 0.008 * sin(pi * k / 25) for k in range(26)], white, "Gilt", 6)
            for k in range(3, 24, 4):
                p = V(line[k])
                d = V((p.x - x, 0, p.z)).normalized()
                h.ball(p + d * 0.03 + Y * 0.02, (0.03, 0.045, 0.02), white, "Gilt", n=8, k=5)
            cloud(h, (x + s * 0.1, top - 0.2, 0), 0.6, s)
            cloud(h, (x - s * 0.12, top - 0.3, 0), 0.5, -s, malachite)
        # The beam sweeps up at both ends and carries the bells that count the rounds.
        beam = [(-w - 0.42, top + 0.17), (-w - 0.24, top + 0.08), (-w, top + 0.04), (0, top + 0.03), (w, top + 0.04), (w + 0.24, top + 0.08), (w + 0.42, top + 0.17)]
        under = [(x, y - 0.2 + 0.05 * (abs(x) > w)) for x, y in beam]
        plate(h, "Joinery", under + beam[::-1], -0.12, 0.12, vermilion)
        plate(h, "Joinery", under[::-1] + beam, -0.12, 0.12, vermilion, rot=Q(Y, pi), at=(0, 0, 0))
        h.tube([(x, y + 0.02, 0) for x, y in beam], 0.055, white, "Gilt", 8)
        for z in (-1, 1):
            h.tube([(x, y + 0.03, z * 0.125) for x, y in under], 0.02, white, "Gilt", 6)
        for i in range(9):
            x = (i - 4) * w / 4.6
            h.turn("Gilt", (x, top - 0.07, 0.118), [(0.07, 0), (0.074, 0.012), (0.055, 0.02), (0.045, 0.014), (0.02, 0.026), (0.002, 0.03)], white, None, 16)
        snowcap(h, (-0.66, top + 0.075, 0), 0.75, 0.2, 0.06)
        snowcap(h, (0.7, top + 0.08, 0), 0.8, 0.2, 0.07)
        # A flaming jewel in the middle.
        c = V((0, top + 0.1, 0))
        h.turn("Gilt", c, [(0.22, 0), (0.24, 0.03), (0.14, 0.09), (0.09, 0.12)], white, UP, 20)
        h.ball(c + Y * 0.24, (0.13, 0.14, 0.13), 0x2B8E8E, "Eyes", n=24, k=14)
        for i in range(9):
            a = pi * (i / 8 * 1.5 - 0.25)
            d = V((cos(a), sin(a), 0))
            s = 1 + 0.55 * sin(a) ** 3
            q = c + Y * 0.24
            h.tube([q + d * 0.12, q + d * 0.2 * s + X * 0.03, q + d * 0.27 * s, q + d * 0.36 * s + X * 0.02], [0.032, 0.036, 0.022, 0.004], white, "Gilt", 7)
        # Iron eyes for the ropes of the gong.
        for s in (-1, 1):
            h.pipe((s * 0.52, top - 0.2, 0), 0.055, 0.018, white, "Iron", Q(Y, pi / 2), 14)
        for i in range(5):
            h.pipe(((i - 2) * 0.33, top - 0.185, 0.17), 0.028, 0.008, white, "Iron", n=10, k=5)
            h.rod(((i - 2) * 0.33, top - 0.12, 0.1), ((i - 2) * 0.33, top - 0.155, 0.17), 0.01, white, "Iron", n=6)
    h.finish()

    h = Model("Gong")
    drop = 0.22 + r
    ring = [(r * a, b) for a, b in ((0.0015, 0.115), (0.07, 0.112), (0.13, 0.095), (0.175, 0.06), (0.2, 0.035), (0.225, 0.03), (0.24, 0.04), (0.255, 0.03), (0.4, 0.026), (0.56, 0.024), (0.575, 0.036), (0.59, 0.036), (0.605, 0.024), (0.74, 0.02), (0.84, 0.024), (0.86, 0.034), (0.88, 0.02), (0.94, 0.004), (0.985, -0.025), (1.0, -0.06), (0.985, -0.16), (0.955, -0.165), (0.95, -0.06), (0.9, -0.035), (0.4, -0.012), (0.0015, -0.01))]
    n = 84
    vs, fs, tones = [], [], []
    for j, (q, z) in enumerate(ring):
        for i in range(n):
            a = tau * i / n
            f = q / r
            vs.append((q * cos(a), q * sin(a) - drop, z))
            bright = 1.0 if f < 0.24 else 0.8 if f < 0.6 else 0.7 if f < 0.86 else 1.0
            tones.append(scale(white, bright * (0.93 + 0.07 * sin(23 * a + 9 * f))))
            if j:
                p, k = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, k + n, k))
    h.part("Bell", vs, fs, colors=tones, smooth=True)
    # Two rings of lotus petals, beaten out from behind.
    for count, r0, r1, wide, high, turn in ((16, 0.27, 0.585, 0.105, 0.05, 0.0), (16, 0.3, 0.54, 0.06, 0.03, 0.5)):
        for k in range(count):
            a = tau * (k + turn) / count
            d, side = V((cos(a), sin(a), 0)), V((-sin(a), cos(a), 0))
            vs, fs, tones = [], [], []
            m, w = 9, 6
            for j in range(m + 1):
                v = j / m
                half = wide * r * sin(pi * min(1, 0.16 + 0.84 * v)) ** 0.75 * (1 - 0.25 * v)
                for i in range(w + 1):
                    u = 2 * i / w - 1
                    lift = (1 - u * u) ** 0.5 * (0.45 + 0.55 * v) * sin(pi * min(1, 0.1 + 0.9 * v)) ** 0.5
                    rib = 0.25 * max(0, 1 - 6 * abs(u))
                    p = d * r * (r0 + (r1 - r0) * v) + side * half * u + V((0, -drop, 0.004 + high * r * (lift - rib * lift)))
                    vs.append(p)
                    tones.append(scale(white, 0.62 + 0.45 * lift))
                    if i and j:
                        q = j * (w + 1) + i
                        fs.append((q - w - 2, q - 1, q, q - w - 1))
            h.part("Bell", vs, fs, colors=tones, smooth=True)
    for k in range(40):
        a = tau * k / 40
        h.ball((cos(a) * r * 0.725, sin(a) * r * 0.725 - drop, 0.02), (r * 0.017,) * 3, white, "Bell", n=7, k=4)
    for s in (-1, 1):
        x = s * 0.52
        y = (r * r * 0.86 - x * x) ** 0.5 - drop
        rope = [(x, 0.02, 0.05), (x, -0.06, 0.03), (x, y + 0.1, 0.02), (x, y, 0.03), (x, y - 0.05, -0.02), (x, y + 0.03, -0.08), (x, y + 0.14, -0.05), (x, -0.06, -0.03), (x, 0.02, -0.05), (x, 0.045, 0), (x, 0.02, 0.05)]
        h.tube(rope, 0.026, vermilion, "Weave", 8)
        h.ball((x, y + 0.13, 0.0), (0.05, 0.045, 0.055), vermilion, "Weave", n=10, k=6)
        for k in range(9):
            a = tau * k / 9
            h.tube([(x + 0.02 * cos(a), y + 0.1, 0.07 + 0.02 * sin(a)), (x + 0.035 * cos(a), y - 0.02, 0.085 + 0.035 * sin(a)), (x + 0.045 * cos(a), y - 0.2, 0.085 + 0.04 * sin(a))], [0.011, 0.012, 0.008], scale(vermilion, 0.8 + 0.05 * k), "Weave", 5)
    h.finish()

    h = Model("Counter")
    h.tube([(0, 0, 0), (0, -0.09, 0)], 0.007, 0xC9A86C, "Weave", 5)
    h.turn("Gilt", (0, -0.24, 0), [(0.062, 0), (0.066, 0.008), (0.05, 0.03), (0.04, 0.075), (0.03, 0.11), (0.012, 0.125), (0.01, 0.15)], white, UP, 18)
    h.tube([(0, -0.17, 0), (0, -0.25, 0)], 0.006, white, "Iron", 5)
    h.ball((0, -0.26, 0), (0.016,) * 3, white, "Iron", n=8, k=5)
    h.finish()


def wheel():
    x, y, z = dims["wheel"]
    h = Town("WheelHouse")
    with h.push((x, y, z), Q(Y, -0.12)):
        sweep(h, "Slab", (-0.72, 0.72, -0.72, 0.72), [(0, 0), (0, 0.1), (-0.03, 0.13), (-0.5, 0.135)], slab, 0.05, 0.4, 0.008, cap=True)
        for a in (-1, 1):
            for b in (-1, 1):
                column(h, (a * 0.58, 0.12, b * 0.58), 1.48, 0.05)
        for s in (-1, 1):
            h.beam((-0.68, 1.54, s * 0.58), (0.68, 1.54, s * 0.58), 0.11, 0.1, maroon, "Joinery", 0.01)
            h.beam((s * 0.58, 1.55, -0.68), (s * 0.58, 1.55, 0.68), 0.11, 0.1, maroon, "Joinery", 0.01)
        with h.push((0, 0, 0.62)):
            valance(h, 1.12, 0.15, 0.02, 1.5)
        for k in range(4):
            r = 0.86 - 0.2 * k
            t = 1.62 + 0.1 * k
            sweep(h, "Slab", (-r, r, -r, r), [(-0.04, t), (0, t + 0.005), (0, t + 0.03), (-0.21, t + 0.12)], scale(slab, 0.8 + 0.08 * k), 0.03, 0.26, 0.01, cap=k == 3)
        sweep(h, "Drift", (-0.58, 0.58, -0.58, 0.58), [(0.02, 1.74), (0.0, 1.79), (-0.18, 1.87), (-0.36, 1.98), (-0.5, 2.03)], white, 0.08, 0.2, 0.016, cap=True)
        finial(h, (0, 2.0, 0), 0.34)
        h.rod((0, 0.13, 0), (0, 0.22, 0), 0.06, white, "Iron", n=12)
    h.finish()
    h = Model("Drum")
    h.turn("Gilt", (0, 0, 0), [(0.05, 0), (0.38, 0.03), (0.43, 0.06), (0.44, 0.1), (0.42, 0.13), (0.415, 0.16)], white, UP, 48)
    h.turn("Joinery", (0, 0, 0), [(0.412, 0.15), (0.412, 1.0)], 0x8E1F1D, UP, 48)
    h.turn("Gilt", (0, 0, 0), [(0.415, 0.98), (0.42, 1.0), (0.44, 1.04), (0.43, 1.08), (0.38, 1.12), (0.1, 1.17), (0.04, 1.25), (0.04, 1.42)], white, UP, 48)
    for y in (0.4, 0.74):
        h.turn("Gilt", (0, y, 0), [(0.413, -0.018), (0.428, -0.01), (0.428, 0.01), (0.413, 0.018)], white, UP, 48)
    # Three rows of raised ornament, so that a turn of the drum can be seen.
    for row, (y, n) in enumerate(((0.275, 9), (0.57, 7), (0.87, 9))):
        for k in range(n):
            a = tau * k / n
            q = Q(Y, pi / 2 - a)
            c = V((cos(a) * 0.414, y, sin(a) * 0.414))
            s = 1.25 if row == 1 else 0.85
            for j in range(5):
                t = pi * (j / 4 - 0.5) * 1.35
                d = V((sin(t), cos(t), 0))
                h.ball(c + q @ (d * 0.05 * s), (0.02 * s, 0.05 * s, 0.013), white, "Gilt", q @ Q(Z, -t), 9, 5)
            h.ball(c + q @ V((0, -0.035 * s, 0.006)), (0.028 * s, 0.024 * s, 0.016), white, "Gilt", q, 9, 5)
            h.tube([c + q @ V((f * 0.085 * s, (-0.07 + 0.02 * abs(f)) * s, 0.004)) for f in (-1, -0.4, 0.4, 1)], 0.008, white, "Gilt", 5)
    # Handles worn bright by paws.
    for k in range(6):
        a = tau * k / 6
        d = V((cos(a), 0, sin(a)))
        h.rod(d * 0.4 + Y * 0.075, d * 0.6 + Y * 0.075, 0.018, 0xC08A54, "Plank", n=8)
        h.ball(d * 0.61 + Y * 0.075, (0.03, 0.03, 0.03), white, "Gilt", n=10, k=6)
    h.pipe((0, 0.075, 0), 0.53, 0.013, white, "Gilt", UP, 44, k=6)
    h.finish()


def mallet():
    h = Model("Mallet")
    h.tube([(0, -0.62, 0), (0, 0.2, 0.0), (0, 0.98, 0.0)], [0.03, 0.026, 0.03], 0x7C4A2C, "Plank", 9)
    for k in range(9):
        h.pipe((0, -0.5 + 0.035 * k, 0), 0.031, 0.011, vermilion, "Weave", UP, 14, k=5)
    h.turn("Weave", (0, 0.86, 0), [(0.03, 0), (0.15, 0.03), (0.185, 0.1), (0.185, 0.26), (0.15, 0.33), (0.05, 0.36)], 0xEDE3CF, UP, 24)
    for k in range(10):
        a = tau * k / 10
        p = [(0.155 * cos(a), 0.89, 0.155 * sin(a)), (0.19 * cos(a + 0.3), 0.97, 0.19 * sin(a + 0.3)), (0.19 * cos(a + 0.6), 1.1, 0.19 * sin(a + 0.6)), (0.15 * cos(a + 0.9), 1.19, 0.15 * sin(a + 0.9))]
        h.tube(p, 0.01, vermilion, "Weave", 5)
    h.pipe((0, 0.87, 0), 0.05, 0.022, vermilion, "Weave", UP, 16, k=6)
    h.finish()


def horns():
    """Two long horns rest on a stand and point out over the clouds."""
    h = Town("Horns")
    start, end = V((-1.2, 18.28, -0.4)), V((-3.7, 18.0, 1.5))
    way = (end - start).normalized()
    q = Z.rotation_difference(way)
    across = V((way.z, 0, -way.x)).normalized()
    n = (end - start).length
    for s in (-1, 1):
        a = start + across * s * 0.36
        h.turn("Gilt", a, [(0.02, 0.01), (0.03, -0.03), (0.052, -0.045), (0.05, -0.03), (0.025, 0)], white, q, 18)
        # Three tubes slide into each other for the road.
        for f, g, r0, r1, m in ((0.0, 0.34, 0.026, 0.045, "Bell"), (0.32, 0.64, 0.05, 0.068, "Iron"), (0.62, 0.95, 0.072, 0.1, "Bell")):
            h.turn(m, a + way * n * f, [(r0, 0), (r1, n * (g - f))], white if m != "Iron" else 0xC9D0DA, q, 24)
            h.turn("Gilt", a + way * n * g, [(r1, -0.07), (r1 * 1.16, -0.055), (r1 * 1.2, -0.02), (r1 * 1.34, 0.0), (r1 * 1.2, 0.03), (r1, 0.045)], white, q, 24)
            for k in range(7):
                t = tau * k / 7
                h.ball(a + way * n * (g - 0.035) + q @ V((cos(t) * r1 * 1.1, sin(t) * r1 * 1.1, 0)), (0.013,) * 3, (0xC22F26, 0x1E8F86)[k % 2], "Eyes", n=7, k=4)
        mouth = a + way * n * 0.95
        h.turn("Bell", mouth, [(0.098, 0), (0.108, 0.08), (0.135, 0.17), (0.185, 0.25), (0.25, 0.3)], white, q, 36)
        h.turn("Gilt", mouth, [(0.243, 0.285), (0.262, 0.3), (0.255, 0.318), (0.238, 0.306)], white, q, 36)
        h.turn("Joinery", mouth, [(0.243, 0.302), (0.178, 0.25), (0.125, 0.17), (0.09, 0.05), (0.001, 0.04)], 0x3A1A10, q, 36)
    # The players stand on boards with a carpet, clear of the snow.
    with h.push((-0.86, 17.8, -0.68), q0(across)):
        for k in range(6):
            h.box((0, 0.13, -0.4 + 0.16 * k), (1.36, 0.1, 0.15), scale(0x8A5C3C, 0.85 + 0.07 * (k % 3)), "Plank", 0.01)
        h.box((0, 0.19, 0), (1.22, 0.025, 0.8), maroon, "Weave", 0.008)
        h.box((0, 0.198, 0), (1.1, 0.018, 0.68), ochre, "Weave", 0.006)
        h.box((0, 0.203, 0), (1.02, 0.016, 0.6), cobalt, "Weave", 0.006)
    # A low carved trestle carries both of them near the edge.
    m = start + way * n * 0.52
    foot = 17.79
    with h.push((m.x, foot, m.z), q0(across)):
        t = m.y - foot
        for s in (-1, 1):
            h.beam((s * 0.36, 0, 0), (s * 0.36, t - 0.09, 0), 0.075, 0.075, vermilion, "Joinery", 0.012)
            h.beam((s * 0.36, 0.03, -0.2), (s * 0.36, 0.03, 0.2), 0.08, 0.06, maroon, "Joinery", 0.012)
            h.tube([(s * 0.36 - 0.12, t + 0.02, 0), (s * 0.36 - 0.08, t - 0.06, 0), (s * 0.36, t - 0.09, 0), (s * 0.36 + 0.08, t - 0.06, 0), (s * 0.36 + 0.12, t + 0.02, 0)], 0.03, white, "Gilt", 8)
        h.beam((-0.4, t * 0.45, 0), (0.4, t * 0.45, 0), 0.07, 0.09, cobalt, "Joinery", 0.012)
        for k in range(5):
            h.ball((-0.24 + 0.12 * k, t * 0.45, 0.04), (0.03, 0.026, 0.012), (ochre, shell)[k % 2], "Joinery", n=9, k=5)
    h.finish()


def q0(side):
    """Turns x towards a level direction."""
    return X.rotation_difference(side)


def build():
    frame()
    wheel()
    mallet()
    horns()
