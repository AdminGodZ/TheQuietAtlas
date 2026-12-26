"""The three things the violin has lost: its bridge, its soundpost, its rosin."""

from math import tau
import numpy as np
import form
from mesh import Shell, blend, carved, knots, noise, tone

MAPLE, HONEY, SHADE = (tone(c) for c in (0xE3BE8A, 0xC08A4E, 0x6E4324))
SPRUCE = tone(0xE8C795)


def curve(points, step=0.02):
    """Even points along a soft line through a few knots."""
    p = np.array(points, dtype=float)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    t = np.linspace(0, s[-1], int(s[-1] / step) + 1)
    return np.c_[knots(t, np.c_[s, p[:, 0]], False), knots(t, np.c_[s, p[:, 1]], False)]


def mirrored(half):
    """Closes half an outline, from the middle below round to the middle above."""
    loop = np.r_[half, (half * (-1, 1))[::-1][1:-1]]
    return form.even(loop, 0.016)


def bridge():
    """Cut like a real one: two thin feet that hug the vault, a slim waist, a
    heart and two kidneys, and a crown no thicker than a coin."""
    s = Shell("Bridge")
    foot = curve([(0, 0.42), (0.1, 0.412), (0.2, 0.375), (0.27, 0.305), (0.3, 0.215), (0.292, 0.14), (0.24, 0.098), (0.2, 0.07), (0.185, 0.03)], 0.014)
    sole = curve([(0.19, 0.012), (0.42, 0.022), (0.7, 0.016), (0.95, -0.03)], 0.03)
    leg = curve([(0.962, -0.012), (0.93, 0.022), (0.82, 0.06), (0.69, 0.105), (0.6, 0.18), (0.575, 0.28), (0.61, 0.38), (0.69, 0.45), (0.76, 0.495), (0.785, 0.54)], 0.014)
    # The kidney opens to the side. Its two lips almost meet.
    kidney = curve([(0.755, 0.572), (0.66, 0.548), (0.55, 0.545), (0.445, 0.585), (0.385, 0.665), (0.395, 0.76), (0.475, 0.815), (0.565, 0.8), (0.61, 0.735),
                    (0.655, 0.712), (0.715, 0.735), (0.79, 0.785)], 0.013)
    wing = curve([(0.79, 0.785), (0.865, 0.815), (0.905, 0.87), (0.9, 0.945), (0.85, 1.03), (0.79, 1.115)], 0.016)
    crown = curve([(0.79, 1.115), (0.66, 1.235), (0.48, 1.34), (0.25, 1.412), (0, 1.437)], 0.014)
    # Four little notches in which the strings used to lie.
    for at in (0.2, 0.6):
        crown[:, 1] -= 0.03 * np.exp(-(((crown[:, 0] - at) / 0.02) ** 2))
    loop = mirrored(np.r_[foot, sole, leg, kidney[1:-1], wing, crown[1:]])
    heart = mirrored(curve([(0, 0.7), (0.05, 0.742), (0.115, 0.8), (0.158, 0.872), (0.152, 0.945), (0.1, 0.982), (0.045, 0.962), (0.0, 0.905)], 0.012))

    def thick(y):
        return knots(y, [(-0.04, 0.215), (0.03, 0.21), (0.1, 0.172), (0.5, 0.142), (1.0, 0.088), (1.44, 0.04)])

    def paint(p):
        g = noise(p, 0.5, 31) * 0.6 + noise(p, 0.12, 32) * 0.4
        c = blend(MAPLE, HONEY, 0.12 + 0.5 * g)
        # Dark with old polish where nobody wipes.
        c = blend(c, SHADE, 0.5 * form.ramp(0.12, 0.0, p[:, 1]) + 0.3 * np.exp(-(((np.abs(p[:, 0]) - 0.47) / 0.12) ** 2) - ((p[:, 1] - 0.68) / 0.13) ** 2))
        # Black from the strings at the crown.
        mark = sum(np.exp(-(((np.abs(p[:, 0]) - x) / 0.024) ** 2)) for x in (0.2, 0.6)) * form.ramp(0.14, 0.03, top(p[:, 0]) - p[:, 1])
        return blend(c, tone(0x2A1A12), 0.8 * mark)

    def top(x):
        return np.interp(np.abs(x), crown[::-1, 0], crown[::-1, 1])

    carved(s, "Pale", loop, [heart], thick, paint, 0.014, 0.042, 0.62)
    s.finish()


def post():
    """A round stick of spruce, cut aslant at both ends to fit the vault."""
    s = Shell("Soundpost")
    n, half, r = 40, 0.86, 0.098
    a = np.arange(n) * tau / n
    rows, colours, uv = [], [], []
    along = np.r_[-half, -half + 0.006, np.linspace(-half + 0.02, half - 0.02, 26), half - 0.006, half]
    for k, x in enumerate(along):
        end = min(k, len(along) - 1 - k)
        q = r * (0.9, 0.975, 1.0)[min(end, 2)]
        slant = 0.022 * np.sin(a) * abs(x) ** 6 / half**6
        p = np.c_[x + slant, q * np.sin(a), q * np.cos(a)]
        rows.append(p)
        ring = 0.5 + 0.5 * np.sin(p[:, 2] * 150 + 2 * noise(p, 0.6, 5))
        c = blend(SPRUCE, HONEY, 0.35 * ring + 0.25 * noise(p, 0.3, 7))
        # The band where the setter gripped it, and the print it left in the wood.
        c = blend(c, SHADE, 0.7 * np.exp(-(((x - 0.3) / 0.012) ** 2)) + 0.7 * np.exp(-(((x - 0.335) / 0.012) ** 2)))
        colours.append(blend(c, SHADE, 0.35 if end < 2 else 0.0))
        uv.append(np.c_[np.full(n, x * 0.4), a / tau * 0.5])
    s.loft("Pale", rows, np.array(colours), np.array(uv), caps=(True, True), flip=True)
    # The slit for the setter.
    slit = np.array([(0.0, 0.0), (0.03, 0.006), (0.06, 0.006), (0.085, 0.0), (0.06, -0.006), (0.03, -0.006)])
    s.add("Pale", [(0.27 + x, np.sqrt(r * r - z * z) + 0.0015, z) for x, z in slit], [tuple(range(6))[::-1]], 0x24140C)
    s.finish()


def rosin():
    """A cake of amber resin, scored by a thousand strokes of the bow."""
    s = Shell("Rosin")
    n = 72
    a = np.arange(n) * tau / n
    # A chip is missing where somebody dropped it.
    r = 0.33 - 0.045 * np.exp(-(((a - 0.9) / 0.14) ** 2)) - 0.02 * np.exp(-(((a - 1.18) / 0.08) ** 2))

    def height(x, z):
        score = 0.05 * np.exp(-((z / 0.075) ** 2)) + 0.018 * np.exp(-(((z - 0.12) / 0.03) ** 2))
        return 0.205 - score + 0.004 * np.sin(z * 170) * np.exp(-((z / 0.11) ** 2))

    rows = []
    for f in np.r_[0.01, np.linspace(0.08, 0.93, 20)]:
        x, z = f * r * np.cos(a), f * r * np.sin(a)
        rows.append(np.c_[x, height(x, z), z])
    for f, y in ((0.98, -0.01), (1.0, -0.035)):
        x, z = f * r * np.cos(a), f * r * np.sin(a)
        rows.append(np.c_[x, height(x, z) + y, z])
    for f, y in ((1.0, 0.03), (0.985, 0.008), (0.95, 0.0), (0, 0.0)):
        rows.append(np.c_[f * r * np.cos(a), np.full(n, y), f * r * np.sin(a)])
    rows = np.array(rows)
    p = rows.reshape(-1, 3)
    dust = np.exp(-((p[:, 2] / 0.09) ** 2)) * (p[:, 1] > 0.1) * (0.5 + 0.7 * noise(p, 0.05, 3))
    c = blend(tone(0xC8641A), tone(0x8E3A0C), noise(p, 0.16, 2))
    c = blend(c, tone(0xF3DDB4), 0.75 * dust)
    s.loft("Rosin", rows, c.reshape(rows.shape), caps=(True, False), flip=True)
    s.finish()
    # The velvet it was wrapped in. It stays behind.
    v = Shell("Velvet")
    k = 48
    u = np.linspace(-1, 1, k)
    X, Z = np.meshgrid(u, u)
    x = X * (0.62 + 0.05 * np.sin(3 * Z + 1)) + 0.03 * np.sin(4 * Z)
    z = Z * (0.6 + 0.04 * np.cos(3 * X)) + 0.02 * np.sin(5 * X + 1)
    d = np.hypot(x, z)
    t = np.arctan2(z, x)
    fold = 0.055 * form.ramp(0.33, 0.6, d) * (0.5 + 0.5 * np.sin(7 * t + 2 * np.sin(2 * t) + 5 * d)) ** 2
    fold += 0.03 * form.ramp(0.36, 0.75, d) * (0.5 + 0.5 * np.sin(17 * t + 4 * np.sin(3 * t)))
    y = 0.012 + fold
    p = np.stack((x, y, z), axis=-1)
    edge = form.ramp(0.93, 0.955, np.maximum(np.abs(X), np.abs(Z)))
    c = blend(tone(0x14555A), tone(0x0A2F36), 0.5 + 0.5 * noise(p.reshape(-1, 3), 0.2, 6)).reshape(k, k, 3)
    c = blend(c, tone(0xD9A648), edge)
    v.loft("Velvet", p, c, closed=False)
    v.loft("Velvet", p - (0, 0.012, 0), c * 0.6, closed=False, flip=True)
    v.finish()


def build():
    bridge()
    post()
    rosin()
