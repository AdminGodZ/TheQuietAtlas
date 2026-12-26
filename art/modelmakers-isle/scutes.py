"""The shields of a tortoise shell, drawn on a disc: u runs along the spine,
v across it, and the rim lies at a distance of one."""

import numpy as np

# Five along the spine, four down each side.
seats = [(a, 0.0) for a in (0.68, 0.36, 0.0, -0.36, -0.68)]
seats += [(a, s * b) for s in (-1, 1) for a, b in ((0.55, 0.5), (0.19, 0.6), (-0.2, 0.6), (-0.56, 0.5))]
seats = np.array(seats)
limit, count = 0.86, 25
tau = 2 * np.pi


def scutes(u, v):
    """Distance to the nearest seam, the seat of the shield and its number."""
    r = np.hypot(u, v)
    q = np.stack((u, v * 0.9), -1)
    d = np.linalg.norm(q[..., None, :] - seats * np.array([1, 0.9]), axis=-1)
    order = np.argsort(d, axis=-1)
    f1 = np.take_along_axis(d, order[..., :1], -1)[..., 0]
    f2 = np.take_along_axis(d, order[..., 1:2], -1)[..., 0]
    seam, number = (f2 - f1) * 0.5, order[..., 0]
    seat = seats[number]
    # A belt of small shields runs around the rim.
    a = (np.arctan2(v, u) / tau) % 1 * count
    k = np.floor(a)
    side = np.minimum(a - k, 1 - (a - k)) * tau / count * r
    rim = r > limit
    seam = np.where(rim, np.minimum(side, np.abs(r - limit)), np.minimum(seam, np.abs(limit - r)))
    mid = (k + 0.5) / count * tau
    seat = np.where(rim[..., None], np.stack((0.95 * np.cos(mid), 0.95 * np.sin(mid)), -1), seat)
    return seam, seat, np.where(rim, 40 + k, number), rim
