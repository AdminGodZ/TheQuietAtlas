"""Compress a Y-up Blender assembly for browser streaming."""

import bpy
import json
import struct
import tempfile
import subprocess
from pathlib import Path
import studio


def export(dest, draft=False, texture_bits=14, only=None, tangents=True):
    """Write the scene, or "only" the combed animals with these root names."""
    chosen = list(bpy.context.scene.objects)
    if only:
        roots = [bpy.data.objects[name] for name in only]
        chosen = [o for root in roots for o in (root, *root.children_recursive)]
        for obj in bpy.context.scene.objects:
            obj.select_set(obj in chosen)
    for obj in chosen:
        if obj.type == "MESH":
            obj.modifiers.new("Browser triangulation", "TRIANGULATE")
    binary = studio.ROOT / "node_modules/.bin/gltfpack"
    dest.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp) / "unpacked.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(raw),
            export_format="GLB",
            export_yup=True,
            export_image_format="WEBP",
            export_image_quality=85,
            export_apply=True,
            export_animations=False,
            export_vertex_color="ACTIVE",
            export_materials="EXPORT",
            export_tangents=tangents and not only,
            use_selection=bool(only),
            export_cameras=False,
            export_lights=False,
        )
        subprocess.run(
            [
                str(binary),
                "-i",
                str(raw),
                "-o",
                str(dest),
                "-c" if draft else "-cc",
                "-ce",
                "ext",
                "-kn",
                "-km",
                "-vp",
                "16",
                "-vt",
                str(texture_bits),
                "-vn",
                "12",
                "-v",
                # No texture reads the comb of a coat, so ask to keep it, and
                # keep it exact: nothing would tell the browser how to scale it.
                *(("-kv", "-vtf") if only else ()),
            ],
            check=True,
        )
    sides(dest)


def sides(path):
    """Hide the back faces of the materials that solids.json lists."""
    subprocess.run(["node", str(Path(__file__).with_name("sides.mjs")), str(path)], check=True)


def read(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def join(dest, extra):
    """Append a packed model without textures to another, as one download."""
    a, blob = read(dest)
    b, more = read(extra)
    blob += bytes(-len(blob) % 16)
    # The second buffer is only the size of everything once it is unpacked.
    starts = [len(blob), a["buffers"][1]["byteLength"]]
    base = {k: len(a[k]) for k in ("bufferViews", "accessors", "materials", "meshes", "nodes")}
    for view in b["bufferViews"]:
        for place in (view, view["extensions"]["EXT_meshopt_compression"]):
            place["byteOffset"] = place.get("byteOffset", 0) + starts[place["buffer"]]
    for accessor in b["accessors"]:
        accessor["bufferView"] += base["bufferViews"]
    for mesh in b["meshes"]:
        for part in mesh["primitives"]:
            part["indices"] += base["accessors"]
            part["material"] += base["materials"]
            part["attributes"] = {k: v + base["accessors"] for k, v in part["attributes"].items()}
    for node in b["nodes"]:
        if "mesh" in node:
            node["mesh"] += base["meshes"]
        if "children" in node:
            node["children"] = [i + base["nodes"] for i in node["children"]]
    for k in base:
        a[k] += b[k]
    a["scenes"][0]["nodes"] += [i + base["nodes"] for i in b["scenes"][0]["nodes"]]
    for k in ("extensionsUsed", "extensionsRequired"):
        a[k] = sorted({*a.get(k, ()), *b.get(k, ())})
    blob += more
    a["buffers"][0]["byteLength"] = len(blob)
    a["buffers"][1]["byteLength"] += b["buffers"][1]["byteLength"]
    text = json.dumps(a, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    blob += bytes(-len(blob) % 4)
    dest.write_bytes(
        struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob))
        + struct.pack("<I4s", len(text), b"JSON")
        + text
        + struct.pack("<I4s", len(blob), b"BIN\0")
        + blob
    )
    # The animals bring their own copy of a material.
    sides(dest)
