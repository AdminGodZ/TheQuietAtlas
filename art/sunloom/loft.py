"""The sail loft behind the machine, and the small tools of the sewing bed."""

from math import sin, cos, tau, pi
from random import Random
from studio import Model, Q, V, X, Y, UP, SIDE, white, TIM, C, B, G, I, D
from machine import green, ink, red, cream, azure, saffron, E
from ornament import arabesque, lantern

r = Random(1413)
silks = [0xB8322A, 0x2B5F9E, 0xE0A63A, 0xF0E2C4, 0x3F8F7F, 0xD86A4A, 0x7A3F6B, 0xF4C7B0]


def bolt_of_cloth(h, p, length, w, color):
    """A roll that shows its spiral end."""
    x, y, z = p
    h.rod((x, y, z), (x, y, z + length), w, color, D, n=18)
    h.rod((x, y, z + length - 0.01), (x, y, z + length + 0.035), w * 0.24, 0.72, TIM, n=10)
    turns = [
        (x + w * (0.3 + 0.62 * k / 30) * cos(k * 0.62), y + w * (0.3 + 0.62 * k / 30) * sin(k * 0.62), z + length + 0.004)
        for k in range(31)
    ]
    h.tube(turns, 0.008, cream if color != 0xF0E2C4 else 0xB99C6B, D, 4)


def loft():
    h = Model("Loft")
    for j in range(25):
        x = (j - 12) * 0.394
        h.box((x, 2.421, -0.503), (0.389, 5.143, 0.189), r.uniform(0.353, 0.73), TIM, d=0.008)
        if j % 3 == 0:
            for y in [0.117, 2.446, 4.641]:
                h.bolt((x, y, -0.396), 0.023, B)
    for y in [-0.022, 4.241, 5.147]:
        h.box((0, y, -0.196), (10.134, 0.171, 0.449), 0.618, TIM, d=0.019)
        h.box((0, y + 0.066, 0.048), (10.143, 0.024, 0.062), white, B, 0.003)
    for d in [-1, 1]:
        for x in [1.36, 4.701]:
            h.box((x * d, 2.684, -0.136), (0.211, 5.148, 0.451), green, E, 0.016)
            for y in [1.181, 4.14, 5.048]:
                h.box((x * d, y, -0.116), (0.249, 0.077, 0.516), white, B, 0.008)
                h.bolt((x * d, y, 0.14), 0.024, G)
        for a in [-3.721, -0.281, 3.721]:
            h.box((a * d, 5.24, 0.024), (0.211, 0.147, 1.671), 0.617, TIM, 0.009)
        lantern(h, (d * 4.637, 3.787, 0.513), 0.183)
        h.rod((d * 4.637, 4.133, 0.513), (d * 4.637, 4.291, 0.513), 0.018, white, B)
    # A quay of its own over the water.
    for j in range(31):
        h.box((-5.11 + j * 0.341, -0.246, 0.569), (0.336, 0.157, 2.213), r.uniform(0.623, 0.953), TIM, 0.013)
    for x in [-4.69, -2.35, 0, 2.35, 4.69]:
        for z in [-0.24, 1.36]:
            h.rod((x, -1.92, z), (x, -0.31, z), 0.131, 0.583, TIM, n=11)
            h.pipe((x, -0.441, z), 0.149, 0.023, white, B, UP, n=14)
    # Double doors below a lit fan window.
    for d in [-1, 1]:
        h.box((d * 0.57, 1.36, -0.34), (1.1, 2.94, 0.1), azure, E, 0.02)
        for y, w in [(0.66, 1.1), (2.02, 1.2)]:
            h.box((d * 0.57, y, -0.27), (0.82, w, 0.05), 0x2F7DB5, E, 0.03)
            h.box((d * 0.57, y, -0.235), (0.6, w - 0.24, 0.03), azure, E, 0.02)
        h.ball((d * 0.13, 1.33, -0.22), (0.055, 0.055, 0.06), white, G, n=14, k=8)
        for y in [0.35, 2.45]:
            h.box((d * 0.93, y, -0.24), (0.42, 0.06, 0.03), white, B, 0.006)
    h.box((0, -0.02, 0.1), (2.3, 0.14, 0.5), 0.9, "Stone", 0.03)
    h.rod((0, 2.96, -0.4), (0, 2.96, -0.28), 1.06, white, "Light", n=40)
    h.pipe((0, 2.96, -0.26), 1.08, 0.06, white, B, n=44, sweep=pi, start=-pi / 2)
    h.box((0, 2.42, -0.2), (2.4, 1.05, 0.06), 0.5, TIM, 0.01)
    for i in range(7):
        a = pi * i / 6
        h.rod((0, 2.96, -0.25), (1.05 * cos(a), 2.96 + 1.05 * sin(a), -0.25), 0.028, green, E, n=7)
    h.ball((0, 2.96, -0.23), (0.24, 0.24, 0.07), white, G, n=24, k=8)
    h.box((0, 2.9, -0.14), (2.5, 0.12, 0.2), white, B, 0.02)
    # Left bay: rolls of silk in a rack that is easy to reach from the quay.
    for y in [0.16, 1.12, 2.02, 2.92, 3.82]:
        h.box((-3.03, y, -0.06), (3.12, 0.07, 0.72), 0.78, TIM, 0.01)
        h.box((-3.03, y, 0.31), (3.12, 0.05, 0.03), white, B, 0.006)
    for x in [-4.02, -3.03, -2.04]:
        h.box((x, 2.0, -0.08), (0.06, 3.7, 0.66), 0.62, TIM, 0.008)
    for row in range(4):
        y = [0.2, 1.16, 2.06, 2.96][row]
        for bay in range(4):
            x = [-4.3, -3.52, -2.53, -1.75][bay]
            w = 0.2 if bay % 3 else 0.14
            for k, (dx, dy) in enumerate([(-w * 1.03, w), (w * 1.03, w), (0, w * 2.74)]):
                bolt_of_cloth(h, (x + dx, y + dy, -0.38), 0.66 + r.uniform(-0.04, 0.12), w * 0.98, silks[(row * 5 + bay * 3 + k) % 8])
    # Right bay: a finished sail is airing on its yard, half rolled up.
    h.rod((1.62, 3.86, 0.16), (4.42, 3.86, 0.16), 0.055, 0.86, TIM, n=12)
    for x in [1.72, 3.02, 4.32]:
        h.pipe((x, 3.86, 0.16), 0.075, 0.018, white, B, SIDE, n=14)
        h.rod((x, 3.92, 0.16), (x, 4.2, 0.0), 0.014, cream, D, n=6)
    for i in range(22):
        x = 1.75 + i * 0.121
        z = 0.19 + 0.055 * sin(i * 0.93)
        h.box((x, 2.78, z), (0.13, 2.06, 0.03), 0xF3E2BE if i // 4 % 2 else 0xE08A3C, D, 0.01, Q(Y, 0.42 * cos(i * 0.93)))
    h.rod((1.68, 1.72, 0.2), (4.36, 1.72, 0.2), 0.13, 0xF3E2BE, D, n=18)
    h.rod((1.6, 1.72, 0.2), (4.44, 1.72, 0.2), 0.045, 0.7, TIM, n=10)
    # Below it, a bench with folded canvas, rope and a basket of floats.
    h.box((3.02, 0.62, 0.24), (2.7, 0.09, 0.72), 0.86, TIM, 0.014)
    for x in [1.86, 4.18]:
        h.box((x, 0.2, 0.24), (0.12, 0.8, 0.6), 0.6, TIM, 0.012)
    for i, (c, w) in enumerate([(azure, 0.76), (0xF3E2BE, 0.7), (red, 0.73), (0xF3E2BE, 0.66)]):
        h.box((2.3, 0.71 + 0.085 * i, 0.25), (w, 0.08, 0.5), c, D, 0.03, Q(Y, 0.05 * (i % 2)))
    for i in range(6):
        h.pipe((3.14, 0.7 + 0.055 * i, 0.26), 0.27 - 0.012 * i, 0.034, 0xC9A56E, D, UP, 26, k=6)
    for i in range(5):
        a = tau * i / 5
        h.ball((3.9 + 0.15 * cos(a), 0.83, 0.26 + 0.15 * sin(a)), (0.12, 0.13, 0.12), [red, saffron, azure][i % 3], C, n=14, k=8)
    h.turn(TIM, (3.9, 0.67, 0.26), [(0.22, 0), (0.3, 0.16), (0.32, 0.17), (0.25, 0.02)], 0.95, UP, 20)
    # Spare spars lean in the corner. A hoist waits above the doors.
    for i in range(4):
        h.rod((4.92 + 0.07 * i, -0.15, 0.72 - 0.16 * i), (4.86 + 0.04 * i, 3.6 + 0.3 * i, 0.16), 0.045, 0.66 + 0.09 * i, TIM, 0.03, 9)
    h.beam((0, 4.72, -0.2), (0, 4.72, 1.42), 0.15, 0.17, 0.6, TIM, 0.012)
    h.pipe((0, 4.5, 1.26), 0.13, 0.035, white, B, SIDE, n=22)
    h.rod((0, 4.38, 1.26), (0, 3.5, 1.26), 0.016, 0xC9A56E, D, n=6)
    h.pipe((0, 3.42, 1.26), 0.075, 0.02, white, "Iron", SIDE, n=18, sweep=1.6 * pi, start=-0.8 * pi)
    arabesque(h, (-3.03, 4.66, 0.03), Q(), 0.62)
    arabesque(h, (3.03, 4.66, 0.03), Q(), 0.62)
    h.finish()


def awning():
    h = Model("LoftAwning")
    for i in range(27):
        x = (i - 13) * 0.398
        dye = red if i % 2 else cream
        h.box((x, 5.456, -0.044), (0.396, 0.049, 2.094), dye, D, d=0.007, rot=Q(X, 0.148))
        h.box((x, 5.229, 0.996), (0.393, 0.159, 0.046), dye, D, d=0.008)
        h.ball((x, 5.147, 0.997), (0.197, 0.11, 0.027), dye, D, n=10, k=6)
    h.finish()


def tools():
    # Pegs along the edges of the bed mark where the silk can be folded.
    h = Model("Peg")
    h.turn(
        B,
        (0, 0, 0),
        [(0.13, -0.02), (0.135, 0.012), (0.07, 0.03), (0.042, 0.06), (0.036, 0.13), (0.06, 0.15), (0.062, 0.17), (0.03, 0.19)],
        white,
        UP,
        22,
    )
    h.ball((0, 0.225, 0), (0.088, 0.08, 0.088), white, "Pearl", n=22, k=14)
    h.finish()
    h = Model("Reel")
    for y in [0, 0.93]:
        h.turn(TIM, (0, y, 0), [(0.29, 0.0), (0.315, 0.02), (0.315, 0.07), (0.28, 0.09), (0.09, 0.09)], 0.98, UP, 32, True)
        h.pipe((0, y + 0.045, 0), 0.318, 0.012, white, G, UP, n=40)
    h.rod((0, 0, 0), (0, 1.02, 0), 0.115, 0.7, TIM, n=20)
    h.pipe((0, 1.02, 0), 0.07, 0.02, white, B, UP, n=18)
    reel = h.finish()
    h = Model("Skein", parent=reel)
    h.turn("Yarn", (0, 0, 0), [(0.12, 0.09), (0.245, 0.1), (0.262, 0.3), (0.262, 0.72), (0.245, 0.92), (0.12, 0.93)], white, UP, 34, True)
    for i in range(24):
        h.pipe((0, 0.115 + i * 0.0342, 0), 0.25 + 0.012 * sin(pi * i / 23), 0.017, white, "Yarn", Q(X, r.uniform(-0.05, 0.05)) @ UP, 34, k=5)
    h.finish()


def build():
    loft()
    awning()
    tools()
