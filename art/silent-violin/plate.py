"""Works out how the belly trembles and where its sand comes to rest.

The belly is computed as a stiff plate with a bass bar, a soundpost and two
f-holes. Nine of its resonances are the nine notes of the island. For each of
them this finds the lines that stay still, piles sand along them, and gives
every grain a place to rest. A grain keeps close to where it lay before, so
that changing the note moves the sand and does not redraw it.

  python3 art/silent-violin/plate.py            needs numpy and scipy

Writes src/assets/silent-violin/plate.bin. The lines themselves are part of the
puzzle. They were computed once, are kept in layout.json, and are only compared.
"""

import gzip
import json
from pathlib import Path
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
import form

ROOT = Path(__file__).resolve().parents[2]
layout = json.loads((ROOT / "src/levels/silent-violin/layout.json").read_text())
MODES = [10, 12, 13, 15, 17, 19, 21, 23, 25]
h = layout["step"]
sand = np.array([[[int(c) for c in row] for row in n] for n in layout["sand"]])
xs = layout["left"] + h * np.arange(sand.shape[2])
zs = layout["far"] + h * np.arange(sand.shape[1])
GRAINS = 52000
FINE = 0.05
REACH = (7.2, 11.6)
fx = np.linspace(-REACH[0], REACH[0], 289)
fz = np.linspace(-REACH[1], REACH[1], 465)
rng = np.random.default_rng(2140)


def resonances():
    """The displacement of the plate, from -1 to 1, one grid for each note."""
    long, wide = form.LENGTH, form.WIDTH
    ys = np.arange(-long / 2 - 0.4, long / 2 + 0.4, h)
    across = np.arange(-wide / 2 - 0.4, wide / 2 + 0.4, h)
    t = [-1, -0.985, -0.95, -0.88, -0.75, -0.6, -0.45, -0.33, -0.25, -0.12, 0]
    t += [0.1, 0.18, 0.28, 0.4, 0.55, 0.7, 0.82, 0.92, 0.97, 1]
    w = [0, 0.30, 0.52, 0.76, 0.95, 1, 0.955, 0.83, 0.66, 0.575, 0.56]
    w += [0.585, 0.66, 0.735, 0.80, 0.81, 0.76, 0.65, 0.45, 0.27, 0]
    half = PchipInterpolator(t, w)
    X, Y = np.meshgrid(across, ys)
    inside = (np.abs(Y) < long / 2) & (np.abs(X) < half(np.clip(Y / (long / 2), -1, 1)) * wide / 2)

    def slit(side):
        u = (Y - 0.2) / 2.9
        middle = side * (2.05 + 0.35 * np.sin(u * 2.2))
        return (np.abs(u) < 1) & (np.abs(X - middle) < 0.33 + 0.18 * (np.abs(np.abs(u) - 0.85) < 0.14))

    mask = inside & ~(slit(1) | slit(-1))
    index = -np.ones(mask.shape, int)
    index[mask] = np.arange(mask.sum())
    n = mask.sum()

    def laplace(kx, ky):
        r, c, v = [], [], []
        for dy, dx, k in ((0, 1, kx), (1, 0, ky)):
            both = mask & np.roll(mask, (-dy, -dx), (0, 1))
            i, j, o = index[both], np.roll(index, (-dy, -dx), (0, 1))[both], k[both]
            r += [i, j, i, j]
            c += [j, i, i, j]
            v += [o, o, -o, -o]
        return sp.csr_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), (n, n)) / h / h

    bar = (X > -2.0) & (X < -1.0) & (np.abs(Y + 0.6) < 7.6)
    post = np.hypot(X - 1.3, Y + 2.6) < 0.8
    a = laplace(np.where(bar, 1.35, 1.0) + 0.9 * post, np.where(bar, 3.9, 2.6) + 1.4 * post)
    val, vec = sl.eigsh((a.T @ a).tocsc() + 1e-6 * sp.eye(n), k=26, sigma=0, v0=np.ones(n))
    vec = vec[:, np.argsort(val)]
    u = np.zeros((len(MODES),) + mask.shape)
    for i, k in enumerate(MODES):
        u[i][mask] = vec[:, k]
        # Which way a resonance swings first is free. Let the largest be up.
        u[i] /= u[i].flat[np.abs(u[i]).argmax()]
    return u[:, ::-1], mask[::-1]


def lines(u, mask):
    """The still lines, found the way the puzzle was made."""
    slope = np.hypot(*np.gradient(u, h))
    near = mask & (np.abs(u) / (slope + 0.02) < 0.36)
    found, count = nd.label(near, np.ones((3, 3)))
    size = nd.sum(near, found, range(count + 1)) * h * h
    return size[found] * near > 1.6


def enlarge(u, mask, order=3):
    """A grid of the plate at the finer step, continued smoothly past the edge."""
    spread = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    full = u[tuple(spread)]
    full = np.where(mask, full, nd.gaussian_filter(full, 1.2))
    Z, X = np.meshgrid((fz - zs[0]) / h, (fx - xs[0]) / h, indexing="ij")
    return nd.map_coordinates(full, [Z, X], order=order, mode="nearest")


def ridge(u, mask, pieces, open_plate):
    """Height of the piled sand in metres. It lies at one slope everywhere, so
    a wide stretch is also a high one. Worked out on a grid twice as fine."""
    big = nd.zoom(enlarge(u, mask), 2, order=1)[:-1, :-1]
    room = nd.zoom(open_plate.astype(float), 2, order=1)[:-1, :-1] > 0.5
    slope = np.hypot(*np.gradient(big, FINE / 2))
    # Where the plate bends only a little there is more room for sand to rest.
    room_for = np.clip(np.sqrt(slope[room].mean() / (slope + 0.02)), 0.8, 1.5)
    away = np.abs(big) / (slope + 0.02)
    near = away < 0.22 * room_for
    rows, cols = big.shape
    Z = (-REACH[1] + np.arange(rows) * FINE / 2 - zs[0]) / h
    X = (-REACH[0] + np.arange(cols) * FINE / 2 - xs[0]) / h
    Z, X = np.meshgrid(Z, X, indexing="ij")
    out = np.zeros(big.shape)
    first, second = np.full(big.shape, 9.0), np.full(big.shape, 9.0)
    for k in range(1, pieces.max() + 1):
        cells = (pieces == k).astype(float)
        far = nd.distance_transform_edt(nd.map_coordinates(cells, [Z, X], order=0) < 0.5) * FINE / 2
        first, second = np.minimum(first, far), np.minimum(second, np.maximum(first, far))
        soft = nd.gaussian_filter(nd.map_coordinates(cells, [Z, X], order=1), 4)
        close = nd.map_coordinates(nd.maximum_filter(cells, 3), [Z, X], order=0) > 0.5
        other = nd.map_coordinates(((pieces > 0) & (pieces != k)).astype(float), [Z, X], order=0) > 0.5
        body = near & close & (soft > 0.16) & ~other & room
        # Round the steps of the grid off before measuring how far in it is.
        inner = nd.distance_transform_edt((nd.gaussian_filter(body.astype(float), 7) > 0.48) & room)
        pile = np.maximum(0, nd.gaussian_filter(inner * FINE / 2, 2.0) - 0.03) * 0.66
        # Along the edges the line can be a mere trickle. It still counts.
        trail = nd.gaussian_filter(np.minimum(soft, 0.6) * ~other * room, 2.5)
        far = nd.distance_transform_edt(pile < 0.02) * FINE / 2
        bare = form.ramp(0.12, 0.3, far)
        trail = 0.075 * bare * np.maximum(0, trail - 0.2)
        # A thin fringe of grains lies along the foot of every ridge.
        fringe = 0.0125 * (1 - form.ramp(0.2, 0.46, away)) * form.ramp(0.1, 0.24, soft) * ~other * room
        pile = np.maximum(pile, trail) + fringe
        out = np.maximum(out, pile)
    # Two lines that belong to different pieces never seem to touch.
    out = nd.gaussian_filter(out, 1) * form.ramp(0.05, 0.17, second - first)
    out = np.where(open_plate, out[::2, ::2], 0)
    # Crumbs that lie apart from every line would only mislead.
    found, count = nd.label(out > 0.004, np.ones((3, 3)))
    size = nd.sum(found > 0, found, range(count + 1))
    return out * (size[found] > 130)


def scatter(height, open_plate, trembling, count):
    """Places for the grains: on the ridges, beside them, and a few astray."""
    foot = nd.gaussian_filter(height, 2.4)
    weight = height**0.75 / (height**0.75).sum() * 0.82
    side = foot**0.8 * open_plate
    weight += side / side.sum() * 0.15
    lost = (0.25 + np.abs(trembling)) * open_plate
    weight += lost / lost.sum() * 0.03
    edges = np.r_[0, np.cumsum(weight.ravel())]
    at = (np.arange(count) + rng.random(count)) / count * edges[-1]
    cell = np.clip(np.searchsorted(edges, at, side="right") - 1, 0, weight.size - 1)
    row, col = np.unravel_index(cell, weight.shape)
    p = np.c_[fx[col], fz[row]] + (rng.random((count, 2)) - 0.5) * FINE
    return p[rng.permutation(count)]


def pair(a, b):
    """Splits two crowds along the same lines until each a has its own b."""
    order = np.empty(len(a), int)
    todo = [(np.arange(len(a)), np.arange(len(b)))]
    while todo:
        i, j = todo.pop()
        if len(i) == 1:
            order[i] = j
            continue
        axis = int(np.ptp(b[j], axis=0).argmax())
        i, j = i[np.argsort(a[i, axis], kind="stable")], j[np.argsort(b[j, axis], kind="stable")]
        k = len(i) // 2
        todo += [(i[:k], j[:k]), (i[k:], j[k:])]
    return order


def carry(a, b):
    """Moves one crowd into the shape of the other with little walking. Lines the
    two up along many directions, then hands out the actual places."""
    p = a.copy()
    for k in range(130):
        t = k * 2.39996
        way = np.array([np.cos(t), np.sin(t)])
        i, j = np.argsort(p @ way, kind="stable"), np.argsort(b @ way, kind="stable")
        p[i] += ((b[j] - p[i]) @ way)[:, None] * way * (0.55 if k < 100 else 0.25)
    to = b[pair(p, b)]
    # Swap neighbours as long as both together have less far to go.
    for k in range(36):
        order = np.argsort((a @ rng.normal(size=2)) + 0.3 * rng.random(len(a)), kind="stable")
        for skip in (1, 2, 5, 11, 29):
            i, j = order[:-skip:2 * skip], order[skip :: 2 * skip][: len(order[:-skip:2 * skip])]
            i = i[: len(j)]
            now = ((a[i] - to[i]) ** 2).sum(1) + ((a[j] - to[j]) ** 2).sum(1)
            then = ((a[i] - to[j]) ** 2).sum(1) + ((a[j] - to[i]) ** 2).sum(1)
            s = then < now
            to[i[s]], to[j[s]] = to[j[s]].copy(), to[i[s]].copy()
    return to


def shore():
    """How far it is from every point of the sea to the wood that stands in it."""
    x, z = np.linspace(-10, 10, 101), np.linspace(-30, 16, 231)
    X, Z = np.meshgrid(x, z)
    loop = form.outline(0.12)
    body = form.away(loop, X, Z) * np.where(form.within(loop, x, z), -1, 1)
    # Only the lowest turn of the scroll dips in.
    qx, qz = np.abs(X) - 0.6, np.abs(Z + 24.35) - 0.75
    scroll = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) - 0.3
    return np.clip(np.minimum(body, scroll), 0, 4) / 4


def room():
    """How far it is from every point of the belly to the next edge or hole."""
    x, z = fx[::2], fz[::2]
    X, Z = np.meshgrid(x, z)
    out = np.full(X.shape, 9.0)
    rim = form.outline(0.12)
    for loop, outer in ((rim, True), (form.hole(1), False), (form.hole(-1), False)):
        away = form.away(loop, X, Z)
        out = np.minimum(out, np.where(form.within(loop, x, z) == outer, away, 0))
    return out


def main(crowded=True):
    u, mask = resonances()
    holes = form.within(form.hole(1), fx, fz) | form.within(form.hole(-1), fx, fz)
    plate = nd.map_coordinates(mask.astype(float), np.meshgrid((fz - zs[0]) / h, (fx - xs[0]) / h, indexing="ij"), order=1)
    # The slits of the plate were ruled off. The carved holes are a little slimmer.
    X, Z = np.meshgrid(fx, fz)
    waist = (np.abs(X) < 3.2) & (np.abs(Z) < 3.4)
    open_plate = ((plate > 0.4) | (waist & (plate >= 0))) & ~nd.binary_dilation(holes, iterations=1)
    heights = []
    for i in range(len(u)):
        same = (lines(u[i], mask) == (sand[i] > 0)).mean()
        assert same > 0.9999, f"Note {i} no longer agrees with the puzzle ({same})"
        heights.append(ridge(u[i], mask, sand[i], open_plate))
    heights = np.array(heights)
    if not crowded:
        return u, mask, heights, None, open_plate
    crowd = [scatter(heights[0], open_plate, enlarge(u[0], mask), GRAINS)]
    for i in range(1, len(u)):
        crowd.append(carry(crowd[-1], scatter(heights[i], open_plate, enlarge(u[i], mask), GRAINS)))
        print("note", i, "average walk %.2f m" % np.linalg.norm(crowd[-1] - crowd[-2], axis=1).mean())
    crowd = np.array(crowd)
    arch, edge, _ = (a[::2, ::2] for a in form.arch(fx, fz))
    low, high = arch.min(), arch.max()
    tallest = heights.max()
    # The plate is free at its edge. Continue the swing past it, then let it fade.
    swing = []
    for i in range(len(u)):
        near = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True)
        swing.append(np.where(mask, u[i], nd.gaussian_filter(u[i][tuple(near)], 1)))
    parts = [
        np.round(np.array(swing) * 127).astype("<i1"),
        np.round(heights / tallest * 255).astype("<u1"),
        np.round((arch - low) / (high - low) * 65535).astype("<u2"),
        np.round(np.minimum(edge, 2.55) * 100).astype("<u1"),
        np.round((crowd / REACH * 0.5 + 0.5) * 65535).astype("<u2"),
        np.round(shore() * 255).astype("<u1"),
        np.round(np.clip(room(), 0, 2) / 2 * 255).astype("<u1"),
    ]
    blob = b"".join(p.tobytes() + bytes(-p.nbytes % 4) for p in parts)
    dest = ROOT / "src/assets/silent-violin/plate.bin"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(gzip.compress(blob, 9, mtime=0))
    print([p.shape for p in parts], "arch", low, high, "ridge", tallest, dest.stat().st_size)
    return u, mask, heights, crowd, open_plate


if __name__ == "__main__":
    main()
