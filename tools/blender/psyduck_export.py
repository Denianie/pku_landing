"""
UNITE Spin — exports your Psyduck (everything in the "Modelo" collection) for the web.

Run it in Blender (Scripting → Open → this file → Run Script) once the model is ready:
it writes assets-src/pokemon/3d/psyduck-blender.glb (modifiers applied, +Y up, with materials).
Then tell Claude: the site loads it on the podium with the same turn, hop and return to the front.
"""

import os

import bpy

ID = "psyduck"


def repo_root():
    candidates = []
    here = globals().get("__file__")
    if here:
        candidates.append(os.path.dirname(os.path.abspath(here)))
    for text in bpy.data.texts:
        if text.filepath:
            candidates.append(os.path.dirname(bpy.path.abspath(text.filepath)))
    if bpy.data.filepath:  # the saved .blend lives in assets-src/pokemon/3d
        candidates.append(os.path.join(os.path.dirname(bpy.data.filepath), "..", "..", "..", "tools", "blender"))
    candidates.append(os.path.join(os.path.expanduser("~"), "Downloads", "landingPage_pku", "tools", "blender"))
    for c in candidates:
        root = os.path.abspath(os.path.join(c, "..", ".."))
        if os.path.isfile(os.path.join(root, "package.json")):
            return root
    raise RuntimeError("No encuentro la carpeta del proyecto: abre este archivo desde tools/blender/")


OUT = os.path.join(repo_root(), "assets-src", "pokemon", "3d", f"{ID}-blender.glb")
col = bpy.data.collections.get("Modelo")
if col is None or not col.all_objects:
    raise RuntimeError('No hay nada en la colección "Modelo"')

if bpy.context.object and bpy.context.object.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")
bpy.ops.object.select_all(action="DESELECT")
for obj in col.all_objects:
    if obj.visible_get():
        obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
)
print(f"UNITE Spin: exportado {OUT}")
