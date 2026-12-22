"""The tailor's two cats with separate eye, head, ear and tail pivots."""

from math import sin, pi
from studio import Model, Q, X, Y, Z, UP, white, bez, B, G, C, D
from wild import stripe
import numpy as np
from fauna import iris, whiskers, groom, brush, lip
from sculpt import Clay, Coat, noise, bell, ramp
from machine import azure, cream, red, ink
from ornament import blossom

F = "Fur"
milk = 0xFFF0CF
sable = 0x352725
apricot = 0xE9953A
ginger = 0xA2441D
coal = 0x2E2B32


def face(orange):
    name = "Kit" if orange else "Cat"
    h = Model(name + "Head")

    base = apricot if orange else coal
    c = Clay((-0.449, -0.355, -0.382), (0.449, 0.369, 0.48), 0.012)
    c.press((0, 0.039, -0.027), (0.351, 0.269, 0.306))
    c.press((0, -0.031, 0.087), (0.303, 0.208, 0.243), soft=0.088)
    c.press((0.219, -0.119, 0.084), (0.128, 0.099, 0.169), both=True, soft=0.064)
    c.press((0, -0.13, 0.173), (0.211, 0.121, 0.169), soft=0.071)
    c.press((0.068, -0.112, 0.317), (0.124, 0.092, 0.097), both=True, soft=0.046)
    c.press((0, -0.197, 0.239), (0.092, 0.061, 0.117), soft=0.037)
    eye = (0.165, 0.041, 0.248)
    c.carve(eye, (0.087, 0.087, 0.089), both=True, soft=0.016)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine = noise(p, 0.016)
        coat = Coat(len(p), base)
        if orange:
            stripe = np.cos(28 * np.arctan2(x, z) + y * 5 + 0.39 * fine)
            coat.lay(ginger, ramp(0.07, 0.82, stripe) * ramp(0.049, 0.177, y))
            coat.lay(ginger, 0.87 * bell(a, 0.112 + 0.121 * y, 0.024) * ramp(0.107, 0.188, y))
            coat.lay(ginger, 0.94 * ramp(0.247, 0.304, a) * ramp(0.1, 0.7, np.cos(49 * y - 17 * z)))
        triangle = ramp(0.061, 0.021, a + 0.28 * y + 0.006 * fine - 0.034 * (1 - orange))
        coat.lay(
            milk,
            ramp(0.083, 0.246, z) * np.maximum(triangle, ramp(-0.041, -0.144, y + 0.011 * fine)),
        )
        orbit = np.linalg.norm(np.stack((a, y, z), 1) - eye, axis=1)
        coat.lay(sable, 0.796 * ramp(0.119, 0.077, orbit)).dim(1 + 0.19 * fine)
        length = (
            (0.033 + 0.048 * ramp(0.191, 0.334, a))
            * ramp(0.078, 0.118, orbit)
            * ramp(0.421, 0.246, z)
        )
        return coat.c, length, np.stack((x * 1.97, y - 0.109, -0.451 + x * 0), 1)

    lip(h, groom(h, c, mask, 10600), -0.077, -0.14, 0.0061, sable)
    whiskers(h, (0.127, -0.114, 0.399), 0.331, count=9)
    for d in [-1, 1]:
        tag = name + ("R" if d > 0 else "L")
        q = Q(Y, d * 0.457)
        lens = Model(tag + "Eye", (eye[0] * d, eye[1], eye[2]), q, parent=h.root)
        iris(
            lens,
            (0, 0, 0),
            0.0382,
            0x89AE4A if orange else 0x389774,
            depth=1,
            shape=(0.683, 1.09),
            pupil=0.668,
        )
        lens.finish()
        ear = Model(tag + "Ear", (d * 0.214, 0.184, -0.043), parent=h.root)
        c = Clay((-0.192, -0.106, -0.161), (0.192, 0.399, 0.166), 0.008)
        c.press((d * 0.025, 0.071, -0.016), (0.136, 0.128, 0.069))
        c.press((0.031 * d, 0.096, -0.014), (0.097 * d, 0.312, -0.056), 0.086, 0.011, soft=0.051)
        c.carve((0.04 * d, 0.129, 0.047), (0.079, 0.144, 0.081), rot=Q(Z, -d * 0.261), soft=0.018)

        def inside(p, n):
            x, y, z = p.T
            rim = bell(x, 0.018 * d + 0.253 * d * y, 0.064) * ramp(-0.039, -0.008, z + 0.161 * y)
            coat = Coat(len(p), base).lay(0xEC9279, rim).lay(milk, ramp(0.038, 0.069, z))
            return coat.c, 0.017 + 0.011 * rim, np.stack((x, 0.701 + 0 * y, z + 0.114), 1)

        groom(ear, c, inside, 2400)
        ear.ball((0.031 * d, 0.036, -0.053), (0.057, 0.072, 0.021), base, F)
        ear.finish()
    h.ball((0, -0.072, 0.399), (0.051, 0.033, 0.026), 0xAB5655, C, n=19, k=9)
    h.ball((0, -0.092, 0.398), (0.036, 0.021, 0.019), 0xB06C5F, C, n=17, k=8)
    h.finish()


def body(orange):
    name = "Kit" if orange else "Cat"
    h = Model(name + "Body")

    c = Clay((-0.489, -0.066, -0.691), (0.489, 1.06, 0.568), 0.017)
    c.press((0, 0.341, -0.157), (0.344, 0.332, 0.437))
    c.press((0, 0.415, -0.053), (0, 0.804, -0.017), 0.281, 0.201, soft=0.114)
    c.press((0.259, 0.221, -0.177), (0.148, 0.199, 0.268), both=True, soft=0.056)
    c.press((0.149, 0.457, 0.159), (0.139, 0.119, 0.264), 0.101, 0.079, both=True, soft=0.059)
    c.press((0.139, 0.069, 0.332), (0.118, 0.071, 0.142), both=True, soft=0.044)
    for j in [-1, 0, 1]:
        c.press((0.141 + 0.067 * j, 0.044, 0.442), (0.039, 0.036, 0.052), both=True, soft=0.012)
    c.floor(0.012, 0.008)

    def pelt(p, n):
        x, y, z = p.T
        grain = noise(p, 0.032)
        coat = Coat(len(p), apricot if orange else coal)
        if orange:
            coat.lay(ginger, 0.924 * ramp(-0.06, 0.84, np.cos(32 * y + 4 * z + 0.32 * grain)))
        collar = ramp(0.216, 0.086, np.abs(x) + 0.011 * grain) * ramp(0.034, 0.193, z)
        coat.lay(milk, np.maximum(collar, ramp(0.183, 0.094, y) * ramp(0.028, 0.168, z))).dim(
            1 + 0.19 * grain
        )
        length = (0.039 + 0.015 * collar) * ramp(0.023, 0.124, y)
        return coat.c, length, np.stack((x, -1 + x * 0, 0.43 * z - 0.21), 1)

    groom(h, c, pelt, 11200)
    h.pipe((0, 0.738, -0.027), 0.239, 0.039, red if not orange else azure, D, UP, n=22)
    if not orange:
        for i in [-1, 1]:
            h.ball(
                (i * 0.094, 0.739, 0.251), (0.112, 0.081, 0.044), red, D, Q(Z, i * 0.341), n=15, k=8
            )
            h.box(
                (0.326 * i, 0.59, 0.034),
                (0.092, 0.844, 0.042),
                0xD7AD4C,
                D,
                d=0.008,
                rot=Q(X, -0.288),
            )
            for j in range(14):
                h.box(
                    (0.312 * i, 0.233 + j * 0.052, 0.16 - j * 0.015),
                    (0.059 if j % 4 == 0 else 0.038, 0.009, 0.019),
                    ink,
                    C,
                    d=0.002,
                )
    h.ball((0, 0.706, 0.287), (0.061, 0.061, 0.061), white, B)
    h.finish()
    h = Model(name + "Tail")
    knots = [
        bez(
            (0, 0, 0),
            (0.29, -0.041, -0.323),
            (0.606, -0.217, -0.021),
            (0.56, -0.196, 0.513),
            j / 24,
        )
        for j in range(25)
    ]

    def bands(p, t):
        coat = Coat(len(p), apricot if orange else coal)
        if orange:
            coat.lay(ginger, ramp(0, 0.51, np.cos(21 * t)))
        return coat.lay(milk, ramp(0.795, 0.847, t)).c

    brush(
        h,
        knots,
        [0.073 + 0.021 * sin(pi * i / 24) - 0.033 * (i / 24) ** 9 for i in range(25)],
        bands,
        0.048,
    )
    stripe(
        h,
        knots,
        [0.054 + 0.017 * sin(pi * i / 24) - 0.046 * (i / 24) ** 9 for i in range(25)],
        [
            (apricot if i // 4 % 2 else ginger) if orange else coal if i < 19 else milk
            for i in range(25)
        ],
        0,
        0.022,
    )
    h.finish()


def build():
    for small in [False, True]:
        body(small)
        face(small)
    h = Model("Beret")
    h.turn(
        D,
        (0, 0, 0),
        [(0.113, 0), (0.167, 0.019), (0.19, 0.073), (0.148, 0.124), (0.063, 0.147)],
        red,
        UP,
        n=22,
    )
    h.pipe((0, 0.019, 0), 0.161, 0.013, white, G, UP, n=19)
    h.ball((0, 0.153, 0), (0.023, 0.039, 0.025), red, D)
    blossom(h, (0.014, 0.084, 0.191), 0.033, cream)
    h.finish()
