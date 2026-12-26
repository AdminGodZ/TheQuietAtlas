"""The plan of the glasshouse. The same curves are in src/levels/mantis-court/house.ts."""

from math import cos, radians, sin, pi, tau
from studio import V, dims

BASE = 0.72


class Bay:
    """A vaulted hall. u runs along it, s from the middle towards the viewer."""

    def __init__(self, d):
        self.d = d
        f = d["face"]
        self.at = V((d["at"][0], 0, d["at"][1]))
        self.u, self.n = V((cos(f), 0, -sin(f))), V((sin(f), 0, cos(f)))
        self.count, self.pitch = d["ribs"], d["pitch"]
        self.half, self.eaves = d["depth"] / 2, d["eaves"]

    def site(self, u, y, s):
        return self.at + self.u * u + self.n * s + V((0, y, 0))

    def across(self, i):
        return (i - (self.count - 1) / 2) * self.pitch

    def crown(self, i):
        a, b = self.d["crown"]
        return a + (b - a) * i / (self.count - 1)

    def arch(self, i, angle):
        """A point of the vault above rib i, with the angle from the back eaves."""
        t = radians(angle)
        return self.site(
            self.across(i), self.eaves + (self.crown(i) - self.eaves) * sin(t), -self.half * cos(t)
        )

    def rib(self, i, end, step=4.0):
        path = [self.site(self.across(i), y, -self.half) for y in (BASE, 1.3, 1.9, 2.4, self.eaves)]
        n = max(2, round(end / step))
        return path + [self.arch(i, end * k / n) for k in range(1, n + 1)]


class Dome:
    def __init__(self, d):
        self.d = d
        f = d["face"]
        self.at = V((d["at"][0], 0, d["at"][1]))
        self.u, self.n = V((cos(f), 0, -sin(f))), V((sin(f), 0, cos(f)))
        self.count = d["ribs"]
        self.wall = d["wall"]
        self.radius = d["profile"][0][0]

    def site(self, u, y, s):
        return self.at + self.u * u + self.n * s + V((0, y, 0))

    def ring(self, k, r, y):
        """k counts ribs from the middle of the back, to the right."""
        a = tau * k / self.count
        return self.site(r * sin(a), y, -r * cos(a))

    def out(self, k):
        a = tau * k / self.count
        return self.u * sin(a) - self.n * cos(a)

    def along(self, t):
        """Radius and height of the shell, from the eaves at 0 to the lantern at 1."""
        p = self.d["profile"]
        q = [[2 * p[0][j] - p[1][j] for j in (0, 1)], *p, [2 * p[-1][j] - p[-2][j] for j in (0, 1)]]
        x = min(t, 1) * (len(p) - 1)
        i = min(int(x), len(p) - 2)
        f = x - i
        a, b, c, d = q[i : i + 4]
        return tuple(
            0.5
            * (
                2 * b[j]
                + (c[j] - a[j]) * f
                + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f
                + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f**3
            )
            for j in (0, 1)
        )

    def shell(self, k, t):
        return self.ring(k, *self.along(t))

    def rib(self, k, end=1.0, n=34, start=BASE):
        path = [self.ring(k, self.radius, y) for y in (start, 1.4, 2.1, 2.8, self.wall)] if start else []
        m = max(3, round(n * end))
        return path + [self.shell(k, end * j / m) for j in range(0 if not start else 1, m + 1)]


def bays():
    return [Bay(b) for b in dims["bays"]]


def ruin():
    return Bay(dims["ruin"])


def dome():
    return Dome(dims["dome"])


# How far each rib of the dome still reaches, as a share of the whole.
REACH = {4: 1, 5: 1, 6: 0.36, 7: 0, 8: 0, 9: 0, 10: 0.29, 11: 1}


def reach(k):
    return REACH.get(k % 16, 1)
