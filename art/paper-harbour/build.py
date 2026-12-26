"""Print, cut and export The Paper Harbour: npm run art:paper [-- --draft]"""

import argparse
import json
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
import bpy
import studio, pack
from paint import create_palette, image
import card, check, book, land, town, light, harbour, garden, mouse, sea, theatre


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--draft", action="store_true")
    args.add_argument("--check", action="store_true", help="fold the book and look for sheets that meet")
    opt = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    studio.dims.update(json.loads((studio.ROOT / "src/levels/paper-harbour/layout.json").read_text()))
    mats, surface = create_palette()
    for name, colour, metal, rough in [
        ("Card", 0xFFFFFF, 0, 0.92),
        ("PageLeft", 0xFFFFFF, 0, 0.93),
        ("PageRight", 0xFFFFFF, 0, 0.93),
        ("Stock", 0xFFFFFF, 0, 0.95),
        ("Linen", 0xCF3B25, 0, 0.88),
        ("Foil", 0xFFCE62, 0.42, 0.3),
        ("Brass", 0xF2BE68, 0.72, 0.36),
        ("Silk", 0xFFFFFF, 0, 0.46),
        ("Thread", 0xFFFFFF, 0, 0.9),
        ("Tissue", 0xFFE9B8, 0, 0.85),
        ("Fire", 0xFFE9B8, 0, 0.85),
        ("Pane", 0xFFFFFF, 0, 0.5),
        ("Lens", 0xFFFFFF, 0, 0.5),
        ("Ink", 0xFFFFFF, 0, 0.12),
        ("Enamel", 0xFFFFFF, 0, 0.16),
    ]:
        surface(name, colour, metal, rough)
    studio.materials.update(mats)
    book.build()
    land.build()
    town.build()
    light.build()
    harbour.build()
    garden.build()
    mouse.build()
    sea.build()
    theatre.build()
    if opt.check:
        # Nothing has to be printed to see whether it folds.
        for s in card.sheets:
            s["spot"] = (0, 0, 1, 1, 1)
        for c in card.cards:
            c.build()
        return check.run()
    plates = {
        "PageLeft": (land.print_page(False), land.K),
        "PageRight": (land.print_page(True), land.K),
        "Card": (card.impose(), card.DENSITY),
    }
    for c in card.cards:
        c.build()
    if not opt.draft:
        card.shade(plates)
    for name, (picture, _) in plates.items():
        print_on(name, picture)
    pack.export(studio.ROOT / "src/assets/paper-harbour/paper.glb", opt.draft)


def print_on(name, data):
    m = studio.materials[name]
    bs = m.node_tree.nodes.get("Principled BSDF")
    tex = m.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image(name + " print", data)
    m.node_tree.links.new(tex.outputs["Color"], bs.inputs["Base Color"])


if __name__ == "__main__":
    main()
