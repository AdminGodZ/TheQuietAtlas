"""Render the rank masks and the medals.

    npm run art:badges -- --masks 1,8 --draft
    npm run art:badges -- --studio "/folder/with/the/studio/files"

The medals borrow their creatures from each island's editable studio file
(`npm run art:<island> -- --source ...`), so they need that folder.
"""

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here)]

import json

import bpy

import cast
import forge
import masks
import settings

ROOT = here.parents[1]
HONOURS = json.loads((ROOT / "src/game/honours.json").read_text())


def picture(pixels, name, sizes, out, quality):
    """Write WebP copies through a lossless PNG."""
    with tempfile.TemporaryDirectory() as folder:
        png = Path(folder) / "medal.png"
        save(pixels, png)
        for suffix, size in sizes:
            target = out / (name + suffix + ".webp")
            command = ["cwebp", "-quiet", "-q", str(quality), "-alpha_q", "92", "-m", "6", "-sharp_yuv"]
            subprocess.run([*command, "-resize", str(size), str(size), str(png), "-o", str(target)], check=True)


def save(pixels, path):
    import OpenImageIO as oiio

    h, w = pixels.shape[:2]
    spec = oiio.ImageSpec(w, h, 4, "uint8")
    # The samples already have straight alpha.
    spec.attribute("oiio:UnassociatedAlpha", 1)
    target = oiio.ImageOutput.create(str(path))
    target.open(str(path), spec)
    target.write_image(pixels.copy())
    target.close()


def chosen(text, everything):
    if text is None:
        return []
    return everything if text == "all" else [type(everything[0])(k) for k in text.split(",")]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--masks", help="'all' or rank numbers")
    parser.add_argument("--medals", help="'all' or island names")
    parser.add_argument("--studio", type=Path)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--draft", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    if not args.masks and not args.medals:
        args.masks = args.medals = "all"
    size, samples = (420, 40) if args.draft else (1024, 220)
    work = Path(tempfile.mkdtemp())
    medals = chosen(args.medals, list(HONOURS["badges"]))
    if medals and not args.studio:
        parser.error("The medals need --studio, the folder with the islands' studio files")
    # A rank with an SVG mask is drawn by hand, so 'all' leaves it out.
    rendered = [k for k in range(1, 11) if not (ROOT / f"src/assets/ranks/rank-{k}.svg").exists()]
    for rank in chosen(args.masks, rendered):
        forge.blank()
        parts = masks.sculpt(rank)
        accent = forge.rgb(HONOURS["ranks"][rank - 1]["gem"])
        forge.studio(size, samples, accent, masks.FRAME[rank - 1][1])
        pixels = forge.expose(work / "mask", 0.16 + 0.016 * rank)
        out = args.out or ROOT / "src/assets/ranks"
        out.mkdir(parents=True, exist_ok=True)
        if args.draft:
            save(pixels, out / f"rank-{rank}.png")
        else:
            picture(pixels, f"rank-{rank}", [("", 360), ("-small", 96)], out, 90)
        print("Mask", rank, len(parts), "parts")
    for island in medals:
        mark = HONOURS["badges"][island]
        rank = mark["rank"]
        portrait, pattern = cast.CAST[island]
        portrait(args.studio)
        settings.dish(mark, pattern)
        settings.mount(rank)
        centre, span = settings.FRAME[rank - 1]
        for part in bpy.data.objects:
            part.matrix_world = forge.FACE @ forge.place(0, -centre) @ forge.FACE.inverted() @ part.matrix_world
        forge.studio(size, samples, forge.rgb(HONOURS["ranks"][rank - 1]["gem"]), span)
        pixels = forge.expose(work / "medal", 0.16 + 0.016 * rank)
        out = args.out or ROOT / "src/assets/badges"
        out.mkdir(parents=True, exist_ok=True)
        if args.draft:
            save(pixels, out / f"{island}.png")
        else:
            picture(pixels, island, [("", 800), ("-small", 256)], out, 90)
        print("Medal", island)
