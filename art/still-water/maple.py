"""Old mountain maple. A ridged, swept trunk with separate surface roots
and secondary boughs. The crown grows from the same coordinates in-game."""

import json
from math import sin, cos, tau
from mathutils import Vector as V
from studio import K, Model, ROOT, TIM, Y, Z, bez

trunk = [
    (-5.071, 0.486, -0.603),
    (-5.282, 1.183, -0.612),
    (-5.399, 1.892, -0.57),
    (-5.094, 2.423, -0.614),
    (-4.96, 3.059, -0.304),
    (-5.145, 3.751, -0.209),
    (-4.984, 4.286, -0.101),
    (-4.664, 4.774, -0.212),
    (-4.43, 5.129, -0.418),
    (-3.726, 5.525, -0.277),
    (-3.233, 5.861, -0.089),
    (-2.829, 6.173, 0.226),
    (-2.303, 6.461, 0.571),
    (-1.638, 6.836, 0.834),
]
boughs = json.loads((ROOT / "src/levels/still-water/boughs.json").read_text())


def sweep(points, steps=4):
    path = []
    for i in range(len(points) - 1):
        a, b, c, d = [V(points[max(0, min(len(points) - 1, j))]) for j in [i - 1, i, i + 1, i + 2]]
        for k in range(steps):
            path.append(bez(b, b + (c - a) * 0.159, c + (b - d) * 0.159, c, k / steps))
    path.append(V(points[-1]))
    return path


def shape(t, a, r):
    phase = a + 1.591 * t + 0.08 * cos(a * 2 + 11 * t)
    k = 1 + 0.092 * sin(phase * 7) + 0.059 * cos(phase * 11 + 5 * t) + 0.066 * cos(3 * phase - t)
    moss = 0.48 + 0.38 * sin(2.431 * a + 7 * t) + 0.247 * cos(6.128 * a - 22 * t)
    hue = tuple(
        v * min(1, 0.571 + 2 * (k - 0.834))
        for v in (1 - 0.21 * moss, 0.681 + 0.319 * moss, 0.633 - 0.14 * moss)
    )
    return r * k, hue


def build():
    h = Model("MountainMaple", (-0.631, 0, 0.314))
    path = sweep(trunk, 6)
    base = [
        0.747,
        0.624,
        0.503,
        0.41,
        0.356,
        0.349,
        0.284,
        0.274,
        0.256,
        0.217,
        0.169,
        0.124,
        0.073,
        0.012,
    ]
    radii = [
        base[k // 6] + (base[k // 6 + 1] - base[k // 6]) * (k % 6) / 6 for k in range(len(path) - 1)
    ] + [base[-1]]
    h.tube(path, radii, 1.0, K, 41, shape)
    for j in range(12):
        a = tau * j / 12
        points = [
            p + V((cos(a + i * 0.037), 0, sin(a + i * 0.037))) * r * 0.95
            for i, (p, r) in enumerate(zip(path[:31], radii[:31]))
        ]
        h.tube(points, [0.088 - 0.00251 * i for i in range(len(points))], 0.871, K, n=7)
    for i in range(14):
        a = tau * i / 14 - 0.49
        q = V((cos(a), 0, sin(a)))
        basePoint = V(trunk[1])
        perp = V((-q.z, 0, q.x))
        points = [
            V(trunk[3]) + q * 0.191,
            V(trunk[2]) + q * 0.415,
            basePoint + q * 0.692,
            basePoint + q * 1.041 + perp * 0.142 - Y * 0.227,
            basePoint + q * 1.241 + perp * 0.266 - Y * 0.459,
            basePoint + q * 1.662 + perp * 0.119 - Y * 0.727,
            basePoint + q * 1.934 - Y * 1.061,
        ]
        if q.x > 0.34:
            points = [V((min(p.x, -3.816), p.y, p.z)) for p in points]
        pp = sweep(points)
        for node in pp:
            node.z = min(0.962, node.z)
        h.tube(
            pp,
            [0.216 * (1 - i / (len(pp) - 1)) ** 0.721 + 0.016 for i in range(len(pp))],
            0.932,
            K,
            12,
            shape,
        )
    for index, anchors in enumerate(boughs):
        branch = sweep(anchors)
        n = len(branch)
        h.tube(
            branch,
            [0.018 + (0.148 if index < 6 else 0.113) * (1 - j / n) ** 1.546 for j in range(n)],
            0.916,
            K,
            11,
            shape,
        )
    # Dense rings around a broken lateral spur.
    start = V((-5.146, 2.913, -0.18))
    end = V((-5.481, 3.18, 0.521))
    h.rod(start, end, 0.193, 0.619, K, 0.148, 17)
    q = Z.rotation_difference((end - start).normalized())
    for j in range(6):
        h.ring(
            end + (end - start) * (0.003 * j),
            0.140 - 0.022 * j,
            0.119 - 0.022 * j,
            0.014,
            0.68 + 0.044 * (j % 3),
            TIM,
            q,
            24,
            0.001,
        )
    h.finish()
