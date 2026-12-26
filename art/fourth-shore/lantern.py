"""The stone lantern: a foot of petals like the seal it belongs on, a slim post, a
chamber of alabaster and a broad roof. It is heavy, and it is the only warm light."""

from math import cos, pi, sin, tau
import numpy as np
from mesh import Shell, blend, ramp, tone

GREY = (0.40, 0.355, 0.325)


def hexed(soft=0.0):
    """How far a six-sided outline lies out at each angle."""

    def f(a):
        x = (a + pi / 6) % (pi / 3) - pi / 6
        k = cos(pi / 6) / np.cos(x)
        return k ** (1 - soft)

    return f


def ring(s, mat, rows, colour=GREY, n=48, shade=None, caps=(False, False), spin=0.0, crisp=True, extra=1.0):
    """Rows of (radius, height, how six-sided, lift at the corners)."""
    a = np.arange(n) * tau / n + spin
    h = hexed()(a - spin)
    out = []
    for r, y, six, *lift in rows:
        k = 1 - six * (1 - h)
        up = (lift[0] if lift else 0.0) * ((h - cos(pi / 6)) / (1 - cos(pi / 6))) ** 2.2
        out.append(np.c_[r * k * np.cos(a), y + up, -r * k * np.sin(a)])
    c = np.ones(len(rows)) if shade is None else np.asarray(shade, dtype=float)
    c = np.repeat((c[:, None] * tone(colour))[:, None], n, 1)
    if not crisp:
        return s.grid(mat, out, c, caps=caps, extra=extra)
    for i in range(len(out) - 1):
        s.grid(mat, out[i : i + 2], c[i : i + 2], caps=(caps[0] and i == 0, caps[1] and i == len(out) - 2), extra=extra)


def lotus(s, y, r0, r1, high, n, up, thick=0.03, colour=GREY, start=0.0):
    """A ring of petals, each a small cushion with a ridge and a turned tip."""
    m, k = 9, 9
    for i in range(n):
        a = tau * i / n + start
        t = np.linspace(0, 1, m)[:, None]
        u = np.linspace(-1, 1, k)[None]
        wide = pi / n * 1.02 * np.sin(np.clip(t * 0.80 + 0.20, 0, 1) * pi) ** 0.55
        r = r0 + (r1 - r0) * t
        bulge = thick * (1 - np.abs(u) ** 2.6) * np.sin(np.clip(t * 0.86 + 0.14, 0, 1) * pi) ** 0.6
        tip = 0.020 * ramp(0.72, 1.0, t)
        if up:
            yy = y + high * t**0.8
            rr = r0 + (r1 - r0) * t**1.7 + bulge
        else:
            yy = y + high * (1 - t**1.8) + bulge + tip
            rr = r + 0 * u
        b = a + u * wide
        rows = np.stack((np.broadcast_to(rr, b.shape) * np.cos(b), np.broadcast_to(yy, b.shape), -np.broadcast_to(rr, b.shape) * np.sin(b)), -1)
        shade = (0.55 + 0.5 * (1 - np.abs(u) ** 3)) * (0.8 + 0.25 * t)
        s.grid("Granite", rows, shade[..., None] * tone(colour), closed=False, flip=not up)


def lantern():
    s = Shell("Lantern")
    # Foot.
    ring(s, "Granite", [(0.60, 0.0, 0), (0.60, 0.055, 0), (0.588, 0.07, 0), (0.50, 0.075, 0), (0.30, 0.12, 0)], shade=(0.5, 0.95, 1.08, 0.8, 0.5))
    lotus(s, 0.073, 0.24, 0.578, 0.115, 8, False, 0.034)
    ring(s, "Brass", [(0.205, 0.17, 0), (0.222, 0.186, 0), (0.222, 0.206, 0), (0.205, 0.222, 0), (0.18, 0.222, 0)], tone(0xEDB85E), crisp=False)
    # Post.
    ring(s, "Granite", [(0.190, 0.19, 0), (0.168, 0.26, 0), (0.146, 0.38, 0), (0.138, 0.50, 0), (0.142, 0.56, 0)], shade=(0.6, 0.9, 1, 1, 0.85), crisp=False, n=32)
    ring(s, "Granite", [(0.142, 0.555, 0), (0.176, 0.565, 0), (0.184, 0.59, 0), (0.176, 0.615, 0), (0.142, 0.625, 0)], shade=(0.7, 1, 1.08, 1, 0.8), crisp=False, n=32)
    ring(s, "Granite", [(0.142, 0.62, 0), (0.140, 0.70, 0), (0.150, 0.80, 0), (0.18, 0.88, 0)], shade=(0.8, 1, 0.95, 0.7), crisp=False, n=32)
    lotus(s, 0.80, 0.15, 0.37, 0.15, 12, True, 0.022, start=tau / 24)
    # The six-sided table.
    ring(s, "Granite", [(0.33, 0.93, 1), (0.415, 0.945, 1), (0.445, 0.965, 1), (0.445, 1.025, 1), (0.432, 1.04, 1), (0.36, 1.045, 1), (0.36, 1.075, 1), (0.348, 1.085, 1), (0.10, 1.085, 1)], shade=(0.5, 0.75, 0.95, 1.0, 1.1, 0.75, 0.95, 1.08, 0.7))
    # The chamber: a frame of stone, and between its posts alabaster that glows.
    y0, y1, rr = 1.085, 1.50, 0.315
    ring(s, "Alabaster", [(0.262, y0, 1), (0.268, (y0 + y1) / 2 - 0.08, 1), (0.268, (y0 + y1) / 2 + 0.08, 1), (0.262, y1, 1)], tone((1.0, 0.97, 0.9)), crisp=False)
    for i in range(6):
        a = tau * i / 6
        c, d = np.array([cos(a), 0, -sin(a)]), np.array([-sin(a), 0, -cos(a)])
        # Posts at the corners.
        w, t = 0.034, 0.042
        q = np.array([c * (rr + 0.004) + d * 0, c * (rr - 0.018) + d * w, c * (rr - t - 0.03) + d * (w * 0.9), c * (rr - t - 0.03) - d * (w * 0.9), c * (rr - 0.018) - d * w])
        for y, j in ((y0, 0),):
            low, high = q + (0, y0, 0), q + (0, y1, 0)
            for k in range(5):
                m = (k + 1) % 5
                s.add("Granite", [low[k], low[m], high[m], high[k]], [(0, 1, 2, 3)], np.array([[0.75] * 3, [0.75] * 3, [0.95] * 3, [0.95] * 3]) * tone(GREY))
        # Each window is a rounded arch cut from a thin slab.
        b = a + tau / 12
        n_, e = np.array([cos(b), 0, -sin(b)]), np.array([-sin(b), 0, -cos(b)])
        apo = rr * cos(pi / 6)
        half, m = 0.128, 26
        ang = np.linspace(0, tau, m, endpoint=False)
        px, py = 0.098 * np.sign(np.cos(ang)) * np.abs(np.cos(ang)) ** 0.8, 0.158 * np.sign(np.sin(ang)) * np.abs(np.sin(ang)) ** 0.8
        ox = np.clip(np.cos(ang) * 0.30, -half, half)
        oy = np.clip(np.sin(ang) * 0.34, -0.2075, 0.2075)
        mid = (y0 + y1) / 2
        outer = [n_ * (apo - 0.012) + e * x + np.array([0, mid + y, 0]) for x, y in zip(ox, oy)]
        inner = [n_ * (apo - 0.012) + e * x + np.array([0, mid + y, 0]) for x, y in zip(px * 1.06, py * 1.045)]
        edge = [n_ * (apo - 0.018) + e * x + np.array([0, mid + y, 0]) for x, y in zip(px, py)]
        back = [n_ * (apo - 0.055) + e * x + np.array([0, mid + y, 0]) for x, y in zip(px, py)]
        s.grid("Granite", [outer, inner], np.repeat(np.array([[0.88] * 3, [1.05] * 3])[:, None], m, 1) * tone(GREY))
        s.grid("Granite", [inner, edge], np.repeat(np.array([[1.1] * 3, [1.1] * 3])[:, None], m, 1) * tone(GREY))
        s.grid("Granite", [edge, back], np.repeat(np.array([[0.95] * 3, [0.6] * 3])[:, None], m, 1) * tone(GREY), extra=0.3)
        # A fine bar of brass divides the light.
        for x in (-0.034, 0.034):
            p = [n_ * (apo - 0.04) + e * x + np.array([0, mid + v * 0.146, 0]) for v in (-1, 0, 1)]
            s.tube("Brass", p, 0.0065, tone(0xE9B45C), 6)
    # The roof sweeps out and turns up at its corners.
    ring(s, "Granite", [(0.26, y1, 1), (0.36, y1 + 0.005, 1), (0.40, y1 + 0.025, 1), (0.655, y1 + 0.04, 1, 0.055)], shade=(0.4, 0.5, 0.55, 0.75), n=60)
    ring(s, "Granite", [(0.655, y1 + 0.04, 1, 0.055), (0.675, y1 + 0.055, 1, 0.062), (0.672, y1 + 0.088, 1, 0.070), (0.655, y1 + 0.102, 1, 0.070)], shade=(0.8, 1.0, 1.08, 1.12), n=60)
    t = np.linspace(0, 1, 11)
    rows = [(0.655 * (1 - v) + 0.115 * v, y1 + 0.102 + 0.285 * v**1.75 + 0.03 * v, 1 - 0.7 * v**3, 0.070 * (1 - v) ** 2.2) for v in t]
    ring(s, "Granite", rows, shade=1.08 - 0.16 * t, crisp=False, n=60)
    # A rib runs down to each corner.
    for i in range(6):
        a = tau * i / 6
        p = []
        for r, y, six, up in rows:
            p.append((r * cos(a) * 1.0, y + up + 0.004, -r * sin(a)))
        p = np.array(p)
        s.tube("Granite", p, np.linspace(0.021, 0.012, len(p)), tone(GREY) * 1.06, 8)
    # The jewel on top.
    y = y1 + 0.415
    ring(s, "Granite", [(0.11, y - 0.03, 0), (0.135, y - 0.01, 0), (0.135, y + 0.01, 0), (0.105, y + 0.028, 0), (0.07, y + 0.035, 0)], shade=(0.6, 1, 1.08, 1, 0.7), crisp=False, n=32)
    lotus(s, y + 0.02, 0.062, 0.118, 0.055, 8, True, 0.012)
    ring(s, "Brass", [(0.045, y + 0.035, 0), (0.078, y + 0.07, 0), (0.088, y + 0.105, 0), (0.074, y + 0.145, 0), (0.038, y + 0.185, 0), (0.012, y + 0.222, 0), (0.002, y + 0.24, 0)], tone(0xF2C068), crisp=False, n=28)
    s.finish()

    far = Shell("LanternFar")
    n = 24
    ring(far, "Granite", [(0.60, 0.0, 0), (0.60, 0.07, 0), (0.30, 0.18, 0), (0.17, 0.26, 0), (0.14, 0.5, 0), (0.18, 0.59, 0), (0.14, 0.64, 0), (0.17, 0.86, 0), (0.40, 0.95, 1), (0.445, 1.03, 1), (0.30, 1.085, 1)], n=n)
    ring(far, "Alabaster", [(0.285, y0, 1), (0.285, y1, 1)], tone((1, 0.97, 0.9)), n=n)
    ring(far, "Granite", [(0.28, y1, 1), (0.65, y1 + 0.04, 1, 0.055), (0.67, y1 + 0.09, 1, 0.07), (0.45, y1 + 0.17, 1, 0.02), (0.25, y1 + 0.28, 0.8), (0.12, y1 + 0.41, 0.3), (0.09, y1 + 0.52, 0), (0.01, y1 + 0.66, 0)], n=n)
    far.finish()


def build():
    lantern()
