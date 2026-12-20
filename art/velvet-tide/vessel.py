"""Gilded river barge with a broad deck, cambered sides and exposed paddles."""

from math import pi, tau, sin, cos, atan2
from mathutils import Quaternion as Q, Vector as V
from random import Random
from studio import Model, dims, white, B, I, G, TIM, C, Y, Z, UP
from joinery import P, N, L, marine, teal, claret, wine, baluster, medallion, lamp, scroll

rng = Random(888)


def beam(u):
    taper = max(0, (abs(u) - 0.716) / 0.284)
    return max(0.022, max(0.0, 1 - taper**2.132) ** 0.572)


def hull():
    s = dims["hull"]
    length = s["x"]
    width = s["z"]
    deck = s["deck"]
    h = Model("Barge")

    def section(u, y, side):
        f = min(1, max(0, (deck - y) / 2.02))
        return V(
            (length * u * (1 - 0.091 * f**1.27), y, width * side * beam(u) * (1 - 0.24 * f**1.731))
        )

    stations = 84

    def plank(a, b, color, material=P):
        for side in (-1, 1):
            vs = []
            fs = []
            uv = []
            shade = []
            for i in range(stations + 1):
                u = i * 2 / stations - 1
                for t, offset, d in (
                    (0, -0.024, 0.39),
                    (0.091, 0, 0.94),
                    (0.872, 0, 1.0),
                    (1, -0.017, 0.761),
                ):
                    p = section(u, a + (b - a) * t, side)
                    p.z += offset * side
                    vs.append(p)
                    uv.append((p.x * 0.227, p.y * 2.13))
                    shade.append(d * (0.592 + 0.347 * max(0, p.y) / deck))
                if i:
                    for j in range(3):
                        k = 4 * i + j
                        face = (k - 4, k, k + 1, k - 3)
                        fs.append(face if side > 0 else face[::-1])
            h.part(material, vs, fs, color, uv, shade, True)

    for i in range(9):
        y = -0.429 + i * 0.195
        plank(
            y,
            min(deck - 0.04, y + 0.195),
            [wine, claret, claret, 0x8D2D23, marine, teal, 0x163C40, teal, marine][i],
        )
    for side in (-1, 1):
        for y, w, m, c in (
            (0.133, 0.036, B, 0.715),
            (0.353, 0.073, I, white),
            (0.419, 0.022, G, white),
            (1.062, 0.061, B, white),
            (1.205, 0.072, P, wine),
            (1.312, 0.053, B, white),
        ):
            path = [section(i * 2 / stations - 1, y, side) for i in range(stations + 1)]
            h.tube(path, w, c, m, 7)
        for j in range(25):
            x = (j - 12) * 0.742
            if x < -5.677 and side > 0:
                continue
            t = x / length
            p = section(t, 0.724, side)
            tangent = section(t + 0.001, 0.724, side) - section(t - 0.001, 0.724, side)
            q = Q(Y, (0 if side > 0 else pi) - atan2(tangent.z, tangent.x))
            p += q @ Z * 0.022
            if j % 2 == 0:
                h.ring(p, 0.257, 0.189, 0.078, 0.87, B, q, n=23, lip=0.013)
                h.rod(p + q @ Z * 0.021, p + q @ Z * 0.042, 0.195, white, N if j % 4 else L, n=21)
                h.pipe(p + q @ Z * 0.048, 0.207, 0.014, white, G, q, n=19, k=5)
                for sgn in (-1, 1):
                    h.bolt(p + q @ V((0.227 * sgn, 0, 0.04)), 0.024, G, q)
            else:
                h.box(p, (0.172, 0.586, 0.063), 0.64, TIM, 0.018, q)
                for dy in (-0.21, 0.21):
                    h.bolt(p + q @ V((0, dy, 0.036)), 0.032, B, q)
            h.bolt(section(t, 1.204, side) + q @ Z * 0.081, 0.028, G, q)
    # Sawn boards run fore and aft, cut to the round ends of the ship.
    for k in range(23):
        z = (k - 11) * 0.254
        reach = (0.728 + 0.262 * max(0, 1 - (abs(z) / width) ** 1.748) ** 0.473) * length
        x = -reach
        while reach - x > 0.009:
            b = min(reach, x + 2.99 + rng.random() * 3.208)
            if reach - b < 0.44:
                b = reach
            h.box(
                ((x + b) * 0.5, deck - 0.068, z),
                (b - x - 0.009, 0.136, 0.246),
                rng.uniform(0.611, 0.969),
                TIM,
                0.011,
            )
            if abs(z) > 1.9:
                for u in (x + 0.066, b - 0.066):
                    h.bolt((u, deck, z), 0.015, I, UP)
            x = b
    for sign in (-1, 1):
        for k in range(5):
            z = -2.536 + k * 1.166
            if sign < 0 and k > 2:
                continue
            if k == 0 or k == 4:
                continue
            h.box((sign * 9.816, 0.793, z * 0.128), (0.241, 0.946, 0.179), 0.87, TIM, 0.019)
        for a in (-1, 1):
            x = sign * 9.384
            z = a * 1.353
            h.rod((x, 1.383, z), (x, 1.85, z), 0.105, white, I, n=12)
            h.pipe((x, 1.804, z), 0.104, 0.043, white, B, UP, n=14, k=5)
            if a < 0:
                lamp(h, (x, 1.86, z), 0.873)
    for a, b in [
        ((-9.371, 1.48, -1.531), (-7.715, 1.48, -2.846)),
        ((9.371, 1.48, 1.501), (7.671, 1.48, 2.856)),
        ((-9.371, 1.48, 1.421), (-8.154, 1.48, 2.754)),
    ]:
        baluster(h, a, b, 6)
    # Fixed iron piles and rope fenders keep the house steady in the shallows.
    for x, z in ((-8.732, -2.799), (8.924, -2.745), (-9.481, 2.396), (9.193, 2.694)):
        h.rod((x, -1.02, z), (x, 2.812, z), 0.139, 0.669, TIM, 0.128, n=13)
        h.rod((x, 2.743, z), (x, 2.856, z), 0.154, white, B, n=12)
        for k in range(4):
            h.pipe((x, 0.763 + k * 0.082, z), 0.151, 0.043, 0xB47643, C, UP, n=14, k=5)
        target = V((x * 0.89, 1.48, z * 0.857))
        for j in range(2):
            p = V((x, 1.207 + 0.08 * j, z))
            scroll(
                h,
                [p, p + V((-0.083, 0.036, 0.052)), target + V((0.136, -0.288, 0)), target],
                0.033,
                0xCB9662,
                C,
                n=8,
            )
    h.finish()


def apron():
    h = Model("Apron")
    z = 2.709
    for i in range(9):
        zz = 1.433 + i * 0.246
        h.box((0, 1.914, zz), (11.744 - 0.119 * (i / 9) ** 3, 0.182, 0.238), 0.81, TIM, 0.014)
    h.box((0, 1.657, z), (11.681, 0.431, 1.831), teal, P, 0.03)
    for y, m in ((1.498, B), (1.772, G), (1.894, B), (1.98, G)):
        h.box((0, y, 3.659), (11.691, 0.047, 0.084), white, m, 0.009)
    for j in range(23):
        x = (j - 11) * 0.491
        h.box((x, 1.633, 3.641), (0.427, 0.198, 0.044), wine, P, 0.02)
        h.ball((x, 1.64, 3.682), (0.047, 0.046, 0.032), white, L, n=8, k=5)
        if j != 22:
            h.box((x + 0.246, 1.654, 3.662), (0.027, 0.247, 0.027), white, B)
    for s in (-1, 1):
        for j in range(7):
            x = (0.419 + j * 0.618) * s
            h.turn(B, (x, 2.005, 3.473), [(0.107, 0), (0.138, 0.046), (0.103, 0.105)], rot=UP, n=16)
            h.ball((x, 2.127, 3.471), (0.058, 0.079, 0.058), white, L, n=10, k=5)
        lamp(h, (s * 5.566, 2.017, 3.253), 1.332)
    h.finish()


def wheel():
    spec = dims["drum"]
    r = spec["radius"]
    wid = spec["depth"] * 0.5
    h = Model("Paddle", spec["at"])
    h.rod((0, 0, -wid), (0, 0, wid + 0.09), 0.279, white, B, n=28)
    for sign in (-1, 1):
        z = sign * (wid - 0.101)
        for t, m, width in ((0.49, I, 0.097), (1.31, B, 0.064), (1.585, P, 0.113), (1.634, G, 0.022)):
            h.ring(
                (0, 0, z),
                t,
                t - width,
                0.112 if m != G else 0.092,
                claret if m == P else white,
                m,
                n=50,
                lip=0.011,
            )
        for j in range(16):
            a = j * tau / 16
            c = cos(a)
            s = sin(a)
            q = Q(Z, a)
            h.box((c * 0.91, s * 0.91, z), (1.321, 0.097, 0.094), claret, P, 0.018, q)
            h.rod(
                (0.387 * c, 0.387 * s, z + 0.046),
                (1.604 * c, 1.604 * s, z + 0.046),
                0.016,
                white,
                G,
                n=6,
            )
            h.bolt((c * 1.525, s * 1.525, z + 0.057), 0.041, B)
            if sign > 0:
                h.box(
                    (c * (r - 0.206), s * (r - 0.206), 0),
                    (0.423, 0.111, spec["depth"] - 0.307),
                    0.81,
                    TIM,
                    0.012,
                    q,
                )
                h.box(
                    (c * (r - 0.011), s * (r - 0.011), 0),
                    (0.021, 0.114, spec["depth"] - 0.295),
                    claret,
                    P,
                    0.007,
                    q,
                )
                for k in (-1, 1):
                    h.box(
                        (c * (r - 0.205), s * (r - 0.205), 0.295 * k),
                        (0.416, 0.137, 0.046),
                        white,
                        B,
                        0.007,
                        q,
                    )
    medallion(h, (0, 0, wid + 0.074), 0.427)
    h.finish()
    fixed = Model("Drive", spec["at"])
    fixed.rod((0, 0, -1.53), (0, 0, -wid - 0.047), 0.497, white, I, n=24)
    fixed.rod((0, 0, -1.246), (0, 0, -wid - 0.004), 0.173, white, B, n=20)
    fixed.finish()


def build():
    hull()
    apron()
    wheel()
