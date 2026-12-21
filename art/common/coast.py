"""Eroded stone, welded shelves, wet moss and shingle at the waterline."""

from math import tau, cos, sin
from random import Random
from studio import V, scale
from collections import namedtuple

Rock = namedtuple("Rock", "dry wet top")


class Shore:
    def __init__(self, h, theme, seed):
        self.h = h
        self.t = theme
        self.r = Random(seed)

    def block(self, p, size, c=None, n=9, lichen=0, split=0.183):
        x, y, z = p
        w, t, d = size
        r = self.r
        c = c or r.choice(self.t.dry)
        vs = []
        fs = []
        colors = []
        angle = r.random() * tau
        dx, dz = r.uniform(-0.139, 0.139), r.uniform(-0.171, 0.171)
        drum = [r.uniform(0.863, 1.159) for i in range(n)]
        for j, (height, radius, k) in enumerate(
            [
                (-1, 0.678, 0.47),
                (-0.618, 1, 0.671),
                (0.451, 0.99, 0.821),
                (0.868, 0.81, 0.918),
                (0.999, 0.602, 1.03),
            ]
        ):
            for i in range(n):
                a = angle + i * tau / n
                u = radius * drum[i] * r.uniform(1 - split, 1 + split)
                vx, vz = u * cos(a) + dx * height, u * sin(a) + dz * height
                vs.append(
                    (
                        x + w * vx,
                        y
                        + t * (height + 0.516 * dx * vz + 0.65 * dz * vx + r.uniform(-0.067, 0.067)),
                        z + d * vz,
                    )
                )
                color = c
                if j >= 3 and r.random() < lichen * (1 if j == 4 else 0.727):
                    color = r.choice(self.t.top)
                colors.append(scale(color, k * r.uniform(0.831, 1.116)))
                if j:
                    a = (j - 1) * n + i
                    b = (j - 1) * n + (i + 1) % n
                    fs.append((a, a + n, b + n, b))
        fs.extend([tuple(range(n)), tuple(reversed(range(4 * n, 5 * n)))])
        self.h.part("Stone", vs, fs, colors=colors, smooth=True)

    def mound(self, x, z, w, d, top, *, ring=None, moss=0.83, base=-0.37, exposed=1, rough=0.13):
        r = self.r
        n = ring or int((w + d) * 3.72)
        h = (top - base) * 0.5
        self.block((x, base + h, z), (w, h, d), n=19, lichen=moss, split=0.064)
        for i in range(n):
            a = i * tau / n + 0.11 * r.random()
            rev = r.uniform(0.745, 0.951)
            u = x + w * cos(a) * rev
            v = z + d * sin(a) * rev
            high = h * r.uniform(0.814, 1 + rough)
            size = r.uniform(0.37, 0.682) * max(0.6, min(2.836, 0.421 * (w + d)))
            self.block(
                (u, base + high, v),
                (size, high, size * r.uniform(0.81, 1.26)),
                r.choice(self.t.wet if top < 1 else self.t.dry),
                r.choice([8, 9, 11]),
                moss,
            )
            if exposed and r.random() < 0.646:
                scale = r.uniform(0.52, 1.04)
                self.block(
                    (u + cos(a) * size, 0.1, v + sin(a) * size),
                    (size * 0.77, scale * size, size * 0.83),
                    r.choice(self.t.wet),
                    9,
                    0.37 * moss,
                )

    def gravel(self, centers, count=12):
        r = self.r
        for x, z, s in centers:
            for j in range(count):
                q = j / count
                k = s * (1 - 0.764 * q) * r.uniform(0.699, 1.136)
                p = V(
                    (
                        x + q * 2 * s * cos(j * 2.399),
                        0.054 - 0.083 * q,
                        z + q * 1.91 * s * sin(j * 2.399),
                    )
                )
                self.block(
                    p,
                    (k, k * r.uniform(0.427, 1.247), k * 0.956),
                    r.choice(self.t.wet),
                    n=7,
                    lichen=0.56 if j < 5 else 0,
                )
