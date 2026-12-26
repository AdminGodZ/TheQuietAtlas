"""What stands about on the terrace: a handcart, a saw horse, and shavings that
once fell into the model."""

from kit import *
from mathutils import Quaternion as Q

# The boards of the terrace. The layout is read only when the building starts.
FLOOR = 0.0
OAK, WARM, PALE = 0xB57B42, 0xC98F52, 0xE2B77C


def shaving(h, at, r, wide, turns, yaw, tone=0xE9C48C):
    """A curl of wood from the plane. In the model it was as long as a thumb nail."""
    q = Q(Y, yaw)
    n, m = 84, 7
    rows, shade, uv = [], [], []
    for i in range(n + 1):
        f = i / n
        a = tau * turns * f - 0.6
        k = r * (0.34 + 0.66 * f**0.8)
        row, tones, us = [], [], []
        for j in range(m):
            v = 2 * j / (m - 1) - 1
            # Both edges are a little wavy, and the ribbon winds sideways like a spring.
            w = v * wide / 2 * (1 + 0.05 * sin(9 * f + v)) + 0.5 * wide * (f - 0.5)
            row.append(tuple(V(at) + q @ V((k * cos(a), r * 0.98 + k * sin(a) * 0.97, w))))
            tones.append([(1.02 if i % 14 else 0.9) * (0.96 + 0.05 * cos(3 * v))] * 3)
            us.append((f * turns * 1.1, 0.2 + 0.09 * v))
        rows.append(row)
        shade.append(tones)
        uv.append(us)
    p = np.array(rows)
    tone = rgb(tone)
    h.grid("Oak", p, tone, shade, uv, flip=True)
    inner = p + (np.array([V(at).x, V(at).y + r * 0.98, V(at).z]) - p) * np.array([0.012, 0.012, 0])
    h.grid("Oak", inner, tone * 0.86, shade, uv)


def wheel(h, at, r, axis, tone=0x9C6B40):
    q = Z.rotation_difference(V(axis).normalized())
    h.ring(at, r, r - 0.075, 0.075, rgb(tone), "Oak", q, 44, 0.012)
    h.ring(at, r + 0.012, r - 0.002, 0.08, rgb(0x5B5552), "Steel", q, 44, 0.003)
    h.turn("Oak", V(at) - V(axis).normalized() * 0.09, [(0.05, 0), (0.075, 0.02), (0.08, 0.09), (0.075, 0.16), (0.05, 0.18)], rgb(OAK), q, 16)
    h.pin(V(at) + V(axis).normalized() * 0.09, 0.034, 0x5B5552, "Steel", axis)
    for i in range(10):
        a = tau * i / 10
        d = q @ V((cos(a), sin(a), 0))
        h.board(V(at) + d * 0.06, V(at) + d * (r - 0.06), 0.045, 0.034, vary(tone, 0.06), "Oak", axis, 0.01)


def cart(h, x, z, yaw):
    """A two-wheeled handcart with planks and rolled plans on it."""
    q = Q(Y, yaw)
    at = lambda u, v, w: V((x, FLOOR, z)) + q @ V((u, v, w))
    along, up, side = q @ X, Y, q @ Z
    r = 0.4
    for s in (-1, 1):
        wheel(h, at(0.05, r, 0.56 * s), r, side * s)
        # The poles run on as handles and rest on a prop.
        h.board(at(-0.95, 0.56, 0.36 * s), at(1.62, 0.5, 0.36 * s), 0.07, 0.07, OAK, "Oak", Y, 0.02, 6, bow=0.03)
        h.turn("Oak", at(1.62, 0.5, 0.36 * s), [(0.02, 0), (0.034, 0.01), (0.03, 0.15), (0.036, 0.2), (0.02, 0.22)], rgb(0xD9B27A), Z.rotation_difference(along), 12)
        h.board(at(0.92, 0.52, 0.36 * s), at(1.02, 0.02, 0.4 * s), 0.06, 0.06, OAK, "Oak", X, 0.014)
        h.board(at(-0.92, 0.75, 0.43 * s), at(0.86, 0.75, 0.43 * s), 0.03, 0.2, vary(0x3F8076, 0.06), "Paint", Y, 0.01, 4)
        for u in (-0.8, 0.0, 0.76):
            h.board(at(u, 0.58, 0.455 * s), at(u, 0.88, 0.455 * s), 0.06, 0.03, vary(OAK, 0.06), "Oak", side, 0.008)
    h.rod(at(0.05, r, -0.56), at(0.05, r, 0.56), 0.026, rgb(0x5B5552), "Steel", n=10)
    for i in range(7):
        h.board(at(-0.84 + 0.27 * i, 0.62, -0.42), at(-0.84 + 0.27 * i, 0.62, 0.42), 0.255, 0.034, vary(WARM, 0.1), "Oak", Y, 0.01, 2)
    for i, (w, v, long, tone) in enumerate(((-0.26, 0.67, 2.3, 0xE2C08A), (-0.02, 0.67, 2.05, 0xD8AE74), (-0.2, 0.715, 2.2, 0xE9CC9A), (0.04, 0.716, 1.8, 0xDDB47C), (-0.12, 0.76, 2.1, 0xE5C48E))):
        h.board(at(-1.02 - 0.05 * i, v, w), at(-1.02 - 0.05 * i + long, v, w + 0.03 * (i % 3 - 1)), 0.21, 0.042, vary(tone, 0.05), "Oak", Y, 0.007, 5)
    for i, (w, v, k) in enumerate(((0.24, 0.69, 0.048), (0.34, 0.69, 0.042), (0.29, 0.765, 0.045))):
        a, b = at(-0.6 + 0.08 * i, v, w), at(0.42 + 0.1 * i, v, w - 0.02 * i)
        d = Z.rotation_difference((b - a).normalized())
        h.turn("Paint", a, [(k * 0.6, 0.02), (k * 0.92, 0), (k, 0.004), (k, (b - a).length - 0.004), (k * 0.92, (b - a).length), (k * 0.6, (b - a).length - 0.02), (0.001, (b - a).length - 0.03)], rgb((0xF1E7CF, 0xDCE8EC, 0xF1E7CF)[i]), d, 18)
        h.pipe(a.lerp(b, 0.5), k + 0.003, 0.004, rgb((0xC94F3A, 0x3E7FA8, 0x3E7FA8)[i]), "Cloth", d, 16, k=5)


def horse(h, x, z, yaw):
    """A saw horse with a plank half sawn through, and the saw still in it."""
    q = Q(Y, yaw)
    at = lambda u, v, w: V((x, FLOOR, z)) + q @ V((u, v, w))
    for u in (-0.42, 0.42):
        for s in (-1, 1):
            h.board(at(u - 0.05 * np.sign(u), 0.0, 0.24 * s), at(u, 0.86, -0.13 * s), 0.07, 0.05, vary(OAK, 0.07), "Oak", X, 0.012, 3)
        h.board(at(u, 0.22, -0.2), at(u, 0.22, 0.2), 0.05, 0.03, vary(OAK, 0.07), "Oak", Y, 0.008)
    h.board(at(-0.5, 0.42, 0.0), at(0.5, 0.42, 0.0), 0.06, 0.05, vary(OAK, 0.07), "Oak", Y, 0.01, 2)
    h.board(at(-0.98, 0.735, 0.0), at(0.86, 0.735, 0.0), 0.17, 0.1, 0xE2C08A, "Oak", Y, 0.01, 6)
    # The saw stands in its own cut.
    blade = [at(0.62, 0.72, -0.26), at(0.62, 0.70, 0.4), at(0.62, 0.86, 0.44), at(0.62, 0.8, -0.26)]
    for f, n in (((0, 1, 2, 3), -1), ((3, 2, 1, 0), 1)):
        h.part("Steel", blade, [f], 0xC4CACE, normals=[(blade[1] - blade[0]).cross(blade[2] - blade[0]).normalized() * -n] * 4)
    grip = [at(0.62, 0.7, 0.42), at(0.62, 0.72, 0.54), at(0.62, 0.86, 0.56), at(0.62, 0.9, 0.46)]
    h.tube(arc(grip, 12), 0.022, rgb(0x8A5230), "Oak", 9)


def build():
    global FLOOR
    FLOOR = layout["terrace"]["y"] + 0.02
    h = Make("Yard")
    cart(h, -7.55, 2.95, 0.42)
    horse(h, -8.55, 0.95, -0.35)
    shaving(h, (-5.35, FLOOR - 0.01, 4.75), 0.4, 0.72, 1.75, 0.55)
    shaving(h, (-6.55, FLOOR - 0.01, 5.55), 0.24, 0.5, 1.4, -0.7, 0xE2B77C)
    r = np.random.default_rng(2)
    for i in range(40):
        a, k = r.uniform(0, tau), r.uniform(0.1, 0.75) ** 0.8
        h.stone((-8.35 + k * cos(a), FLOOR + 0.004, 1.15 + 0.8 * k * sin(a)), (0.03, 0.008, 0.02), vary(0xE9C48C, 0.1), "Crumb", None, 3, 0.2, 2)
    h.finish()
