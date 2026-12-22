"""Silver firebird. Profiled keel, scale-cut neck, talons and trailing fire."""

from math import pi, sin, cos, tau
from random import Random
from studio import Model, V, Q, Y, Z, white, scale, bez
from jeweller import cut, crystal, gold
from flame import (
    pos,
    line,
    blade,
    scroll,
    interpolate,
    brilliant,
    armor,
    silver,
    obsidian,
    cold,
    smoke,
    cloud,
    shadow,
    blue,
    frost,
    tones,
)

r = Random(9703)


def rings(h, profiles, tint=cloud, n=28):
    # horizontal elliptical cross-sections swept along the neck
    vs = []
    fs = []
    cs = []
    for j, (x, y, z, w, d) in enumerate(profiles):
        for i in range(n):
            a = tau * i / n
            vs.append(pos(x + w * sin(a), y, z + d * cos(a)))
            cs.append(scale(tint, 0.716 + 0.21 * cos(a) + 0.131 * r.random()))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.extend([(a, b, b + n), (a, b + n, a + n)])
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    h.part(armor, vs, fs, colors=cs)


def outline(h, profile, j0, j1, throat=False):
    for j in range(j0, j1):
        x, y, z, w, d = profile[j]
        n = 17 if throat else 22
        for i in range(n):
            q = (i + 0.5 * (j % 2)) * tau / n
            if not throat and cos(q) > 0.55 and 398 < y < 524:
                continue
            normal = V((sin(q), 0, cos(q)))
            px = sin(q) * w
            p = pos(x + px, y, z + d * cos(q))
            end = profile[max(0, j - 2)]
            tx = end[0] + sin(q) * (end[3] + r.uniform(8, 17))
            t = pos(tx, y + r.uniform(36, 56), end[2] + cos(q) * (end[4] + 0.263))
            c = p.lerp(t, 0.671) + 0.234 * normal + Y * 0.108
            color = (
                r.choice([cold, cloud, smoke, frost])
                if y < 409
                else r.choice([smoke, shadow, cloud, cold])
            )
            blade(
                h,
                [p, p + normal * 0.391 - Y * 0.371, c, t],
                max(5.631, w * pi / n * 1.139),
                color,
                k=4,
                twist=r.uniform(-0.281, 0.413),
                front=normal,
                material=armor,
                wire=0.007 if i % 3 == 0 else 0,
                ridge=0.473,
            )


def heart(h):
    # A large pear cut set into the sternum, surrounded by smaller scales.
    p = pos(545, 460, 2.274)
    for j, (w, l, z) in enumerate(
        [(2.021, 2.467, -0.171), (1.936, 2.357, -0.071), (1.853, 2.276, 0.047)]
    ):
        h.tube(
            [p + V((w * sin(a * tau / 16), l * cos(a * tau / 16), z)) for a in range(17)],
            0.066,
            white,
            [silver, obsidian, silver][j],
            6,
        )
    # Alternating star and kite cuts meet at the culet. The table
    # is deliberately small to show internal light even straight on.
    vs = [p + Z * 1.234]
    fs = []
    colors = [cold]
    n = 16
    for j, (a, b, depth, shift) in enumerate(
        [
            (0.396, 0.607, 1.147, 0),
            (0.671, 0.811, 0.764, 0.41),
            (1.0, 1.0, 0.13, 0),
            (0.973, 0.967, -0.131, 0),
            (0.14, 0.23, -1.117, 0.5),
        ]
    ):
        for i in range(n):
            u = tau * (i + shift) / n
            span = a if i % 2 else b
            q = V((1.876 * span * cos(u), 2.396 * span * sin(u), depth + 0.147 * (i % 2)))
            vs.append(p + q)
            colors.append(r.choice([frost, cold, cloud, blue, smoke, shadow]))
            k = 1 + i + j * n
            t = 1 + (i + 1) % n + j * n
            if not j:
                fs.append((0, k, t))
            elif i % 2:
                fs.extend([(k - n, k, t), (k - n, t, t - n)])
            else:
                fs.extend([(k - n, k, t - n), (k, t, t - n)])
    h.part(brilliant, vs, fs, colors=colors)
    # The same gold setting as on each fledgling, here on a star of ice.
    at = p + Z * 1.386
    h.ring(at, 1.112, 0.965, 0.142, white, gold, n=4)
    h.ring(at + Z * 0.023, 0.976, 0.888, 0.157, white, obsidian, n=4)
    cut(h, at + Z * 0.046, Q(), (0.936, 0.936, 0.977), [0xFFB544, 0xFF6A35, 0xFFFED7], "Starheart", n=4)
    for j in range(8):
        a = j * tau / 8
        axis = V((sin(a), cos(a), 0))
        tip = p + axis * (1.964 if j % 2 == 0 else 1.352) + Z * 0.713
        base = at + axis * (1.038 if j % 2 == 0 else 0.748)
        h.tube([base, base.lerp(tip, 0.39) + Z * 0.176, tip], [0.068, 0.132, 0.019], white, gold, 6)
        if j % 2:
            cut(h, base + Z * 0.087, Q(), (0.107, 0.107, 0.099), [0xC8FAFF, 0x6394FF], crystal, n=6)
    for i in range(18):
        a = tau * i / 18
        f = V((sin(a), cos(a), 0))
        b = p + V((1.686 * f.x, 2.131 * f.y, 0.139))
        d = b + V((f.x * 0.787, f.y * 0.481 - 0.647, -0.781))
        blade(
            h,
            [b, b + Z * 0.291 + f * 0.441, d + f * 0.23, d],
            7.211,
            r.choice(tones),
            material=armor,
            k=5,
            wire=0.008,
        )


def body():
    h = Model("Breast")
    lower = [
        (573, 588, -1.219, 11, 0.48),
        (568, 565, -0.931, 29, 0.874),
        (561, 547, -0.661, 49, 1.237),
        (553, 526, -0.483, 61, 1.673),
        (549, 506, -0.277, 68, 2.021),
        (547, 483, -0.166, 73, 2.266),
        (547, 454, -0.063, 79, 2.341),
        (546, 429, 0.023, 81, 2.19),
        (541, 407, 0.174, 78, 2.061),
        (538, 386, 0.176, 68, 1.89),
        (537, 367, 0.237, 57, 1.693),
        (539, 344, 0.319, 44, 1.376),
        (546, 327, 0.439, 41, 1.273),
        (554, 311, 0.519, 34, 1.106),
    ]
    rings(h, lower, shadow)
    outline(h, lower, 2, len(lower))
    heart(h)
    h.finish()
    h = Model("Neck")
    upper = [
        (534, 389, 0.19, 56, 1.727),
        (534, 368, 0.258, 52, 1.516),
        (541, 349, 0.341, 47, 1.416),
        (548, 332, 0.497, 41, 1.269),
        (557, 316, 0.587, 36, 1.113),
        (564, 298, 0.716, 31, 0.994),
        (571, 281, 0.847, 27, 0.837),
        (572, 265, 0.92, 26, 0.839),
        (567, 246, 1.019, 29, 0.91),
        (560, 231, 1.067, 36, 1.118),
        (549, 218, 1.147, 37, 1.176),
        (542, 201, 1.191, 32, 0.937),
    ]
    rings(h, upper, cold)
    outline(h, upper, 2, len(upper), True)
    # Long dorsal hackles emphasise the S bend, with short white throat feathers.
    for j, (x, y, ex, ey) in enumerate(
        [
            (566, 217, 628, 284),
            (571, 239, 607, 312),
            (578, 258, 596, 340),
            (561, 289, 596, 358),
            (531, 312, 469, 387),
            (545, 331, 494, 416),
            (548, 344, 514, 431),
            (533, 361, 463, 445),
            (538, 381, 484, 451),
        ]
    ):
        s = 1 if ex > x else -1
        scroll(
            h,
            [
                (x, y, 1.334),
                (x + 16 * s, y + 15, 1.92),
                (ex - 8 * s, ey - 36, 2.199),
                (ex, ey, 1.816),
            ],
            r.uniform(7.161, 12.647),
            frost,
            k=7,
            wire=0.009,
        )
    h.finish()


def iris(h, ctr, d):
    """The ring of fire surrounds a dark pupil, with one white catchlight."""
    q = Q(Y, 0 if d > 0 else pi)
    h.ball(ctr, (0.506, 0.33, 0.133), white, obsidian, q, n=24, k=10)
    at = ctr + Z * (0.127 * d)
    h.pipe(at, 0.249, 0.026, white, gold, q, n=36)
    h.ball(at, (0.241, 0.241, 0.101), 0x175584, crystal, q, n=24, k=12)
    points, faces, shades = [], [], []
    for j in range(32):
        t = j * tau / 32
        for radius, depth, tone in [
            (0.094, 0.139, 0xFFF7A6),
            (0.169, 0.104, 0x71E8FF),
            (0.23, 0.05, 0x0955E0),
        ]:
            points.append(at + q @ V((radius * cos(t), radius * sin(t), depth)))
            shades.append(scale(tone, 0.61 if j % 2 else 1.0))
        a, b = j * 3, (j + 1) % 32 * 3
        for k in (0, 1):
            faces.append((a + k, a + k + 1, b + k + 1, b + k))
    h.part("Aurora", points, faces, colors=shades)
    h.ball(at + Z * (0.137 * d), (0.098, 0.126, 0.049), white, obsidian, q, n=20, k=10)
    h.ball(at + V((-0.065, 0.078, 0.175 * d)), (0.029, 0.029, 0.016), white, "FlameEye", q, n=10, k=6)
    # A swept upper eyelid echoes the tips of the crest.
    brow = [
        at + V((x, y, 0.068 * d))
        for x, y in [(-0.398, -0.056), (-0.211, 0.283), (0.046, 0.236), (0.674, 0.334)]
    ]
    h.tube(
        [bez(*brow, j / 16) for j in range(17)],
        [0.007 + 0.043 * sin(pi * j / 16) for j in range(17)],
        white,
        gold,
        7,
    )


def face():
    h = Model("Mask")
    p = pos(547, 207, 1.116)
    # The skull is solid from either side. The long brow and crown fan out
    # toward the right, balancing a narrow, curved left-facing bill.
    h.ball(p, (1.641, 0.991, 0.979), cloud, armor, Q(Z, -0.063), n=23, k=12)
    base = pos(542, 217, 1.116)
    h.ball(base, (1.159, 0.794, 0.819), smoke, armor, Q(Z, -0.239), n=17, k=9)
    for i, t in enumerate(
        [
            [(499, 203), (515, 161), (580, 192), (617, 130)],
            [(521, 197), (559, 156), (620, 192), (616, 130)],
            [(541, 193), (649, 186), (669, 123), (638, 103)],
            [(536, 195), (651, 195), (667, 124), (644, 104)],
            [(527, 196), (627, 191), (717, 220), (692, 134)],
            [(552, 199), (605, 206), (652, 259), (689, 210)],
            [(546, 195), (589, 212), (613, 233), (644, 248)],
            [(531, 197), (599, 177), (611, 251), (633, 278)],
        ]
    ):
        depth = 1.193 + 0.103 * sin(i * 2.21)
        scroll(
            h,
            [(x, y, depth + sin(k * 1.267 + i) * 0.326) for k, (x, y) in enumerate(t)],
            [4.9, 7.1, 10.9, 5.9, 9.1, 7.461, 6.0, 5.8][i],
            r.choice([cold, cloud, frost]),
            k=11,
            twist=0.47 * cos(i),
            wire=0.011,
            tip=0.603,
            inset=[0x73E8FF, 0x759EFF, 0xEAA8FF][i % 3] if i in (0, 2, 4, 5) else None,
        )
    # Maxilla and lower mandible. The culmen turns sharply into a hook.
    for jaw, (points, rad, m) in enumerate(
        [
            (
                [(515, 200), (481, 185), (456, 199), (459, 222)],
                [
                    0.231,
                    0.261,
                    0.247,
                    0.237,
                    0.211,
                    0.19,
                    0.167,
                    0.141,
                    0.114,
                    0.086,
                    0.061,
                    0.028,
                    0.004,
                ],
                gold,
            ),
            (
                [(517, 209), (497, 211), (488, 203), (466, 204)],
                [
                    0.17,
                    0.176,
                    0.171,
                    0.156,
                    0.149,
                    0.137,
                    0.124,
                    0.09,
                    0.071,
                    0.056,
                    0.039,
                    0.019,
                    0.006,
                ],
                gold,
            ),
        ]
    ):
        curve = [pos(x, y, 1.124) for x, y in points]
        hinge = curve[0] if jaw else V()
        jawbone = Model("Mandible", hinge, parent=h.root) if jaw else h
        jawbone.tube([bez(*curve, k / 12) - hinge for k in range(13)], rad, white, m, n=15)
        if jaw:
            jawbone.finish()
    for d in [-1, 1]:
        z = 1.116 + d * 0.173
        h.tube(
            line(
                [
                    (512, 204, z + d * 0.171),
                    (497, 202, z + 0.06 * d),
                    (481, 202, z),
                    (465, 204, z - 0.079 * d),
                ]
            ),
            [0.079, 0.057, 0.027, 0.006],
            white,
            obsidian,
            n=6,
        )
        h.ball(
            pos(493, 197, z + 0.077 * d),
            (0.137, 0.059, 0.069),
            white,
            obsidian,
            Q(Z, -0.169),
            n=8,
            k=5,
        )
        iris(h, pos(531, 199, 1.116 + d * 0.953), d)
        for j in range(7):
            x = 512 + j * 2
            y = 188 + j * 3.827
            a = 1.116 + d * (0.886 + 0.143 * cos(j * 1.674))
            c = [
                (x, y, a),
                (542, y - 11 + j, 1.116 + 1.21 * d),
                (576, y - 2 + 1.91 * j, 1.116 + 0.933 * d),
                (r.uniform(586, 624), 159 + 13.143 * j, 1.116 + 0.766 * d),
            ]
            scroll(
                h,
                c,
                5.267,
                r.choice([smoke, cold, frost]),
                front=Z * d,
                k=7,
                material=armor,
                wire=0.007,
            )
        for j in range(8):
            a = 1.116 + d * r.uniform(0.131, 0.614)
            x = 501 + j * 4.911
            scroll(
                h,
                [
                    (x, 207, a),
                    (x + 3, 221, a + 0.137 * d),
                    (x + 13, 225, a + 0.131 * d),
                    (x + 18, 229 + j * 4, a),
                ],
                3.42,
                cold,
                k=5,
                front=Z * d,
            )
        for a in [1, -1]:
            curve = line(
                [
                    (505, 202, 1.116 + d * 0.811),
                    (524, 200 - 14 * a, 1.116 + d * 1.257),
                    (533, 198 - 9 * a, 1.116 + d * 1.269),
                    (572, 194 - 9 * a, 1.116 + d * 1.081),
                ]
            )
            h.tube(
                [bez(*curve, k / 11) for k in range(12)],
                [0.021 + 0.047 * sin(pi * i / 11) for i in range(12)],
                white,
                silver,
                n=7,
            )
    for j in range(6):
        x = 498 + j * 5.43
        scroll(
            h,
            [
                (x, 198, 1.119),
                (x + 4, 184, 1.449),
                (x + 7, 180, 1.321),
                (x + 17, 167 + 6 * cos(j), 1.264),
            ],
            4.163,
            frost,
            k=5,
        )
    h.finish()


def feet():
    h = Model("Talon")
    for j, (x, y, cutx, z) in enumerate([(516, 606, 479, 0.886), (577, 607, 536, 1.811)]):
        start = pos(x, y, z)
        joint = pos(cutx, y + 48 + 14 * j, z + 0.299)
        h.ball(
            pos(x + 4, y - 33, z - 0.193), (0.684, 1.183, 0.581), smoke, armor, Q(Z, 0.181), n=14, k=9
        )
        h.rod(start, joint, 0.191, white, obsidian, 0.143, n=10)
        for i in range(12):
            t = i / 12
            p = start.lerp(joint, t)
            w = 0.223 - 0.069 * t
            h.ring(
                p,
                w,
                w * 0.743,
                0.112,
                white,
                silver,
                Z.rotation_difference((joint - start).normalized()),
                10,
            )
        for side in range(4):
            a = side - 1
            b = joint + V((0.349 * a - 0.136, -0.384 - 0.097 * cos(a), 0.471 * a + 0.167))
            if side == 3:
                b = joint + V((0.221, -0.283, -0.631))
            dr = V((-0.666 + 0.146 * a, 0.211, 0.497)) if side < 3 else V((0.34, 0.091, -0.73))
            tip = (
                b + V((-0.384 + 0.147 * a, -0.943 + 0.131 * a, 0.136))
                if side < 3
                else b + V((0.19, -0.84, -0.026))
            )
            points = [joint, joint.lerp(b, 0.533) + dr * 0.537, b + dr * 0.337, b]
            h.tube(
                [bez(*points, i / 8) for i in range(9)],
                [0.137 - i * 0.006 for i in range(9)],
                white,
                silver,
                n=9,
            )
            for i in range(4):
                pt = bez(*points, 0.203 + 0.184 * i)
                h.ball(pt, (0.146, 0.136, 0.143), 0.817, brilliant, n=7, k=4)
            hook = [b, b + dr * 0.827, tip - Y * 0.173 + dr * 0.844, tip]
            h.tube(
                [bez(*hook, i / 9) for i in range(10)],
                [0.146 * (1 - i / 9) + 0.003 for i in range(10)],
                white,
                silver,
                n=9,
            )
        for i in range(12):
            a = tau * i / 12
            n = V((sin(a), 0, cos(a)))
            p = pos(x + 6, 553, z) + n * 0.331
            d = start + n * 0.631 - Y * (0.236 + 0.19 * cos(a * 3))
            blade(
                h,
                [p, p + n * 0.513 - Y * 0.639, d + Y * 0.339, d],
                8.27,
                r.choice(tones),
                material=armor,
                front=n,
                k=6,
            )
    h.finish()


def tail():
    h = Model("Tail")

    # The train falls on one side, sweeps through the opposite side,
    # then opens into three long hooks. Plumes slide over one another
    # in depth as the chain bends. No flat sheet or billboard.
    def train(q, w, z, tone=cold, **options):
        points = []
        for i, (x, y) in enumerate(q):
            t = i / (len(q) - 1)
            offset = interpolate(
                y,
                [
                    (450, -1.76),
                    (631, -1.393),
                    (741, 0.343),
                    (951, 1.568),
                    (1136, 1.022),
                    (1286, 2.8),
                    (1402, 3.816),
                ],
            )
            points.append((x, y, z + offset + 0.427 * sin(6.783 * t + z)))
        scroll(h, points, w, tone, **options)

    # Continuous under-plumage through the central S.
    main = [(555, 507), (586, 614), (815, 736), (559, 862), (354, 954), (332, 1107), (489, 1182)]
    for j in range(8):
        d = (j - 3.5) * 9.383
        p = [
            (x + d * (0.783 + 0.299 * cos(i)), y + d * 0.467 * sin(i * 1.47))
            for i, (x, y) in enumerate(main)
        ]
        train(
            p,
            r.uniform(12, 26),
            -0.93 + j * 0.111,
            r.choice([blue, shadow, cloud]),
            k=33,
            twist=0.617 * sin(j),
            ridge=0.441,
        )
    # Broad, bright distal lobes with slender points.
    tips = [
        (
            [(633, 711), (645, 916), (224, 782), (217, 1034)],
            [(0, 2), (0.298, 9), (0.647, 35), (0.829, 21), (0.948, 6.1), (1, 0.221)],
        ),
        ([(579, 850), (394, 923), (299, 1011), (314, 1104)], 12.8),
        ([(591, 815), (471, 923), (190, 1049), (303, 1204)], 16.9),
        ([(682, 778), (635, 925), (511, 959), (577, 1099)], 14.87),
        (
            [(624, 792), (567, 946), (290, 934), (505, 1212)],
            [(0, 3), (0.231, 19), (0.534, 43), (0.797, 34), (1, 0.311)],
        ),
        (
            [(429, 949), (333, 1186), (788, 1058), (754, 1311)],
            [(0, 0.31), (0.283, 9), (0.658, 29), (0.831, 21), (1, 0.217)],
        ),
        (
            [(460, 938), (171, 1203), (717, 1194), (643, 1397)],
            [(0, 2), (0.157, 28), (0.369, 48), (0.651, 17), (0.821, 37), (1, 0.176)],
        ),
        (
            [(724, 727), (787, 941), (508, 917), (516, 1059)],
            [(0, 0.611), (0.218, 18), (0.522, 28), (0.79, 17), (1, 0.119)],
        ),
        ([(658, 677), (732, 731), (812, 864), (653, 977)], 16.4),
        ([(549, 926), (386, 1042), (501, 1091), (576, 1114)], 7.67),
    ]
    for i, (path, w) in enumerate(tips):
        train(
            path,
            w,
            0.2 + 0.264 * sin(i * 1.37),
            [cold, frost, smoke, cloud, cold, cloud, frost, cold, smoke, cloud][i],
            k=23 if i == 6 else 18,
            ridge=0.449,
            tip=0.616,
            wire=0.014,
            twist=0.823 * cos(4.136 * i),
            inset=[0x4DE7FF, 0xB680FF, 0x588CFF][i % 3],
        )
    for j in range(12):
        x = j / 11
        path = [
            (544 + 74 * x, 509 + r.uniform(7, 44)),
            (606 + 128 * x, 723),
            (694 + 144 * x, 691 + 112 * x),
            (487 + 228 * x, 787 + 118 * x),
        ]
        train(
            path,
            12.61 + 8.717 * sin(2.647 * x),
            0.811 + 0.336 * sin(j * 4.971),
            r.choice(tones),
            k=13,
            wire=0.011,
            twist=-0.536 + 1.217 * x,
        )
    # Little vanes cascade down the shaft and break up the roots.
    for j in range(9):
        u = j / 11
        p = bez((559, 526, 0), (622, 629, 0), (795, 746, 0), (537, 886, 0), u)
        for k in range(6):
            side = k / 5 - 0.5
            x = p.x + 73 * side
            y = p.y + 11 * sin(k * 2.134)
            dx = 52 - 88 * u + 113 * side
            dy = 91 + r.uniform(-19, 16)
            q = [(x, y), (x + dx * 0.631, y + 14), (x + dx * 0.817, y + 0.74 * dy), (x + dx, y + dy)]
            train(
                q,
                r.uniform(8.6, 14.51),
                1.281 + 0.279 * cos(j * 1.677 + k),
                r.choice(tones),
                k=6,
                material=armor,
                wire=0.008,
                twist=0.51 * sin(k),
            )
    # Fine isolated wisps.
    for i, (path, w) in enumerate(
        [
            ([(561, 534), (654, 689), (748, 590), (781, 682)], 3.91),
            ([(561, 578), (666, 666), (882, 772), (767, 808)], 8.141),
            ([(672, 661), (713, 681), (765, 701), (759, 761)], 4.111),
            ([(694, 706), (747, 721), (823, 927), (709, 949)], 6.12),
            ([(614, 609), (621, 693), (566, 776), (491, 757)], 6.12),
            ([(623, 703), (576, 913), (396, 737), (358, 849)], 7.21),
            ([(562, 855), (506, 918), (381, 871), (343, 977)], 5.63),
            ([(485, 901), (361, 1046), (363, 1237), (579, 1297)], 8.21),
            ([(619, 755), (551, 878), (398, 957), (482, 1062)], 8.82),
            ([(419, 1027), (426, 1137), (560, 1075), (652, 1189)], 6.137),
        ]
    ):
        train(
            path,
            w,
            1.016 + 0.394 * sin(2.277 * i),
            r.choice([cold, frost, cloud]),
            k=16,
            tip=0.577,
            twist=0.794,
            wire=0.009,
        )
    h.finish()


def build():
    body()
    face()
    feet()
    tail()
