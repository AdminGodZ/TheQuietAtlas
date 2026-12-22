"""Export the travelling theatre as independent, textured rigid pieces."""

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
import pigment
import vessel, opera, setpieces, promptbox, landing, tackle, salon, patrons, flyhouse


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--source", type=Path)
    args.add_argument("--draft", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.dims.update(json.loads((studio.ROOT / "src/levels/velvet-tide/layout.json").read_text()))
    studio.materials.update(pigment.palette())
    vessel.build()
    opera.build()
    setpieces.build()
    promptbox.build()
    landing.build()
    tackle.build()
    salon.build()
    flyhouse.build()
    pigment.end_grain()
    if not options.draft:
        occlusion.bake(
            {
                "Barge",
                "Colonnade",
                "Crown",
                "Marquee",
                "Playhouse",
                "Loge",
                "CupolaL",
                "CupolaR",
                "Gallery",
                "Lights",
                "FlyFloor",
                "SideCabin",
            },
            (
                "Switch",
                "Signal",
                "Swallow",
                "Lid",
                "Paddle",
                "Ribbon",
                "Panel",
                "Pull",
                "Feather",
                "Tiller",
                "Shutter",
                "Rudder",
                "Crank",
                "Hinge",
                "Bell",
                "Drawer",
                "Star",
                "Tremolo",
                "Drift",
                "Counter",
                "Cue",
                "Slide",
                "PianoKey",
                "Spin",
            ),
        )
    theatre = studio.ROOT / "src/assets/velvet-tide/theatre.glb"
    pack.export(theatre, options.draft)
    # The otters store their grooming directions in the unquantized UV layer.
    patrons.build()
    with tempfile.TemporaryDirectory() as folder:
        otters = Path(folder) / "otters.glb"
        pack.export(otters, options.draft, only=("Otter", "Kit"))
        pack.join(theatre, otters)
    if options.source:
        import diorama

        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(["node", str(here / "pose.mjs"), folder], cwd=studio.ROOT, check=True)
            diorama.save(options.source, Path(folder))


if __name__ == "__main__":
    main()
