"""
UNITE Spin — prepares a Blender scene for modelling Psyduck by hand (Blender 4.2 LTS or newer).

Run it in Blender: Scripting workspace → Open → this file → Run Script. Or from a terminal:
    blender --python tools/blender/psyduck_setup.py

What it builds (see tools/blender/README.md):
  - collection "Referencias":
      * "Guía IA": the AI-generated figure, in colour, upright and facing the Front view
        (assets-src/pokemon/3d/psyduck-guide.glb, from `npm run build:figure3d -- --id psyduck`).
        Not selectable, so you model around it without moving it. Its licence (Hunyuan3D-2) only
        allows it as a local reference: never publish it.
      * "Cámara del render oficial": the camera that took the official UNITE render, fitted by the
        build script, with the render as its background. Look through it (Numpad 0) to compare.
  - collection "Modelo": where your Psyduck goes (a starting sphere with Mirror + Subdivision).
  - materials with the render's colours: Amarillo, Crema, Negro, Blanco ojo.
Then it saves assets-src/pokemon/3d/psyduck.blend.

Units: 1 Blender metre = Psyduck's height. Feet on z = 0, facing −Y (the Front view).
"""

import json
import math
import os

import bpy
from mathutils import Matrix, Vector

ID = "psyduck"


def repo_root():
    """The project folder, wherever the script runs from (file, Blender text editor, terminal)."""
    candidates = []
    here = globals().get("__file__")
    if here:
        candidates.append(os.path.dirname(os.path.abspath(here)))
    for text in bpy.data.texts:
        if text.filepath:
            candidates.append(os.path.dirname(bpy.path.abspath(text.filepath)))
    candidates.append(os.path.join(os.path.expanduser("~"), "Downloads", "landingPage_pku", "tools", "blender"))
    for c in candidates:
        root = os.path.abspath(os.path.join(c, "..", ".."))
        if os.path.isfile(os.path.join(root, "package.json")):
            return root
    raise RuntimeError("No encuentro la carpeta del proyecto: abre este archivo desde tools/blender/")


ROOT = repo_root()
KIT = os.path.join(ROOT, "assets-src", "pokemon", "3d")
GUIDE = os.path.join(KIT, f"{ID}-guide.glb")
CAMERA = os.path.join(KIT, f"{ID}-camera.json")
BLEND = os.path.join(KIT, f"{ID}.blend")

for path in (GUIDE, CAMERA):
    if not os.path.isfile(path):
        raise RuntimeError(f"Falta {path}: ejecuta antes  npm run build:figure3d -- --id {ID}")

with open(CAMERA, encoding="utf-8") as f:
    cam = json.load(f)


def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def move_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def material(name, rgb, roughness=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    lin = [srgb_to_linear(c) for c in rgb]
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    m.diffuse_color = (*lin, 1.0)  # colour in the Solid viewport too
    m.use_fake_user = True  # kept in the file even before anything uses it
    return m


# ---------- a clean scene in metres ----------
# (objects and collections are removed one by one: reloading the file from a running script is
# not safe in the Text Editor)
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
for col in list(bpy.data.collections):
    bpy.data.collections.remove(col)
# and what they left behind (the default cube's mesh and material, the default stroke material)
try:
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
except (AttributeError, TypeError):
    pass
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
refs = collection("Referencias")
model = collection("Modelo")

# ---------- materials with the render's colours ----------
pal = cam["palette"]
amarillo = material("Amarillo", pal["body"])
crema = material("Crema", pal["billAndFeet"])
negro = material("Negro", pal["hair"], roughness=0.45)
material("Blanco ojo", [236, 228, 226], roughness=0.3)

# ---------- the AI guide, in colour, not selectable ----------
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GUIDE)
for obj in set(bpy.data.objects) - before:
    move_to(obj, refs)
    obj.name = "Guía IA"
    obj.hide_select = True
    if obj.type == "MESH":
        guide_mat = bpy.data.materials.new("Guía IA (colores)")
        guide_mat.use_nodes = True
        nodes = guide_mat.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        attr = nodes.new("ShaderNodeVertexColor")
        if obj.data.color_attributes:
            attr.layer_name = obj.data.color_attributes[0].name
        guide_mat.node_tree.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
        guide_mat.diffuse_color = (*[srgb_to_linear(c) for c in pal["body"]], 1.0)
        obj.data.materials.clear()
        obj.data.materials.append(guide_mat)

# ---------- the official render's camera, with the render behind ----------
cam_data = bpy.data.cameras.new("Cámara del render oficial")
cam_data.lens_unit = "FOV"
cam_data.sensor_fit = "AUTO"
cam_data.angle = math.radians(cam["fovDeg"])
cam_data.shift_x = cam["shiftX"]
cam_data.shift_y = cam["shiftY"]
cam_data.clip_start = 0.01
cam_data.clip_end = 100
cam_obj = bpy.data.objects.new("Cámara del render oficial", cam_data)
refs.objects.link(cam_obj)
pos, target, up = (Vector(cam[k]) for k in ("position", "target", "up"))
z = (pos - target).normalized()  # the camera looks along its −Z
x = up.cross(z).normalized()
y = z.cross(x)
cam_obj.matrix_world = Matrix.Translation(pos) @ Matrix((x, y, z)).transposed().to_4x4()
scene.camera = cam_obj
scene.render.resolution_x, scene.render.resolution_y = cam["resolution"]
art_path = os.path.join(ROOT, cam["image"])
if os.path.isfile(art_path):
    bg = cam_data.background_images.new()
    bg.image = bpy.data.images.load(art_path, check_existing=True)
    bg.alpha = 0.5
    bg.display_depth = "FRONT"
    bg.frame_method = "FIT"
    cam_data.show_background_images = True

# ---------- where your model goes: a starting body ----------
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.27, location=(0, 0, 0.36))
body = bpy.context.active_object
body.name = "Cuerpo (punto de partida)"
body.scale = (1.0, 0.9, 1.15)
move_to(body, model)
body.data.materials.append(amarillo)
mirror = body.modifiers.new("Espejo", "MIRROR")
mirror.use_axis = (True, False, False)
mirror.use_clip = True
body.modifiers.new("Suavizado", "SUBSURF").levels = 2
if hasattr(body.data, "shade_smooth"):
    body.data.shade_smooth()  # Blender 4.1+
else:
    for poly in body.data.polygons:
        poly.use_smooth = True

# ---------- a viewport ready to compare (only when the script runs inside the window) ----------
try:
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.type = "SOLID"
            space.shading.color_type = "MATERIAL"
            space.overlay.show_floor = True
except AttributeError:
    pass  # run from the terminal (no window)

os.makedirs(KIT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND)
print(f"UNITE Spin: escena lista y guardada en {BLEND}")
print("  Numpad 1 = frente, Numpad 3 = lado, Ctrl+Numpad 1 = espalda, Numpad 0 = cámara del render")
