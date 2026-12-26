"""Petals, leaves and other thin living things, as curved sheets."""

from math import cos, pi, sin, tau
from random import Random
from studio import V, Q, tint

dice = Random(1306)


def mixed(a, b, f):
    f = max(0.0, min(1.0, f))
    return tuple(x + (y - x) * f for x, y in zip(tint(a), tint(b)))


def shaded(stops, f):
    """A colour along a list of (place, colour)."""
    for (a, c), (b, d) in zip(stops, stops[1:]):
        if f <= b:
            return mixed(c, d, (f - a) / max(b - a, 1e-6))
    return tint(stops[-1][1])


def sheet(
    h, mat, at, turn, length, width, *, outline, bend=0.0, cup=0.0, ruffle=0.0, waves=3, twist=0.0,
    colour=0xFFFFFF, paint=None, n=12, k=9, seed=0, fold=0.0, tip=0.0, uv=None,
    crowd=None,
):
    """One petal. It leaves "at" along the y of "turn" and faces its z.

    outline(t) is the half width, bend the angle the petal curls back by, cup how
    far its sides rise, ruffle the height of the waves in its margin. Its rows crowd
    towards the end, where a margin turns fastest; with a crowd of 1 they are even,
    and a ruffled petal keeps enough of them for its waves.
    It gives back its midrib.
    """
    at, turn = V(at), turn or Q()
    r = Random(seed)
    phase = r.uniform(0, tau)
    crowd = crowd or (1.2 if ruffle * waves > 0.2 else 1.5)
    vs, fs, tones, st, spine = [], [], [], [], []
    y = z = angle = 0.0
    for j in range(n + 1):
        t = 1 - (1 - j / n) ** crowd
        spine.append(at + turn @ V((0, y, z)))
        w = width * outline(t)
        for i in range(k):
            x = 2 * i / (k - 1) - 1
            rise = cup * w * (x * x) + fold * w * abs(x)
            wave = ruffle * width * abs(x) ** 2.4 * sin(waves * pi * t * 2 + phase + (1.3 if x < 0 else 0)) * min(1, t * 2.2)
            a = twist * t
            px, pz = w * x * cos(a), w * x * sin(a) + rise + wave
            vs.append(at + turn @ V((px, y - sin(angle) * pz - tip * x * x * w * t, z + cos(angle) * pz)))
            tones.append(paint(t, x) if paint else tint(colour))
            st.append(uv(t, x) if uv else (x * 0.5 + 0.5, t))
            if j and i:
                b = j * k + i
                fs.append((b - k - 1, b - k, b, b - 1))
        ahead = 1 - (1 - min(1, (j + 1) / n)) ** crowd
        step = length * (ahead - t)
        angle = bend * (((t + ahead) / 2) ** 1.25)
        y += cos(angle) * step
        z -= sin(angle) * step
    h.part(mat, vs, fs, colors=tones, uv=st, smooth=True)
    return spine


def oval(t, base=0.12, peak=0.55, blunt=0.8):
    """Half width of a rounded petal: narrow at its claw, widest at "peak"."""
    if t < peak:
        u = t / peak
        return base + (1 - base) * (sin(u * pi / 2) ** 1.15)
    u = (t - peak) / (1 - peak)
    return max(0.012, (1 - u**2.3) ** blunt)


def lance(t, base=0.35, peak=0.3):
    if t < peak:
        return base + (1 - base) * sin(t / peak * pi / 2)
    return max(0.015, 1 - ((t - peak) / (1 - peak)) ** 1.5)


def around(axis_turn, angle, open_):
    """A turn for a petal at an angle around a flower that looks along z.

    open_ is how far it leans out from the axis: 0 closed, pi / 2 flat.
    """
    return (axis_turn or Q()) @ Q((0, 0, 1), angle) @ Q((1, 0, 0), pi / 2 - open_)


def stalk(h, mat, points, r0, r1, colour, n=6):
    m = len(points) - 1
    h.tube(points, [r0 + (r1 - r0) * j / m for j in range(m + 1)], colour, mat, n)


def curve(a, b, c, d, n=10):
    from studio import bez

    return [bez(a, b, c, d, j / n) for j in range(n + 1)]
