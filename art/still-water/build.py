"""Build the Still Water play assets using Blender in background mode.
Usage: npm run art:water -- --source /path/to/StillWater.blend
"""

import argparse
import bpy
from pathlib import Path
import sys
import subprocess
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import studio
import paint
import harbour
import boathouse
import fox
import maple
import workshop
import occlusion


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--source", type=Path, help="also save the editable, packed Blender scene")
    args.add_argument("--draft", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.materials.update(paint.palette())
    harbour.build()
    boathouse.build()
    fox.build()
    maple.build()
    workshop.build()
    if not options.draft:
        occlusion.bake()
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.modifiers.new("Browser triangulation", "TRIANGULATE")
    binary = studio.ROOT / "node_modules/.bin/gltfpack"
    dest = studio.ROOT / "src/assets/still-water/boathouse.glb"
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
                "-c" if options.draft else "-cc",
                "-ce",
                "ext",
                "-kn",
                "-km",
                "-vp",
                "16",
                "-vt",
                "14",
                "-vn",
                "12",
                "-v",
            ],
            check=True,
        )

    if options.source:
        import assembly

        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(
                ["node", str(Path(__file__).with_name("pose.mjs")), folder],
                check=True,
                cwd=studio.ROOT,
            )
            assembly.save(options.source, Path(folder))


if __name__ == "__main__":
    main()
