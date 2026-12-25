"""Paper screens and lanterns that carry pieces of the broken paintings."""

from math import tau, pi, sin, cos, hypot
from studio import Model, V, Q, Y, UP, white, dims, TIM, B, C, D, G
from inn import red, wine
from porcelain import ink

paper = "Vellum"


def screens():
    s = dims["screens"]
    w, tall = s["size"]
    y = s["y"]
    span = s["pitch"] * (s["slots"] - 1) + w + 0.16
    h = Model("ScreenRails")
    for z in s["rails"]:
        for at, size in [(y - tall / 2 - 0.045, 0.05), (y + tall / 2 + 0.06, 0.075)]:
            h.box((0, at, z), (span, size, 0.12), ink, C, 0.012)
            for d in (-1, 1):
                h.box((0, at + size * 0.3, z + d * 0.052), (span, 0.035, 0.016), white, B, 0.003)
    for d in (-1, 1):
        x = d * (span / 2 + 0.03)
        a, b = s["rails"]
        for at in (y - tall / 2 - 0.03, y + tall / 2 + 0.05):
            h.box((x, at, (a + b) / 2), (0.09, 0.12, b - a + 0.2), red, C, 0.016)
        h.box((x, y, a - 0.02), (0.075, tall + 0.1, 0.075), red, C, 0.014)
        # Hangers up to the beam of the porch.
        for z in s["rails"]:
            h.rod((d * span * 0.32, y + tall / 2 + 0.08, z), (d * span * 0.32, 6.12, z), 0.018, white, B, n=8)
    h.finish()
    h = Model("Byobu")
    h.box((0, 0, 0), (w - 0.09, tall - 0.09, 0.022), white, paper, 0)
    for d in (-1, 1):
        h.box((d * (w / 2 - 0.028), 0, 0), (0.056, tall, 0.066), ink, C, 0.008)
        h.box((0, d * (tall / 2 - 0.03), 0), (w - 0.05, 0.06, 0.062), ink, C, 0.008)
        for face in (-1, 1):
            h.box((d * (w / 2 - 0.062), 0, face * 0.02), (0.014, tall - 0.12, 0.014), white, G, 0.002)
            h.box((0, d * (tall / 2 - 0.066), face * 0.02), (w - 0.12, 0.014, 0.014), white, G, 0.002)
            for e in (-1, 1):
                h.box((d * (w / 2 - 0.05), e * (tall / 2 - 0.05), face * 0.024), (0.12, 0.12, 0.024), white, B, 0.006)
                h.bolt((d * (w / 2 - 0.05), e * (tall / 2 - 0.05), face * 0.037), 0.017, G, Q(Y, 0 if face > 0 else pi))
    # Gold leaf on the paper: a low moon and a few lines of mist.
    for face in (-1, 1):
        z = face * 0.0125
        for r in (0.165, 0.145):
            h.pipe((0.2, 0.62, z), r, 0.006, white, G, n=40, k=4)
        for x, at, long in [(-0.1, -0.7, 0.74), (0.12, -0.78, 0.6), (-0.16, -0.86, 0.5), (-0.24, 0.5, 0.36), (-0.12, 0.44, 0.44)]:
            h.box((x, at, z), (long, 0.012, 0.004), white, G, 0)
    # A recessed pull on the leading edge.
    for face in (-1, 1):
        h.pipe((w / 2 - 0.028, -0.05, face * 0.034), 0.038, 0.009, white, G, n=16)
    h.finish()


def lanterns():
    s = dims["lanterns"]
    r = s["radius"]
    h = Model("Globe")

    def wide(t):
        """Radius of the paper at a height between the caps."""
        return r * (1 - abs(t) ** 2.7) ** 0.44

    top = 0.9
    rows = 34
    h.turn(
        paper, (0, 0, 0),
        [(wide(top * (2 * i / rows - 1)), r * 0.93 * top * (2 * i / rows - 1)) for i in range(rows + 1)],
        white, UP, 64,
    )
    # Bamboo hoops shine through the paper as fine dark lines.
    for i in range(1, 14):
        t = top * (2 * i / 14 - 1)
        h.pipe((0, r * 0.93 * t, 0), wide(t) + 0.001, 0.0055, 0xB79A66, TIM, UP, n=64, k=4)
    for d in (-1, 1):
        a = wide(top)
        y = d * r * 0.93 * top
        h.turn(
            C, (0, y, 0),
            [(0.05, d * 0.12), (a * 0.72, d * 0.12), (a * 0.98, d * 0.085), (a + 0.035, d * 0.03), (a + 0.035, -d * 0.03), (a - 0.03, -d * 0.045)],
            ink, UP, 34,
        )
        h.pipe((0, y + d * 0.03, 0), a + 0.034, 0.013, white, G, UP, n=40)
        h.pipe((0, y + d * 0.115, 0), a * 0.72, 0.011, white, G, UP, n=30)
    y = -r * 0.93 * top - 0.12
    h.ball((0, y - 0.05, 0), (0.06, 0.06, 0.06), white, G)
    h.pipe((0, y - 0.13, 0), 0.05, 0.014, white, B, n=16)
    h.rod((0, y - 0.16, 0), (0, y - 0.27, 0), 0.05, red, D, 0.036, n=10)
    for i in range(12):
        a = tau * i / 12
        h.rod((0.026 * cos(a), y - 0.26, 0.026 * sin(a)), (0.062 * cos(a), y - 0.62, 0.062 * sin(a)), 0.016, red if i % 2 else wine, D, 0.01, n=5)
    y = r * 0.93 * top + 0.12
    h.rod((0, y - 0.01, 0), (0, y + 0.07, 0), 0.045, white, B, n=12)
    h.pipe((0, y + 0.13, 0), 0.062, 0.018, white, B, n=18)
    h.finish()
    for i, place in enumerate(s["places"]):
        at, foot = V(place["at"]), V(place["foot"])
        h = Model("Pole" + str(i))
        hook = at + Y * (y + 0.27)
        # A foot of stone, a lacquered post, and a bough of bronze.
        h.box(foot + Y * -0.35, (0.62, 0.9, 0.62), 0x8B9389, "Stone", 0.07)
        h.box(foot + Y * 0.13, (0.46, 0.16, 0.46), 0x9AA39A, "Stone", 0.05)
        head = V((foot.x, hook.y + 0.52, foot.z))
        h.turn(
            C, foot + Y * 0.2,
            [(0.15, 0), (0.15, 0.1), (0.095, 0.2), (0.085, (head.y - foot.y) * 0.5), (0.075, head.y - foot.y - 0.24)],
            red, UP, 20,
        )
        for t in (0.12, 0.52, 0.93):
            p = foot.lerp(head, t)
            h.pipe((p.x, p.y, p.z), 0.098, 0.022, white, G, UP, n=20)
        h.turn(B, head + Y * -0.06, [(0.09, 0), (0.13, 0.03), (0.11, 0.09), (0.05, 0.15), (0.06, 0.2), (0.01, 0.3)], white, UP, 18)
        out = V((hook.x - head.x, 0, hook.z - head.z))
        long = hypot(out.x, out.z)
        line = [
            head + Y * -0.2,
            head + out * 0.3 + Y * 0.12,
            head + out * 0.72 + Y * 0.2,
            head + out * 1.02 + Y * 0.02,
            hook + Y * 0.3,
        ]
        h.tube(line, [0.05, 0.048, 0.04, 0.03, 0.026], white, B, n=12)
        h.tube([head + Y * -0.78, head + out * 0.2 + Y * -0.45, head + out * 0.36 + Y * 0.1], 0.026, white, B, n=9)
        # A curl of cloud where the bough bends.
        for k in range(2):
            a = head + out * (0.42 + 0.26 * k) + Y * (0.26 - 0.03 * k)
            side = out * (1 / long)
            h.tube(
                [a + side * (0.13 - 0.012 * j) * cos(0.75 * j) + Y * (0.13 - 0.012 * j) * sin(0.75 * j) for j in range(9)],
                [0.02 - 0.0012 * j for j in range(9)], white, G, n=7,
            )
        h.rod(hook + Y * 0.32, hook, 0.012, white, B, n=7)
        h.ball(hook + Y * -0.005, (0.034, 0.03, 0.034), white, G)
        h.finish()


def build():
    screens()
    lanterns()
