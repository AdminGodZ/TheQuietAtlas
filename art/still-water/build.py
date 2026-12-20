"""Build the Still Water play assets using Blender in background mode.
Usage: npm run art:water -- --source /path/to/StillWater.blend
"""

import argparse
import json
import bpy
from pathlib import Path
import sys
import subprocess
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
sys.dont_write_bytecode = True
import studio
import paint
import pack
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
    studio.dims.update(
        json.loads((studio.ROOT / "src/levels/still-water/dimensions.json").read_text())
    )
    studio.materials.update(paint.palette())
    harbour.build()
    boathouse.build()
    fox.build()
    maple.build()
    workshop.build()
    if not options.draft:
        occlusion.bake(
            {
                "Eaves",
                "Wall0",
                "Wall1",
                "Wall2",
                "Wall3",
                "HouseFloor",
                "Mast",
                "MillMount",
                "Alcove",
                "Workshop",
                "Jetty",
                "BellMount",
                "CabinetL",
                "CabinetR",
                "Cradle",
                "MountainMaple",
                "Harness",
            },
            ("Shutter", "Knocker"),
            {"Fox"},
        )
    pack.export(studio.ROOT / "src/assets/still-water/boathouse.glb", options.draft)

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
