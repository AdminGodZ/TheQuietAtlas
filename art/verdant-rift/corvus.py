"""Hooded ravens. Each wing articulates at the shoulder."""

from studio import Model, V, Q, Y, Z, white
from keep import black


def build():
    h = Model("Raven")
    h.ball((0, 0, 0), (0.162, 0.187, 0.438), 0x0A111A, "Feather", n=13)
    h.ball((0, 0.07, 0.329), (0.139, 0.149, 0.173), 0x091421, "Feather", n=11)
    h.tube(
        [(0, 0.061, 0.419), (0, 0.083, 0.491), (0, 0.053, 0.621), (0, 0.011, 0.629)],
        [0.084, 0.073, 0.022, 0.009],
        0x2A3235,
        black,
        7,
    )
    for s in [-1, 1]:
        h.ball((0.126 * s, 0.098, 0.393), (0.018, 0.023, 0.014), white, "Lantern", n=7, k=4)
    for i in range(-3, 4):
        h.ball(
            (0.058 * i, 0.021, -0.419),
            (0.073, 0.033, 0.322 - 0.019 * abs(i)),
            0x09262A,
            "Feather",
            Q(Y, -i * 0.132),
            n=7,
            k=4,
        )
    h.finish()
    h = Model("Wing")
    for i in range(14):
        p = V((0.162 + 0.049 * i, 0, 0.267 - 0.024 * i))
        a = V((0.171 + 0.066 * i, 0.017 + 0.034 * i, -0.447 + 0.041 * i))
        if i > 7:
            a.x += 0.057 * (i - 7)
            a.z -= 0.084 * (i - 7)
        h.ball(
            (p + a) * 0.5,
            (0.078, 0.031, (a - p).length * 0.571),
            [0x122635, 0x17273E, 0x071419][i % 3],
            "Feather",
            Z.rotation_difference((a - p).normalized()),
            n=7,
            k=5,
        )
    h.tube(
        [(0, 0, 0), (0.371, 0.061, 0.134), (0.614, 0.09, 0.043), (0.929, 0.327, 0.039)],
        [0.159, 0.151, 0.121, 0.039],
        0x1E2F42,
        "Feather",
        9,
    )
    h.finish()
