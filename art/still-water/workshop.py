"""The ferry keeper's workshop. Hinged parts, storage and loose gear."""

from math import pi, sin, cos, tau
from mathutils import Quaternion as Q
from studio import B, C, D, G, I, Model, R, SIDE, TIM, UP, Y, Z, dims, rng, white
from boathouse import dark, beams

floor = 0.458
cinnabar = 0x892E1F
teal = 0x234C4D
bone = 0xFFE1A9
canvas = 0xD6B284
brass = 0xD5AC57


def desk(h, x, z, w, d, top):
    h.box((x, top - 0.058, z), (w, 0.116, d), 0.863, TIM, 0.011)
    for s in [-1, 1]:
        h.box((x, top - 0.146, z + s * (d * 0.5 - 0.109)), (w - 0.094, 0.086, 0.053), beams)
        for e in [-1, 1]:
            leg = x + e * (w * 0.5 - 0.106)
            depth = z + s * (d * 0.5 - 0.106)
            h.box((leg, (top - 0.109 + floor) / 2, depth), (0.103, top - 0.109 - floor, 0.096), dark)
            h.box((leg, floor + 0.046, depth), (0.131, 0.089, 0.127), white, I)
            h.bolt(
                (leg, top - 0.15, z + s * (d * 0.5 - 0.081)), 0.026, B, Q(Y, pi) if s < 0 else None
            )
        h.box((x + s * (w * 0.5 - 0.106), floor + 0.199, z), (0.061, 0.052, d - 0.119), 0.47)


def cradle(h):
    spec = dims["cradle"]
    x, y, z = spec["pivot"]
    frame = Model("Cradle")
    top = spec["tableY"]
    w = spec["half"]
    desk(frame, x, z, w * 2, spec["depth"], top)
    frame.box([x, top + 0.034, z], [2.327, 0.069, 0.815], teal, C, 0.017)
    for s in [-1, 1]:
        zz = z + s * 0.305
        for f in [-1, 1]:
            xx = x + f * 1.133
            frame.rod([xx, top + 0.016, zz], [xx, y + 0.019, zz], 0.026, white, B)
            frame.turn(
                I,
                [xx, top + 0.052, zz],
                [(0.087, 0), (0.088, 0.022), (0.056, 0.033), (0.056, 0.057), (0.036, 0.093)],
                white,
                UP,
                15,
            )
            frame.ball([xx, y + 0.023, zz], [0.051, 0.052, 0.05], white, G)
            frame.rod([xx, top + 0.275, zz], [xx - 0.147 * f, top + 0.05, zz], 0.013, white, B)
        frame.rod([x - 1.183, y, zz], [x + 1.183, y, zz], 0.024, white, B)
        frame.rod([x + 1.133 * s, y, z - 0.305], [x + 1.133 * s, y, z + 0.305], 0.019, white, I)
        for j in range(5):
            xx = x + (j - 2) * spec["spacing"]
            frame.pipe([xx, y, zz], 0.031, 0.008, white, G, SIDE, n=14, k=4)
        for i in range(34):
            frame.box(
                (x + (i - 16.5) * 0.064, top + 0.07, z + s * 0.36),
                (0.005, 0.003, 0.044 if i % 3 else 0.072),
                white,
                G,
                0,
            )
    frame.finish()
    # One centred sphere template. The browser supplies each world-space
    # hinge and draws its suspension directly to the physical attachment.
    ball = Model("Pendulum", [x, y, z])
    ball.ball([0, -spec["length"], 0], [spec["radius"]] * 3, white, G, n=40, k=23)
    ball.rod((0, -spec["length"] + 0.092, 0), (0, -spec["length"] + 0.135, 0), 0.024, white, B, 0.017)
    ball.pipe([0, -spec["length"] + 0.139, 0], 0.018, 0.006, white, I, SIDE, n=14)
    ball.finish()


def rug(h, x, z, w, d):
    h.box((x, floor + 0.008, z), (w, 0.019, d), cinnabar, D, 0.002)
    for i in range(3):
        for s in [-1, 1]:
            hue = [brass, teal, canvas][i]
            h.box(
                (x, floor + 0.018, z + s * (d * 0.5 - 0.06 - 0.051 * i)),
                (w - 0.144, 0.005, 0.024),
                hue,
                D,
                0,
            )
            h.box(
                (x + s * (w * 0.5 - 0.06 - 0.051 * i), floor + 0.018, z),
                (0.024, 0.005, d - 0.147),
                hue,
                D,
                0,
            )
    for i in range(35):
        for s in [-1, 1]:
            h.rod(
                (x + s * w / 2, floor + 0.012, z - 0.49 * d + 0.0286 * d * i),
                (x + s * (w / 2 + 0.049), floor + 0.006, z - 0.49 * d + 0.0286 * d * i),
                0.004,
                canvas,
                D,
                n=4,
            )
    for u in range(-2, 3):
        for v in range(-1, 2):
            for i in range(3):
                l = 0.241 - 0.072 * i
                h.box(
                    (x + u * 0.402, floor + 0.019 + i * 0.002, z + v * 0.361),
                    (l, 0.002, l),
                    [brass, teal, cinnabar][i],
                    D,
                    0,
                    Q(Y, pi / 4),
                )


def jar(h, x, y, z, r, color):
    h.turn(
        C,
        (x, y, z),
        [
            (r * 0.66, 0),
            (r * 0.741, 0.04 * r),
            (r * 1.01, 0.816 * r),
            (r * 0.992, r * 1.211),
            (r * 0.6, r * 1.58),
            (0.49 * r, r * 1.734),
            (0.566 * r, r * 1.926),
        ],
        color,
        UP,
        21,
    )
    h.pipe((x, y + 0.93 * r, z), r * 0.997, r * 0.046, white, B, UP, n=21, k=4)
    h.rod([x, y + 1.927 * r, z], [x, y + 1.944 * r, z], r * 0.39, 0x322318, D, n=14)


def cabin():
    h = Model("Alcove")
    # Carved corner uprights, inlaid dado rails and alcove.
    for s in [-1, 1]:
        x = 3.337 * s
        h.box([x, 0.641, 0], [0.096, 0.316, 3.359], beams)
        h.box([x, 2.619, 0], [0.107, 0.106, 3.337], beams)
        for z in [-1.511, 1.511]:
            h.box([x, 1.696, z], [0.153, 2.471, 0.153], beams)
            h.box([x, 0.661, z], [0.179, 0.358, 0.177], white, I)
        h.box([s * 1.324, 1.693, -1.566], [0.136, 2.413, 0.134], beams)
    h.box([0, 0.58, -1.577], [6.711, 0.232, 0.101], 0.456)
    h.box([0, 2.669, -1.579], [6.711, 0.133, 0.133], 0.528)
    for i in range(17):
        h.box([(i - 8) * 0.123, 1.606, -1.634], [0.109, 1.917, 0.086], teal, C)
    h.rod([0, 1.711, -1.591], [0, 1.711, -1.516], 0.811, 0x101F2D, C, n=72)
    h.ring([0, 1.711, -1.497], 0.879, 0.765, 0.113, 0.746, TIM, n=70, lip=0.016)
    h.pipe([0, 1.711, -1.425], 0.817, 0.026, white, B, n=64)
    for i in range(48):
        a = i * tau / 48
        h.box(
            [0.731 * cos(a), 1.711 + 0.731 * sin(a), -1.469],
            [0.047 if i % 4 else 0.08, 0.012, 0.022],
            white,
            G,
            0.002,
            Q(Z, a),
        )
        if i % 4 == 0:
            h.bolt((0.818 * cos(a), 1.711 + 0.818 * sin(a), -1.392), 0.026, I)
    h.box([0, 0.754, -1.453], [2.331, 0.121, 0.409], 0.733)
    for s in [-1, 1]:
        jar(h, s * 0.906, 0.815, -1.482, 0.109, 0x265668)

    case = dims["cabinet"]
    for side, x in enumerate(case["x"]):
        cabinet = Model("Cabinet" + ("L" if x < 0 else "R"), [x, floor, case["z"]])
        for leg in [-1, 1]:
            for end in [-1, 1]:
                cabinet.box([leg * 0.731, 0.029, end * 0.222], [0.111, 0.058, 0.128], white, I)
        for i in range(3):
            cabinet.box([0, 0.096 + i * 0.268, 0], [1.721, 0.079, 0.612], beams)
        for s in [-1, 1]:
            cabinet.box([s * 0.832, 0.331, 0], [0.063, 0.633, 0.595], dark)
        for j, y in enumerate(case["rows"]):
            # Each shallow sorting tray rides on a pair of cedar runners.
            tray = Model("Drawer" + str(side * 2 + j), [x, y, case["z"]])
            tray.box([0, -0.063, -0.015], [1.549, 0.026, 0.519], 0.654)
            tray.box([0, 0.001, -0.269], [1.548, 0.146, 0.021], 0.527)
            tray.box([0, 0, 0.267], [1.565, 0.161, 0.053], 0.656, TIM, 0.011)
            for u in [-1, 1]:
                tray.box([u * 0.757, 0.008, 0], [0.025, 0.117, 0.552], 0.577)
                xx = u * 0.448
                tray.box([xx, 0, 0.296], [0.123, 0.071, 0.016], white, B)
                tray.bolt([xx, 0.011, 0.312], 0.016, I)
                tray.pipe([xx, -0.027, 0.321], 0.037, 0.006, white, I, n=18, k=5)
            for k in range(3):
                tray.box([(k - 1) * 0.369, 0, 0], [0.012, 0.113, 0.49], 0.571)
            # Small brass spools, ink pads and bundles of paper.
            for k in range(4):
                xx = (k - 1.5) * 0.371
                for row in range(2):
                    z = 0.122 - 0.228 * row
                    content = (j * 3 + k + row + side) % 3
                    if content == 0:
                        for u in [-1, 1]:
                            pos = [xx + 0.089 * u, -0.049, z]
                            tray.turn(
                                B,
                                pos,
                                [
                                    (0.079, 0),
                                    (0.079, 0.013),
                                    (0.048, 0.016),
                                    (0.048, 0.073),
                                    (0.079, 0.079),
                                    (0.079, 0.087),
                                ],
                                white,
                                UP,
                                13,
                            )
                            for i in range(4):
                                tray.pipe(
                                    (pos[0], pos[1] + 0.021 + 0.013 * i, z),
                                    0.049,
                                    0.007,
                                    teal if u > 0 else cinnabar,
                                    R,
                                    UP,
                                    n=12,
                                    k=4,
                                )
                    elif content == 1:
                        tray.box([xx, -0.017, z], [0.277, 0.064, 0.174], bone, D)
                        tray.box([xx, 0.016, z], [0.029, 0.004, 0.176], cinnabar, C)
                        tray.box([xx, 0.017, z], [0.282, 0.004, 0.021], teal, C)
                    else:
                        for u in [-1, 1]:
                            tray.rod(
                                (xx - 0.147, -0.014, z + 0.05 * u),
                                (xx + 0.147, -0.014, z + 0.05 * u),
                                0.036,
                                canvas,
                                D,
                                n=10,
                            )
                            tray.pipe(
                                [xx, -0.014, z + 0.05 * u], 0.039, 0.006, cinnabar, D, SIDE, n=12, k=4
                            )
            tray.finish()
        for j in range(6):
            xx = -0.628 + j * 0.107
            height = rng.uniform(0.181, 0.288)
            col = [teal, 0x984715, 0x614035, 0x64827D, 0x896036, 0x58636B][j]
            cabinet.box([xx, 0.667 + height / 2, 0], [0.097, height, 0.224], col, D)
            cabinet.box([xx, 0.717, 0.117], [0.091, 0.013, 0.009], white, G, 0)
            cabinet.box([xx, 0.671 + height - 0.031, 0.117], [0.087, 0.009, 0.009], white, G, 0)
        jar(cabinet, 0.591, 0.671, 0, 0.137, 0x9FB994)
        cabinet.finish()
    h.finish()
    h = Model("Workshop")
    # The cedar tea table.
    rug(h, -2.114, 0.498, 2.281, 1.849)
    desk(h, -2.288, 0.413, 1.481, 0.875, 1.011)
    h.box([-2.358, 1.031, 0.466], [1.066, 0.04, 0.607], 0x324F50, C)
    for x in dims["tea"]["cups"]:
        z = 0.679
        h.rod([x, 1.053, z], [x, 1.079, z], 0.104, teal, C, 0.124, 24)
        h.turn(
            C,
            (x, 1.08, z),
            [
                (0.054, 0),
                (0.067, 0.012),
                (0.084, 0.117),
                (0.078, 0.122),
                (0.063, 0.109),
                (0.046, 0.011),
            ],
            bone,
            UP,
            26,
            True,
        )
        h.rod((x, 1.143, z), (x, 1.166, z), 0.063, 0x754020, C, n=24)
    pot = Model("Teapot", dims["tea"]["at"])
    pot.turn(
        C,
        (0, 0, 0),
        [(0.107, 0), (0.186, 0.043), (0.194, 0.142), (0.139, 0.209), (0.104, 0.237)],
        0x395964,
        UP,
        n=32,
    )
    pot.pipe([0, 0.187, 0], 0.159, 0.009, white, B, UP, n=27)
    pot.rod([0, 0.231, 0], [0, 0.255, 0], 0.124, white, B, 0.067)
    pot.ball([0, 0.271, 0], [0.038, 0.027, 0.038], cinnabar, C)
    pot.tube(
        [(0.117, 0.077, 0), (0.201, 0.091, 0.011), (0.241, 0.166, 0.016), (0.291, 0.222, 0.018)],
        [0.061, 0.052, 0.027, 0.036],
        0x465E52,
        C,
        n=12,
    )
    pot.pipe([-0.171, 0.132, 0], 0.089, 0.022, white, B, n=23)
    pot.finish()
    # An open notebook and signet stamp lie on a small footstool.
    h.box([-2.926, 0.774, 1.182], [0.56, 0.099, 0.471], 0.71)
    for s in [-1, 1]:
        h.box([-2.926 + 0.206 * s, 0.633, 1.182], [0.063, 0.264, 0.391], beams)
        h.box(
            [-2.926 + s * 0.112, 0.856, 1.182], [0.211, 0.057, 0.284], bone, D, 0.003, Q(Z, s * 0.089)
        )
        for j in range(9):
            h.box(
                [-2.926 + s * 0.105, 0.887, 1.077 + j * 0.027],
                [0.158 - rng.random() * 0.051, 0.005, 0.005],
                0x4C3929,
                D,
                0,
                Q(Z, s * 0.089),
            )
    h.rod([-3.108, 0.905, 1.046], [-2.946, 0.905, 1.296], 0.009, cinnabar, C)
    # Rolled navigation charts at the foot of the bench.
    for j in range(7):
        yy = floor + 0.078 + 0.135 * (j // 4)
        z = 0.615 + 0.163 * (j % 4) + 0.081 * (j // 4)
        h.rod([2.237, yy, z], [3.246, yy, z], 0.067, bone, D, n=13)
        for x in [2.436, 3.111]:
            h.pipe([x, yy, z], 0.069, 0.011, 0x814534, D, SIDE, n=15, k=5)
    h.finish()
    cradle(h)


def build():
    cabin()
