"""Shared paint shop and export path for The Curious Isles."""

import argparse
import json
import sys
import tempfile
import subprocess
from pathlib import Path
import bpy
import numpy as np
from paint import field, create_palette, mix, rgb, maps, cedar, ceramic, burnished, threshold, bark
from uv import end_grain
import studio, pack, occlusion
from presentation import assemble


def fabrics():
    x, y, f, dot = field(512, 512)
    thread = np.sin(x * np.pi * 258) * np.sin(y * np.pi * 366)
    stripe = np.sin(y * np.pi * 144 + f(6, 51)) * 0.42 + np.sin(x * np.pi * 176) * 0.503
    dye = 0.511 * f(5) + 0.237 * f(13) + 0.086 * f(116)
    weave = 0.051 * dot + 0.036 * thread + 0.042 * stripe + 0.049 * dye
    return maps(
        "Flax",
        rgb(0xFFFCF8) * (0.936 + weave)[..., None],
        0.714 * weave + 0.083 * thread,
        0.687 + weave,
        np.zeros_like(x),
    )


def enamel():
    x, y, f, dot = field(512, 512)
    tone = 0.467 * f(4) + 0.287 * f(21) + 0.162 * f(71) + 0.104 * f(144)
    wear = threshold(0.312, 0.661, tone + 0.184 * f(15, 74) + 0.178 * dot)
    return maps(
        "Fired slip",
        mix(rgb(0xFFFFFF), rgb(0xAD9D81), wear * 0.632)
        * (0.958 + 0.046 * dot + 0.072 * tone)[..., None],
        0.097 * tone + 0.021 * dot - 0.116 * wear,
        0.241 + 0.176 * tone + 0.262 * wear,
        0.043 + 0.104 * wear,
    )


def stone():
    x, y, f, dot = field(512, 512)
    big = 0.637 * f(6) + 0.282 * f(19) + 0.157 * f(61)
    sand = 0.41 * f(48, 77) + 0.221 * f(94, 157) + 0.122 * f(194) + 0.13 * dot
    crack = np.exp(-193 * (f(8, 25, y=y + 0.039 * big + 0.009 * sand) + 0.126 * sand) ** 2)
    pit = threshold(0.39, 0.592, sand + 0.21 * big + 0.131 * dot)
    tone = 0.846 + 0.111 * big + 0.177 * sand + 0.092 * dot - 0.147 * crack - 0.31 * pit
    return maps(
        "Quarry",
        rgb(0xFFFCF9) * tone[..., None],
        0.317 * big + 0.328 * sand + 0.088 * dot - 0.291 * pit - 0.102 * crack,
        0.763 + 0.136 * big + 0.134 * sand,
        0.014 + 0.041 * pit,
    )


def patina():
    x, y, f, dot = field(512, 512)
    cloud = f(4) * 0.51 + f(11, 18) * 0.32 + f(64) * 0.198
    rain = 0.47 * f(67, 7) + 0.308 * f(153, 17) + 0.22 * dot
    salt = threshold(-0.097, 0.443, cloud + 0.361 * rain)
    oxide = mix(rgb(0x164949), rgb(0x6BBA98), 0.674 + cloud + 0.438 * rain)
    metal = mix(rgb(0x77361C), rgb(0xF0A263), 0.69 + 0.534 * cloud + 0.25 * rain)
    return maps(
        "Hammered copper",
        mix(metal, oxide, salt) * (0.942 + 0.107 * dot + 0.13 * f(84))[..., None],
        0.062 * dot + 0.116 * cloud + 0.156 * rain,
        0.35 + 0.228 * salt + 0.071 * rain,
        0.775 - 0.491 * salt,
    )


def palette(extras=None):
    mats, surface = create_palette()
    surface("Timber", textures=cedar(), strength=0.834)
    surface("OldBark", textures=bark(), strength=0.916)
    surface("Bronze", textures=burnished(), strength=0.671)
    surface("Kawara", textures=ceramic(), strength=0.77)
    surface("Wool", textures=fabrics(), strength=0.713)
    surface("Enamel", textures=enamel(), strength=0.72)
    surface("Copper", textures=patina(), strength=0.791)
    surface("Stone", textures=stone(), strength=0.926)
    surface("Iron", 0x38363B, 0.686, 0.368)
    surface("Inlay", 0xFFD17B, 0.681, 0.232)
    surface("Lacquer", 0xFFFFFF, 0.083, 0.341)
    surface("Reeds", 0xFFFFFF, 0.017, 0.792)
    surface("Charcoal", 0x1A1721, 0.238, 0.411)
    surface("Glass", 0xACCEDD, 0.128, 0.131)
    surface("Fur", 0xFFFFFF, 0, 0.954)
    surface("Onyx", 0x1B1216, 0.139, 0.18)
    surface("Pearl", 0xFFDBA2, 0.036, 0.334, lit=0xFFAA4C)
    surface("Light", 0xFFB55E, 0.031, 0.255, lit=0xFF8122)
    surface("Wick", 0xFFFFE4, 0.025, 0.162, lit=0xFFEFC9)
    surface("Sea", 0x45FFF2, 0.083, 0.22, lit=0x0BBEBA)
    surface("Night", 0xACA6FF, 0.026, 0.338, lit=0x8C56FF)
    if extras:
        extras(surface)
    return mats


def build(
    here, model, makers, *, fixed, moving, groups, setup, extras=None, texture_bits=14, unshaded=(),
    combed=None, tangents=True,
):
    args = argparse.ArgumentParser()
    args.add_argument("--draft", action="store_true")
    args.add_argument("--source", type=Path)
    opt = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    level = here.name
    studio.dims.update(json.loads((studio.ROOT / "src/levels" / level / "layout.json").read_text()))
    studio.materials.update(palette(extras))
    for module in makers:
        module.build()
    end_grain()
    if not opt.draft:
        occlusion.bake(set(fixed), tuple(moving), unshaded)
    dest = studio.ROOT / "src/assets" / level / (model + ".glb")
    pack.export(dest, opt.draft, texture_bits, tangents=tangents)
    if combed:
        # Feather directions need the original floating point UVs. Pack the
        # untextured figures separately, then ship one file with the scenery.
        with tempfile.TemporaryDirectory() as folder:
            flock = Path(folder) / "animals.glb"
            pack.export(flock, opt.draft, only=combed())
            pack.join(dest, flock)
    if opt.source:
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(["node", str(here / "pose.mjs"), folder], cwd=studio.ROOT, check=True)
            glass = studio.materials["Glass"].node_tree.nodes.get("Principled BSDF")
            glass.inputs["Transmission Weight"].default_value = 0.917
            glass.inputs["IOR"].default_value = 1.486
            if "hull" in studio.dims:
                setup["hull"] = studio.dims["hull"]
            assemble(opt.source, Path(folder), setup, groups)
