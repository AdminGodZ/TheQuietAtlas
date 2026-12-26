"""What the still water leaves on the lowest step: shells and round pebbles."""

from math import cos, exp, pi, sin, tau
import numpy as np
from mesh import Shell, blend, noise, ramp, tone, unit
from beds import boulder


def scallop(s, at, size, turn, tilt, pale, deep):
    n, m = 45, 12
    u = np.linspace(-1.25, 1.25, n)
    v = np.linspace(0, 1, m)[:, None]
    rib = np.cos(u * 17) * 0.5 + 0.5
    r = v * (1 + 0.05 * rib - 0.10 * (np.abs(u) / 1.25) ** 3)
    x, z = r * np.sin(u), r * np.cos(u) - 0.45
    y = 0.36 * np.sin(np.clip(v, 0, 1) * pi * 0.80 + 0.12) * (1 - 0.45 * (u / 1.25) ** 2) + 0.035 * rib * v
    p = np.stack((x, y, z), -1) * size
    c, k, e, f = cos(turn), sin(turn), cos(tilt), sin(tilt)
    p = np.stack((p[..., 0], p[..., 1] * e - p[..., 2] * f, p[..., 1] * f + p[..., 2] * e), -1)
    p = np.stack((p[..., 0] * c + p[..., 2] * k, p[..., 1], -p[..., 0] * k + p[..., 2] * c), -1) + np.asarray(at)
    rings = 0.5 + 0.5 * np.sin(v * 34)
    c = blend(pale, deep, np.clip(0.25 + 0.35 * rings * v + 0.35 * (1 - rib) * v, 0, 1) * np.ones((m, n)))
    s.grid("Geode", p, c, closed=False)
    for d in (1, -1):
        ear = np.array([(0, 0.05, -0.47), (d * 0.24, 0.02, -0.46), (d * 0.20, 0.05, -0.28), (d * 0.04, 0.10, -0.34)]) * size
        ear = np.stack((ear[:, 0] * cos(turn) + ear[:, 2] * sin(turn), ear[:, 1], -ear[:, 0] * sin(turn) + ear[:, 2] * cos(turn)), -1)
        s.add("Geode", ear + np.asarray(at), [(0, 1, 2, 3)], tone(deep) * 0.9)


def spiral(s, at, size, turn, colours, rise=0.0):
    """A shell that grows by the same share with every turn."""
    turns, n, k = 2.6, 96, 14
    t = np.linspace(0, turns * tau, n)
    grow = np.exp(0.175 * (t - t[-1]))
    mid = np.stack((np.cos(t) * grow * 0.62, 0.36 * grow + rise * (1 - grow), np.sin(t) * grow * 0.62), 1)
    out = np.stack((np.cos(t), 0 * t, np.sin(t)), 1)
    a = np.arange(k) * tau / k
    rows = mid[:, None] + (grow * 0.40)[:, None, None] * (np.cos(a)[None, :, None] * out[:, None] * 0.95 + np.sin(a)[None, :, None] * np.array([0, 0.9, 0]))
    ribs = 1 + 0.02 * np.sin(t * 13)[:, None]
    c, q = cos(turn), sin(turn)
    p = rows * np.stack((ribs, ribs * 0 + 1, ribs), -1) * size
    p = np.stack((p[..., 0] * c + p[..., 2] * q, p[..., 1], -p[..., 0] * q + p[..., 2] * c), -1) + np.asarray(at)
    stripe = ramp(-0.1, 0.5, np.sin(t * 6.5)[:, None] + 0.5 * np.cos(a)[None] - 0.2)
    s.grid("Geode", p, blend(*colours, stripe * ramp(0.02, 0.2, grow)[:, None]), caps=(True, False))
    s.grid("Geode", np.stack((p[-1], p[-1] * 0.9 + p[-1].mean(0) * 0.1, p[-7] * 0.8 + p[-7].mean(0) * 0.2)), tone(0xF6E3DC))


def pebbles(s, r, n, spread):
    for i in range(n):
        q = r.normal(0, spread, 2)
        w = r.uniform(0.03, 0.10)
        tone_ = [(0x8E9A96, 0xC9D0C8), (0xB79C8C, 0xE6D3C4), (0x3C4A48, 0x6E7E78), (0xD8D2C6, 0xF2EEE6)][int(r.integers(0, 4))]
        boulder(s, (q[0] * 1.6, w * 0.32, q[1]), (w * r.uniform(1, 1.4), w * 0.55, w), int(r.integers(1, 9999)), tone_, 14, "Geode", 14, 9, 4.0)


def build():
    for name, seed in (("TideA", 3), ("TideB", 8), ("TideC", 21)):
        s = Shell(name)
        r = np.random.default_rng(seed)
        if name == "TideA":
            scallop(s, (-0.10, 0.0, 0.03), 0.19, 0.5, -0.12, 0xFBEAE0, 0xD98F80)
            scallop(s, (0.26, 0.0, -0.05), 0.12, 2.4, 0.1, 0xF6F0EA, 0xB9A4C0)
        elif name == "TideB":
            spiral(s, (0.02, 0.0, 0.0), 0.21, 0.8, (0xF7EFE4, 0xB4603C), 0.1)
            scallop(s, (-0.36, 0.0, 0.06), 0.10, 1.2, 0.1, 0xFBEAE0, 0xE2A79A)
        else:
            spiral(s, (0.16, 0.0, 0.02), 0.11, 2.6, (0xEFE9E2, 0x6D8C8A), 0.5)
        pebbles(s, r, 9, 0.20)
        s.finish()
