"""Six flowers, one for each stone. No two share a colour or an outline, so a
single head on a branch tells which stone it came from."""

from math import cos, pi, sin, tau
from random import Random

from plants import Sheaf, blade, petals, pip, stalk, tone, torch
from studio import V, X, Y, Z, scale
from wild import blend


def poppy(s, at, up, k):
    petals(s, at, up, 5, k * 0.5, k * 0.29, 0x23121C, 0xD8232F, 0.34, 0.2)
    petals(s, V(at) + V(up) * k * 0.02, up, 7, k * 0.2, k * 0.05, 0x1A1020, 0xF7EFE2, 0.5, 0.0)
    pip(s, V(at) + V(up) * k * 0.09, k * 0.1, 0x1B1024, sway=0.7)


def squill(s, at, up, k):
    # A white candle of small stars.
    up = V(up).normalized()
    stalk(s, V(at) - up * k * 0.4, V(at) + up * k * 0.62, k * 0.03, 0x8FA66A)
    u = up.cross(Z if abs(up.z) < 0.9 else X).normalized()
    v = up.cross(u)
    for j in range(17):
        f = j / 17
        a = j * 2.399963
        out = u * cos(a) + v * sin(a)
        p = V(at) + up * k * (f * 0.98 - 0.3) + out * k * 0.17 * (1 - f) ** 0.6
        petals(s, p, out + up * 0.4, 6, k * 0.15 * (1.1 - 0.7 * f), k * 0.04, 0xC8D67A, 0xFFFFFF, 0.2, a)


def daisy(s, at, up, k):
    petals(s, at, up, 13, k * 0.5, k * 0.07, 0xF08A1D, 0xFFCB25, 0.1, 0.0)
    for j in range(13):
        a = j * 2.399963
        d = k * 0.125 * (j / 13) ** 0.5
        pip(s, V(at) + V(up) * k * 0.05 + V((cos(a) * d, 0, sin(a) * d)), k * 0.045, 0xB4551A, sway=0.7)


def thistle(s, at, up, k):
    up = V(up).normalized()
    u = up.cross(Z if abs(up.z) < 0.9 else X).normalized()
    v = up.cross(u)
    for j in range(9):
        a = tau * j / 9
        out = u * cos(a) + v * sin(a)
        c = 0x4A7FC4
        blade(s, V(at) - up * k * 0.08, out + up * 0.34, (0, 0, 0), k * 0.62, k * 0.13, (scale(0x8FB4DC, 1), scale(c, 0.95), scale(0xBFD6F0, 1)), 0.7, "Petal")
    for j in range(40):
        f = (j + 0.5) / 40
        a = j * 2.399963
        lift = 1 - 1.3 * f
        n = (u * cos(a) + v * sin(a)) * max(0, 1 - lift * lift) ** 0.5 + up * lift
        p = V(at) + up * k * 0.14 + (n * 0.17 + up * lift * 0.08) * k
        blade(s, p, n, (0, 0, 0), k * 0.13, k * 0.04, (scale(0x27518F, 0.9), scale(0x3E77C6, 1), scale(0x9EC4F2, 1.1)), 0.7, "Petal")


def bells(s, at, up, k):
    up = V(up).normalized()
    u = up.cross(Z if abs(up.z) < 0.9 else X).normalized()
    v = up.cross(u)
    for j in range(5):
        a = tau * j / 5 + 0.3
        out = u * cos(a) + v * sin(a)
        q = V(at) + up * k * 0.26 + out * k * 0.2
        stalk(s, V(at), q, k * 0.018, 0x5E7A4A)
        way = (out * 0.85 - up * 0.55).normalized()
        petals(s, q, way, 5, k * 0.34, k * 0.13, 0x5A2C9A, 0x9A55E0, 1.5, a, tipped=1.35)
        pip(s, q + way * k * 0.3, k * 0.035, 0xF6E08A, sway=0.7)


def flame(s, at, up, k):
    stalk(s, V(at) - V(up) * k * 0.4, V(at) + V(up) * k * 0.2, k * 0.03, 0x8A6A44)
    torch(s, V(at) + V(up) * k * 0.05, k * 1.0, 0xF0681C, 8)


heads = [poppy, squill, daisy, thistle, bells, flame]


def blossom():
    """The dragon trees only flower when the wind has been good: a tall loose
    plume of small stars that stands on the crown."""
    s, r = Sheaf("Blossom"), Random(4)
    stalk(s, V((0, -0.1, 0)), V((0, 0.62, 0)), 0.016, 0xD9B27A)
    for j in range(20):
        f = j / 20
        a = j * 2.399963
        out = V((cos(a), 0.75, sin(a))).normalized()
        root = V((0, 0.1 + 0.5 * f, 0))
        tip = root + out * 0.34 * (1 - f) ** 0.7
        stalk(s, root, tip, 0.007, 0xD9A56C)
        for k in range(3):
            p = root.lerp(tip, 0.5 + 0.25 * k) + V((r.uniform(-1, 1), r.uniform(-0.5, 1), r.uniform(-1, 1))) * 0.02
            petals(s, p, (out + Y * 0.5 + V((r.uniform(-0.4, 0.4), 0, 0.35))).normalized(), 5, 0.062, 0.03, 0xF05A5A, 0xFFF3E2, 0.25, a + k)
    s.finish()


def build():
    blossom()
    # One head of each kind for the branch, about as large as a bird's body.
    for i, head in enumerate(heads):
        s = Sheaf(f"Bloom{i}")
        head(s, V((0, 0, 0)), Y, 1.0)
        s.finish()


def garden(s, i, spots, seed):
    """The flower of a stone grows in a drift at its foot."""
    r = Random(seed)
    for at, up, size in spots:
        top = V(at) + V(up) * size * r.uniform(0.9, 1.6) + X * size * 0.25
        stalk(s, at, top, size * 0.03, 0x6E8A52)
        for j in range(5):
            a = j * 2.4 + r.random()
            blade(s, at, V((cos(a), 0.55, sin(a))), (0, -0.02, 0), size * r.uniform(0.7, 1.1), size * 0.16, (scale(0x4F7347, 0.6), scale(0x6E9558, r.uniform(0.8, 1.1)), scale(0x9DBB78, 1)), 0.4)
        heads[i](s, top, (V(up) + V((r.uniform(-0.3, 0.3), 0, 0.45))).normalized(), size)
