"""The hydrographer's bay. Recessed desk, tide book and star globe."""

from math import pi, tau, sin, cos
from random import Random
from studio import V, Y, Z, Q, Model, white, UP, dims, TIM, B, C, D, G, polar
from nautilus import cream, green, red, ink, blue, jade, A, E
from ornament import lantern, roundel, steps, boardwalk

r = Random(577)
gilt = "OrganGold"
claret = 0x773431


def bay():
    s = dims["study"]
    h = Model("Bay", s["at"])
    w = s["width"]
    d = s["depth"]
    for j in range(29):
        x = (j - 14) * 0.159
        h.box((x, 0.034, 0), (0.151, 0.087, d + 0.193), r.uniform(0.524, 0.772), TIM, 0.008)
    for y, t, c, m in [
        (-0.103, 0.161, green, E),
        (-0.293, 0.133, white, B),
        (-0.487, 0.284, 0.716, TIM),
    ]:
        h.box((0, y, 0), (w + 0.221, t, d + 0.186), c, m, 0.026)
    h.box((0, 1.513, -0.891), (w, 3.22, 0.187), blue, E, 0.026)
    for j in range(20):
        x = (j - 9.5) * 0.222
        h.box((x, 1.506, -0.786), (0.222, 2.997, 0.047), 0x195159 if j % 2 else 0x204F4E, D, 0.004)
        h.rod((x - 0.101, 0.063, -0.741), (x - 0.101, 2.969, -0.741), 0.009, 0xBC9E57, C, n=6)
    for sign in [-1, 1]:
        x = sign * 2.221
        h.box((x, 1.548, 0.133), (0.132, 3.082, d - 0.168), 0.437, TIM, 0.018)
        roundel(
            h,
            (x - sign * 0.091, 1.816, -0.011),
            0.686,
            Q(Y, -sign * pi / 2),
            spokes=4,
            lit="BlueGlass",
            depth=0.12,
        )
        for z in [-0.783, 1.076]:
            h.turn(
                B,
                (x, 0, z),
                [
                    (0.154, 0.056),
                    (0.114, 0.192),
                    (0.132, 0.291),
                    (0.094, 0.356),
                    (0.085, 2.613),
                    (0.146, 2.683),
                    (0.123, 2.872),
                    (0.164, 3.033),
                ],
                white,
                UP,
                n=13,
            )
    h.box((0, 0.088, 0.076), (3.043, 0.022, 1.863), claret, D, 0.007)
    for x in [-1.443, 1.443]:
        h.box((x, 0.101, 0.076), (0.049, 0.013, 1.723), 0xEDB764, D, 0.003)
    for z in [-0.76, 0.893]:
        h.box((0, 0.101, z), (2.891, 0.013, 0.048), 0xEDB764, D, 0.003)
    h.finish()
    h = Model("LanternBay", s["at"])
    h.box((0, 1.492, 1.116), (4.456, 2.969, 0.121), ink, E, 0.038)
    for i in [-1, 0, 1]:
        x = i * 1.438
        y = 0.414 if i else 0.121
        q = 1.834
        # Arched glass, lead mullions and a fan of illuminated sectors.
        h.box(
            (x, (q + y) / 2, 1.184),
            (1.114, q - y, 0.071),
            green if i == 0 else white,
            E if i == 0 else "Pearl",
            0.019,
        )
        h.rod((x, q, 1.167), (x, q, 1.231), 0.554, white, "Pearl", n=36)
        for dx in [-0.581, 0.581]:
            h.rod((x + dx, 0.165, 1.261), (x + dx, q, 1.261), 0.081, white, A, n=13)
            h.rod((x + dx, 0.064, 1.261), (x + dx, 0.344, 1.261), 0.137, white, B, n=11)
        for radius, thick, m in [(0.553, 0.066, A), (0.624, 0.026, G)]:
            h.pipe((x, q, 1.261), radius, thick, white, m, n=27, sweep=pi)
        for j in range(9):
            a = pi * j / 8
            h.rod((x, q, 1.276), (x + 0.54 * cos(a), q + 0.54 * sin(a), 1.276), 0.022, white, B, n=6)
        for dx in [-0.231, 0.231]:
            h.rod((x + dx, y, 1.241), (x + dx, q, 1.241), 0.023, white, B, n=8)
        if i:
            for j in range(3):
                h.box((x, y + 0.466 * j, 1.241), (1.116, 0.037, 0.037), green, E, 0.004)
            h.box((x, y - 0.064, 1.248), (1.396, 0.122, 0.321), white, A, 0.018)
            h.box((x, 2.542, 1.216), (1.226, 0.081, 0.142), white, B, 0.021)
        else:
            h.box((0, 0.596, 1.235), (0.948, 0.724, 0.083), ink, E, 0.023)
            roundel(h, (0, 1.316, 1.284), 0.311, spokes=3, depth=0.103)
            h.ball((-0.362, 0.894, 1.347), (0.083, 0.091, 0.072), white, G, n=13, k=8)
    for x in [-2.212, -0.728, 0.728, 2.212]:
        h.beam((x, 2.637, 1.206), (x, 2.637, 1.638), 0.064, 0.069, white, B)
        lantern(h, (x, 2.168, 1.617), 0.241)
    h.finish()
    h = Model("BayRoof", s["at"])
    h.box((0, 2.884, 0.106), (4.89, 0.244, 2.86), white, A, 0.051)
    for sign in [-1, 1]:
        x = sign * 1.733
        h.box((x, 3.057, 0.136), (1.344, 0.166, 2.473), 0.76, TIM, 0.067)
        for j in range(9):
            xx = sign * (1.016 + 0.157 * j)
            h.rod(
                (xx, 3.852 - 0.091 * j, -0.958), (xx, 3.852 - 0.091 * j, 1.321), 0.127, white, A, n=12
            )
        h.rod((x * 0.99, 3.202, -0.573), (x * 0.99, 3.881, -0.573), 0.163, white, B, n=16)
        h.rod((x * 0.99, 3.881, -0.573), (x * 0.99, 4.129, -0.573), 0.231, white, A, 0.084, n=12)
    h.turn(
        A,
        (0, 2.981, 0),
        [
            (1.441, 0),
            (1.439, 0.153),
            (1.276, 0.182),
            (1.101, 0.573),
            (0.841, 1.014),
            (0.537, 1.237),
            (0.227, 1.336),
            (0.069, 1.391),
        ],
        white,
        UP,
        n=43,
    )
    for j in range(21):
        a = tau * j / 21
        path = [
            (w * cos(a), 2.981 + y, w * sin(a))
            for w, y in [
                (1.467, 0.036),
                (1.454, 0.151),
                (1.293, 0.186),
                (1.123, 0.573),
                (0.862, 1.014),
                (0.551, 1.237),
                (0.227, 1.354),
            ]
        ]
        h.tube(path, 0.023, white, B, n=6)
    h.pipe((0, 3.118, 0), 1.469, 0.033, white, G, UP, n=49)
    h.rod((0, 4.178, 0), (0, 4.541, 0), 0.091, white, B, n=16)
    h.ball((0, 4.397, 0), (0.141, 0.143, 0.142), white, G, n=13, k=6)
    h.finish()
    h = Model("Vane")
    h.rod((-0.717, 0, 0), (0.681, 0, 0), 0.029, white, G, n=9)
    h.rod((0.621, 0, 0), (0.856, 0, 0), 0.096, white, B, 0.009, n=11)
    h.ball((-0.561, 0.057, 0), (0.312, 0.117, 0.074), jade, E, Q(Z, -0.217))
    for sign in [1, -1]:
        h.ball((-0.83, 0.094 + sign * 0.069, 0), (0.123, 0.044, 0.034), white, G, Q(Z, -sign * 0.704))
    h.ball((-0.383, 0.064, 0.061), (0.019, 0.02, 0.021), white, "Pearl")
    h.finish()
    h = Model("Causeway")
    h.box((-3.653, 1.778, 5.014), (4.943, 0.209, 0.784), 0.779, TIM, 0.044)
    steps(h, (-4.083, 1.883, 5.391), (-5.391, 0.963, 6.222), 0.959, 6)
    boardwalk(
        h,
        [(-1.18, 1.794, 4.435), (-0.463, 1.759, 3.851), (0.354, 1.611, 3.633), (2.791, 1.077, 4.039)],
        0.896,
        16,
        True,
        green,
    )
    # A stone apron at the end of the steps, just above high tide. It only
    # widens away from the amber shell.
    for i in range(8):
        h.box(
            (-5.631 - 0.106 * i, 0.767 - 0.286 * i, 6.308),
            (1.811 + i * 0.213, 0.312, 1.287 + 0.171 * i),
            0x566779,
            "Basalt",
            0.079,
        )
    for x in [-5.689, -2.211, -1.531]:
        h.rod((x, 0.439, 5.197), (x, 2.156, 5.197), 0.056, white, B, n=13)
        lantern(h, (x, 2.48, 5.197), 0.238)
    h.finish()


def desk():
    s = dims["study"]
    h = Model("Salon", s["at"])
    # A passage chart with a brass quadrant, chart pins and cross-staff.
    h.box((-0.741, 1.981, -0.652), (2.251, 1.303, 0.083), 0.716, TIM, 0.023)
    h.box((-0.741, 1.981, -0.604), (2.089, 1.161, 0.026), cream, D, 0.004)
    for j in range(13):
        x = -1.731 + j * 0.166
        h.rod((x, 1.451, -0.579), (x, 2.521, -0.579), 0.003, 0x897048, D, n=5)
    for j in range(7):
        y = 1.481 + 0.163 * j
        h.rod((-1.743, y, -0.579), (0.224, y, -0.579), 0.003, 0x897048, D, n=5)
    for j in range(17):
        x = r.uniform(-1.74, -0.201)
        y = r.uniform(1.493, 2.419)
        h.ball(
            (x, y, -0.557),
            (0.052 + r.random() * 0.106, 0.043 + r.random() * 0.071, 0.01),
            r.choice([0x2D8C7B, 0x408579, 0x9E9555]),
            D,
            Q(Z, 0.916),
            n=9,
            k=4,
        )
    for j in range(8):
        t = j / 7
        h.ball(
            (-1.614 + 1.516 * t, 2.04 - 0.224 * cos(t * 8.78), -0.536),
            (0.026, 0.026, 0.012),
            red,
            E,
            n=7,
            k=5,
        )
    h.pipe((0.027, 2.269, -0.562), 0.176, 0.012, white, B, n=17, k=5)
    for i in range(8):
        a = i * pi / 4
        h.ball(
            polar(0.113, a) + V((0.027, 2.269, -0.541)),
            (0.112, 0.027, 0.014),
            ink,
            E,
            Q(Z, a),
            n=7,
            k=4,
        )
    # The desk remains open behind the sliding drawer.
    h.box((-0.879, 0.933, 0.134), (2.294, 0.122, 1.161), 0.689, TIM, 0.023)
    for x in [-1.773, 0.016]:
        h.box((x, 0.731, 0.117), (0.37, 0.291, 0.92), 0.517, TIM, 0.026)
        for z in [-0.241, 0.492]:
            h.turn(
                TIM,
                (x, 0.088, z),
                [
                    (0.087, 0),
                    (0.093, 0.067),
                    (0.064, 0.138),
                    (0.067, 0.371),
                    (0.114, 0.491),
                    (0.106, 0.641),
                ],
                0.736,
                UP,
                n=12,
            )
            h.pipe((x, 0.28, z), 0.08, 0.017, white, B, UP, n=12)
    h.box((-0.879, 0.541, 0.134), (2.144, 0.073, 0.916), 0.446, TIM, 0.017)
    # Dip pen, lamp and two tiny corked flasks.
    for i in range(2):
        x = 0.044 - 0.141 * i
        h.turn(
            "BlueGlass" if i else "Glass",
            (x, 0.997, -0.19),
            [(0.063, 0), (0.074, 0.039), (0.081, 0.173), (0.037, 0.226), (0.029, 0.291)],
            white,
            UP,
            n=13,
        )
        h.rod((x, 1.281, -0.19), (x, 1.327, -0.19), 0.03, 0.812, TIM, n=9)
    h.rod((-1.684, 0.984, -0.181), (-1.684, 1.071, -0.181), 0.163, white, B, n=21)
    lantern(h, (-1.684, 1.359, -0.181), 0.206)
    for i in range(6):
        h.box(
            (-0.571, 1.023 + 0.014 * i, -0.206),
            (0.471, 0.011, 0.226),
            cream if i != 4 else blue,
            D,
            0.002,
            Q(Y, 0.049 * i),
        )
    for i in range(2):
        h.rod(
            (-1.676, 1.01, 0.318 + 0.064 * i), (-1.46, 1.012, 0.578 + 0.052 * i), 0.023, white, B, n=9
        )
    # Stand and meridian ring with a clockwork tilt.
    o = V(s["globe"])
    h.turn(
        TIM,
        (o.x, 0.076, o.z),
        [
            (0.611, 0),
            (0.689, 0.071),
            (0.517, 0.139),
            (0.244, 0.184),
            (0.121, 0.427),
            (0.143, 0.512),
            (0.221, 0.623),
        ],
        0.621,
        UP,
        n=19,
    )
    h.rod(o - Y * 0.771, o - Y * 0.664, 0.171, white, B, n=18)
    h.pipe(o, 0.689, 0.039, white, G, n=41)
    h.pipe(o, 0.671, 0.027, white, B, UP, n=49)
    for j in range(19):
        t = pi * j / 18
        h.ball(o + polar(0.689, t), (0.051, 0.034, 0.046), white, B, n=8, k=4)
    for i in range(7):
        x = -1.827 + i * 0.609
        y = 2.69 + 0.106 * cos(i * tau / 6)
        lantern(h, (x, y, 0.193), 0.117, "Pearl" if i % 2 else "SeaFire")
        h.rod((x, y + 0.197, 0.193), (x, 3.042, 0.193), 0.012, white, B, n=6)
    h.finish()
    h = Model("DeskDrawer")
    h.box((0, 0, 0), (1.331, 0.229, 0.522), 0.916, TIM, 0.022)
    h.box((0, 0, 0.279), (1.391, 0.221, 0.051), green, E, 0.012)
    h.box((0, 0, 0.311), (1.103, 0.179, 0.026), 0.645, TIM, 0.011)
    h.rod((0, 0, 0.321), (0, 0, 0.383), 0.053, white, B, n=12)
    h.pipe((0, -0.013, 0.407), 0.073, 0.016, white, G, n=18)
    h.finish()
    h = Model("Globe")
    h.ball((0, 0, 0), (0.589, 0.589, 0.589), blue, E, n=39, k=24)

    def pt(lon, lat, R=0.601):
        return V((sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat))) * R

    for i in range(12):
        h.tube([pt(tau * i / 12, -1.556 + 3.112 * j / 25) for j in range(26)], 0.005, white, G, n=5)
    for i in range(-4, 5):
        t = 0.331 * i
        h.tube([pt(tau * j / 41, t) for j in range(42)], 0.006, white, G, n=5)
    for i in range(12):
        a = i * 2.437
        b = r.uniform(-1.113, 1.241)
        path = []
        for j in range(6):
            a += r.uniform(-0.281, 0.229)
            b += r.uniform(-0.141, 0.138)
            p = pt(a, b, 0.609)
            if path:
                h.rod(path[-1], p, 0.006, white, G, n=5)
            path.append(p)
            h.ball(p, (0.021, 0.021, 0.021), white, "Pearl", n=6, k=4)
    h.finish()
    h = Model("Folio", V(s["at"]) + V(s["folio"]))
    h.box((0, -0.063, 0), (0.931, 0.039, 0.647), claret, D, 0.021)
    for sign in [-1, 1]:
        h.box((0.231 * sign, -0.025, 0), (0.44, 0.041, 0.616), cream, D, 0.011)
        for i in range(7):
            h.box((0.223 * sign, -0.003, -0.199 + 0.066 * i), (0.337, 0.007, 0.018), ink, C, 0.002)
    h.finish()
    h = Model("Book")
    h.box((0.211, 0, 0), (0.404, 0.008, 0.592), cream, D, 0.003)
    for i in range(8):
        h.box((0.223, 0.007, -0.236 + 0.061 * i), (0.312, 0.005, 0.012), ink if i else red, C, 0.002)
    h.finish()


def build():
    bay()
    desk()
