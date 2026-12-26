"""What a village leaves on the ground when nobody can see it: footings,
worn floors, streets, gratings, a well, and beds of flowers in rows."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
from hide import strip
from joinery import BRICK, IRON, LEAF, PAINT, ROPE, STONE, WOOD, blossom, leaf
from studio import Q, UP, V, X, Y, Z, Model, dims, scale, white

INK, PALE = 0x23262E, 0xEFE8DB
half = pi / 2
# Where each front door is, in the frame of its house.
doors = dict(Raspberry=-0.78, Cobalt=-0.1, Marigold=0.0, Pistachio=0.1, Townhall=0.0, Coral=0.6, Mint=-0.55, Sky=0.42)
floors = dict(
    Raspberry=(0xF3E6D8, 0xD9A79C), Cobalt=(0xF1ECE2, 0x8E9DBE), Marigold=(0xF3E3C2, 0xD8B07A), Pistachio=(0xE3B79A, 0xD09C80),
    Townhall=(0xF4EEE6, 0xB6A6CC), Coral=(0xEBD2BC, 0xD8A893), Mint=(0xEAF0E8, 0x9CC4BA), Sky=(0xE9DCC6, 0xA9BFD6),
)


class Frame:
    def __init__(self, at, turn):
        self.at, self.q = V(at), Q(Y, turn)

    def __call__(self, x, y, z):
        return self.at + self.q @ V((x, y, z))


def tile(h, f, x, z, w, d, y, colour, m=STONE, edge=0.014, drop=0.03):
    """A flat stone with worn edges, seen only from above."""
    a, b = w / 2, d / 2
    top = [(-a + edge, 0, -b + edge), (-a + edge, 0, b - edge), (a - edge, 0, b - edge), (a - edge, 0, -b + edge)]
    low = [(-a, -drop, -b), (-a, -drop, b), (a, -drop, b), (a, -drop, -b)]
    vs = [f(x + px, y + py, z + pz) for px, py, pz in top + low]
    fs = [(0, 1, 2, 3)] + [(i, i + 4, (i + 1) % 4 + 4, (i + 1) % 4) for i in range(4)]
    u = (x * 3.1 + z * 1.7) % 1
    h.part(m, vs, fs, colour, [(u + p[0] * 0.5, p[2] * 0.5) for p in top + low], [1.0] * 4 + [0.62] * 4)


def footing(h, s, r):
    """The lowest course of a house, its floor, and the step before its door."""
    f = Frame(s["at"], s["turn"])
    w, d = s["size"]
    name = s["id"]
    if name == "Gatehouse":
        # Two old piers stand in the water. What they carried is gone.
        for side in (-1, 1):
            for course in range(3):
                n = 5
                for i in range(n):
                    if course == 2 and i in ((1, 3) if side < 0 else (0, 3)):
                        continue
                    z = -d / 2 + d * (i + 0.5) / n
                    h.box(f(side * (w / 2 - 0.3), -2.02 + 0.27 * course, z), (0.7, 0.262, d / n - 0.012), scale(0xD8D0C4, r.uniform(0.88, 1.04)), STONE, 0.025, f.q)
        return
    door = doors[name]
    for side, (long, off) in enumerate(((w, d / 2), (d, w / 2), (w, d / 2), (d, w / 2))):
        q = f.q @ Q(Y, side * half)
        x = -long / 2 - 0.13
        while x < long / 2 + 0.12:
            step = min(r.uniform(0.3, 0.55), long / 2 + 0.13 - x)
            if long / 2 + 0.13 - x - step < 0.18:
                step = long / 2 + 0.13 - x
            c = x + step / 2
            x += step
            if side == 0 and abs(c - door) < 0.3 + step / 2:
                continue
            h.box(f.at + q @ V((c, 0.0, off)), (step - 0.01, 0.13 + r.uniform(-0.012, 0.012), 0.27), scale(PALE, r.uniform(0.9, 1.03)), STONE, 0.02, q)
    # The threshold, hollowed by feet.
    n = 7
    for i in range(n):
        u = (i + 0.5) / n - 0.5
        tile(h, f, door + u * 0.8, d / 2 + 0.03, 0.8 / n + 0.002, 0.34, 0.075 - 0.03 * cos(u * pi) ** 2, 0xE2D8C8, edge=0.001, drop=0.12)
    # The floor, with the foot of an inner wall and the place of the hearth.
    light, dark = floors[name]
    size = 0.29
    nx, nz = max(4, round((w - 0.3) / size)), max(4, round((d - 0.3) / size))
    a, b = (w - 0.3) / nx, (d - 0.3) / nz
    for i in range(nx):
        for j in range(nz):
            x, z = -w / 2 + 0.15 + a * (i + 0.5), -d / 2 + 0.15 + b * (j + 0.5)
            wear = r.uniform(0.92, 1.03)
            tile(h, f, x, z, a - 0.006, b - 0.006, 0.022, scale(dark if (i + j) % 2 else light, wear), edge=0.006, drop=0.02)
    wall = -d / 2 + d * 0.42
    x = -w / 2 + 0.2
    while x < w / 2 - 0.2:
        step = r.uniform(0.26, 0.4)
        if abs(x + step / 2 - 0.3 * w / 2) > 0.36:
            h.box(f(x + step / 2, 0.03, wall), (step - 0.01, 0.09, 0.13), scale(PALE, r.uniform(0.88, 0.98)), STONE, 0.015, f.q)
        x += step
    h.box(f(-w / 2 + 0.42, 0.03, wall - 0.42), (0.44, 0.07, 0.5), 0x5B5661, STONE, 0.015, f.q)
    for k in range(3):
        h.box(f(-w / 2 + 0.69, 0.035, wall - 0.58 + 0.16 * k), (0.09, 0.09, 0.15), scale(0xB9705C, r.uniform(0.9, 1.05)), STONE, 0.01, f.q)


def grating(h, f, x, z, w=0.42, d=0.26, turn=0.0):
    """Light for a cellar."""
    q = f.q @ Q(Y, turn)
    at = f(x, 0, z)
    for s in (-1, 1):
        h.box(at + q @ V((0, 0.012, s * (d / 2 + 0.04))), (w + 0.16, 0.05, 0.08), 0xE2DACB, STONE, 0.012, q)
        h.box(at + q @ V((s * (w / 2 + 0.04), 0.012, 0)), (0.08, 0.05, d), 0xE2DACB, STONE, 0.012, q)
    h.box(at + q @ V((0, -0.005, 0)), (w, 0.02, d), 0x17151C, STONE, 0.0, q)
    for i in range(7):
        h.box(at + q @ V((w * ((i + 0.5) / 7 - 0.5), 0.02, 0)), (0.016, 0.02, d), INK, IRON, 0.004, q)
    h.box(at + q @ V((0, 0.02, 0)), (w, 0.02, 0.018), INK, IRON, 0.004, q)


def street(h, tree, zones, taken, r):
    """Setts, laid in rows and missing here and there where the rock shows."""
    for (cx, cz), (long, wide), turn, top, bend in zones:
        f = Frame((cx, 0, cz), turn)
        row, k = -long / 2, 0
        while row < long / 2:
            step = 0.135
            across = -wide / 2 + (0.09 if k % 2 else 0)
            while across < wide / 2:
                w = r.uniform(0.17, 0.24)
                x, z = row + step / 2, across + w / 2 + bend * (row / long) ** 2
                across += w
                p = f(x, 0, z)
                edge = min(long / 2 - abs(row), wide / 2 - abs(across - w / 2))
                if edge < 0.16 and r.random() < 0.55 - edge * 2:
                    continue
                if r.random() < 0.025 or any(inside(p) for inside in taken):
                    continue
                hit = tree.ray_cast(V((p.x, 6, p.z)), V((0, -1, 0)))[0]
                if hit is None or abs(hit.y - top) > 0.09:
                    continue
                # The middle of a street is worn paler and lower.
                worn = max(0, 1 - abs(z) / (wide * 0.36))
                c = scale(r.choice([0xC9B8B4, 0xBBAAAE, 0xD3C3B6, 0xB4A2AC]), r.uniform(0.9, 1.06) * (1 + 0.12 * worn))
                tile(h, f, x, z, step - 0.012, w - 0.012, hit.y + 0.034 - 0.012 * worn + r.uniform(-0.004, 0.004), c, edge=0.018, drop=0.05)
            row += step
            k += 1


def stair(h, x, z, top, wide=1.0):
    """From the street down to the sea, cut into the rock."""
    n = 9
    for i in range(n):
        y = top - (top - 0.16) * (i + 0.6) / n
        zz = z + 0.235 * (i + 0.5)
        h.box((x, y - 0.13, zz), (wide, 0.26, 0.3), scale(PALE, 0.93 + 0.03 * (i % 3)), STONE, 0.022, Q(Y, 0.012 * (-1) ** i))
    # Two posts and a rope for wet days.
    for zz, y in ((z + 0.05, top), (z + 0.235 * n + 0.1, 0.22)):
        h.rod((x + wide / 2 - 0.08, y - 0.3, zz), (x + wide / 2 - 0.08, y + 0.62, zz), 0.042, 0x5F4C44, WOOD, n=10)
        h.turn(IRON, (x + wide / 2 - 0.08, y + 0.6, zz), [(0.05, 0), (0.052, 0.03), (0.03, 0.05), (0.0, 0.055)], INK, UP, 12)
    a, b = V((x + wide / 2 - 0.08, top + 0.52, z + 0.05)), V((x + wide / 2 - 0.08, 0.74, z + 0.235 * n + 0.1))
    h.tube([a.lerp(b, i / 12) - Y * 0.3 * (i / 12) * (1 - i / 12) for i in range(13)], 0.014, 0xD8C29A, ROPE, 6)


def well(h, x, z, y):
    r = Random(9)
    n = 14
    for course in range(3):
        for i in range(n):
            a = tau * (i + 0.5 * (course % 2)) / n
            h.box((x + 0.42 * cos(a), y + 0.07 + 0.14 * course, z + 0.42 * sin(a)), (0.185, 0.134, 0.15), scale(PALE, r.uniform(0.84, 1.02)), STONE, 0.02, Q(Y, half - a))
    prof = [(0.33, -0.02), (0.33, 0.06), (0.36, 0.085), (0.5, 0.085), (0.53, 0.06), (0.53, 0.0), (0.33, -0.02)]
    h.turn(STONE, (x, y + 0.42, z), prof[::-1], 0xF3ECDF, UP, 32)
    h.turn(STONE, (x, y + 0.1, z), [(0.34, 0), (0.0, 0.0)], 0x1E2A38, UP, 24)
    oak = 0x8E6B52
    for s in (-1, 1):
        h.beam((x + s * 0.5, y, z), (x + s * 0.46, y + 1.3, z), 0.09, 0.09, scale(oak, 0.9), WOOD, 0.012)
        h.beam((x + s * 0.5, y + 0.05, z + 0.34), (x + s * 0.47, y + 0.78, z), 0.06, 0.06, scale(oak, 0.8), WOOD, 0.01)
    h.turn(WOOD, (x - 0.4, y + 1.12, z), [(0.0, 0), (0.075, 0.0), (0.075, 0.8), (0.0, 0.8)], oak, Q(Y, half), 14)
    for i in range(9):
        h.pipe((x - 0.13 + 0.032 * i, y + 1.12, z), 0.083, 0.013, 0xD8C29A, ROPE, Q(Y, half), 14, k=5)
    h.beam((x - 0.62, y + 1.3, z), (x + 0.62, y + 1.3, z), 0.1, 0.07, scale(oak, 0.95), WOOD, 0.012)
    # The crank, and a pail that hangs over the water.
    h.tube([(x + 0.4, y + 1.12, z), (x + 0.6, y + 1.12, z), (x + 0.6, y + 0.94, z + 0.05), (x + 0.74, y + 0.94, z + 0.05)], 0.014, INK, IRON, 7)
    pail((x + 0.03, y + 1.04, z + 0.08))


def pail(at):
    """Goes down when somebody turns the crank."""
    h = Model("Pail", at)
    h.turn(WOOD, (0, -0.52, 0), [(0.0, 0.0), (0.1, 0.0), (0.125, 0.24), (0.108, 0.24), (0.09, 0.03)], 0xA87F62, UP, 16)
    for t in (0.05, 0.19):
        h.pipe((0, -0.52 + t, 0), 0.108 + 0.1 * t, 0.007, INK, IRON, UP, 18, k=5)
    h.tube([(0.12 * cos(pi * i / 8), -0.29 + 0.11 * sin(pi * i / 8), 0) for i in range(9)], 0.007, INK, IRON, 5)
    h.finish()
    h = Model("PailRope", at)
    h.rod((0, 0, 0), (0, -0.18, 0), 0.01, 0xD8C29A, ROPE, n=5)
    h.finish()


def garden(h, x, z, y, turn):
    """Four beds in a row, better kept than anything one can see here."""
    f = Frame((x, y, z), turn)
    r = Random(12)
    for bed in range(4):
        zz = -0.66 + 0.44 * bed
        for s in (-1, 1):
            h.box(f(0, 0.05, zz + s * 0.15), (1.9, 0.12, 0.035), scale(0xA58268, r.uniform(0.85, 1.05)), WOOD, 0.008, f.q)
            h.box(f(s * 0.95, 0.05, zz), (0.035, 0.12, 0.3), scale(0xA58268, r.uniform(0.85, 1.05)), WOOD, 0.008, f.q)
        h.box(f(0, 0.045, zz), (1.86, 0.09, 0.27), 0x5B463F, STONE, 0.03, f.q)
        n = 11
        for i in range(n):
            p = f(-0.84 + 1.68 * i / (n - 1) + r.gauss(0, 0.012), 0.09, zz + r.gauss(0, 0.012))
            if bed == 1:
                # Lettuce, green and red in turn.
                for k in range(11):
                    a, t = tau * k * 0.382, (k + 1) / 11
                    d = V((cos(a) * t, 1.05 - 0.75 * t, sin(a) * t))
                    leaf(h, p + d * 0.01, d, 0.05 + 0.05 * t, 0.026 + 0.018 * t, scale((0x8DB75B, 0x9A5A6E)[i % 2], 1.15 - 0.3 * t))
                continue
            tall = r.uniform(0.17, 0.24) * (0.8 if bed == 3 else 1)
            for k in range(5):
                a = r.random() * tau
                leaf(h, p, V((cos(a) * 0.35, 1, sin(a) * 0.35)), tall * r.uniform(0.6, 0.95), 0.016, r.choice([0x5E8F55, 0x73A162, 0x4C7A4E]))
            top = p + Y * tall
            h.rod(p, top, 0.004, 0x6F9A5C, LEAF, n=4)
            colour = {0: (0xF2577D, 0xFF8FA6), 2: (0xF8B93A, 0xFBD36B), 3: (0x7C6CD0, 0xA598E6)}[bed][i % 2]
            for k in range(3):
                blossom(h, top + Y * 0.008 * k, 0.05 * (1 - 0.25 * k), scale(colour, 0.92 + 0.08 * k), (r.gauss(0, 0.2), 1, r.gauss(0, 0.2)), r)
    # A can stands where somebody has just put it down.
    c = f(1.24, 0.0, 0.32)
    h.turn(PAINT, c, [(0.0, 0.0), (0.1, 0.0), (0.105, 0.02), (0.095, 0.2), (0.1, 0.215), (0.085, 0.2), (0.075, 0.17), (0.0, 0.16)], 0x3E7F8A, UP, 20)
    h.tube([c + f.q @ V(p) for p in ((0.09, 0.05, 0), (0.18, 0.13, 0), (0.27, 0.24, 0))], [0.02, 0.014, 0.012], 0x3E7F8A, PAINT, 8)
    h.turn(PAINT, c + f.q @ V((0.265, 0.235, 0)), [(0.012, 0), (0.036, 0.04), (0.0, 0.045)], 0x3E7F8A, Z.rotation_difference(f.q @ V((0.62, 0.78, 0))), 14)
    h.tube([c + f.q @ V((-0.05 - 0.09 * sin(pi * i / 8), 0.06 + 0.24 * i / 8, 0)) for i in range(9)], 0.009, 0x3E7F8A, PAINT, 6)


def doorstep(h):
    """Somebody lives here, or how would the milk have come?"""
    s = next(q for q in dims["houses"] if q["id"] == "Raspberry")
    f = Frame(s["at"], s["turn"])
    z = s["size"][1] / 2
    # A broom that leans against nothing.
    a, b = f(-1.26, 0.04, z + 0.4), f(-1.23, 1.22, z + 0.07)
    d = (b - a).normalized()
    h.rod(a + d * 0.3, b, 0.014, 0xC9A06E, WOOD, n=8)
    turn = Z.rotation_difference(d)
    h.turn(ROPE, a, [(0.0, 0.0), (0.1, 0.0), (0.078, 0.16), (0.03, 0.3), (0.018, 0.34)], 0xE0BD7C, turn, 14)
    for t in (0.2, 0.26):
        h.pipe(a + d * t, 0.062 - 0.1 * (t - 0.2), 0.006, 0xB8475A, ROPE, turn, 14, k=5)
    s = next(q for q in dims["houses"] if q["id"] == "Marigold")
    f = Frame(s["at"], s["turn"])
    z = s["size"][1] / 2
    for x, dz in ((0.6, 0.3), (0.73, 0.36)):
        h.turn(PAINT, f(x, 0.0, z + dz), [(0.0, 0.0), (0.05, 0.0), (0.052, 0.02), (0.052, 0.13), (0.03, 0.18), (0.026, 0.22), (0.032, 0.225), (0.03, 0.24), (0.0, 0.243)], 0xFBFAF4, UP, 16)
        h.turn(PAINT, f(x, 0.236, z + dz), [(0.033, 0.0), (0.03, 0.014), (0.0, 0.018)], 0xC24A5E, UP, 14)


def light_ring(h):
    """Where the lighthouse stands: a ring, and a rose of the winds inside."""
    t = dims["tower"]
    f = Frame(t["at"], 0.0)
    r = Random(3)
    n = 22
    for i in range(n):
        a = tau * i / n
        if abs((a - 2.07 + pi) % tau - pi) < 0.2:
            continue
        h.box(f(cos(a) * 1.5, 0.0, sin(a) * 1.5), (0.41, 0.14, 0.27), scale(PALE, r.uniform(0.9, 1.03)), STONE, 0.02, Q(Y, half - a))
    m = 32
    for ring, (r0, r1) in enumerate(((0.0, 0.46), (0.47, 0.9), (0.91, 1.33))):
        k = 16
        for i in range(k):
            a0, a1 = tau * i / k + 0.008, tau * (i + 1) / k - 0.008
            pts = [(r0, a0), (r1, a0), (r1, (a0 + a1) / 2), (r1, a1), (r0, a1)]
            vs = [f(p * cos(a), 0.024, p * sin(a)) for p, a in pts]
            tone = 0x8FA3C6 if (i + ring) % 2 else 0xF1ECE2
            h.part(STONE, vs, [(4, 3, 2, 1, 0)], scale(tone, r.uniform(0.94, 1.03)), [(p * cos(a) * 0.5, p * sin(a) * 0.5) for p, a in pts])


def build_on(tree):
    r = Random(29)
    h = Model("Traces")
    spots = [V(s) for s in dims["spots"]]
    frames = [(Frame(s["at"], s["turn"]), s["size"]) for s in dims["houses"]]

    def within(p):
        for f, (w, d) in frames:
            q = f.q.inverted() @ (p - f.at)
            if abs(q.x) < w / 2 + 0.2 and abs(q.z) < d / 2 + 0.24:
                return True
        t = dims["tower"]["at"]
        return hypot(p.x - t[0], p.z - t[2]) < 1.72

    def stands(p):
        return any(hypot(p.x - s.x, p.z - s.z) < 0.46 for s in spots)

    def yard(p):
        x, _, z = dims["spots"][8]
        return abs(p.x - x) < 0.95 and z - 1.6 < p.z < z - 0.2

    taken = [within, stands, yard]
    for s in dims["houses"]:
        footing(h, s, r)
    light_ring(h)
    street(
        h, tree,
        [
            ((-4.75, 1.3), (3.9, 1.5), 0.1, 2.35, 0.2),
            ((-0.5, 0.75), (2.7, 1.2), -0.04, 2.35, 0.0),
            ((2.75, -4.2), (3.3, 2.1), half - 0.08, 2.9, 0.0),
            ((6.05, -2.25), (2.7, 0.9), 0.12, 2.35, 0.0),
            ((-3.9, -3.75), (3.9, 0.7), 0.12, 3.1, 0.0),
            ((1.5, -5.95), (4.6, 0.55), 0.0, 3.2, 0.0),
            ((-9.4, -2.6), (3.2, 2.3), -0.2, 2.5, 0.0),
            ((4.1, 7.35), (5.2, 0.62), 0.03, 1.95, 0.0),
            ((1.75, 6.5), (0.8, 1.6), 0.0, 1.95, 0.0),
            ((12.5, 2.95), (2.0, 1.2), -0.35, 2.4, 0.0),
            ((12.1, -2.3), (2.4, 0.9), 0.1, 2.7, 0.0),
            ((9.3, 4.6), (1.7, 2.4), 0.3, 2.7, 0.0),
        ],
        taken, r,
    )
    at = {s["id"]: Frame(s["at"], s["turn"]) for s in dims["houses"]}
    size = {s["id"]: s["size"] for s in dims["houses"]}
    for name, x in (("Raspberry", 0.5), ("Marigold", -0.84), ("Townhall", 1.12), ("Mint", 0.4), ("Pistachio", -0.86)):
        grating(h, at[name], x, size[name][1] / 2 + 0.36)
    stair(h, 1.3, 6.95, 1.92)
    well(h, 0.0, 6.55, 1.88)
    garden(h, -2.35, 6.35, 1.9, 0.2)
    doorstep(h)
    strip(h, -9, tree)
    h.finish()
