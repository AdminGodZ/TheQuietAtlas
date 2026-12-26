"""A cat and a gull. Both know perfectly well that the village is there."""

from math import cos, pi, sin, tau
import numpy as np
from fauna import groom
from sculpt import Clay, Coat, bell, noise, ramp
from studio import Q, V, X, Y, Z, Model


def cat():
    """Asleep in a ring, with the tail round the nose."""
    h = Model("Cat")
    c = Clay((-0.28, -0.02, -0.2), (0.3, 0.26, 0.24), 0.0068)
    c.press((-0.02, 0.075, -0.02), (0.165, 0.082, 0.105))
    c.press((-0.1, 0.082, 0.0), (0.095, 0.084, 0.1), soft=0.04)
    c.press((0.08, 0.075, 0.0), (0.09, 0.075, 0.088), soft=0.04)
    # Head laid on the paws.
    c.press((0.11, 0.09, 0.09), (0.062, 0.053, 0.056), soft=0.02)
    c.press((0.115, 0.074, 0.138), (0.03, 0.024, 0.026), soft=0.018)
    for s in (-1, 1):
        c.press((0.11 + s * 0.034, 0.128, 0.078), (0.11 + s * 0.044, 0.165, 0.07), 0.02, 0.003, soft=0.012)
        c.press((0.06 + s * 0.03, 0.02, 0.15), (0.03, 0.019, 0.04), soft=0.014)
    tail = [V((-0.19 * cos(t) - 0.01, 0.036, 0.165 * sin(t) - 0.0)) for t in [0.1 + 1.75 * i / 12 for i in range(13)]]
    for a, b in zip(tail, tail[1:]):
        c.press(tuple(a), tuple(b), 0.027, 0.026, soft=0.012)
    c.floor(0.004, 0.008)

    def tabby(p, n):
        x, y, z = p.T
        fine = noise(p, 0.012, 5)
        tint = Coat(len(p), 0xE58A35)
        stripe = np.sin(58 * x + 14 * np.abs(z) + 3 * noise(p, 0.06, 2))
        tint.lay(0xA94E16, 0.75 * ramp(0.35, 0.8, stripe) * ramp(0.03, 0.1, y))
        face = np.linalg.norm(p - np.array((0.115, 0.066, 0.145)), axis=1)
        tint.lay(0xFFF3E2, ramp(0.045, 0.028, face))
        paws = np.linalg.norm((p - np.array((0.06, 0.02, 0.17))) / (1.6, 1, 1), axis=1)
        tint.lay(0xFFF3E2, ramp(0.05, 0.035, paws))
        tint.dim(1 + 0.08 * fine)
        return tint.c, 0.02 - 0.012 * ramp(0.05, 0.03, face), np.stack((-0.8 + 0 * x, -0.25 + 0 * y, -0.4 + 0 * z), 1)

    groom(h, c, tabby, 6200)
    for s in (-1, 1):
        # Closed eyes: two short curves.
        e = V((0.112 + s * 0.026, 0.098, 0.1425))
        h.tube([e + V((0.012 * cos(t) * 1.0, -0.005 * sin(t), -0.002 * abs(cos(t)))) for t in [pi * i / 6 for i in range(7)]], 0.0019, 0x3A1E14, "Hide", 5)
    h.ball((0.115, 0.083, 0.163), (0.007, 0.005, 0.005), 0xE58A8A, "Hide", n=10, k=6)
    h.finish()


def gull():
    h = Model("Gull")
    c = Clay((-0.16, -0.02, -0.34), (0.16, 0.44, 0.26), 0.006)
    c.press((0, 0.2, -0.01), (0.078, 0.082, 0.15), rot=Q(X, -0.2))
    c.press((0, 0.235, 0.09), (0.058, 0.07, 0.066), soft=0.05)
    c.press((0, 0.27, 0.105), (0, 0.34, 0.125), 0.042, 0.034, soft=0.03)
    c.press((0, 0.352, 0.135), (0.036, 0.036, 0.044), soft=0.014)
    # Folded wings, whose black tips cross over the tail.
    c.press((0.07, 0.215, -0.03), (0.022, 0.056, 0.14), rot=Q(X, -0.16) @ Q(Y, 0.1), both=True, soft=0.01)
    c.press((0.05, 0.2, -0.13), (0.008, 0.185, -0.31), 0.026, 0.006, both=True, soft=0.014)
    c.press((0, 0.18, -0.13), (0, 0.165, -0.27), 0.036, 0.014, soft=0.03)
    pts, faces, no = c.skin(9000, 1)
    x, y, z = pts.T
    tint = Coat(len(pts), 0xFFFFFF)
    wing = ramp(0.052, 0.064, np.abs(x) + 0.1 * np.clip(-z - 0.12, 0, 1)) * ramp(0.13, 0.15, y) * ramp(0.1, 0.07, z)
    tint.lay(0x9FB0C2, np.maximum(wing, ramp(-0.17, -0.19, z) * ramp(0.176, 0.186, y)))
    tint.lay(0x20222B, ramp(-0.205, -0.225, z) * ramp(0.172, 0.182, y))
    row = ramp(0.6, 0.9, np.sin(z * 120 + y * 60)) * wing
    tint.lay(0xE9F0F6, 0.25 * row)
    h.part("Hide", [tuple(map(float, p)) for p in pts], faces, colors=tint.c.tolist(), smooth=True)
    h.tube([(0, 0.348, 0.17), (0, 0.346, 0.2), (0, 0.34, 0.228), (0, 0.326, 0.24)], [0.0135, 0.0115, 0.008, 0.0025], 0xF2B52C, "Hide", 9)
    h.ball((0, 0.331, 0.224), (0.0045, 0.0055, 0.006), 0xD8322C, "Hide", n=8, k=5)
    for s in (-1, 1):
        h.ball((s * 0.031, 0.36, 0.148), (0.0065, 0.0078, 0.0078), 0xF6D978, "Hide", n=12, k=8)
        h.ball((s * 0.0345, 0.36, 0.1495), (0.0045, 0.0052, 0.0052), 0x101014, "Hide", n=10, k=6)
        h.rod((s * 0.034, 0.13, 0.0), (s * 0.036, 0.008, 0.01), 0.0065, 0xF09A7A, "Hide", n=8)
        for a in (-0.5, 0, 0.5):
            h.tube([(s * 0.036, 0.008, 0.01), (s * 0.036 + 0.052 * sin(a), 0.004, 0.01 + 0.052 * cos(a))], [0.006, 0.003], 0xF09A7A, "Hide", 5)
        web = [(s * 0.036, 0.007, 0.012)] + [(s * 0.036 + 0.05 * sin(a), 0.004, 0.01 + 0.05 * cos(a)) for a in (-0.5, -0.25, 0, 0.25, 0.5)]
        h.part("Hide", web, [(0, i, i + 1) for i in range(1, 5)], 0xF09A7A)
    h.finish()


def build():
    cat()
    gull()
