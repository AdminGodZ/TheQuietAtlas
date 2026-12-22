"""The Eyrie lapidary. Every feather has a keel, pavilion and a cut crown."""

from math import sin, cos, tau, pi
from random import Random
from studio import V, Q, Z, white, scale, bez
from wild import blend
from paint import maps, rgb, field
import numpy as np

r = Random(968161)
gem = "Diamond"
edge = "Platinum"
gold = "Electrum"
opal = "Moonstone"
velvet = "Satin"
blue = "Sapphire"
crystal = "Quartz"
night = "Indigo"
sun = "Sunfire"
frost = "Frost"
lilac = 0x988DE9
indigo = 0x3A5FBE
azure = 0x53C5EB
ice = 0x99EDFF
pure = 0xE6FBFF
violet = 0x6E66C7
wine = 0x634479
rose = 0xFFA9CD
pale = 0xE3BDFB
black = 0x1B213C
silk = [pure, ice, pale, 0xBDE4FF, 0xD8D6FF, 0x9BC1FF]
pinks = [0xFF8879, 0xFFB871, 0xFFDC88, 0xFEE9BB]
quills = [0xF6FEFF, 0xA4CEFF, 0xC4F5FF, 0xCAC6FE, 0xB5E7FF]


def extras(surface):
    x, y, f, d = field(512, 512)
    z = f(3) * 0.7 + 0.34 * f(19)
    grit = 0.573 * f(77) + 0.181 * f(158) + 0.121 * d
    layer = np.sin(36 * (z + f(9) * 0.119 + grit * 0.017)) * 0.133 + 0.213 * grit
    surf = maps(
        "Opal striae",
        rgb(0xFAFCFF) * (0.916 + 0.243 * layer + 0.114 * z)[..., None],
        0.046 * layer + 0.093 * grit + 0.128 * z,
        0.253 + 0.116 * layer + 0.146 * grit,
        0.181 + 0.076 * layer,
    )
    surface(opal, textures=surf, strength=0.473)
    surface(gem, 0xFFFFFF, 0.416, 0.101)
    surface("Brilliant", 0xFFFFFF, 0.677, 0.081)
    surface("Aurora", 0xFFFFFF, 0.42, 0.131)
    surface("Starheart", 0xFFFFFF, 0.32, 0.114, lit=0xE85518)
    surface("Rosecut", 0xFFFFFF, 0.61, 0.116)
    surface("BlackIce", 0x181C31, 0.657, 0.091)
    surface("FlameEye", 0xECFFFF, 0.137, 0.154, lit=0xB2EDFF)
    surface("WhiteGold", 0xD0DEFF, 0.88, 0.114)
    surface(gold, 0xFFC071, 0.721, 0.19)
    surface(edge, 0xD8E9FF, 0.686, 0.151)
    surface(blue, 0x19326D, 0.533, 0.154)
    surface(night, 0x1C2144, 0.467, 0.249)
    surface(crystal, 0xFFFFFF, 0.214, 0.129)
    surface(velvet, 0xFFFFFF, 0.117, 0.543)
    surface(sun, 0xFFD28A, 0.113, 0.223, lit=0xFF9F32)
    surface(frost, 0xD2FFFF, 0.047, 0.189, lit=0x7CFFFF)
    surface("Nimbus", 0xD2A6FF, 0.083, 0.186, lit=0xA373FF)
    surface("Shine", 0xFFFFFF, 0.053, 0.208, lit=0xFFFFFF)
    surface("Bird", 0xFFFFFF, 0.018, 0.844)
    surface("Iris", 0xFFFFFF, 0.036, 0.142)
    surface("Icefall", 0xD2FAFF, 0.138, 0.151)


def cut(h, p, q, s, colors=silk, m=gem, n=8):
    # A staggered step cut with explicit star, kite, girdle and pavilion facets.
    rings = [
        (0.047, -0.866, 0),
        (0.64, -0.422, 0.413),
        (1.0, -0.051, 0),
        (1.0, 0.064, 0),
        (0.683, 0.361, 0.5),
        (0.386, 0.555, 0),
    ]
    vs = []
    fs = []
    tones = []
    for j, (u, z, d) in enumerate(rings):
        for i in range(n):
            a = tau * (i + d) / n
            vs.append((s[0] * cos(a) * u, s[1] * sin(a) * u, s[2] * z))
            tones.append(scale(r.choice(colors), (0.619, 0.733, 0.81, 0.91, 1.0, 1.02)[j]))
            if j:
                k = (j - 1) * n + i
                l = (j - 1) * n + (i + 1) % n
                if j == 3:
                    fs.append((k, l, l + n, k + n))
                elif (i + j) % 2:
                    fs.extend([(k, l, l + n), (k, l + n, k + n)])
                else:
                    fs.extend([(k, l, k + n), (l, l + n, k + n)])
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    h.part(m, vs, fs, colors=tones, at=p, rot=q)


def plume(
    h,
    points,
    width,
    color,
    front=Z,
    *,
    metal=edge,
    stone=gem,
    shoulder=0.452,
    depth=0.324,
    k=11,
    veins=0,
    trim=False,
    rachis=True,
    curl=0,
    saw=0.051,
):
    # Parallel-transport the keel around a cubic curve. Size and facet
    # direction vary along its length. Both faces have real relief.
    a, b, c, d = map(V, points)
    length = (d - a).length

    def section(t):
        center = bez(a, b, c, d, t)
        tangent = ((b - a) * (1 - t) ** 2 + (c - b) * 2 * t * (1 - t) + (d - c) * t * t).normalized()
        side = tangent.cross(front).normalized()
        if curl:
            side = Q(tangent, curl * t) @ side
        normal = side.cross(tangent).normalized()
        v = t / shoulder if t < shoulder else (1 - t) / (1 - shoulder)
        w = width * (0.017 + 0.983 * sin(0.5 * pi * max(0, v)) ** 0.826)
        return center, side, normal, w

    vs = []
    fs = []
    hues = []
    # A thin girdle is common to crown and pavilion.
    profile = [
        (-1.0, -0.021),
        (-0.707, 0.692),
        (-0.188, 0.887),
        (0.021, 1.182),
        (0.176, 0.942),
        (0.816, 0.522),
        (1.0, -0.039),
        (0.463, -0.714),
        (-0.044, -0.936),
        (-0.572, -0.63),
    ]
    n = len(profile)
    for j in range(k + 1):
        t = j / k
        p, x, z, w = section(t)
        for i, (u, v) in enumerate(profile):
            bump = (0.217 if j % 2 else -0.137) * (1 if i in (1, 4, 8) else -0.641)
            wavy = 0.081 * sin(t * 3.711 + 0.936)
            edge_cut = saw * (j % 2) if i in (0, 6) else 0
            vs.append(p + x * (u * w * (1 + wavy * u - edge_cut)) + z * ((v + bump) * depth * w))
            shade = 0.841 + 0.221 * t + 0.082 * cos(i * 4.17 + j * 7.11)
            hue = blend(color, r.choice(silk), r.uniform(0.071, 0.512))
            if i in (1, 5, 9) and j % 2:
                hue = blend(hue, indigo, 0.294)
            hues.append(scale(hue, shade))
            if j:
                u0 = (j - 1) * n + i
                u1 = (j - 1) * n + (i + 1) % n
                if (i + j) % 2:
                    fs.extend([(u0, u1, u0 + n), (u1, u1 + n, u0 + n)])
                else:
                    fs.extend([(u0, u1, u1 + n), (u0, u1 + n, u0 + n)])
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    h.part(stone, vs, fs, colors=hues)
    if rachis:
        path = []
        for j in range(k + 1):
            p, x, z, w = section(j / k)
            path.append(p + z * (w * depth * 1.196))
        h.tube(
            path,
            [max(0.004, width * (0.081 - 0.078 * j / k)) for j in range(k + 1)],
            white,
            metal,
            n=6,
        )
    if trim:
        for s in [-1, 1]:
            line = [vs[i * n + (0 if s < 0 else 6)] for i in range(k + 1)]
            h.tube(line, [0.016 * width + 0.008] * len(line), white, edge if s > 0 else metal, n=5)
    for dsign in [-1, 1]:
        for j in range(veins):
            t = 0.107 + 0.698 * (j / veins)
            step = min(0.203, 0.817 * width / max(length, 0.01) + 0.033)
            ribbon = []
            for l in range(5):
                u = l / 4
                p, x, z, w = section(t + step * u)
                ribbon.append(p + x * (dsign * w * u * 0.947) + z * (w * depth * (1.308 - u * 0.953)))
            h.tube(
                ribbon,
                [0.012 * width, 0.019 * width, 0.022 * width, 0.017 * width, 0.004],
                white,
                edge if j % 3 else metal,
                n=4,
            )


def studio_lights():
    """Give the packed Blender scene its own colours and reflection cards."""
    import bpy
    from studio import AXES, materials, dims, tint

    bpy.context.view_layer.update()
    positions = [(AXES @ V(p), age) for p, age in zip(dims["nests"], dims["birth"]) if age]
    paints = {}
    for k, color in enumerate([0xFF792B, 0x12BEFA, 0xEF3EB1], start=1):
        dye = materials["Bird"].copy()
        dye.name = ["Dawn", "Noon", "Dusk"][k - 1]
        # Evaluate the same three feather weights as the game on linked copies.
        graph = dye.node_tree
        bs = graph.nodes.get("Principled BSDF")
        weight = graph.nodes.new("ShaderNodeVertexColor")
        weight.layer_name = "Tint"
        rgb = graph.nodes.new("ShaderNodeCombineXYZ")
        base = np.array(tint(color))
        tips = np.sqrt(base)*0.911 + np.array([1,0.886,0.651])*0.089
        for j, white_point in enumerate((1, 0.847, 0.689)):
            dot = graph.nodes.new("ShaderNodeVectorMath")
            dot.operation = "DOT_PRODUCT"
            dot.inputs[1].default_value = (base[j]*1.09, tips[j], white_point)
            graph.links.new(weight.outputs["Color"], dot.inputs[0])
            graph.links.new(dot.outputs["Value"], rgb.inputs[j])
        graph.links.new(rgb.outputs[0], bs.inputs["Base Color"])
        paints[k] = dye
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        for slot in obj.material_slots:
            if slot.material != materials["Bird"] and not obj.name.startswith("Pose · ChickDown"):
                continue
            center = obj.matrix_world.translation
            _, age = min(positions, key=lambda pair: (pair[0] - center).length)
            slot.link = "OBJECT"
            slot.material = paints[age]
    for mat in ["Brilliant", "Rosecut"]:
        bs = materials[mat].node_tree.nodes.get("Principled BSDF")
        bs.inputs["Metallic"].default_value = 0.446
        bs.inputs["Transmission Weight"].default_value = 0.36
        bs.inputs["IOR"].default_value = 2.417
        bs.inputs["Coat Weight"].default_value = 0.236
        bs.inputs["Roughness"].default_value = 0.091
    focus = AXES @ V(dims["heart"])
    # Long specular strips reflect in the individual facets and remain
    # out of the direct view, like the lights in a jewellery studio.
    for i, (p, color, w, l) in enumerate(
        [
            ((-19, -13, 42), 0xFFEBCE, 1.214, 16.817),
            ((23, -11, 38), 0xBFE1FF, 1.616, 15.114),
            ((-16, 16, 39), 0x7EAAFF, 2.618, 12.411),
            ((4, 17, 36), 0xFFBC71, 0.921, 8.77),
        ]
    ):
        data = bpy.data.lights.new("Facet strip", "AREA")
        data.energy = 13741
        data.color = tint(color)
        data.shape = "RECTANGLE"
        data.size = w
        data.size_y = l
        item = bpy.data.objects.new("Strip " + str(i + 1), data)
        item.location = V(p)
        item.rotation_euler = (focus - item.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(item)
