"""The bell keepers, in storm coats and oilskin."""

from math import sin, cos, tau
from studio import V, X, Y, Z, Q, Model, white, UP, C, D
from wild import coat, blend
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

    def chest(p, i, t):
        return blend(feather, snow, 12 * (cos(t) - 0.027 - 0.44 * max(0, p.y - 0.652)))

    coat(
        h,
        [
            (0.141, 0.119, -0.031, 0.174, 0.144),
            (0.167, 0.222, -0.033, 0.243, 0.277),
            (0.241, 0.283, -0.061, 0.321, 0.341),
            (0.374, 0.309, -0.066, 0.387, 0.341),
            (0.543, 0.297, -0.018, 0.334, 0.351),
            (0.697, 0.243, 0.024, 0.273, 0.262),
            (0.798, 0.214, 0.041, 0.213, 0.202),
            (0.913, 0.187, 0.072, 0.171, 0.172),
        ],
        chest,
        2826,
        0.021,
        48,
    )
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
    for j in range(7):
        a = (j - 3) * 0.119
        h.ball(
            (0.227 * sin(a), 0.288, -0.414),
            (0.094, 0.032, 0.227),
            feather,
            "Fur",
            Q(Y, a) @ Q(X, 0.342),
            n=9,
            k=5,
        )
    h.finish()
    h = Model("Flipper")
    h.ball((0.013, -0.119, -0.054), (0.086, 0.244, 0.127), navy, "Fur", Q(X, 0.421), n=13, k=8)
    for j in range(7):
        v = j / 6
        h.ball(
            (0.037, -0.147 - 0.106 * v, 0.029 - 0.162 * v),
            (0.044, 0.256 - 0.061 * v, 0.064),
            blend(navy, feather, v),
            "Fur",
            Q(X, 0.78 - 0.373 * v),
            n=12,
            k=5,
        )
        h.ball(
            (0.067, -0.129 - 0.102 * v, 0.063 - 0.156 * v),
            (0.029, 0.083, 0.039),
            blend(smoke, navy, v),
            "Fur",
            Q(X, 0.618),
            n=9,
            k=4,
        )
    h.finish()


def head():
    h = Model("PuffinHead")

    def mask(p, k, t):
        x = abs(p.x)
        crown = 0.204 - 0.641 * (x - 0.172) ** 2 - 0.073 * max(0, 1 - 12 * x)
        return blend(feather, snow, min(9 * (cos(t) + 0.129), 33 * (crown - p.y), 34 * (p.y + 0.18)))

    coat(
        h,
        [
            (-0.219, 0.137, 0, 0.173, 0.184),
            (-0.148, 0.246, 0, 0.226, 0.216),
            (-0.082, 0.303, 0, 0.273, 0.269),
            (0.013, 0.322, 0, 0.317, 0.296),
            (0.094, 0.321, 0, 0.293, 0.304),
            (0.147, 0.307, 0, 0.273, 0.288),
            (0.191, 0.281, 0, 0.251, 0.277),
            (0.232, 0.251, 0, 0.226, 0.233),
            (0.281, 0.193, 0, 0.166, 0.157),
            (0.316, 0.123, 0, 0.092, 0.103),
            (0.337, 0.048, 0, 0.03, 0.043),
        ],
        mask,
        2837,
        0.017,
        54,
    )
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
                vs.append((w * cos(u), a + off + height * f * (1 if f > 0 else 0.291), z + j * 0.036))
                cs.append([smoke, navy, 0x22445C, amber, foot, bill, amber, bill, 0xB62916][j])
                if j:
                    p = (j - 1) * n + i
                    q = (j - 1) * n + (i + 1) % n
                    fs.append((p, q, q + n, p + n))
        fs.extend([tuple(reversed(range(n))), tuple(range(8 * n, 9 * n))])
        h.part(C, vs, fs, colors=cs, smooth=True)

    bill_half(-0.014, 0.233)
    for sign in [-1, 1]:
        h.ball(
            (sign * 0.138, 0.034, 0.317), (0.012, 0.017, 0.034), ink, C, Q(Y, sign * 0.133), n=8, k=4
        )
        h.ball((sign * 0.151, -0.069, 0.259), (0.049, 0.053, 0.033), amber, C, n=12, k=6)
    h.finish()
    h = Model("LowerBill")
    h.ball((0, -0.04, 0.092), (0.116, 0.051, 0.146), foot, C, Q(X, 0.217), n=14, k=7)
    h.ball((0, -0.038, 0.104), (0.096, 0.031, 0.129), 0x5D2B26, C, Q(X, 0.296), n=13, k=6)
    h.finish()
    h = Model("PuffinEye")
    h.ball((0, 0, 0.014), (0.068, 0.079, 0.044), white, "Onyx", n=15, k=9)
    h.ball((-0.021, 0.029, 0.053), (0.018, 0.019, 0.012), white, "Wick", n=9, k=5)
    h.ball((0.022, 0.001, 0.056), (0.009, 0.009, 0.006), snow, C, n=8, k=4)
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
