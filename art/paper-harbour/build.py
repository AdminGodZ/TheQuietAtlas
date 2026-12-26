"""Print, cut and export The Paper Harbour: npm run art:paper [-- --draft]"""

import argparse
import json
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
import bpy
import numpy as np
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


def smaller(a, n):
    """Fewer rows of pixels, each the mean of what it covers."""
    k = len(a)
    total = np.concatenate((np.zeros((1, *a.shape[1:]), np.float64), np.cumsum(a, axis=0, dtype=np.float64)))
    cut = np.linspace(0, k, n + 1)
    i = np.minimum(cut.astype(int), k - 1)
    part = (cut - i).reshape(-1, *[1] * (a.ndim - 1))
    ends = total[i] * (1 - part) + total[i + 1] * part
    return np.diff(ends, axis=0) * (n / k)


def print_on(name, data):
    """Two plates in one colour each take a third of the memory of a picture.
    The first holds how bright the print is, in every detail. The second holds
    its two colour differences side by side at half the size, which is all the
    eye makes of them. "paper.ts" puts them together again."""
    r, g, b = (data[:, :, i] for i in range(3))
    bright = 0.299 * r + 0.587 * g + 0.114 * b
    tall, broad = bright.shape
    halves = []
    for tone, scale in ((b, 1.772), (r, 1.402)):
        few = smaller(smaller((tone - bright) / scale + 0.5, tall // 2).T, broad // 2).T
        halves.append(np.clip(few, 0, 1))
    m = studio.materials[name]
    bs = m.node_tree.nodes.get("Principled BSDF")
    # Close to the true amount of light, so that lines don't grow darker when
    # they are seen from far away and run together.
    for title, picture, socket in ((" print", np.power(bright, 1.76), "Base Color"), (" tints", np.concatenate(halves, axis=1), "Emission Color")):
        tex = m.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = image(name + title, np.repeat(picture.astype(np.float32)[:, :, None], 3, axis=2))
        m.node_tree.links.new(tex.outputs["Color"], bs.inputs[socket])
    bs.inputs["Emission Strength"].default_value = 1


if __name__ == "__main__":
    main()
