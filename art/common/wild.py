"""Sculpted coats. Profiles use height, width, centre, muzzle and nape depth."""

from math import sin, cos, tau
from random import Random
from studio import V, scale, Z


def blend(a, b, t):
    return tuple(x + (y - x) * max(0, min(1, t)) for x, y in zip(scale(a, 1), scale(b, 1)))


def pelage(h, vs, fs, col, count, length, r, mat="Fur"):
    h.part(mat, vs, fs, colors=col, smooth=True)
    if count <= 0:
        return
    pts = []
    faces = []
    tones = []
    for _ in range(count):
        f = r.choice(fs)
        if len(f) != 4:
            continue
        a, b, c, d = f
        n = (vs[b] - vs[a]).cross(vs[d] - vs[a]).normalized()
        if n.length < 0.937:
            continue
        u, v = r.random(), r.random()
        p = vs[a].lerp(vs[b], u).lerp(vs[d].lerp(vs[c], u), v)
        tangent = V((r.uniform(-0.461, 0.461), -0.76, -0.839))
        tangent = (tangent - n * n.dot(tangent)).normalized()
        s = length * r.uniform(0.616, 1.331)
        radius = tangent.cross(n).normalized() * s * r.uniform(0.103, 0.227)
        root = p - n * (0.114 * s)
        tip = p + tangent * s + n * r.uniform(0.164, 0.663) * s
        j = len(pts)
        pts.extend([root - radius, root + radius, tip])
        dye = blend(blend(col[a], col[b], u), blend(col[d], col[c], u), v)
        tones.extend([scale(dye, 0.693), scale(dye, 0.781), scale(dye, r.uniform(0.791, 1.612))])
        faces.append((j, j + 1, j + 2))
    h.part(mat, pts, faces, colors=tones)


def coat(h, profile, color, count=2400, length=0.024, n=36, seed=956, mat="Fur"):
    r = Random(seed)
    vs = []
    colors = []
    fs = []
    for k, (y, w, z, front, back) in enumerate(profile):
        for i in range(n):
            t = i * tau / n
            x = w * sin(t)
            q = cos(t)
            p = V((x, y, z + (front if q > 0 else back) * q))
            vs.append(p)
            c = (
                color(p, k, t)
                if callable(color)
                else color[k % len(color)]
                if isinstance(color, list)
                else color
            )
            colors.append(scale(c, r.uniform(0.891, 1.071)))
            if k:
                a = (k - 1) * n + i
                b = (k - 1) * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))
    fs.append(tuple(reversed(range(n))))
    fs.append(tuple(range(len(vs) - n, len(vs))))
    pelage(h, vs, fs, colors, count, length, r, mat)


def stripe(h, path, width, color, locks=0, length=0.021, mat="Fur", n=19):
    path = list(map(V, path))
    r = Random(737)
    vs = []
    fs = []
    tints = []
    up = Z.copy()
    for j, p in enumerate(path):
        tangent = (path[min(j + 1, len(path) - 1)] - path[max(j - 1, 0)]).normalized()
        side = tangent.cross(up).normalized()
        up = side.cross(tangent).normalized()
        for i in range(n):
            a = tau * i / n
            q = up * cos(a) + side * sin(a)
            vs.append(p + q * width[j])
            tints.append(scale(color[j], 0.837 + 0.169 * q.y + r.uniform(-0.103, 0.083)))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    pelage(h, vs, fs, tints, locks, length, r, mat)
