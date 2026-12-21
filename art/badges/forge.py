"""A jeweller's bench for the medals and rank masks.

Everything is laid out facing the viewer: X runs right, Y up and Z out of the
page. Soft forms are carved as distance fields and polygonised with OpenVDB,
metalwork is swept or turned, and stones are cut facet by facet.
"""

from math import cos, pi, radians, sin, sqrt, tan, tau
from random import Random

import bpy
import numpy as np
import openvdb
from mathutils import Matrix, Vector as V

FACE = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def rgb(code, gain=1.0):
    """Linear colour from a CSS hex string."""
    parts = [int(code.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(gain * (c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in parts)


def matte(name, colour, rough=0.6, light=0.0):
    mat, tree, bs = shader(name)
    bs.inputs["Base Color"].default_value = (*colour, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Subsurface Weight"].default_value = 0.15
    bs.inputs["Emission Color"].default_value = (*colour, 1)
    bs.inputs["Emission Strength"].default_value = light
    return mat


def blend(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


# Materials ---------------------------------------------------------------


def shader(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    return mat, tree, next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")


def ramp(tree, source, stops):
    node = tree.nodes.new("ShaderNodeValToRGB")
    elements = node.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (at, colour) in zip(elements, stops):
        element.position = at
        element.color = (*colour, 1)
    tree.links.new(source, node.inputs["Fac"])
    return node.outputs["Color"]


def metal(name, colour, rough=0.2, age=0.75, hammer=0.0, coat=0.0, bright=1.35):
    """Polished on the edges, with patina left in the recesses."""
    mat, tree, bs = shader(name)
    geo = tree.nodes.new("ShaderNodeNewGeometry")
    dark = blend(colour, (0.004, 0.004, 0.007), age)
    edge = tuple(min(1.0, c * bright + 0.05) for c in colour)
    tone = ramp(tree, geo.outputs["Pointiness"], [(0.4, dark), (0.488, colour), (0.53, colour), (0.6, edge)])
    tree.links.new(tone, bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = 1
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9
    noise.inputs["Detail"].default_value = 6
    coords = tree.nodes.new("ShaderNodeTexCoord")
    tree.links.new(coords.outputs["Object"], noise.inputs["Vector"])
    smudge = tree.nodes.new("ShaderNodeMapRange")
    smudge.inputs["To Min"].default_value = rough * 0.6
    smudge.inputs["To Max"].default_value = rough * 1.5
    tree.links.new(noise.outputs["Fac"], smudge.inputs["Value"])
    tree.links.new(smudge.outputs["Result"], bs.inputs["Roughness"])
    bs.inputs["Coat Weight"].default_value = coat
    bs.inputs["Coat Roughness"].default_value = 0.05
    if hammer:
        cell = tree.nodes.new("ShaderNodeTexVoronoi")
        cell.feature = "SMOOTH_F1"
        cell.inputs["Scale"].default_value = 15
        tree.links.new(coords.outputs["Object"], cell.inputs["Vector"])
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = hammer
        bump.inputs["Distance"].default_value = 0.02
        tree.links.new(cell.outputs["Distance"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
    return mat


def enamel(name, colour, deep, rough=0.24):
    """Coloured glass fired over a bright metal ground."""
    mat = metal(name, colour, rough, 0.0, coat=1.0)
    tree = mat.node_tree
    tone = next(n for n in tree.nodes if n.type == "VALTORGB")
    for element, shade in zip(tone.color_ramp.elements, (deep, colour, colour, blend(colour, (1, 1, 1), 0.3))):
        element.color = (*shade, 1)
    return mat


def glow(name, colour, power):
    mat, tree, bs = shader(name)
    bs.inputs["Base Color"].default_value = (*colour, 1)
    bs.inputs["Emission Color"].default_value = (*colour, 1)
    bs.inputs["Emission Strength"].default_value = power
    return mat


def stone(name, colour, light, fire=0.35, ior=1.8):
    """A saturated gem. Each facet carries a little of its own light, so the
    cut still reads when the medal is only a few millimetres wide."""
    mat, tree, bs = shader(name)
    facet = tree.nodes.new("ShaderNodeAttribute")
    facet.attribute_name = "facet"
    tone = ramp(tree, facet.outputs["Fac"], [(0.0, blend(colour, (0, 0, 0), 0.6)), (0.5, colour), (1.0, light)])
    tree.links.new(tone, bs.inputs["Base Color"])
    tree.links.new(tone, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = fire
    bs.inputs["Roughness"].default_value = 0.03
    bs.inputs["IOR"].default_value = ior
    bs.inputs["Metallic"].default_value = 0.35
    bs.inputs["Coat Weight"].default_value = 1
    bs.inputs["Coat Roughness"].default_value = 0.01
    return mat


def diamond(name, tint=(0.8, 0.9, 1.0), fire=0.1, film=420.0):
    """Mirror facets that alternate between dark and white, with a thin
    interference film for the colour."""
    mat, tree, bs = shader(name)
    facet = tree.nodes.new("ShaderNodeAttribute")
    facet.attribute_name = "facet"
    shades = [
        (0.0, blend(tint, (0.0, 0.008, 0.05), 0.98)),
        (0.34, blend(tint, (0.02, 0.07, 0.34), 0.86)),
        (0.66, tint),
        (1.0, (1, 1, 1)),
    ]
    tone = ramp(tree, facet.outputs["Fac"], shades)
    tree.links.new(tone, bs.inputs["Base Color"])
    tree.links.new(tone, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = fire
    bs.inputs["Metallic"].default_value = 0.86
    bs.inputs["Roughness"].default_value = 0.045
    bs.inputs["Thin Film Thickness"].default_value = film
    bs.inputs["Thin Film IOR"].default_value = 1.5
    return mat


def molten(name, rock, hot, scale=3.4, power=9.0, width=0.055, core=(1.0, 0.72, 0.2)):
    """Black crust split by glowing seams."""
    mat = metal(name, rock, 0.34, 0.6, hammer=0.25, bright=1.9)
    tree = mat.node_tree
    bs = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    coords = next(n for n in tree.nodes if n.type == "TEX_COORD")
    warp = tree.nodes.new("ShaderNodeTexNoise")
    warp.inputs["Scale"].default_value = 3
    tree.links.new(coords.outputs["Object"], warp.inputs["Vector"])
    mix = tree.nodes.new("ShaderNodeVectorMath")
    mix.operation = "MULTIPLY_ADD"
    tree.links.new(warp.outputs["Color"], mix.inputs[0])
    mix.inputs[1].default_value = (0.42, 0.42, 0.42)
    tree.links.new(coords.outputs["Object"], mix.inputs[2])
    crack = tree.nodes.new("ShaderNodeTexVoronoi")
    crack.feature = "DISTANCE_TO_EDGE"
    crack.inputs["Scale"].default_value = scale
    tree.links.new(mix.outputs[0], crack.inputs["Vector"])
    seam = ramp(tree, crack.outputs["Distance"], [(0.0, core), (width * 0.4, hot), (width, (0, 0, 0))])
    # Seams only open where the crust is thin.
    thin = tree.nodes.new("ShaderNodeTexNoise")
    thin.inputs["Scale"].default_value = 1.9
    tree.links.new(coords.outputs["Object"], thin.inputs["Vector"])
    gate = ramp(tree, thin.outputs["Fac"], [(0.42, (0, 0, 0)), (0.6, (1, 1, 1))])
    heat = tree.nodes.new("ShaderNodeMath")
    heat.operation = "MULTIPLY"
    tree.links.new(gate, heat.inputs[0])
    heat.inputs[1].default_value = power
    tree.links.new(seam, bs.inputs["Emission Color"])
    tree.links.new(heat.outputs[0], bs.inputs["Emission Strength"])
    return mat


# Meshes ------------------------------------------------------------------


def mesh(name, verts, faces, mat, smooth=False, matrix=None, seed=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    data.update()
    data.materials.append(mat)
    if smooth:
        data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
    cut = data.attributes.new("facet", "FLOAT", "FACE")
    dice = Random(seed or name)
    cut.data.foreach_set("value", [dice.random() for _ in data.polygons])
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = FACE @ (matrix or Matrix())
    return obj


def place(x=0.0, y=0.0, z=0.0, turn=0.0, size=1.0, tilt=0.0, yaw=0.0):
    """Translate, spin in the page, pitch and scale. Angles in degrees."""
    k = V((size, size, size)) if isinstance(size, (int, float)) else V(size)
    return (
        Matrix.Translation((x, y, z))
        @ Matrix.Rotation(radians(turn), 4, "Z")
        @ Matrix.Rotation(radians(yaw), 4, "Y")
        @ Matrix.Rotation(radians(tilt), 4, "X")
        @ Matrix.Diagonal((*k, 1))
    )


def ring(angle, radius, z=0.0, size=1.0, spin=0.0, tilt=0.0):
    """A place on the rim, with local Y pointing away from the centre.
    Angles run clockwise from the top."""
    a = radians(angle)
    return place(radius * sin(a), radius * cos(a), z, -angle + spin, size, tilt)


def turned(name, profile, mat, n=192, smooth=True, matrix=None, wave=None):
    """Lathe a closed (radius, height) profile around the viewing axis."""
    verts, faces = [], []
    k = len(profile)
    for i in range(n):
        t = i * tau / n
        for r, z in profile:
            q = r + (wave(t, r, z) if wave else 0)
            verts.append((q * sin(t), q * cos(t), z))
    for i in range(n):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k
            c, d = ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j
            faces.append((a, b, c, d))
    obj = mesh(name, verts, faces, mat, smooth, matrix)
    if smooth:
        crease(obj, 38)
    return obj


def crease(obj, angle):
    """Smooth shading that keeps the hard edges."""
    data = obj.data
    limit = cos(radians(angle))
    sharp = data.attributes.get("sharp_edge") or data.attributes.new("sharp_edge", "BOOLEAN", "EDGE")
    normals = {}
    for poly in data.polygons:
        for key in poly.edge_keys:
            normals.setdefault(key, []).append(poly.normal)
    flags = []
    for edge in data.edges:
        pair = normals.get(tuple(sorted(edge.vertices)), [])
        flags.append(len(pair) == 2 and pair[0].dot(pair[1]) < limit)
    sharp.data.foreach_set("value", flags)


def curve(points, n):
    """Even samples on a Catmull-Rom path through any number of points."""
    pts = [V((*p, 0)) if len(p) == 2 else V(p) for p in points]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    spans = len(pts) - 3
    out = []
    for i in range(n + 1):
        u = i * spans / n
        j = min(int(u), spans - 1)
        t = u - j
        a, b, c, d = pts[j : j + 4]
        out.append(
            0.5
            * (
                2 * b
                + (c - a) * t
                + (2 * a - 5 * b + 4 * c - d) * t * t
                + (3 * b - a - 3 * c + d) * t * t * t
            )
        )
    return out


def sweep(name, points, width, depth, mat, n=24, section=4, matrix=None, smooth=None, ridge=None, front=(0, 0, 1)):
    """Sweep a diamond or round section along a path. `width` and `depth` are
    functions of the position along it, from 0 at the root to 1 at the tip."""
    spine = curve(points, n)
    verts, faces = [], []
    for i, p in enumerate(spine):
        t = i / n
        along = (spine[min(i + 1, n)] - spine[max(i - 1, 0)]).normalized()
        across = along.cross(V(front))
        across = across.normalized() if across.length > 1e-4 else V((1, 0, 0))
        out = across.cross(along).normalized()
        w, d = max(width(t), 1e-4), max(depth(t), 1e-4)
        if ridge:
            k = 1 + ridge(t)
            w, d = w * k, d * k
        for j in range(section):
            a = j * tau / section
            verts.append(p + across * (cos(a) * w) + out * (sin(a) * d))
    for i in range(n):
        for j in range(section):
            a, b = i * section + j, i * section + (j + 1) % section
            faces.append((a, b, b + section, a + section))
    faces.append(tuple(reversed(range(section))))
    faces.append(tuple(range(n * section, (n + 1) * section)))
    round_section = section > 6 if smooth is None else smooth
    obj = mesh(name, verts, faces, mat, round_section, matrix)
    if round_section:
        crease(obj, 50)
    return obj


def plate(name, outline, mat, depth=0.05, bevel=0.015, matrix=None, holes=()):
    """A flat piece cut from sheet with a rounded edge."""
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "2D"
    data.fill_mode = "BOTH"
    data.extrude = depth / 2
    data.bevel_depth = bevel
    data.bevel_resolution = 3
    data.offset = -bevel
    for loop in (outline, *holes):
        spline = data.splines.new("POLY")
        spline.points.add(len(loop) - 1)
        for point, (x, y) in zip(spline.points, loop):
            point.co = (x, y, 0, 1)
        spline.use_cyclic_u = True
    data.materials.append(mat)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = FACE @ (matrix or Matrix())
    return obj


def gem(name, mat, matrix, sides=8, table=0.54, crown=0.36, depth=0.6, seed=0):
    """A brilliant cut of unit girdle radius, table towards the viewer."""
    verts, faces = [], []

    def loop(r, z, shift, count=sides):
        start = len(verts)
        for i in range(count):
            a = (i + shift) * tau / count
            verts.append((r * sin(a), r * cos(a), z))
        return start

    top = loop(table, crown, 0.5)
    star = loop(0.8, crown * 0.6, 0)
    edge = loop(1.0, 0.03, 0, sides * 2)
    base = loop(1.0, -0.04, 0, sides * 2)
    verts.append((0, 0, -depth))
    faces.append(tuple(reversed(range(top, top + sides))))
    for i in range(sides):
        j = (i + 1) % sides
        a, b = 2 * i, (2 * i + 1) % (2 * sides)
        z = (2 * i - 1) % (2 * sides)
        faces += [
            (top + (i - 1) % sides, star + i, top + i),
            (top + i, star + i, edge + b, star + j),
            (star + i, edge + a, edge + b),
            (star + i, edge + z, edge + a),
        ]
    for i in range(2 * sides):
        j = (i + 1) % (2 * sides)
        faces += [(edge + i, base + i, base + j, edge + j), (base + i, len(verts) - 1, base + j)]
    faces = [tuple(reversed(f)) for f in faces]
    return mesh(name, verts, faces, mat, False, matrix, seed)


def crystal(name, mat, matrix, sides=6, length=1.0, shoulder=0.68, seed=1):
    """A rough point, growing along local Y from the origin."""
    dice = Random(seed)
    verts, faces = [], []
    for r, y in ((0.62, 0), (1.0, shoulder * 0.45), (0.86, shoulder)):
        for i in range(sides):
            a = (i + 0.5) * tau / sides
            k = r * (0.9 + 0.2 * dice.random())
            verts.append((k * sin(a), y * length + 0.07 * length * (dice.random() - 0.5) * (y > 0), k * cos(a)))
    verts.append((0.2 * (dice.random() - 0.5), length, 0.14))
    for row in range(2):
        for i in range(sides):
            a, b = row * sides + i, row * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    for i in range(sides):
        faces.append((2 * sides + i, 2 * sides + (i + 1) % sides, 3 * sides))
    faces.append(tuple(reversed(range(sides))))
    return mesh(name, verts, faces, mat, False, matrix, seed)


def ball(name, mat, matrix, n=20):
    verts, faces = [], []
    for i in range(n + 1):
        a = pi * i / n
        for j in range(2 * n):
            b = pi * j / n
            verts.append((sin(a) * cos(b), sin(a) * sin(b), cos(a)))
    for i in range(n):
        for j in range(2 * n):
            k = (j + 1) % (2 * n)
            faces.append((i * 2 * n + j, (i + 1) * 2 * n + j, (i + 1) * 2 * n + k, i * 2 * n + k))
    return mesh(name, verts, faces, mat, True, matrix)


def leaf(name, mat, matrix, length=1.0, width=0.32, bend=0.2, n=14):
    """A folded leaf growing along local Y."""
    path = [(0, 0, 0), (bend * 0.35, length * 0.5, 0.1 * length), (bend, length, 0.03 * length)]
    return sweep(
        name,
        path,
        lambda t: width * length * (sin(pi * min(1, t**0.72)) ** 0.85) * 0.5 + 0.012 * length * (1 - t),
        lambda t: 0.07 * length * (1 - t * 0.8),
        mat,
        n,
        4,
        matrix,
    )


# Carving -----------------------------------------------------------------


class Clay:
    """A symmetrical block. Primitives return arrays of signed distance."""

    def __init__(self, half=(1.2, 1.5, 1.0), step=0.0115, at=(0, 0, 0)):
        self.step = step
        self.low = V(at) - V(half)
        spans = [np.arange(int(2 * h / step) + 1, dtype=np.float32) * step + low for h, low in zip(half, self.low)]
        self.sx, self.y, self.z = np.meshgrid(*spans, indexing="ij", sparse=True)
        self.x = np.abs(self.sx)

    def ball(self, c, r, turn=0.0, tilt=0.0, mirror=True):
        """An ellipsoid. `turn` spins it in the page and `tilt` about X."""
        x = (self.x if mirror else self.sx) - c[0]
        y, z = self.y - c[1], self.z - c[2]
        if turn:
            a = radians(turn)
            x, y = x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)
        if tilt:
            a = radians(tilt)
            y, z = y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)
        if isinstance(r, (int, float)):
            r = (r, r, r)
        k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
        k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
        return (k0 * (k0 - 1) / np.maximum(k1, 1e-6)).astype(np.float32)

    def rod(self, a, b, r0, r1=None, mirror=True, flat=1.0):
        """A tapered capsule. `flat` below one squashes it towards the page."""
        r1 = r0 if r1 is None else r1
        x = self.x if mirror else self.sx
        d = V(b) - V(a)
        px, py, pz = x - a[0], self.y - a[1], (self.z - a[2]) / flat
        d.z /= flat
        t = np.clip((px * d.x + py * d.y + pz * d.z) / max(d.length_squared, 1e-9), 0, 1)
        gap = np.sqrt((px - d.x * t) ** 2 + (py - d.y * t) ** 2 + (pz - d.z * t) ** 2)
        return (gap - (r0 + (r1 - r0) * t)).astype(np.float32)

    def chain(self, points, radii, k=0.03, **options):
        out = None
        for a, b, r0, r1 in zip(points, points[1:], radii, radii[1:]):
            piece = self.rod(a, b, r0, r1, **options)
            out = piece if out is None else join(out, piece, k)
        return out

    def box(self, c, half, soft=0.03, turn=0.0, mirror=True):
        x = (self.x if mirror else self.sx) - c[0]
        y, z = self.y - c[1], self.z - c[2]
        if turn:
            a = radians(turn)
            x, y = x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)
        q = [np.abs(v) - h + soft for v, h in zip((x, y, z), half)]
        outside = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q))
        return (outside + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - soft).astype(np.float32)

    def below(self, height, slope=0.0):
        """Everything under a line that rises by `slope` towards the temples."""
        return ((self.y - height - slope * self.x) / sqrt(1 + slope * slope)).astype(np.float32)

    def cast(self, name, field, mat, smooth=True, matrix=None):
        band = 3 * self.step
        field = np.broadcast_to(field, (self.sx.shape[0], self.y.shape[1], self.z.shape[2]))
        grid = openvdb.FloatGrid(band)
        grid.copyFromArray(np.clip(field, -band, band).astype(np.float32))
        points, triangles, quads = grid.convertToPolygons(isovalue=0.0, adaptivity=0.0)
        if not len(points):
            raise ValueError(name + " was carved away")
        points = points * self.step + np.array(self.low)
        faces = [tuple(reversed(f)) for f in triangles.tolist()] + [tuple(reversed(f)) for f in quads.tolist()]
        return mesh(name, points.tolist(), faces, mat, smooth, matrix)


def join(a, b, k=0.05):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def carve(a, b, k=0.03):
    return -join(-a, b, k)


def meet(a, b, k=0.02):
    return -join(-a, -b, k)


def facet(obj, faces, seed=3):
    """Cut a smooth casting into broad planes, like a carved crystal."""
    cut = obj.modifiers.new("Cut", "DECIMATE")
    cut.ratio = min(1, faces / max(1, len(obj.data.polygons) * 2))
    cut.use_symmetry = True
    cut.symmetry_axis = "X"
    graph = bpy.context.evaluated_depsgraph_get()
    data = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    obj.modifiers.clear()
    obj.data = data
    data.polygons.foreach_set("use_smooth", [False] * len(data.polygons))
    dice = Random(seed)
    if "facet" in data.attributes:
        data.attributes.remove(data.attributes["facet"])
    data.attributes.new("facet", "FLOAT", "FACE").data.foreach_set("value", [dice.random() for _ in data.polygons])
    return obj


# Photography -------------------------------------------------------------


def studio(size, samples=128, accent=(0.3, 0.5, 1.0), span=2.7, tilt=0.0, wash=1.0):
    """A dark booth with softboxes, so polished metal has something to reflect."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    settings = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("METAL", "OPTIX", "CUDA"):
        try:
            settings.compute_device_type = backend
            settings.get_devices()
            for device in settings.devices:
                device.use = True
            scene.cycles.device = "GPU"
            break
        except TypeError:
            continue
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 7
    scene.cycles.sample_clamp_indirect = 6
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.use_compositing = False
    scene.render.use_sequencer = False
    view = scene.view_settings
    view.view_transform = "Standard"
    view.look = "None"
    view.exposure = 0
    world = bpy.data.worlds.new("Booth")
    world.use_nodes = True
    scene.world = world
    tree = world.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(coords.outputs["Generated"], split.inputs[0])
    lift = tree.nodes.new("ShaderNodeMapRange")
    lift.inputs["From Min"].default_value = -1
    tree.links.new(split.outputs["Z"], lift.inputs["Value"])
    sky = ramp(
        tree,
        lift.outputs["Result"],
        [
            (0.0, blend((0.02, 0.02, 0.03), accent, 0.18)),
            (0.42, (0.016, 0.02, 0.035)),
            (0.56, (0.13, 0.16, 0.22)),
            (0.8, (0.45, 0.5, 0.58)),
            (1.0, (0.15, 0.17, 0.22)),
        ],
    )
    ground = next(n for n in tree.nodes if n.type == "BACKGROUND")
    tree.links.new(sky, ground.inputs["Color"])
    ground.inputs["Strength"].default_value = 0.85 * wash

    def lamp(name, at, power, colour, width, height=None, aim=(0, 0, 0)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = power
        data.color = colour
        data.shape = "RECTANGLE"
        data.size = width
        data.size_y = height or width
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        where = FACE @ V(at)
        obj.location = where
        obj.rotation_euler = (FACE @ V(aim) - where).to_track_quat("-Z", "Y").to_euler()
        return obj

    lamp("Key", (-3.1, 4.3, 4.6), 330, (1.0, 0.93, 0.83), 2.3)
    lamp("Strip left", (-4.4, 0.6, 1.9), 125, (0.86, 0.93, 1.0), 0.6, 4.6)
    lamp("Strip right", (4.3, 1.2, 1.3), 190, blend((1, 1, 1), accent, 0.5), 0.6, 4.6)
    lamp("Rim", (1.6, 4.2, -2.8), 300, blend((1, 1, 1), accent, 0.3), 3.4, 0.8)
    lamp("Floor", (0, -4.4, 2.3), 72, blend((1, 1, 1), accent, 0.75), 3.8, 1.3)
    # The fill behind the camera stays out of the reflections.
    lamp("Fill", (0.9, 0.7, 7.5), 112, (1, 0.97, 0.94), 1.3).visible_glossy = False
    lamp("Catchlight", (-0.7, 1.4, 7.5), 42, (1, 0.97, 0.94), 1.5)
    data = bpy.data.cameras.new("Lens")
    data.lens_unit = "FOV"
    data.angle = radians(20)
    camera = bpy.data.objects.new("Lens", data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    reach = span / 2 / tan(radians(10))
    at = V((0, reach * sin(radians(tilt)), reach * cos(radians(tilt))))
    camera.location = FACE @ at
    camera.rotation_euler = (-(FACE @ at)).to_track_quat("-Z", "Y").to_euler()


def expose(path, bloom=0.5, spread=0.03, floor=1.05, haze=1.0):
    """Render, then let the brightest light bleed past the silhouette. The
    result is display-referred PNG with straight alpha."""
    scene = bpy.context.scene
    image_settings = scene.render.image_settings
    image_settings.file_format = "OPEN_EXR"
    image_settings.color_mode = "RGBA"
    image_settings.color_depth = "32"
    raw = str(path) + ".exr"
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    picture = bpy.data.images.load(raw)
    picture.alpha_mode = "PREMUL"
    w, h = picture.size
    data = np.empty(w * h * 4, dtype=np.float32)
    picture.pixels.foreach_get(data)
    bpy.data.images.remove(picture)
    data = np.nan_to_num(data.reshape(h, w, 4))
    colour, alpha = data[..., :3], np.clip(data[..., 3:], 0, 1)
    hot = np.minimum(np.maximum(colour - floor, 0), 7)
    halo = sum(blur(hot, spread * w * s) * k for s, k in ((0.24, 0.5), (0.8, 0.3), (2.3, 0.2)))
    halo *= bloom
    light = colour + halo
    veil = np.clip(halo.max(axis=2, keepdims=True) * haze, 0, 1)
    alpha = 1 - (1 - alpha) * (1 - veil)
    straight = light / np.maximum(alpha, 1e-4)
    # A shoulder keeps colour in the highlights instead of clipping to white.
    peak = straight.max(axis=2, keepdims=True)
    knee = 0.72
    rolled = np.where(peak > knee, knee + (1 - knee) * (1 - np.exp(-(peak - knee) / (1.15 * (1 - knee)))), peak)
    toned = straight * rolled / np.maximum(peak, 1e-5)
    toned += np.clip(peak - 1.6, 0, 6) / 9 * (1 - toned)
    toned = np.clip(toned, 0, 1)
    encoded = np.where(toned < 0.0031308, toned * 12.92, 1.055 * toned ** (1 / 2.4) - 0.055)
    out = np.concatenate([encoded, alpha], axis=2)
    return (np.clip(out[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)


def blur(image, sigma):
    """Separable Gaussian by FFT, with no wrap-around at the borders."""
    pad = int(min(3 * sigma, max(image.shape[:2]))) + 1
    big = np.pad(image, ((pad, pad), (pad, pad), (0, 0)))
    for axis in (0, 1):
        n = big.shape[axis]
        freq = np.fft.rfftfreq(n)
        gain = np.exp(-2 * (pi * freq * sigma) ** 2)
        shape = [1, 1, 1]
        shape[axis] = -1
        big = np.fft.irfft(np.fft.rfft(big, axis=axis) * gain.reshape(shape), n, axis=axis)
    return np.maximum(big[pad:-pad, pad:-pad], 0).astype(np.float32)


def blank():
    bpy.ops.wm.read_factory_settings(use_empty=True)
