"""Where everything stands. The rock is cut to fit the houses, so both read this."""

from functools import cache
from math import cos, sin
from studio import V, Y, dims

# The houses on the front: left, right, floor, roof, front, depth. Nothing solid
# may come nearer to the strings than half a metre.
houses = {
    "hall": (-2.05, 3.55, 5.3, 7.95, 2.95, 4.3),
    "upper": (-1.55, 3.05, 7.95, 9.75, 2.2, 3.4),
    "golden": (1.55, 4.35, 9.75, 10.75, 1.45, 2.2),
    "abbot": (1.75, 4.35, 12.35, 14.35, 0.7, 2.4),
    "left": (-2.65, -0.75, 9.2, 11.05, 1.8, 2.2),
    "high": (-3.95, -2.1, 10.35, 12.15, 1.42, 2.4),
    "cell1": (-5.95, -4.15, 4.2, 6.35, 3.3, 2.6),
    "cell2": (-4.15, -2.25, 4.9, 7.3, 2.95, 2.8),
    "cell3": (-5.35, -3.65, 7.3, 9.15, 2.3, 2.4),
    "gallery": (4.0, 6.15, 6.3, 8.43, 2.45, 3.0),
    "store": (4.75, 6.85, 4.0, 6.15, 2.75, 3.0),
    "kitchen": (4.75, 7.75, 1.1, 3.45, 3.3, 3.0),
    "hermit": (-13.15, -11.0, 5.0, 7.15, 2.6, 2.0),
    "hanging": (10.05, 12.75, 5.35, 7.5, 2.75, 2.2),
    "eyrie": (-13.0, -11.15, 13.0, 14.5, 0.25, 1.7),
    "temple": (9.45, 12.0, 13.7, 15.15, -0.05, 2.0),
    "chapel": (-1.55, 0.25, 17.75, 19.0, -1.35, 1.5),
}
# The long way up the back, from the clouds to the chapel, in three flights.
climb = [
    (5.7, 0.7, -7.75),
    (-4.6, 7.1, -5.15),
    (4.0, 13.2, -5.5),
    (-1.0, 17.75, -3.75),
]
broad_way = 1.55
# Where the frozen water falls, seen from above.
gorge_x, gorge_z = -6.55, -1.0
# The way from the court to the hall, in two flights along the wall.
ascent = [((2.75, 0.9, 4.45), (-0.55, 3.15, 4.3)), ((-0.55, 3.15, 3.65), (2.75, 5.3, 3.5))]


def plane(y):
    f = dims["frame"]
    return f["z"] - f["lean"] * (y - f["base"])


def lamp(i):
    f = dims["frame"]
    x, y = dims["at"][i]
    h = f["base"] + y * f["y"]
    return V(((x - f["middle"]) * f["x"], h, plane(h)))


def lamps():
    return [lamp(i) for i in range(len(dims["at"]))]


def hook(i, j):
    """Where the string from lamp i to lamp j is tied. The browser uses the same rule."""
    a, b = lamp(i), lamp(j)
    d = V((b.x - a.x, 0, b.z - a.z + 0.35 * (b - a).length)).normalized()
    return a + d * 0.37 - Y * 0.3


# How the player looks at the front, so that nothing busy stands behind a string.
yaw, pitch = -0.16, 0.13
across = V((cos(yaw), 0, -sin(yaw)))
upright = V((-sin(yaw) * sin(pitch), cos(pitch), -cos(yaw) * sin(pitch)))


def flat(p):
    return p.dot(across), p.dot(upright)


@cache
def flags():
    """The middle of the flags along every string, as the player sees them."""
    out = []
    for i, j in dims["strings"]:
        a, b = hook(i, j), hook(j, i)
        t = (b - a).length
        side, more = dims["pull"].get(f"{i}-{j}", (0, 0))
        sag = 0.05 + 0.085 * V((b.x - a.x, 0, b.z - a.z)).length + more
        for n in range(33):
            s = n / 32
            k = 4 * s * (1 - s)
            out.append(flat(a.lerp(b, s) + V((side * k, -sag * k - 0.2, (0.16 + 0.035 * t) * min(1, 1.6 * k)))))
    return out


def crossed(p, wide=0.4, high=0.5):
    """Does a string hang in front of this spot?"""
    x, y = flat(V(p))
    return any(abs(u - x) < wide and abs(v - y) < high for u, v in flags())


# The bowl stands this far above the floor of its bastion.
stand = 1.3
