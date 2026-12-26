"""The shape of the instrument, shared by the sand and the Blender model.

Lengths are in metres. X runs across the belly, Z from the scroll (negative)
to the tailpiece (positive), Y up from the sea. The plate that trembles is a
little smaller than the belly, so that its sand never reaches the edge.
"""

import numpy as np

LENGTH, WIDTH = 22.0, 13.2
EDGE = 1.36  # height of the rim above the sea
RISE = 1.02  # height of the arch above the rim
LIP = 0.11  # depth of the channel that runs round inside the rim
# Half of the outline as cubic curves, from the neck round to the end button.
CURVES = [
    [(0, -11.46), (3.35, -11.46), (5.9, -9.55), (5.9, -6.6)],
    [(5.9, -6.6), (5.9, -5.5), (5.36, -4.85), (5.78, -3.76)],
    [(5.78, -3.76), (5.83, -3.63), (5.78, -3.4), (5.64, -3.36)],
    [(5.64, -3.36), (5.12, -3.22), (4.16, -2.1), (4.12, -0.1)],
    [(4.12, -0.1), (4.08, 1.5), (4.95, 2.86), (6.34, 3.02)],
    [(6.34, 3.02), (6.5, 3.04), (6.62, 3.23), (6.58, 3.4)],
    [(6.58, 3.4), (6.26, 4.7), (7.1, 5.6), (7.1, 7.3)],
    [(7.1, 7.3), (7.1, 10.05), (3.95, 11.46), (0, 11.46)],
]


def outline(step=0.06):
    """The rim as an evenly spaced loop, seen from above."""
    half = []
    for a, b, c, d in np.array(CURVES, dtype=float):
        t = np.linspace(0, 1, 400)[:, None]
        half.append(a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t**3)
    half = np.concatenate(half)
    loop = np.concatenate((half, (half * (-1, 1))[::-1]))
    return even(loop, step)


def even(loop, step):
    """Spread the points of a closed loop evenly along it."""
    loop = loop[np.r_[True, np.linalg.norm(np.diff(loop, axis=0), axis=1) > 1e-9]]
    if np.linalg.norm(loop[0] - loop[-1]) > 1e-9:
        loop = np.vstack((loop, loop[:1]))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(loop, axis=0), axis=1))]
    n = int(round(s[-1] / step))
    at = np.linspace(0, s[-1], n, endpoint=False)
    return np.stack([np.interp(at, s, loop[:, i]) for i in (0, 1)], axis=1)


def hole(side, step=0.05):
    """One f-hole. A stem that leans across, with a round eye at either end."""
    stem = np.array(
        [(2.56, -2.68), (2.6, -2.2), (2.42, -1.35), (2.14, -0.3), (1.86, 0.75), (1.55, 1.7), (1.42, 2.22)]
    )
    wide = np.array([0.15, 0.2, 0.27, 0.315, 0.28, 0.2, 0.15])
    t = np.linspace(0, len(stem) - 1, 160)
    k = np.arange(len(stem))
    line = np.stack([spline(k, stem[:, i], t) for i in (0, 1)], axis=1)
    r = spline(k, wide, t)
    # Hooks that lead from the ends of the stem into the eyes.
    hooks = [
        [(2.56, -2.68), (2.53, -2.98), (2.3, -3.03), (2.17, -2.86)],
        [(1.42, 2.22), (1.42, 2.58), (1.7, 2.62), (1.85, 2.42)],
    ]
    discs = [(p, q) for p, q in zip(line, r)]
    for a, b, c, d in np.array(hooks):
        u = np.linspace(0, 1, 40)[:, None]
        path = a * (1 - u) ** 3 + 3 * b * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + d * u**3
        discs += [(p, 0.15 - 0.045 * float(v[0])) for p, v in zip(path, u)]
    discs += [(np.array(p), q) for p, q in EYES]
    c = np.array([p for p, _ in discs])
    q = np.array([q for _, q in discs])
    return trace(lambda p: (np.linalg.norm(p[:, None] - c[None], axis=2) - q).min(1), side, step)


EYES = [((2.14, -2.56), 0.33), ((1.94, 2.2), 0.4)]


def trace(distance, side, step):
    """Follow the zero line of a distance function round an f-hole."""
    h = 0.02
    x, z = np.arange(0.9, 3.1, h), np.arange(-3.4, 3.0, h)
    X, Z = np.meshgrid(x, z)
    d = np.concatenate([distance(b) for b in np.array_split(np.c_[X.ravel(), Z.ravel()], 60)])
    d = d.reshape(X.shape)
    # Nicks halfway down the stem, where the bridge will stand.
    for s in (-1, 1):
        at = np.array([2.1 + s * 0.31, -0.18 + s * 0.06])
        nick = np.abs(Z - at[1]) - 0.075 + 0.5 * np.maximum(0, s * (X - at[0]))
        nick = np.where(np.abs(X - at[0]) < 0.17, nick, 9)
        d = np.minimum(d, nick)
    loop = contour(d, x, z)
    loop = even(loop, step)
    for _ in range(2):
        loop = 0.25 * np.roll(loop, 1, 0) + 0.5 * loop + 0.25 * np.roll(loop, -1, 0)
    return loop * (side, 1)


def contour(d, x, z):
    """The longest zero line on a grid, by marching squares."""
    links = {}
    inside = d < 0
    rows, cols = np.nonzero(
        (inside[:-1, :-1] ^ inside[1:, :-1])
        | (inside[:-1, :-1] ^ inside[:-1, 1:])
        | (inside[1:, 1:] ^ inside[1:, :-1])
        | (inside[1:, 1:] ^ inside[:-1, 1:])
    )

    def cut(a, b):
        f = d[a] / (d[a] - d[b])
        return (x[a[1]] + f * (x[b[1]] - x[a[1]]), z[a[0]] + f * (z[b[0]] - z[a[0]]))

    points = {}
    for i, j in zip(rows, cols):
        ring = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
        ends = []
        for k in range(4):
            a, b = ring[k], ring[(k + 1) % 4]
            if inside[a] != inside[b]:
                key = (min(a, b), max(a, b))
                points[key] = cut(*key)
                ends.append((key, inside[a]))
        for k in range(0, len(ends), 2):
            a, b = ends[k], ends[k + 1]
            start, stop = (a, b) if a[1] else (b, a)
            links[start[0]] = stop[0]
    best = []
    while links:
        key = next(iter(links))
        path = []
        while key in links:
            path.append(points[key])
            key = links.pop(key)
        if len(path) > len(best):
            best = path
    return np.array(best)


def spline(k, y, t):
    """Natural enough cubic through a few knots."""
    m = np.gradient(np.asarray(y, dtype=float))
    i = np.clip(np.floor(t).astype(int), 0, len(k) - 2)
    f = t - i
    h00, h10 = 2 * f**3 - 3 * f**2 + 1, f**3 - 2 * f**2 + f
    h01, h11 = -2 * f**3 + 3 * f**2, f**3 - f**2
    y = np.asarray(y, dtype=float)
    return h00 * y[i] + h10 * m[i] + h01 * y[i + 1] + h11 * m[i + 1]


def within(loop, x, z):
    """Which points of a grid lie inside a loop."""
    X, Z = np.meshgrid(x, z)
    odd = np.zeros(X.shape, dtype=bool)
    a, b = loop, np.roll(loop, -1, 0)
    for (x0, z0), (x1, z1) in zip(a, b):
        if z0 == z1:
            continue
        rows = np.nonzero((z >= min(z0, z1)) & (z < max(z0, z1)))[0]
        if len(rows):
            at = x0 + (z[rows] - z0) / (z1 - z0) * (x1 - x0)
            odd[rows] ^= X[rows] > at[:, None]
    return odd


def ramp(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def away(loop, X, Z):
    """Distance of every grid point to a loop."""
    p = np.c_[np.ravel(X), np.ravel(Z)]
    a, b = loop, np.roll(loop, -1, 0)
    e = b - a
    best = np.full(len(p), 9e9)
    for part in np.array_split(np.arange(len(loop)), max(1, len(loop) // 24)):
        w = p[:, None] - a[part][None]
        t = np.clip((w * e[part]).sum(2) / (e[part] ** 2).sum(1), 0, 1)
        best = np.minimum(best, ((w - t[..., None] * e[part]) ** 2).sum(2).min(1))
    return np.sqrt(best).reshape(np.shape(X))


def arch(x, z):
    """Height of the bare belly over a grid. It is full along the middle, falls
    away to a shallow channel, and lifts again to the rim."""
    rim = outline(0.1)
    ins = within(rim, x, z)
    X, Z = np.meshgrid(x, z)
    d = np.where(ins, away(rim, X, Z), 0)
    # A soap film over the outline gives the cross arches their even sweep.
    # Start from a coarse one and refine it.
    film = np.zeros(X.shape)
    h = x[1] - x[0]
    for skip in (8, 4, 2, 1):
        m = ins[::skip, ::skip]
        f = film[::skip, ::skip] * m
        w = (h * skip) ** 2
        for _ in range(700 if skip > 1 else 1500):
            g = np.zeros_like(f)
            g[1:-1, 1:-1] = 0.25 * (f[:-2, 1:-1] + f[2:, 1:-1] + f[1:-1, :-2] + f[1:-1, 2:] + w)
            f = g * m
        i = np.clip(np.arange(X.shape[0]) / skip, 0, m.shape[0] - 1)
        j = np.clip(np.arange(X.shape[1]) / skip, 0, m.shape[1] - 1)
        a, b = np.floor(i).astype(int), np.floor(j).astype(int)
        c, e = np.minimum(a + 1, m.shape[0] - 1), np.minimum(b + 1, m.shape[1] - 1)
        u, v = (i - a)[:, None], (j - b)[None]
        film = (f[a][:, b] * (1 - u) + f[c][:, b] * u) * (1 - v) + (f[a][:, e] * (1 - u) + f[c][:, e] * u) * v
    middle = film.max(axis=1, keepdims=True)
    s = np.where(middle > 1e-6, film / np.maximum(middle, 1e-6), 0)
    along = np.maximum(0, 1 - np.abs((z + 0.2) / 11.7) ** 3.1)[:, None]
    # The film grows by about two metres for every metre in from the rim.
    body = RISE * along**0.8 * s**1.3 * ramp(0, 3.4, film)
    channel = LIP * ramp(0.35, 1.5, film) * (1 - ramp(1.5, 5.2, film))
    return EDGE + body - channel, d, ins
