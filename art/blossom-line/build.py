"""Export the Blossom Line as independent, textured rigid pieces."""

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
from uv import end_grain
import pigment, coach, depot, luggage, residents, canal, fittings


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--source", type=Path)
    args.add_argument("--draft", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.dims.update(json.loads((studio.ROOT / "src/levels/blossom-line/layout.json").read_text()))
    studio.materials.update(pigment.palette())
    for module in (coach, depot, luggage):
        module.build()
    residents.cap()
    # Earlier pandas drew three more random numbers. Skipping them leaves every
    # plank and stone that is laid after them exactly where it is.
    for _ in range(3):
        studio.rng.random()
    canal.build()
    fittings.build()
    end_grain()
    if not options.draft:
        occlusion.bake(
            {
                "Chassis",
                "CarWallL",
                "CarWallR",
                "VestibuleL",
                "VestibuleR",
                "Cabin",
                "Crown",
                "Gear",
                "Office",
                "OfficeWallL",
                "OfficeWallR",
                "OfficeFront",
                "OfficeBack",
                "StationRoof",
                "Rafter",
                "Landing",
                "Track",
                "Shed",
                "BlossomClock",
            },
            (
                "Strap",
                "Slider",
                "Dial",
                "Return",
                "Bow",
                "Mask",
                "Lift",
                "Wheel",
                "Case",
                "Rider",
                "Panda",
                "Door",
                "Shutter",
                "Chime",
                "Bell",
                "Handle",
                "Iris",
                "Paw",
                "Tail",
            ),
        )
    railway = studio.ROOT / "src/assets/blossom-line/railway.glb"
    pack.export(railway, options.draft)
    residents.build()
    with tempfile.TemporaryDirectory() as folder:
        pandas = Path(folder) / "pandas.glb"
        pack.export(pandas, options.draft, only=residents.animals)
        pack.join(railway, pandas)
    if options.source:
        import diorama

        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(["node", str(here / "pose.mjs"), folder], cwd=studio.ROOT, check=True)
            diorama.save(options.source, Path(folder))


if __name__ == "__main__":
    main()
