"""Bastions of dry stone, the pillar that holds each lamp, and both kinds of lamp."""

from math import cos, pi, sin, tau
from studio import V, Q, X, Y, Z, UP, Model, bez, dims, scale, white
from kit import Town, chance, flight, lantern, plate, snowcap, sweep
from ground import hook, lamp, lamps, stand
from stuff import cobalt, lime, malachite, maroon, ochre, saffron, shell, slab, vermilion


def bastion(h, at, seed):
    with h.push(at):
        floor = -stand
        # Courses of flat stones, each a little further in than the one below.
        for k in range(5):
            r = 0.62 - 0.018 * k
            y = floor - 0.98 + 0.19 * k
            n = 12
            turn = chance.uniform(0, tau)
            for i in range(n):
                a = turn + tau * i / n
                if sin(a) < -0.75:
                    continue
                w = tau * r / n
                h.box((cos(a) * (r - 0.09), y + 0.09, sin(a) * (r - 0.09)),
                      (w * chance.uniform(0.9, 1.1), 0.18 * chance.uniform(0.9, 1.06), 0.24 + chance.uniform(-0.02, 0.05)),
                      scale(slab, chance.uniform(0.62, 1.05)), "Slab", 0.03, Q(Y, pi / 2 - a) @ Q(Z, chance.uniform(-0.03, 0.03)))
        h.turn("Slab", (0, floor - 1.0, 0), [(0.5, 0), (0.5, 0.95)], 0x3A3540, UP, 20)
        h.turn("Slab", (0, floor - 0.06, 0), [(0.6, -0.01), (0.68, 0.0), (0.7, 0.035), (0.67, 0.07), (0.6, 0.078)], scale(slab, 1.05), UP, 28)
        # Snow lies where nobody stands.
        for i, a in enumerate((0.5, 1.5, 2.6)):
            snowcap(h, (cos(a + 0.4) * 0.52, floor + 0.012, sin(a + 0.4) * 0.52), 0.42, 0.2, 0.05, Q(Y, pi / 2 - a - 0.4))
        h.box((0, floor - 0.02, -1.0), (1.1, 0.1, 1.5), slab, "Slab", 0.02)
        for s in (-1, 1):
            h.box((s * 0.58, floor + 0.13, -1.05), (0.13, 0.3, 1.3), lime, "Limewash", 0.025)
            h.box((s * 0.58, floor + 0.3, -1.05), (0.18, 0.05, 1.36), maroon, "Twigs", 0.012)
        pillar(h)


def pillar(h):
    """A lotus pillar with an iron collar. Everything about it is slim, so that strings pass."""
    f = -stand
    h.turn("Limewash", (0, f, 0), [(0.33, 0), (0.34, 0.09), (0.3, 0.11), (0.3, 0.17), (0.24, 0.21), (0.185, 0.3), (0.165, 0.5), (0.185, 0.68), (0.25, 0.79), (0.3, 0.85), (0.31, 0.9), (0.28, 0.93)], lime, UP, 28)
    for y, r, c in ((0.24, 0.215, vermilion), (0.72, 0.2, cobalt), (0.76, 0.232, ochre)):
        h.turn("Joinery", (0, f + y, 0), [(r, -0.018), (r + 0.016, 0), (r, 0.018)], c, UP, 28)
    for k in range(12):
        a = tau * k / 12
        d = V((cos(a), 0, sin(a)))
        c = (vermilion, malachite)[k % 2]
        h.ball(d * 0.28 + Y * (f + 0.845), (0.062, 0.05, 0.022), c, "Joinery", Q(Y, pi / 2 - a) @ Q(X, 0.5), 9, 5)
    # The collar that the strings are tied to.
    h.turn("Iron", (0, -0.335, 0), [(0.27, 0), (0.345, 0.0), (0.355, 0.03), (0.345, 0.06), (0.27, 0.06)], white, UP, 28)
    h.turn("Slab", (0, -0.28, 0), [(0.3, 0), (0.33, 0.012), (0.32, 0.04), (0.22, 0.05)], 0xB9B2BA, UP, 28)


def butter():
    """The filling with its wick, apart, because it burns down and is poured again."""
    h = Model("Butter")
    r = 0.36
    h.turn("Butter", (0, -0.05, 0), [(r, 0.0), (r * 0.99, 0.045), (r * 0.72, 0.062), (r * 0.3, 0.056), (0.012, 0.075)], white, UP, 28)
    h.tube([(0, 0, 0), (0.004, 0.06, 0), (0.014, 0.1, 0.004)], [0.026, 0.024, 0.012], 0x2A1C18, "Weave", 7)
    h.finish()


def clay():
    h = Model("Clay")
    profile = [(0.17, 0), (0.2, 0.02), (0.18, 0.05), (0.15, 0.08), (0.2, 0.12), (0.34, 0.19), (0.43, 0.29), (0.46, 0.37),
               (0.475, 0.4), (0.465, 0.43), (0.43, 0.435), (0.41, 0.41), (0.385, 0.34), (0.3, 0.3)]
    n = 40
    vs, fs, tones = [], [], []
    for j, (r, y) in enumerate(profile):
        for i in range(n):
            a = tau * i / n
            # Pinched by hand: never quite round, and glazed only down to where it ran.
            k = r * (1 + 0.012 * sin(3 * a + 1) + 0.008 * sin(5 * a))
            vs.append((k * cos(a), y + 0.008 * sin(2 * a + 0.5) * (y > 0.2) - 0.24, k * sin(a)))
            run = 0.27 + 0.055 * sin(4 * a) + 0.03 * sin(9 * a + 2)
            c = 0x64382A if y > run else 0xCF9A73
            tones.append(scale(c, 0.9 + 0.1 * sin(7 * a + 20 * y)))
            if j:
                p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, q + n, q))
    h.part("Terracotta", vs, fs, colors=tones, smooth=True)
    for y in (0.235, 0.255):
        h.pipe((0, y - 0.24, 0), 0.392 + (y - 0.235) * 1.5, 0.007, 0x51301F, "Terracotta", UP, 36, k=5)
    h.turn("Terracotta", (0, -0.04, 0), [(0.37, 0.08), (0.3, 0.02), (0.01, 0.0)], 0x1C1210, UP, 28)
    h.finish()


def petal(h, a, y0, r0, r1, t, w, curl):
    """One embossed lotus petal: broad and full, its tip turned a little outwards."""
    d, s = V((cos(a), 0, sin(a))), V((-sin(a), 0, cos(a)))
    vs, fs, tones = [], [], []
    m, n = 9, 6
    for j in range(m + 1):
        v = j / m
        r = r0 + (r1 - r0) * sin(pi / 2 * min(1, v * 1.15)) + curl * v**6
        y = y0 + t * v
        # Widest a little above the middle, and round almost up to the point.
        half = w * (0.55 + 0.45 * sin(pi * min(1, v / 0.62) / 2)) * max(0.0, 1 - max(0.0, (v - 0.55) / 0.45) ** 2.4) ** 0.6 + 0.002
        for i in range(n + 1):
            u = 2 * i / n - 1
            # A rolled edge and a rib down the middle catch the light.
            swell = 0.03 * (1 - u * u) + 0.012 * max(0, 1 - 5 * abs(u)) * sin(pi * v) + 0.01 * abs(u) ** 6
            vs.append(d * (r + swell - 0.35 * half * u * u) + s * (u * half) + Y * y)
            tones.append(0.62 + 0.3 * v + 0.12 * (1 - abs(u)) + 0.16 * (abs(u) > 0.9))
            if i and j:
                k = j * (n + 1) + i
                fs.append((k - n - 2, k - 1, k, k - n - 1))
    h.part("Lotus", vs, fs, colors=tones, smooth=True)


def lotus():
    h = Model("Lotus")
    h.turn("Lotus", (0, -0.24, 0), [(0.3, 0), (0.33, 0.02), (0.32, 0.05), (0.24, 0.085), (0.13, 0.13), (0.085, 0.19), (0.08, 0.24), (0.13, 0.27), (0.145, 0.3), (0.13, 0.33), (0.075, 0.36), (0.07, 0.4), (0.12, 0.45), (0.25, 0.53), (0.33, 0.63), (0.355, 0.75), (0.37, 0.835), (0.385, 0.85), (0.37, 0.865), (0.345, 0.85), (0.32, 0.72)], white, UP, 36)
    for k in range(16):
        a = tau * k / 16
        h.ball((cos(a) * 0.305, -0.2, sin(a) * 0.305), (0.028,) * 3, white, "Lotus", n=8, k=5)
    # Two rows of petals hold the bowl, and a third hangs down over the stem.
    for k in range(9):
        petal(h, tau * (k + 0.5) / 9, 0.18, 0.1, 0.37, 0.43, 0.15, 0.035)
    for k in range(9):
        petal(h, tau * k / 9, 0.16, 0.12, 0.4, 0.33, 0.15, 0.075)
    for k in range(9):
        petal(h, tau * k / 9, 0.175, 0.08, 0.25, -0.12, 0.085, 0.03)
    for k in range(10):
        a = tau * (k + 0.25) / 10
        h.ball((cos(a) * 0.147, 0.06, sin(a) * 0.147), (0.02,) * 3, (vermilion, 0x2FB3A2)[k % 2], "Eyes", n=8, k=5)
    h.turn("Terracotta", (0, 0.2, 0), [(0.335, 0.31), (0.3, 0.2), (0.2, 0.125), (0.01, 0.1)], 0x1C1210, UP, 28)
    h.finish()


def rime():
    """Snow and soot on the rim of a bowl that lies on its side. The thick part is on top."""
    h = Model("Rime")
    n = 40
    path, thick = [], []
    for i in range(n + 1):
        a = tau * i / n
        top = 0.5 - 0.5 * sin(a)
        path.append((0.455 * cos(a), 0.205 + 0.01 * sin(5 * a), 0.455 * sin(a)))
        thick.append(0.016 + 0.05 * top**1.5 * (1 + 0.22 * sin(7 * a) + 0.12 * sin(13 * a + 1)))
    h.tube(path, thick, white, "Drift", 9)
    h.finish()


def scarf():
    """A white silk scarf around the pillar: this one was lit by hand."""
    h = Model("Scarf")
    n = 34
    for j, (y, r) in enumerate(((-0.72, 0.225), (-0.665, 0.215), (-0.61, 0.22))):
        ring = [((r + 0.012 * sin(5 * a + j)) * cos(a), y + 0.022 * sin(a * 2 + j), (r + 0.012 * sin(5 * a + j)) * sin(a)) for a in (tau * i / n for i in range(n + 1))]
        h.tube(ring, 0.034, white, "Weave", 7)
    h.ball((0.05, -0.66, 0.25), (0.085, 0.07, 0.06), white, "Weave", n=14, k=8)
    for s, l, lean in ((-1, 0.72, -0.1), (1, 0.62, 0.22)):
        vs, fs, tones = [], [], []
        rows, cols = 12, 6
        for j in range(rows + 1):
            v = j / rows
            for i in range(cols + 1):
                u = i / cols - 0.5
                half = 0.05 + 0.085 * min(1, v * 2.4)
                fold = 0.03 * sin(u * 13 + v * 5 + s)
                vs.append((0.05 + lean * v + u * 2 * half + 0.03 * sin(v * 6 + s), -0.67 - l * v, 0.29 + 0.05 * sin(v * 2.4) + fold))
                tones.append(0.86 + 0.16 * sin(u * 13 + v * 5 + s) if v < 0.94 else 0.62)
                if i and j:
                    k = j * (cols + 1) + i
                    fs.append((k - cols - 2, k - 1, k, k - cols - 1))
        h.part("Weave", vs, fs, colors=tones, smooth=True)
    h.finish()


def build():
    h = Town("Bastions")
    # And a small light for the court, so that its people are not left in the dark.
    lantern(h, (-2.62, 0.9, 6.5), 0.62)
    for i, at in enumerate(lamps()):
        bastion(h, at, i)
    for i, j in dims["strings"]:
        for p, c in ((hook(i, j), lamp(i)), (hook(j, i), lamp(j))):
            d = (p - c - Y * -0.3).normalized()
            h.pipe(p, 0.034, 0.011, white, "Iron", Q(Y, pi / 2) @ Q(Y, -0.0), 10, k=5)
            h.rod(p - d * 0.06, p - d * 0.02, 0.014, white, "Iron", n=6)
    h.finish()
    clay()
    lotus()
    butter()
    rime()
    scarf()
