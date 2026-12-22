"""The bell keepers, in storm coats and oilskin."""

from math import sin, cos, tau
from studio import V, X, Y, Z, Q, Model, white, UP, C, D
from wild import blend
import numpy as np
from fauna import iris, groom, vane
from sculpt import Clay, Coat, noise, ramp
from nautilus import cream, ink

feather = 0x132036
navy = 0x263554
snow = 0xFFF5DA
foot = 0xEF6725
amber = 0xFFB839
bill = 0xE84218
smoke = 0x61647E


def body():
    h = Model("Puffin")

    c = Clay((-0.4, 0.077, -0.49), (0.4, 1.04, 0.45), 0.016)
    c.press((0, 0.456, -0.047), (0.315, 0.301, 0.366), rot=Q(X, -0.212))
    c.press((0, 0.647, 0.003), (0.243, 0.266, 0.266), soft=0.096)

    def chest(p, n):
        x, y, z = p.T
        bib = ramp(-0.046, 0.036, z - 0.376 * np.maximum(0, y - 0.594) + 0.018 * noise(p, 0.029))
        coat = Coat(len(p), feather).lay(snow, bib)
        coat.dim(1 + 0.061 * noise(p, 0.039))
        return coat.c, 0.079 + 0.017 * bib, np.stack((x * 1.4, y * 0 - 0.87, z * 0.41 - 0.149), 1)

    groom(h, c, chest, 5500)
    for sign in [-1, 1]:
        x = sign * 0.146
        h.rod((x, 0.011, 0.026), (x, 0.255, 0.016), 0.039, foot, C, 0.054, n=12)
        # Three digits and two cupped interdigital webs.
        for j in range(3):
            a = sign * (j - 1) * 0.49 + sign * 0.126
            h.ball(
                (x + 0.149 * sin(a), 0.041, 0.057 + 0.148 * cos(a)),
                (0.048, 0.036, 0.171),
                foot,
                C,
                Q(Y, a),
                n=11,
                k=6,
            )
            h.ball(
                (x + 0.279 * sin(a), 0.039, 0.062 + 0.281 * cos(a)),
                (0.036, 0.021, 0.073),
                amber,
                C,
                Q(Y, a),
                n=9,
                k=5,
            )
        h.ball((x, 0.038, 0.144), (0.146, 0.028, 0.166), 0xDB561D, C, Q(Y, sign * 0.161), n=13, k=6)
    for j in range(-3, 4):
        vane(
            h,
            (0.032 * j, 0.224, -0.217),
            (0.047 * j, 0.303, -0.47),
            (0.049 * j, 0.377, -0.634 + 0.024 * abs(j)),
            Y,
            0.052,
            navy,
            tip=feather,
        )
    h.finish()
    h = Model("Flipper")
    h.ball((0.012, -0.104, -0.049), (0.082, 0.208, 0.145), navy, "Fur", Q(X, 0.413), n=16, k=10)
    for row in range(3):
        for j in range(8 - row):
            u = j / (7 - row)
            vane(
                h,
                (0.04, -0.011, 0.041 - 0.106 * u),
                (0.139, -0.246 + 0.064 * row, 0.137 - 0.263 * u),
                (
                    0.064 + 0.026 * row,
                    -0.361 - 0.141 * u + 0.109 * row,
                    0.031 - 0.377 * u + 0.059 * row,
                ),
                X,
                0.044 + row * 0.008,
                blend(navy, feather, u),
                tip=smoke if row == 1 else navy,
            )
    h.finish()


def head():
    h = Model("PuffinHead")

    c = Clay((-0.407, -0.291, -0.38), (0.407, 0.396, 0.396), 0.012)
    c.press((0, 0.056, 0), (0.318, 0.274, 0.291))
    c.press((0.151, -0.019, 0.08), (0.159, 0.176, 0.195), both=True, soft=0.072)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        crown = 0.209 - 0.88 * (a - 0.172) ** 2 - 0.057 * ramp(0.088, 0, a)
        cheeks = ramp(-0.021, 0.051, z) * ramp(0.022, -0.009, y - crown + 0.016 * noise(p, 0.017))
        coat = Coat(len(p), feather).lay(snow, cheeks)
        coat.lay(0xD8CFC8, 0.63 * cheeks * ramp(0.126, -0.166, y))
        return (
            coat.c,
            0.021 + 0.022 * ramp(0.214, 0.036, z),
            np.stack((x, y - 0.069, -0.38 + x * 0), 1),
        )

    groom(h, c, mask, 7000)
    for sign in [-1, 1]:
        q = Q(Y, 0.636 * sign)
        o = V((sign * 0.204, 0.077, 0.232))
        h.ball(o, (0.116, 0.114, 0.028), 0xFFEDD1, "Fur", q, n=15, k=8)
        h.ball(
            o + q @ V((sign * 0.006, -0.036, 0.023)),
            (0.073, 0.122, 0.019),
            navy,
            "Fur",
            q @ Q(Z, sign * 0.093),
            n=12,
            k=6,
        )
        h.pipe(o + q @ Z * 0.041, 0.075, 0.011, foot, C, q, n=16, k=5)
        # A short raised brow catches the blue skylight.
        h.tube(
            [
                o + q @ V((sign * (i - 6) * 0.013, 0.116 - 0.038 * ((i - 6) / 6) ** 2, 0.024))
                for i in range(13)
            ],
            0.013,
            feather,
            "Fur",
            n=6,
        )

    # A narrow deep bill with a high forehead plate and three coloured grooves.
    def bill_half(a, z):
        profile = [
            (0.081, 0.02, 0.061),
            (0.136, 0.037, 0.144),
            (0.142, 0.029, 0.14),
            (0.128, 0.009, 0.115),
            (0.117, -0.006, 0.093),
            (0.102, -0.021, 0.082),
            (0.078, -0.043, 0.064),
            (0.053, -0.062, 0.045),
            (0.021, -0.097, 0.022),
        ]
        n = 24
        vs = []
        cs = []
        fs = []
        for j, (w, off, height) in enumerate(profile):
            for i in range(n):
                u = tau * i / n
                f = sin(u)
                vs.append(
                    (w * cos(u), a + off + height * f * (1 if f > 0 else 0.291), z + j * 0.036)
                )
                cs.append([smoke, navy, 0x22445C, amber, foot, bill, amber, bill, 0xB62916][j])
                if j:
                    p = (j - 1) * n + i
                    q = (j - 1) * n + (i + 1) % n
                    fs.append((p, q, q + n, p + n))
        fs.extend([tuple(reversed(range(n))), tuple(range(8 * n, 9 * n))])
        h.part(C, vs, fs, colors=cs, smooth=True)

    bill_half(-0.014, 0.233)
    for j, w in [(2, 0.143), (4, 0.118), (6, 0.081)]:
        arc = [
            (
                w * cos(a),
                0.116 * sin(a) * (w / 0.143) + 0.01 - 0.012 * (j - 2),
                0.236 + j * 0.036 + 0.017 * sin(a),
            )
            for a in (t * tau / 32 for t in range(17))
        ]
        h.tube(arc, 0.005, amber, C, 5)

    for sign in [-1, 1]:
        h.ball(
            (sign * 0.138, 0.034, 0.317),
            (0.012, 0.017, 0.034),
            ink,
            C,
            Q(Y, sign * 0.133),
            n=8,
            k=4,
        )
        h.ball((sign * 0.151, -0.069, 0.259), (0.049, 0.053, 0.033), amber, C, n=12, k=6)
    h.finish()
    h = Model("LowerBill")
    h.ball((0, -0.04, 0.092), (0.116, 0.051, 0.146), foot, C, Q(X, 0.217), n=14, k=7)
    h.ball((0, -0.038, 0.104), (0.096, 0.031, 0.129), 0x5D2B26, C, Q(X, 0.296), n=13, k=6)
    h.finish()
    h = Model("PuffinEye")
    iris(h, (0, 0, 0), 0.0382, 0xAC4727, depth=1, pupil=0.564)
    h.finish()


def outfits():
    h = Model("Oilskin")
    h.turn(
        D,
        (0, 0, 0),
        [
            (0.318, 0),
            (0.328, 0.041),
            (0.311, 0.092),
            (0.297, 0.091),
            (0.301, 0.143),
            (0.273, 0.211),
            (0.213, 0.286),
            (0.131, 0.344),
            (0.061, 0.373),
        ],
        0xD24A25,
        UP,
        n=32,
    )
    for j in range(31):
        a = tau * j / 31
        h.rod(
            (0.318 * cos(a), 0.011, 0.318 * sin(a)),
            (0.311 * cos(a), 0.092, 0.311 * sin(a)),
            0.013,
            0xFFAC3E,
            D,
            n=6,
        )
    h.ball((-0.017, 0.394, 0), (0.092, 0.097, 0.089), cream, "Fur", n=16, k=9)
    h.finish()
    h = Model("Collar")
    h.pipe((0, 0.712, 0.019), 0.259, 0.056, 0x18898C, D, UP, n=27)
    h.pipe((0, 0.736, 0.019), 0.261, 0.041, 0xFFAF31, D, UP, n=27)
    h.ball((-0.141, 0.676, 0.249), (0.079, 0.081, 0.067), 0x189294, D)
    for i in range(2):
        q = Q(Z, -0.41 + 0.534 * i) @ Q(X, -0.227)
        h.box((-0.161 + 0.071 * i, 0.543, 0.301), (0.093, 0.316, 0.039), 0x13898C, D, 0.017, q)
        h.box((-0.201 + 0.131 * i, 0.427, 0.327), (0.093, 0.036, 0.047), white, D, 0.007, q)
    h.finish()


def build():
    body()
    head()
    outfits()
