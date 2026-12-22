"""Export the island baths as independent, textured rigid pieces."""

import argparse
import bpy
import json
from pathlib import Path
import sys
import subprocess
import tempfile

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
import studio, pack, occlusion
from fauna import skins
from uv import end_grain
import glaze, porcelain, inn, baths, family, atelier, garden


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--source", type=Path)
    args.add_argument("--draft", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.dims.update(
        json.loads((studio.ROOT / "src/levels/porcelain-spring/layout.json").read_text())
    )
    studio.materials.update(glaze.palette())
    for module in (porcelain, inn, baths, family, atelier, garden):
        module.build()
    end_grain()
    if not options.draft:
        occlusion.bake(
            {
                "Kettle",
                "Handle",
                "Spout",
                "Bathhouse",
                "Eaves",
                "Pavilion",
                "Balcony",
                "TeaRoom",
                "Boardwalk",
                "Bridge",
                "Foundations",
                "Stonework",
                "Bamboo",
                "Shore",
                "Torii",
            },
            (
                "Shutter",
                "Drawer",
                "Cover",
                "Bell",
                "Rocker",
                "Iris",
                "Ear",
                "Fruit",
                "Weight",
                "Flap",
                "Float",
                "Lock",
            ),
        )
    spring = studio.ROOT / "src/assets/porcelain-spring/spring.glb"
    pack.export(spring, options.draft)
    with tempfile.TemporaryDirectory() as folder:
        coat = Path(folder) / "coats.glb"
        pack.export(coat, options.draft, only=skins())
        pack.join(spring, coat)
    if options.source:
        import diorama

        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(["node", str(here / "pose.mjs"), folder], cwd=studio.ROOT, check=True)
            diorama.save(options.source, Path(folder))


if __name__ == "__main__":
    main()
