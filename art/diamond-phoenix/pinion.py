"""Mantle, coverts, flight feathers and the serrated leading edge."""

from math import sin, cos, pi
from random import Random
from studio import Model, V, Z, white, dims, bez
from flame import pos, line, blade, blue, frost, obsidian, cold, cloud, smoke, shadow, armor, tones

r = Random(42239)


def build():
    h = Model("Pinion")
    shift = V(dims["pin"])
    shift.x *= -1

    # Arch in depth about a raised wrist. The primaries sweep aft,
    # while the short leading coverts curl towards the observer.
    def camber(x, y):
        u = max(0, (468 - x) / 431)
        return (
            0.893 * sin(u * pi)
            - 5.351 * u * u
            - 0.878 * max(0, (y - 418) / 194)
            + 0.537 * sin(y * 0.014)
        )

    def flight(q, w, d, c=cold, **options):
        if isinstance(d, (int, float)):
            d = [d, d + 0.097, d + 0.129, d + 0.169]
        knots = [pos(x, y, z + camber(x, y)) - shift for (x, y), z in zip(q, d)]
        blade(h, knots, w, c, **options)

    # The first three tips arch above the wrist. Each distal end has a
    # separate tangent, rather than a scale copy of a radial fan.
    outer = [
        ([(337, 304), (262, 264), (189, 201), (207, 107)], 13.0, -2.12, -0.163),
        ([(324, 291), (219, 213), (101, 108), (146, 13)], 17.7, -1.94, 0.27),
        ([(316, 315), (171, 231), (6, 121), (68, 6)], 30.9, -1.77, -0.283),
        ([(310, 318), (202, 318), (4, 235), (26, 84)], 27.63, -1.53, 0.31),
        ([(332, 335), (211, 334), (49, 344), (22, 197)], 26.716, -1.33, -0.131),
        ([(364, 364), (222, 353), (138, 424), (56, 307)], 27.7, -1.14, 0.441),
        ([(365, 362), (235, 426), (179, 460), (94, 391)], 18.1, -0.964, -0.312),
        ([(371, 361), (222, 453), (184, 481), (124, 449)], 19.4, -0.819, 0.174),
        ([(378, 368), (256, 435), (230, 519), (158, 491)], 20.9, -0.624, -0.317),
        ([(399, 383), (275, 464), (283, 532), (202, 531)], 21.1, -0.521, 0.291),
        ([(396, 393), (312, 459), (314, 529), (245, 567)], 22.4, -0.417, -0.241),
        ([(401, 392), (343, 463), (349, 543), (282, 593)], 25.1, -0.304, 0.318),
        ([(407, 393), (372, 469), (378, 556), (325, 608)], 25.5, -0.35, -0.271),
        ([(406, 397), (389, 491), (374, 554), (372, 599)], 23.1, -0.381, 0.193),
        ([(423, 400), (397, 492), (419, 537), (391, 623)], 28.4, -0.521, 0.376),
        ([(441, 405), (418, 468), (407, 538), (444, 607)], 18.4, -0.617, -0.46),
        ([(449, 401), (437, 478), (429, 546), (462, 594)], 14.6, -0.716, 0.074),
        ([(466, 402), (461, 489), (451, 523), (474, 577)], 14.4, -0.811, -0.143),
    ]
    for i, (q, w, z, twist) in enumerate(outer):
        c = [frost, cloud, cold, cold, cloud, frost, cold][i % 7]
        depth = [-0.728 + 0.183 * sin(i), z + 0.317, z - 0.481, 0.381 + z + 0.373 * cos(i * 1.174)]
        hue = [0xAE70E9, 0x6488FB, 0x44DCFF, 0x76B0FF, 0x799AFF, 0xB585FC][i % 6]
        flight(
            q,
            w,
            depth,
            c,
            k=13 if i < 6 else 10,
            ridge=0.471,
            wire=0.015,
            twist=twist,
            tip=0.534,
            inset=hue,
        )
    # Secondary plumes pass behind the shorter, shield-like coverts.
    secondary = [
        [(349, 296), (272, 207), (175, 209), (152, 92)],
        [(342, 314), (234, 209), (135, 231), (79, 119)],
        [(374, 339), (242, 256), (129, 296), (70, 167)],
        [(362, 364), (242, 289), (169, 346), (77, 258)],
        [(339, 361), (267, 313), (176, 359), (123, 302)],
        [(365, 373), (237, 341), (205, 413), (116, 360)],
        [(378, 376), (288, 365), (221, 441), (158, 409)],
        [(394, 385), (299, 411), (236, 469), (168, 452)],
    ]
    for i, q in enumerate(secondary):
        flight(
            q,
            14.137 + 2.731 * sin(i),
            [-0.477, -0.141, -0.274, -0.716],
            r.choice(tones),
            k=8,
            twist=0.31 * cos(i),
            ridge=0.513,
            wire=0.009,
        )
    # Lower crown. Vary the camber on both sides of the spar.
    for i in range(15):
        t = i / 14
        x = 188 + 282 * t
        y = 464 + 114 * sin(t * 2.437) + r.uniform(-13, 19)
        base = (339 + 129 * t, 367 + 29 * t)
        q = [base, (x * 0.412 + base[0] * 0.588, 412), (x + 44 * (1 - t) - 29 * t, y - 27), (x, y)]
        flight(
            q,
            16.713 + 2.06 * sin(i),
            [-0.163, 0.137, 0.17, -0.167],
            r.choice([smoke, cold, cloud, blue]),
            k=8,
            twist=0.418 * cos(i),
            wire=0.008,
        )
    # Sculpt the folded elbow and shield the roots of all the long primaries.
    arc = [(481, 398), (402, 422), (355, 352), (328, 271)]
    center = line([(481, 398, 0.057), (373, 435, -0.062), (335, 358, -0.147), (328, 271, -0.357)])
    h.tube(
        [bez(*center, i / 21) - shift for i in range(22)],
        [1.139 - i * 0.037 for i in range(22)],
        white,
        obsidian,
        n=13,
    )
    for row in range(4):
        n = 22 - row
        for i in range(n):
            t = (i + 0.547 * (row % 2)) / n
            p = bez(*[(x, y, 0) for x, y in arc], t)
            x = p.x + 0.34 * row
            y = p.y + row * 7.427
            length = (106 + 29 * sin(i * 1.753)) * r.uniform(0.81, 1.166) - row * 14.137
            angle = 1.413 - 2.141 * t + 0.173 * sin(10.417 * t) - 0.094 * row
            dx = -cos(angle) * length
            dy = sin(angle) * length
            d = (x + dx, y + dy)
            depth = 1.281 - row * 0.303 - 0.781 * t
            q = [(x, y - 8), (x + 0.363 * dx + 6, y + 0.268 * dy + 12), (d[0] + 8.1, d[1] - 1.917), d]
            shade = (
                r.choice([smoke, cold, cloud, blue, frost])
                if row == 0
                else r.choice([smoke, cloud, shadow, cold])
            )
            flight(
                q,
                r.uniform(9.46, 15.131) - 0.44 * row,
                [depth - 0.381, depth + 0.061, depth + 0.079, depth - 0.037],
                shade,
                k=5 + row % 2,
                material=armor,
                twist=r.uniform(-0.51, 0.41),
                wire=0.009 if row == 0 else 0,
                ridge=0.51,
            )
    # A jagged inner contour at the crook, swept back toward the main fan.
    for j, (x, y) in enumerate(
        [
            (411, 360),
            (385, 336),
            (356, 321),
            (345, 281),
            (308, 243),
            (261, 173),
            (246, 182),
            (214, 134),
        ]
    ):
        t = 0.21 + j * 0.112
        b = bez(*[(x, y, 0) for x, y in arc], t)
        flight(
            [(b.x + 24, b.y + 14), (0.76 * b.x + 0.24 * x, b.y + 9), (x + 4, y + 27), (x, y)],
            r.uniform(7.741, 12.941),
            1.43 - 0.156 * j,
            frost,
            k=7,
            material=armor,
            wire=0.012,
        )
    for j in range(14):
        t = j / 14
        a = bez(*[(x, y, 0) for x, y in arc], t)
        x = a.x + 11
        y = a.y - 18
        q = [
            (x + 31, y + 19),
            (x + 8, y + 25),
            (x - 31, y + 6),
            (x - r.uniform(22, 39), y - 14 - t * 19),
        ]
        flight(
            q,
            r.uniform(6.691, 10.334),
            [1.21 - 0.74 * t, 1.57 - 0.81 * t, 1.384 - 0.611 * t, 0.99 - 0.817 * t],
            r.choice([frost, cold, cloud]),
            k=6,
            wire=0.009,
        )
    # Distinct rear coverts close the wing in profile and from behind.
    for i in range(25):
        t = i / 24
        a = bez(*[(x, y, 0) for x, y in arc], t)
        angle = 1.38 - 2.17 * t
        x = a.x - 146 * cos(angle)
        y = a.y + 139 * sin(angle)
        q = [(a.x + 11, a.y), (a.x - 42, a.y + 35), (x + 21, y + 9), (x, y)]
        flight(
            q,
            18.194,
            [-1.37, -1.974, -1.939, -1.818],
            r.choice(tones),
            front=-Z,
            k=8,
            wire=0.011,
            twist=-0.327,
            material=armor,
        )
    # Short, swept shoulder coverts bridge the dark end of the wing spar.
    # They bend with the innermost joint as the phoenix lifts its wings.
    for i in range(8):
        start = pos(493 - 2 * i, 387 + 4 * i, 1.147) - shift
        tip = pos(432 + 5 * i, 343 + 19 * i, 1.372) - shift
        blade(
            h,
            [
                start,
                start.lerp(tip, 0.32) + Z * 0.656,
                start.lerp(tip, 0.76) + Z * 0.491,
                tip,
            ],
            10.7,
            [cold, cloud, frost, blue][i % 4],
            k=7,
            wire=0.013,
            material=armor,
        )
    h.finish()
