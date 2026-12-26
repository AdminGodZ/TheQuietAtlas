"""The fiddler crab. It looks along +Z and is about a metre wide between the
corners of its shell. Limbs lie along +X from the joint they turn in."""

from math import cos, pi, sin, tau
import numpy as np
import form
from mesh import Shell, blend, knots, noise, tone

LACQUER, CINNABAR, IVORY, GOLD = (tone(c) for c in (0x1B0F10, 0xA62C17, 0xEBD9B8, 0xD9A03C))
PLUM, TAN = tone(0x3A1318), tone(0xC99A62)

# The rim of the shell from the middle of the brow round to the tail.
RIM = [(0, 0.345), (0.045, 0.345), (0.085, 0.318), (0.12, 0.292), (0.2, 0.288), (0.31, 0.305), (0.42, 0.325), (0.492, 0.305),
       (0.492, 0.235), (0.468, 0.1), (0.425, -0.05), (0.37, -0.165), (0.29, -0.25), (0.17, -0.292), (0, -0.3)]
SHEET = 1.04  # metres of shell across the painted picture


def rim(t):
    """Distance of the rim from the middle, for an angle from the brow."""
    p = np.array(RIM)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    q = np.linspace(0, s[-1], 500)
    # Mirrored at both ends, so that the outline runs through smoothly.
    k = np.r_[-s[2:0:-1], s, 2 * s[-1] - s[-2:-4:-1]]
    x = knots(q, np.c_[k, np.r_[-p[2:0:-1, 0], p[:, 0], -p[-2:-4:-1, 0]]], False)
    z = knots(q, np.c_[k, np.r_[p[2:0:-1, 1], p[:, 1], p[-2:-4:-1, 1]]], False)
    a = np.arctan2(x, z)
    t = np.abs((np.asarray(t) + pi) % tau - pi)
    return np.interp(t, a, np.hypot(x, z))


def dome(x, z, f):
    """Height of the back. A groove shaped like an H parts its regions."""
    y = 0.135 * (1 - np.clip(f, 0, 1) ** 2.5) ** 0.72 + 0.012 * np.cos(z * 6)
    ax = np.abs(x)
    side = np.exp(-(((ax - 0.155 - 0.05 * (z - 0.02)) / 0.02) ** 2)) * form.ramp(-0.21, -0.1, z) * (1 - form.ramp(0.1, 0.2, z))
    bar = np.exp(-(((z + 0.045 + 0.35 * ax * ax) / 0.017) ** 2)) * (1 - form.ramp(0.12, 0.17, ax))
    y = y - 0.011 * np.maximum(side, bar)
    # The parts between bulge a little, the gills most of all.
    y += 0.014 * np.exp(-(((ax - 0.31) / 0.1) ** 2) - ((z - 0.02) / 0.15) ** 2)
    y += 0.01 * np.exp(-((ax / 0.1) ** 2) - ((z - 0.13) / 0.1) ** 2) + 0.007 * np.exp(-((ax / 0.08) ** 2) - ((z + 0.15) / 0.06) ** 2)
    return y


def shell():
    s = Shell("Crab")
    n = 144
    t = np.arange(n) * tau / n
    r = rim(t)
    rows, uv, colours = [], [], []
    for f in np.r_[0.0, np.linspace(0.05, 0.9, 24), 0.93, 0.955, 0.975, 0.99]:
        x, z = f * r * np.sin(t), f * r * np.cos(t)
        rows.append(np.c_[x, dome(x, z, f), z])
        colours.append(np.ones((n, 3)))
    # A rounded margin, then the cheeks, drawn in towards the legs.
    front = form.ramp(0.35, 0.9, np.cos(t))
    for k, y, shade in ((1.0, 0.004, 0.95), (1.006, -0.008, 0.85), (0.994, -0.022, 0.7), (0.972, -0.034, 0.62), (0.962, -0.07, 0.7),
                        (0.945, -0.115, 0.75), (0.9, -0.16, 0.7), (0.8, -0.2, 0.6), (0.6, -0.225, 0.5), (0.3, -0.232, 0.4), (0.0, -0.232, 0.4)):
        k = k + (0.015 + 0.03 * (y < -0.1)) * front * (y < -0.03) * (k > 0.5)
        x, z = k * r * np.sin(t), k * r * np.cos(t)
        rows.append(np.c_[x, np.full(n, y), z])
        colours.append(np.full((n, 3), shade))
    for q in rows:
        uv.append(np.c_[0.5 + q[:, 0] / SHEET, 0.34 + q[:, 2] / SHEET])
    # Below the margin the paint is plain. It uses a quiet corner of the picture.
    top = len(rows) - 11
    for i in range(top + 1, len(rows)):
        uv[i] = np.c_[np.full(n, 0.03) + 0.02 * np.sin(t), np.full(n, 0.69) - 0.004 * (i - top)]
    s.loft("Urushi", rows, np.array(colours), np.array(uv), flip=False)
    # A bead of gold follows the edge, as on the lid of a box.
    q = np.c_[1.002 * r * np.sin(t), np.full(n, 0.0), 1.002 * r * np.cos(t)]
    ring(s, q, 0.0055)
    face(s)
    s.finish()


def ring(s, loop, r, colour=GOLD, m=6):
    way = np.roll(loop, -1, 0) - np.roll(loop, 1, 0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    out = np.cross(way, (0, 1, 0))
    rows = []
    for a in np.arange(m + 1) * tau / m:
        rows.append(loop + r * (cos(a) * out + sin(a) * np.array([0, 1, 0])))
    s.loft("Chitin", rows, np.tile(colour, (len(rows) * len(loop), 1)))


def bar(s, material, x, high, thick, y=None, z=None, colour=0xFFFFFF, uv=None, n=28, square=2.35, caps=(True, True)):
    """A limb with an oval section along X."""
    x = np.asarray(x, dtype=float)
    y = np.zeros(len(x)) if y is None else np.asarray(y)
    z = np.zeros(len(x)) if z is None else np.asarray(z)
    a = np.arange(n) * tau / n
    c = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / square)
    d = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / square)
    rows = [np.c_[np.full(n, x[i]), y[i] + high[i] / 2 * c, z[i] + thick[i] / 2 * d] for i in range(len(x))]
    return s.loft(material, rows, colour, uv(np.array(rows)) if uv else None, caps=caps)


def bumps(s, points, r, colour, material="Chitin"):
    for p, q in zip(points, np.broadcast_to(r, len(points))):
        s.turn(material, p, (0, 1, 0), [(0, -q), (0.72 * q, -0.69 * q), (q, 0), (0.72 * q, 0.69 * q), (0, q)], colour, 9)


def face(s):
    """Two folded mouth plates like the doors of a small cupboard, feelers above."""
    for side in (-1, 1):
        u = np.linspace(0, 1, 15)
        wide = knots(u, [(0, 0.018), (0.12, 0.062), (0.45, 0.086), (0.8, 0.078), (1, 0.03)])
        rows, colours = [], []
        a = np.arange(20) * tau / 20
        for v, w in zip(u, wide):
            y = -0.205 + 0.165 * v
            z = 0.314 + 0.014 * sin(pi * v) + 0.02 * v
            c, d = np.cos(a), np.sin(a)
            rows.append(np.c_[side * (0.049 + w / 2 * np.sign(c) * np.abs(c) ** 0.8), np.full(20, y), z + 0.017 * np.sign(d) * np.abs(d) ** 0.8])
            seam = 1 - 0.55 * np.exp(-(((v - 0.62) / 0.03) ** 2))
            colours.append(np.tile(blend(IVORY, TAN, 0.3 + 0.4 * v) * seam, (20, 1)))
        s.loft("Chitin", rows, np.array(colours), caps=(True, True), flip=side > 0)
        # A feeler folded over the top of the door.
        s.tube("Chitin", [(side * 0.075, -0.052, 0.352), (side * 0.06, -0.066, 0.366), (side * 0.035, -0.092, 0.364), (side * 0.022, -0.115, 0.352)],
               np.array([0.011, 0.012, 0.009, 0.004]), TAN, 8)
        # Antennae, thin as thread.
        t = np.linspace(0, 1, 12)
        s.tube("Chitin", np.c_[side * (0.03 + 0.045 * t), -0.018 + 0.07 * t - 0.05 * t * t, 0.35 + 0.1 * t], 0.0075 * (1 - 0.8 * t), CINNABAR, 7)


def eye():
    """A long stalk with an eye on it that sees all the way round."""
    s = Shell("CrabEye")
    t = np.linspace(0, 1, 14)
    path = np.c_[0.02 * np.sin(2.2 * t), 0.36 * t, 0.018 * t]
    s.tube("Chitin", path, knots(t, [(0, 0.026), (0.12, 0.021), (0.5, 0.0175), (0.85, 0.021), (1, 0.03)]),
           np.repeat(blend(PLUM, CINNABAR, np.sin(t * 2.8) ** 2)[:, None], 14, 1), 14)
    at = np.array([0.018, 0.425, 0.018])
    s.turn("Chitin", tuple(at - (0, 0.063, 0)), (0, 1, 0), [(0.02, -0.012), (0.037, -0.004), (0.04, 0.004), (0.037, 0.011)], GOLD, 24)
    n, m = 80, 60
    lat = np.linspace(-pi / 2, pi / 2, m)
    lon = np.arange(n) * tau / n
    rows, colours = [], []
    streak = np.random.default_rng(8).uniform(0.72, 1.25, 60)
    for a in lat:
        d = np.c_[np.cos(a) * np.sin(lon), np.full(n, sin(a)), np.cos(a) * np.cos(lon)]
        rows.append(at + d * (0.054, 0.076, 0.054))
        # A tall pupil in a ring of amber, dark at the border.
        off = np.hypot(d[:, 0] / 0.94, (d[:, 1] - 0.06) / 0.98)
        off = np.where(d[:, 2] > 0, off, 2 - off)
        pupil = np.hypot(d[:, 0] / 0.3, (d[:, 1] - 0.06) / 0.52)
        turn_ = ((np.arctan2(d[:, 0], d[:, 1]) / tau) % 1) * 60
        amber = blend(tone(0xF2A62C), tone(0x9C3D10), form.ramp(0.35, 0.8, off)) * streak[turn_.astype(int) % 60][:, None]
        c = blend(tone(0x050304), amber, form.ramp(0.96, 1.1, pupil))
        c = blend(c, tone(0x120608), form.ramp(0.74, 0.84, off))
        c = blend(c, blend(PLUM, tone(0x7C3A22), 0.5 + 0.5 * np.sin(lat[0] + a * 22)), form.ramp(0.98, 1.12, off))
        colours.append(c)
    s.loft("Cornea", rows, np.array(colours), flip=True)
    for x, y, r in ((-0.33, 0.42, 0.0115), (0.26, -0.2, 0.0055)):
        d = np.array([x, y, np.sqrt(1 - x * x - y * y)])
        s.turn("Glint", tuple(at + d * (0.054, 0.076, 0.054)), tuple(d), [(r, -0.001), (0.8 * r, 0.0022), (0.4 * r, 0.0036), (0, 0.004)], 0xFFFFFF, 14)
    s.finish()


def sheet(rows):
    """Where on the picture the hand of the big claw is painted."""
    return np.stack((0.5 + (rows[..., 0] - 0.46) / SHEET, 0.845 + rows[..., 1] / SHEET), axis=-1)


def claw():
    """One claw is as big as the whole crab. Its lower finger is fixed."""
    s = Shell("CrabClaw")
    x = np.r_[np.linspace(0, 0.46, 40), np.linspace(0.475, 0.96, 38)]
    high = knots(x, [(0, 0.07), (0.03, 0.125), (0.09, 0.2), (0.18, 0.272), (0.28, 0.305), (0.37, 0.292), (0.43, 0.235), (0.475, 0.16),
                     (0.54, 0.132), (0.66, 0.112), (0.78, 0.09), (0.88, 0.062), (0.94, 0.034), (0.96, 0.012)])
    thick = knots(x, [(0, 0.07), (0.05, 0.115), (0.15, 0.165), (0.26, 0.185), (0.37, 0.165), (0.47, 0.115), (0.6, 0.085), (0.78, 0.062), (0.9, 0.04), (0.96, 0.012)])
    mid = knots(x, [(0, 0), (0.1, 0.0), (0.28, -0.004), (0.4, -0.024), (0.475, -0.064), (0.56, -0.086), (0.7, -0.092), (0.82, -0.078), (0.92, -0.045), (0.96, -0.022)])
    cut = 40
    bar(s, "Urushi", x[:cut], high[:cut], thick[:cut], mid[:cut], None, 0xFFFFFF, sheet, 40, 2.2, (True, False))
    bar(s, "Chitin", x[cut - 1 :], high[cut - 1 :], thick[cut - 1 :], mid[cut - 1 :], None, bone(x[cut - 1 :], 40), None, 40, 2.2, (False, True))
    # A gold cuff hides the seam between hand and finger.
    h, w, m = (float(np.interp(0.462, x, v)) for v in (high, thick, mid))
    a = np.arange(40) * tau / 40
    oval = np.c_[np.full(40, 0.462), m + (h / 2 + 0.001) * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.91, (w / 2 + 0.001) * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.91]
    s.tube("Chitin", np.r_[oval, oval[:2]], 0.0065, GOLD, 7, caps=False)
    rng = np.random.default_rng(4)
    # Teeth along the bite, small ones with two big ones among them.
    xs = np.linspace(0.5, 0.93, 25)
    top = np.interp(xs, x, mid + high / 2)
    size = 0.0085 + 0.0035 * np.sin(xs * 50) ** 2
    size[7], size[16] = 0.021, 0.016
    bumps(s, np.c_[xs, top - 0.002, 0 * xs], size * (1 - 0.5 * form.ramp(0.7, 0.95, xs)), IVORY)
    # Grains along the back of the hand, as on shagreen.
    for row, k in ((0.94, 1.0), (0.80, 0.8), (0.62, 0.62)):
        xs = np.linspace(0.07, 0.42, 24) + rng.normal(0, 0.003, 24)
        h, w, m = (np.interp(xs, x, v) for v in (high, thick, mid))
        for side in (-1, 1):
            b = np.sqrt(1 - row**2.2) ** (2 / 2.2)
            bumps(s, np.c_[xs, m + h / 2 * row, side * w / 2 * b], 0.0062 * k, blend(CINNABAR, GOLD, 0.65))
    s.finish()

    d = Shell("CrabThumb")
    x = np.linspace(0, 0.6, 46)
    high = knots(x, [(0, 0.075), (0.03, 0.118), (0.1, 0.126), (0.22, 0.112), (0.36, 0.094), (0.48, 0.068), (0.56, 0.036), (0.6, 0.012)])
    thick = knots(x, [(0, 0.08), (0.04, 0.105), (0.14, 0.09), (0.3, 0.07), (0.46, 0.05), (0.56, 0.03), (0.6, 0.012)])
    mid = knots(x, [(0, 0), (0.08, 0.018), (0.22, 0.046), (0.36, 0.044), (0.48, 0.012), (0.56, -0.03), (0.6, -0.062)])
    bar(d, "Chitin", x, high, thick, mid, None, bone(x + 0.4, 36, 0.06), None, 36, 2.2)
    xs = np.linspace(0.1, 0.56, 24)
    low = np.interp(xs, x, mid - high / 2)
    size = 0.0085 + 0.0035 * np.sin(xs * 43) ** 2
    size[9], size[17] = 0.02, 0.015
    bumps(d, np.c_[xs, low + 0.002, 0 * xs], size * (1 - 0.5 * form.ramp(0.35, 0.58, xs)), IVORY)
    # The hinge, a lacquered knuckle with a gold pin.
    for side in (-1, 1):
        d.turn("Chitin", (0.02, 0.0, side * 0.045), (0, 0, side), [(0.036, 0), (0.034, 0.01), (0.026, 0.016), (0.012, 0.018), (0.011, 0.024), (0, 0.026)],
               np.array([CINNABAR, CINNABAR, CINNABAR, GOLD, GOLD, GOLD]), 20)
    d.finish()


def bone(x, n, start=0.46):
    """Old ivory, reddish where it grows out of the hand, amber at the tip."""
    x = np.asarray(x)[:, None]
    p = np.stack(np.broadcast_arrays(x, np.arange(n)[None] * 0.02, 0 * x), axis=-1).reshape(-1, 3)
    g = noise(p, 0.07, 14).reshape(len(x), n)
    c = blend(CINNABAR * 1.1, IVORY, form.ramp(start, start + 0.12, x + 0.05 * (g - 0.5)))
    c = blend(c, TAN * 1.05, form.ramp(0.78, 1.0, x) * 0.8)
    return np.broadcast_to(c, (len(x), n, 3)) * (0.88 + 0.2 * g[..., None])


def arm():
    """Shoulder and elbow of the big claw. It ends where the hand begins."""
    s = Shell("CrabArm")
    x = np.linspace(-0.03, 0.27, 24)
    bar(s, "Chitin", x, knots(x, [(-0.03, 0.05), (0.03, 0.11), (0.14, 0.15), (0.22, 0.155), (0.27, 0.1)]),
        knots(x, [(-0.03, 0.05), (0.05, 0.085), (0.15, 0.105), (0.27, 0.075)]), None, None, banded(x, 26, 0.27), None, 26, 2.6)
    # The elbow, round and knobbly.
    s.turn("Chitin", (0.31, 0.0, 0.0), (1, 0, 0), [(0.03, -0.07), (0.066, -0.05), (0.071, -0.04), (0.066, -0.032), (0.078, -0.01), (0.076, 0.02), (0.06, 0.05), (0.035, 0.066), (0, 0.07)],
           np.array([GOLD, GOLD, GOLD, CINNABAR * 0.7, CINNABAR, CINNABAR, CINNABAR, CINNABAR * 0.8, CINNABAR * 0.8]), 30)
    a = np.linspace(0.5, pi - 0.5, 9)
    bumps(s, np.c_[np.full(9, 0.315), 0.076 * np.sin(a), 0.076 * np.cos(a)], 0.0065, blend(CINNABAR, GOLD, 0.65))
    s.finish()


def banded(x, n, end):
    """Dark lacquer with a red cuff and a hair of gold before the joint."""
    x = np.asarray(x)[:, None] / end
    p = np.stack(np.broadcast_arrays(x * 0.3, np.arange(n)[None] * 0.02, 0 * x), axis=-1).reshape(-1, 3)
    g = noise(p, 0.05, 15).reshape(len(x), n)
    c = blend(PLUM * 0.85, LACQUER, 0.4 + 0.6 * g)
    c = blend(c, CINNABAR, form.ramp(0.74, 0.8, x) * 0.95)
    return blend(c, GOLD, np.exp(-(((x - 0.72) / 0.022) ** 2)))


def legs():
    """The parts of one walking leg. The game sets out eight of them."""
    s = Shell("CrabThigh")
    x = np.linspace(-0.03, 0.34, 30)
    bar(s, "Chitin", x, knots(x, [(-0.03, 0.045), (0.02, 0.085), (0.12, 0.132), (0.22, 0.128), (0.3, 0.098), (0.34, 0.05)]),
        knots(x, [(-0.03, 0.04), (0.05, 0.056), (0.18, 0.054), (0.3, 0.058), (0.34, 0.035)]), None, None, banded(x, 22, 0.34), None, 22, 2.5)
    # A keel along the top, and stiff hairs below it.
    xs = np.linspace(0.05, 0.3, 14)
    top = np.interp(xs, x, knots(x, [(-0.03, 0.045), (0.02, 0.085), (0.12, 0.132), (0.22, 0.128), (0.3, 0.098), (0.34, 0.05)])) / 2
    bumps(s, np.c_[xs, top, 0 * xs], 0.005, blend(PLUM, CINNABAR, 0.6))
    for k, xx in enumerate(np.linspace(0.05, 0.29, 22)):
        y = -np.interp(xx, xs, top)
        s.tube("Chitin", [(xx, y + 0.01, 0.0), (xx + 0.008, y - 0.014, 0.004 * (-1) ** k), (xx + 0.02, y - 0.032, 0.007 * (-1) ** k)],
               np.array([0.0035, 0.0025, 0.0008]), tone(0x6B4630), 4, caps=False)
    s.finish()

    s = Shell("CrabShin")
    x = np.linspace(-0.025, 0.34, 34)
    high = knots(x, [(-0.025, 0.03), (0.0, 0.068), (0.05, 0.082), (0.09, 0.066), (0.12, 0.074), (0.2, 0.068), (0.3, 0.05), (0.34, 0.028)])
    bar(s, "Chitin", x, high, high * 0.66, None, None, banded(x, 20, 0.34), None, 20, 2.3)
    for k, xx in enumerate(np.linspace(0.13, 0.32, 20)):
        y = -np.interp(xx, x, high) / 2
        s.tube("Chitin", [(xx, y + 0.008, 0.0), (xx + 0.008, y - 0.012, 0.004 * (-1) ** k), (xx + 0.018, y - 0.026, 0.007 * (-1) ** k)],
               np.array([0.003, 0.002, 0.0007]), tone(0x6B4630), 4, caps=False)
    s.finish()

    s = Shell("CrabToe")
    x = np.linspace(-0.012, 0.215, 22)
    bar(s, "Chitin", x, knots(x, [(-0.012, 0.022), (0.02, 0.043), (0.1, 0.034), (0.18, 0.016), (0.215, 0.003)]),
        knots(x, [(-0.012, 0.018), (0.02, 0.036), (0.1, 0.028), (0.18, 0.014), (0.215, 0.003)]),
        knots(x, [(-0.012, 0), (0.1, 0.008), (0.215, -0.012)]), None,
        np.repeat(blend(blend(CINNABAR, TAN, form.ramp(0.0, 0.1, x)), tone(0x2A130C), form.ramp(0.13, 0.2, x))[:, None], 16, 1), None, 16, 2.2)
    s.finish()


def small_hand():
    """The other claw is a teaspoon. It feeds the crab, and it holds the bow."""
    s = Shell("CrabElbow")
    x = np.linspace(-0.02, 0.17, 16)
    bar(s, "Chitin", x, knots(x, [(-0.02, 0.03), (0.04, 0.058), (0.12, 0.062), (0.17, 0.035)]),
        knots(x, [(-0.02, 0.028), (0.05, 0.045), (0.17, 0.032)]), None, None, banded(x, 18, 0.17), None, 18, 2.4)
    s.turn("Chitin", (0.19, 0, 0), (1, 0, 0), [(0.01, -0.035), (0.032, -0.018), (0.034, 0.006), (0.022, 0.026), (0, 0.032)], CINNABAR, 18)
    s.finish()
    s = Shell("CrabHand")
    x = np.linspace(0, 0.12, 14)
    bar(s, "Chitin", x, knots(x, [(0, 0.028), (0.03, 0.058), (0.08, 0.066), (0.12, 0.045)]), knots(x, [(0, 0.026), (0.05, 0.045), (0.12, 0.034)]),
        None, None, np.repeat(blend(CINNABAR, TAN, form.ramp(0.05, 0.12, x))[:, None], 18, 1), None, 18, 2.3)
    for side in (-1, 1):
        u = np.linspace(0, 1, 12)
        s.tube("Chitin", np.c_[0.105 + 0.105 * u, side * (0.016 + 0.017 * np.sin(pi * u) - 0.012 * u), 0 * u],
               knots(u, [(0, 0.015), (0.5, 0.011), (0.85, 0.0115), (1, 0.004)]), IVORY, 10)
    s.finish()


def build():
    shell()
    eye()
    claw()
    arm()
    legs()
    small_hand()
