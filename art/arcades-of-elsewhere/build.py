"""Model and export the Arcades of Elsewhere."""

import argparse
import json
import sys
import time
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
import bpy
import mason, light, crate
import gates, ground, tower, palace, station, statue, fountain, garden, pedestals, peacock

ROOT = here.parents[1]
MAKERS = [gates, ground, tower, palace, station, statue, fountain, garden, pedestals, peacock]


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--draft", action="store_true", help="skip the light that has bounced")
    opt = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    dims = json.loads((ROOT / "src/levels" / here.name / "layout.json").read_text())
    mason.paints.update({name: i for i, name in enumerate(dims["paints"])})
    for maker in MAKERS:
        begin = time.monotonic()
        maker.build(dims)
        print(f"{maker.__name__:10} {time.monotonic() - begin:.1f} s")
    if not opt.draft:
        light.bake(mason.heap, dims["suns"])
    crate.pack(mason.heap, ROOT / "src/assets" / here.name / "arcades.glb", opt.draft)


if __name__ == "__main__":
    main()
