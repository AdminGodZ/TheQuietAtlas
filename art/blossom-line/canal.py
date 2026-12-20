"""Wherry, mill race and pier. Hull offsets and paddles also drive the simulation."""

from math import pi, tau, sin, cos
from studio import Model, V, Q, X, Y, Z, UP, white, dims, rng, TIM, B, G, C, I, D
from coach import green, E, red, pearl, petal
from depot import lamp


def skiff():
    h = Model("Ferry")
    rows = dims["ferry"]["sections"]

    # The cross sections are shared by the displacement quadrature and
    # the local void in the lake shader. Lay a skin on each side of the ribs.
    def point(i, t, delta=0):
        z, w, keel, rim = rows[i]
        return V((w * t, keel + (rim - keel) * abs(t) ** 2.18 + delta, z))

    n = 19
    for j in range(n):
        vs = []
        uv = []
        fs = []
        colors = []
        for i in range(len(rows)):
            for f in [j / n, (j + 1) / n]:
                t = f * 2 - 1
                q = point(i, t)
                uv.append((q.z * 0.531 + rng.uniform(-0.016, 0.016), q.y * 0.731 + j * 0.141))
                vs.append(q)
                colors.append(1.0)
                vs.append(point(i, t, 0.034))
                colors.append(0.841)
                uv.append((q.z * 0.53, j * 0.18 + q.y))
            if i:
                k = i * 4
                fs.extend([(k - 4, k - 2, k + 2, k), (k - 3, k + 1, k + 3, k - 1)])
                if j == 0:
                    fs.append((k - 4, k, k + 1, k - 3))
                if j == n - 1:
                    fs.append((k - 2, k - 1, k + 3, k + 2))
        h.part(
            TIM if 2 < j < n - 3 else E,
            vs,
            fs,
            0.759 + 0.227 * rng.random() if 2 < j < n - 3 else green,
            uv,
            colors,
        )
    for d in [-1, 1]:
        h.tube([point(i, d, 0.029) for i in range(len(rows))], 0.041, 0.83, TIM, n=9)
        h.tube([point(i, d * 0.974, 0.073) for i in range(len(rows))], 0.011, white, G, n=6)
        for j in [0.823, 0.916]:
            h.tube([point(i, d * j, -0.017) for i in range(len(rows))], 0.014, white, B, n=6)
        for z in [-1.76, 1.76]:
            h.rod((0.017 * d, 0.086, z), (0.016 * d, 0.516, z), 0.046, 0.577, TIM, n=8)
            h.ball((0.017 * d, 0.502, z), (0.054, 0.064, 0.055), white, B, n=9, k=6)
    for i in range(2, len(rows) - 2, 2):
        h.tube([point(i, j * 0.11, 0.052) for j in range(-9, 10)], 0.021, 0.599, TIM, n=7)
    for i in range(-2, 3):
        h.box((i * 0.103, 0.012, 0), (0.101, 0.047, 1.886), 0.983, TIM, 0.005)
    for z in [-1.179, -0.253, 0.817]:
        w = 0.56 if z < -1 else 0.83
        h.box((0, 0.196, z), (w, 0.063, 0.217), 1.0, TIM, 0.008)
        for d in [-1, 1]:
            h.bolt((w * d * 0.421, 0.229, z), 0.019, G, UP)
            h.box((w * d * 0.331, 0.093, z), (0.056, 0.166, 0.092), 0.647, TIM, 0.008)
    for anchor in dims["lines"]:
        x, y, z = anchor["hook"]
        h.rod((x - 0.073, y - 0.073, z), (x + 0.062, y - 0.073, z), 0.026, white, B)
        h.ring((x, y - 0.027, z), 0.061, 0.039, 0.03, white, B, n=18, lip=0.006)
    # Oars stowed inside the gunwales, and two parcels carried upriver.
    for d in [-1, 1]:
        h.rod((d * 0.232, 0.241, -1.279), (d * 0.279, 0.261, 0.641), 0.021, 0.778, TIM, n=9)
        h.box((d * 0.278, 0.263, 0.815), (0.111, 0.033, 0.386), red, E, 0.014)
        h.box((d * 0.278, 0.281, 0.927), (0.115, 0.015, 0.047), white, B, 0.004)
        h.box(
            (0.059 * d, 0.103, 0.286 + d * 0.114),
            (0.263, 0.165, 0.193),
            red if d > 0 else green,
            E,
            0.017,
        )
        h.box((0.059 * d, 0.191, 0.286 + d * 0.114), (0.031, 0.022, 0.19), pearl, D, 0.006)
    h.finish()
    h = Model("FlowerBasket")
    h.turn(
        TIM,
        (0, 0, 0),
        [(0.146, 0), (0.209, 0.183), (0.176, 0.188), (0.132, 0.012)],
        0.99,
        UP,
        n=23,
        close=True,
    )
    for j in range(5):
        h.pipe((0, 0.031 + j * 0.039, 0), 0.158 + j * 0.012, 0.014, 1.0, TIM, UP, n=20, k=4)
    for i in range(21):
        a = tau * i / 7 + 0.12 * i
        x = 0.157 * (i / 21) ** 0.5 * cos(a)
        z = 0.157 * (i / 21) ** 0.5 * sin(a)
        y = 0.181 + rng.uniform(0.082, 0.299)
        h.rod((0, 0.066, 0), (x, y, z), 0.005, 0x3C572D, C, n=5)
        h.ball((x * 0.8, y - 0.079, z * 0.817), (0.073, 0.02, 0.023), 0x578532, D, Q(Z, x * 4), 9, 4)
        petal(
            h,
            (x, y, z),
            rng.uniform(0.033, 0.068),
            Q(Y, a) @ Q(X, -1.171),
            rng.choice([0xE27E83, 0xF8DBBC, 0xFFF5CD, 0xF49E74]),
            D,
        )
    h.finish()
    h = Model("BoatLantern")
    h.rod((0, 0.192, -1.178), (0, 1.109, -1.178), 0.027, green, E)
    h.rod((0, 1.086, -1.219), (0, 1.086, -0.768), 0.018, white, B)
    h.rod((0, 0.79, -1.178), (0, 1.078, -0.831), 0.014, white, B)
    lamp(h, 0, 1.097, -0.83, 0.126)
    h.finish()


def cleats():
    h = Model("FerryDock")
    x, y, z = dims["trestle"]["at"]
    for i in range(19):
        h.box((x + (i - 9) * 0.195, y, z), (0.192, 0.11, 0.814), rng.uniform(0.756, 1.0), TIM, 0.006)
    for d in [-1, 1]:
        h.box((x, 0.302, z + d * 0.321), (3.706, 0.132, 0.159), 0.406, TIM, 0.011)
    for anchor in dims["lines"]:
        u, v, w = anchor["pin"]
        h.rod((u, -0.2, w - 0.104), (u, 0.703, w - 0.104), 0.088, 0.556, TIM, n=11)
        for a in [0.199, 0.504, 0.673]:
            h.pipe((u, a, w - 0.104), 0.091, 0.016, white, B, UP, n=14)
        h.bolt((u, v, w - 0.009), 0.021, B)
    for u in [x - 1.731, x + 1.726]:
        h.rod((u, -0.223, z), (u, 0.589, z), 0.123, 0.503, TIM, n=12)
        h.pipe((u, 0.533, z), 0.128, 0.021, white, B, UP, n=17)
    for i in range(7):
        h.box(
            (x - 0.419, 0.492 + 0.121 * i, 5.089 - i * 0.243),
            (1.026, 0.113, 0.227),
            rng.uniform(0.603, 0.916),
            TIM,
            0.014,
        )
    for u in [x - 0.851, x + 0.034]:
        h.beam((u, 0.364, 5.176), (u, 1.142, 3.432), 0.142, 0.114, 0.56, TIM)
        h.beam((u, 0.966, 5.172), (u, 1.801, 3.459), 0.073, 0.091, green, E)
        for j in range(4):
            h.rod(
                (u, 0.392 + j * 0.231, 5.016 - 0.483 * j),
                (u, 1.042 + j * 0.234, 5.016 - 0.483 * j),
                0.028,
                white,
                B,
                n=8,
            )
    h.finish()


def wheel():
    s = dims["axle"]
    h = Model("Waterwheel")
    for d in [-1, 1]:
        z = d * 0.356
        for radius in [1.079, 1.326]:
            h.ring((0, 0, z), radius, radius - 0.127, 0.076, 0.716, TIM, n=66, lip=0.016)
            h.pipe((0, 0, z + d * 0.043), radius - 0.061, 0.017, white, B, n=64)
        for i in range(s["count"]):
            t = tau * (i + 0.5) / s["count"]
            q = Q(Z, t)
            h.beam(q @ V((0, 0.181, z)), q @ V((0, 1.279, z)), 0.079, 0.094, green, E, 0.01)
            for r in [0.233, 0.994, 1.264]:
                p = q @ V((0, r, z + d * 0.057))
                h.bolt(p, 0.033, G, Q(Y, 0 if d > 0 else pi))
        h.ring((0, 0, z), 0.321, 0.103, 0.141, white, B, n=32, lip=0.017)
        h.pipe((0, 0, z + 0.066 * d), 0.261, 0.029, green, E, n=26)
    for i in range(s["count"]):
        t = tau * (i + 0.5) / s["count"]
        q = Q(Z, t)
        h.box(
            q @ Y * s["center"],
            (s["thickness"], s["length"], s["span"]),
            rng.uniform(0.562, 1.028),
            TIM,
            0.008,
            q,
        )
        h.box(q @ Y * (s["radius"] - 0.033), (0.071, 0.042, 0.619), white, B, 0.006, q)
        h.rod(q @ V((0, 1.232, -0.374)), q @ V((0, 1.232, 0.374)), 0.019, white, I, n=8)
    h.rod((0, 0, -0.496), (0, 0, 0.416), 0.109, white, I, n=24)
    h.bolt((0, 0, -0.496), 0.084, G, Q(Y, pi))
    h.finish()


def build():
    skiff()
    cleats()
    wheel()
    millhouse()
    promenade()


def millhouse():
    x, y, z = dims["axle"]["at"]
    h = Model("Canal")
    # A timber frame over the upstream spring. Keep the wet rim clear of
    # its beam ends and clear a passage along the right side of the wheel.
    for dx in [-1.747, 1.747]:
        for dz in [1.216, 2.31]:
            h.box((x + dx, 1.816, z + dz), (0.241, 4.121, 0.248), 0.689, TIM, d=0.02)
            for k in range(5):
                h.box((x + dx, 0.246 + k * 0.829, z + dz), (0.268, 0.072, 0.261), green, E, 0.004)
                h.bolt((x + dx, 0.246 + k * 0.829, z + dz - 0.131), 0.028, G, Q(Y, pi))
    for j in range(23):
        u = x + (j - 11) * 0.152
        h.box((u, 1.811, z + 1.281), (0.149, 3.316, 0.127), rng.uniform(0.356, 0.72), TIM, 0.009)
    for height in [0.542, 1.243, 2.329, 3.327]:
        h.box((x, height, z + 0.967), (3.889, 0.189, 0.196), 0.684, TIM, 0.015)
    for d in [-1, 1]:
        h.beam((x, y, z + 0.821), (x + 1.765 * d, 2.926, z + 0.824), 0.181, 0.187, 0.421, TIM)
        h.box((x + 1.804 * d, y, z + 0.417), (0.237, 2.838, 0.891), 0.64, TIM, 0.016)
    h.rod((x, y, z + 0.428), (x, y, z + 1.165), 0.103, white, I, n=16)
    h.ring((x, y, z + 0.638), 0.194, 0.118, 0.198, white, B, n=24)
    h.box((x, y, z + 0.863), (0.534, 0.677, 0.207), green, E, 0.017)
    # Fill the gable, with a vent and a hand-forged blossom medallion.
    for j in range(-12, 13):
        u = 0.146 * j
        height = 4.426 - 0.414 * abs(u) + 0.038 * u * u
        h.box(
            (x + u, (height + 3.21) / 2, z + 0.891),
            (0.142, height - 3.21, 0.103),
            rng.uniform(0.609, 0.924),
            TIM,
            d=0.007,
        )
    h.box((x, 3.496, z + 0.774), (3.886, 0.172, 0.167), green, E, d=0.017)
    for j in range(-9, 10):
        h.bolt((x + j * 0.194, 3.48, z + 0.686), 0.018, B, Q(Y, pi))
    for d in [-1, 1]:
        h.beam(
            (x + d * 1.774, 3.207, z + 0.723),
            (x + d * 1.03, 3.518, z + 0.723),
            0.102,
            0.082,
            0.438,
            TIM,
        )
        h.beam(
            (x + d * 1.884, 3.666, z + 0.776), (x, 4.412, z + 0.776), 0.192, 0.104, 0.541, TIM, 0.022
        )
        h.beam((x + d * 1.887, 3.63, z + 0.697), (x, 4.372, z + 0.697), 0.021, 0.02, white, G)
        for k in range(7):
            u = d * (0.355 + k * 0.131)
            h.box(
                (x + u, 3.834 - 0.119 * k / 7, z + 0.837),
                (0.058, 0.311 - k * 0.026, 0.036),
                green,
                E,
                0.006,
            )
    h.rod((x, 3.884, z + 0.86), (x, 3.884, z + 0.729), 0.317, green, E, n=33)
    h.pipe((x, 3.884, z + 0.724), 0.294, 0.027, white, B, n=36)
    petal(h, (x, 3.884, z + 0.693), 0.221, Q(Y, pi))
    for d in [-1, 1]:
        for j in range(14):
            u = z + 0.55 + 0.196 * j
            h.tube(
                [
                    (x + d * (i * 0.218), 4.653 - 0.416 * i * 0.218 + 0.033 * (i * 0.218) ** 2, u)
                    for i in range(11)
                ],
                0.034,
                white,
                "Copper",
                n=7,
            )
        for i in [1, 2]:
            h.rod(
                (x + d * 1.637, 0.019, z + i * 1.051),
                (x + d * 1.637, 3.692, z + i * 1.051),
                0.111,
                white,
                "Copper",
                n=11,
            )
    # Elevated headrace, a lined wooden flume diverted from the upper spring.
    wx = x + 0.711
    for d in [-1, 1]:
        h.box((wx + d * 0.244, 3.196, z + 1.639), (0.074, 0.329, 2.937), 0.74, TIM, 0.01)
    h.box((wx, 3.037, z + 1.631), (0.521, 0.104, 2.91), 0.615, TIM, 0.009)
    for dz in [0.261, 0.844, 1.466, 2.193]:
        h.box((wx, 2.956, z + dz), (0.674, 0.081, 0.123), green, E, 0.012)
        for d in [-1, 1]:
            h.box((wx + d * 0.291, 3.129, z + dz), (0.053, 0.407, 0.119), white, B, 0.006)
    for d in [-1, 1]:
        for i in range(10):
            dx = d * (i + 0.5) * 0.224
            ytop = 4.513 - 0.416 * abs(dx) + 0.033 * dx**2
            q = Q(Z, -d * (0.4 - 0.061 * abs(dx)))
            h.box((x + dx, ytop, z + 1.613), (0.262, 0.166, 2.491), 0.677, TIM, 0.008, q)
            h.box((x + dx, ytop + 0.11, z + 1.613), (0.265, 0.086, 2.543), white, "Copper", 0.012, q)
            h.box((x + dx, ytop + 0.036, z + 0.343), (0.266, 0.162, 0.124), green, E, 0.01, q)
        lamp(h, x + d * 1.838, 3.633, z + 0.572, 0.186)
    h.rod((x, 4.691, z + 0.31), (x, 4.691, z + 2.881), 0.097, white, B, n=19)
    # The rear channel and fern walk can be reached from the station.
    for i in range(28):
        u = -2.853 + i * 0.252
        h.box(
            (u, 2.546 + 0.146 * sin(i * pi / 27), -6.373),
            (0.249, 0.124, 1.241),
            rng.uniform(0.694, 0.944),
            TIM,
            0.009,
        )
        for d in [-1, 1]:
            z0 = -6.373 + d * 0.528
            if i % 3 == 0:
                h.box((u, 1.513, z0), (0.116, 3.513, 0.116), 0.562, TIM, 0.013)
                h.ball((u, 3.326, z0), (0.086, 0.094, 0.09), white, B, n=8, k=6)
    for d in [-1, 1]:
        z0 = -6.373 + d * 0.528
        h.box((0.512, 2.433, z0), (7.146, 0.187, 0.143), green, E, 0.009)
        h.box((0.512, 3.159, z0), (7.043, 0.083, 0.086), 0.89, TIM, 0.008)
        h.box((0.512, 2.988, z0), (7.048, 0.039, 0.044), white, B, 0.003)
        for i in range(3):
            lamp(h, -2.141 + i * 2.276, 3.022, z0 + d * 0.196, 0.122)
    for i in range(9):
        h.box(
            (4.584, 2.667 + i * 0.116, -6.974 + i * 0.238), (1.142, 0.146, 0.254), 0.737, TIM, 0.008
        )
    h.finish()


def promenade():
    h = Model("Shed")
    # A glazed turbine inspection gallery facing the upper reach.
    for i in range(4):
        x = -6.082 + 0.599 * i
        h.box((x, 2.805, -6.073), (0.512, 0.672, 0.071), white, "Shade", 0.009)
        for j in [-1, 0, 1]:
            h.box((x + j * 0.149, 2.805, -6.118), (0.027, 0.693, 0.034), 0.437, TIM, 0)
        h.box((x, 2.853, -6.144), (0.569, 0.042, 0.061), 0.43, TIM, 0)
    for x in [-6.816, -3.107]:
        h.rod((x, 0.112, -5.718), (x, 3.913, -5.718), 0.11, white, "Copper", n=10)
        for z in [-5.782, -4.89]:
            h.beam((x, 0.207, z), (x + 0.32, 1.321, z), 0.143, 0.126, 0.637, TIM)
    h.finish()
