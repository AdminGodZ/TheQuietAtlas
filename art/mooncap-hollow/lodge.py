"""Round windows with a ledge, and the small things that tell of a bad night."""

from math import cos, pi, sin, tau

from hamlet import girth, rose, stem, teal
from ornament import blossom, lantern, leaf
from random import Random
from studio import B, C, D, G, K, Q, TIM, UP, V, X, Y, Z, Model, dims, white

r = Random(515)


def window(h, house):
    at, q, w = V(house["at"]), Q(Y, house["yaw"]), house["radius"]
    p = lambda x, y, z: at + q @ V((x, y, z))
    # A deep barrel is let into the stem. The lit pane is hung in the browser.
    h.ring(p(0, 0, -0.17), w * 1.15, w * 0.93, 0.46, teal, C, q, n=52, lip=0.03)
    h.ring(p(0, 0, 0.07), w * 1.2, w * 0.98, 0.1, 0.72, TIM, q, n=52, lip=0.02)
    h.pipe(p(0, 0, 0.12), w * 1.06, 0.026, white, G, q, n=52, k=6)
    h.rod(p(0, 0, -0.42), p(0, 0, -0.16), w * 0.98, 0x1A1016, C, n=40)
    for i in range(12):
        a = tau * (i + 0.5) / 12
        h.bolt(p(1.13 * w * cos(a), 1.13 * w * sin(a), 0.125), 0.024, B, q)
    # Curtains gathered at each side, below a scalloped pelmet.
    for d in [-1, 1]:
        for j in range(5):
            x = d * w * (0.88 - 0.075 * j)
            top = (max(0.01, (0.93 * w) ** 2 - x * x)) ** 0.5
            low = -top * (0.92 - 0.1 * j)
            h.tube(
                [p(x, top * 0.98, -0.02), p(x + d * 0.05 * j, 0.1 * w, 0.0), p(x + d * 0.026 * j, -0.3 * w, 0.012), p(x, low, -0.01)],
                [0.05, 0.043, 0.03, 0.05],
                0xB5423F if j % 2 else 0xCC5A49,
                D,
                8,
            )
        h.pipe(p(d * w * 0.76, -0.3 * w, 0.005), 0.115, 0.018, white, G, q @ UP, n=16, k=5)
    for j in range(9):
        a = pi * (0.17 + 0.66 * j / 8)
        h.ball(p(0.86 * w * cos(a), 0.86 * w * sin(a), 0.02), (0.1, 0.075, 0.035), 0xE8B25A, D, q @ Q(Z, a - pi / 2), 11, 6)
    # The ledge: boards on a curved frame, held by two carved brackets.
    y, reach = house["ledge"], house["reach"]
    if "foot" not in house:
        # The great house uses its balcony. A low stand keeps the feet dry.
        o = p(0, 0, 0.49)
        o.y = y
        h.turn(TIM, o, [(0.78, -0.1), (0.8, -0.075), (0.78, -0.008), (0.012, -0.006)], 0.86, UP, 40)
        h.pipe(o - Y * 0.045, 0.795, 0.021, white, G, UP, n=48, k=6)
    else:
        deep, wide = reach + 0.52, w * 1.28
        o = V((at.x, y - 0.045, at.z))
        l = lambda x, y, z: o + q @ V((x, y, z))
        rows = 9
        for i in range(rows):
            x = wide * (2 * (i + 0.5) / rows - 1)
            z = deep * (1 - (abs(x) / wide) ** 2.6) ** 0.5
            h.box(l(x, 0, z / 2 - 0.25), (2 * wide / rows - 0.012, 0.085, z + 0.5), r.uniform(0.72, 1.02), TIM, 0.012, q)
        rim = []
        for i in range(33):
            a = pi * i / 32
            u = cos(a)
            rim.append(l(wide * 1.02 * u, -0.005, 1.02 * deep * (max(0, 1 - abs(u) ** 2.6)) ** 0.5))
        h.tube(rim, 0.052, teal, C, 8)
        h.tube([a + Y * 0.045 for a in rim], 0.017, white, G, 6)
        for d in [-1, 1]:
            h.tube(
                [l(d * wide * 0.62, -0.05, deep * 0.72), l(d * wide * 0.56, -0.2, deep * 0.52), l(d * wide * 0.45, -0.42, 0.0), l(d * wide * 0.4, -0.66, -0.26)],
                [0.055, 0.075, 0.08, 0.05],
                0.62,
                TIM,
                9,
            )
            # A pot of flowers in each corner of the ledge.
            pot = l(d * wide * 0.83, 0.045, 0.12)
            h.turn(C, pot, [(0.07, 0), (0.1, 0.13), (0.115, 0.135), (0.115, 0.165), (0.09, 0.165), (0.02, 0.15)], 0xB8683C, UP, 16)
            for j in range(7):
                a = j * 2.4
                leaf(h, pot + Y * 0.15, (0.6 * cos(a), 0.8, 0.6 * sin(a)), 0.17 + 0.05 * (j % 3), 0.035, 0x4F7F48)
            for j in range(3):
                a = j * 2.1 + d
                blossom(h, pot + V((0.07 * cos(a), 0.29 + 0.03 * j, 0.07 * sin(a))), 0.052, [0xF6C4D8, 0xF7E3A1, 0xC9A9F2][j], q @ Q(X, -0.5))


def spout(h, house):
    """Rain off the cap runs through a lily leaf gutter into a tub."""
    (x, y, z), R, H, bend = house["foot"], house["cap"], house["height"], house["bend"]
    lip, tub = V(house["spout"]["lip"]), V(house["spout"]["tub"])
    top = stem(house, 0.93)
    way = V((lip.x - top.x, 0, lip.z - top.z)).normalized()
    start = top + way * girth(house, 0.93) * 0.7
    start.y = lip.y + 0.12
    path = [start.lerp(lip, k / 10) + Y * 0.05 * sin(pi * k / 10) for k in range(11)]
    side = way.cross(Y)
    # An open copper trough. The water inside it meets the falling stream.
    for a in range(9):
        t = pi * (a / 8)
        h.tube([p + side * 0.085 * cos(t) - Y * 0.085 * sin(t) for p in path], 0.013, white, "Copper", 5)
    h.tube([p - Y * 0.052 for p in path], [0.05] * 11, white, "Sea", 9, lambda t, a, s: (s, 0.72))
    h.tube([start - Y * 0.42, start.lerp(lip, 0.3) - Y * 0.2, start.lerp(lip, 0.72) - Y * 0.08], 0.024, 0.6, TIM, 7)
    for i in range(14):
        a = tau * i / 14
        p = tub + V((0.36 * cos(a), 0.2, 0.36 * sin(a)))
        h.box(p, (0.052, 0.44, 0.158), r.uniform(0.66, 1), TIM, 0.01, Q(Y, -a))
    h.rod(tub + Y * 0.0, tub + Y * 0.05, 0.35, 0.5, TIM, n=18)
    for k in [0.1, 0.32]:
        h.pipe(tub + Y * k, 0.392, 0.016, white, B, UP, n=26, k=5)
    h.rod(tub + Y * 0.3, tub + Y * 0.345, 0.335, 0x8FD9DA, "Sea", n=24)
    for i in range(3):
        a = 2.2 * i + 0.6
        p = tub + V((0.2 * cos(a), 0.35, 0.2 * sin(a)))
        h.ball(p, (0.085, 0.008, 0.085), 0x4F9A55, C, n=14, k=4)
    blossom(h, tub + V((0.17, 0.38, 0.11)), 0.07, 0xFFD3E4, UP)


def mast(h, house, tops):
    """The finial of a low cap carries the strings of lanterns."""
    if not tops:
        return
    top = V(tops[0])
    foot = top - Y * house["mast"]
    h.rod(foot - Y * 0.22, top, 0.038, teal, C, 0.024, 10)
    h.turn(B, foot - Y * 0.05, [(0.17, -0.06), (0.15, 0.02), (0.07, 0.08), (0.045, 0.16)], white, UP, 18)
    h.ball(foot + Y * house["mast"] * 0.45, (0.06, 0.075, 0.06), white, G, n=14, k=8)
    h.pipe(top, 0.055, 0.014, white, B, UP, n=16, k=6)
    h.ball(top + Y * 0.06, (0.05, 0.07, 0.05), white, G, n=12, k=7)


def fittings():
    h = Model("Casements")
    for i, house in enumerate(dims["houses"]):
        window(h, house)
        ends = [s["ends"][s["houses"].index(i)] for s in dims["strings"] if i in s["houses"]]
        if "mast" in house:
            mast(h, house, ends)
        elif "foot" in house:
            # A brass collar with an eye for each string.
            c = stem(house, ends_height(house))
            g = girth(house, ends_height(house))
            h.pipe(c, g + 0.02, 0.045, teal, C, UP, n=36, k=8)
            h.pipe(c + Y * 0.03, g + 0.05, 0.016, white, G, UP, n=36, k=5)
        for p in ends:
            if "mast" not in house:
                h.ball(p, (0.05, 0.05, 0.05), white, G, n=12, k=7)
        if "spout" in house:
            spout(h, house)
    h.finish()


def ends_height(house):
    return house["collar"]


ink = 0x33203A


def cloud(h, tint, spiky=False):
    """A flat relief that always faces the player."""
    if spiky:
        rim = []
        for i in range(22):
            a = tau * i / 22
            w = 0.6 if i % 2 else 0.475 + 0.02 * sin(i * 2.3)
            rim.append((w * cos(a), 0.93 * w * sin(a)))
    else:
        rim = []
        for i in range(72):
            a = tau * i / 72
            w = 0.505 + 0.055 * abs(sin(a * 4))
            rim.append((1.06 * w * cos(a), 0.93 * w * sin(a)))
    n = len(rim)
    for grow, z, m, colour in [(1.075, -0.03, C, ink), (1, 0, "Paper", tint)]:
        pts = [(0, 0, z)] + [(x * grow, y * grow, z) for x, y in rim] + [(x * grow, y * grow, z - 0.03) for x, y in rim]
        faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
        faces += [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]
        faces.append(tuple(reversed(range(1 + n, 1 + 2 * n))))
        h.part(m, pts, faces, colour)
    if not spiky:
        for x, y, w in [(-0.36, -0.6, 0.088), (-0.47, -0.76, 0.052)]:
            h.rod((x, y, -0.06), (x, y, -0.03), w * 1.24, ink, C, n=20, smooth=False)
            h.rod((x, y, -0.03), (x, y, 0), w, tint, "Paper", n=20, smooth=False)


def note(h, colour, m=C, w=1.0):
    for x, y in [(-0.17, -0.2), (0.15, -0.13)]:
        h.ball((x * w, y * w, 0.03), (0.1 * w, 0.074 * w, 0.028), colour, m, Q(Z, 0.36), 16, 7)
        h.box(((x + 0.082) * w, (y + 0.2) * w, 0.03), (0.034 * w, 0.4 * w, 0.036), colour, m, 0.004)
    h.beam((-0.106 * w, 0.17 * w, 0.03), (0.25 * w, 0.248 * w, 0.03), 0.086 * w, 0.036, colour, m, 0.004)


def signs():
    h = Model("Thought")
    cloud(h, 0xFFF6E2)
    h.finish()
    h = Model("Fret")
    cloud(h, 0xFFC4AE, True)
    h.finish()
    h = Model("SignNote")
    note(h, ink)
    h.finish()
    h = Model("SignLamp")
    lantern(h, (0, -0.02, 0.03), 0.155, "Light", teal)
    for i in range(10):
        a = tau * i / 10 + 0.31
        h.rod((0.29 * cos(a), 0.27 * sin(a), 0.03), (0.4 * cos(a), 0.37 * sin(a), 0.03), 0.021, 0xE0782A, C, n=8)
    h.finish()
    h = Model("SignDrop")
    for x, y, s in [(-0.08, 0.02, 1), (0.21, -0.12, 0.55)]:
        h.turn(
            C,
            (x, y - 0.25 * s, 0.03),
            [(0.012, 0), (0.12 * s, 0.035 * s), (0.185 * s, 0.14 * s), (0.165 * s, 0.26 * s), (0.08 * s, 0.4 * s), (0.008, 0.55 * s)],
            0x2F97D8,
            UP,
            22,
        )
        h.ball((x - 0.07 * s, y - 0.1 * s, 0.2 * s), (0.028 * s, 0.05 * s, 0.02 * s), white, "Wick", n=10, k=6)
    h.finish()
    h = Model("SignMole")
    h.ball((0, -0.01, 0.02), (0.29, 0.26, 0.05), 0x54466E, C, n=28, k=9)
    h.ball((0, -0.09, 0.06), (0.15, 0.12, 0.04), 0x7D6D9C, C, n=20, k=8)
    h.ball((0, -0.07, 0.1), (0.07, 0.056, 0.03), 0xF08F8B, C, n=16, k=7)
    for d in [-1, 1]:
        h.ball((d * 0.11, 0.055, 0.066), (0.025, 0.03, 0.016), 0x120C18, C, n=11, k=6)
        h.ball((d * 0.27, -0.2, 0.06), (0.085, 0.1, 0.03), 0xEFA097, C, Q(Z, d * 0.5), 16, 7)
        for j in range(3):
            h.rod((d * (0.23 + 0.045 * j), -0.12, 0.07), (d * (0.22 + 0.062 * j), -0.04, 0.07), 0.016, 0xFFF3D8, C, 0.004, 6)
    h.turn(D, (0, 0.17, 0.05), [(0.21, 0), (0.22, 0.03), (0.17, 0.09), (0.01, 0.12)], 0x5C6B3A, UP, 20)
    h.finish()
    h = Model("SignMoth")
    for d in [-1, 1]:
        for (x, y, sx, sy, a, tone) in [(0.19, 0.1, 0.2, 0.125, 0.5, 0x57BFA6), (0.13, -0.13, 0.105, 0.18, 0.36, 0x7FD6B8)]:
            h.ball((d * x, y, 0.03), (sx, sy, 0.024), tone, C, Q(Z, d * a), 22, 7)
        h.ball((d * 0.23, 0.12, 0.055), (0.05, 0.05, 0.014), 0x7A3558, C, n=14, k=6)
        h.ball((d * 0.23, 0.12, 0.066), (0.02, 0.02, 0.012), 0xFFE9A8, C, n=10, k=5)
        h.tube([(d * 0.025, 0.17, 0.06), (d * 0.08, 0.3, 0.06), (d * 0.17, 0.33, 0.06)], [0.013, 0.012, 0.006], ink, C, 6)
    h.ball((0, 0, 0.06), (0.052, 0.2, 0.045), 0xE7A9B8, C, n=14, k=8)
    h.finish()
    h = Model("SignEarth")
    # A molehill with a mole-sized doorway.
    h.turn(C, (0, -0.24, 0.0), [(0.37, 0), (0.345, 0.09), (0.25, 0.26), (0.12, 0.37), (0.01, 0.4)], 0x7A4A2A, UP, 26)
    h.ball((0, -0.17, 0.33), (0.12, 0.12, 0.05), 0x1C1014, C, n=18, k=8)
    for i in range(12):
        a = i * 2.4
        h.ball((0.3 * cos(a) * (1 - i / 22), -0.22 + 0.027 * i, 0.3 * abs(sin(a)) * (1 - i / 22)), (0.045, 0.036, 0.04), 0x9A6238 if i % 2 else 0x5E3820, C, n=8, k=5)
    for i in range(7):
        x = -0.42 + 0.14 * i
        leaf(h, (x, -0.26, 0.12), (0.2 * (i % 3 - 1), 1, 0), 0.16 + 0.04 * (i % 2), 0.028, 0x4E8A3C, C)
    h.finish()
    h = Model("SignTall")
    # A tall toadstool towers over a short one.
    for x, H, w, tone in [(-0.06, 0.52, 0.21, 0xC5302D), (0.24, 0.16, 0.105, 0x8B7C93)]:
        h.turn(C, (x, -0.33, 0.02), [(w * 0.42, 0), (w * 0.3, H * 0.4), (w * 0.28, H)], 0xE4CFA6, UP, 14)
        h.turn(C, (x, -0.33 + H, 0.02), [(w * 0.3, -0.01), (w, 0.0), (w * 1.02, 0.03), (w * 0.86, w * 0.5), (w * 0.45, w * 0.86), (0.006, w * 0.96)], tone, UP, 24)
    for x, y, s in [(-0.14, 0.27, 0.032), (0.0, 0.3, 0.036), (-0.05, 0.37, 0.024), (0.08, 0.235, 0.022)]:
        h.ball((x, y, 0.2 if y < 0.33 else 0.13), (s, s, 0.02), 0xFFF3DC, C, n=11, k=6)
    h.ball((-0.06, 0.02, 0.09), (0.042, 0.05, 0.02), white, "Light", n=12, k=6)
    h.finish()
    for lit in [True, False]:
        h = Model("SignPane" + ("Lit" if lit else "Dark"))
        h.rod((0, 0, 0), (0, 0, 0.04), 0.135, 0x5B3A2A if lit else 0x8D8096, C, n=24)
        h.rod((0, 0, 0.04), (0, 0, 0.055), 0.105, white if lit else 0xC7BDC9, "Light" if lit else C, n=24)
        if lit:
            for d in [-1, 1]:
                h.ball((d * 0.034, 0.012, 0.062), (0.012, 0.017, 0.008), ink, C, n=8, k=5)
        h.finish()
    h = Model("Zed")
    for a, b in [((-0.3, 0.34), (0.3, 0.34)), ((0.3, 0.34), (-0.3, -0.34)), ((-0.3, -0.34), (0.3, -0.34))]:
        h.rod((*a, 0), (*b, 0), 0.075, 0xC4DBFF, "Dream", n=9)
        for p in [a, b]:
            h.ball((*p, 0), (0.075,) * 3, 0xC4DBFF, "Dream", n=9, k=6)
    h.finish()
    h = Model("Tune")
    note(h, white, "Song", 1.6)
    h.finish()
    # The owl's reading lamp goes wherever the owl goes.
    h = Model("Lamp")
    h.turn(B, (0, 0, 0), [(0.19, 0), (0.2, 0.03), (0.12, 0.06), (0.05, 0.12), (0.042, 0.42), (0.08, 0.47), (0.16, 0.5)], white, UP, 26)
    h.turn("Wick", (0, 0.5, 0), [(0.1, 0), (0.17, 0.08), (0.2, 0.2), (0.17, 0.32), (0.08, 0.4)], white, UP, 26)
    for i in range(6):
        a = tau * i / 6
        h.tube([(w * cos(a), y, w * sin(a)) for w, y in [(0.15, 0.5), (0.215, 0.62), (0.23, 0.72), (0.2, 0.84), (0.1, 0.92)]], 0.012, white, G, 6)
    h.turn(B, (0, 0.9, 0), [(0.13, 0), (0.15, 0.03), (0.07, 0.1), (0.05, 0.17)], white, UP, 22)
    h.pipe((0, 1.13, 0), 0.075, 0.013, white, G, None, 18, k=6)
    h.finish()
    h = Model("Halo")
    h.pipe((0, 0, 0), 0.86, 0.036, 0xFFE4A8, "Song", UP, n=64, k=8)
    h.finish()


def build():
    fittings()
    signs()
