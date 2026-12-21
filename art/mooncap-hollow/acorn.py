from math import cos, sin, tau
from studio import V, Q, Y, UP, white, dims, Model, TIM, C, K, B
from ornament import steps, lantern, roundel, leaf
from keel import hull
from hamlet import rose, teal


def build():
    h = Model("Ferry")
    hull(h, rose)
    for i in range(7):
        h.box(((i - 3) * 0.112, 0.014, 0), (0.11, 0.054, 2.051), 0.829, TIM, 0.009)
    for d in [-1, 1]:
        h.rod((0, 0.263, 1.54 * d), (0, 0.617, 1.54 * d), 0.061, 0.518, TIM, n=8)
        h.ball((0, 0.622, 1.54 * d), (0.078, 0.099, 0.076), white, B, n=9, k=5)
    h.turn(
        K,
        (0, 0.081, -0.138),
        [(0.458, 0), (0.529, 0.163), (0.594, 0.499), (0.51, 0.791), (0.447, 0.876)],
        1.0,
        UP,
        n=32,
    )
    h.turn(
        TIM,
        (0, 0.955, -0.138),
        [
            (0.528, -0.099),
            (0.659, -0.02),
            (0.658, 0.123),
            (0.578, 0.246),
            (0.419, 0.344),
            (0.063, 0.446),
        ],
        0.791,
        UP,
        n=31,
    )
    for j in range(5):
        k = 24 - j * 2
        for i in range(k):
            t = tau * (i + 0.5 * (j % 2)) / k
            y = 0.987 + j * 0.087
            a = V((sin(t), 0, cos(t)))
            p = V((0, y, -0.138)) + a * (0.64 - 0.0166 * j * j)
            h.ball(p, (0.094, 0.083, 0.046), 0.701 + 0.189 * sin(t * 6), TIM, Q(Y, t), n=8, k=5)
    h.tube(
        [(0, 1.376, -0.141), (0.07, 1.531, -0.175), (0.011, 1.67, -0.096)],
        [0.063, 0.059, 0.038],
        0.971,
        K,
    )
    for i in range(5):
        t = i * 2.4
        leaf(h, (0, 1.469, -0.164), (sin(t), 0.473, cos(t)), 0.444, 0.114, 0x8B9A36)
    for j in range(5):
        t = j * tau / 5
        p = (0.597 * sin(t), 0.621, 0.597 * cos(t) - 0.138)
        roundel(h, p, 0.189, Q(Y, t), teal, "Light", 3, 0.126)
    h.rod((0, 0.177, 0.934), (0, 0.913, 0.934), 0.031, teal, C)
    h.rod((0, 0.924, 0.941), (0, 0.924, 1.324), 0.024, white, B)
    lantern(h, (0, 0.692, 1.293), 0.121)
    for i in range(3):
        h.box((0, 0.157 + i * 0.05, 0.589 - i * 0.043), (0.524, 0.061, 0.107), 1.0, TIM, 0.008)
    h.finish()
    h = Model("Pier")
    for i in range(21):
        x = 5.311 + (i - 10) * 0.216
        h.box((x, 0.474, 4.926), (0.211, 0.153, 0.917), 0.844 + 0.141 * sin(i * 4.187), TIM, 0.014)
    for d in [-1, 1]:
        h.box((5.311, 0.323, 4.926 + d * 0.344), (4.517, 0.182, 0.146), 0.417, TIM, 0.011)
    for i, link in enumerate(dims["lines"]):
        x, y, z = link["pin"]
        h.beam((x, 0.344, 4.804), (x, 0.344, z - 0.126), 0.146, 0.136, 0.72, TIM)
        h.rod((x, -0.371, z - 0.113), (x, 0.767, z - 0.113), 0.102, 0.517, TIM, n=13)
        for k in [0, 0.461, 0.726]:
            h.pipe((x, k, z - 0.113), 0.106, 0.017, white, B, UP, n=17)
    for x in [3.244, 7.393]:
        h.box((x, 0.317, 4.826), (0.187, 1.311, 0.192), 0.621, TIM, 0.012)
        lantern(h, (x, 1.148, 4.826), 0.157, "Light", teal)
    steps(h, (6.812, 0.507, 4.643), (6.812, 1.717, 3.564), 0.861, 7)
    h.finish()
    h = Model("Raft")
    h.turn(
        C,
        (0, 0, 0),
        [(0.077, -0.029), (0.387, -0.014), (0.415, 0.027), (0.23, 0.043), (0.091, 0.01)],
        0x288A55,
        UP,
        n=21,
    )
    for i in range(11):
        q = Q(Y, i * 2.4)
        leaf(
            h,
            (0, 0.046, 0),
            q @ V((0, 0.731, 1)),
            0.246 if i < 6 else 0.151,
            0.077,
            0xF0ACD6,
            curl=0.194,
        )
    h.ball((0, 0.104, 0), (0.071, 0.094, 0.072), white, "Light")
    h.finish()
