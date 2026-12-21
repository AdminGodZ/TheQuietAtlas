"""Compress a Y-up Blender assembly for browser streaming."""

import bpy
import tempfile
import subprocess
from pathlib import Path
import studio


def export(dest, draft=False, texture_bits=14):
    for obj in bpy.context.scene.objects:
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
            export_tangents=True,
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
            ],
            check=True,
        )
