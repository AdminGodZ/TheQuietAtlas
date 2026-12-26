"""What people left behind: a spiral stair, a gallery, and the gardener's bench."""

from math import atan2, cos, pi, sin, tau
from random import Random
from studio import V, Q, Model, bez, scale, tint
from house import dome, ruin
from iron import GOLD, IRON, WHITE, bar, finial, leaf, ring, scroll, sweep, worn
from masonry import STONE, tone
from petals import curve, lance, mixed, oval, shaded, sheet, stalk

WOOD, CLAY, STEEL, STRAW, CLOTH, PAPER = "Bench", "Terracotta", "Steel", "Straw", "Cloth", "Paper"
UP = Q((1, 0, 0), -pi / 2)
dice = Random(512)


def stair():
    """An open spiral of cast treads that leads up to what is left of the gallery."""
    h = Model("Stair")
    d = dome()
    c = d.ring(3.75, d.radius - 1.22, 0)
    high, r = d.wall + 0.06, 0.86
    h.turn(IRON, c + V((0, -0.3, 0)), [(0.16, 0), (0.16, 0.36), (0.1, 0.42), (0.11, 0.47), (0.062, 0.54), (0.062, high + 1.2), (0.09, high + 1.25), (0.06, high + 1.3)], worn(), UP, 18)
    finial(h, c + V((0, high + 1.0, 0)), 0.62)
    n = 17
    # The last tread meets the gallery.
    end = atan2(*(lambda e: (e.z, e.x))(d.ring(3.05, d.radius - 0.62, 0) - c))
    step = -tau * 0.94 / (n - 1)
    rail, low = [], []
    for i in range(n):
        a = end - step * (n - 1 - i)
        y = 0.24 + (high - 0.24) * i / (n - 1)
        o, side = V((cos(a), 0, sin(a))), V((-sin(a), 0, cos(a)))
        shade = worn()
        # A tread is a pierced fan with a rolled nosing.
        inner, outer = 0.075, 0.19
        rim = [c + o * 0.09 - side * inner, c + o * r - side * outer, c + o * r + side * outer, c + o * 0.09 + side * inner]
        for p, q in zip(rim, rim[1:] + rim[:1]):
            h.beam(p + V((0, y, 0)), q + V((0, y, 0)), 0.034, 0.026, shade, IRON, 0.006)
        for k in range(6):
            f = 0.2 + 0.125 * k
            w = inner + (outer - inner) * f
            ring(h, c + o * (0.09 + (r - 0.09) * f) + V((0, y, 0)), (0, 1, 0), w * 0.42, 0.01, shade, n=12, k=4)
            for s in (-1, 1):
                ring(h, c + o * (0.09 + (r - 0.09) * f) + side * s * w * 0.68 + V((0, y, 0)), (0, 1, 0), w * 0.24, 0.008, shade, n=9, k=4)
        for s in (-1, 0, 1):
            p = c + o * 0.09 + side * s * inner * 0.7 + V((0, y + 0.012, 0))
            h.rod(p, c + o * r + side * s * outer * 0.7 + V((0, y + 0.012, 0)), 0.006, shade, IRON, n=4)
        # A riser of two scrolls hangs beneath it.
        h.tube(curve(c + o * 0.1 + V((0, y - 0.13, 0)), c + o * 0.34 + V((0, y - 0.12, 0)), c + o * 0.62 + V((0, y - 0.04, 0)), c + o * r + V((0, y, 0)), 9), 0.012, shade, IRON, 5)
        scroll(h, c + o * 0.27 + V((0, y - 0.055, 0)), o, (0, 1, 0), 0.045, 1.2, 0.007, shade)
        # Balusters with a leaf and a ball.
        for f, tall in ((0.0, 0.92),):
            p = c + o * (r + 0.02) + V((0, y - 0.03, 0))
            h.rod(p, p + V((0, tall, 0)), 0.0125, shade, IRON, n=6)
            h.ball(p + V((0, tall * 0.55, 0)), (0.026, 0.036, 0.026), WHITE, GOLD, None, 9, 6)
            for s in (-1, 1):
                scroll(h, p + V((0, tall * 0.3, 0)) + side * s * 0.055, side * s, (0, 1, 0), 0.05, 1.1, 0.007, shade)
        rail.append(c + o * (r + 0.02) + V((0, y + 0.89, 0)))
    from sculpt import curve as smooth

    path = [V(p) for p in smooth([tuple(p) for p in rail], 110)]
    sweep(h, path, (0, 1, 0), [[(-0.03, 0), (-0.026, 0.016), (0, 0.024), (0.026, 0.016), (0.03, 0), (0.016, -0.014), (-0.016, -0.014), (-0.03, 0)]], WHITE, GOLD)
    h.finish()

    h = Model("Gallery")
    # The walk runs round the back of the drum, and ends in the air.
    a, b = 0.55, 3.35
    y, wide = high, 0.78
    n = 34
    out = [d.ring(a + (b - a) * j / n, d.radius - 0.1, y) for j in range(n + 1)]
    inn = [d.ring(a + (b - a) * j / n, d.radius - 0.1 - wide, y) for j in range(n + 1)]
    for line in (out, inn):
        sweep(h, line, (0, 1, 0), bar(0.05, 0.075), worn())
    for j in range(n + 1):
        shade = worn()
        h.beam(out[j], inn[j], 0.034, 0.03, shade, IRON, 0.006)
        if j < n:
            m, q = (out[j] + out[j + 1]) / 2, (inn[j] + inn[j + 1]) / 2
            for k in range(5):
                ring(h, m.lerp(q, (k + 0.5) / 5), (0, 1, 0), 0.062, 0.0085, shade, n=11, k=4)
    # Brackets carry it from the ribs.
    for k in (1, 2, 3):
        o = d.out(k)
        foot = d.ring(k, d.radius - 0.05, y - 0.72)
        tip = d.ring(k, d.radius - wide - 0.02, y - 0.04)
        h.tube(curve(foot, foot - o * 0.1 + V((0, 0.5, 0)), tip + o * 0.3 - V((0, 0.03, 0)), tip, 14), 0.022, worn(), IRON, 7)
        scroll(h, d.ring(k, d.radius - 0.28, y - 0.25), -o, (0, 1, 0), 0.15, 1.4, 0.014, worn())
        scroll(h, d.ring(k, d.radius - 0.14, y - 0.5), -o, (0, 1, 0), 0.08, 1.2, 0.011, worn(), start=2)
    rail = []
    for j in range(n + 1):
        if j > n - 4:
            continue
        p = inn[j]
        # Towards the broken end the balusters lean out.
        lean = max(0, 1 - j / 5) ** 2 * 0.22
        o = d.out(a + (b - a) * j / n)
        top = p + V((0, 0.92, 0)) - o * lean
        shade = worn()
        h.rod(p, top, 0.012, shade, IRON, n=6)
        if j % 2:
            side = (inn[min(j + 1, n)] - inn[j - 1]).normalized()
            for s in (-1, 1):
                scroll(h, p.lerp(top, 0.32) + side * s * 0.07, side * s, (0, 1, 0), 0.062, 1.2, 0.0085, shade)
                scroll(h, p.lerp(top, 0.68) + side * s * 0.055, side * s, (0, -1, 0), 0.045, 1.1, 0.0075, shade)
        else:
            h.ball(p.lerp(top, 0.5), (0.024, 0.04, 0.024), WHITE, GOLD, None, 9, 6)
        rail.append(top)
    sweep(h, rail, (0, 1, 0), [[(-0.03, 0), (-0.026, 0.016), (0, 0.024), (0.026, 0.016), (0.03, 0), (0.016, -0.014), (-0.016, -0.014), (-0.03, 0)]], WHITE, GOLD)
    h.finish()


def board(h, at, size, colour=0xFFFFFF, turn=None, worn_=0.16):
    h.box(at, size, scale(tint(colour), 1 - dice.random() * worn_), WOOD, 0.007, turn)


def pot(h, at, r, high, colour=0xFFFFFF, lean=None, soil=True):
    turn = lean or Q()
    rows = [(r * 0.68, 0), (r * 0.7, 0.008), (r * 0.92, high * 0.76), (r * 1.08, high * 0.78), (r * 1.1, high * 0.99), (r * 1.05, high), (r * 0.95, high * 0.985), (r * 0.9, high * 0.8), (r * 0.6, high * 0.78)]
    h.turn(CLAY, at, rows, scale(tint(colour), 1 - 0.2 * dice.random()), turn @ UP, 26)
    if soil:
        h.ball(V(at) + turn @ V((0, high * 0.82, 0)), (r * 0.9, r * 0.12, r * 0.9), 0x5A3B3A, "Earth", turn, 14, 5)
    return V(at) + turn @ V((0, high * 0.86, 0))


def bench():
    b = ruin()
    face = b.d["face"]
    h = Model("Terrace")
    # Old paving, some of it gone.
    for i in range(6):
        for j in range(4):
            if (i, j) in ((5, 3), (0, 3), (5, 2)):
                continue
            u, s = -1.72 + i * 0.66 + (j % 2) * 0.18, -1.85 + j * 0.7
            lift = dice.uniform(-0.012, 0.012)
            h.box(b.site(u, 0.2 + lift, s), (0.645, 0.4, 0.685), tone(0.16), STONE, 0.025, Q((0, 1, 0), face) @ Q((0, 0, 1), dice.uniform(-0.01, 0.01)))
    h.finish()

    h = Model("Workbench", at=b.site(-0.55, 0.42, -0.62), rot=Q((0, 1, 0), face + 0.1))
    aqua, bare = 0x9CC9BE, 0xD9B79A
    # Four turned legs, a shelf, and a thick worn top.
    for x in (-0.86, 0.86):
        for z in (-0.3, 0.3):
            h.turn(WOOD, (x, 0, z), [(0.032, 0), (0.036, 0.04), (0.026, 0.07), (0.042, 0.14), (0.034, 0.3), (0.046, 0.48), (0.03, 0.52), (0.046, 0.56), (0.046, 0.78)], aqua, UP, 14)
        board(h, (x, 0.72, 0), (0.05, 0.13, 0.62), aqua)
        board(h, (x, 0.2, 0), (0.045, 0.05, 0.62), aqua)
    board(h, (0, 0.71, 0.32), (1.7, 0.14, 0.03), aqua)
    board(h, (0, 0.71, -0.32), (1.7, 0.14, 0.03), aqua)
    for k in range(4):
        board(h, (0, 0.235, -0.24 + k * 0.16), (1.72, 0.024, 0.15), bare)
    for k in range(4):
        board(h, (0, 0.8, -0.283 + k * 0.189), (1.98, 0.046, 0.182), bare)
    # The seed cabinet: forty little drawers with brass knobs and blank card labels.
    w, tall, deep = 1.42, 0.74, 0.24
    z = -0.24
    base = 0.823
    for x in (-w / 2, w / 2):
        board(h, (x, base + tall / 2, z), (0.03, tall, deep), aqua)
    board(h, (0, base + tall / 2, z - deep / 2 + 0.01), (w, tall, 0.018), aqua)
    cols, rows = 8, 5
    cw, ch = (w - 0.03) / cols, tall / rows
    for i in range(cols + 1):
        board(h, (-w / 2 + 0.015 + i * cw, base + tall / 2, z), (0.012, tall, deep - 0.01), aqua)
    for j in range(rows + 1):
        board(h, (0, base + j * ch, z), (w, 0.012, deep - 0.01), aqua)
    pulled = {(2, 1): 0.1, (5, 3): 0.15, (6, 0): 0.06, (1, 3): 0.04, (4, 2): 0.03}
    for i in range(cols):
        for j in range(rows):
            x, y = -w / 2 + 0.015 + (i + 0.5) * cw, base + (j + 0.5) * ch
            o = pulled.get((i, j), dice.uniform(0, 0.006))
            f = z + deep / 2 - 0.012 + o
            board(h, (x, y, f), (cw - 0.02, ch - 0.02, 0.018), dice.choice((0xC99F7E, 0xD9B79A, 0xBE9478)))
            h.box((x, y + 0.026, f + 0.0105), (cw * 0.52, 0.036, 0.002), mixed(0xF6EBD8, 0xE6CFB8, dice.random()), PAPER, 0.0006)
            for s in (-1, 1):
                h.box((x + s * cw * 0.285, y + 0.026, f + 0.011), (0.005, 0.044, 0.004), WHITE, GOLD, 0.001)
            for s in (-1, 1):
                h.box((x, y + 0.026 + s * 0.021, f + 0.011), (cw * 0.57, 0.005, 0.004), WHITE, GOLD, 0.001)
            h.ball((x, y - 0.028, f + 0.02), (0.011, 0.011, 0.011), WHITE, GOLD, None, 10, 7)
            h.rod((x, y - 0.028, f + 0.008), (x, y - 0.028, f + 0.016), 0.005, WHITE, GOLD, n=6)
            if o > 0.02:
                for s in (-1, 1):
                    board(h, (x + s * (cw / 2 - 0.017), y - 0.008, f - 0.07), (0.008, ch - 0.036, 0.13), bare)
                board(h, (x, y - ch / 2 + 0.02, f - 0.07), (cw - 0.03, 0.006, 0.13), bare)
                for k in range(7):
                    h.box((x + dice.uniform(-0.05, 0.05), y + 0.028, f - 0.03 - 0.012 * k), (0.07, 0.074, 0.0016), dice.choice((0xF3E3CF, 0xE9C7C0, 0xCFE0D6)), PAPER, 0.0004, Q((1, 0, 0), dice.uniform(-0.12, 0.2)))
    top = base + tall
    # A carved crest over the cabinet.
    board(h, (0, top + 0.015, z + 0.01), (w + 0.1, 0.03, deep + 0.06), aqua)
    outline = [(-0.7, 0), (-0.68, 0.06), (-0.5, 0.07), (-0.36, 0.13), (-0.16, 0.15), (0, 0.24), (0.16, 0.15), (0.36, 0.13), (0.5, 0.07), (0.68, 0.06), (0.7, 0)]
    vs = [(x, top + 0.03 + y, z - 0.08 + s) for s in (0.012, -0.012) for x, y in outline]
    m = len(outline)
    h.part(WOOD, vs, [tuple(reversed(range(m))), tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], aqua)
    for s in (-1, 1):
        scroll(h, (s * 0.2, top + 0.1, z - 0.064), (s, 0, 0), (0, 1, 0), 0.055, 1.3, 0.008, WHITE, GOLD)
    leaf(h, (0, top + 0.06, z - 0.066), (0, top + 0.23, z - 0.066), (0, 0, 1), 0.03, WHITE, GOLD)
    tools(h, 0.823)
    h.finish()


def tools(h, y):
    z = 0.12
    # Clay pots, stacked and single.
    for k in range(4):
        pot(h, (-0.84, y + 0.042 * k, z + 0.02), 0.07 - 0.002 * k, 0.12, lean=Q((0, 0, 1), 0.02 * k), soil=False)
    seedling = pot(h, (-0.6, y, z + 0.09), 0.058, 0.1, 0xF2D8C8)
    for k in range(5):
        a = k * 2.4
        d = V((sin(a), 0, cos(a)))
        stalk(h, "FloraLeaf", curve(seedling, seedling + V((0, 0.05, 0)), seedling + V((0, 0.08, 0)) + d * 0.02, seedling + V((0, 0.085, 0)) + d * 0.05, 5), 0.002, 0.0015, 0xA9C7B2, 4)
        sheet(h, "FloraLeaf", seedling + V((0, 0.085, 0)) + d * 0.05, Q((0, 1, 0), a) @ Q((1, 0, 0), 1.2), 0.05, 0.016, outline=lambda t: oval(t), bend=-0.7, cup=0.2, paint=lambda t, x: mixed(0x7FAE98, 0xD5E6D4, t), n=5, k=5)
    watering_can(h, V((0.72, y, z)), 0xF7ECE2, "Enamel")
    # Trowel, dibber and a rake no longer than a hand.
    q = Q((0, 1, 0), 0.5)
    t = V((-0.2, y + 0.012, z + 0.1))
    h.turn(WOOD, t + q @ V((0.0, 0.006, 0)), [(0.0, 0), (0.013, 0.004), (0.0155, 0.03), (0.011, 0.075), (0.013, 0.12), (0.0085, 0.13)], 0xB5595C, q @ Q((0, 1, 0), pi / 2), 12)
    h.rod(t + q @ V((0.13, 0.006, 0)), t + q @ V((0.185, 0.012, 0)), 0.0045, WHITE, STEEL, n=7)
    sheet(h, STEEL, t + q @ V((0.18, 0.01, 0)), q @ Q((0, 0, 1), -pi / 2) @ Q((0, 1, 0), pi / 2) @ Q((0, 0, 1), 0), 0.13, 0.034, outline=lambda u: oval(u, 0.75, 0.3, 0.7), cup=0.35, colour=0xF3EDE8, n=9, k=7)
    # Secateurs with gilded bows, half open.
    p = V((0.2, y + 0.011, z + 0.12))
    for s in (-1, 1):
        q = Q((0, 1, 0), 0.7 + s * 0.2)
        h.tube([p + q @ V((x, 0, zz * s)) for x, zz in ((0.0, 0), (-0.035, 0.008), (-0.08, 0.018), (-0.12, 0.014), (-0.145, 0.004))], [0.006, 0.0075, 0.008, 0.007, 0.005], WHITE, GOLD, 8)
        blade = [(0.0, -0.008), (0.03, -0.012), (0.062, -0.005), (0.078, 0.004), (0.05, 0.005), (0.0, 0.006)]
        vs = [p + q @ V((x, 0.0025 * k + 0.003 * s, zz * -s)) for k in (0, 1) for x, zz in blade]
        h.part(STEEL, vs, [tuple(range(6)), tuple(reversed(range(6, 12)))] + [(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)], 0xF3EDE8)
    h.ball(p + V((0, 0.004, 0)), (0.008, 0.006, 0.008), WHITE, GOLD, None, 10, 6)
    # A ball of twine with a loose end.
    c = V((-0.02, y + 0.045, z + 0.02))
    for k in range(9):
        q = Q((0, 1, 0), k * 0.7) @ Q((1, 0, 0), 0.5 + 0.25 * (k % 4))
        h.pipe(c, 0.038 + 0.0012 * (k % 3), 0.0058, mixed(0xD8B27C, 0xF0DAB0, dice.random()), STRAW, q, n=26, k=5)
    h.ball(c, (0.04, 0.04, 0.04), 0xC79E6B, STRAW, None, 14, 9)
    h.tube(curve(c + V((0.03, -0.03, 0.02)), c + V((0.1, -0.05, 0.05)), c + V((0.12, -0.036, 0.13)), c + V((0.06, -0.041, 0.17)), 16), 0.003, 0xE9CD9A, STRAW, 5)
    # An open notebook with pressed petals. Its pages are empty.
    c, q = V((0.42, y + 0.004, z + 0.1)), Q((0, 1, 0), -0.24)
    h.box(c, (0.25, 0.006, 0.17), 0x7A1E3C, CLOTH, 0.002, q)
    for s in (-1, 1):
        n = 9
        vs, fs = [], []
        for j in range(n + 1):
            u = j / n
            for w in (-1, 1):
                vs.append(c + q @ V((s * u * 0.118, 0.005 + 0.016 * sin(pi * min(1, u * 1.25 + 0.1)) * (1 - u * 0.55), w * 0.078)))
            if j:
                k = 2 * j
                fs.append((k - 2, k - 1, k + 1, k) if s > 0 else (k, k + 1, k - 1, k - 2))
        h.part(PAPER, vs, fs, 0xFBF1E1, smooth=True)
        for k in range(4):
            a = tau * k / 4 + 0.4
            sheet(h, "FloraPetal", c + q @ V((s * 0.062, 0.0215, 0.012)), q @ Q((0, 1, 0), a) @ Q((1, 0, 0), pi / 2 - 0.03), 0.034, 0.013, outline=lambda t: oval(t), colour=0xE58BA5 if s > 0 else 0xA43458, n=4, k=4)
    # A straw hat with a wine ribbon hangs from the corner of the cabinet.
    c, q = V((-0.79, y + 0.57, -0.1)), Q((0, 1, 0), -0.5) @ Q((1, 0, 0), 0.22)
    rows = [(0.215, 0.004), (0.2, -0.004), (0.15, 0.0), (0.105, 0.008), (0.1, 0.03), (0.096, 0.075), (0.075, 0.1), (0.0, 0.106)]
    h.turn(STRAW, c, rows, 0xE9CFA0, q, 44)
    h.turn(STRAW, c, [(0.0, 0.1), (0.07, 0.095), (0.09, 0.07), (0.1, 0.004), (0.15, -0.006), (0.215, 0.0)], 0xC9A878, q, 44)
    h.turn(CLOTH, c, [(0.1035, 0.01), (0.1045, 0.014), (0.1015, 0.036), (0.1, 0.038)], 0x7A1432, q, 44)
    for s in (-1, 1):
        sheet(h, CLOTH, c + q @ V((0.02 * s, -0.1, 0.028)), q @ Q((0, 0, 1), pi + s * 0.24), 0.2, 0.014, outline=lambda t: 1.0, crowd=1, ruffle=0.5, waves=1.2, bend=-0.35, colour=0x8C1A3A, n=12, k=4, seed=s)
    # Below: more pots, a basket of bulbs and a folded cloth.
    for x, r, tall in ((-0.66, 0.1, 0.16), (-0.42, 0.075, 0.13), (0.62, 0.115, 0.17)):
        pot(h, (x, 0.247, 0.02 + 0.05 * (x > 0)), r, tall, soil=x < 0)
    c = V((0.12, 0.247, 0.02))
    for j in range(8):
        r = 0.125 + 0.035 * sin(j / 7 * pi / 2)
        h.pipe(c + V((0, 0.012 + 0.018 * j, 0)), r, 0.0095, mixed(0xB98A5C, 0xE1C08E, dice.random()), STRAW, UP, n=34, k=6)
    h.tube(curve(c + V((-0.155, 0.13, 0)), c + V((-0.15, 0.32, 0)), c + V((0.15, 0.32, 0)), c + V((0.155, 0.13, 0)), 20), 0.0085, 0xC79E6B, STRAW, 7)
    for k in range(17):
        a, r = k * 2.4, 0.024 * k**0.5
        p = c + V((r * cos(a), 0.1 + 0.03 * (1 - r / 0.12), r * sin(a)))
        h.turn("Porcelain", p, [(0.004, -0.02), (0.022, -0.008), (0.026, 0.006), (0.015, 0.024), (0.004, 0.042)], mixed(0xC9808A, 0xF2D9C6, dice.random()), Q((0, 1, 0), a) @ Q((1, 0, 0), -pi / 2 + dice.uniform(-0.6, 0.6)), 10)


def bell_jar():
    """The glass bell on the bench. Its orchid is the only plant that is still small."""
    h = Model("BellJar")
    h.turn("Porcelain", (0, 0, 0), [(0.0, 0), (0.105, 0), (0.115, 0.01), (0.11, 0.02), (0.0, 0.02)], 0xF7E6DE, UP, 32)
    from flora import moth, strap, facing

    for k in range(4):
        strap(h, (0, 0.02, 0), k * 1.7, 0.075, 0.015, seed=k)
    pts = curve((0, 0.02, 0), (0, 0.12, 0), (0.02, 0.22, 0.01), (0.05, 0.18, 0.04), 9)
    stalk(h, "FloraLeaf", pts, 0.0028, 0.0018, 0x6B3340, 5)
    for i, k in enumerate((5, 7, 9)):
        moth(h, pts[k] + V((0, -0.004, 0.012)), facing(V((0.4 - 0.5 * (i % 2), 0, 1))), 0.055, (0xFBD3DC, 0xF29DB4, 0xA3123F), i)
    h.finish()
    h = Model("BellGlass")
    h.turn("BellGlass", (0, 0.02, 0), [(0.1, 0), (0.104, 0.004), (0.1, 0.012), (0.1, 0.18), (0.09, 0.235), (0.06, 0.27), (0.02, 0.285), (0.012, 0.292), (0.02, 0.305), (0.0, 0.322)], WHITE, UP, 36)
    h.finish()


def watering_can(h, c, tone, skin):
    """Round and low, with a long swan's neck of a spout."""
    h.turn(skin, c, [(0.0, 0.0), (0.1, 0), (0.105, 0.012), (0.105, 0.15), (0.1, 0.165), (0.07, 0.19), (0.066, 0.21), (0.072, 0.216), (0.062, 0.214), (0.058, 0.19)], tone, UP, 30)
    for q in (0.012, 0.15):
        h.pipe(c + V((0, q, 0)), 0.105, 0.0045, WHITE, GOLD, UP, n=30, k=5)
    side = V((-0.86, 0, 0.5)).normalized()
    spout = curve(c + side * 0.09 + V((0, 0.035, 0)), c + side * 0.17 + V((0, 0.05, 0)), c + side * 0.2 + V((0, 0.16, 0)), c + side * 0.31 + V((0, 0.255, 0)), 14)
    h.tube(spout, [0.021 - 0.011 * j / 14 for j in range(15)], tone, skin, 10)
    q = V((0, 0, 1)).rotation_difference((spout[-1] - spout[-2]).normalized())
    h.turn(GOLD, spout[-1], [(0.009, -0.01), (0.012, 0), (0.032, 0.03), (0.034, 0.036), (0.0, 0.04)], WHITE, q, 18)
    h.tube(curve(*[c + side * x + V((0, y, 0)) for x, y in ((0.07, 0.2), (0.02, 0.34), (-0.1, 0.33), (-0.103, 0.12))], 18), 0.0072, tone, skin, 7)


def can():
    """The mantis's own, all of gold. It keeps it by its side and gives a lost court new water."""
    h = Model("Can")
    watering_can(h, V((0, 0, 0)), WHITE, GOLD)
    for i in range(9):
        a = tau * i / 9
        out = V((cos(a), 0, sin(a)))
        leaf(h, out * 0.106 + V((0, 0.03, 0)), out * 0.107 + V((0, 0.135, 0)), out, 0.022, WHITE, GOLD, n=6)
    h.finish()


def sword():
    """A single thorn as long as a foreleg, bound in golden vine. It lies along y."""
    from stems import GOLD as VINE, HONEY, WOOD as BARK, strand

    h = Model("Sword")
    n, k = 34, 16
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        # Broad at the foot, hooked like the thorn it is, flat enough for an edge.
        wide = 0.052 * (1 - t) ** 0.72 * (1 + 0.25 * (1 - t) ** 6) + 0.0008
        thick = 0.017 * (1 - t) ** 0.6 + 0.0006
        z = 0.15 * t**2.3 - 0.02 * sin(pi * t)
        for i in range(k):
            a = tau * i / k
            edge = abs(cos(a)) ** 0.8 * (1 if cos(a) > 0 else -1)
            vs.append((thick * sin(a), 0.7 * t, z + wide * edge))
            tone = shaded([(0, 0x5B0A1E), (0.22, 0xA8143A), (0.6, 0xDE3F5F), (0.88, 0xF79AA4), (1, 0xFFE9E2)], t)
            tones.append(mixed(tone, 0xFFC9C6, 0.55 * max(0, abs(cos(a)) - 0.8) * 5))
            if j:
                p, q = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, q + k, q))
    h.part(BARK, vs, fs, colors=tones, smooth=True)
    # The grip: bark, three strands of gold, and a bell for a pommel.
    grip = [V((0, -0.02 - 0.2 * j / 12, 0.012 * sin(pi * j / 12))) for j in range(13)]
    h.tube(grip, [0.0165 + 0.0025 * sin(pi * j / 12) for j in range(13)], 0x6B0D24, BARK, 10)
    for s in range(3):
        pts = [V((0.0205 * cos(tau * (s / 3 + 1.6 * j / 40)), -0.02 - 0.2 * j / 40, 0.0205 * sin(tau * (s / 3 + 1.6 * j / 40)) + 0.012 * sin(pi * j / 40))) for j in range(41)]
        h.tube(pts, 0.0052, 0xFFC95A, VINE, 6)
    h.turn(HONEY, (0, -0.222, 0), [(0.0, -0.008), (0.018, 0), (0.026, 0.02), (0.027, 0.036), (0.036, 0.052), (0.031, 0.052), (0.02, 0.034), (0.0, 0.03)], 0xF2A83A, Q((1, 0, 0), pi / 2), 18)
    h.pipe((0, 0.0, 0), 0.034, 0.0085, 0xFFC95A, VINE, UP, n=28, k=8)
    for s in (-1, 1):
        for k_, (long, lift) in enumerate(((0.15, 0.95), (0.1, 0.35))):
            sheet(h, VINE, (0, 0.0, 0.026 * s), Q((0, 1, 0), 0 if s > 0 else pi) @ Q((1, 0, 0), pi / 2 - lift + 0.5), long, 0.026 - 0.006 * k_, outline=lambda t: oval(t, 0.3, 0.4, 0.8), bend=-0.7, fold=0.35, colour=0xF7BE55, n=9, k=5)
    h.finish()


def night_moth():
    """A pale moth of the evening. The wing is hinged on the y axis and turns out along x."""
    h = Model("NightMoth")
    r = Random(4)
    rows = [(-0.05, 0.004), (-0.042, 0.0095), (-0.02, 0.0125), (-0.004, 0.011), (0.006, 0.0145), (0.02, 0.0155), (0.031, 0.0105), (0.038, 0.011), (0.046, 0.008), (0.05, 0.002)]
    n = 12
    vs, fs, tones = [], [], []
    for j, (y, q) in enumerate(rows):
        for i in range(n):
            a = tau * i / n
            vs.append((q * cos(a), y, q * sin(a) * 0.9))
            tones.append(mixed(0xF7E6DC, 0xC98FA6, (0.6 if j % 2 else 0.1) * (y < 0) + 0.12 * r.random()))
            if j:
                p, s = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, s + n, s))
    h.part("StemStar", vs, fs, colors=tones, smooth=True)
    for s in (-1, 1):
        h.ball((s * 0.0085, 0.042, 0.003), (0.0038,) * 3, 0x2B0E22, "StemStar", None, 7, 5)
        # Feelers like small ferns.
        root, tip = V((s * 0.004, 0.047, 0.004)), V((s * 0.036, 0.082, 0.012))
        h.tube([root, root.lerp(tip, 0.5) + V((0, 0.006, 0)), tip], 0.0011, 0xE8C7B4, "StemStar", 4)
        for i in range(7):
            p = root.lerp(tip, 0.25 + 0.1 * i)
            sheet(h, "StemStar", p, Q((0, 0, 1), -s * 0.2), 0.013 - 0.001 * i, 0.0011, outline=lance, colour=0xF6DFD0, n=2, k=3)
    h.finish()

    h = Model("NightWing")

    def paint(dark, spot):
        def tone(t, x):
            c = shaded([(0, 0xE7B5BF), (0.3, 0xFBEFE6), (0.78, 0xFFF6EE), (0.9, 0xD992A6), (0.95, 0xF7D9D2), (1, dark)], t)
            c = mixed(c, 0xC98FA6, 0.35 * max(0, cos(x * 13)) ** 8)
            d = (((t - spot) / 0.085) ** 2 + ((x - 0.05) / 0.3) ** 2) ** 0.5
            return mixed(shaded([(0, 0x35102C), (0.4, 0x7A2448), (0.62, 0xE9A748), (0.85, 0xFFE9BE), (1.2, 0xFBEFE6)], d), c, max(0, min(1, (d - 1) * 4)))
        return tone

    sheet(h, "StemStar", (0.006, 0.014, 0.002), Q((0, 0, 1), -1.12), 0.135, 0.05, outline=lambda t: 0.16 + 0.84 * min(1, t * 1.25) ** 1.1 if t < 0.8 else max(0.03, 1 - ((t - 0.8) / 0.2) ** 2.2), bend=0.12, paint=paint(0x9C4A68, 0.6), n=14, k=11, crowd=1.4, tip=0.25)
    sheet(h, "StemStar", (0.006, 0.002, -0.001), Q((0, 0, 1), -2.1), 0.105, 0.047, outline=lambda t: oval(t, 0.2, 0.62, 0.55), bend=0.15, ruffle=0.05, waves=2, paint=paint(0xB55E7C, 0.62), n=12, k=11, crowd=1.6)
    h.finish()


def scissors():
    """The hummingbird's own: gold, no longer than its wing."""
    for name, s in (("ShearsL", -1), ("ShearsR", 1)):
        h = Model(name)
        # Both halves turn on the pin at the origin. The points look along z.
        blade = [(0.006, 0.0), (0.0095, 0.03), (0.0075, 0.08), (0.0015, 0.135), (-0.001, 0.135), (-0.0015, 0.03), (-0.004, 0.0)]
        n = len(blade)
        vs = [(x * s, 0.0016 * s + 0.0011 * k, z) for k in (-1, 1) for x, z in blade]
        h.part(GOLD, vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], WHITE)
        arm = curve((0, 0.0016 * s, 0), (-0.006 * s, 0.0016 * s, -0.02), (-0.004 * s, 0.0016 * s, -0.035), (-0.016 * s, 0.0016 * s, -0.052), 8)
        h.tube(arm, [0.0045, 0.0042, 0.0038, 0.0036, 0.0034, 0.0034, 0.0034, 0.0034, 0.0034], WHITE, GOLD, 7)
        h.pipe((-0.0245 * s, 0.0016 * s, -0.071), 0.0195, 0.0036, WHITE, GOLD, UP, n=26, k=7)
        leaf(h, (-0.009 * s, 0.0016 * s, -0.036), (-0.03 * s, 0.0016 * s, -0.044), (0, 1, 0), 0.006, WHITE, GOLD, n=4)
        if s > 0:
            h.ball((0, 0, 0), (0.0055, 0.0055, 0.0055), WHITE, GOLD, None, 10, 7)
        h.finish()


NAMES = ("BellJar", "BellGlass", "ShearsL", "ShearsR", "GateLeaf", "LoosePetal", "Can", "Sword", "NightMoth", "NightWing")


def build():
    stair()
    bench()
    bell_jar()
    scissors()
    gate()
    petal()
    can()
    sword()
    night_moth()


def extras(surface):
    import paints

    surface(WOOD, textures=paints.painted(), strength=0.8)
    surface(CLAY, textures=paints.terracotta(), strength=0.7)
    surface(STEEL, 0xD8D4DA, 0.9, 0.32)
    surface(STRAW, 0xFFFFFF, 0.0, 0.85)
    surface(CLOTH, 0xFFFFFF, 0.0, 0.9)
    surface(PAPER, 0xFFFFFF, 0.0, 0.8)
    surface("Enamel", 0xFFFFFF, 0.0, 0.22)
    surface("BellGlass", 0xE6FFFA, 0.0, 0.05)


def gate():
    """Half a curtain of living vines, hung on its left edge. Two of them close a way."""
    h = Model("GateLeaf")
    r = Random(90)
    wide, tall = 1.16, 2.2
    ropes = []
    for k in range(8):
        x = 0.03 + (wide - 0.05) * k / 7
        a, b = r.uniform(0, tau), r.uniform(0.02, 0.05)
        pts = [V((x + b * sin(a + y * 5.2) + 0.012 * sin(y * 17 + k), y, 0.035 * sin(a * 2 + y * 3.7 + k * 2.1))) for y in (tall * j / 26 for j in range(27))]
        ropes.append(pts)
    for k in range(7):
        # Slanting shoots tie the upright ones together.
        y0, y1 = r.uniform(0.1, 1.7), r.uniform(0.1, 2.1)
        ropes.append([V((wide * j / 20, y0 + (y1 - y0) * j / 20 + 0.07 * sin(j * 0.7 + k), 0.05 * sin(j * 1.1 + k * 2))) for j in range(21)])
    for i, pts in enumerate(ropes):
        w = r.uniform(0.011, 0.021) if i < 8 else r.uniform(0.007, 0.012)
        h.tube(pts, [w * (1.1 - 0.35 * j / len(pts)) for j in range(len(pts))], mixed(0x5A2C34, 0x93625A, r.random()), "FloraBark", 6)
    from flora import facing

    for i in range(250):
        pts = r.choice(ropes)
        p = r.choice(pts)
        s = r.choice((-1, 1))
        way = V((r.uniform(-0.6, 0.6), r.uniform(-0.2, 0.5), s))
        turn = facing(way) @ Q((0, 0, 1), pi + r.uniform(-0.9, 0.9))
        dark, light = r.choice(((0x6E1A31, 0xC2536B), (0x55605E, 0x9DB0A4), (0x7E3F3A, 0xC98A6A)))
        sheet(h, "FloraLeaf", p, turn, r.uniform(0.09, 0.15), r.uniform(0.03, 0.045), outline=lambda t: oval(t, 0.4, 0.35, 0.8), bend=0.5, cup=0.15, fold=0.2, paint=lambda t, x: mixed(mixed(dark, light, 0.3 + 0.6 * t), 0xF0C0B2, 0.5 * max(0, 1 - abs(x) * 7)), n=5, k=5)
    # Trumpets of a dusk-flowering bindweed.
    for i in range(24):
        p = r.choice(r.choice(ropes)) + V((0, 0, 0.01))
        s = 1 if i % 3 else -1
        turn = facing(V((r.uniform(-0.5, 0.5), 0.25, s)))
        n, k = 7, 20
        vs, fs, tones = [], [], []
        for j in range(n + 1):
            t = j / n
            rad = 0.006 + 0.056 * t**2.4
            for m in range(k):
                a = tau * m / k
                star = 1 + 0.06 * cos(a * 5) * t
                vs.append(p + turn @ V((rad * star * cos(a), rad * star * sin(a), 0.085 * (t - 0.12 * t**5))))
                tones.append(mixed(shaded([(0, 0xF6E3B8), (0.4, 0xFFF3EC), (0.8, 0xF7B9C9), (1, 0xE58BA8)], t), 0xFFFFFF, 0.6 * max(0, cos(a * 5)) ** 4))
                if j:
                    b, d = (j - 1) * k + m, (j - 1) * k + (m + 1) % k
                    fs.append((b, d, d + k, b + k))
        h.part("FloraPetal", vs, fs, colors=tones, smooth=True)
    h.finish()

    # An iron hoop for the way into the dome, where no arch was built.
    from house import bays
    from iron import rib

    b = bays()[1]
    h = Model("Hoop")
    u = b.across(5.62)
    pts = [b.site(u, y, -1.22) for y in (0.1, 0.8, 1.6, 2.2)]
    pts += [b.site(u, 2.2 + 0.95 * sin(pi * j / 16), -1.22 * cos(pi * j / 16)) for j in range(1, 16)]
    pts += [b.site(u, y, 1.22) for y in (2.2, 1.6, 0.8, 0.1)]
    c = b.site(u, 2.2, 0)
    rib(h, pts, lambda j: (V((0, 0, 0)) + (pts[j] - V((c.x, min(pts[j].y, 2.2), c.z)))).normalized(), deep=0.17)
    finial(h, b.site(u, 3.17, 0), 0.6)
    # The curtain hangs from a transom, with a small fan above it.
    at = lambda r, t: b.site(u, 2.24 + 0.95 * r * sin(t), -1.22 * r * cos(t))
    sweep(h, [b.site(u, 2.24, s) for s in (-1.2, 0, 1.2)], (0, 1, 0), bar(0.07, 0.09), worn())
    for j in range(1, 8):
        h.tube([at(0.24, pi * j / 8), at(0.95, pi * j / 8)], 0.012, worn(), IRON, 5)
    h.tube([at(0.6, pi * j / 20) for j in range(21)], 0.012, worn(), IRON, 5)
    h.tube([at(0.24, pi * j / 12) for j in range(13)], 0.017, WHITE, GOLD, 6)
    for j in range(3):
        t = pi * (j + 0.5) / 3
        leaf(h, at(0.03, t), at(0.21, t), b.u, 0.05, WHITE, GOLD)
    for s in (-1, 1):
        h.box(b.site(u, 0.03, 1.14 * s), (0.42, 0.34, 0.42), tone(0.1), STONE, 0.03, Q((0, 1, 0), b.d["face"]))
    h.finish()


def petal():
    h = Model("LoosePetal")
    sheet(h, "FloraPetal", (0, 0.004, -0.03), Q((1, 0, 0), pi / 2), 0.075, 0.026, outline=lambda t: oval(t, 0.25, 0.6, 0.5), bend=-0.7, cup=0.45, paint=lambda t, x: shaded([(0, 0xF6A9BE), (0.5, 0xFFF0EE), (1, 0xFBD3DB)], t), n=5, k=5)
    h.finish()
