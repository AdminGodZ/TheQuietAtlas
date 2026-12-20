"""Rebuild the winter island from the shared Blender workshop."""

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
import studio
import pack
import occlusion
import textures
import automaton
import glove
import expedition
import freight
import owls
import archive
import textiles


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--source", type=Path)
    args.add_argument("--draft", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.dims.update(
        json.loads((studio.ROOT / "src/levels/winter-quarters/layout.json").read_text())
    )
    studio.materials.update(textures.palette())
    automaton.build()
    glove.build()
    expedition.build()
    freight.build()
    owls.build()
    archive.build()
    textiles.build()
    if not options.draft:
        occlusion.bake(
            {"Visor", "Vault"},
            ("Lid", "Owl", "Sledge", "Thumb", "Digit", "Shutter", "Winder", "Roll", "TrunkLid"),
        )
    pack.export(studio.ROOT / "src/assets/winter-quarters/north.glb", options.draft)
    if options.source:
        import diorama

        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(["node", str(here / "pose.mjs"), folder], cwd=studio.ROOT, check=True)
            diorama.save(options.source, Path(folder))


if __name__ == "__main__":
    main()
