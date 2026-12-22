"""Two observatory keepers and the bows of their floating roosts."""

from math import sin, cos, pi
import numpy as np
from sculpt import Clay, Coat, ramp, noise
from fauna import groom, iris, vane
from studio import X, Y, Z, Q, V, UP, Model, G, B, white, dims, bez
from wild import blend
from academy import peacock, wine, fillet, marble
from ornament import lantern


def keeper(i):
    primary = 0x9D4325 if not i else 0xA7B7C7
    shade = 0x482228 if not i else 0x424876
    light = 0xFFF2CE if not i else 0xF2F7FF
    down = 0xF39833 if not i else 0x8FA4CC
    scarf = peacock if not i else wine
    h = Model("Owl" + str(i))
    c = Clay((-0.81, 0, -0.789), (0.81, 1.39, 0.769), 0.032)
    c.press((0, 0.627, 0), (0.642, 0.491, 0.616))
    c.press((0, 0.846, -0.043), (0.554, 0.381, 0.528), soft=0.18)

    def mantle(p, n):
        x, y, z = p.T
        chest = ramp(0.079, 0.501, z + 0.062 * noise(p, 0.096))
        coat = Coat(len(p), primary).lay(light, chest)
        coat.lay(shade, 0.486 * ramp(0.62, 0.949, y)).dim(1 + 0.193 * noise(p, 0.093, 7))
        return (
            coat.c,
            0.126 + 0.021 * chest,
            np.stack((x * 0.613, -np.ones(len(p)), z * 0.39 - 0.12), 1),
        )

    groom(h, c, mantle)
    for d in [-1, 1]:
        for k in range(3):
            p = V((0.29 * d + (k - 1) * 0.104, 0.094, 0.271))
            h.ball(p, (0.077, 0.091, 0.199), 0xE08C24, "Enamel", Q(Y, 0.196 * (k - 1)), 10, 6)
            h.ball(p + Z * 0.179 - Y * 0.017, (0.043, 0.036, 0.076), white, B, n=8, k=5)
        h.ball((d * 0.114, 0.273, -0.543), (0.197, 0.107, 0.439), shade, "Fur", Q(Y, d * 0.257))
    h.pipe((0, 0.979, 0), 0.619, 0.117, scarf, "Wool", UP, n=31)
    h.pipe((0, 0.994, 0), 0.722, 0.031, white, G, UP, n=37)
    h.ring((0, 0.869, 0.714), 0.158, 0.103, 0.044, white, fillet, n=17)
    h.ball((0, 0.861, 0.72), (0.109, 0.11, 0.071), white, "Corona" if not i else "Aether")
    h.finish()
    h = Model("Mask" + str(i))
    # Two overlapping heart-shaped facial discs behind the brass spectacles.
    c = Clay((-0.912, -0.532, -0.708), (0.912, 0.859, 0.812), 0.024)
    c.press((0, 0.097, -0.028), (0.794, 0.534, 0.604))
    c.press((0.339, 0.067, 0.402), (0.433, 0.426, 0.274), both=True, soft=0.168)
    c.press((0.502, 0.327, -0.074), (0.737, 0.717, -0.144), 0.194, 0.046, both=True, soft=0.118)

    def disc(p, n):
        x, y, z = p.T
        a = np.abs(x)
        r = np.hypot(a - 0.371, y - 0.064)
        front = ramp(0.208, 0.471, z)
        coat = Coat(len(p), primary).lay(shade, ramp(0.323, 0.631, y))
        coat.lay(light, front * ramp(0.497, 0.39, r + 0.027 * noise(p, 0.044)))
        coat.lay(down, 0.68 * front * ramp(0.408, 0.311, r)).lay(
            shade, front * ramp(0.339, 0.301, r)
        )
        flow = np.stack(
            (x * 0.74 + np.sign(x) * (a - 0.343) * front, y - 0.021, np.full(len(x), -0.413)), 1
        )
        return coat.c, 0.062 + 0.053 * ramp(0.377, -0.181, z), flow

    groom(h, c, disc, 9400)
    for s in [-1, 1]:
        q = Q(Y, 0.244 * s)
        rim = V((s * 0.406, 0.074, 0.704))
        h.ball(rim - q @ Z * 0.063, (0.319, 0.32, 0.127), shade, "Lacquer", q, n=28, k=14)
        h.pipe(rim, 0.317, 0.026, white, fillet, q, n=42)
        h.pipe(rim + q @ Z * 0.019, 0.281, 0.012, white, G, q, n=36)
        for j in range(12):
            a = j * pi / 6
            h.ball(
                rim + q @ V((0.32 * cos(a), 0.32 * sin(a), 0.022)), (0.016,) * 3, white, G, n=7, k=5
            )
        h.rod(rim + q @ X * (0.314 * s), (0.746 * s, 0.086, 0.059), 0.019, white, G, n=9)
        for j in range(5):
            vane(
                h,
                (s * (0.293 + j * 0.087), 0.323, 0.151),
                (s * (0.417 + j * 0.074), 0.524, 0.263),
                (s * (0.643 + 0.055 * j), 0.826 - 0.047 * j, -0.17),
                Z,
                0.109,
                blend(primary, shade, j / 5),
                tip=down,
            )
        for j in range(6):
            vane(
                h,
                (s * 0.127, 0.291, 0.616),
                (s * (0.262 + 0.041 * j), 0.511, 0.551),
                (s * (0.356 + 0.074 * j), 0.574 - 0.051 * j, 0.372),
                Z,
                0.079,
                light,
                tip=down,
            )
    h.tube(
        [(0, 0.128, 0.561), (0, 0.072, 0.716), (0, -0.021, 0.833), (0, -0.177, 0.887)],
        [0.091, 0.135, 0.084, 0.011],
        0xFFAA3C,
        "Enamel",
        14,
    )
    h.finish()
    h = Model("Wing" + str(i))
    h.ball((0.216, -0.214, 0), (0.186, 0.326, 0.361), primary, "Fur", n=19, k=10)
    for row in range(3):
        for j in range(10 - row):
            f = j / (9 - row)
            z = 0.341 - 0.729 * f
            vane(
                h,
                (0.147, 0.016, z * 0.54),
                (0.394 + 0.047 * row, -0.238, z),
                (0.249 + 0.072 * row, -0.695 - 0.151 * f + 0.218 * row, z - 0.18 + 0.06 * row),
                X,
                0.091,
                blend(primary, shade, 0.49 + 0.38 * cos(j)),
                tip=light if (j + row) % 3 else down,
            )
    h.finish()


def build():
    h = Model("Roost")
    for i, at in enumerate(dims["wings"]):
        d = 2 * i - 1
        p = V(at)
        h.turn(
            marble,
            p,
            [
                (0.257, -1.183),
                (0.469, -0.809),
                (0.926, -0.437),
                (1.147, -0.306),
                (1.264, -0.081),
                (1.13, -0.011),
            ],
            0xE5BF8F,
            UP,
            n=18,
        )
        for y, w in [(-0.167, 1.261), (-0.47, 0.91), (-0.947, 0.447)]:
            h.pipe(p + Y * y, w, 0.067, white, B, UP, n=19)
        h.pipe(p + V((0, 1.47, -1.184)), 2.091, 0.137, white, fillet, n=52)
        h.pipe(p + V((0, 1.47, -1.183)), 1.817, 0.044, white, "Corona" if not i else "Aether", n=51)
        for k in range(9):
            a = pi * (k - 4) / 9
            h.rod(
                p + V((1.921 * sin(a), 1.447 + 1.921 * cos(a), -1.16)),
                p + V((2.471 * sin(a), 1.444 + 2.471 * cos(a), -1.16)),
                0.104,
                white,
                fillet,
                0.016,
                n=9,
            )
        end = V((d * 8.671 + 0.657, 20.221, -12.968))
        h.tube(
            [
                bez(p - Y * 0.771, p - Y * 1.431 - X * d * 1.813, end - Y * 2.537, end, k / 16)
                for k in range(17)
            ],
            0.131,
            white,
            fillet,
            n=9,
        )
        lantern(h, p - Y * 1.33, 0.249, "Pearl")
        keeper(i)
    h.finish()
    h = Model("Pupil")
    iris(h, (0, 0, 0), 0.0382, 0xF59529, pupil=0.515, depth=1, count=54)
    h.finish()
