"""Plain closed solids in the shape of the village. The fog is measured
against them: it fills everything outside, and the ways that lead through."""

from math import cos, pi, sin, tau
from houses import gable, mirrored
from joinery import arch, plate
from studio import Q, UP, V, X, Y, Z, Model, dims, white

half = pi / 2
kinds = dict(Raspberry=("step", None), Cobalt=("bell", None), Marigold=("neck", None), Pistachio=("step", "step"), Coral=("plain", None), Mint=("spout", None), Sky=("plain", None), Gatehouse=("plain", None))


def outline(kind, w, e, r):
    """The gable without its scrolls, which would confuse the count of faces."""
    if kind != "neck":
        return mirrored(gable(kind, w, e, r))
    a, top = w / 2, e + r + 0.3
    neck = a * 0.46
    return mirrored([(a, e - 0.05), (a, e + 0.42), (a * 0.72, e + 0.6), (neck, e + r * 0.62), (neck, top - 0.34), (0.1, top - 0.02)])


def block(h, at, q, x0, x1, y0, y1, z0, z1):
    plate(h, "Hull", [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [], z0, z1, white, at, q)


def solid(h, s):
    at, turn = V(s["at"]), Q(Y, s["turn"])
    e, r = s["wall"], s["roof"]
    if s["id"] == "Townhall":
        w, d = s["size"]
        block(h, at, turn, -w / 2, w / 2, -0.6, e, -d / 2, d / 2)
        block(h, at, turn, -w / 2 + 0.05, w / 2 - 0.05, e, e + 0.7, -d / 2 + 0.05, d / 2 - 0.05)
        block(h, at, turn, -w / 2 + 0.42, w / 2 - 0.42, e + 0.7, e + 1.3, -d / 2 + 0.42, d / 2 - 0.42)
        block(h, at, turn, -0.45, 0.45, e + 1.3, e + 2.25, -0.45, 0.45)
        h.turn("Hull", at + turn @ V((0, e + 2.95, 0)), [(0, 0), (0.44, 0.02), (0.31, 0.18), (0.43, 0.44), (0.3, 0.7), (0.08, 0.95), (0, 1.2)], white, UP, 20)
        return
    w, d = s["size"]
    q = turn
    if s["axis"] == "x":
        w, d, q = d, w, turn @ Q(Y, half)
    a = w / 2
    front, back = kinds[s["id"]]
    floor = 0.0
    if s["id"] == "Cobalt":
        # The arcade under the right side stays open.
        floor = 1.86
        block(h, at, q, -a, a - 1.02, -0.3, floor, -d / 2, d / 2)
        for z in (-1.38, -0.05, 1.38):
            block(h, at, q, a - 0.2, a, -0.3, floor, z - 0.12, z + 0.12)
    if s["id"] == "Gatehouse":
        floor = 1.92
        W, D = s["size"]
        for x in (-1, 1):
            block(h, at, turn, *sorted((x * 0.53, x * W / 2)), -0.7, floor, -D / 2, D / 2)
    line = [(-a - 0.1, e - 0.05), (-a, e - 0.05), (-a, floor), (a, floor), (a, e - 0.05), (a + 0.1, e - 0.05), (0, e + r)]
    thick = 0.2
    z0 = -d / 2 + (thick if back else 0)
    plate(h, "Hull", line, [], z0, d / 2 - thick, white, at, q)
    for kind, turn_ in ((front, 0), (back, pi)):
        if not kind:
            continue
        full = [(-a, floor), (a, floor)] + outline(kind, w, e, r)
        plate(h, "Hull", full, [], d / 2 - thick, d / 2, white, at, q @ Q(Y, turn_))


def passage(h, at, q, x, wide, y0, y1, z0, z1, rise=None):
    """Light stands in both mouths of a passage, not in its whole length, which
    would show through the walls from the side."""
    line = arch(x, y0, wide, y1 - y0, wide / 2 if rise is None else rise, 14)
    deep = min(0.4, (z1 - z0) / 2)
    for a, b in ((z0, z0 + deep), (z1 - deep, z1)):
        plate(h, "Hull", line[1:] + line[:1], [], a, b, white, at, q)


def build():
    h = Model("Hulls")
    for s in dims["houses"]:
        solid(h, s)
    t = dims["tower"]
    r0, r1, tall = t["radius"], t["top"], t["tall"]
    h.turn("Hull", t["at"], [(0, -0.5)] + [(r1 + (r0 - r1) * (1 - i / 10) ** 1.6, tall * i / 10) for i in range(11)] + [(r1 + 0.44, tall), (r1 + 0.44, tall + 0.08), (0.64, tall + 0.08), (0.64, tall + 1.45), (0.76, tall + 1.47), (0.6, tall + 1.8), (0.2, tall + 2.1), (0, tall + 2.2)], white, UP, 32)
    # The covered stair between the square and the water gate.
    x, z0, z1 = 3.05, -1.12, -2.55
    line = [(-0.75, 1.2), (0.75, 1.2), (0.75, 4.2), (0, 4.8), (-0.75, 4.2)]
    for s in (-1, 1):
        block(h, V((x, 0, 0)), Q(), *sorted((s * 0.48, s * 0.75)), 1.2, 4.2, z1, z0)
    plate(h, "Hull", [(-0.48, 4.0), (0.48, 4.0), (0.48, 4.2), (0, 4.75), (-0.48, 4.2)], [], z1, z0, white, V((x, 0, 0)), Q())
    h.finish()

    h = Model("Passages")
    for s in dims["houses"]:
        at, q = V(s["at"]), Q(Y, s["turn"])
        if s["id"] == "Gatehouse":
            passage(h, at, q, 0, 1.06, -0.55, 1.8, -1.75, 2.1)
        if s["id"] == "Cobalt":
            passage(h, at, q, 0.79, 0.94, 0.0, 1.74, -1.75, 1.75)
            passage(h, at, q @ Q(Y, half), 0.72, 0.9, 0.0, 1.55, 1.32, 1.6)
            passage(h, at, q @ Q(Y, half), -0.62, 0.9, 0.0, 1.55, 1.32, 1.6)
    passage(h, V((x, 0, 0)), Q(), 0, 0.94, 1.9, 4.3, z1 - 0.2, z0 + 0.3)
    h.finish()
