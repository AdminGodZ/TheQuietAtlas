"""The mouse: kraft card, creased down the back of its head and folded into shape.

Each part turns about its own origin. It stands on y = 0 and looks towards the reader.
"""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
import studio
from card import Card
from garden import flame
from town import _ball
from draw import (
    arc, brick, cream, disc, dot, fill, hatch, indigo, line, mustard, night, rect, red, rose, rounded, spline,
    stock,
)

kraft, umber = "#dab58a", "#94683f"


def curve(points):
    p = np.array(spline(points, 12))
    return lambda t: np.interp(t, p[:, 0], p[:, 1])


# The head is two sheets that meet in one crease from the nose to the neck.
LONG, HIGH = 0.72, 0.56
wide = curve([(0, 0.1), (0.1, 0.215), (0.28, 0.3), (0.48, 0.275), (0.68, 0.175), (0.86, 0.088), (1, 0.03)])
top = curve([(0, 0.17), (0.1, 0.262), (0.28, 0.32), (0.48, 0.262), (0.68, 0.118), (0.86, 0.022), (1, -0.008)])
low = curve([(0, -0.1), (0.1, -0.17), (0.28, -0.215), (0.48, -0.212), (0.68, -0.168), (0.86, -0.112), (1, -0.066)])
BACK = -0.27


def skull(s):
    def bend(x, y):
        u, t = np.clip(-s * x / LONG, 0, 1), np.clip(-y / HIGH, 0, 1)
        # Steep at both creases, full in the middle.
        full = 1 - np.abs(2 * t - 1) ** 2.1
        return s * wide(u) * np.maximum(full, 0.0), top(u) + (low(u) - top(u)) * t, BACK + LONG * u

    return bend


def cheek(s, u, t):
    return -s * u * LONG, -t * HIGH


def head():
    c = Card("MouseHead")
    r = Random(3)
    for s in (-1, 1):
        x0, x1 = sorted((0, -s * LONG))
        q = rect(x0, -HIGH, LONG, HIGH)
        wash, key = [fill(q, kraft)], []
        # Pale chin and cheek, then short strokes of fur.
        chin = [cheek(s, u, t) for u, t in ((0.18, 1), (0.3, 0.8), (0.5, 0.68), (0.7, 0.62), (0.88, 0.56), (1, 0.5), (1, 1))]
        wash.append(fill(spline(chin, 5), cream, 0.92))
        cx, cy = cheek(s, 0.53, 0.66)
        wash += [dot(cx, cy, 0.062, rose, 0.5), dot(cx, cy, 0.04, rose, 0.45)]
        for _ in range(46):
            u, t = r.uniform(0.03, 0.62), r.uniform(0.05, 0.75)
            x, y = cheek(s, u, t)
            key.append(line([(x, y), (x + s * 0.035, y - 0.012)], 0.0075, umber, 0.75))
        ex, ey = cheek(s, 0.6, 0.42)
        key.append(line(arc(ex, ey, 0.077, 0.12 * pi, 0.88 * pi, 10), 0.017, night))
        key.append(line([(ex - 0.05, ey + 0.115), (ex, ey + 0.135), (ex + 0.05, ey + 0.118)], 0.013, umber))
        mouth = [cheek(s, u, t) for u, t in ((0.965, 0.72), (0.9, 0.8), (0.82, 0.8), (0.755, 0.7))]
        key.append(line(spline(mouth, 5), 0.016, night))
        for u, t in ((0.86, 0.5), (0.82, 0.58), (0.87, 0.64)):
            key.append(dot(*cheek(s, u, t), 0.0075, night))
        c.sheet(q, z=0, t=0.014, wash=wash, key=key, bend=skull(s), grid=0.045, back=kraft, edge="#ead2b0", bevel=0.003)
        c.sheet(disc(ex, ey, 0.06, 26), z=0.009, t=0.009, tone="#141a30", mat="Enamel", bend=skull(s), grid=0.03, bevel=0.004)
        c.sheet(disc(ex + 0.018, ey + 0.024, 0.02, 12), z=0.0135, t=0.005, tone="#ffffff", bend=skull(s), bevel=0.001)
        c.sheet(disc(ex - 0.022, ey - 0.02, 0.0095, 9), z=0.0135, t=0.005, tone="#ffffff", bend=skull(s), bevel=0.001)
        # Whiskers of thread, knotted in where they tremble.
        w = Card("MouseWhiskers" + ("Left" if s < 0 else "Right"))
        x, y, z = studio.dims["whiskers"]
        for k, (rise, out) in enumerate(((0.12, 0.4), (0.015, 0.44), (-0.1, 0.38))):
            u = 0.855
            a = np.array(skull(s)(np.array([-s * u * LONG]), np.array([-(0.5 + 0.07 * k) * HIGH])))[:, 0] - (s * x, y, z)
            w.tube([(a[0] + s * out * t, a[1] + rise * t - 0.1 * t * t, a[2] - 0.07 * t + 0.05 * t * t) for t in np.linspace(0, 1, 9)], 0.0055, "#fdf6e6", n=5)
    # A flap with a seam closes the head where the two sheets end.
    t = np.linspace(0, 1, 15)
    full = 1 - np.abs(2 * t - 1) ** 2.1
    ys, xs = top(0) + (low(0) - top(0)) * t, (wide(0) + 0.008) * full
    q = [(-x, y) for x, y in zip(xs, ys)] + [(x, y) for x, y in zip(xs[-2:0:-1], ys[-2:0:-1])]
    key = [line(q, 0.009, umber, 0.8, True)]
    key += [line([(-0.017, y), (0.017, y - 0.006)], 0.008, umber) for y in np.linspace(top(0) - 0.045, low(0) + 0.045, 6)]
    key += [line([(s * x, y), (s * (x + 0.012), y - 0.03)], 0.0065, umber, 0.6) for s in (-1, 1) for x, y in ((0.045, 0.1), (0.06, 0.035), (0.04, -0.01))]
    puff = lambda x, y: (x, y, 0.045 * np.maximum(0, 1 - (x / 0.108) ** 2 - ((y - 0.035) / 0.138) ** 2))
    c.sheet(q, z=0, t=0.012, wash=[fill(q, kraft)], key=key, bend=puff, grid=0.035, back=kraft, edge="#ead2b0", bevel=0.003,
            place=((-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, -1, BACK + 0.004), (0, 0, 0, 1)))
    nose = BACK + LONG
    c.solid(*_ball(0, -0.03, nose + 0.005, 0.047, 16, 10), tone=red, mat="Enamel")


def ears():
    for s, name in ((-1, "MouseEarLeft"), (1, "MouseEarRight")):
        c = Card(name)
        outline = [(-0.075, 0), (0.075, 0)] + arc(0, 0.225, 0.205, -0.3 * pi, 1.3 * pi, 26, 0.2)
        cup = lambda x, y: (x, y, 1.15 * x * x + 0.35 * (y - 0.2) ** 2)
        r = Random(8)
        strokes = [line([(x, y), (x + 0.01, y + 0.03)], 0.007, umber, 0.6) for x, y in ((r.uniform(-0.18, 0.18), r.uniform(0.05, 0.4)) for _ in range(20))]
        c.sheet(outline, z=0, t=0.016, wash=[fill(outline, kraft)], key=strokes + [line(outline, 0.014, umber, 1, True)], bend=cup, grid=0.06, back=kraft, bevel=0.004)
        inner = disc(0, 0.225, 0.142, 26, 0.138)
        c.sheet(inner, z=0.013, t=0.011, wash=[fill(inner, rose), dot(0.02, 0.2, 0.09, "#d96f5c", 0.35)], key=[line(inner, 0.01, brick, 0.8, True), hatch(inner, 1.4, 0.034, 0.007, brick, 0.5, 5)], bend=cup, grid=0.06, bevel=0.003)


# Body: a front and a back that meet in a crease on either side.
TALL = 0.68
belly = curve([(0, 0.2), (0.12, 0.27), (0.34, 0.31), (0.6, 0.27), (0.82, 0.19), (1, 0.13)])
HALF = 0.4


def trunk(s):
    def bend(x, y):
        t, v = np.clip(x / HALF, -1, 1), np.clip(y / TALL, 0, 1)
        w = belly(v)
        a = np.abs(t)
        deep = (0.93 if s > 0 else 0.86) * w * (1 - 0.3 * a - 0.7 * a**2.2)
        return s * w * t, 0.17 + y, s * deep

    return bend


def body():
    c = Card("MouseBody")
    for s in (1, -1):
        q = rect(-HALF, 0, 2 * HALF, TALL)
        wash, key = [fill(q, stock)], []
        n = 8
        for k in range(n):
            y = 0.17 + (TALL - 0.17) * k / n
            wash.append(fill(rect(-HALF, y, 2 * HALF, 0.034), indigo))
        # Kraft trousers with a patch.
        wash.append(fill(rect(-HALF, 0, 2 * HALF, 0.15), kraft))
        key.append(line([(-HALF, 0.15), (HALF, 0.15)], 0.014, umber))
        key.append(line([(0, 0), (0, 0.15)], 0.01, umber))
        if s > 0:
            for y in (0.27, 0.4, 0.53):
                key += [dot(0.035, y, 0.02, mustard), line(disc(0.035, y, 0.02, 12), 0.006, night, 1, True)]
        c.sheet(q, z=0, t=0.014, wash=wash, key=key, bend=trunk(s), grid=0.06, back=stock, bevel=0.003)
    c.sheet(disc(0, 0, 0.19, 24, 0.17), z=0.0, t=0.014, tone=kraft, place=((1, 0, 0, 0), (0, 0, 1, 0.175), (0, -1, 0, 0), (0, 0, 0, 1)))


def limbs():
    for s, name in ((-1, "MouseArmLeft"), (1, "MouseArmRight")):
        c = Card(name)
        q = [(-0.055, 0.03)] + arc(0, 0.03, 0.055, pi, 0, 8)[1:-1] + [(0.055, 0.03), (0.046, -0.26)] + arc(0, -0.3, 0.056, 0.25 * pi, -1.25 * pi, 12) + [(-0.046, -0.26)]
        wash = [fill(q, stock)] + [fill(rect(-0.07, -0.22 + 0.075 * k, 0.14, 0.034), indigo) for k in range(4)] + [fill(rect(-0.1, -0.4, 0.2, 0.155), kraft)]
        key = [line(q, 0.012, night, 0.9, True)] + [line([(x, -0.33), (x * 1.1, -0.358)], 0.008, umber) for x in (-0.02, 0.0, 0.02)]
        c.sheet(q, z=0.008, t=0.016, wash=wash, key=key, back=stock, bend=lambda x, y: (x, y, -0.9 * x * x), grid=0.05, bevel=0.004)
        c.pin(0, 0.02, 0.008, 0.024)
    for s, name in ((-1, "MouseLegLeft"), (1, "MouseLegRight")):
        c = Card(name)
        # A strip pleated like a concertina, and a foot.
        n = 4
        high = 0.2
        for k in range(n):
            a = 0.62 * (1 if k % 2 else -1)
            seg = high / n / cos(a)
            y0 = 0.018 + high * k / n
            z0 = (0.0 if k % 2 == 0 else -1) * seg * sin(0.62) + 0.02
            place = ((1, 0, 0, 0), (0, cos(a), -sin(a), y0), (0, sin(a), cos(a), z0), (0, 0, 0, 1))
            c.sheet(rect(-0.045, 0, 0.09, seg), z=0.005, t=0.01, tone="#dcb68a" if k % 2 else kraft, place=place, bevel=0.002)
        foot = disc(0, 0.06, 0.082, 22, 0.125)
        flat = ((1, 0, 0, 0), (0, 0, 1, 0.018), (0, -1, 0, 0.12), (0, 0, 0, 1))
        c.sheet([(x, y) for x, y in foot], z=0, t=0.016, wash=[fill(foot, kraft)], key=[line(foot, 0.012, umber, 1, True)] + [line([(x, -0.052), (x * 0.85, -0.015)], 0.009, umber) for x in (-0.03, 0, 0.03)], place=flat, bevel=0.004)


def tail():
    c = Card("MouseTail")
    line_ = spline([(0, 0.0, 0), (0.02, -0.06, -0.14), (0.1, -0.13, -0.32), (0.27, -0.1, -0.46), (0.42, 0.06, -0.45), (0.43, 0.26, -0.36), (0.33, 0.36, -0.33), (0.25, 0.28, -0.36)], 7)
    n = len(line_)
    c.tube(line_, [0.03 - 0.013 * i / n for i in range(n)], "#e9cf9f", n=9, strands=3, twist=26)
    x, y, z = line_[-1]
    for k in range(5):
        a = tau * k / 5
        c.tube([(x, y, z), (x - 0.03 + 0.025 * cos(a), y - 0.04, z + 0.025 * sin(a)), (x - 0.045 + 0.05 * cos(a), y - 0.09, z + 0.05 * sin(a))], 0.005, "#e9cf9f", n=4)


def scarf():
    """Laid around the neck in two turns, with its ends over the shoulder."""
    c = Card("MouseScarf")
    for k, (y, w, r) in enumerate(((0.80, 0.115, 0.2), (0.865, 0.1, 0.185))):
        half = pi * r

        def ring(x, v, y=y, r=r, k=k):
            a = x / r + 0.5 * k
            return r * np.sin(a) * (1 - 0.5 * v), y + v + 0.02 * np.sin(a * 2 + k) - 0.03 * np.cos(a), r * 0.98 * np.cos(a)

        q = rect(-half, -w / 2, 2 * half, w)
        stripes = [fill(rect(-half, -w / 2 + w * j, 2 * half, w * 0.12), mustard) for j in (0.12, 0.74)]
        c.sheet(q, z=0.012, t=0.014, wash=[fill(q, red)] + stripes, key=[hatch(q, 1.2, 0.05, 0.007, brick, 0.6, k)], bend=ring, grid=0.05, back=red, bevel=0.004)
    knot = rounded(rect(-0.055, -0.05, 0.11, 0.1), 0.03, 4)
    c.sheet(knot, z=0.235, t=0.035, wash=[fill(knot, red)], key=[line(knot, 0.01, brick, 1, True)], edge="#f08a6c", place=((1, 0, 0, 0.09), (0, 1, 0, 0.81), (0, 0, 1, 0.02), (0, 0, 0, 1)))
    for turn, long, x in ((0.16, 0.36, 0.1), (0.62, 0.3, 0.12)):
        w = 0.105
        n = 5
        fringe = []
        for i in range(n):
            a = -w / 2 + w * i / n
            fringe += [(a, -long), (a + w / n * 0.3, -long - 0.045), (a + w / n * 0.72, -long - 0.045), (a + w / n, -long)]
        q = [(w / 2, 0), (-w / 2, 0)] + fringe
        place = ((cos(turn), -sin(turn), 0, x), (sin(turn), cos(turn), 0, 0.79), (0, 0, 1, 0.262), (0, 0, 0, 1))
        stripes = [fill(rect(-w, -long + 0.045 + 0.075 * j, 2 * w, 0.026), mustard) for j in range(2)]
        wave_ = lambda a, b, long=long: (a, b, 0.19 * np.sin(np.clip(-b / long, 0, 1) * 2.1) * (1 - 0.35 * np.clip(-b / long, 0, 1)))
        c.sheet(q, z=0.0, t=0.014, wash=[fill(q, red)] + stripes, key=[line(q, 0.01, brick, 1, True)], bend=wave_, grid=0.05, back=red, edge="#f08a6c", bevel=0.003, place=place)


def lamp():
    """What it carries: the flame in a little dish on a stick."""
    c = Card("MouseLamp")
    c.tube([(0, -0.16, 0), (0, 0.1, 0)], 0.017, "#a8703f", n=8)
    dish = [(-0.11, 0.15), (0.11, 0.15), (0.075, 0.09), (-0.075, 0.09)]
    c.sheet(dish, z=0.03, t=0.06, mat="Foil", bevel=0.008)
    flame(c, 0, 0.13, 0.7)


def prints():
    """Two wet feet in a splash of ink, as a shut page takes them off."""
    c = Card("Prints")
    r = Random(12)
    flat = dict(t=0.003, mat="Ink", place=((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)), bevel=0.001)
    # The soles are a little uneven, as ink creeps along the fibres.
    creep = lambda q, seed: [(x + 0.012 * sin(9 * i + seed), y + 0.012 * cos(7 * i + seed)) for i, (x, y) in enumerate(q)]
    for s in (-1, 1):
        x, y = s * 0.2, 0.045 * s - 0.05
        for q in [disc(x, y, 0.118, 26, 0.17)] + [disc(x + 0.085 * k, y + 0.255 - 0.03 * abs(k), 0.043, 14) for k in (-1, 0, 1)]:
            c.sheet(creep(q, s), z=0.004, tone="#1f3a78", **flat)
    # What was squeezed out runs into a broken ring.
    for k in range(17):
        a = tau * (k + r.uniform(-0.25, 0.25)) / 17
        d, size = r.uniform(0.47, 0.56), r.uniform(0.018, 0.05)
        long = size * r.uniform(1.0, 2.1)
        q = [(d * cos(a) + long * cos(t) * cos(a) - size * sin(t) * sin(a), d * sin(a) + long * cos(t) * sin(a) + size * sin(t) * cos(a)) for t in [tau * i / 12 for i in range(12)]]
        c.sheet(creep(q, k), z=0.004, tone="#2a4a90", **flat)


def build():
    head()
    ears()
    body()
    limbs()
    tail()
    scarf()
    lamp()
    prints()
