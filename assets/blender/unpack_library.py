# Blender can read the meshopt and Basis textures in the downloaded
# models. This writes ordinary GLBs the page can load without a decoder.
import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "library"))
NAMES = ["laptop", "plant", "keyboard", "lamp", "mug", "book", "curtain", "geranium"]


def unpack(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    src = os.path.join(ROOT, name + ".glb")
    bpy.ops.import_scene.gltf(filepath=src)
    out = os.path.join(ROOT, name + "-plain.glb")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_extras=True,
        export_image_format="JPEG",
        export_image_quality=80,
    )
    print("unpacked", name)


if __name__ == "__main__":
    for name in NAMES:
        unpack(name)
