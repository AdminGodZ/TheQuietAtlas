"""Small details shared by the island animals, in their own local coordinates."""

from math import cos, pi, sin, tau
from random import Random
from studio import V, Q, Z, bez, scale, white
from wild import blend


def iris(
    h,
    at,
    radius,
    colour,
    *,
    q=None,
    depth=0.81,
    pupil=0.54,
    shape=(1, 1),
    height=1,
    mat="Lacquer",
    count=36,
    glint=None,
    shine=1,
):
    """A domed cornea with a radial iris, a dark limbal ring and two reflections.

    The pupil can be elliptical while the outer border remains round. All
    highlights are on the dome so the eye also reads correctly in profile. A smaller
    shine makes an animal look wilder.
    """
    q = q or Q()
    centre = V(at)
    dark = 0x080714
    pts, shades, faces = [], [], []
    rings = (
        0,
        pupil * 0.91,
        pupil,
        pupil + 0.038,
        (pupil + 0.93) * 0.5,
        0.891,
        0.975,
        1.09,
        1.41,
        1.85,
        2.31,
    )
    streak = Random(291)
    grain = [streak.uniform(0.64, 1.32) for _ in range(count)]
    for j, theta in enumerate(rings):
        f = max(0, min(1, (0.975 - theta) / (0.975 - pupil)))
        for k in range(count):
            a = tau * k / count
            x, y = cos(a), sin(a)
            r = theta * (1 - f + f / ((x / shape[0]) ** 2 + (y / shape[1]) ** 2) ** 0.5)
            pts.append((radius * sin(r) * x, radius * sin(r) * height * y, radius * depth * cos(r)))
            if 3 <= j <= 6:
                value = (1.23, 0.94, 0.62, 0.14)[j - 3]
                shades.append(scale(colour, value * grain[k] * (0.91 - 0.47 * y)))
            else:
                shades.append(dark if j <= 2 else 0x130E1A)
            if j:
                u, v = (j - 1) * count + k, (j - 1) * count + (k + 1) % count
                faces.append((u, u + count, v + count, v) if j > 1 else (u, u + count, v + count))
    h.part(mat, pts, faces, colors=shades, at=at, rot=q, smooth=True)
    for x, y, r in [(-0.321, 0.383, 0.142 * shine), (0.29, -0.196, 0.058 * shine)]:
        p = V((x, y * height, depth * ((1 - x * x - y * y) ** 0.5 + 0.018)))
        h.ball(
            centre + q @ p * radius,
            (radius * r, radius * r * 1.07, radius * r * 0.41),
            white,
            glint or mat,
            q,
            n=9,
            k=6,
        )


def vane(h, a, b, c, front, w, colour, *, tip=None, mat="Lacquer", shaft=True, n=9):
    """A swept, cambered plume with asymmetric vanes and a raised rachis."""
    a, b, c, front = map(V, (a, b, c, front))
    pts, faces, shades, rib = [], [], [], []
    for j in range(n + 1):
        t = j / n
        centre = bez(a, a.lerp(b, 0.82), b.lerp(c, 0.23), c, t)
        d = (b - a).lerp(c - b, t).normalized()
        side = front.cross(d).normalized()
        normal = d.cross(side)
        width = w * (0.016 + sin(pi * t**1.36) ** 0.574)
        rib.append(centre + normal * width * 0.303)
        tone = blend(colour, tip, max(0, (t - 0.72) / 0.16)) if tip else colour
        for i in range(8):
            f = cos(i * tau / 8)
            pts.append(
                centre
                + width
                * (
                    side * (f - 0.123 * abs(f))
                    + normal * (0.31 * sin(i * tau / 8) - 0.109 * abs(f))
                )
            )
            shades.append(scale(tone, (0.52 + 0.57 * t) * (1.1 - 0.289 * abs(f))))
            if j:
                u, v = j * 8 + i, j * 8 + (i + 1) % 8
                faces.append((u - 8, v - 8, v, u))
    faces.extend([tuple(range(7, -1, -1)), tuple(range(8 * n, 8 * n + 8))])
    h.part(mat, pts, faces, colors=shades, smooth=True)
    if shaft:
        h.tube(
            rib[:-1],
            [w * (0.044 - 0.039 * i / n) for i in range(n)],
            blend(colour, 0xFFF5CD, 0.16),
            mat,
            4,
        )


def whiskers(h, base, span, colour=0xFFF0CB, mat="Lacquer", count=8):
    """Two staggered rows rooted in the whisker pads."""
    random = Random(842)
    for s in [-1, 1]:
        for j in range(count):
            p = V(
                (
                    s * (base[0] + (j % 3) * 0.047 * span),
                    base[1] + span * (j / count - 0.5) * 0.144,
                    base[2] - span * (j % 3) * 0.02,
                )
            )
            end = p + span * V(
                (
                    s * random.uniform(0.68, 1.04),
                    0.52 * j / count - 0.36,
                    random.uniform(-0.3, 0.16),
                )
            )
            up = V((0, 0.147, 0.121)) * span
            h.ball(p, (span * 0.019,) * 3, 0x432634, mat, n=6, k=4)
            h.tube(
                [
                    bez(
                        p,
                        p.lerp(end, 0.33) + up,
                        end + up - V((s * span * 0.257, 0, 0)),
                        end,
                        i / 9,
                    )
                    for i in range(10)
                ],
                [span * 0.007 * (1 - i * 0.102) for i in range(10)],
                colour,
                mat,
                4,
            )


# Defer just the combed surfaces until after the textured props have been
# packed. The named parts are mounted on their original pivots in Three.
_coats = {}


def groom(model, clay, paint, triangles=7100):
    from sculpt import flatten

    points, faces, normals = clay.skin(triangles, 2)
    tones, length, direction = paint(points, normals)
    _coats[model.root.name + "Coat"] = (points, faces, tones, length, flatten(direction, normals))
    return points, faces


def skins():
    from studio import frame
    from sculpt import pelt

    for name, skin in _coats.items():
        pelt(frame(name), *skin)
    return tuple(_coats)


def brush(h, path, radii, colour, length, segments=24):
    """Comb a tapering tail parallel to its centreline in the bind pose."""
    from sculpt import Clay, along, curve
    import numpy as np

    line = curve([(*p, r) for p, r in zip(path, radii)], segments)
    extent = line[:, 3, None] + 0.044
    c = Clay(
        (line[:, :3] - extent).min(axis=0), (line[:, :3] + extent).max(axis=0), max(radii) * 0.099
    )
    for a, b in zip(line, line[1:]):
        c.press(a[:3], b[:3], a[3], b[3], soft=0.26 * max(radii))

    def paint(p, n):
        t, d = along(p, line)
        return colour(p, t), np.ones(len(p)) * length, d

    groom(h, c, paint, 3600)


def lip(h, surface, top, corner, width, colour):
    """A forked lip drawn on the final muzzle, following its actual contour."""
    from mathutils.bvhtree import BVHTree

    tree = BVHTree.FromPolygons(*surface)

    def at(x, y):
        return tree.ray_cast((x, y, 2), -Z)[0] + Z * width * 0.21

    h.tube([at(0, top + (corner - top) * k / 8) for k in range(9)], width, colour, "Lacquer", 6)
    for s in [-1, 1]:
        n = 14
        path = [
            at(s * width * 19 * k / n, corner - width * 5 * sin(pi * k / n) + width * k / n)
            for k in range(n + 1)
        ]
        h.tube(
            path, [width * (1 - 0.71 * (k / n) ** 2) for k in range(n + 1)], colour, "Lacquer", 6
        )
