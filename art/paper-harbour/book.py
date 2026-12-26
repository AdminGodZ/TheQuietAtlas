"""The book itself: cloth boards, brass corners, sewn blocks and a silk ribbon."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from mathutils import Matrix as M, Vector as V
from card import Card, fine
from draw import arc, disc, drift, rect, rounded, spline
import studio

# Lies on the table: x to the right, y away from the reader, z up.
LAY = M(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))


def sizes():
    b = studio.dims["book"]
    return b["wide"], b["deep"], b["block"], b["board"], b["lip"]


def at(y):
    return M.Translation((0, y, 0)) @ LAY


def star(x, y, r, n=8, inner=0.42, turn=0):
    return [
        (x + (r if i % 2 == 0 else r * inner) * sin(turn + pi * i / n), y + (r if i % 2 == 0 else r * inner) * cos(turn + pi * i / n))
        for i in range(2 * n)
    ]


def band(points, w):
    """A ribbon of constant width along a line, as one outline."""
    p = np.asarray(points, dtype=float)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    n = np.stack((-t[:, 1], t[:, 0]), axis=1) * w / 2
    return [tuple(q) for q in np.concatenate((p + n, (p - n)[::-1]))]


def stamping(card, w, h, z, side):
    """Gold on the outside of a board, seen from below while the book is open."""
    # The outside faces down, so the drawing is laid mirrored on the lower face.
    under = M.Translation((side * w / 2, z, 0)) @ M(((side, 0, 0, 0), (0, 0, -1, 0), (0, -side, 0, 0), (0, 0, 0, 1)))

    def foil(outline, holes=(), long=False):
        # Long lines need points on their way to follow a bending cover.
        fit = [fine(q, 0.8) for q in holes] if long else holes
        card.sheet(outline, fit, z=0.012, t=0.016, mat="Foil", place=under, bevel=0.005, grid=0.8 if long else None)

    # Every stamp is drawn upright in a frame w across and h high.
    a, b = w / 2, h / 2
    for inset, thick in ((0.55, 0.07), (0.72, 0.025), (1.12, 0.035)):
        r = 0.34 if inset < 1 else 0.9
        foil(
            rounded(rect(-a + inset, -b + inset, w - 2 * inset, h - 2 * inset), r, 9),
            [rounded(rect(-a + inset + thick, -b + inset + thick, w - 2 * inset - 2 * thick, h - 2 * inset - 2 * thick), r - thick, 9)],
            long=True,
        )
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = sx * (a - 1.42), sy * (b - 1.42)
            foil(star(cx, cy, 0.3, 4, 0.3))
            for k in range(3):
                t = atan2(-sy, -sx) + (k - 1) * 0.62
                foil(disc(cx + 0.46 * cos(t), cy + 0.46 * sin(t), 0.035, 10))
    # A lighthouse over two waves, with its light and a ring around it.
    y0 = 0.35
    foil(disc(0, y0, 2.35, 72), [disc(0, y0, 2.27, 72)])
    foil(disc(0, y0, 2.18, 72), [disc(0, y0, 2.155, 72)])
    tower = [(-0.36, -1.1), (0.36, -1.1), (0.22, 0.62), (-0.22, 0.62)]
    holes = [[(-0.33 + 0.02 * k, -0.86 + 0.42 * k), (0.33 - 0.02 * k, -0.86 + 0.42 * k), (0.31 - 0.02 * k, -0.68 + 0.42 * k), (-0.31 + 0.02 * k, -0.68 + 0.42 * k)] for k in range(3)]
    foil([(x, y + y0) for x, y in tower], [[(x, y + y0) for x, y in q] for q in holes])
    foil(rounded(rect(-0.34, y0 + 0.66, 0.68, 0.07), 0.03))
    foil(rect(-0.17, y0 + 0.77, 0.34, 0.3), [disc(0, y0 + 0.92, 0.1, 18)])
    foil([(-0.27, y0 + 1.11), (0.27, y0 + 1.11), (0, y0 + 1.42)])
    for s in (-1, 1):
        for k in range(5):
            t = (k - 2) * 0.23 + 0.06
            c, e = cos(t) * s, sin(t)
            r0, r1 = 0.42, (1.75 if k % 2 == 0 else 1.3)
            foil([(r0 * c - 0.012 * e, y0 + 0.92 + r0 * e), (r1 * c - 0.05 * e, y0 + 0.92 + r1 * e + 0.03), (r1 * c + 0.05 * e, y0 + 0.92 + r1 * e - 0.03)]
                 if hypot(r1 * c, 0.92 + r1 * e) < 2.05 else
                 [(r0 * c, y0 + 0.92 + r0 * e), (1.12 * c, y0 + 0.92 + 1.12 * e + 0.03), (1.12 * c, y0 + 0.92 + 1.12 * e - 0.03)])
    for k, half in ((0, 1.72), (1, 1.4), (2, 0.92)):
        y = y0 - 1.24 - 0.25 * k
        line = [(x, y + 0.075 * sin(x * tau / 0.62 + k * 1.6)) for x in np.linspace(-half, half, 60)]
        foil(band(line, 0.055))
    for k in range(9):
        t = pi * (0.12 + 0.76 * k / 8)
        foil(star(1.9 * cos(t), y0 + 1.9 * sin(t) * 0.98, 0.07 if k % 2 else 0.11, 4, 0.36))


def corner(card, x, y, sx, sy, z, t):
    """A folded brass cap that keeps the corner of a board."""
    r, g = 1.02, 0.026
    face = [(0, 0), (r, 0)] + [(r - 0.16, 0.06)] + spline([(r - 0.16, 0.06), (0.5, 0.2), (0.38, 0.38), (0.2, 0.5), (0.06, r - 0.16)], 6)[1:] + [(0, r)]
    face = [(x - sx * (a - g), y - sy * (b - g)) for a, b in face]
    face = rounded(face, 0.05, 3)
    card.sheet(face, z=z + g, t=g, mat="Brass", place=LAY, bevel=0.009)
    card.sheet(face, z=z - t, t=g, mat="Brass", place=LAY, bevel=0.009)
    for a, b in (((0, 0), (r, 0)), ((0, 0), (0, r))):
        p = [(x - sx * (q[0] - g), y - sy * (q[1] - g)) for q in (a, b)]
        (ax, ay), (bx, by) = p
        dx, dy = bx - ax, by - ay
        n = hypot(dx, dy)
        out = (-sx if b[0] == 0 else 0, -sy if b[0] else 0)
        wall = M(((dx / n, 0, -out[0], ax), (0, 1, 0, 0), (-dy / n, 0, out[1], -ay), (0, 0, 0, 1)))
        card.sheet(rect(0, z - t - g * 0.5, n, t + g), z=0.004, t=g, mat="Brass", place=wall, bevel=0.006)
        # A struck line around the side, and the nails that hold it.
        y0, high = z - t + 0.028, t - 0.05
        frame, hollow = rect(0.07, y0, n - 0.14, high), rect(0.088, y0 + 0.018, n - 0.176, high - 0.036)
        card.sheet(frame, [hollow], z=0.012, t=0.01, mat="Brass", place=wall, bevel=0.003)
        for u in (0.2, 0.5, 0.8):
            card.sheet(disc(n * u, y0 + high / 2, 0.026, 14), z=0.02, t=0.018, mat="Brass", place=wall, bevel=0.007)
    # A raised rim, struck into the metal, and a pin through a small star.
    def struck(near, far, curve):
        line = [(near, near), (far, near)] + spline([(far, near), *curve, (near, far)], 7)[1:]
        return [(x - sx * a, y - sy * b) for a, b in line]

    rim = struck(0.05, 0.62, [(0.43, 0.135), (0.3, 0.3), (0.135, 0.43)])
    core = struck(0.08, 0.5, [(0.385, 0.145), (0.272, 0.272), (0.145, 0.385)])
    card.sheet(rim, [core], z=z + g + 0.012, t=0.014, mat="Brass", place=LAY, bevel=0.005)
    px, py = x - sx * 0.17, y - sy * 0.17
    card.sheet(star(px, py, 0.085, 4, 0.4, pi / 4), z=z + g + 0.012, t=0.014, mat="Brass", place=LAY, bevel=0.004)
    n, k = 16, 4
    verts, faces = [], []
    for j in range(k + 1):
        e = j / k * pi / 2
        for i in range(n):
            verts.append((px + 0.034 * cos(e) * cos(tau * i / n), z + g + 0.012 + 0.024 * sin(e), -(py + 0.034 * cos(e) * sin(tau * i / n))))
    for j in range(k):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    card.solid(verts, faces, mat="Brass")


def board(name, side):
    """One cover. Its hinge is at x = 0 and its upper face, which holds the pages, at 0."""
    wide, deep, _, thick, lip = sizes()
    c = Card(name)
    w, h = wide + lip, deep + 2 * lip
    x0 = min(0, side * w)
    outline = rounded(rect(x0, -h / 2, w, h), 0.13, 5)
    cloth = dict(mat="Linen", edge="#c93f28", tone="#ffffff", grid=1.1)
    c.sheet(outline, z=0, t=thick, place=LAY, bevel=0.045, **cloth)
    # The cloth is turned in over the board, and a printed sheet hides its edge.
    paste = rounded(rect(min(side * 0.02, side * (w - 0.17)), -h / 2 + 0.17, w - 0.19, h - 0.34), 0.05, 3)
    c.sheet(paste, z=0.012, t=0.012, tone="#e9d7ae", place=LAY, grid=1.1)
    for sy in (-1, 1):
        corner(c, side * w, sy * h / 2, side, sy, 0, thick)
    stamping(c, w, h, -thick, side)
    return c


def spine():
    """Turns about the hinge of the left cover, at x = 0."""
    _, deep, block, thick, lip = sizes()
    c = Card("Spine")
    h, w = deep + 2 * lip, 2 * block
    # Slightly rounded, with the cords of the sewing under the cloth.
    def across(y):
        near = min(abs(y - (k - 2) * h / 5.4) for k in range(5))
        return 0.052 * max(0, 1 - (near / 0.13) ** 2) ** 0.5
    ys = sorted({*np.linspace(-h / 2, h / 2, 30)} | {(k - 2) * h / 5.4 + o for k in range(5) for o in np.linspace(-0.14, 0.14, 11)})
    e = 0.085
    profile = arc(-e, 0, thick * 1.03, pi, 1.5 * pi, 6) + [(w * t, -thick * (1 + 0.32 * sin(pi * t))) for t in np.linspace(0.08, 0.92, 11)] + arc(w + e, 0, thick * 1.03, 1.5 * pi, tau, 6)
    verts, faces = [], []
    k = len(profile)
    centre = (w / 2, 0)
    for y in ys:
        for x, z in profile:
            e = hypot(x - centre[0], z - centre[1] - 0.4)
            o = across(y)
            verts.append((x + (x - centre[0]) / e * o, z + (z - centre[1] - 0.4) / e * o, -y))
    for j in range(len(ys) - 1):
        for i in range(k - 1):
            a = j * k + i
            faces.append((a, a + k, a + k + 1, a + 1))
    c.solid([(x, y, z) for x, y, z in verts], faces, mat="Linen", tone="#ffffff")
    top = [verts[i] for i in range(k)]
    # The ends, fanned out from the middle of the open side.
    for j, ring in enumerate((top, verts[(len(ys) - 1) * k :])):
        hub = [(w / 2, 0, ring[0][2])]
        fan = [(0, i + 1, i + 2) if j else (0, i + 2, i + 1) for i in range(k - 1)]
        c.solid(hub + ring, fan, mat="Linen", smooth=False)
        c.solid(hub + ring, [q[::-1] for q in fan], mat="Linen", smooth=False)
    c.sheet(rect(0.0, -h / 2 + 0.02, w, h - 0.04), z=0.004, t=0.012, tone="#8a7350", place=LAY)
    for q in range(5):
        y = (q - 2) * h / 5.4
        for o in (-0.24, 0.24):
            c.tube([(x + (x - centre[0]) * 0.012, z - 0.006, -(y + o)) for x, z in profile[1:-1]], 0.016, mat="Foil", n=5)
    return c


def block(name, side):
    """Half of the pages as they lie when the book is shut. A slant is added in the game."""
    wide, deep, high, _, _ = sizes()
    c = Card(name)
    r = Random(71 if side > 0 else 40)
    n = 13
    lift = high / n
    along = []
    # Around three sides. The fourth is sewn.
    m1, m2 = 64, 92
    for i in range(m1):
        along.append((wide * i / m1, -deep / 2, 0, -1))
    for i in range(m2):
        along.append((wide, -deep / 2 + deep * i / m2, 1, 0))
    for i in range(m1 + 1):
        along.append((wide * (1 - i / m1), deep / 2, 0, 1))
    total = len(along)
    s = np.arange(total)
    waves = [drift(s / 9.0, np.full(total, k * 0.21), 1.7, 31 + int(side)) for k in range(n + 1)]
    for k in range(n):
        inset = r.uniform(-0.012, 0.024) + (0.02 if k in (0, n - 1) else 0)
        ragged = drift(s * 1.0, np.full(total, k * 3.1), 1.3, 60 + k) * 0.011
        verts = []
        for i, (x, y, nx, ny) in enumerate(along):
            corner = min(1, hypot(max(0, x - wide + 0.35), max(0, abs(y) - deep / 2 + 0.35)) / 0.35)
            o = -inset + ragged[i]
            sway = (0.55 + 0.45 * corner)
            y0 = -high + lift * k + (0.018 * waves[k][i] * sway if k else 0) + 0.004
            y1 = -high + lift * (k + 1) + (0.018 * waves[k + 1][i] * sway if k < n - 1 else -0.012) - 0.005
            px, py = side * (x + nx * o), y + ny * o
            qx, qy = side * (x + nx * (o - 0.05)), y + ny * (o - 0.05)
            verts += [(qx, y0, -qy), (px, y0 + 0.004, -py), (px, y1 - 0.004, -py), (qx, y1, -qy)]
        faces = []
        for i in range(total - 1):
            for j in range(3):
                a, b = i * 4 + j, (i + 1) * 4 + j
                q = (a, b, b + 1, a + 1)
                faces.append(q if side > 0 else q[::-1])
        tone = ["#fbf5e6", "#f6edd7", "#fffaf0", "#f1e6cb"][r.randrange(4)]
        c.solid(verts, faces, tone, mat="Stock")
    # A dark core, so that no light falls through between the sheets.
    e = 0.045
    c.sheet(rect(min(0, side * (wide - e)), -deep / 2 + e, wide - e, deep - 2 * e), z=-0.09, t=high - 0.1, tone="#cbb68d", edge="#7d6746", mat="Stock", place=LAY, bevel=0.002, grid=1.1)
    # Headbands: silk wound over a cord, red and white.
    for sy in (-1, 1):
        for k in range(17):
            y = -high * (k + 0.5) / 17
            col = "#d8432b" if k % 4 < 2 else "#f7ecd3"
            c.tube([(side * (0.02 + 0.075 * cos(a)), y, -(sy * (deep / 2 + 0.035 + 0.055 * sin(a)))) for a in np.linspace(-1.4, 4.4, 9)], high / 34 * 1.12, col, n=5, caps=False)
    return c


def sewing():
    """Waxed thread through five stations, right in the fold."""
    c = Card("Sewing")
    marks = [-5.2, -3.5, -1.75, 0.0, 1.75, 3.5, 5.2]
    for a, b in zip(marks[::2], marks[1::2]):
        path = [(0.012 * sin(t * 9), 0.028 + 0.012 * sin(pi * t) - (0.09 if t in (0, 1) else 0), -(a + (b - a) * t)) for t in np.linspace(0, 1, 25)]
        c.tube(path, 0.027, "#f0dfb8", n=9, strands=3, twist=34)
    for m in marks:
        c.sheet(disc(0, m, 0.06, 14), z=0.012, t=0.01, tone="#6d5a44", place=LAY)
    # A knot with two loose ends.
    y = marks[-2]
    c.tube([(0.03 * cos(t), 0.05 + 0.012 * sin(2 * t), -(y + 0.03 * sin(t))) for t in np.linspace(0, tau * 1.4, 22)], 0.021, "#f0dfb8", n=8, strands=3, twist=34)
    for s, e in ((-1, 0.42), (1, 0.33)):
        c.tube([(s * 0.02 + s * e * t * 0.55, 0.05 + 0.05 * sin(pi * t) * (1 - t) - 0.022 * t, -(y - 0.02 - e * t + 0.05 * sin(5 * t))) for t in np.linspace(0, 1, 14)], 0.019, "#f0dfb8", n=8, strands=3, twist=34)
    return c


def ribbon():
    """Silk, laid into the fold. It hangs over the edge, dips into the sea and floats."""
    c = Card("Ribbon")
    z1 = sizes()[1] / 2
    line = spline(
        [(-0.02, 0.0, -1.7), (-0.1, 0.05, -0.6), (-0.27, 0.055, 0.7), (-0.42, 0.05, 2.2), (-0.51, 0.06, 3.6), (-0.55, 0.055, 4.7), (-0.57, 0.06, z1 - 0.5), (-0.58, 0.1, z1 - 0.02),
         (-0.6, -0.06, z1 + 0.26), (-0.65, -0.42, z1 + 0.45), (-0.72, -0.6, z1 + 0.72), (-0.84, -0.7, z1 + 1.15),
         (-1.05, -0.71, z1 + 1.72), (-1.5, -0.7, z1 + 2.22), (-2.05, -0.715, z1 + 2.5), (-2.72, -0.7, z1 + 2.62), (-3.4, -0.71, z1 + 2.95)],
        9,
    )
    k = 17
    half = 0.24
    verts, faces = [], []
    n = len(line)
    prev = V((1, 0, 0))
    for i, p in enumerate(line):
        p = V(p)
        t = (V(line[min(n - 1, i + 1)]) - V(line[max(0, i - 1)])).normalized()
        flatway = V((t.x, 0, t.z))
        side = V((t.z, 0, -t.x)).normalized() if flatway.length > 0.2 else prev
        side = (side * 0.55 + prev * 0.45).normalized()
        prev = side
        up = side.cross(t)
        if up.y < 0:
            up = -up
        s = i / (n - 1)
        for j in range(k):
            u = 2 * j / (k - 1) - 1
            cut = 0.34 * (1 - abs(u)) * max(0, (s - 0.975) / 0.025)
            wave = 0.02 * sin(9 * s * tau + 1.2 * u) * min(1, 6 * s) * (0.5 + s)
            q = p + side * u * half * (0.12 + 0.88 * min(1, 5.2 * s) ** 1.4) - t * cut + up * (0.018 * u * u + wave * u)
            verts.append(tuple(q))
    for i in range(n - 1):
        for j in range(k - 1):
            a = i * k + j
            faces.append((a, a + 1, a + k + 1, a + k))
    tones = []
    for i in range(n):
        for j in range(k):
            u = abs(2 * j / (k - 1) - 1)
            tones.append("#c08a2c" if u > 0.95 else "#f6e3b8" if 0.6 < u < 0.8 else "#dfa843")
    c.solid(verts, faces, tones=tones, mat="Silk")
    return c


def build():
    board("CaseLeft", -1)
    board("CaseRight", 1)
    spine()
    block("BlockLeft", -1)
    block("BlockRight", 1)
    sewing()
    ribbon()
