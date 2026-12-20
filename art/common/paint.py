"""Locally generated, tileable surface maps for the island miniatures."""

import bpy
import numpy as np

rng = np.random.default_rng(91638)


def rgb(c):
    return np.array([(c >> n) & 255 for n in (16, 8, 0)], dtype=np.float32) / 255


def linear(c):
    return tuple(
        pow((v / 255 + 0.055) / 1.055, 2.4) if v > 10 else v / (255 * 12.92)
        for v in [(c >> n) & 255 for n in (16, 8, 0)]
    )


def mix(a, b, w):
    return a + (b - a) * np.clip(w, 0, 1)[..., None]


def threshold(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def image(name, data, raw=False):
    h, w, _ = data.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "Non-Color" if raw else "sRGB"
    p = np.ones((h, w, 4), dtype=np.float32)
    p[:, :, :3] = np.clip(data, 0, 1)
    img.pixels.foreach_set(p.ravel())
    img.update()
    img.file_format = "PNG"
    img.pack()
    return img


def field(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x = x / w
    y = y / h

    def fb(u, v=None, x=x, y=y):
        v = v or u
        rows = rng.uniform(-1, 1, (v, u)).astype(np.float32)
        s, t = x * u, y * v
        i, j = np.floor(s).astype(int), np.floor(t).astype(int)
        a, b = s - i, t - j
        a = a * a * (3 - 2 * a)
        b = b * b * (3 - 2 * b)

        def row(z):
            return rows[(j + z) % v, i % u] * (1 - a) + rows[(j + z) % v, (i + 1) % u] * a

        return row(0) * (1 - b) + row(1) * b

    return x, y, fb, rng.uniform(-1, 1, (h, w)).astype(np.float32)


def maps(label, color, height, roughness, metalness):
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    n = np.dstack((-dx, -dy, np.ones_like(dx)))
    n = n / np.linalg.norm(n, axis=2, keepdims=True)
    packed = np.dstack((np.ones_like(dx), roughness, metalness))
    return (
        image(label + " / pigment", color),
        image(label + " / tool marks", n * 0.5 + 0.5, True),
        image(label + " / roughness and metal", packed, True),
    )


def cedar():
    x, y, f, dot = field(1024, 512)
    slow = f(5, 8) * 0.48 + f(17, 23) * 0.24 + f(33, 44) * 0.13 + f(79, 89) * 0.078
    warp = y + slow * 0.024 + f(6, 21) * 0.011 + f(15, 45) * 0.003
    knots = np.zeros_like(x)
    for k in range(16):
        cx, cy = rng.uniform(0.063, 0.937, 2)
        dx, dy = (x - cx) * 0.371, y - cy
        r = np.sqrt(dx * dx + dy * dy)
        w = np.exp(-r * r / 0.000376)
        warp += w * dy * 1.823
        knots += w * (0.77 + 0.23 * np.sin(790 * r))
    large = f(4, 57, y=warp)
    fibres = f(10, 224, y=warp)
    fine = f(52, 336, y=warp)
    curls = np.sin(np.pi * 2 * (warp * 75 + 1.67 * slow + large * 0.226))
    cuts = threshold(0.566, 0.896, f(13, 171, y=warp) * 0.86 + fibres * 0.24 + dot * 0.16)
    gray = threshold(0.096, 0.524, slow + 0.15 * large + 0.16 * fine)
    tone = mix(rgb(0x623B25), rgb(0xD5945F), 0.643 + 0.424 * slow + 0.162 * large - 0.743 * knots)
    tone = mix(tone, rgb(0xAFADA5), gray * 0.84)
    light = (0.914 + 0.126 * large + 0.111 * fibres + 0.09 * fine + 0.052 * curls + 0.098 * dot) * (
        1 - 0.588 * cuts
    )
    height = large * 0.11 + 0.091 * fibres + 0.056 * fine + dot * 0.034 - 0.351 * cuts + 0.039 * curls
    return maps(
        "Adzed cedar",
        tone * light[..., None],
        height,
        0.667 + 0.17 * fibres + 0.099 * fine + 0.176 * gray,
        np.zeros_like(x),
    )


def burnished():
    x, y, f, dot = field(512, 512)
    p = 0.476 * f(4) + 0.249 * f(17) + 0.178 * f(48) + 0.122 * f(108) + dot * 0.072
    oxide = threshold(0.156, 0.447, p + 0.121 * f(119))
    pit = threshold(0.483, 0.679, dot * 0.412 + f(82) * 0.408 + p * 0.188)
    tone = mix(rgb(0x864C21), rgb(0xFFCF72), 0.73 + p * 0.412 + dot * 0.072)
    tone = mix(tone, rgb(0x46715C), 0.872 * oxide)
    return maps(
        "Aged brass",
        tone * (0.938 + f(128)[..., None] * 0.123 + dot[..., None] * 0.061 - 0.42 * pit[..., None]),
        0.156 * p + 0.041 * dot - 0.186 * pit,
        0.338 + 0.09 * f(54) + 0.361 * oxide + 0.046 * dot,
        0.762 - 0.52 * oxide,
    )


def ceramic():
    x, y, f, dot = field(512, 512)
    p = 0.46 * f(5) + 0.261 * f(21) + 0.196 * f(52) + 0.187 * f(132)
    dirt = threshold(0.287, 0.601, p + dot * 0.173)
    pits = threshold(0.584, 0.743, 0.39 * f(127) + 0.384 * dot)
    color = mix(rgb(0x264050), rgb(0x698692), 0.51 + p * 0.677)
    color = mix(color, rgb(0x584C35), dirt * 0.827)
    color *= 0.935 + dot[..., None] * 0.113 - 0.361 * pits[..., None]
    return maps(
        "Blue ash glaze",
        color,
        0.139 * p + 0.029 * dot - 0.215 * pits,
        0.393 + 0.348 * dirt + 0.215 * p + 0.051 * dot,
        0.109 - 0.077 * dirt,
    )


def bark():
    x, y, f, dot = field(512, 512)
    p = f(5, 7) * 0.47 + f(12, 19) * 0.24 + f(43) * 0.151 + f(98) * 0.081
    fibre = f(17, 58, y=y + p * 0.106)
    crack = threshold(0.203, 0.571, fibre * 0.68 + f(29, 91) * 0.243 + dot * 0.12)
    lichen = threshold(0.209, 0.54, p + f(74) * 0.158 + dot * 0.134)
    col = mix(rgb(0x48322C), rgb(0x926343), 0.614 + p * 0.588)
    col = mix(col, rgb(0x919154), lichen)
    return maps(
        "Lichen and bark",
        col * (0.92 + 0.158 * dot - 0.499 * crack + 0.139 * f(141))[..., None],
        0.12 * f(55) + 0.144 * fibre - 0.381 * crack + 0.09 * dot,
        0.856 - 0.074 * dot,
        np.zeros_like(x),
    )


def create_palette():
    materials = {}

    def surface(
        key, color=0xFFFFFF, metal=0.025, roughness=0.7, textures=None, strength=0.62, lit=None
    ):
        m = bpy.data.materials.new(key)
        m.diffuse_color = (*linear(color), 1)
        m.use_nodes = True
        nodes = m.node_tree.nodes
        links = m.node_tree.links
        bs = nodes.get("Principled BSDF")
        bs.inputs["Base Color"].default_value = (*linear(color), 1)
        bs.inputs["Metallic"].default_value = metal
        bs.inputs["Roughness"].default_value = roughness
        if lit:
            bs.inputs["Emission Color"].default_value = (*linear(lit), 1)
            bs.inputs["Emission Strength"].default_value = 1.72
        if textures:
            col, normal, orm = textures

            def add(img, h):
                tex = nodes.new("ShaderNodeTexImage")
                tex.image = img
                tex.location = (-846, h)
                return tex.outputs["Color"]

            links.new(add(col, 524), bs.inputs["Base Color"])
            n = nodes.new("ShaderNodeNormalMap")
            n.location = (-381, -283)
            n.inputs["Strength"].default_value = strength
            links.new(add(normal, -314), n.inputs["Color"])
            links.new(n.outputs[0], bs.inputs["Normal"])
            sep = nodes.new("ShaderNodeSeparateColor")
            sep.location = (-396, 74)
            links.new(add(orm, 94), sep.inputs[0])
            links.new(sep.outputs[1], bs.inputs["Roughness"])
            links.new(sep.outputs[2], bs.inputs["Metallic"])
        materials[key] = m

    return materials, surface


def palette():
    materials, surface = create_palette()
    surface("Timber", textures=cedar(), strength=0.94)
    surface("Bronze", textures=burnished())
    surface("Kawara", textures=ceramic(), strength=0.77)
    surface("OldBark", textures=bark(), strength=0.964)
    surface("Iron", 0x4A4742, 0.742, 0.417)
    surface("Inlay", 0xE6B865, 0.634, 0.254)
    surface("Lacquer", 0xFFFFFF, 0.134, 0.361)
    surface("Wool", 0xFFFFFF, 0.024, 0.911)
    surface("Glass", 0x89ACA4, 0.265, 0.232)
    surface("Silk", 0xFFE4AA, 0.028, 0.81, lit=0xFFA349)
    surface("Wick", 0xFFD07E, 0.0, 0.318, lit=0xFF8E23)
    surface("Reeds", 0xFFFFFF, 0, 0.867)
    surface("Fur", 0xFFFFFF, 0, 0.941)
    surface("Onyx", 0x191315, 0.117, 0.118)
    return materials
