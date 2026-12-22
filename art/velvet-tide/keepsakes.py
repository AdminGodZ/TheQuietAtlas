"""Velvet, gilt and a small souvenir of the oak trees on the landing."""

from math import cos, pi, sin, tau
from mathutils import Quaternion as Q, Vector as V
from studio import C, D, G, Model, UP, X, Y, Z, bez, white
from joinery import claret, marine, relief, scroll, star, wine


def programme(hands):
    h = Model("OperaTicket", (0, -0.187, 0.287), Q(X, -0.097) @ Q(Z, 0.059), hands)
    # Clipped corners, a foil border and a perforated tear-off stub.
    corners = [(0.114, 0.151), (0.137, 0.13), (0.137, -0.13), (0.114, -0.151)]
    border = corners + [(-x, y) for x, y in reversed(corners)]
    relief(h, border, 0.006, 0.012, 0xFFE2A4, D)
    for w, col, mat in [(0.937, claret, D), (0.883, white, G)]:
        h.tube([(w * x, w * y, 0.007) for x, y in border + border[:1]], 0.003, col, mat, 5)
    for i in range(-8, 9):
        h.box((0.013 * i, -0.092, 0.007), (0.008, 0.003, 0.002), wine, D, 0)
    for i in range(-4, 5):
        h.box((0.019 * i, -0.112, 0.007), (0.009, 0.014, 0.002), claret if i % 2 else marine, D, 0)
    for s in (-1, 1):
        h.box((0.069 * s, 0.112, 0.007), (0.079, 0.008, 0.002), claret, D, 0)
        star(h, (0.084 * s, 0.091, 0.007), 0.009, claret, D, depth=0.003)
    star(h, (0, 0.112, 0.007), 0.017, claret, D, depth=0.003)
    h.rod((0, 0.008, 0.006), (0, 0.008, 0.009), 0.074, marine, D, n=40)
    h.pipe((0, 0.008, 0.01), 0.07, 0.004, white, G, n=40)
    star(h, (0, 0.008, 0.01), 0.064, 0xFFE6A0, D, depth=0.003)
    h.finish()


def acorn(hands):
    h = Model("KitAcorn", (0, -0.182, 0.284), Q(Z, -0.13), hands)
    h.turn(
        C,
        (0, 0, 0),
        [
            (0.003, -0.116),
            (0.019, -0.095),
            (0.06, -0.061),
            (0.081, -0.012),
            (0.085, 0.046),
            (0.07, 0.079),
        ],
        0xD7842B,
        UP,
        n=27,
    )
    h.turn(
        D,
        (0, 0, 0),
        [(0.081, 0.039), (0.093, 0.043), (0.087, 0.067), (0.061, 0.091), (0.017, 0.106)],
        0x63311B,
        UP,
        n=26,
    )
    for row in range(3):
        for j in range(14):
            a = tau * (j + 0.5 * row) / 14
            r = 0.087 - 0.013 * row
            h.ball(
                (r * sin(a), 0.052 + 0.019 * row, r * cos(a)),
                (0.019, 0.017, 0.006),
                0x80431F if j % 2 else 0x98542B,
                D,
                Q(Y, a) @ Q(X, -0.34 - row * 0.19),
                n=9,
                k=5,
            )
    scroll(
        h, [(0, 0.093, 0), (0.004, 0.117, 0), (-0.013, 0.139, 0), (0.028, 0.166, 0)], 0.011, 0x673B21, D
    )
    leaf = [
        (0, 0.124),
        (-0.034, 0.122),
        (-0.062, 0.131),
        (-0.095, 0.169),
        (-0.054, 0.17),
        (-0.027, 0.164),
        (-0.007, 0.15),
    ]
    relief(h, leaf, 0.014, 0.009, 0x649432, C)
    scroll(
        h,
        [(-0.001, 0.124, 0.014), (-0.028, 0.15, 0.015), (-0.051, 0.148, 0.015), (-0.091, 0.168, 0.014)],
        0.002,
        0xC1BA54,
        D,
    )
    h.finish()


def cravat(root):
    h = Model("OtterCravat", (0, 0.722, 0.015), parent=root)

    def neck(t, y, r):
        return V(((0.241 + r) * sin(t), y + 0.016 * sin(2 * t) - 0.024 * cos(t), (0.227 + r) * cos(t)))

    def band(y, r, w, colour):
        h.tube([neck(tau * i / 64 - 0.798, y, r) for i in range(65)], w, colour, D, 10)

    band(0.037, 0.001, 0.046, 0x8B1529)
    band(0, 0.013, 0.045, 0xB4232C)
    band(-0.012, 0.057, 0.004, 0xFFC379)
    band(0.007, 0.057, 0.002, 0xF5A553)
    knot = neck(-0.798, 0, 0.047)
    for i in range(2):
        tip = knot + V((-0.047 - 0.097 * i, -0.227 + 0.082 * i, 0.111 - 0.117 * i))
        fold = knot + V((-0.071 - 0.042 * i, -0.102, 0.044))
        # Woven tails with a curved fold and a gilt selvedge on either side.
        side = V((0.86, -0.28, 0.31)) if not i else V((0.41, -0.15, 0.83))
        side.normalize()
        rows, faces, shades = [], [], []
        for j in range(15):
            t = j / 14
            centre = bez(knot, fold, tip + V((0, 0.07, -0.034)), tip, t)
            centre.z += 0.021 * sin(pi * t)
            for k in range(7):
                u = k / 3 - 1
                w = 0.028 + 0.026 * t
                wave = 0.009 * cos(pi * u + 2 * t)
                rows.append(centre + side * w * u + Z * wave - Y * 0.026 * abs(u) * t**4)
                shades.append(0xB61A30 if k <= 3 else 0x911531)
                if j and k:
                    n = len(rows) - 1
                    faces.append((n - 8, n - 1, n, n - 7))
        h.part(D, rows, faces, colors=shades, smooth=True)
        h.part(D, rows, [f[::-1] for f in faces], colors=shades, smooth=True)
        for k in (0, 6):
            h.tube(rows[k::7], 0.0029, 0xFFC378, D, 6)
        h.tube(rows[-7:], 0.0029, 0xFFC378, D, 6)
    h.ball(knot, (0.071, 0.064, 0.057), claret, D, n=20, k=12)
    pin = knot + Z * 0.053
    h.pipe(pin, 0.037, 0.006, white, G, n=24)
    h.ball(pin, (0.035, 0.035, 0.014), 0x05787A, C, n=18, k=8)
    star(h, pin + Z * 0.014, 0.026, depth=0.004)
    h.finish()
