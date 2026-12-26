"""The monastery itself: which house stands where, and how one gets there."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from sculpt import Clay, noise
from studio import V, Q, X, Y, Z, UP, between, scale, white
from kit import (
    Town, back, banner, bar, chance, column, coping, door, finial, flight, frieze, golden_roof, house, juniper, lantern,
    left, lintel, logs, plate, right, snowcap, stair, stupa, sweep, valance, window,
)
from ground import ascent, broad_way, climb, crossed, gorge_x, gorge_z, houses
from stuff import cobalt, lime, malachite, maroon, ochre, plank, saffron, shell, slab, soot, vermilion


def balcony(h, at, w, deep, t=0.62, roof=1.35, turn=Q()):
    """A timber gallery on cantilevered joists, hung on the wall behind it."""
    with h.push(at, turn):
        n = max(3, round(w / 0.42))
        for i in range(n + 1):
            x = (i / n - 0.5) * (w - 0.08)
            h.beam((x, -0.09, -0.35), (x, -0.07, deep + 0.09), 0.09, 0.08, plank, "Plank", 0.008)
            h.beam((x, -0.62, -0.02), (x, -0.13, deep * 0.72), 0.06, 0.06, scale(plank, 0.8), "Plank", 0.006)
            h.rod((x, 0, deep), (x, roof - 0.16, deep), 0.032, vermilion, "Joinery", n=9)
            pts = [(-0.15, 0.05), (-0.13, 0), (-0.05, -0.05), (0.05, -0.05), (0.13, 0), (0.15, 0.05)]
            plate(h, "Joinery", pts, deep - 0.03, deep + 0.03, cobalt, at=(x, roof - 0.2, 0))
        k = max(3, round(deep / 0.13))
        for i in range(k):
            h.box((0, 0, deep * (i + 0.5) / k), (w, 0.035, deep / k - 0.012), scale(plank, chance.uniform(0.85, 1.2)), "Plank", 0.006)
        for y, c in ((0.08, maroon), (t * 0.55, ochre), (t, maroon)):
            h.beam((-w / 2, y, deep), (w / 2, y, deep), 0.045, 0.05, c, "Joinery", 0.006)
        m = max(6, round(w / 0.1))
        for i in range(m):
            x = ((i + 0.5) / m - 0.5) * w
            bar(h, (x, t * 0.32, deep), (0.022, t * 0.44, 0.022), (malachite, vermilion)[i % 2])
        for i in range(n):
            x = ((i + 0.5) / n - 0.5) * (w - 0.08)
            plate(h, "Joinery", [(-0.13, -0.07), (0.13, -0.07), (0.13, 0.07), (-0.13, 0.07)], deep - 0.014, deep + 0.014, (cobalt, malachite, vermilion)[i % 3], at=(x, t * 0.78, 0))
        h.beam((-w / 2 - 0.05, roof - 0.12, deep), (w / 2 + 0.05, roof - 0.12, deep), 0.075, 0.09, ochre, "Joinery", 0.008)
        # A lean-to of slates, weighed down with stones.
        rows = max(3, round((deep + 0.25) / 0.17))
        for j in range(rows):
            f = j / rows
            z = deep + 0.17 - (deep + 0.17) * f
            y = roof - 0.05 + 0.26 * f
            cnt = max(4, round(w / 0.24))
            for i in range(cnt):
                x = ((i + 0.5 + 0.5 * (j % 2)) / cnt - 0.5) * (w + 0.16)
                h.box((x, y, z), ((w + 0.16) / cnt * chance.uniform(0.94, 1.06), 0.022, 0.24), scale(0x6E6A78, chance.uniform(0.75, 1.15)), "Slab", 0.006, Q(X, 0.9 * 0.26 / (deep + 0.2)) @ Q(Y, chance.uniform(-0.05, 0.05)))
        for i in range(max(2, round(w / 0.7))):
            x = ((i + 0.5) / max(2, round(w / 0.7)) - 0.5) * w
            snowcap(h, (x, roof + 0.05, deep * 0.62), w / max(2, round(w / 0.7)) * 0.96, deep * 0.72, 0.09, Q(X, 0.9 * 0.26 / (deep + 0.2)))


def ladder(h, a, b, w=0.3):
    a, b = V(a), V(b)
    side = X if abs((b - a).normalized().x) < 0.7 else Z
    for s in (-1, 1):
        h.rod(a + side * s * w / 2, b + side * s * w * 0.42, 0.028, plank, "Plank", 0.022, 7)
    n = round((b - a).length / 0.17)
    for i in range(1, n):
        p = between(a, b, i / n)
        h.rod(p - side * w * 0.52, p + side * w * 0.52, 0.016, scale(plank, 1.2), "Plank", n=6)


def prayer_wheels(h, at, n, turn=Q()):
    """A row of small gilded drums under a slate roof."""
    with h.push(at, turn):
        w = n * 0.3
        for i in range(n + 1):
            x = (i / n - 0.5) * w
            h.rod((x, 0, 0), (x, 0.74, 0), 0.026, vermilion, "Joinery", n=8)
        for y in (0.13, 0.66):
            h.beam((-w / 2 - 0.06, y, 0), (w / 2 + 0.06, y, 0), 0.055, 0.06, maroon, "Joinery", 0.006)
        for i in range(n):
            x = ((i + 0.5) / n - 0.5) * w
            h.turn("Gilt", (x, 0.16, 0), [(0.02, 0), (0.09, 0.02), (0.098, 0.05), (0.092, 0.07), (0.096, 0.2), (0.092, 0.33), (0.098, 0.35), (0.09, 0.38), (0.02, 0.41), (0.016, 0.48)], white, UP, 18)
            h.turn("Joinery", (x, 0.27, 0), [(0.0965, 0), (0.0985, 0.02), (0.0985, 0.12), (0.0965, 0.14)], (vermilion, cobalt, malachite)[i % 3], UP, 18)
        for j in range(3):
            h.box((0, 0.76 + 0.05 * j, 0.14 - 0.14 * j), (w + 0.24, 0.024, 0.19), scale(slab, 0.9 + 0.08 * j), "Slab", 0.007, Q(X, 0.33))
            h.box((0, 0.76 + 0.05 * j, -0.14 + 0.14 * j), (w + 0.24, 0.024, 0.19), scale(slab, 0.9 + 0.08 * j), "Slab", 0.007, Q(X, -0.33))
        snowcap(h, (0, 0.87, 0), w + 0.18, 0.4, 0.07)


def wheel_of_law(h, at, r):
    """The gilded wheel over the gate, a deer on either side."""
    with h.push(at):
        h.turn("Gilt", (0, 0, 0), [(r * 1.0, 0), (r * 0.8, 0.03), (r * 0.85, 0.09), (r * 0.5, 0.12), (0.01, 0.13)], white, UP, 20)
        c = V((0, 0.13 + r, 0))
        h.pipe(c, r * 0.8, r * 0.1, white, "Gilt", n=36, k=8)
        h.pipe(c, r * 0.24, r * 0.08, white, "Gilt", n=20, k=7)
        for i in range(8):
            a = tau * i / 8
            d = V((cos(a), sin(a), 0))
            h.rod(c + d * r * 0.2, c + d * r * 1.02, r * 0.05, white, "Gilt", n=7)
            h.ball(c + d * r * 1.04, (r * 0.08,) * 3, white, "Gilt", n=8, k=5)
        for s in (-1, 1):
            o = V((s * r * 1.9, 0, 0))
            h.ball(o + V((0, r * 0.36, 0)), (r * 0.56, r * 0.27, r * 0.24), white, "Gilt", Q(Z, -s * 0.18), 16, 9)
            neck = [o + V((-s * r * 0.4, r * 0.45, 0)), o + V((-s * r * 0.6, r * 0.8, 0)), o + V((-s * r * 0.58, r * 1.05, 0))]
            h.tube(neck, [r * 0.17, r * 0.12, r * 0.1], white, "Gilt", 9)
            h.ball(neck[-1] + V((-s * r * 0.12, r * 0.05, 0)), (r * 0.22, r * 0.11, r * 0.1), white, "Gilt", Q(Z, s * 0.3), 12, 7)
            for z in (-1, 1):
                e = neck[-1] + V((s * r * 0.08, r * 0.12, z * r * 0.07))
                h.rod(e, e + V((s * r * 0.12, r * 0.2, z * r * 0.09)), r * 0.05, white, "Gilt", 0.004, 6)
                h.tube([o + V((-s * r * 0.35, r * 0.2, z * r * 0.14)), o + V((-s * r * 0.62, r * 0.12, z * r * 0.16)), o + V((-s * r * 0.36, r * 0.03, z * r * 0.18))], [r * 0.08, r * 0.06, r * 0.04], white, "Gilt", 7)
            h.tube([o + V((s * r * 0.4, r * 0.2, 0)), o + V((s * r * 0.62, r * 0.12, 0)), o + V((s * r * 0.3, r * 0.04, 0))], [r * 0.16, r * 0.1, r * 0.05], white, "Gilt", 8)


def front():
    """The hall in the middle and everything that leans on it."""
    h = Town("Monastery")
    house(h, houses["store"], (0.52,), 3, lit=(1,), t=0.38)
    house(h, houses["gallery"], (0.5,), 2, lit=(0,), t=0.4)
    x0, x1, y0, y1, zf, deep = houses["gallery"]
    house(h, houses["cell1"], (0.32, 0.78), 3, lit=(1, 5), t=0.36, tall=0.44, w=0.3)
    house(h, houses["cell2"], (0.26, 0.64), 3, lit=(3,), t=0.4, tall=0.46, w=0.3)
    house(h, houses["cell3"], (0.5,), 2, lit=(0,), t=0.36, w=0.32)
    house(h, houses["left"], (0.5,), 3, lit=(2,), t=0.4, w=0.3)
    house(h, houses["high"], (0.5,), 3, lit=(1,), t=0.38, w=0.3)
    house(h, houses["abbot"], (0.24, 0.72), 4, lit=(1, 6), t=0.44, w=0.32, tall=0.5)
    # The crown of the front: a gilded roof on red walls.
    x0, x1, y0, y1, zf, deep = houses["golden"]
    rect = (x0 + 0.35, x1 - 0.35, zf - deep + 0.3, zf - 0.3)
    sweep(h, "Limewash", rect, [(0.02, y0 - 0.2), (0, y0 + 0.4), (0, y1)], 0x9B2A20, 0.03, 0.5, 0.004)
    for i in range(5):
        column(h, (rect[0] + 0.1 + (rect[1] - rect[0] - 0.2) * i / 4, y0, zf - 0.17), y1 - y0 - 0.22, 0.045)
    for i in (0, 1, 3):
        with h.push((rect[0] + (rect[1] - rect[0]) * (i + 0.5) / 4, y0 + 0.36, rect[3])):
            plate(h, "Pane", [(-0.17, -0.22), (0.17, -0.22), (0.17, 0.2), (-0.17, 0.2)], 0, 0.02, scale(0xFFC77A, 0.85))
            for k in range(-2, 3):
                bar(h, (k * 0.07, 0, 0.03), (0.016, 0.44, 0.02), ochre)
                bar(h, (0, k * 0.09, 0.03), (0.36, 0.016, 0.02), ochre)
    golden_roof(h, ((x0 + x1) / 2, y1 + 0.24, zf - deep / 2), 1.72, 1.3, 1.02, 0.34)
    for i, x in enumerate((-1.3, 2.85)):
        banner(h, (x, 9.72, 1.75), 0.66)
    wheel_of_law(h, (-0.75, 9.72, 1.72), 0.27)
    logs(h, (4.7, 8.36, 2.0), 0.0 + 0.7, 0.3)
    logs(h, (-5.0, 6.28, 2.9), 1.3, 0.26)
    logs(h, (-1.75, 10.98, 1.35), 1.1, 0.24)
    logs(h, (6.0, 6.08, 2.3), 1.2, 0.26)
    # A long timber gallery on the right flank catches the evening.
    balcony(h, (5.55, 4.95, 2.72), 2.2, 0.45, roof=1.05)
    # Wall below the hall, with the stairs climbing across it.
    sweep(h, "Limewash", (-2.35, 3.75, 1.2, 3.35), [(0.12, 0.7), (0.06, 2.0), (0.03, 3.6), (0, 5.12)], lime, 0.1, 0.5, 0.016,
          lambda x, y, z: (0.8 + 0.2 * min(1, (y - 0.6) / 2),) * 3)
    sweep(h, "Slab", (-2.35, 3.75, 1.2, 3.35), [(-0.02, 5.12), (0.08, 5.13), (0.09, 5.2), (0.02, 5.24), (-0.6, 5.26)], slab, 0.06, 0.6, 0.006, cap=True)
    for a, b in ascent:
        flight(h, a, b, 0.62, 0.095, rails=(1,) if a[0] < b[0] else (-1,))
    h.box((-0.98, 3.1, 3.98), (0.86, 0.12, 1.35), slab, "Slab", 0.02)
    for i in range(3):
        with h.push((-1.75 + i * 0.0, 0, 0)):
            pass
    # A step ladder, for those who have to fill lamps taller than themselves.
    with h.push((2.16, 0.92, 4.86), Q(Y, 0.12)):
        for z in (-0.17, 0.17):
            h.beam((0.42, 0, z * 1.25), (0.06, 1.62, z), 0.055, 0.045, plank, "Plank", 0.006)
            h.beam((-0.34, 0, z * 1.25), (-0.06, 1.62, z), 0.05, 0.04, plank, "Plank", 0.006)
        for i in range(6):
            t = (i + 0.7) / 6.6
            h.beam((0.42 - 0.36 * t, 1.62 * t, -0.2), (0.42 - 0.36 * t, 1.62 * t, 0.2), 0.03, 0.09, 0x9A6B45, "Plank", 0.006)
        h.box((0, 1.64, 0), (0.42, 0.045, 0.44), 0x9A6B45, "Plank", 0.01)
    prayer_wheels(h, (-1.75, 5.28, 3.16), 4)
    prayer_wheels(h, (3.0, 5.28, 3.16), 3)
    juniper(h, (-5.75, 9.0, 2.1), 1.0, (-0.25, 0.1))
    juniper(h, (6.4, 8.3, 1.7), 1.15, (0.3, 0.1))
    h.finish()

    # The face of the hall comes off when somebody looks inside.
    h = Town("Facade")
    x0, x1, y0, y1, zf, deep = houses["hall"]
    top = y1 - 0.62
    slim = 0.075 * (top - y0)
    # Two wings of wall and a deep porch between them.
    for a, b in ((x0, -0.32), (1.82, x1)):
        rect = (a, b, zf - 0.5, zf)
        levels = 6
        sweep(h, "Limewash", rect, [(-0.075 * (top - y0) * j / levels, y0 - 0.2 * (j == 0) + (top - y0) * j / levels) for j in range(levels + 1)], lime, 0.07, 0.4, 0.013)
        for i, f in enumerate((0.27, 0.73)):
            y = y0 + (top - y0) * f
            n = 2
            for k in range(n):
                x = a + (b - a) * (k + 0.5) / n
                if crossed((x, y, zf), 0.4, 0.55):
                    continue
                with h.push((x, y, zf - 0.075 * (y - y0) - 0.004), Q(X, -0.075)):
                    window(h, 0.4, 0.62, 0.95 if (i, k) in ((0, 1), (1, 0)) else 0, 2)
    rect = (x0 + slim, x1 - slim, zf - 0.6, zf - slim)
    sweep(h, "Limewash", (-0.4, 1.9, zf - 0.55, zf - slim - 0.02), [(0, y0 + 1.72), (0, top + 0.02)], lime, 0.02, 0.5, 0.006)
    frieze(h, rect, top, 0.5, 3)
    coping(h, rect, y1 - 0.12)
    with h.push((0.75, y0, zf - 0.42)):
        door(h, 1.02, 1.42)
    for s in (-1, 1):
        column(h, (0.75 + s * 0.86, y0, zf - 0.1), 1.62, 0.075)
    h.beam((-0.28, y0 + 1.66, zf - 0.1), (1.78, y0 + 1.66, zf - 0.1), 0.12, 0.16, cobalt, "Joinery", 0.01)
    for i in range(12):
        bar(h, (-0.2 + 1.9 * (i + 0.5) / 12, y0 + 1.77, zf - 0.04), (0.08, 0.08, 0.2), (malachite, ochre)[i % 2])
    with h.push((0.75, y0, zf)):
        valance(h, 1.95, 0.24, 0.02, 1.6)
    h.finish()

    # The upper storey and its long balcony go with it.
    h = Town("Gable")
    upper, top = house(h, houses["upper"], (0.45,), 5, lit=(1, 3), t=0.46, w=0.42, tall=0.62, rich=2, sides=False)
    h.finish()


def towers():
    """Hermitages on the three outer rocks."""
    h = Town("Hermitages")
    house(h, houses["hermit"], (0.28, 0.72), 3, lit=(4,), t=0.36, tall=0.44, w=0.3)
    balcony(h, (-12.07, 5.95, 2.58), 1.9, 0.5, roof=0.0 + 1.02)
    logs(h, (-12.4, 7.08, 1.9), 1.1, 0.26)
    house(h, houses["eyrie"], (0.5,), 2, lit=(0,), t=0.34, w=0.32)
    golden_roof(h, (-12.07, 14.68, -0.6), 1.12, 0.95, 0.66, 0.26)
    x0, x1, y0, y1, zf, deep = houses["hanging"]
    house(h, houses["hanging"], (0.5,), 3, lit=(2,), t=0.38, w=0.34)
    for i in range(5):
        x = x0 + 0.2 + (x1 - x0 - 0.4) * i / 4
        h.rod((x, y0 - 0.02, zf - 0.2), (x + 0.05 * (i - 2), y0 - 1.9 - 0.3 * (i % 2), zf - 0.95), 0.05, plank, "Plank", 0.04, 8)
        h.beam((x, y0 - 0.06, zf - 1.4), (x, y0 - 0.06, zf + 0.12), 0.1, 0.1, plank, "Plank", 0.008)
    house(h, houses["temple"], (0.5,), 4, lit=(1, 2), t=0.4, w=0.34, gilded=2)
    golden_roof(h, (10.72, 15.42, -1.05), 1.5, 1.12, 0.86, 0.32)
    # Baskets are still the way up here: a windlass on the edge of the rock.
    with h.push((12.35, 13.72, 0.35)):
        for s in (-1, 1):
            h.beam((s * 0.3, 0, -0.5), (s * 0.3, 0.86, 0), 0.08, 0.08, plank, "Plank", 0.008)
            h.beam((s * 0.3, 0, 0.35), (s * 0.3, 0.86, 0), 0.08, 0.08, plank, "Plank", 0.008)
            h.beam((s * 0.3, 0.8, -0.3), (s * 0.3, 1.02, 1.15), 0.09, 0.08, plank, "Plank", 0.008)
        h.rod((-0.42, 0.62, -0.02), (0.42, 0.62, -0.02), 0.11, 0xB8935C, "Weave", n=14)
        h.rod((-0.3, 1.02, 1.1), (0.3, 1.02, 1.1), 0.05, plank, "Plank", n=10)
        rope = [(0, 0.72, 0.02), (0, 1.06, 1.12), (0, 0.9, 1.18), (0, -1.6, 1.2), (0, -4.4, 1.22)]
        h.tube(rope, 0.014, 0xCBB083, "Weave", 5)
        b = V((0, -4.95, 1.22))
        h.turn("Weave", b, [(0.16, 0), (0.24, 0.05), (0.29, 0.3), (0.31, 0.34), (0.28, 0.35), (0.24, 0.3), (0.2, 0.08)], 0xB08850, UP, 18)
        for i in range(4):
            a = tau * i / 4 + 0.4
            h.tube([b + V((0.29 * cos(a), 0.34, 0.29 * sin(a))), b + Y * 0.6], 0.01, 0xCBB083, "Weave", 5)
        for i in range(5):
            h.ball(b + V((0.13 * cos(i * 2.1), 0.36, 0.13 * sin(i * 2.1))), (0.08, 0.075, 0.08), scale(0xD8D4C4, 0.8 + 0.05 * i), "Weave", n=9, k=6)
    stupa(h, (-7.15, 15.02, -0.95), 1.28)
    ladder(h, (-10.75, 9.0, 1.75), (-11.15, 12.75, 0.95))
    ladder(h, (-5.95, 9.2, 1.25), (-6.35, 12.6, 0.45))
    # Doors of caves, where somebody has been thinking for years.
    for x, y, z, q in ((-7.35, 10.7, 1.42, Q(Y, -0.12)), (11.35, 10.6, 1.55, Q(Y, 0.1))):
        with h.push((x, y, z), q):
            sweep(h, "Limewash", (-0.36, 0.36, -0.6, 0), [(0.05, -0.1), (0, 0.72), (-0.05, 0.86)], lime, 0.06, 0.3, 0.012, cap=True)
            with h.push((0, 0.36, 0.0)):
                window(h, 0.28, 0.46, 0.8 if x < 0 else 0)
            h.box((0, -0.12, 0.14), (0.9, 0.08, 0.4), plank, "Plank", 0.01)
    juniper(h, (-13.1, 7.3, 1.2), 0.95, (-0.35, 0.1))
    juniper(h, (12.6, 9.2, 0.9), 1.05, (0.35, 0.15))
    juniper(h, (-10.75, 13.1, -0.6), 0.75, (0.25, 0))
    h.finish()


def behind():
    """The long stairs up the back, and the chapel where they end."""
    h = Town("Ridge")
    for a, b in zip(climb, climb[1:]):
        # The wall is on the side of the drop.
        stair(h, a, b, broad_way, 0.19, 1 if b[0] > a[0] else -1)
    for x, y, z in climb:
        h.box((x, y - 0.06, z), (2.6, 0.14, 2.0), slab, "Slab", 0.03)
    # At every bend one may sit down beside a chorten, and a lantern burns for the last ones home.
    for (x, y, z), s, side in zip(climb, (0.78, 0.8, 0.74), (1, -1, 1)):
        stupa(h, (x + side * 0.72, y + 0.01, z + 0.42), s)
        lantern(h, (x + side * 0.98, y + 0.01, z - 0.72), 0.62)
        h.box((x - side * 0.1, y + 0.2, z + 0.8), (0.9, 0.09, 0.3), slab, "Slab", 0.02)
        for k in (-1, 1):
            h.box((x - side * 0.1 + 0.32 * k, y + 0.09, z + 0.8), (0.14, 0.16, 0.24), slab, "Slab", 0.02)
        snowcap(h, (x - side * 0.1 + 0.2, y + 0.245, z + 0.8), 0.4, 0.26, 0.05)
        # A low wall closes the landing above the drop.
        low = (x - 1.25, x + 1.25, z - 1.08, z - 0.92)
        sweep(h, "Limewash", low, [(0.01, y - 0.4), (0, y + 0.42)], lime, 0.03, 0.4, 0.006)
        sweep(h, "Twigs", low, [(0.03, y + 0.42), (0.03, y + 0.5)], maroon, 0.02, 1, 0, cap=True)
        snowcap(h, (x, y + 0.5, z - 1.0), 2.5, 0.22, 0.07)
    house(h, houses["chapel"], (0.5,), 2, lit=(0, 1), t=0.32, w=0.32, tall=0.46)
    golden_roof(h, (-0.65, 19.16, -2.1), 1.12, 0.9, 0.62, 0.26)
    prayer_wheels(h, (-0.35, 17.76, -3.0), 4, Q(Y, pi))
    frozen(h)
    h.finish()


def frozen(h):
    """A stream that fell through the gorge until the first cold night of the winter."""
    r = Random(77)
    c = Clay((gorge_x - 1.35, -1.6, gorge_z - 2.0), (gorge_x + 1.35, 10.7, gorge_z + 0.35), 0.052)
    ledges = (10.2, 7.9, 5.3, 2.6, 0.2)
    for j, (top, low) in enumerate(zip(ledges, ledges[1:] + (-1.6,))):
        out = 0.24 * j
        wide = 0.42 + 0.03 * j
        # Bulges on the ledge, and curtains of long icicles below it.
        for k in range(7):
            x = gorge_x + wide * r.uniform(-1, 1)
            c.press((x, top - 0.05, gorge_z - 0.12 - out), (0.26, 0.16, 0.24), soft=0.12)
        for k in range(17):
            x = gorge_x + wide * (2 * (k + r.random()) / 17 - 1)
            z = gorge_z - 0.16 - out + r.uniform(-0.12, 0.08)
            t = (top - low) * min(1.06, r.uniform(0.35, 1.25) * (1.25 - 0.5 * abs(x - gorge_x) / wide))
            c.press((x, top - 0.02, z), (x + r.uniform(-0.05, 0.05), top - t, z - r.uniform(0.02, 0.16)), r.uniform(0.09, 0.16), 0.02, soft=0.05)
    points, faces, normals = c.skin(15000, 1)
    y, z = points[:, 1], points[:, 2]
    # Deep ice is blue, and the rims that stand out are white with frost.
    f = np.clip(0.5 + 1.1 * noise(points * (1, 0.3, 1), 0.3, 4) + 0.5 * normals[:, 1], 0, 1)[:, None]
    tone = np.array((0.30, 0.56, 0.78)) * (1 - f) + np.array((0.86, 0.95, 1.0)) * f
    h.part("Ice", points.tolist(), faces, colors=[tuple(t) for t in tone.tolist()], smooth=True)


def build():
    front()
    towers()
    behind()
