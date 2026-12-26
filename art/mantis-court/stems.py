"""Everything that hangs in the courts, in single pieces.

The browser strings them along the stems: a vine is drawn along y from 0 to 1 and
bent there, and bells, thorns, leaves and buds sit at their own origin.
"""

from math import cos, pi, sin, tau
from random import Random
from studio import V, Q, Model, tint
from petals import around, curve, dice, lance, mixed, oval, shaded, sheet, stalk

GOLD, HONEY = "StemGold", "StemHoney"
WOOD, VELVET = "StemWood", "StemVelvet"
GREEN = "StemGreen"
SILVER, STAR = "StemSilver", "StemStar"
# Named the way they are used, so that the browser can build them from a list.


def strand(h, mat, radius, off, turns, phase, colour, n=72, k=7, swell=None):
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        a = tau * turns * t + phase
        c = V((off * cos(a), t, off * sin(a)))
        r = radius * (swell(t) if swell else 1)
        for i in range(k):
            b = tau * i / k
            vs.append(c + V((r * cos(b), 0, r * sin(b))))
            f = cos(b - a) * 0.5 + 0.5
            tones.append(mixed(mixed(colour, 0x000000, 0.45), colour, 0.35 + 0.65 * f) if off else tint(colour))
            if j:
                p, q = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, q + k, q))
    h.part(mat, vs, fs, colors=tones, smooth=True)


def vines():
    h = Model("VineGold")
    for i in range(3):
        strand(h, GOLD, 0.021, 0.0215, 5.5, tau * i / 3, (0xFFC04A, 0xF2A93A, 0xFFD27A)[i], n=110)
    strand(h, GOLD, 0.0065, 0.0435, 12, 0.6, 0xFFE3A0, n=150, k=5)
    h.finish()

    h = Model("VineCrimson")
    r = Random(8)
    vs, fs, tones = [], [], []
    n, k = 60, 14
    for j in range(n + 1):
        t = j / n
        knobs = 1 + 0.13 * sin(t * 31) * sin(t * 12.7 + 1) + 0.05 * r.uniform(-1, 1)
        for i in range(k):
            a = tau * i / k + t * 5.2
            ridge = 1 + 0.17 * cos(7 * tau * i / k)
            q = 0.041 * knobs * ridge
            vs.append((q * cos(a), t, q * sin(a)))
            tones.append(mixed(0x3B0614, 0xB01438, 0.5 + 0.5 * cos(7 * tau * i / k) - 0.12 * r.random()))
            if j:
                p, s = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, s + k, s))
    h.part(WOOD, vs, fs, colors=tones, smooth=True)
    h.finish()

    h = Model("VineGreen")
    joint = [0.0, 0.21, 0.42, 0.61, 0.8, 1.0]

    def swell(t):
        d = min(abs(t - q) for q in joint)
        return 0.94 + 0.55 * max(0, 1 - d / 0.022) ** 2

    strand(h, GREEN, 0.034, 0, 0, 0, 0x2C8468, n=110, k=9, swell=swell)
    h.finish()


def bell():
    """A honey bell on a curled stalk. The mouth has six points that turn out."""
    h = Model("Bell")
    path = curve((0, 0, 0), (0.03, 0.035, 0), (0.055, 0.02, 0), (0.055, -0.035, 0), 8)
    stalk(h, GOLD, path, 0.0085, 0.006, 0xF3B54A, 5)
    c = V((0.055, -0.035, 0))
    rows = [(0.0, 0.006), (0.004, 0.022), (0.02, 0.041), (0.05, 0.053), (0.088, 0.056), (0.122, 0.062), (0.148, 0.077), (0.163, 0.098), (0.168, 0.112)]
    n = 36
    for skin in (0, 1):
        vs, fs, tones = [], [], []
        for j, (y, r) in enumerate(rows):
            t = j / (len(rows) - 1)
            for i in range(n):
                a = tau * i / n
                point = (0.5 + 0.5 * cos(6 * a)) ** 1.5
                lobe = 1 + 0.035 * cos(6 * a) * sin(pi * min(1, t * 1.2))
                drop = 0.034 * point * max(0, (t - 0.62) / 0.38) ** 1.2
                k = r * lobe * (1 + 0.24 * point * max(0, (t - 0.7) / 0.3)) - skin * 0.0028
                vs.append(c + V((k * cos(a), -y - drop + skin * 0.0018, k * sin(a))))
                rib = 0.5 + 0.5 * cos(6 * a)
                tone = shaded([(0, 0x8E4510), (0.22, 0xD27F1A), (0.6, 0xF2A83A), (0.88, 0xFFCF77), (1, 0xFFE9BE)], t)
                tones.append(mixed(tone, 0xB5651A, 0.34 * rib**8 * (1 - t)) if not skin else mixed(tone, 0xFFD98A, 0.4))
                if j:
                    p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                    fs.append((p, q, q + n, p + n) if not skin else (p, p + n, q + n, q))
        h.part(HONEY, vs, fs, colors=tones, smooth=True)
    for i in range(5):
        a = tau * i / 5 + 0.3
        q = c + V((0.02 * cos(a), -0.15, 0.02 * sin(a)))
        h.rod(c - V((0, 0.02, 0)), q, 0.0024, 0xFFE6A8, HONEY, 0.0018, 4)
        h.ball(q, (0.0062, 0.0105, 0.0062), 0xE07E1E, HONEY, None, 6, 4)
    for i in range(6):
        a = tau * (i + 0.5) / 6
        sheet(h, GOLD, c + V((0, -0.001, 0)), Q((0, 1, 0), a) @ Q((1, 0, 0), pi - 0.72), 0.05, 0.011, outline=lance, bend=0.8, colour=0xD79A35, n=4, k=3)
    h.finish()

    h = Model("GoldLeaf")
    stalk(h, GOLD, curve((0, 0, 0), (0, 0.012, 0.012), (0, 0.024, 0.02), (0, 0.04, 0.025), 4), 0.007, 0.004, 0xF0B24A, 5)

    def paint(t, x):
        rib = max(0, 1 - abs(x) * 7)
        vein = 0.5 + 0.5 * cos((t * 9 + abs(x) * 2.6) * pi)
        return mixed(mixed(0xC98A2B, 0xFFD680, 0.35 + 0.4 * vein * abs(x)), 0xFFE9B4, rib * 0.8)

    sheet(h, GOLD, (0, 0.036, 0.024), Q((1, 0, 0), 0.5), 0.155, 0.043, outline=lambda t: oval(t, 0.1, 0.36, 1.1), bend=0.75, fold=0.32, paint=paint, n=10, k=7)
    h.finish()


def thorn():
    """A rose thorn: a long oval foot that sweeps up into a hooked point."""
    h = Model("Thorn")
    n, k = 9, 10
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        wide = 0.03 * (1 - t) ** 1.35 + 0.0012
        tall = 0.055 * (1 - t) ** 1.7 + 0.0016
        z = 0.03 + 0.125 * t
        y = 0.052 * t**2.1
        for i in range(k):
            a = tau * i / k
            vs.append((wide * 0.62 * cos(a), y + tall * sin(a), z))
            tones.append(shaded([(0, 0x5B0A1E), (0.35, 0xC21F45), (0.75, 0xF06A7E), (1, 0xFFE2DC)], t))
            if j:
                p, q = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, q, q + k, p + k))
    fs.append(tuple(range(n * k, n * k + k)))
    h.part(WOOD, vs, fs, colors=tones, smooth=True)
    h.finish()


def bloom():
    """A dark rose of velvet, wide open, with a black heart."""
    h = Model("Velvet")
    stalk(h, WOOD, curve((0, 0, 0), (0, 0.01, 0.03), (0, 0.02, 0.05), (0, 0.02, 0.085), 6), 0.017, 0.013, 0x6B0D24, 7)
    c = V((0, 0.02, 0.085))
    r = Random(12)

    def paint(t, x):
        edge = max(0, t - 0.7) / 0.3
        tone = shaded([(0, 0x1C020B), (0.35, 0x5A0619), (0.8, 0x96102F), (1, 0xCB2B4C)], t)
        vein = 0.5 + 0.5 * cos((x * 5 + 0.4 * sin(t * 7)) * pi)
        return mixed(mixed(tone, 0x2C0410, 0.3 * vein * (1 - t)), 0xE8607A, 0.42 * edge**3 + 0.15 * abs(x) ** 6)

    for layer, (count, open_, length, width, bend) in enumerate(
        ((5, 1.5, 0.185, 0.088, 0.55), (5, 1.12, 0.155, 0.076, 0.42), (4, 0.7, 0.112, 0.058, -0.1), (3, 0.32, 0.075, 0.042, -0.5))
    ):
        for i in range(count):
            a = tau * (i + layer * 0.5) / count + r.uniform(-0.1, 0.1)
            sheet(
                h, VELVET, c + V((0, 0, 0.006 * layer)), around(None, a, open_ + r.uniform(-0.09, 0.09)),
                length * r.uniform(0.93, 1.05), width, outline=lambda t: oval(t, 0.22, 0.6, 0.5),
                bend=bend, cup=0.34 - 0.05 * layer, ruffle=0.07, waves=1.5, paint=paint, n=13, k=11, seed=r.random(), crowd=2.1, tip=-0.22,
            )
    for i in range(16):
        a = tau * i / 16 + r.uniform(-0.2, 0.2)
        d = V((cos(a) * r.uniform(0.012, 0.034), sin(a) * r.uniform(0.012, 0.034), r.uniform(0.05, 0.075)))
        h.tube([c, c + d * 0.6, c + d], 0.0017, 0x7E1430, VELVET, 4)
        h.ball(c + d, (0.0052,) * 3, 0xF4B9B4, VELVET, None, 6, 4)
    for i in range(5):
        sheet(h, WOOD, c - V((0, 0, 0.012)), around(None, tau * i / 5 + 0.6, 1.9), 0.11, 0.022, outline=lance, bend=0.5, colour=0x7A1530, n=6, k=3)
    h.finish()


    h = Model("VelvetBud")
    stalk(h, WOOD, curve((0, 0, 0), (0, 0.02, 0.03), (0, 0.035, 0.05), (0, 0.03, 0.09), 6), 0.011, 0.008, 0x6B0D24, 6)
    q = Q((1, 0, 0), pi / 2 - 0.3)
    c = V((0, 0.03, 0.088))
    for layer, size in enumerate((0.085, 0.092)):
        for i in range(4):
            sheet(h, VELVET, c, q @ Q((0, 1, 0), tau * (i + 0.5 * layer) / 4) @ Q((1, 0, 0), 0.42 + 0.1 * layer), size, 0.036, outline=lambda t: oval(t, 0.4, 0.42, 0.9),
                  bend=-0.85, cup=0.55, paint=lambda t, x: shaded([(0, 0x4B0616), (0.6, 0xA0132F), (1, 0xDB4562)], t), n=9, k=7, crowd=1.8, tip=-0.12)
    for i in range(5):
        sheet(h, WOOD, c, q @ Q((0, 1, 0), tau * i / 5) @ Q((1, 0, 0), 0.7), 0.06, 0.013, outline=lance, bend=-0.4, colour=0x7A1530, n=5, k=3)
    h.finish()


def shoots():
    h = Model("Tendril")
    pts, rad = [], []
    n = 90
    for j in range(n + 1):
        t = j / n
        if t < 0.22:
            u = t / 0.22
            pts.append(V((0.02 * u * u, 0.03 * u, 0.075 * u)))
        else:
            u = (t - 0.22) / 0.78
            a = tau * 4.3 * u
            k = 0.043 * (1 - 0.7 * u)
            pts.append(V((0.02 + k * sin(a), 0.03 + k * (1 - cos(a)), 0.075 + 0.2 * u)))
        rad.append(0.0122 * (1 - 0.66 * t))
    h.tube(pts, rad, 0x2F8F70, GREEN, 6)
    h.finish()

    h = Model("Bud")
    stalk(h, GREEN, curve((0, 0, 0), (0, 0.015, 0.03), (0, 0.02, 0.045), (0, 0.0, 0.07), 6), 0.0105, 0.008, 0x2C8468, 6)
    q = Q((1, 0, 0), pi / 2 + 0.35)
    c = V((0, 0.0, 0.07))
    n, k = 13, 20
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        t = j / n
        r = 0.041 * (sin(pi * min(1, t * 1.02) ** 0.72) ** 0.85) * (1 - 0.32 * t) + 0.001
        for i in range(k):
            a = tau * i / k + t * 1.5
            f = 1 + 0.075 * cos(5 * tau * i / k)
            vs.append(c + q @ V((r * f * cos(a), 0.15 * t, r * f * sin(a))))
            tones.append(mixed(shaded([(0, 0x1F6B55), (0.34, 0x5DB08C), (0.7, 0xD9F0D2), (1, 0xF4FBE6)], t), 0x2C7F63, 0.55 * (0.5 - 0.5 * cos(5 * tau * i / k))))
            if j:
                p, s = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, s + k, s))
    h.part(GREEN, vs, fs, colors=tones, smooth=True)
    for i in range(4):
        sheet(h, GREEN, c, q @ Q((0, 1, 0), tau * i / 4) @ Q((1, 0, 0), 0.42), 0.075, 0.021, outline=lambda t: oval(t, 0.5, 0.35, 1), bend=-0.5, cup=0.5, colour=0x175443, n=6, k=5)
    h.finish()

    h = Model("GreenLeaf")

    def paint(t, x):
        vein = 0.5 + 0.5 * cos((t * 7 - abs(x) * 3) * tau * 0.8)
        tone = mixed(0x0F4A3C, 0x3C9A78, 0.12 + 0.5 * t + 0.2 * vein)
        return mixed(tone, 0xB9E8C6, max(0, 1 - abs(x) * 10) * 0.75 + 0.4 * abs(x) ** 12)

    stalk(h, GREEN, curve((0, 0, 0), (0, 0.01, 0.02), (0, 0.02, 0.035), (0, 0.022, 0.055), 5), 0.0095, 0.007, 0x2C8468, 5)
    sheet(h, GREEN, (0, 0.022, 0.053), Q((1, 0, 0), 1.0), 0.172, 0.073, outline=lambda t: oval(t, 0.3, 0.4, 0.85), bend=0.85, fold=0.2, cup=0.1, ruffle=0.05, paint=paint, n=13, k=9, crowd=1.35)
    h.finish()


def knots():
    """Where stems meet, a white star grows out of a silver air plant."""
    h = Model("KnotTuft")
    r = Random(5)
    for i in range(26):
        a = tau * i * 0.382 + r.uniform(-0.2, 0.2)
        rise = r.uniform(-1.1, 1.2)
        turn = Q((0, 1, 0), a) @ Q((1, 0, 0), pi / 2 - rise)
        size = r.uniform(0.13, 0.235)
        sheet(
            h, SILVER, turn @ V((0, 0.018, 0)), turn, size, 0.0125, outline=lambda t: 1 - 0.95 * t**1.2, bend=r.uniform(0.5, 1.7), fold=0.55,
            paint=lambda t, x: shaded([(0, 0x8E8696), (0.4, 0xCFCADA), (0.8, 0xE9DCE8), (1, 0xE7A6BE)], t), n=9, k=3,
        )
    h.ball((0, 0, 0), (0.058, 0.054, 0.058), 0xA79CAF, SILVER, None, 14, 9)
    h.finish()

    h = Model("KnotStar")
    r = Random(9)

    def paint(t, x):
        tone = shaded([(0, 0xCDA9D6), (0.2, 0xEBDCF2), (0.6, 0xFFFAF7), (1, 0xFFF4F2)], t)
        return mixed(tone, 0xC79BD0, 0.5 * max(0, 1 - abs(abs(x) - 0.3) * 9) * (1 - t) ** 1.2)

    for layer, (count, open_, size, width) in enumerate(((6, 1.46, 0.155, 0.045), (6, 1.02, 0.1, 0.03))):
        for i in range(count):
            sheet(
                h, STAR, (0, 0, 0.045 + 0.008 * layer), around(None, tau * (i + 0.5 * layer) / count, open_ + r.uniform(-0.08, 0.08)), size, width,
                outline=lambda t: oval(t, 0.3, 0.45, 1.15), bend=0.5, cup=0.22, fold=0.12, paint=paint, n=9, k=7, seed=i,
            )
    for i in range(12):
        a = tau * i / 12
        d = V((0.022 * cos(a), 0.022 * sin(a), 0.045))
        h.tube([(0, 0, 0.05), V((0, 0, 0.05)) + d], 0.002, 0xE9E3EE, STAR, 4)
        h.ball(V((0, 0, 0.05)) + d, (0.0055,) * 3, 0xB889C6, STAR, None, 6, 4)
    h.finish()

    # A tassel of air roots with a drop of dew closes a stem that goes nowhere.
    h = Model("KnotEnd")
    for i in range(11):
        a = tau * i * 0.382
        k = 0.012 + 0.017 * r.random()
        d = V((k * cos(a), 0, k * sin(a)))
        long = r.uniform(0.1, 0.19)
        h.tube([d * 0.4, d + V((0, -long * 0.4, 0)), d * 1.6 + V((0, -long * 0.75, 0)), d * 1.2 + V((0, -long, 0))], [0.0052, 0.0046, 0.0034, 0.002], mixed(0xBDB4C6, 0xEBCBD8, r.random()), SILVER, 5)
    h.ball((0, 0.0, 0), (0.044, 0.05, 0.044), 0xB1A6BA, SILVER, None, 12, 8)
    for i in range(7):
        sheet(h, SILVER, (0, 0.012, 0), Q((0, 1, 0), tau * i / 7) @ Q((1, 0, 0), 2.1), 0.075, 0.021, outline=lance, bend=-0.7, cup=0.4, colour=0xD9D0E0, n=6, k=5)
    h.finish()


def basket():
    """The root of a plant: a ball of silver moss in a gilt wire basket, on its hook."""
    h = Model("Basket")
    r = Random(3)
    n, k = 20, 12
    vs, fs, tones = [], [], []
    for j in range(k + 1):
        t = pi * j / k
        for i in range(n):
            a = tau * i / n
            q = 0.125 * (1 + 0.07 * sin(a * 5 + t * 7) + r.uniform(-0.05, 0.05))
            vs.append((q * sin(t) * cos(a), 0.02 - q * cos(t) * -0.82, q * sin(t) * sin(a)))
            tones.append(mixed(0x6F6272, 0xBFB3BE, r.random()))
            if j:
                p, s = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, s, s + n, p + n))
    h.part(SILVER, vs, fs, colors=tones, smooth=True)
    up = Q((1, 0, 0), -pi / 2)
    for y, q in ((0.075, 0.125), (0.0, 0.14), (-0.05, 0.115)):
        h.pipe((0, y, 0), q, 0.0062, 0xF0B44C, GOLD, up, n=30, k=5)
    for i in range(10):
        a = tau * i / 10
        h.tube([V((q * cos(a), y, q * sin(a))) for y, q in ((0.11, 0.135), (0.075, 0.127), (0.0, 0.142), (-0.05, 0.118), (-0.09, 0.05))], 0.0045, 0xF0B44C, GOLD, 5)
    for i in range(3):
        a = tau * i / 3 + 0.4
        h.tube([V((0.128 * cos(a), 0.08, 0.128 * sin(a))), V((0.05 * cos(a), 0.2, 0.05 * sin(a))), V((0, 0.27, 0))], 0.005, 0xF0B44C, GOLD, 5)
    for i in range(30):
        a = tau * i * 0.382
        rise = r.uniform(-0.2, 1.3)
        turn = Q((0, 1, 0), a) @ Q((1, 0, 0), pi / 2 - rise)
        sheet(h, SILVER, turn @ V((0, 0.095, 0)), turn, r.uniform(0.09, 0.18), 0.011, outline=lambda t: 1 - 0.95 * t**1.3, bend=r.uniform(0.6, 1.9), fold=0.5,
              paint=lambda t, x: shaded([(0, 0x8E8696), (0.5, 0xCFCADA), (1, 0xE9BBCB)], t), n=7, k=3)
    h.finish()


def build():
    vines()
    bell()
    thorn()
    bloom()
    shoots()
    knots()
    basket()


def extras(surface):
    surface(GOLD, 0xFFFFFF, 0.9, 0.27)
    surface(HONEY, 0xFFFFFF, 0.0, 0.38)
    surface(WOOD, 0xFFFFFF, 0.0, 0.5)
    surface(VELVET, 0xFFFFFF, 0.0, 0.9)
    surface(GREEN, 0xFFFFFF, 0.0, 0.42)
    surface(SILVER, 0xFFFFFF, 0.1, 0.6)
    surface(STAR, 0xFFFFFF, 0.0, 0.5)
