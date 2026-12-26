"""Pack the shapes into one compressed model for the browser."""

import json
import struct
import subprocess
import tempfile
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]


def pack(heap, dest, draft=False):
    blob = bytearray()
    views, accessors, meshes, nodes, materials = [], [], [], [], []
    names, roots = {}, {}

    def store(data, kind, target, bounds=False):
        while len(blob) % 4:
            blob.append(0)
        views.append(dict(buffer=0, byteOffset=len(blob), byteLength=data.nbytes, target=target))
        blob.extend(data.tobytes())
        entry = dict(
            bufferView=len(views) - 1,
            componentType=5125 if data.dtype == np.uint32 else 5126,
            count=len(data) if data.ndim > 1 else data.size,
            type=kind,
        )
        if bounds:
            entry |= dict(min=data.min(0).tolist(), max=data.max(0).tolist())
        accessors.append(entry)
        return len(accessors) - 1

    count = 0
    for (node, kind), group in sorted(heap.items()):
        base, faces = 0, []
        for s in group:
            faces.append(s.f + base)
            base += len(s.p)
        light = [getattr(s, "light", np.tile((1, 1, 0.3, 0.3, 0.3, 0.3), (len(s.p), 1))) for s in group]
        light = np.vstack(light)
        rows = np.column_stack(
            (
                np.vstack([s.p for s in group]),
                np.vstack([s.n for s in group]),
                light[:, 0],
                light[:, 1],
                np.concatenate([s.c for s in group]) / 64 + 0.5 / 64,
                np.clip(np.concatenate([s.v for s in group]), 0, 1),
                light[:, 2:],
            )
        ).astype(np.float32)
        faces = np.vstack(faces)
        same = np.round(rows * 4096).astype(np.int64)
        _, first, index = np.unique(same, axis=0, return_index=True, return_inverse=True)
        rows, faces = rows[first], index.ravel()[faces]
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
        count += len(faces)
        if kind not in names:
            names[kind] = len(materials)
            materials.append(dict(name=kind, doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0)))
        attributes = dict(
            POSITION=store(rows[:, :3].copy(), "VEC3", 34962, True),
            NORMAL=store(rows[:, 3:6].copy(), "VEC3", 34962),
            COLOR_0=store(rows[:, 6:10].copy(), "VEC4", 34962),
            TEXCOORD_0=store(rows[:, 10:12].copy(), "VEC2", 34962),
            TEXCOORD_1=store(rows[:, 12:14].copy(), "VEC2", 34962),
        )
        part = dict(attributes=attributes, material=names[kind])
        part["indices"] = store(faces.astype(np.uint32).ravel(), "SCALAR", 34963)
        name = f"{node}-{kind}"
        meshes.append(dict(name=name, primitives=[part]))
        nodes.append(dict(name=name, mesh=len(meshes) - 1))
        roots.setdefault(node.split("-")[0], []).append(len(nodes) - 1)
        print(f"{name:28} {len(rows):7} points {len(faces):7} triangles")
    print("Triangles:", count)
    for name, children in roots.items():
        nodes.append(dict(name=name, children=children))
    doc = dict(
        asset=dict(version="2.0"),
        scene=0,
        scenes=[dict(nodes=list(range(len(nodes) - len(roots), len(nodes))))],
        nodes=nodes,
        meshes=meshes,
        materials=materials,
        accessors=accessors,
        bufferViews=views,
        buffers=[dict(byteLength=len(blob))],
    )
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    blob += bytes(-len(blob) % 4)
    dest.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as folder:
        raw = Path(folder) / "raw.glb"
        raw.write_bytes(
            struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob))
            + struct.pack("<I4s", len(text), b"JSON")
            + text
            + struct.pack("<I4s", len(blob), b"BIN\0")
            + bytes(blob)
        )
        flags = ["-c" if draft else "-cc", "-ce", "ext", "-kn", "-km", "-kv"]
        # No texture reads the shares of light, so nothing would tell the
        # browser how they were scaled. Keep them as plain numbers.
        flags += ["-vp", "16", "-vn", "10", "-vc", "8", "-vt", "8", "-vtf"]
        tool = ROOT / "node_modules/.bin/gltfpack"
        subprocess.run([str(tool), "-i", str(raw), "-o", str(dest), *flags], check=True)
    subprocess.run(["node", str(ROOT / "art/common/sides.mjs"), str(dest)], check=True)
    print("Size:", round(dest.stat().st_size / 1e6, 2), "MB")
