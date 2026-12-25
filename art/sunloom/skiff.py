"""A small square-rigged boat that waits for its new sail."""

from math import sin, cos, pi, tau
from studio import Model, Q, V, X, Y, Z, UP, SIDE, white, dims, TIM, B, G, C, D
from machine import green, red, cream, azure, saffron, E
from ornament import lantern

N = 28


def section(i, t, grow=0.0):
    """A point of the hull. Along the boat 0 to N, from side to side -1 to 1."""
    L, W = dims["skiff"]["length"], dims["skiff"]["beam"] / 2
    f = 2 * i / N - 1
    a = abs(f)
    half = W * max(0.0, 1 - a**2.7) ** 0.72 + 0.03
    keel = -0.3 + 0.52 * a**4.2
    sheer = 0.5 + 0.42 * a**2.1 + 0.1 * max(0, f) ** 3
    y = keel + (sheer - keel) * abs(t) ** 2.15
    x = f * L / 2 * (1 + 0.075 * a * (y - keel))
    return V((x, y + grow * (1 - abs(t)), (half + grow * abs(t)) * t))


def strake(h, t0, t1, colour, m, out):
    vs, fs, uv = [], [], []
    for i in range(N + 1):
        for j in range(4):
            t = t0 + (t1 - t0) * j / 3
            vs.append(section(i, t, out * (1 - j / 3) if out > 0 else out))
            uv.append((i * 0.11, t))
            if i and j:
                k = i * 4 + j
                fs.append((k - 1, k, k - 4, k - 5))
    h.part(m, vs, fs, colour, uv, smooth=True)


def build():
    s = dims["skiff"]
    L = s["length"]
    h = Model("Skiff")
    lanes = [0, 0.32, 0.5, 0.64, 0.76, 0.88, 1.0]
    for side in [-1, 1]:
        for k in range(6):
            paint, m = (0x1B6F8C, E) if k == 5 else (cream, E) if k == 4 else (red, E) if k == 3 else (0.92 + 0.09 * (k % 2), TIM)
            a, b = sorted([side * lanes[k], side * lanes[k + 1]])
            strake(h, a, b, paint, m, 0.022)
            strake(h, b, a, 0.86 - 0.05 * (k % 2), TIM, -0.03)
        rail = [section(i, side, 0.0) + Y * 0.012 for i in range(N + 1)]
        h.tube(rail, 0.045, 0.62, TIM, 9)
        h.tube([p + Y * 0.042 for p in rail], 0.014, white, G, 6)
        h.tube([section(i, side * 0.88, 0.03) for i in range(1, N)], 0.014, white, G, 6)
    # Stem and stern sweep up. The bow carries a little sun.
    for d in [-1, 1]:
        end = section(N if d > 0 else 0, 0)
        top = section(N if d > 0 else 0, 1)
        h.tube(
            [V((end.x - d * 0.5, -0.27, 0)), V((end.x - 0.06 * d, end.y - 0.02, 0)), V((top.x + 0.04 * d, top.y, 0)), V((top.x + (0.13 if d > 0 else 0.05) * d, top.y + 0.24, 0))],
            [0.05, 0.062, 0.062, 0.045],
            0.56,
            TIM,
            10,
        )
        if d > 0:
            c = V((top.x + 0.16, top.y + 0.36, 0))
            h.ball(c, (0.1, 0.1, 0.055), white, G, n=22, k=10)
            for i in range(12):
                a = tau * i / 12
                h.rod(c + V((0.115 * cos(a), 0.115 * sin(a), 0)), c + V((0.185 * cos(a), 0.185 * sin(a), 0)), 0.02, white, G, 0.004, 6)
    for i in range(3, N - 2, 2):
        h.tube([section(i, t / 8 * 0.97, -0.04) + Y * 0.012 for t in range(-8, 9)], 0.02, 0.6, TIM, 6)
    # Floor boards, thwarts and the step of the mast.
    for j in range(-3, 4):
        h.box((0, -0.02, j * 0.115), (L * (0.66 - 0.035 * abs(j)), 0.03, 0.105), 0.8 + 0.05 * (j % 2), TIM, 0.006)
    for x, w in [(-1.25, 1.06), (0, 1.26), (1.2, 1.08)]:
        h.box((x, 0.36, 0), (0.27, 0.05, w), 0.94, TIM, 0.01)
        for d in [-1, 1]:
            h.box((x, 0.2, d * 0.3), (0.09, 0.32, 0.05), 0.6, TIM, 0.006)
    x, top = s["mast"]
    h.rod((x, -0.1, 0), (x, top, 0), 0.07, 0.86, TIM, 0.045, 16)
    for y in [0.42, 1.2, s["yard"] - 0.18]:
        h.pipe((x, y, 0), 0.078, 0.02, white, B, UP, n=20)
    h.ball((x, top + 0.05, 0), (0.07, 0.09, 0.07), white, G, n=16, k=9)
    # Yard and boom hold the sail in front of the mast.
    for y, w, r in [(s["yard"], s["sail"] / 2 + 0.24, 0.05), (s["boom"], s["sail"] / 2 + 0.17, 0.045)]:
        z = s["front"] - 0.05
        h.rod((0, y, z), (w, y, z), r, 0.9, TIM, r * 0.62, 12)
        h.rod((0, y, z), (-w, y, z), r, 0.9, TIM, r * 0.62, 12)
        h.pipe((0, y, z * 0.45), 0.12, 0.022, 0xC9A56E, D, UP, n=20)
        for d in [-1, 1]:
            h.ball((d * w, y, z), (0.045, 0.045, 0.045), white, G, n=12, k=7)
    for i in range(9):
        x = (i / 8 - 0.5) * (s["sail"] - 0.1)
        h.pipe((x, s["yard"] - 0.02, s["front"] - 0.05), 0.07, 0.012, 0xE9D6AE, D, SIDE, n=14, k=5)
    # Standing rigging.
    rope = 0xBFA070
    peak = V((0, top - 0.1, 0))
    for p in [section(1, 0) + Y * 0.62, section(N - 1, 0) + Y * 0.72]:
        h.tube([peak, p], 0.012, rope, D, 5)
    for i in [11, 17]:
        h.tube([peak, section(i, -1) + Y * 0.04], 0.011, rope, D, 5)
    for d in [-1, 1]:
        h.tube([V((d * 0.1, top - 0.04, 0.02)), V((d * s["sail"] / 2, s["yard"] + 0.04, s["front"] - 0.05))], 0.01, rope, D, 5)
        h.tube([V((d * (s["sail"] / 2 + 0.1), s["boom"], 0.14)), section(2 if d < 0 else N - 2, 1) + Y * 0.05], 0.01, rope, D, 5)
    # Rudder, oars, a lantern and the sailor's things.
    stern = section(0, 1)
    h.box((stern.x - 0.1, 0.2, 0), (0.2, 0.86, 0.05), 0.64, TIM, 0.012)
    h.tube([V((stern.x - 0.06, stern.y + 0.1, 0)), V((stern.x + 0.4, stern.y + 0.17, 0.05))], 0.026, 0.8, TIM, 8)
    for d in [-1, 1]:
        h.rod((-1.5, 0.43, d * 0.34), (1.35, 0.42, d * 0.2), 0.024, 0.95, TIM, n=9)
        h.box((-1.68, 0.43, d * 0.355), (0.44, 0.024, 0.13), red if d > 0 else azure, E, 0.02)
    lantern(h, (stern.x + 0.36, stern.y + 0.37, -0.12), 0.1, "Pearl")
    h.rod((stern.x + 0.36, stern.y - 0.1, -0.12), (stern.x + 0.36, stern.y + 0.24, -0.12), 0.016, white, B, n=8)
    for i in range(5):
        h.pipe((1.45, 0.05 + 0.04 * i, 0.08), 0.18 - 0.01 * i, 0.026, 0xC9A56E, D, UP, 22, k=6)
    h.turn(TIM, (0.62, 0.0, 0.18), [(0.13, 0), (0.18, 0.2), (0.195, 0.21), (0.15, 0.03)], 0.95, UP, 18)
    for i, c in enumerate([red, saffron, azure]):
        a = tau * i / 3
        h.rod((0.62 + 0.06 * cos(a), 0.05, 0.18 + 0.06 * sin(a)), (0.62 + 0.09 * cos(a), 0.34, 0.18 + 0.09 * sin(a)), 0.055, c, D, n=12)
    h.finish()
