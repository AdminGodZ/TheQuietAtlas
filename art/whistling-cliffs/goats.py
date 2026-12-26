"""Three goats of one frame: a proud white buck, a greedy brown one and a
nervous black one. Measures are those of real goats, in metres, facing +Z.

The skins are modelled standing square. The browser bends them with bones at
the joints listed in layout.json, and grows their hair.
"""

import json
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from mathutils import Quaternion as Q, Vector as V
from sculpt import Clay, Coat, bell, noise, ramp, rows, unit

X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
site = json.loads(
    (Path(__file__).resolve().parents[2] / "src/levels/whistling-cliffs/layout.json").read_text()
)
bones, herd = site["frame"], site["herd"]


class Kind:
    """What sets one goat apart from the next."""

    def __init__(self, i, **look):
        self.i, self.lift = i, herd[i]["lift"]
        self.__dict__.update(look)

    def up(self, p):
        """Longer or shorter legs under the same body."""
        x, y, z = p
        return (x, y * (1 + self.lift / 0.42) if y < 0.42 else y + self.lift, z)


proud = Kind(0, belly=1.12, chest=1.16, neck=1.24, bone=1.22, rump=1.08, face=1.04)
greedy = Kind(1, belly=1.36, chest=1.1, neck=1.22, bone=1.2, rump=1.13, face=1.06)
nervous = Kind(2, belly=0.84, chest=0.98, neck=1.0, bone=1.0, rump=0.94, face=0.94)
kinds = [proud, greedy, nervous]


def torso(g, voxel=0.0095):
    c = Clay((-0.31, -0.02, -0.62), (0.31, 1.24, 0.66), voxel)
    u = g.up
    b, k, n = g.belly, g.chest, g.neck
    # Barrel, belly, loin and croup.
    c.press(u((0, 0.6, 0.1)), (0.142 * k, 0.178 * k, 0.26))
    c.press(u((0, 0.62 - 0.012 * (b - 1), -0.1)), (0.146 * b**0.8, 0.158 * b**0.55, 0.27), soft=0.1)
    c.press(u((0, 0.55 - 0.03 * (b - 1), -0.05)), (0.128 * b, 0.128 * b, 0.23), soft=0.1)
    c.press(u((0, 0.668, -0.29)), (0.112 * g.rump, 0.118 * g.rump, 0.155), soft=0.09)
    c.press(u((0, 0.752, 0.17)), u((0, 0.755, -0.3)), 0.036, 0.034, soft=0.07)
    c.press(u((0, 0.768, 0.2)), (0.05, 0.05, 0.11), soft=0.07)
    # Hip bones and the tail head stand a little proud, as they do on any goat.
    c.press(u((0.075, 0.742, -0.25)), (0.03, 0.028, 0.045), soft=0.045, both=True)
    c.press(u((0, 0.745, -0.4)), (0.034, 0.03, 0.045), soft=0.05)
    # Shoulder blade and upper arm, breast bone between them.
    c.press(u((0.098, 0.65, 0.2)), (0.052, 0.142, 0.092), soft=0.045, rot=Q(X, -0.22), both=True)
    c.press(u((0.103, 0.52, 0.262)), (0.05, 0.088, 0.07), soft=0.05, rot=Q(X, 0.35), both=True)
    c.press(u((0, 0.5, 0.31)), (0.085 * k, 0.125 * k, 0.1), soft=0.08)
    c.press(u((0, 0.47, 0.12)), (0.09 * k, 0.09 * k, 0.2), soft=0.09)
    # Neck: deep where it leaves the chest, slender behind the jaw.
    a, d = V(u(bones["neck"])), V(u(bones["poll"]))
    c.press(a + V((0, -0.05, -0.03)), a.lerp(d, 0.55) + V((0, 0, 0.004)), 0.116 * n, 0.073 * n, soft=0.09)
    c.press(a.lerp(d, 0.45), d + V((0, 0.0, -0.012)), 0.077 * n, 0.061 * n, soft=0.05)
    c.press(a + V((0, 0.09, -0.1)), a.lerp(d, 0.8) + V((0, 0.018, -0.045)), 0.045, 0.036, soft=0.07)
    # Fore legs. The knee is a real joint, wider than the bones it joins.
    w = g.bone
    s, e, f, t = (u(p) for p in bones["fore"])
    c.press(s, V(s).lerp(V(e), 0.45), 0.055 * w, 0.041 * w, soft=0.05, both=True)
    c.press(V(s).lerp(V(e), 0.35), V(e) + V((0, 0.02, 0)), 0.043 * w, 0.025 * w, soft=0.03, both=True)
    c.press(e, (0.0265 * w, 0.034, 0.029 * w), soft=0.014, both=True)
    c.press(e, f, 0.0205 * w, 0.0175 * w, soft=0.014, both=True)
    c.press(f, (0.0235 * w, 0.026, 0.025 * w), soft=0.012, both=True)
    c.press(f, t, 0.0185 * w, 0.021 * w, soft=0.012, both=True)
    # Hind legs, with the long tendon that stands off the back of the shin.
    h, st, hk, f, t = (u(p) for p in bones["hind"])
    c.press(u((0.092, 0.6, -0.285)), (0.063 * g.rump, 0.142, 0.115), soft=0.05, rot=Q(X, 0.24), both=True)
    c.press(h, V(st) + V((-0.006, 0.02, 0)), 0.075 * g.rump, 0.054 * w, soft=0.06, both=True)
    c.press(V(st) + V((0, 0.0, -0.03)), hk, 0.05 * w, 0.0215 * w, soft=0.04, both=True)
    c.press(V(st) + V((-0.004, 0.02, -0.11)), V(hk) + V((0, 0.012, -0.012)), 0.034, 0.0115, soft=0.04, both=True)
    c.press(V(hk) + V((0, 0.006, -0.008)), (0.021 * w, 0.034, 0.028 * w), soft=0.014, both=True)
    c.press(hk, f, 0.0205 * w, 0.0175 * w, soft=0.014, both=True)
    c.press(f, (0.0235 * w, 0.026, 0.025 * w), soft=0.012, both=True)
    c.press(f, t, 0.0185 * w, 0.021 * w, soft=0.012, both=True)
    # The hollow in front of the hip and behind the ribs.
    c.carve(u((0.19 + 0.03 * (b - 1), 0.7, -0.17)), (0.05, 0.05, 0.055), soft=0.1, both=True)
    if g is greedy:
        # Two tassels of skin at the throat.
        c.press(d + V((0.02, -0.095, 0.03)), d + V((0.027, -0.185, 0.052)), 0.01, 0.0125, soft=0.02, both=True)
    return c


# The head has its own coordinates: the poll is the origin, the nose points
# along +Z and the browser nods the whole head about that point.
eye_at = (0.0585, 0.0, 0.088)
ear_at = (0.052, 0.012, 0.0)
horn_at = (0.026, 0.062, 0.038)


def skull(g, voxel=0.0046):
    c = Clay((-0.13, -0.17, -0.12), (0.13, 0.13, 0.31), voxel)
    f = g.face
    c.press((0, 0.012, 0.018), (0.062, 0.06, 0.078))
    c.press((0, 0.036, 0.062), (0.05, 0.036, 0.055), soft=0.04)
    c.press((0, -0.03, -0.045), (0.058, 0.064, 0.05), soft=0.05)
    # Long straight nose, with a shelf of bone above each eye.
    c.press((0, 0.016, 0.085), (0, -0.036, 0.212), 0.04, 0.026 * f, soft=0.03)
    c.press((0.042, 0.022, 0.08), (0.021, 0.0135, 0.036), soft=0.018, rot=Q(Y, 0.35), both=True)
    c.press((0.034, -0.042, 0.06), (0.03, 0.045, 0.062), soft=0.035, both=True)
    c.press((0.02, -0.052, 0.11), (0.012, -0.066, 0.205), 0.032, 0.017, soft=0.03, both=True)
    c.press((0.036, -0.022, 0.108), (0.016, 0.014, 0.04), soft=0.022, rot=Q(Y, 0.3), both=True)
    # Muzzle: a soft split upper lip over a small firm chin.
    c.press((0, -0.048, 0.222), (0.035 * f, 0.029 * f, 0.036), soft=0.025)
    c.press((0.016, -0.057, 0.233), (0.02 * f, 0.02, 0.026), soft=0.012, both=True)
    c.press((0, -0.081, 0.206), (0.023, 0.018, 0.029), soft=0.014)
    c.press((0.018, -0.036, 0.243), (0.0135, 0.0115, 0.013), soft=0.012, both=True)
    # Nostrils like commas, the line of the mouth, and the sockets.
    c.carve((0.017, -0.036, 0.257), (0.0045, 0.0075, 0.012), rot=Q(Z, -0.7) @ Q(Y, 0.45), soft=0.004, both=True)
    c.carve((0.0235, -0.0315, 0.247), (0.008, 0.0032, 0.01), rot=Q(Z, 0.35), soft=0.004, both=True)
    c.carve((0, -0.07, 0.262), (0, -0.05, 0.268), 0.003, 0.002, soft=0.004)
    for a, b in (((0.0, -0.0735, 0.244), (0.022, -0.072, 0.222)), ((0.022, -0.072, 0.222), (0.034, -0.064, 0.178))):
        c.carve(a, b, 0.0032, 0.0034, soft=0.005, both=True)
    c.carve(eye_at, (0.0215, 0.02, 0.0235), soft=0.007, both=True)
    return c




def collar_line(g):
    """Middle and direction of the collar on the neck."""
    a, d = V(g.up(bones["neck"])), V(g.up(bones["poll"]))
    return a.lerp(d, 0.6), (d - a).normalized()


def hide(g, p, n):
    """Colour, length and lie of the coat on body, neck and legs."""
    x, y, z = p.T
    h = np.where(y < 0.42 + g.lift, y / (1 + g.lift / 0.42), y - g.lift)
    side = np.abs(x)
    fine, broad = noise(p, 0.02, 5 + g.i), noise(p, 0.1, 8 + g.i)
    leg = ramp(0.45, 0.33, h + 0.012 * fine) * ramp(0.2, 0.1, np.minimum(np.abs(z - 0.23), np.abs(z + 0.33)))
    leg = np.maximum(leg, ramp(0.36, 0.3, h))
    if g is proud:
        # Hairy trousers down to the knee and the hock.
        leg = ramp(0.31, 0.24, h + 0.02 * fine)
    throat, up = collar_line(g)
    along = (p - rows(throat)) @ rows(up)
    neck = ramp(-0.13, -0.02, along) * ramp(0.12, 0.28, z)
    ridge = ramp(0.055, 0.0, side) * ramp(0.3, 0.8, n[:, 1])
    under = ramp(0.55, 0.47, h) * (1 - leg)
    thigh = bell(z, -0.33, 0.13) * ramp(0.4, 0.5, h) * ramp(0.76, 0.66, h) * ramp(0.04, 0.09, side)
    if g is proud:
        # White in the sun, warm cream wherever it is turned away from it.
        coat = Coat(len(p), 0xFBF5E8)
        shade = ramp(0.35, -0.55, n[:, 1] + 0.1 * broad)
        coat.lay(0xE6C795, 0.62 * shade).lay(0xE3C08C, 0.4 * ramp(0.6, 0.42, h + 0.05 * broad)).lay(0xFFFDF6, 0.8 * ramp(0.1, 0.02, side))
        coat.lay(0xB98F5E, 0.75 * leg * ramp(0.24, 0.04, h)).lay(0xD9B682, 0.45 * thigh * ramp(-0.2, 0.5, fine))
        # Short on the back, a long skirt along the belly, a mane down the throat.
        mane = neck * ramp(-0.1, 0.5, n[:, 2])
        skirt = ramp(0.62, 0.5, h)
        length = 0.036 + 0.05 * ramp(0.04, 0.13, side) + 0.07 * skirt + 0.012 * broad + 0.075 * mane + 0.03 * ridge
    elif g is greedy:
        coat = Coat(len(p), 0xA9562A)
        coat.lay(0xC97A3E, 0.55 * ramp(-0.3, 0.5, broad) * ramp(0.76, 0.6, h)).lay(0x84401F, 0.7 * ramp(0.66, 0.76, h))
        coat.lay(0x2A1713, 0.95 * ramp(0.032, 0.012, side + 0.007 * fine) * ramp(0.2, 0.6, n[:, 1]))
        coat.lay(0xF0DDB8, 0.95 * ramp(0.53, 0.47, h + 0.012 * fine) * (1 - leg))
        coat.lay(0x2A1713, 0.9 * bell(h, 0.545, 0.022) * ramp(0.05, 0.1, side) * ramp(0.24, 0.12, np.abs(z + 0.03)))
        front = ramp(0.1, 0.7, n[:, 2])
        coat.lay(0xE8CFA4, 0.85 * leg * (1 - front)).lay(0x2A1713, 0.95 * leg * front)
        coat.lay(0x2A1713, 0.8 * neck * ramp(0.02, 0.0, side) * ramp(0.3, 0.8, -n[:, 2]))
        length = 0.038 + 0.012 * broad + 0.03 * under + 0.034 * thigh + 0.05 * ridge * ramp(0.05, 0.25, z)
    else:
        coat = Coat(len(p), 0x1C191D)
        coat.lay(0x3A3034, 0.6 * ramp(-0.2, 0.6, broad)).lay(0x5A4336, 0.55 * thigh * ramp(-0.4, 0.5, fine))
        coat.lay(0x4B4A55, 0.35 * ramp(0.2, 0.75, n[:, 1])).lay(0x100E12, 0.8 * leg)
        coat.lay(0xCFC6BA, 0.9 * ramp(0.11, 0.075, h + 0.008 * fine) * ramp(0.0, 0.2, z))
        length = 0.062 + 0.028 * broad + 0.03 * under + 0.045 * thigh * ramp(-0.5, 0.4, noise(p, 0.05, 71)) + 0.03 * ridge
    coat.dim(1 + 0.08 * fine + 0.06 * broad)
    bare = 0.012 + 0.006 * ramp(0.05, 0.12, h) + 0.02 * bell(h, 0.1, 0.03) * ramp(0.2, -0.6, n[:, 2])
    length = length * (1 - leg) + bare * leg
    # The hair is worn short where the collar rubs, and the skull covers the end.
    length = length * (1 - 0.72 * bell(along, 0.0, 0.03))
    length = np.maximum(0.012, length * (1 - 0.55 * ramp(0.06, 0.16, along)))
    away = np.sign(x) * ramp(0.0, 0.02, side)
    flow = np.stack((0.5 * away * (1 - ramp(0.03, 0.12, side)), -0.25 - 0.95 * ramp(0.02, 0.12, side), -0.62 + 0 * z), 1)
    down = np.stack((0.4 * x / 0.06, -1 + 0 * x, -0.12 + 0 * x), 1)
    flow = flow * (1 - neck[:, None]) + down * neck[:, None]
    flow = flow * (1 - leg[:, None]) + rows((0, -1, -0.16)) * leg[:, None]
    return coat.c, np.clip(length, 0, 0.158), flow


def face(g, p, n):
    x, y, z = p.T
    side = np.abs(x)
    fine, broad = noise(p, 0.012, 15 + g.i), noise(p, 0.04, 18 + g.i)
    orbit = np.linalg.norm((np.stack((side, y, z), 1) - rows(eye_at)) / rows((1, 0.9, 1.1)), axis=1)
    muzzle = ramp(0.185, 0.222, z + 0.006 * fine)
    bridge = ramp(0.034, 0.016, side) * ramp(0.05, 0.1, z) * ramp(0.1, 0.6, n[:, 1])
    if g is proud:
        coat = Coat(len(p), 0xF8F1E3).lay(0xE7D3B3, 0.45 * ramp(-0.2, 0.6, broad))
        coat.lay(0xE9C2AE, 0.75 * muzzle).lay(0xD9A08F, 0.6 * ramp(0.236, 0.255, z))
        rim, lid = 0x5C3D31, 0.7
    elif g is greedy:
        coat = Coat(len(p), 0xA85A2C).lay(0xC98247, 0.5 * ramp(-0.2, 0.6, broad))
        stripe = bell(y, 0.012 - 0.26 * (z - 0.09), 0.017) * ramp(0.02, 0.034, side)
        coat.lay(0xF3E2BF, 0.95 * bell(y, 0.036 - 0.24 * (z - 0.09), 0.011) * ramp(0.02, 0.034, side) * ramp(0.03, 0.06, z))
        coat.lay(0x26150F, 0.95 * stripe * ramp(0.05, 0.09, z)).lay(0x26150F, 0.75 * bridge * ramp(0.21, 0.13, z))
        coat.lay(0xF3E2BF, 0.95 * muzzle).lay(0xF0DDB8, 0.8 * ramp(-0.055, -0.078, y))
        coat.lay(0x3A231C, 0.85 * ramp(0.24, 0.258, z))
        rim, lid = 0x1A0E0B, 0.95
    else:
        coat = Coat(len(p), 0x1B181C).lay(0x3B3236, 0.5 * ramp(-0.2, 0.6, broad))
        star = np.hypot(x * 1.25, y - 0.058 + 0.25 * (z - 0.07)) + 0.004 * fine
        coat.lay(0xF6EFE4, 0.97 * ramp(0.022, 0.014, star) * ramp(0.02, 0.06, z))
        coat.lay(0xB5A99C, 0.85 * muzzle).lay(0x2A2326, 0.8 * ramp(0.24, 0.258, z))
        rim, lid = 0x0D0A0C, 0.95
    coat.lay(rim, lid * ramp(0.031, 0.0225, orbit)).dim(1 + 0.1 * fine)
    long = 0.02 if g is proud else 0.019
    length = 0.01 + (long - 0.01) * ramp(0.13, 0.0, z) + 0.02 * ramp(0.02, -0.06, z)
    length = length * (1 - 0.72 * muzzle) * ramp(0.021, 0.034, orbit)
    # A forelock falls between the horns.
    lock = bell(x, 0, 0.026) * bell(z, 0.055, 0.03) * ramp(0.03, 0.055, y)
    length = length + (0.034, 0.028, 0.04)[g.i] * lock
    length = length + (0.05, 0.02, 0.028)[g.i] * ramp(-0.035, -0.08, y) * ramp(0.09, 0.0, z)
    length = length * (1 - ramp(0.252, 0.262, z))
    flow = np.stack((1.3 * x / 0.06, 0.35 * y / 0.06 - 0.35 * ramp(0.02, -0.05, y), -1 + 0 * z), 1)
    flow = flow * (1 - lock[:, None]) + rows((0, -0.3, 1)) * lock[:, None]
    return coat.c, np.clip(length, 0, 0.12), flow


def beard(g):
    long, wide = ((0.25, 0.03), (0.12, 0.028), (0.12, 0.014))[g.i]
    c = Clay((-0.06, -long - 0.05, -0.08), (0.06, 0.04, 0.06), 0.004)
    c.press((0, 0.006, 0), (0, -long * 0.72, -0.014), wide, 0.005)

    def paint(p, n):
        t = ramp(0, -long * 0.7, p[:, 1])
        root, tip = ((0xF2E8D6, 0xFFFBF0), (0x3A2118, 0x8A4A28), (0x141216, 0x4A3B3A))[g.i]
        tint = Coat(len(p), root).lay(tip, t).dim(1 + 0.1 * noise(p, 0.01, 3))
        return tint.c, (0.05 + 0.045 * t) * (1 if g is not nervous else 0.7), np.tile(rows((0, -1, -0.05)), (len(p), 1)) + n * 0.05

    return c, paint


def tail(g):
    c = Clay((-0.05, -0.05, -0.15), (0.05, 0.12, 0.05), 0.005)
    c.press((0, -0.012, 0.012), (0, 0.045, -0.07), 0.022, 0.012)

    def paint(p, n):
        t = ramp(0.0, -0.06, p[:, 2])
        root, tip = ((0xF2E8D6, 0xFFFDF6), (0x2A1713, 0x3A2118), (0x1B181C, 0xEFE8DC))[g.i]
        tint = Coat(len(p), root).lay(tip, t).dim(1 + 0.1 * noise(p, 0.01, 4))
        return tint.c, 0.045 + 0.035 * t, np.tile(rows((0, 0.25, -1)), (len(p), 1)) + n * 0.25

    return c, paint


def ear(g, s):
    from features import cup

    high, wide = ((0.165, 0.034), (0.15, 0.036), (0.18, 0.038))[g.i]
    p, faces, n, f, a, inside = cup(s, high, wide, taper=2.1, blunt=0.75, depth=0.032, lean=0.01)
    skin, outer, edge = ((0xE8B9A3, 0xF3EADA, 0xFFF8EC), (0x8A5A41, 0x9A4F28, 0x2A1713), (0x4B3A3C, 0x1C191D, 0x3B3236))[g.i]
    tint = Coat(len(p), outer).lay(skin, 0.9 * inside * ramp(1.0, 0.55, np.abs(a)))
    tint.lay(edge, 0.7 * ramp(0.7, 1.0, np.maximum(np.abs(a), f))).dim(1 + 0.08 * noise(p, 0.01, 9))
    length = 0.009 + 0.012 * inside * ramp(0.4, 0.9, np.abs(a)) + 0.008 * (1 - inside)
    flow = np.stack((0.5 * a, 1 + 0 * a, 0 * a), 1)
    return p, faces, tint.c, length, flow, n


def skins():
    """The combed parts, packed apart from the scenery with their exact lie."""
    from sculpt import flatten, pelt
    from studio import frame

    names = []

    def add(name, skin, paint):
        p, faces, n = skin
        c, length, flow = paint(p, n)
        pelt(frame(name), p, faces, c, length, flatten(flow, n))
        names.append(name)

    for g in kinds:
        tag = f"Goat{g.i}"
        add(tag + "Body", torso(g, 0.0085).skin(15000, 2), lambda p, n: hide(g, p, n))
        add(tag + "Head", skull(g, 0.0038).skin(12000, 1), lambda p, n: face(g, p, n))
        for part, made in ((tag + "Beard", beard(g)), (tag + "Tail", tail(g))):
            add(part, made[0].skin(700, 1), made[1])
        for s in (-1, 1):
            p, faces, c, length, flow, n = ear(g, s)
            pelt(frame(tag + "Ear" + "LR"[s > 0]), p, faces, c, length, flatten(flow, n))
            names.append(tag + "Ear" + "LR"[s > 0])
    return names


def eye(g):
    """A goat sees the whole horizon at once: the pupil is a level slot."""
    from studio import Model

    h = Model(f"Goat{g.i}Eye")
    r, count = 0.0382, 64
    inner, outer = ((0xF6D98A, 0xC98F3C), (0xF2A93B, 0xA8521A), (0xEDE07A, 0xA79A2E))[g.i]
    from studio import scale
    from wild import blend

    lit = Random(31 + g.i)
    grain = [lit.uniform(0.7, 1.25) for _ in range(count)]
    slot = [(abs(cos(tau * i / count)) / 0.6) ** 3.4 + (abs(sin(tau * i / count)) / 0.175) ** 3.4 for i in range(count)]
    slot = [k ** (-1 / 3.4) for k in slot]
    points, tones, faces = [], [], []
    # Shares between the edge of the pupil and the edge of the iris.
    rows_ = [("p", 0.0), ("p", 0.6), ("p", 0.97), ("i", 0.0), ("i", 0.1), ("i", 0.3), ("i", 0.55), ("i", 0.8), ("i", 1.0), ("o", 0.9), ("o", 1.1), ("o", 1.4), ("o", 1.65)]
    for j, (zone, f) in enumerate(rows_):
        for i in range(count):
            t = tau * i / count
            a = slot[i] * f if zone == "p" else slot[i] + (0.84 - slot[i]) * f if zone == "i" else f
            points.append((r * sin(a) * cos(t), r * sin(a) * sin(t), r * cos(a)))
            if zone == "p":
                tone = 0x050406
            elif zone == "o" or f > 0.95:
                tone = 0x1A0F0B if f < 1.2 else 0x2A1C18
            else:
                tone = scale(blend(inner, outer, f), grain[i] * (0.95 - 0.35 * sin(t)) * (0.55 if f < 0.05 else 1))
            tones.append(scale(tone, 1))
            if j:
                a, b = (j - 1) * count + i, (j - 1) * count + (i + 1) % count
                faces.append((a, a + count, b + count, b) if j > 1 else (a, a + count, b + count))
    h.part("Eye", points, faces, colors=tones, smooth=True)
    for x, y, k in [(-0.012, 0.013, 0.0052), (0.01, 0.006, 0.0022)]:
        h.ball((x, y, (r * r - x * x - y * y) ** 0.5), (k, k, k * 0.45), 0xFFFBF0, "Glint", n=10, k=6)
    h.finish()


def horn(g):
    from studio import Model, scale
    from wild import blend

    h = Model(f"Goat{g.i}Horns")
    root, tip = ((0x8A6A44, 0x2E2119), (0x5D4632, 0x1E1613), (0x4A3D36, 0x14100F))[g.i]
    for s in (-1, 1):
        base = V((s * horn_at[0], horn_at[1] - 0.03, horn_at[2]))
        n = 150
        path, rad = [], []
        for i in range(n + 1):
            t = i / n
            if g is proud:
                # Two great corkscrews that part like the arms of a lyre.
                w = 0.024 * ramp(0, 0.2, t) * (1 - 0.5 * t)
                a = s * (tau * 2.1 * t + 0.4)
                p = base + V((s * (0.17 * t + 0.05 * t * t) + w * sin(a), 0.46 * t, -0.1 * t - 0.12 * t * t + w * cos(a)))
                k = 0.031 * (1 - t**1.8) + 0.003
            elif g is greedy:
                # Great sabres that sweep over the back.
                a = 0.25 + 2.55 * t
                p = base + V((s * (0.04 * t + 0.13 * t * t), 0.265 * (sin(a) - sin(0.25)) , 0.265 * (cos(a) - cos(0.25))))
                k = 0.0315 * (1 - t**2.2) + 0.003
            else:
                a = 0.55 + 1.05 * t
                p = base + V((s * (0.025 * t + 0.03 * t * t), 0.2 * (sin(a) - sin(0.55)) + 0.09 * t, 0.2 * (cos(a) - cos(0.55))))
                k = 0.0165 * (1 - t**1.6) + 0.002
            path.append(p)
            rad.append(k)

        def section(t, a, k):
            if g is proud:
                twist = s * tau * 2.1 * t
                flat = 1 + 0.36 * cos(2 * (a - twist)) + 0.12 * cos(4 * (a - twist))
                ring = 0.045 * sin(tau * 46 * t) * (1 - t)
                tone = blend(root, tip, t**0.8)
                return k * (flat + ring), scale(tone, 0.82 + 0.3 * flat + 2.0 * ring)
            if g is greedy:
                # Knots on the leading edge, one for every half year.
                knot = max(0, sin(tau * 9.5 * t**0.86)) ** 0.6 * (1 - t) ** 0.4 * max(0, cos(a)) ** 0.7
                ring = 0.03 * sin(tau * 60 * t)
                tone = blend(root, tip, t)
                return k * (1 - 0.13 * abs(sin(a)) + 0.34 * knot + ring), scale(tone, 0.75 + 0.55 * knot + 3 * ring)
            ring = 0.09 * sin(tau * 19 * t) * (1 - t) ** 0.5
            return k * (1 - 0.2 * abs(sin(a)) + ring), scale(blend(root, tip, t), 0.9 + 2.2 * ring)

        h.tube(path, rad, 0xFFFFFF, "Horn", 18, section)
    h.finish()


def hooves():
    from studio import Model, scale

    for g in kinds:
        h = Model(f"Goat{g.i}Hoof")
        dark, pale = ((0x5A4636, 0x9A8262), (0x2E211B, 0x5E4636), (0x17130F, 0x3A302A))[g.i]
        w = 1.16 * g.bone
        for s in (-1, 1):
            pts, faces, tones = [], [], []
            m = 16
            for j, (y, back, fore, half) in enumerate(
                [(0.016, -0.019, 0.014, 0.0105), (0.008, -0.022, 0.018, 0.0118), (-0.008, -0.024, 0.025, 0.0126), (-0.024, -0.026, 0.0335, 0.0132), (-0.0345, -0.027, 0.039, 0.0128), (-0.036, -0.025, 0.036, 0.0112)]
            ):
                for i in range(m):
                    a = tau * i / m
                    c, q = cos(a), sin(a)
                    z = (fore + back) / 2 + (fore - back) / 2 * c
                    # The inner wall is flat, so that the two toes meet.
                    x = half * (abs(q) ** 0.8) * (1 if q > 0 else -0.72) * (1 - 0.42 * max(0, c) ** 3)
                    pts.append((s * (0.0118 + x * 1.0) * w, y, z * w))
                    tones.append(scale(dark if j > 1 else pale, 0.85 + 0.2 * ((i * 7 + j * 3) % 5) / 5))
                    if j:
                        a0, b0 = (j - 1) * m + i, (j - 1) * m + (i + 1) % m
                        f = (a0, b0, b0 + m, a0 + m)
                        faces.append(f[::-1] if s > 0 else f)
            faces.append(tuple(range(m)) if s > 0 else tuple(reversed(range(m))))
            faces.append(tuple(reversed(range(5 * m, 6 * m))) if s > 0 else tuple(range(5 * m, 6 * m)))
            h.part("Horn", pts, faces, colors=tones, smooth=True)
            h.ball((s * 0.013 * w, 0.055, -0.045), (0.0085, 0.012, 0.0085), dark, "Horn", Q(X, -0.4), 10, 6)
        h.finish()


ribbons = [0xC8202E, 0x1C8FA6, 0xF2B233]


def collars():
    from studio import Model, orient, scale

    for g in kinds:
        h = Model(f"Goat{g.i}Collar")
        r, thick = 0.083 * g.neck, 0.0055
        # A plaited band. Three strands go over and under each other.
        for k in range(3):
            path = []
            for i in range(97):
                a = tau * i / 96
                q = 14 * a + tau * k / 3
                path.append(((r + 0.0035 * cos(2 * q)) * sin(a), 0.0125 * sin(q), (r * 1.1 + 0.0035 * cos(2 * q)) * cos(a)))
            h.tube(path, thick, (0xF4E7CB, ribbons[g.i], 0x6B4A2E)[k], "Cloth", 6)
        h.finish()

        b = Model(f"Goat{g.i}Bell")
        # A hammered bell with a wooden clapper on a leather loop.
        b.pipe((0, -0.012, 0), 0.0105, 0.0032, 0x5B3A22, "Hide", Q(Y, pi / 2), 20)
        b.turn("Brass", (0, -0.082, 0), [(0.0335, 0.0), (0.0345, 0.003), (0.0305, 0.01), (0.0268, 0.03), (0.0245, 0.046), (0.017, 0.056), (0.006, 0.0595), (0.001, 0.06)], 0xFFFFFF, Q(X, -pi / 2), 32)
        b.turn("Brass", (0, -0.082, 0), [(0.0305, 0.0), (0.0275, 0.01), (0.0235, 0.03), (0.019, 0.047), (0.001, 0.052)][::-1], 0x6A5236, Q(X, -pi / 2), 32)
        b.pipe((0, -0.072, 0), 0.031, 0.0013, 0xFFF0C0, "Brass", Q(X, pi / 2), 32)
        b.rod((0, -0.04, 0), (0.002, -0.088, 0.003), 0.0028, 0x5B3A22, "Hide")
        b.ball((0.002, -0.09, 0.003), (0.0075, 0.009, 0.0075), 0x8A5A32, "Hide", n=12, k=8)
        b.finish()

        # The ribbon: a loop, a knot and two long tails.
        t = Model(f"Goat{g.i}Ribbon")
        lit = Random(60 + g.i)

        def band(line, wide, bend):
            pts, faces, tones, n = [], [], [], len(line)
            for i, p in enumerate(line):
                d = (V(line[min(n - 1, i + 1)]) - V(line[max(0, i - 1)])).normalized()
                side = d.cross(V((0, 0, 1)) if abs(d.z) < 0.9 else V((0, 1, 0))).normalized()
                side = (side + V((0, 0, bend * sin(i * 0.9)))).normalized()
                w = wide * (0.55 + 0.45 * min(1, i / 3))
                for j in range(5):
                    u = (j - 2) / 2
                    pts.append(V(p) + side * w * u + d.cross(side) * 0.003 * (1 - u * u))
                    tones.append(scale(ribbons[g.i], (1.12 if j in (0, 4) else 0.86) * lit.uniform(0.94, 1.06)))
                    if i and j:
                        q = i * 5 + j
                        faces.append((q - 6, q - 5, q, q - 1))
            t.part("Cloth", pts, faces, colors=tones, smooth=True)

        for s in (-1, 1):
            band([(s * 0.004 + s * 0.052 * sin(pi * k / 9) + s * 0.012 * k / 9, 0.006 + 0.028 * sin(tau * k / 9 + 0.4) * 0.6, 0.012 + 0.012 * sin(pi * k / 9)) for k in range(10)], 0.013, 0.3)
            band([(s * (0.004 + 0.034 * (k / 13) ** 0.8) + 0.006 * sin(k * 0.9), -0.158 * k / 13 - 0.012 * (s > 0), 0.014 + 0.012 * sin(k * 0.8 + s)) for k in range(14)], 0.0145, 0.35)
        t.ball((0, 0, 0.014), (0.012, 0.0105, 0.009), ribbons[g.i], "Cloth", n=12, k=7)
        t.finish()


def build():
    for g in kinds:
        eye(g)
        horn(g)
    hooves()
    collars()


if __name__ == "__main__":
    import sys

    sys.path.insert(0, sys.argv[1])
    from look import look
    from rock import Rock

    out = sys.argv[2]
    for g in kinds:
        body, head = torso(g), skull(g)
        r = Rock((-0.34, -0.03, -0.66), (0.34, 1.3, 0.9), 0.0075)
        gx, gy, gz = np.meshgrid(*r.axes, indexing="ij")
        p = np.stack((gx, gy, gz), -1)

        def lay(clay, at, pitch):
            b = Rock((0, 0, 0), (1, 1, 1), 0.5)
            b.low, b.voxel, b.d = clay.low.astype(np.float32), clay.voxel, clay.d
            q = p - np.array(at)
            cs, sn = np.cos(pitch), np.sin(pitch)
            q = np.stack((q[..., 0], cs * q[..., 1] + sn * q[..., 2], -sn * q[..., 1] + cs * q[..., 2]), -1)
            edge = np.array(clay.d.shape) * clay.voxel + clay.low
            inside = np.all((q > clay.low + 0.012) & (q < edge - 0.02), -1)
            r.d = np.minimum(r.d, np.where(inside, b.at(q), 0.03).astype(np.float32))

        lay(body, (0, 0, 0), 0)
        lay(head, g.up(bones["poll"]), 0.42)
        look(r, f"{out}/goat-{g.i}-side.png", (0, 0.62, 0.05), 1.45, 0.05, 1.7, 1.4, 12, px=560, sun=(9, 14, 8), sea=None)
        look(r, f"{out}/goat-{g.i}-front.png", (0, 0.62, 0.05), 0.55, 0.1, 1.7, 1.4, 12, px=560, sun=(-9, 14, 8), sea=None)
        h = Rock((0, 0, 0), (1, 1, 1), 0.5)
        h.low, h.voxel, h.d = head.low.astype(np.float32), head.voxel, head.d
        look(h, f"{out}/goat-{g.i}-head.png", (0, -0.02, 0.09), 0.9, 0.12, 0.46, 0.38, 12, px=560, sun=(-9, 14, 8), sea=None)
