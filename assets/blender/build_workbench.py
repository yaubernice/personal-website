# Builds the workbench props and writes one GLB per object.
# Run with Blender in the background:
#   Blender --background --python assets/blender/build_workbench.py
#
# Meshes are authored in Blender's Z-up space. The glTF export
# turns that into the Y-up space the Three.js scene already uses.
# A Three.js point (x, y, z) is a Blender point (x, -z, y).

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
os.makedirs(ROOT, exist_ok=True)

CREAM = (246, 241, 232)
BLUSH = (240, 200, 196)
BUTTER = (240, 213, 110)
SAGE = (197, 216, 214)
PEACH = (232, 196, 154)
CLAY = (196, 92, 56)


def rgb(color):
    return tuple(channel / 255 for channel in color)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def darken(color, t):
    return tuple(channel * (1 - t) for channel in color)


def linear(color):
    # Blender stores shader colours in linear light. The exporter
    # writes them back out as the sRGB values Three.js expects.
    out = []
    for channel in color:
        if channel <= 0.04045:
            out.append(channel / 12.92)
        else:
            out.append(((channel + 0.055) / 1.055) ** 2.4)
    return tuple(out)


LEAF = mix(rgb(BUTTER), rgb(SAGE), 0.48)
LEAF_DEEP = darken(mix(rgb(BUTTER), rgb(SAGE), 0.3), 0.08)
SILVER = mix(rgb(CREAM), rgb(SAGE), 0.42)
INK = darken(rgb(CLAY), 0.72)
SCREEN = darken(mix(rgb(SAGE), rgb(CLAY), 0.25), 0.78)


def loc(x, y, z):
    return (x, -z, y)


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def assign(obj, material):
    obj.data.materials.append(material)
    return obj


def material(name, color, roughness=0.86, metallic=0.0, emit=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    base = (*linear(color), 1)
    for label in ("Base Color", "Base Colour"):
        socket = bsdf.inputs.get(label)
        if socket is not None:
            socket.default_value = base
    bsdf.inputs["Roughness"].default_value = roughness
    metal = bsdf.inputs.get("Metallic")
    if metal is not None:
        metal.default_value = metallic
    if emit is not None:
        emission = (*linear(emit), 1)
        for label in ("Emission Color", "Emission Colour", "Emission"):
            socket = bsdf.inputs.get(label)
            if socket is not None and getattr(socket, "type", "") != "VALUE":
                socket.default_value = emission
                break
        for label in ("Emission Strength",):
            socket = bsdf.inputs.get(label)
            if socket is not None:
                socket.default_value = strength
    return mat


def wood_material():
    mat = material("Wood", rgb(PEACH), 0.92, 0.0)
    image = bpy.data.images.new("wood", 1024, 1024, alpha=False)
    image.colorspace_settings.name = "sRGB"
    pixels = [0.0] * (1024 * 1024 * 4)
    peach = linear(rgb(PEACH))
    for y in range(1024):
        band = math.sin(y * 0.035 + math.sin(y * 0.004) * 3.0)
        for x in range(1024):
            knot = math.exp(-(((x - 280) ** 2 + (y - 640) ** 2) / 90000))
            grain = band * 0.035 + knot * 0.04
            speck = (((x * 17 + y * 9) % 23) - 11) / 11 * 0.012
            shift = grain + speck
            i = (y * 1024 + x) * 4
            pixels[i] = min(1, max(0, peach[0] + shift))
            pixels[i + 1] = min(1, max(0, peach[1] + shift * 0.85))
            pixels[i + 2] = min(1, max(0, peach[2] + shift * 0.55))
            pixels[i + 3] = 1
    image.pixels.foreach_set(pixels)
    image.pack()
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    return obj


def cube(name, size, center, mat, bevel=0.012, rot_x=0.0):
    width, height, depth = size
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc(*center))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, depth, height)
    if rot_x:
        obj.rotation_euler.x = rot_x
    # Location, rotation, and scale have to be applied together. Doing the
    # scale first parks the mesh at the world origin, and a later rotation
    # then spins it around that origin instead of its own centre.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if bevel > 0 and min(width, height, depth) > bevel * 2.4:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = min(bevel, min(width, height, depth) * 0.35)
        mod.segments = 2
        mod.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier="Bevel")
    assign(obj, mat)
    bpy.ops.object.shade_flat()
    return obj


def uv_sphere(name, radius, center, mat, scale=(1, 1, 1), rot_x=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=16, ring_count=10, location=loc(*center))
    obj = bpy.context.active_object
    obj.name = name
    sx, sy, sz = scale
    obj.scale = (sx, sz, sy)
    obj.rotation_euler.x = rot_x
    bpy.ops.object.transform_apply(rotation=True, scale=True)
    assign(obj, mat)
    bpy.ops.object.shade_smooth()
    return obj


def cone(name, r_bottom, r_top, height, center, mat, segments=28):
    bpy.ops.mesh.primitive_cone_add(
        vertices=segments,
        radius1=r_bottom,
        radius2=r_top,
        depth=height,
        location=loc(*center),
    )
    obj = bpy.context.active_object
    obj.name = name
    assign(obj, mat)
    bpy.ops.object.shade_smooth()
    return obj


def empty(name, center):
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=loc(*center), radius=0.04)
    obj = bpy.context.active_object
    obj.name = name
    return obj


def mesh_object(name, bm, mat):
    data = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(data)
    bm.free()
    obj = link(bpy.data.objects.new(name, data))
    assign(obj, mat)
    return obj


def lathe(name, profile, mat, steps=32):
    bm = bmesh.new()
    rings = []
    for step in range(steps):
        angle = math.tau * step / steps
        ring = []
        for radius, y in profile:
            ring.append(bm.verts.new(loc(radius * math.cos(angle), y, radius * math.sin(angle))))
        rings.append(ring)
    for step in range(steps):
        nxt = rings[(step + 1) % steps]
        ring = rings[step]
        for i in range(len(profile) - 1):
            bm.faces.new((ring[i], nxt[i], nxt[i + 1], ring[i + 1]))
    obj = mesh_object(name, bm, mat)
    activate(obj)
    bpy.ops.object.shade_smooth()
    return obj


def quad(name, corners, mat, vertical=True):
    bm = bmesh.new()
    verts = [bm.verts.new(loc(*corner)) for corner in corners]
    face = bm.faces.new(verts)
    layer = bm.loops.layers.uv.new("UVMap")
    if vertical:
        xs = [corner[0] for corner in corners]
        ys = [corner[1] for corner in corners]
        span_x = max(xs) - min(xs) or 1
        span_y = max(ys) - min(ys) or 1
        for loop, corner in zip(face.loops, corners):
            loop[layer].uv = ((corner[0] - min(xs)) / span_x, (corner[1] - min(ys)) / span_y)
    else:
        xs = [corner[0] for corner in corners]
        zs = [corner[2] for corner in corners]
        span_x = max(xs) - min(xs) or 1
        span_z = max(zs) - min(zs) or 1
        for loop, corner in zip(face.loops, corners):
            loop[layer].uv = ((corner[0] - min(xs)) / span_x, (corner[2] - min(zs)) / span_z)
    obj = mesh_object(name, bm, mat)
    activate(obj)
    bpy.ops.object.shade_smooth()
    return obj


def vertical(name, width, height, center, mat):
    x, y, z = center
    hw, hh = width / 2, height / 2
    return quad(name, [
        (x - hw, y - hh, z),
        (x + hw, y - hh, z),
        (x + hw, y + hh, z),
        (x - hw, y + hh, z),
    ], mat, vertical=True)


def horizontal(name, width, depth, center, mat):
    x, y, z = center
    hw, hd = width / 2, depth / 2
    return quad(name, [
        (x - hw, y, z - hd),
        (x - hw, y, z + hd),
        (x + hw, y, z + hd),
        (x + hw, y, z - hd),
    ], mat, vertical=False)


def cylinder_between(name, start, end, radius, mat, sides=10):
    a = Vector(loc(*start))
    b = Vector(loc(*end))
    direction = b - a
    length = direction.length or 0.001
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        segments=sides,
        radius1=radius,
        radius2=radius,
        depth=length,
    )
    obj = mesh_object(name, bm, mat)
    obj.location = (a + b) / 2
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    activate(obj)
    bpy.ops.object.transform_apply(rotation=True)
    bpy.ops.object.shade_smooth()
    return obj


def export(name, objects):
    path = os.path.join(ROOT, name + ".glb")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_animations=False,
        export_lights=False,
        export_extras=True,
        export_image_format="JPEG",
        export_image_quality=76,
    )
    tris = 0
    for obj in objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            tris += len(obj.data.loop_triangles)
    print(f"exported {name}: {tris} triangles -> {path}")
    return path


# Smaller than the old 0.62 so the screen stands up toward the camera
# instead of lying almost edge-on.
LID_ANGLE = 0.36


def lid(x, y, z):
    # The laptop lid is hinged at the back and tilted open.
    hinge_y, hinge_z, angle = 0.05, -0.56, LID_ANGLE
    opened_y = y * math.cos(angle) - z * math.sin(angle)
    opened_z = y * math.sin(angle) + z * math.cos(angle)
    return (x, hinge_y + opened_y, hinge_z + opened_z)


def build_desk(wood):
    lip = darken(rgb(PEACH), 0.16)
    return [
        cube("DeskTop", (8.6, 0.08, 4.7), (0, -0.04, -0.05), wood, bevel=0.018),
        cube("DeskLip", (8.6, 0.42, 0.12), (0, -0.25, 2.28), material("Lip", lip, 0.84), bevel=0.02),
    ]


def build_window(frame, cloth, glass):
    parts = []
    bars = [
        ("FrameL", (0.08, 1.9, 0.08), (-0.72, 0, 0)),
        ("FrameR", (0.08, 1.9, 0.08), (0.72, 0, 0)),
        ("FrameT", (1.52, 0.08, 0.08), (0, 0.91, 0)),
        ("FrameB", (1.52, 0.08, 0.08), (0, -0.91, 0)),
        ("Mullion", (0.045, 1.74, 0.045), (0, 0, 0.02)),
    ]
    for name, size, center in bars:
        parts.append(cube(name, size, center, frame, bevel=0.01))
    parts.append(vertical("Glass", 1.36, 1.74, (0, 0, -0.02), glass))
    columns, rows = 16, 24
    bm = bmesh.new()
    grid = []
    for row in range(rows):
        line = []
        for col in range(columns):
            x = 1.2 + (col / (columns - 1) - 0.5) * 0.78
            y = (row / (rows - 1) - 0.5) * 1.95
            z = 0.16 + math.sin(col * 1.15) * 0.045
            line.append(bm.verts.new(loc(x, y, z)))
        grid.append(line)
    for row in range(rows - 1):
        for col in range(columns - 1):
            bm.faces.new((grid[row][col], grid[row][col + 1], grid[row + 1][col + 1], grid[row + 1][col]))
    curtain = mesh_object("Curtain", bm, cloth)
    activate(curtain)
    bpy.context.scene.cursor.location = loc(0.95, 0.83, 0.1)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.ops.object.shade_smooth()
    parts.append(curtain)
    return parts


def flat_poly(name, points, origin, tilt, yaw, mat):
    # Points are in the leaf's own space. The object origin stays at the
    # stem, so the sway in the page can rotate the leaf from its base.
    bm = bmesh.new()
    cos_t, sin_t = math.cos(tilt), math.sin(tilt)
    cos_y, sin_y = math.cos(yaw), math.sin(yaw)
    for x, y, z in points:
        y2 = y * cos_t - z * sin_t
        z2 = y * sin_t + z * cos_t
        x3 = x * cos_y + z2 * sin_y
        z3 = -x * sin_y + z2 * cos_y
        bm.verts.new((x3, -z3, y2))
    bm.faces.new(bm.verts)
    obj = mesh_object(name, bm, mat)
    obj.location = Vector(loc(*origin))
    activate(obj)
    bpy.ops.object.shade_flat()
    return obj


def leaf_blade(name, origin, length, width, tilt, yaw, mat, phase):
    blade = flat_poly(name, [
        (0, 0, 0),
        (width, length * 0.55, 0),
        (0, length, 0),
        (-width, length * 0.55, 0),
    ], origin, tilt, yaw, mat)
    blade["phase"] = phase
    return blade


def facing_leaf(name, x, z, height, width, lean, mat):
    # The wide axis runs left to right, so this camera sees the diamond face.
    y0 = 0.46
    corners = [
        (x, y0, z),
        (x + width, y0 + height * 0.55, z + lean * 0.55),
        (x, y0 + height, z + lean),
        (x - width, y0 + height * 0.55, z + lean * 0.55),
    ]
    blade = quad(name, corners, mat)
    tip = (x, y0 + height * 0.72, z + lean * 0.72 + 0.04)
    return blade, tip


def build_plant(clay, leaf, leaf_deep, blush, cream, butter):
    pot = lathe("Pot", [
        (0.02, 0.02), (0.24, 0.04), (0.3, 0.14), (0.36, 0.32),
        (0.34, 0.46), (0.4, 0.52), (0.43, 0.55), (0.37, 0.57),
    ], clay)
    saucer = lathe("Saucer", [(0.02, 0.005), (0.42, 0.012), (0.48, 0.03), (0.46, 0.05), (0.2, 0.055)], clay, 28)
    soil = cone("Soil", 0.32, 0.3, 0.05, (0, 0.52, 0), material("Soil", darken(rgb(CLAY), 0.45), 1.0), 18)
    parts = [pot, saucer, soil]
    petal = material("Petal", mix(rgb(BLUSH), rgb(CREAM), 0.12), 0.82)
    specs = [
        (-0.36, 0.04, 0.52, 0.2, 0.16),
        (0.0, 0.0, 0.7, 0.22, 0.1),
        (0.36, 0.05, 0.48, 0.18, 0.14),
    ]
    for index, (x, z, height, width, lean) in enumerate(specs):
        blade, tip = facing_leaf(
            f"Leaf{index}", x, z, height, width, lean,
            leaf if index != 1 else leaf_deep,
        )
        activate(blade)
        bpy.ops.object.shade_flat()
        parts.append(blade)
        for petal_index in range(5):
            angle = math.tau * petal_index / 5
            parts.append(uv_sphere(
                f"Petal{index}_{petal_index}",
                0.028,
                (tip[0] + math.cos(angle) * 0.04, tip[1], tip[2] + math.sin(angle) * 0.04),
                petal,
                scale=(1.5, 0.35, 1.5),
            ))
        parts.append(uv_sphere(f"Flower{index}", 0.02, tip, butter))
    return parts


def build_lamp(wood, shade):
    base = lathe("LampBase", [
        (0.02, 0.005), (0.2, 0.02), (0.22, 0.045), (0.12, 0.07), (0.06, 0.09),
    ], wood, 24)
    lower = cylinder_between("LowerArm", (0, 0.09, 0), (0.02, 0.62, 0.02), 0.028, wood, 12)
    elbow = uv_sphere("Elbow", 0.045, (0.02, 0.64, 0.02), wood)
    upper = cylinder_between("UpperArm", (0.04, 0.66, 0.02), (0.5, 1.22, 0.08), 0.02, wood, 12)
    knuckle = uv_sphere("Knuckle", 0.034, (0.48, 1.18, 0.08), wood)
    shade_mesh = cone("Shade", 0.22, 0.07, 0.32, (0.56, 1.05, 0.1), shade, 24)
    bulb = empty("Bulb", (0.56, 0.98, 0.1))
    return [base, lower, elbow, upper, knuckle, shade_mesh, bulb]


def build_laptop(body, dark, key):
    parts = [
        cube("Body", (1.78, 0.055, 1.18), (0, 0.03, 0.02), body, bevel=0.012),
        cube("Deck", (1.48, 0.008, 0.58), (0, 0.06, -0.16), dark, bevel=0.004),
        cube("Trackpad", (0.52, 0.008, 0.32), (0, 0.066, 0.34), body, bevel=0.006),
    ]
    for row in range(4):
        for col in range(11):
            # The front row's middle three keys become one spacebar.
            if row == 3 and col in (5, 6):
                continue
            if row == 3 and col == 4:
                width = 0.32
                x = -0.62 + 5 * 0.118
            else:
                width = 0.088
                x = -0.62 + col * 0.118
            z = -0.22 + row * 0.12
            parts.append(cube(f"Key{row}_{col}", (width, 0.024, 0.08), (x, 0.078, z), key, bevel=0.003))
    bezel_center = lid(0, 0.56, 0)
    parts.append(cube("Bezel", (1.78, 1.12, 0.05), bezel_center, body, bevel=0.01, rot_x=LID_ANGLE))
    screen_center = lid(0, 0.56, 0.04)
    hw, hh = 0.79, 0.48
    corners = [
        lid(-hw, 0.56 - hh, 0.04),
        lid(hw, 0.56 - hh, 0.04),
        lid(hw, 0.56 + hh, 0.04),
        lid(-hw, 0.56 + hh, 0.04),
    ]
    parts.append(quad("Screen", corners, dark, vertical=True))
    parts.append(uv_sphere("CameraDot", 0.012, lid(0, 1.04, 0.028), material("Dot", INK, 0.8)))
    parts.append(cylinder_between("Hinge", (-0.7, 0.05, -0.56), (0.7, 0.05, -0.56), 0.018, dark, 12))
    return parts


def build_keypad(base, colors):
    parts = [cube("Pad", (0.78, 0.05, 0.62), (0, 0.028, 0), base, bevel=0.01)]
    index = 0
    for row in range(4):
        for col in range(4):
            parts.append(cube(
                f"Cap{index}",
                (0.13, 0.045, 0.1),
                (-0.22 + col * 0.15, 0.07, -0.2 + row * 0.13),
                colors[(row + col) % len(colors)],
                bevel=0.004,
            ))
            index += 1
    return parts


def build_cork(frame, cork):
    return [
        cube("Board", (2.55, 1.85, 0.06), (0, 0, 0), frame, bevel=0.015),
        vertical("Cork", 2.32, 1.62, (0, 0, 0.04), cork),
    ]


def build_clipboard(board, clip, paper):
    return [
        cube("Board", (0.78, 0.04, 1.02), (0, 0.02, 0), board, bevel=0.008),
        horizontal("Paper", 0.66, 0.82, (0, 0.046, 0.04), paper),
        cube("Clip", (0.28, 0.02, 0.08), (0, 0.055, -0.44), clip, bevel=0.004),
        cube("ClipLip", (0.2, 0.045, 0.03), (0, 0.07, -0.4), clip, bevel=0.003),
    ]


def build_mug(ceramic, wood):
    cup = lathe("Cup", [
        (0.1, 0.02), (0.15, 0.04), (0.16, 0.16), (0.155, 0.3), (0.17, 0.34), (0.14, 0.36),
    ], ceramic, 28)
    handle = cylinder_between("HandleA", (0.14, 0.12, 0), (0.24, 0.18, 0), 0.016, ceramic, 8)
    handle_b = cylinder_between("HandleB", (0.24, 0.18, 0), (0.24, 0.28, 0), 0.016, ceramic, 8)
    handle_c = cylinder_between("HandleC", (0.24, 0.28, 0), (0.14, 0.32, 0), 0.016, ceramic, 8)
    parts = [cup, handle, handle_b, handle_c]
    sticks = [(-0.05, 0.12), (0.04, 0.02), (0.0, -0.06), (0.07, 0.08)]
    tips = [LEAF, rgb(CLAY), INK, rgb(PEACH)]
    for index, ((x, z), tip) in enumerate(zip(sticks, tips)):
        lean = x * 0.35
        parts.append(cylinder_between(f"Pencil{index}", (x, 0.32, z), (x + lean, 0.78, z), 0.012, wood, 6))
        parts.append(cylinder_between(f"Tip{index}", (x + lean, 0.78, z), (x + lean * 1.2, 0.92, z), 0.014, material(f"TipMat{index}", tip, 0.84), 6))
    parts.append(cube("Ruler", (0.06, 0.03, 0.72), (-0.32, 0.02, -0.05), material("Ruler", rgb(CREAM), 0.88), bevel=0.004))
    return parts


def build_sketch(cover, page, cream):
    return [
        cube("Cover", (1.55, 0.035, 1.02), (0, 0.02, 0), cover, bevel=0.008),
        horizontal("LeftPage", 0.7, 0.9, (-0.36, 0.045, 0), page),
        horizontal("RightPage", 0.7, 0.9, (0.36, 0.045, 0), page),
        cube("Spine", (0.04, 0.04, 0.9), (0, 0.05, 0), cream, bevel=0.004),
        cylinder_between("SketchPencil", (-0.05, 0.06, 0.02), (0.45, 0.07, 0.12), 0.014, material("PencilWood", mix(rgb(BUTTER), rgb(CLAY), 0.4), 0.86), 8),
    ]


def build_pencils():
    # These sit in the gap in front of the laptop, clear of the sketchbook.
    specs = [
        (mix(rgb(SAGE), rgb(CREAM), 0.15), (-0.22, 0.92), 0.35),
        (rgb(BUTTER), (0.08, 1.02), 0.15),
        (rgb(CLAY), (0.28, 0.86), 0.62),
        (mix(rgb(SAGE), rgb(BUTTER), 0.35), (0.85, 0.9), 1.05),
    ]
    parts = []
    for index, (color, (x, z), rot) in enumerate(specs):
        dx = math.cos(rot) * 0.28
        dz = math.sin(rot) * 0.28
        parts.append(cylinder_between(
            f"Loose{index}",
            (x - dx, 0.02, z - dz),
            (x + dx, 0.02, z + dz),
            0.016,
            material(f"LooseMat{index}", color, 0.86),
            8,
        ))
    parts.append(cube("Eraser", (0.1, 0.04, 0.05), (1.38, 0.03, 0.78), material("Eraser", rgb(BLUSH), 0.8), bevel=0.006))
    return parts


def build_palette(silver, pans):
    return [
        cube("Tin", (0.62, 0.05, 0.42), (0, 0.03, 0), silver, bevel=0.008),
        horizontal("Pans", 0.54, 0.34, (0, 0.058, 0), pans),
    ]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wood = wood_material()
    frame = material("Frame", rgb(CREAM), 0.88)
    cloth = material("Cloth", mix(rgb(BLUSH), rgb(CREAM), 0.55), 0.95)
    glass = material("Glass", rgb(CREAM), 0.9)
    clay = material("Clay", rgb(CLAY), 0.86)
    leaf = material("Leaf", LEAF, 0.88)
    leaf_deep = material("LeafDeep", LEAF_DEEP, 0.88)
    blush = material("Blush", rgb(BLUSH), 0.86)
    cream = material("Cream", rgb(CREAM), 0.9)
    butter = material("Butter", rgb(BUTTER), 0.84)
    lamp_wood = material("LampWood", rgb(PEACH), 0.84)
    shade = material("Shade", rgb(CREAM), 0.9, emit=rgb(BUTTER), strength=0.55)
    laptop_body = material("Aluminium", SILVER, 0.78, 0.12)
    deck = material("Deck", SCREEN, 0.82)
    key = material("Keycap", mix(SCREEN, rgb(SAGE), 0.35), 0.8)
    pad = material("Pad", rgb(CREAM), 0.86)
    pastels = [
        material("CapCream", rgb(CREAM), 0.86),
        material("CapBlush", rgb(BLUSH), 0.86),
        material("CapButter", rgb(BUTTER), 0.84),
        material("CapSage", rgb(SAGE), 0.86),
        material("CapMix", mix(rgb(BUTTER), rgb(CREAM), 0.4), 0.86),
    ]
    cork_frame = material("CorkFrame", mix(rgb(PEACH), rgb(CLAY), 0.35), 0.9)
    cork = material("CorkFace", rgb(PEACH), 0.95)
    board = material("ClipBoard", rgb(PEACH), 0.86)
    clip = material("Clip", SILVER, 0.75, 0.08)
    paper = material("Paper", rgb(CREAM), 0.92)
    ceramic = material("Ceramic", rgb(CREAM), 0.72)
    pencil_wood = material("Stick", mix(rgb(PEACH), rgb(CREAM), 0.35), 0.86)
    cover = material("Cover", mix(rgb(BLUSH), rgb(CLAY), 0.15), 0.8)
    page = material("Page", rgb(CREAM), 0.92)
    tin = material("Tin", SILVER, 0.7, 0.08)
    pans = material("Pans", rgb(CREAM), 0.85)

    assets = {
        "desk": build_desk(wood),
        "window": build_window(frame, cloth, glass),
        "plant": build_plant(clay, leaf, leaf_deep, blush, cream, butter),
        "lamp": build_lamp(lamp_wood, shade),
        "laptop": build_laptop(laptop_body, deck, key),
        "keypad": build_keypad(pad, pastels),
        "cork": build_cork(cork_frame, cork),
        "clipboard": build_clipboard(board, clip, paper),
        "mug": build_mug(ceramic, pencil_wood),
        "sketchbook": build_sketch(cover, page, cream),
        "pencils": build_pencils(),
        "palette": build_palette(tin, pans),
    }
    chosen = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    for name, objects in assets.items():
        if chosen and name not in chosen:
            continue
        export(name, objects)


if __name__ == "__main__":
    main()
