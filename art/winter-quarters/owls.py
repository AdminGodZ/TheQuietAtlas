"""A barn owl and a downy owlet. The eyes and wings have independent pivots.
Build the ruff in concentric feather tracts over a heart-shaped facial disc.
"""

from math import tau, sin, cos, sqrt
from random import Random
from mathutils import Quaternion as Q, Vector as V
from studio import Model, white, X, Y, Z, scale, tint
from glove import spline

F = "Feathers"
ink = "Coal"
down = 0xFFEFCE
honey = 0xDCA063
crown = 0xB96735
sable = 0x452E23
taupe = 0x766059
small = 0xAB9584
warm = 0xE9C490
glaze = 0x28170E
rnd = Random(619)


def mix(a, b, t):
    return tuple(u * (1 - t) + v * t for u, v in zip(tint(a), tint(b)))


def vane(h, base, tip, width, edge, bend, colour, pale=0.97, spot=False):
    """Slight transverse fold and curved rachis, with a contrasting tip."""
    base = V(base)
    tip = V(tip)
    delta = tip - base
    pt = base.lerp(tip, 0.658) + V(bend)
    along = V(edge).normalized() * width
    verts = [
        base - along * 0.274,
        base + along * 0.274,
        pt - along,
        pt + V(bend) * 0.263,
        pt + along,
        tip - along * 0.423,
        tip + along * 0.423,
        tip + delta * 0.049,
    ]
    faces = [(0, 3, 1), (0, 2, 3), (3, 4, 1), (3, 2, 5), (3, 5, 6), (3, 6, 4), (6, 5, 7)]
    # The silhouette feather tips curl back into the adjacent tract.
    toward = V(bend).normalized()
    if (verts[3] - verts[0]).cross(verts[1] - verts[0]).dot(toward) < 0:
        faces = [tuple(reversed(f)) for f in faces]
    h.part(
        F,
        verts,
        faces,
        colour,
        colors=[0.52, 0.64, 0.81, 1.0, 0.896, pale, pale * 0.911, pale],
        smooth=True,
    )
    if spot:
        a = pt + toward * 0.0041
        b = tip - delta * 0.094 + toward * 0.0031
        h.part(
            F,
            [a - along * 0.67, a + along * 0.67, b, b - delta * 0.138],
            [(0, 3, 2), (1, 2, 3)],
            sable,
        )


def breast(h, adult):
    width = 0.309 if adult else 0.334
    height = 0.362 if adult else 0.341

    def point(y, t, s=0.0):
        shape = sqrt(max(0.001, 1.0 - y * y)) * (0.956 - 0.162 * y)
        return V(
            (
                (width * shape + s) * sin(t),
                0.438 + height * y,
                (0.318 * shape + s) * cos(t) - 0.057 + 0.092 * y,
            )
        )

    n = 40
    pts = []
    fs = []
    cs = []

    def colour(t, y):
        if not adult:
            return mix(0xC0AB9B, 0xFFF5DF, 0.39 + 0.52 * cos(t))
        return mix(crown, down, min(1, max(0, 0.376 + 0.827 * cos(t) - 0.174 * y)))

    for j in range(19):
        y = -1 + 2 * j / 18
        for k in range(n):
            a = tau * k / n
            pts.append(point(y, a))
            cs.append(colour(a, y))
            if j:
                i = (j - 1) * n + k
                l = (j - 1) * n + (k + 1) % n
                fs.append((i, l, l + n, i + n))
    h.part(F, pts, fs, colors=cs, smooth=True)
    for j in range(12):
        y = -0.707 + j * 0.124
        count = int(32 * sqrt(1 - y * y)) + 4
        for k in range(count):
            a = tau * (k + rnd.random() * 0.351 + (j % 2) * 0.481) / count
            v = 0.008 + 0.022 * rnd.random()
            normal = V((sin(a), y * 0.433, cos(a)))
            start = point(y + 0.128, a, -0.004)
            end = point(y - 0.154, a + 0.079 * (rnd.random() - 0.5), v)
            shade = 0.817 + rnd.random() * 0.211
            varnish = scale(colour(a, y), shade)
            vane(
                h,
                start,
                end,
                0.022 + 0.018 * rnd.random(),
                (cos(a), 0, -sin(a)),
                0.024 * normal,
                varnish,
                1.162,
                adult and k % 4 == j % 3 and cos(a) > 0.52,
            )
    # Overlapping fine down softens the contour and breaks the breast bars.
    for j in range(766):
        y = rnd.uniform(-0.822, 0.6)
        a = rnd.uniform(-2.491, 2.491)
        normal = V((sin(a), y * 0.482, cos(a)))
        root = point(y + 0.05, a, 0.006)
        v = point(y - 0.06, a, 0.029 + 0.013 * rnd.random())
        vane(
            h,
            root,
            v,
            0.007 + 0.004 * rnd.random(),
            (cos(a), 0, -sin(a)),
            normal * 0.007,
            scale(colour(a, y), 0.857 + 0.202 * rnd.random()),
            1.042,
        )
    # A fan of closed tail quills follows the slope of the rump.
    for i in range(7):
        vane(
            h,
            (0, 0.331, -0.164),
            ((i - 3) * 0.059, 0.019, -0.569 + 0.017 * abs(i - 3)),
            0.061,
            X,
            (0, 0.023, -0.014),
            taupe if not adult else crown,
            1.14,
        )


def wing(parent, sign, adult, name):
    h = Model(name + ("WingR" if sign > 0 else "WingL"), (sign * 0.244, 0.592, -0.065), parent=parent)
    h.ball(
        (sign * 0.016, -0.198, -0.061),
        (0.109, 0.247, 0.227),
        taupe if not adult else crown,
        F,
        Q(X, 0.453),
        n=20,
        k=13,
    )
    for j in range(5):
        for i in range(7):
            z = -0.219 + 0.067 * i
            y = -0.383 + j * 0.073
            f = 1 - ((i - 3) / 4.1) ** 2 - ((j - 2) / 3.66) ** 2
            x = 0.04 + 0.061 * sqrt(max(0.025, f))
            base = (sign * x * 0.71, y + 0.093, z + 0.054)
            target = (sign * x, y - 0.074 + 0.039 * sin(i * 0.65), z - 0.055)
            pigment = scale(
                (0x70402B, 0x774327, 0x94512B, 0xB97544, 0xD2914B)[j] if adult else small,
                0.824 + 0.293 * rnd.random(),
            )
            vane(h, base, target, 0.044, Z, (sign * 0.019, 0.003, 0.002), pigment, 1.362, i % 2 == 0)
            if adult and i % 2 == 0:
                h.ball(
                    (sign * (x + 0.018), y - 0.014, z - 0.014),
                    (0.008, 0.018, 0.012),
                    down,
                    F,
                    n=6,
                    k=4,
                )
    for j in range(8):
        y = -0.306 + j * 0.049
        for k in range(5):
            a = 0.19 + k * 0.278 + 0.079 * (j % 2)
            norm = V((sign * sin(a), 0.132, cos(a)))
            base = V((sign * 0.016, y, -0.061)) + V((0.091 * norm.x, 0, 0.196 * norm.z))
            tip = base + norm * 0.032 + V((0.008 * sign, -0.084, -0.011))
            pigment = (
                (0xBA6938, 0x79462F, 0xB3693A)[j % 3]
                if adult
                else (0xB5A392, 0x988378, 0xB8ABA1)[j % 3]
            )
            vane(
                h,
                base,
                tip,
                0.034,
                (cos(a), 0, -sign * sin(a)),
                norm * 0.024,
                pigment,
                1.41,
                (j + k) % 4 == 0,
            )
    h.finish()


def feet(parent, adult, name):
    h = Model(name + "Feet", parent=parent)
    for s in (-1, 1):
        x = 0.115 * s
        h.rod((x, 0.037, 0.031), (x, 0.17, -0.019), 0.034, 0xAD7352, F, 0.042, n=9)
        for j in (-1, 0, 1):
            tip = V((x + j * 0.053, 0.022, 0.162 - 0.021 * abs(j)))
            spline(
                h,
                [(x, 0.044, 0.023), (x + j * 0.036, 0.059, 0.064), tip + V((0, 0.028, -0.017)), tip],
                0.014,
                honey if adult else 0xC28A67,
                F,
                n=6,
            )
            h.rod(tip, tip + V((0, -0.016, 0.027)), 0.011, sable, F, 0.001, n=6)
    h.finish()


def facial_disc(h, adult):
    width = 0.314 if adult else 0.321

    def point(a, r, offset=0):
        c = cos(a)
        s = sin(a)
        x = r * width * s * (1 + 0.295 * c)
        y = (
            r * (0.282 * c - (0.069 if adult else 0.047) * max(0, c) ** 21 - 0.032 * max(0, -c) ** 3)
            + 0.023
        )
        z = 0.331 - 0.11 * r * r - 0.078 * x * x + offset
        return V((x, y, z))

    n = 72
    vs = []
    fs = []
    cs = []
    for j, r in enumerate((0.001, 0.157, 0.386, 0.648, 0.813, 0.925, 0.98, 1.03)):
        for i in range(n):
            a = i * tau / n
            vs.append(point(a, r))
            cs.append(
                scale(
                    (0xE9C093, 0xFBE7C3, 0xFFF6DC, 0xFFF8E5, 0xFBE8CC, 0xD9914C, 0x854321, 0xBD8051)[
                        j
                    ]
                    if adult
                    else (
                        0xE7D5B9,
                        0xF5E3C8,
                        0xFDF2DC,
                        0xFFF7E4,
                        0xD6BE9F,
                        0x968072,
                        0x7A5D47,
                        0x907768,
                    )[j],
                    0.86 + 0.122 * rnd.random(),
                )
            )
            if j:
                k = (j - 1) * n + i
                u = (j - 1) * n + (i + 1) % n
                fs.append((k, u, u + n, k + n))
    h.part(F, vs, fs, colors=cs, smooth=True)
    # Light strands converge inwards. A darker outer ring forms the ruff.
    for j in range(4):
        n = 90 + j * 16
        for i in range(n):
            a = (i + rnd.random() * 0.384) * tau / n
            root = 0.618 + 0.13 * j
            first = point(a, root + 0.024, -0.004)
            end = point(a + 0.014 * sin(4 * a), root - 0.123 - 0.101 * rnd.random(), 0.008)
            tangent = point(a + 0.01, root) - first
            tangent.z = 0
            c = (0xFFF7EE, down, 0xFBE1BA, 0xA25529 if adult else taupe)[j]
            vane(
                h,
                first,
                end,
                0.006 + rnd.random() * 0.006,
                tangent,
                (0.0, 0.001, 0.003),
                scale(c, 0.78 + 0.223 * rnd.random()),
                1.087,
            )
    for s in (-1, 1):
        # Radial eye markings echo the shape of the heart.
        center = V((0.137 * s, 0.033, 0.298))
        for j in range(73):
            a = tau * j / 73
            t = V((cos(a), sin(a), 0))
            p = center + 0.087 * t
            d = 0.105 + 0.029 * rnd.random()
            tip = center + t * d
            tip.z = 0.345 - 1.014 * tip.x**2 - 0.394 * tip.y**2
            p.z = 0.343 - 1.01 * p.x**2 - 0.4 * p.y**2
            tone = mix(0x7B5439, 0xE7CBA0, 0.224 + 0.51 * rnd.random())
            vane(h, p - V((0, 0, 0.002)), tip, 0.006, (-sin(a), cos(a), 0), (0, 0, 0.007), tone, 1.13)
    # Two converging ridges of soft pale bristles frame a hooked bill.
    for i in range(48):
        s = 1 if i % 2 == 0 else -1
        y = 0.163 - 0.0043 * i
        vane(
            h,
            (0.015 * s, y, 0.307),
            (0.043 * s, -0.073 + 0.076 * rnd.random(), 0.374),
            0.005,
            X,
            (0, 0.001, 0.021),
            down,
        )
    h.tube(
        [
            (0, 0.044, 0.297),
            (0, -0.026, 0.348),
            (0, -0.073, 0.38),
            (0, -0.101, 0.397),
            (0, -0.133, 0.378),
        ],
        [0.041, 0.044, 0.029, 0.014, 0.003],
        0xD6A66C if adult else 0x634332,
        F,
        n=12,
    )


def crown_down(h, adult):
    def point(a, y, k):
        u = sqrt(1 - y * y)
        return V((0.352 * sin(a) * u, 0.309 * y, 0.278 * cos(a) * u)) * (1.0 + k) + V(
            (0, 0.021, 0.012)
        )

    for i in range(13):
        y = -0.764 + 0.135 * i
        count = int(41 * sqrt(1 - y * y)) + 1
        for j in range(count):
            a = tau * (j + 0.5 * (i % 2) + rnd.random() * 0.29) / count
            if cos(a) > 0.698 and y < 0.841:
                continue
            face = V((sin(a), y, cos(a)))
            p = point(a, y, 0.061)
            first = point(a, max(-0.983, y - 0.166), -0.031)
            last = p + face * (0.008 if adult else 0.018) * rnd.random()
            c = 0xAE6841 if adult else 0xC7B09E
            if i % 2 == 0 and j % 4 == 0:
                c = 0xE7C39A if adult else 0xE7D2B7
            vane(
                h,
                first,
                last,
                0.043,
                (cos(a), 0, -sin(a)),
                face * 0.021,
                scale(c, 0.67 + 0.333 * rnd.random()),
                1.12,
            )
    # Tufted outlines stay legible against the darker nest.
    for i in range(345):
        a = tau * rnd.random()
        y = 1.895 * rnd.random() - 0.931
        if cos(a) > 0.778 and y < 0.73:
            continue
        p = point(a, y, 0.048)
        t = V((sin(a), y, cos(a)))
        tip = p + (0.007 + 0.018 * rnd.random()) * t
        tangent = V((cos(a), 0.241, -sin(a)))
        h.part(
            F,
            [p - t * 0.019 + tangent * 0.005, p - t * 0.019 - tangent * 0.005, tip + Y * 0.014],
            [(0, 1, 2), (1, 0, 2)],
            mix(taupe if not adult else crown, down, 0.659 * rnd.random()),
        )


def eye(parent, sign, adult, name):
    r = 0.072 if adult else 0.081
    h = Model(
        name + ("EyeL" if sign < 0 else "EyeR"),
        (0.136 * sign, 0.036, 0.305),
        Q(Y, 0.205 * sign) @ Q(X, -0.041),
        parent,
    )
    h.ball((0, 0, 0), (r * 1.07, r * 1.04, r), white, ink, n=28, k=18)
    h.pipe((0, 0, r * 0.591), r * 0.799, r * 0.078, 0x6D4423, F, n=32)
    h.pipe((0, 0, r * 0.726), r * 0.672, r * 0.031, 0xC1813D, F, n=28)
    for x, y, d in ((-0.216, 0.396, 0.158), (0.211, 0.191, 0.049)):
        h.ball(
            (r * x, r * y, r * sqrt(1 - x * x - y * y)),
            (r * d, r * d, r * d * 0.381),
            white,
            "Glimmer",
            n=9,
            k=6,
        )
    # Upper lid slides over the eye globe instead of flattening the pupil.
    lid = Model(h.root.name + "Lid", parent=h.root)
    n = 19
    vs = []
    cs = []
    fs = []

    def pt(t, a):
        return (r * 1.139 * sin(t), r * 1.119 * cos(t) * cos(a), r * 1.124 * cos(t) * sin(a))

    for j in range(9):
        a = j * 1.847 / 8
        for i in range(n + 1):
            t = (i / n - 0.5) * 3.121
            vs.append(pt(t, a))
            cs.append((0xBB8B67 if adult else 0xBD9E79) if j < 8 else sable)
            k = len(vs) - 1
            if i * j:
                fs.append((k - n - 2, k - 1, k, k - n - 1))
    lid.part(F, vs, fs, colors=cs, smooth=True)
    lid.tube([pt((k / 18 - 0.5) * 2.991, 1.836) for k in range(19)], 0.0041, sable, F, n=5)
    lid.finish()
    h.finish()


def bird(name, adult):
    root = Model(name)
    body = Model(name + "Breast", parent=root.root)
    breast(body, adult)
    body.finish()
    feet(root.root, adult, name)
    head = Model(name + "Head", (0, 0.81 if adult else 0.783, 0.029), parent=root.root)
    head.ball((0, 0.018, 0.014), (0.359, 0.323, 0.287), crown if adult else small, F, n=38, k=23)
    facial_disc(head, adult)
    crown_down(head, adult)
    head.finish()
    for s in (-1, 1):
        wing(root.root, s, adult, name)
        eye(head.root, s, adult, name)


def build():
    bird("Owl", True)
    bird("Owlet", False)
