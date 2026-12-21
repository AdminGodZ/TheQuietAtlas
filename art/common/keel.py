"""Two skins and bands lofted from the game hull's displacement sections."""

from studio import dims, white, B, TIM, G


def hull(h, paint, oak=0.814, lip=0.038):
    rows = dims["hull"]["sections"]

    def at(i, t, lift=0):
        z, w, a, b = rows[i]
        return (w * t, a + (b - a) * abs(t) ** 2.18 + lift, z)

    for j in range(20):
        vs = []
        fs = []
        uv = []
        for i in range(len(rows)):
            for lane in [j, j + 1]:
                t = lane / 10 - 1
                for offset in [0, 0.034]:
                    vs.append(at(i, t, offset))
                    uv.append((rows[i][0] * 0.53, t + offset))
            if i:
                q = i * 4
                fs.extend([(q - 4, q - 2, q + 2, q), (q - 3, q + 1, q + 3, q - 1)])
                if j == 0:
                    fs.append((q - 4, q, q + 1, q - 3))
                if j == 19:
                    fs.append((q - 2, q - 1, q + 3, q + 2))
        if 3 <= j <= 16:
            h.part(TIM, vs, fs, oak, uv)
        else:
            h.part("Enamel", vs, fs, paint, uv)
    for side in [-1, 1]:
        h.tube([at(i, side, 0.037) for i in range(len(rows))], lip, oak, TIM, 10)
        h.tube([at(i, side, 0.037 + lip) for i in range(len(rows))], 0.012, white, G, 7)
        for seam in [0.827, 0.943]:
            h.tube([at(i, seam * side, -0.013) for i in range(len(rows))], 0.017, white, B, 7)
    for i in range(2, len(rows) - 2, 2):
        h.tube([at(i, t * 0.121, 0.056) for t in range(-8, 9)], 0.018, oak, TIM, n=7)
    for link in dims["lines"]:
        x, y, z = link["hook"]
        h.rod((x - 0.079, y - 0.073, z), (x + 0.041, y - 0.073, z), 0.024, white, B)
        h.ring((x, y - 0.031, z), 0.062, 0.041, 0.03, white, B, n=20, lip=0.005)
