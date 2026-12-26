"""Build the garden of The Fourth Shore.
blender -b -P art/fourth-shore/build.py -- [--draft]"""

import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ART / "common"), str(Path(__file__).parent)]
sys.dont_write_bytecode = True
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
import studio
from surfaces import palette

studio.materials.update(palette())
import occlusion
import pack
import trees, beds, walls, lantern, geode, tide, pangolin

for part in (trees, beds, walls, lantern, geode, tide):
    part.build()
draft = "--draft" in sys.argv
names = [o.name for o in bpy.context.scene.objects if o.parent is None]
# Leaves know their own light. Flat things have nothing to darken.
bare = [n for n in names if n.endswith(("Great", "Tree", "Far")) or n.startswith("Paver") or n in ("GateRing", "RoseRing", "DewRing")]
occlusion.bake((), joints=(), unshaded=bare)
pangolin.build()
from sculpt import settle

settle([o for o in bpy.data.objects["Pangolin"].children_recursive if o.type == "MESH" and not o.name.startswith("Lamp")], radius=0.16, depth=0.75, count=28)
asset = studio.ROOT / "src/assets/fourth-shore/shore.glb"
# The chart of the stars lies in texture coordinates that no picture uses, so the
# traveller is packed separately and keeps them.
with tempfile.TemporaryDirectory() as tmp:
    walker = Path(tmp) / "walker.glb"
    pack.export(walker, draft, only=["Pangolin"])
    for o in bpy.data.objects["Pangolin"].children_recursive:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.objects.remove(bpy.data.objects["Pangolin"], do_unlink=True)
    pack.export(asset, draft)
    pack.join(asset, walker)
print("fourth-shore", asset.stat().st_size)
