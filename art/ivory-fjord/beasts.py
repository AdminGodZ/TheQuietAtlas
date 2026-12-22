"""A harbour seal and two pups on the pressure ridge."""

import numpy as np
from studio import V, Q, Y, Z, X, UP, Model, dims, white
from fauna import iris, groom, whiskers
from sculpt import Clay, Coat, noise, bell, ramp
from glacier import ice, snow, pale


def build():
    for j, dye in enumerate([0x687C96, 0xFFEDCE]):
        h = Model("Seal" + str(j))
        c = Clay((-0.7, -0.08, -1.51), (0.7, 1.184, 0.854), 0.032)
        c.press((0, 0.331, -0.37), (0.541, 0.351, 0.973), rot=Q(X, -0.061))
        c.press((0, 0.48, 0.155), (0.53, 0.484, 0.47), soft=0.186)
        c.press((0, 0.496, 0.212), (0, 0.895, 0.346), 0.423, 0.309, soft=0.164)
        c.floor(0.011)

        def back(p, n):
            x, y, z = p.T
            fine = noise(p, 0.029, 55)
            coat = Coat(len(p), dye)
            coat.lay(0xFFF6DE, ramp(0.12, 0.573, z + 0.081 * fine))
            if not j:
                coat.lay(0x283652, ramp(0.26, 0.531, noise(p, 0.092, 358)) * ramp(0.51, -0.141, z))
                coat.lay(0xB9CAD6, 0.41 * ramp(0.37, 0.63, fine))
            coat.dim(1 + 0.123 * fine)
            return (
                coat.c,
                (0.043 + j * 0.038) * ramp(0.03, 0.113, y),
                np.stack((x, -0.635 - y, -1 + x * 0), 1),
            )

        groom(h, c, back, 9700)
        for s in [-1, 1]:
            # Flat webbing and articulated-looking finger ridges.
            h.ball(
                (s * 0.57, 0.159, 0.274),
                (0.167, 0.081, 0.477),
                dye,
                "Fur",
                Q(Y, s * 0.867) @ Q(X, 0.131),
                22,
                10,
            )
            for i in range(5):
                v = (i - 2) * 0.061
                p = V((s * (0.813 + v), 0.092, 0.576 - v))
                tip = p + V((s * (0.161 - 0.029 * abs(i - 2)), 0, 0.108))
                h.tube([(s * 0.433, 0.223, 0.216), p, tip], [0.049, 0.055, 0.024], dye, "Fur", 9)
                h.rod(
                    tip, tip + V((0.029 * s, -0.009, 0.021)), 0.018, 0x614841, "Lacquer", 0.004, 7
                )
                h.ball(
                    (s * (0.168 + v), 0.223, -1.324),
                    (0.079, 0.061, 0.442 - 0.014 * i),
                    dye,
                    "Fur",
                    Q(Y, -s * (0.274 + 0.07 * (i - 2))) @ Q(X, 0.211),
                    14,
                    8,
                )
        h.finish()
        h = Model("Muff" + str(j))
        c = Clay((-0.576, -0.42, -0.532), (0.576, 0.494, 0.622), 0.0135)
        c.press((0, 0.012, -0.038), (0.467, 0.364 + j * 0.024, 0.411))
        c.press((0, -0.088, 0.154), (0.361, 0.237, 0.262), soft=0.1)
        c.press((0.109, -0.112, 0.385), (0.173, 0.133, 0.14), soft=0.067, both=True)
        c.press((0, -0.199, 0.353), (0.158, 0.084, 0.099), soft=0.058)
        eye = (0.257, 0.043, 0.29)
        c.carve(eye, (0.091, 0.09, 0.093), both=True, soft=0.026)

        def face(p, n):
            x, y, z = p.T
            fine = noise(p, 0.027)
            coat = Coat(len(p), dye)
            coat.lay(0xFFF3D5, ramp(-0.104, 0.361, z + 0.029 * fine))
            d = np.linalg.norm(np.stack((np.abs(x), y, z), 1) - eye, axis=1)
            coat.lay(0x393540, ramp(0.151, 0.067, d) * 0.81)
            coat.lay(0xAB917B, 0.44 * bell(y, -0.124, 0.043) * ramp(0.433, 0.511, z))
            coat.dim(1 + 0.11 * fine)
            length = (0.056 + 0.022 * j) * ramp(0.078, 0.136, d) * (1 - 0.886 * ramp(0.281, 0.5, z))
            return coat.c, length, np.stack((x, y - 0.105, -0.423 + 0 * x), 1)

        groom(h, c, face, 9700)
        h.ball((0, -0.034, 0.492), (0.097, 0.059, 0.059), 0x2A2024, "Lacquer", n=26, k=14)
        for s in [-1, 1]:
            h.ball(
                (s * 0.044, -0.035, 0.546),
                (0.019, 0.009, 0.012),
                0x060611,
                "Lacquer",
                Q(Z, s * 0.431),
                11,
                7,
            )
            h.tube(
                [
                    (0, -0.071, 0.513),
                    (0, -0.152, 0.504),
                    (0.071 * s, -0.193, 0.496),
                    (s * 0.124, -0.201, 0.489),
                    (s * 0.18, -0.173, 0.502),
                ],
                [0.008, 0.008, 0.008, 0.006, 0.003],
                0x4D2820,
                "Lacquer",
                7,
            )
        whiskers(h, (0.136, -0.125, 0.517), 0.471, count=10)
        h.finish()
    h = Model("SealEye")
    iris(h, (0, 0, 0), 0.0382, 0x74482D, pupil=0.572, depth=1)
    h.finish()
    h = Model("Ledge")
    for x, y, z, _, w in dims["seals"]:
        y -= 0.029
        h.turn(
            ice,
            (x, y, z),
            [(w * 1.181, -y - 0.276), (w * 1.223, -0.181), (w * 1.187, -0.081)],
            pale,
            UP,
            n=9,
            smooth=False,
        )
        h.turn(
            snow,
            (x, y, z),
            [(w * 1.197, -0.162), (w * 1.223, -0.073), (w * 1.155, -0.013)],
            white,
            UP,
            n=13,
        )
    h.finish()
