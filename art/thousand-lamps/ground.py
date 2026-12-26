"""Where everything stands. The rock is cut to fit the houses, so both read this."""

from studio import V, dims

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
# The long way up the back, from the clouds to the chapel.
climb = [
    (6.6, 0.9, -5.0),
    (-4.7, 6.5, -5.75),
    (4.9, 11.3, -5.5),
    (-2.6, 15.3, -4.95),
    (-0.2, 17.75, -3.6),
]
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


# The bowl stands this far above the floor of its bastion.
stand = 1.3
