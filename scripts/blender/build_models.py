"""
Driftwing GP — Headless Blender 5.3.0 3D Asset Generator

Generates three original, subdivision-smoothed PBR GLB models:
  1. public/models/f1_chassis.glb  — Sculpted modern ground-effect F1 race car chassis
  2. public/models/trophy.glb      — Driftwing GP winged gold & emerald-marble championship trophy
  3. public/models/turntable.glb   — Illuminated brushed-slate garage showroom turntable

Run from repository root:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/build_models.py

Optional preview renders (for visual QA):
  PREVIEW_DIR=/path/to/out /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/build_models.py
"""

import math
import os
import sys
import json
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "models")
PREVIEW_DIR = os.environ.get("PREVIEW_DIR", "")
os.makedirs(OUT_DIR, exist_ok=True)
if PREVIEW_DIR:
    os.makedirs(PREVIEW_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Scene & Material Helpers
# ---------------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0


def make_mat(name, base_color, metallic=0.0, roughness=0.4, coat=0.0, coat_rough=0.08,
             emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def link_obj(mesh, name, mat=None, smooth=True, subsurf=0, bevel=0.0, bevel_segs=2):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        if len(obj.data.materials) == 0:
            obj.data.materials.append(mat)
        else:
            obj.data.materials[0] = mat
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type='BEVEL')
        mod.width = bevel
        mod.segments = bevel_segs
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(32.0)
    if subsurf > 0:
        mod = obj.modifiers.new(name="Subsurf", type='SUBSURF')
        mod.levels = subsurf
        mod.render_levels = subsurf
    return obj


def mirror_obj(obj, axis_x=True):
    mod = obj.modifiers.new(name="Mirror", type='MIRROR')
    mod.use_axis = (axis_x, False, False)
    mod.use_clip = True
    mod.merge_threshold = 0.002
    return obj


def add_loft(name, rings, mat, cap_start=True, cap_end=True, smooth=True, subsurf=0, closed_loop=True):
    """Build a smooth lofted mesh from a list of rings (each ring is a list of (x, y, z) tuples)."""
    bm = bmesh.new()
    v_rings = []
    for ring in rings:
        v_rings.append([bm.verts.new(Vector(p)) for p in ring])
    bm.verts.ensure_lookup_table()
    n_seg = len(v_rings[0])
    for r_idx in range(len(v_rings) - 1):
        r0 = v_rings[r_idx]
        r1 = v_rings[r_idx + 1]
        count = n_seg if closed_loop else n_seg - 1
        for i in range(count):
            j = (i + 1) % n_seg
            try:
                bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
            except ValueError:
                pass
    if cap_start and closed_loop and len(v_rings[0]) >= 3:
        try:
            bm.faces.new(list(reversed(v_rings[0])))
        except ValueError:
            pass
    if cap_end and closed_loop and len(v_rings[-1]) >= 3:
        try:
            bm.faces.new(v_rings[-1])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return link_obj(mesh, name, mat=mat, smooth=smooth, subsurf=subsurf)


def add_tube(name, points, radii, mat, segs=12, cap=True, smooth=True, subsurf=0):
    """Sweep a circular cross-section along a 3D polyline with per-point radius (or (rx, rz))."""
    rings = []
    n = len(points)
    prev_up = Vector((0, 0, 1))
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tangent = (p - Vector(points[-2])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        if abs(tangent.dot(prev_up)) > 0.96:
            prev_up = Vector((1, 0, 0)) if abs(tangent.x) < 0.9 else Vector((0, 1, 0))
        side = tangent.cross(prev_up).normalized()
        up = side.cross(tangent).normalized()
        prev_up = up
        r = radii[i] if isinstance(radii, list) else radii
        rx, ry = (r[0], r[1]) if isinstance(r, tuple) else (r, r)
        ring = []
        for k in range(segs):
            a = 2.0 * math.pi * k / segs
            offset = side * (math.cos(a) * rx) + up * (math.sin(a) * ry)
            ring.append(tuple(p + offset))
        rings.append(ring)
    return add_loft(name, rings, mat=mat, cap_start=cap, cap_end=cap, smooth=smooth, subsurf=subsurf)


def add_airfoil_wing(name, span_stations, mat, subsurf=0):
    """
    Build a cambered F1 airfoil wing from spanwise stations.
    Each station: (x, y_le, z_le, chord, thickness, camber, pitch_deg)
    Airfoil chord runs toward +Y (rearward in Blender).
    """
    # NACA-like 10-point closed airfoil profile (u in 0..1)
    profile_u = [0.0, 0.12, 0.30, 0.55, 0.80, 1.0, 0.80, 0.55, 0.30, 0.12]
    profile_s = [0.0, 0.42, 0.50, 0.38, 0.18, 0.0, -0.10, -0.22, -0.28, -0.24]
    rings = []
    for (x, y_le, z_le, chord, thick, camber, pitch_deg) in span_stations:
        pitch = math.radians(pitch_deg)
        cp, sp = math.cos(pitch), math.sin(pitch)
        ring = []
        for u, s in zip(profile_u, profile_s):
            ly = u * chord
            # camber arch peaks at u=0.45
            c_arch = camber * 4.0 * u * (1.0 - u)
            lz = s * thick + c_arch
            # rotate about leading edge: positive pitch lifts trailing edge (+Y -> +Z)
            ry = ly * cp - lz * sp
            rz = ly * sp + lz * cp
            ring.append((x, y_le + ry, z_le + rz))
        rings.append(ring)
    return add_loft(name, rings, mat=mat, cap_start=True, cap_end=True, smooth=True, subsurf=subsurf)


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.008, bevel_segs=2, subsurf=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj(mesh, name, mat=mat, smooth=True, subsurf=subsurf, bevel=bevel, bevel_segs=bevel_segs)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


def add_slab_profile(name, pts_yz, x_center, thickness, mat, mirror_x=False, bevel=0.006, subsurf=0):
    """Extrude a 2D (y, z) polygon along X (for sculpted endplates, shark fin, diveplanes)."""
    bm = bmesh.new()
    half = thickness * 0.5
    v_left = [bm.verts.new(Vector((x_center - half, y, z))) for (y, z) in pts_yz]
    v_right = [bm.verts.new(Vector((x_center + half, y, z))) for (y, z) in pts_yz]
    n = len(pts_yz)
    bm.faces.new(v_left)
    bm.faces.new(list(reversed(v_right)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((v_left[i], v_right[i], v_right[j], v_left[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj(mesh, name, mat=mat, smooth=True, subsurf=subsurf, bevel=bevel, bevel_segs=2)
    if mirror_x:
        mirror_obj(obj, axis_x=True)
    return obj


def join_by_material():
    """Apply all modifiers and join mesh objects sharing the same material so runtime draw calls stay minimal."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    by_mat = {}
    objs = [o for o in bpy.context.scene.collection.objects if o.type == 'MESH' and not o.name.startswith('_')]
    for obj in objs:
        mat = obj.data.materials[0] if len(obj.data.materials) > 0 else None
        key = mat.name if mat else "__none__"
        by_mat.setdefault(key, (mat, []))[1].append(obj)

    for mat_name, (mat, group) in by_mat.items():
        merged_bm = bmesh.new()
        for obj in group:
            eval_obj = obj.evaluated_get(depsgraph)
            eval_mesh = eval_obj.to_mesh()
            eval_mesh.transform(obj.matrix_world)
            bm_part = bmesh.new()
            bm_part.from_mesh(eval_mesh)
            eval_obj.to_mesh_clear()
            # Ensure outward winding on each part before merging
            bmesh.ops.recalc_face_normals(bm_part, faces=bm_part.faces)
            # Copy verts & faces into merged_bm
            vmap = [merged_bm.verts.new(v.co) for v in bm_part.verts]
            for f in bm_part.faces:
                try:
                    nf = merged_bm.faces.new([vmap[v.index] for v in f.verts])
                    nf.smooth = f.smooth
                except ValueError:
                    pass
            bm_part.free()
            bpy.data.objects.remove(obj, do_unlink=True)

        merged_mesh = bpy.data.meshes.new(mat_name)
        merged_bm.to_mesh(merged_mesh)
        merged_bm.free()
        merged_obj = bpy.data.objects.new(mat_name, merged_mesh)
        bpy.context.scene.collection.objects.link(merged_obj)
        if mat is not None:
            merged_obj.data.materials.append(mat)


def export_glb(filepath):
    join_by_material()
    # Print mesh/triangle & bounds summary in glTF Y-up coordinates
    tris = 0
    meshes = [o for o in bpy.context.scene.collection.objects if o.type == 'MESH']
    xs, ys, zs = [], [], []
    for o in meshes:
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            xs.append(w.x)
            ys.append(w.z)   # glTF Y = Blender Z
            zs.append(-w.y)  # glTF Z = -Blender Y
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials='EXPORT',
        export_draco_mesh_compression_enable=False,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"  [OK] Exported {os.path.relpath(filepath, REPO_ROOT)} ({size_kb:.1f} KB, {len(meshes)} meshes, {tris} tris, "
          f"glTF bounds X[{min(xs):.2f},{max(xs):.2f}] Y[{min(ys):.2f},{max(ys):.2f}] Z[{min(zs):.2f},{max(zs):.2f}])")


def render_preview(filename, cam_loc, target_loc, lens=48, bg=(0.04, 0.05, 0.07)):
    if not PREVIEW_DIR:
        return
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 960
    scene.render.resolution_y = 600
    scene.render.filepath = os.path.join(PREVIEW_DIR, filename)

    # World lighting
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg_node = world.node_tree.nodes.get("Background")
    bg_node.inputs["Color"].default_value = (*bg, 1.0)
    bg_node.inputs["Strength"].default_value = 0.65

    # 3-point studio lighting
    lights = []
    def add_area(lname, loc, target, energy, color, size=4.0):
        ldata = bpy.data.lights.new(name=lname, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(lname, ldata)
        scene.collection.objects.link(lobj)
        lobj.location = Vector(loc)
        direction = Vector(target) - lobj.location
        lobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        lights.append(lobj)

    add_area("KeyLight", (4.5, -5.0, 5.2), target_loc, 900, (1.0, 0.96, 0.90), 4.0)
    add_area("FillLight", (-5.0, -3.5, 3.0), target_loc, 360, (0.76, 0.88, 1.0), 5.0)
    add_area("RimLight", (-1.0, 5.5, 3.8), target_loc, 650, (1.0, 0.86, 0.72), 3.5)

    # Studio floor for reflections/contact (removed after render)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=14.0)
    fmesh = bpy.data.meshes.new("_StudioFloor")
    bm.to_mesh(fmesh)
    bm.free()
    fmat = make_mat("_StudioFloorMat", (0.05, 0.055, 0.065), metallic=0.1, roughness=0.32)
    fobj = link_obj(fmesh, "_StudioFloor", mat=fmat, smooth=False)
    fobj.location = Vector((0, 0, -0.002))

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = lens
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector(cam_loc)
    cam_obj.rotation_euler = (Vector(target_loc) - cam_obj.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_obj

    bpy.ops.render.render(write_still=True)

    # Clean temporary studio objects before GLB export
    for o in [cam_obj, fobj, *lights]:
        bpy.data.objects.remove(o, do_unlink=True)


# ===========================================================================
# 1. MODERN GROUND-EFFECT F1 HERO CHASSIS (public/models/f1_chassis.glb)
# ===========================================================================
# Canonical metres:
#   Length = 5.00 m  (nose y=-2.50, tail y=+2.45; Three.js z=+2.50..-2.45)
#   Width  = 2.04 m  (front wing span 1.98 m, tyres centered at |x|=0.82)
#   Axles  = y=-1.50 (front), y=+1.50 (rear), wheelR = 0.35 m

def build_f1_chassis():
    print("\nBuilding F1 Hero Chassis in Blender 5.3.0...")
    reset_scene()

    # Named PBR materials swapped / tinted dynamically at runtime in Three.js
    m_paint = make_mat("F1_Paint", (0.07, 0.13, 0.28), metallic=0.62, roughness=0.22, coat=1.0, coat_rough=0.04)
    m_accent = make_mat("F1_Accent", (0.95, 0.68, 0.08), metallic=0.35, roughness=0.26, coat=0.9, coat_rough=0.06)
    m_carbon = make_mat("F1_Carbon", (0.045, 0.05, 0.06), metallic=0.22, roughness=0.38, coat=0.55, coat_rough=0.14)
    m_chrome = make_mat("F1_Chrome", (0.86, 0.88, 0.91), metallic=1.0, roughness=0.12)
    m_helmet = make_mat("F1_Helmet", (0.92, 0.94, 0.97), metallic=0.25, roughness=0.14, coat=1.0, coat_rough=0.03)
    m_visor = make_mat("F1_Visor", (0.05, 0.14, 0.24), metallic=0.95, roughness=0.06, coat=1.0, coat_rough=0.02)
    m_headlight = make_mat("F1_HeadLight", (0.95, 0.97, 1.0), roughness=0.15,
                           emission=(0.94, 0.97, 1.0), emission_strength=1.4)
    m_brakelight = make_mat("F1_BrakeLight", (0.35, 0.02, 0.02), roughness=0.2,
                            emission=(1.0, 0.08, 0.04), emission_strength=3.5)

    # -----------------------------------------------------------------------
    # 1A. Sculpted Monocoque Tub, Sloped Nosecone & Teardrop Airbox Cover
    # -----------------------------------------------------------------------
    # Cross-section stations along Y: (y, z_bot, z_mid, z_top, w_bot, w_mid, w_top)
    mono_stations = [
        (-2.46, 0.155, 0.185, 0.205, 0.055, 0.072, 0.042),  # needle nose tip
        (-2.30, 0.165, 0.225, 0.262, 0.095, 0.118, 0.078),
        (-2.05, 0.180, 0.285, 0.340, 0.125, 0.155, 0.105),
        (-1.75, 0.190, 0.345, 0.425, 0.155, 0.195, 0.135),
        (-1.45, 0.185, 0.395, 0.505, 0.185, 0.235, 0.165),  # front axle bulkhead
        (-1.10, 0.165, 0.435, 0.575, 0.225, 0.285, 0.205),  # front monocoque rise
        (-0.75, 0.145, 0.455, 0.625, 0.260, 0.320, 0.235),  # cockpit coaming front
        (-0.40, 0.135, 0.460, 0.620, 0.285, 0.335, 0.255),  # cockpit sides
        ( 0.00, 0.135, 0.485, 0.660, 0.285, 0.345, 0.260),  # cockpit rear headrest
        ( 0.26, 0.140, 0.560, 0.965, 0.275, 0.340, 0.145),  # tall airbox roll hoop
        ( 0.55, 0.145, 0.590, 0.945, 0.265, 0.335, 0.125),  # engine cover spine
        ( 0.92, 0.155, 0.565, 0.875, 0.240, 0.305, 0.095),
        ( 1.32, 0.175, 0.525, 0.770, 0.195, 0.245, 0.068),  # Coke-bottle taper
        ( 1.72, 0.210, 0.470, 0.635, 0.145, 0.180, 0.048),
        ( 2.02, 0.255, 0.420, 0.500, 0.105, 0.128, 0.036),  # rear gearbox crash box
        ( 2.20, 0.285, 0.375, 0.430, 0.080, 0.092, 0.032),
    ]

    mono_rings = []
    for (y, zb, zm, zt, wb, wm, wt) in mono_stations:
        # 12-point symmetric sculpted cross-section ring
        ring = [
            ( 0.0,         zb, y),  # swap y/z carefully: Blender coords are (x, y, z)
        ]
        ring = [
            ( 0.0,         y, zb),
            ( wb * 0.65,   y, zb + 0.015),
            ( wb,          y, zb + (zm - zb) * 0.35),
            ( wm,          y, zm),
            ( wm * 0.86,   y, zm + (zt - zm) * 0.55),
            ( wt,          y, zt - 0.018),
            ( 0.0,         y, zt),
            (-wt,          y, zt - 0.018),
            (-wm * 0.86,   y, zm + (zt - zm) * 0.55),
            (-wm,          y, zm),
            (-wb,          y, zb + (zm - zb) * 0.35),
            (-wb * 0.65,   y, zb + 0.015),
        ]
        mono_rings.append(ring)
    add_loft("Monocoque", mono_rings, mat=m_paint, cap_start=True, cap_end=True, subsurf=1)

    # Sculpted nose tip accent spear (matching the iconic bright F1 nose flash)
    nose_acc_rings = []
    for (y, zb, zm, zt, wb, wm, wt) in mono_stations[:5]:
        ring = [
            ( 0.0,         y, zt + 0.008),
            ( wt * 0.88,   y, zt - 0.014),
            ( wm * 0.72,   y, zm + (zt - zm) * 0.38),
            ( 0.0,         y, zm + (zt - zm) * 0.25),
            (-wm * 0.72,   y, zm + (zt - zm) * 0.38),
            (-wt * 0.88,   y, zt - 0.014),
        ]
        nose_acc_rings.append(ring)
    add_loft("NoseAccentSpear", nose_acc_rings, mat=m_accent, cap_start=True, cap_end=True, subsurf=1)

    # Sculpted airbox intake collar (accent cowl around roll hoop)
    airbox_rings = [
        [( 0.0, 0.22, 0.74), (0.145, 0.22, 0.78), (0.155, 0.22, 0.90), (0.105, 0.22, 0.985),
         ( 0.0, 0.22, 1.005), (-0.105, 0.22, 0.985), (-0.155, 0.22, 0.90), (-0.145, 0.22, 0.78)],
        [( 0.0, 0.46, 0.72), (0.160, 0.46, 0.76), (0.172, 0.46, 0.88), (0.112, 0.46, 0.968),
         ( 0.0, 0.46, 0.985), (-0.112, 0.46, 0.968), (-0.172, 0.46, 0.88), (-0.160, 0.46, 0.76)],
        [( 0.0, 0.78, 0.69), (0.132, 0.78, 0.73), (0.135, 0.78, 0.83), (0.082, 0.78, 0.915),
         ( 0.0, 0.78, 0.930), (-0.082, 0.78, 0.915), (-0.135, 0.78, 0.83), (-0.132, 0.78, 0.73)],
    ]
    add_loft("AirboxCowlAccent", airbox_rings, mat=m_accent, cap_start=True, cap_end=True, subsurf=1)

    # Dark recessed overhead airbox intake mouth
    airbox_mouth = [
        [(0.0, 0.19, 0.79), (0.105, 0.19, 0.83), (0.092, 0.19, 0.93), (0.0, 0.19, 0.955),
         (-0.092, 0.19, 0.93), (-0.105, 0.19, 0.83)],
        [(0.0, 0.34, 0.79), (0.085, 0.34, 0.83), (0.072, 0.34, 0.92), (0.0, 0.34, 0.94),
         (-0.072, 0.34, 0.92), (-0.085, 0.34, 0.83)],
    ]
    add_loft("AirboxMouth", airbox_mouth, mat=m_carbon, cap_start=False, cap_end=True, subsurf=1)

    # Sweeping shark-fin dorsal spine behind airbox
    add_slab_profile(
        "SharkFin",
        [(0.45, 0.94), (1.35, 0.91), (1.76, 0.83), (1.84, 0.64), (1.40, 0.66), (0.48, 0.72)],
        x_center=0.0, thickness=0.022, mat=m_paint, bevel=0.004,
    )
    # Shark-fin top accent trim strip
    add_slab_profile(
        "SharkFinTrim",
        [(0.52, 0.952), (1.36, 0.922), (1.75, 0.842), (1.74, 0.805), (1.35, 0.885), (0.52, 0.915)],
        x_center=0.0, thickness=0.028, mat=m_accent, bevel=0.003,
    )

    # -----------------------------------------------------------------------
    # 1B. Sculpted Undercut Sidepods (Downwash Waterslide Profile, Mirrored)
    # -----------------------------------------------------------------------
    # Built on +X side and mirrored across X=0
    # Station: (y, x_in, x_out_bot, x_out_mid, x_out_top, z_bot, z_mid, z_top)
    sp_stations = [
        (-0.72, 0.25, 0.36, 0.62, 0.66, 0.25, 0.42, 0.54),  # forward shark-mouth lip
        (-0.56, 0.25, 0.44, 0.78, 0.74, 0.16, 0.38, 0.56),  # deep undercut inlet
        (-0.22, 0.25, 0.54, 0.82, 0.75, 0.13, 0.36, 0.57),  # widest shoulder
        ( 0.18, 0.24, 0.58, 0.81, 0.71, 0.12, 0.34, 0.54),  # mid-pod downwash
        ( 0.60, 0.22, 0.52, 0.72, 0.60, 0.12, 0.30, 0.46),  # waterslide ramp down
        ( 1.02, 0.18, 0.40, 0.54, 0.44, 0.12, 0.26, 0.38),  # Coke-bottle tuck-in
        ( 1.42, 0.14, 0.26, 0.34, 0.28, 0.14, 0.25, 0.34),  # cooling louver exit
    ]
    sp_rings = []
    for (y, xi, xob, xom, xot, zb, zm, zt) in sp_stations:
        ring = [
            (xi,  y, zb),
            (xob, y, zb + 0.01),
            (xom, y, zm),
            (xot, y, zt - 0.03),
            ((xi + xot) * 0.52, y, zt),
            (xi,  y, zt - 0.02),
        ]
        sp_rings.append(ring)
    sp_obj = add_loft("Sidepod", sp_rings, mat=m_paint, cap_start=True, cap_end=True, subsurf=1)
    mirror_obj(sp_obj, axis_x=True)

    # Dark carbon radiator intake cavity inset at front of sidepod
    rad_rings = [
        [(0.31, -0.71, 0.28), (0.64, -0.71, 0.31), (0.67, -0.71, 0.48), (0.31, -0.71, 0.48)],
        [(0.30, -0.48, 0.26), (0.58, -0.48, 0.29), (0.60, -0.48, 0.46), (0.30, -0.48, 0.46)],
    ]
    rad_obj = add_loft("SidepodInlet", rad_rings, mat=m_carbon, cap_start=False, cap_end=True, subsurf=0)
    mirror_obj(rad_obj, axis_x=True)

    # Sidepod dynamic accent racing slash hugging outer flank
    slash_rings = []
    for (y, _xi, _xob, xom, xot, _zb, zm, zt) in sp_stations[1:6]:
        xm = (xom + xot) * 0.5 + 0.015
        z_lo = zm + (zt - zm) * 0.15
        z_hi = zm + (zt - zm) * 0.52
        slash_rings.append([
            (xm - 0.02, y, z_lo),
            (xm + 0.012, y, z_lo + 0.01),
            (xm + 0.012, y, z_hi),
            (xm - 0.02, y, z_hi + 0.008),
        ])
    slash_obj = add_loft("SidepodAccentSlash", slash_rings, mat=m_accent, cap_start=True, cap_end=True, subsurf=1)
    mirror_obj(slash_obj, axis_x=True)

    # -----------------------------------------------------------------------
    # 1C. Full Venturi Carbon Underfloor, Floor Edge Wings & Bargeboards
    # -----------------------------------------------------------------------
    floor_stations = [
        (-1.12, 0.20, 0.075, 0.120),
        (-0.82, 0.72, 0.072, 0.125),
        (-0.55, 0.86, 0.068, 0.122),
        ( 0.25, 0.88, 0.068, 0.118),
        ( 0.92, 0.86, 0.070, 0.118),
        ( 1.12, 0.60, 0.075, 0.125),  # cutout ahead of rear tyres (rear tyre at y=+1.50, r=0.35)
        ( 1.68, 0.56, 0.085, 0.135),  # narrow plank between rear tyres
        ( 2.15, 0.56, 0.135, 0.220),  # rear Venturi diffuser ramp upsweep
    ]
    floor_rings = []
    for (y, hw, zb, zt) in floor_stations:
        floor_rings.append([
            (-hw, y, zb), (hw, y, zb), (hw * 0.98, y, zt), (-hw * 0.98, y, zt),
        ])
    add_loft("VenturiFloor", floor_rings, mat=m_carbon, cap_start=True, cap_end=True, subsurf=0)

    # Sculpted floor-edge winglet fence & bargeboard strakes (mirrored)
    edge_wing = add_slab_profile(
        "FloorEdgeWing",
        [(-0.82, 0.08), (-0.75, 0.24), (-0.42, 0.20), (0.85, 0.14), (0.94, 0.08)],
        x_center=0.87, thickness=0.022, mat=m_carbon, mirror_x=True, bevel=0.004,
    )
    _ = edge_wing

    # Multi-strake Rear Venturi Diffuser
    for sx in (-0.48, -0.28, -0.10, 0.10, 0.28, 0.48):
        add_slab_profile(
            f"DiffuserStrake_{sx:.2f}",
            [(1.76, 0.085), (2.22, 0.105), (2.26, 0.30), (1.84, 0.24)],
            x_center=sx, thickness=0.016, mat=m_carbon, bevel=0.003,
        )

    # Rear Crash Box + Titanium Central Exhaust + FIA Rain Light
    add_tube("ExhaustPipe", [(0.0, 1.98, 0.365), (0.0, 2.26, 0.375)], [0.056, 0.062], mat=m_chrome, segs=16, cap=False)
    add_box("FIARainLight", (0.048, 0.038, 0.115), (0.0, 2.24, 0.265), mat=m_brakelight, bevel=0.006)

    # -----------------------------------------------------------------------
    # 1D. Multi-Element Sculpted Front Wing (4 Cascading Airfoil Elements)
    # -----------------------------------------------------------------------
    # Mainplane sweeps subtly back toward tips with gull-wing dip
    fw_main = [
        (-0.97, -2.26, 0.105, 0.24, 0.032, 0.016,  5.0),
        (-0.55, -2.38, 0.095, 0.29, 0.036, 0.018,  4.0),
        ( 0.00, -2.47, 0.115, 0.30, 0.038, 0.014,  2.0),
        ( 0.55, -2.38, 0.095, 0.29, 0.036, 0.018,  4.0),
        ( 0.97, -2.26, 0.105, 0.24, 0.032, 0.016,  5.0),
    ]
    add_airfoil_wing("FrontWingMain", fw_main, mat=m_carbon, subsurf=1)

    # Cascading flaps 2 & 3 (left & right of nosecone)
    for side in (-1.0, 1.0):
        flap2 = [
            (side * 0.10, -2.24, 0.150, 0.17, 0.024, 0.016, 15.0),
            (side * 0.52, -2.18, 0.155, 0.19, 0.026, 0.018, 19.0),
            (side * 0.95, -2.10, 0.165, 0.16, 0.022, 0.015, 22.0),
        ]
        if side < 0:
            flap2.reverse()
        add_airfoil_wing(f"FrontWingFlap2_{'L' if side > 0 else 'R'}", flap2, mat=m_paint, subsurf=1)

        flap3 = [
            (side * 0.13, -2.10, 0.210, 0.15, 0.020, 0.015, 24.0),
            (side * 0.52, -2.04, 0.232, 0.17, 0.022, 0.016, 28.0),
            (side * 0.94, -1.98, 0.242, 0.14, 0.019, 0.014, 30.0),
        ]
        if side < 0:
            flap3.reverse()
        add_airfoil_wing(f"FrontWingFlap3_{'L' if side > 0 else 'R'}", flap3, mat=m_accent, subsurf=1)

    # Curved Sculpted Front Wing Endplates + Outer Diveplanes (mirrored)
    add_slab_profile(
        "FrontWingEndplate",
        [(-2.30, 0.095), (-2.18, 0.345), (-1.90, 0.370), (-1.86, 0.115), (-2.12, 0.088)],
        x_center=0.975, thickness=0.024, mat=m_paint, mirror_x=True, bevel=0.005,
    )
    add_box("FrontWingDiveplane", (0.055, 0.28, 0.018), (1.005, -2.06, 0.23), mat=m_accent,
            rot=(math.radians(14), math.radians(-12), math.radians(6)), bevel=0.004)
    # Mirror diveplane manually to match angles
    dp_r = add_box("FrontWingDiveplaneR", (0.055, 0.28, 0.018), (-1.005, -2.06, 0.23), mat=m_accent,
                   rot=(math.radians(14), math.radians(12), math.radians(-6)), bevel=0.004)
    _ = dp_r

    # Twin Nose-to-Front-Wing Pylons
    add_slab_profile(
        "FrontWingPylon",
        [(-2.32, 0.12), (-2.04, 0.12), (-2.00, 0.23), (-2.26, 0.20)],
        x_center=0.075, thickness=0.022, mat=m_carbon, mirror_x=True, bevel=0.003,
    )

    # Slim LED Daytime Headlight Strips tucked along upper nose shoulder
    hl = add_box("HeadLightStrip", (0.045, 0.26, 0.016), (0.145, -1.78, 0.39), mat=m_headlight,
                 rot=(math.radians(15), math.radians(18), math.radians(-8)), bevel=0.003)
    mirror_obj(hl, axis_x=True)

    # -----------------------------------------------------------------------
    # 1E. Cockpit Tub, Titanium Halo, Steering Wheel, Mirrors, T-Cam & Helmet
    # -----------------------------------------------------------------------
    # Dark cockpit interior recess liner
    add_box("CockpitRecess", (0.44, 0.72, 0.18), (0.0, -0.22, 0.56), mat=m_carbon, bevel=0.03)
    # F1 carbon steering wheel
    add_box("SteeringWheel", (0.25, 0.035, 0.13), (0.0, -0.44, 0.625), mat=m_carbon,
            rot=(math.radians(-18), 0, 0), bevel=0.008)
    add_box("SteeringLights", (0.14, 0.015, 0.018), (0.0, -0.422, 0.675), mat=m_accent,
            rot=(math.radians(-18), 0, 0), bevel=0.003)

    # Sculpted Driver Helmet (subsurf sphere stretched into modern aero helmet silhouette)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=0.142)
    for v in bm.verts:
        v.co.y *= 1.18  # longer front-to-back
        v.co.z *= 0.96
        if v.co.y > 0.04 and v.co.z > 0.0:
            v.co.y += 0.04 * (v.co.z / 0.14)  # rear helmet aero spoiler ducktail
        if v.co.z < -0.05:
            v.co.x *= 0.88
    hmesh = bpy.data.meshes.new("DriverHelmet")
    bm.to_mesh(hmesh)
    bm.free()
    helmet = link_obj(hmesh, "DriverHelmet", mat=m_helmet, smooth=True, subsurf=1)
    helmet.location = Vector((0.0, -0.03, 0.695))

    # Wraparound Iridescent Helmet Visor
    visor_rings = []
    for z_v, r_v in [(0.675, 0.148), (0.715, 0.149), (0.742, 0.142)]:
        ring = []
        for k in range(11):
            a = math.radians(-78.0 + 156.0 * k / 10.0)
            ring.append((math.sin(a) * r_v, -0.03 - math.cos(a) * r_v * 1.16, z_v))
        visor_rings.append(ring)
    add_loft("DriverVisor", visor_rings, mat=m_visor, cap_start=False, cap_end=False, closed_loop=False, subsurf=1)

    # Titanium Cockpit Halo — smooth horseshoe hoop + central frontal A-pillar
    halo_hoop_pts = [
        ( 0.255,  0.22, 0.67),
        ( 0.268,  0.02, 0.775),
        ( 0.245, -0.22, 0.815),
        ( 0.165, -0.44, 0.810),
        ( 0.000, -0.53, 0.798),
        (-0.165, -0.44, 0.810),
        (-0.245, -0.22, 0.815),
        (-0.268,  0.02, 0.775),
        (-0.255,  0.22, 0.67),
    ]
    add_tube("HaloHoop", halo_hoop_pts, (0.026, 0.022), mat=m_carbon, segs=12, cap=True, subsurf=1)
    # Accent crown highlight strip on Halo hoop
    halo_acc_pts = [(x, y, z + 0.017) for (x, y, z) in halo_hoop_pts[1:-1]]
    add_tube("HaloAccent", halo_acc_pts, (0.015, 0.008), mat=m_accent, segs=8, cap=True, subsurf=1)
    # Central Halo A-pillar descending cleanly into forward monocoque
    halo_pillar_pts = [
        (0.0, -0.53, 0.795),
        (0.0, -0.60, 0.715),
        (0.0, -0.68, 0.605),
    ]
    add_tube("HaloPillar", halo_pillar_pts, [(0.024, 0.028), (0.022, 0.032), (0.026, 0.038)], mat=m_carbon, segs=12)

    # Overhead Broadcast T-Cam atop the airbox
    add_box("TCamStalk", (0.024, 0.065, 0.105), (0.0, 0.30, 1.035), mat=m_carbon, bevel=0.004)
    add_box("TCamBar", (0.28, 0.062, 0.032), (0.0, 0.30, 1.088), mat=m_accent, bevel=0.006)
    tcam_lens = add_box("TCamLens", (0.035, 0.022, 0.024), (0.125, 0.268, 1.088), mat=m_chrome, bevel=0.003)
    mirror_obj(tcam_lens, axis_x=True)

    # Sculpted Wing Mirrors on Dual Aero Stalks (mirrored)
    mirror_pod = add_box("MirrorPod", (0.145, 0.095, 0.056), (0.61, -0.52, 0.645), mat=m_paint,
                         rot=(0, math.radians(-5), math.radians(-10)), bevel=0.015, subsurf=1)
    mirror_obj(mirror_pod, axis_x=True)
    m_stalk = add_tube("MirrorStalk", [(0.30, -0.52, 0.56), (0.46, -0.52, 0.61), (0.56, -0.52, 0.635)],
                       (0.010, 0.016), mat=m_carbon, segs=8)
    mirror_obj(m_stalk, axis_x=True)

    # Nose Pitot Sensor Mast
    add_tube("PitotMast", [(0.0, -1.62, 0.455), (0.0, -1.64, 0.565), (0.0, -1.73, 0.565)],
             0.006, mat=m_chrome, segs=8)

    # -----------------------------------------------------------------------
    # 1F. Double-Decker Swan-Neck Rear Wing & Lower Beam Wing
    # -----------------------------------------------------------------------
    # Spoon-cambered rear mainplane (dips gently in center for high downforce)
    rw_main = [
        (-0.57, 1.98, 0.805, 0.31, 0.042, 0.030, 16.0),
        (-0.26, 1.96, 0.775, 0.33, 0.045, 0.034, 18.0),
        ( 0.00, 1.95, 0.768, 0.34, 0.046, 0.036, 18.0),
        ( 0.26, 1.96, 0.775, 0.33, 0.045, 0.034, 18.0),
        ( 0.57, 1.98, 0.805, 0.31, 0.042, 0.030, 16.0),
    ]
    add_airfoil_wing("RearWingMain", rw_main, mat=m_carbon, subsurf=1)

    # Upper DRS Flap (painted + bright accent leading lip)
    rw_drs = [
        (-0.565, 2.13, 0.905, 0.21, 0.026, 0.020, 32.0),
        ( 0.000, 2.11, 0.895, 0.22, 0.028, 0.022, 34.0),
        ( 0.565, 2.13, 0.905, 0.21, 0.026, 0.020, 32.0),
    ]
    add_airfoil_wing("RearWingDRS", rw_drs, mat=m_accent, subsurf=1)

    # Lower Beam Wing (behind gearbox, above diffuser)
    rw_beam = [
        (-0.54, 2.02, 0.44, 0.22, 0.026, 0.018, 22.0),
        ( 0.00, 2.04, 0.43, 0.24, 0.028, 0.020, 24.0),
        ( 0.54, 2.02, 0.44, 0.22, 0.026, 0.018, 22.0),
    ]
    add_airfoil_wing("RearBeamWing", rw_beam, mat=m_carbon, subsurf=1)

    # Sculpted Rear Wing Endplates (mirrored)
    add_slab_profile(
        "RearWingEndplate",
        [(1.90, 0.44), (1.92, 0.985), (2.28, 1.02), (2.34, 0.80), (2.28, 0.44)],
        x_center=0.58, thickness=0.024, mat=m_paint, mirror_x=True, bevel=0.005,
    )

    # Twin Swan-Neck Wing Pylons & Central DRS Actuator Pod
    add_slab_profile(
        "RearSwanPylon",
        [(1.68, 0.42), (1.88, 0.42), (1.96, 0.85), (2.06, 0.88), (2.05, 0.78), (1.86, 0.76)],
        x_center=0.11, thickness=0.020, mat=m_carbon, mirror_x=True, bevel=0.003,
    )
    add_box("DRSActuatorPod", (0.048, 0.20, 0.068), (0.0, 2.07, 0.885), mat=m_carbon, bevel=0.012)

    # -----------------------------------------------------------------------
    # 1G. Exposed Open-Wheel Double-Wishbone Suspension & Brake Duct Scoops
    # -----------------------------------------------------------------------
    # Front axle at y = -1.50, rear axle at y = +1.50; wheel inner face ~ |x| = 0.65, hub z = 0.35
    susp_tubes = [
        # Front upper & lower wishbone A-arms + pushrod
        ("SuspFU_F", [(0.19, -1.28, 0.46), (0.64, -1.50, 0.43)]),
        ("SuspFU_R", [(0.22, -1.68, 0.45), (0.64, -1.50, 0.43)]),
        ("SuspFL_F", [(0.16, -1.30, 0.24), (0.64, -1.50, 0.25)]),
        ("SuspFL_R", [(0.18, -1.68, 0.24), (0.64, -1.50, 0.25)]),
        ("SuspF_Push", [(0.21, -1.38, 0.50), (0.62, -1.50, 0.27)]),
        # Rear upper & lower wishbone A-arms + pullrod
        ("SuspRU_F", [(0.17, 1.24, 0.44), (0.64, 1.50, 0.43)]),
        ("SuspRU_R", [(0.13, 1.72, 0.43), (0.64, 1.50, 0.43)]),
        ("SuspRL_F", [(0.16, 1.26, 0.22), (0.64, 1.50, 0.24)]),
        ("SuspRL_R", [(0.12, 1.74, 0.23), (0.64, 1.50, 0.24)]),
        ("SuspR_Pull", [(0.16, 1.32, 0.24), (0.62, 1.50, 0.42)]),
    ]
    for sname, pts in susp_tubes:
        t = add_tube(sname, pts, (0.016, 0.010), mat=m_carbon, segs=8)
        mirror_obj(t, axis_x=True)

    # Front & Rear Inner Brake-Duct Scoops + Wheel-Wake Deflectors (mirrored)
    f_duct = add_box("FrontBrakeDuct", (0.065, 0.22, 0.26), (0.62, -1.50, 0.35), mat=m_carbon, bevel=0.012)
    mirror_obj(f_duct, axis_x=True)
    r_duct = add_box("RearBrakeDuct", (0.065, 0.24, 0.26), (0.62, 1.50, 0.35), mat=m_carbon, bevel=0.012)
    mirror_obj(r_duct, axis_x=True)
    # Front aero wheel-over-tyre brow deflector (iconic 2024+ F1 wheel wake winglet)
    brow_pts = [
        (0.65, -1.62, 0.54),
        (0.67, -1.50, 0.69),
        (0.66, -1.30, 0.72),
        (0.62, -1.16, 0.62),
    ]
    brow = add_tube("FrontWheelDeflector", brow_pts, (0.014, 0.042), mat=m_carbon, segs=8, subsurf=1)
    mirror_obj(brow, axis_x=True)

    # Render preview (with temporary visual wheel stand-ins only during preview!)
    if PREVIEW_DIR:
        tmp_wheels = []
        m_tyre = make_mat("_TmpTyre", (0.06, 0.06, 0.07), roughness=0.78)
        for wy in (-1.50, 1.50):
            for wx in (-0.82, 0.82):
                bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.35, depth=0.32, location=(wx, wy, 0.35),
                                                    rotation=(0, math.pi / 2, 0))
                wobj = bpy.context.active_object
                wobj.data.materials.append(m_tyre)
                tmp_wheels.append(wobj)
        render_preview("f1_chassis_3q.png", (3.6, -4.4, 1.65), (0.0, 0.0, 0.48), lens=46)
        render_preview("f1_chassis_rear.png", (-3.2, 4.1, 1.55), (0.0, 0.2, 0.50), lens=48)
        for w in tmp_wheels:
            bpy.data.objects.remove(w, do_unlink=True)

    export_glb(os.path.join(OUT_DIR, "f1_chassis.glb"))


# ===========================================================================
# 2. DRIFTWING GP CHAMPIONSHIP TROPHY (public/models/trophy.glb)
# ===========================================================================
# Height ~ 1.05 m, base at z=0, centered at x=y=0

def build_trophy():
    print("\nBuilding Driftwing GP Championship Trophy in Blender 5.3.0...")
    reset_scene()

    m_gold = make_mat("Trophy_GoldMirror", (0.96, 0.75, 0.26), metallic=1.0, roughness=0.14, coat=0.4, coat_rough=0.05)
    m_gold_satin = make_mat("Trophy_GoldSatin", (0.88, 0.66, 0.22), metallic=1.0, roughness=0.30)
    m_marble = make_mat("Trophy_EmeraldMarble", (0.035, 0.14, 0.10), metallic=0.02, roughness=0.14, coat=0.85, coat_rough=0.06)
    m_bronze = make_mat("Trophy_DarkBronze", (0.24, 0.17, 0.08), metallic=0.92, roughness=0.28)

    # -----------------------------------------------------------------------
    # 2A. Stepped Octagonal Dark-Emerald Marble Plinth + Gold Trim Rings
    # -----------------------------------------------------------------------
    def add_oct_tier(name, r_bot, r_top, z0, z1, mat, bevel=0.008):
        segs = 8
        rings = []
        for (r, z) in [(r_bot, z0), (r_top, z1)]:
            rings.append([
                (r * math.cos(2 * math.pi * (k + 0.5) / segs),
                 r * math.sin(2 * math.pi * (k + 0.5) / segs), z)
                for k in range(segs)
            ])
        obj = add_loft(name, rings, mat=mat, cap_start=True, cap_end=True, smooth=False)
        mod = obj.modifiers.new("Bevel", type='BEVEL')
        mod.width = bevel
        mod.segments = 3
        return obj

    add_oct_tier("PlinthLower", 0.305, 0.295, 0.000, 0.135, m_marble, bevel=0.010)
    add_oct_tier("PlinthTrim1", 0.268, 0.262, 0.135, 0.155, m_gold_satin, bevel=0.004)
    add_oct_tier("PlinthUpper", 0.240, 0.220, 0.155, 0.255, m_marble, bevel=0.009)
    add_oct_tier("PlinthTrim2", 0.195, 0.180, 0.255, 0.275, m_gold, bevel=0.004)

    # Front Curved Engraved Gold Nameplate on Lower Plinth (-Y faces Three.js +Z camera)
    add_box("Nameplate", (0.20, 0.016, 0.068), (0.0, -0.282, 0.068), mat=m_gold_satin, bevel=0.004)
    add_box("NameplateFrame", (0.214, 0.010, 0.078), (0.0, -0.278, 0.068), mat=m_bronze, bevel=0.003)

    # -----------------------------------------------------------------------
    # 2B. Fluted Hourglass Stem & Deep Flared Chalice Cup (Turned Lathe)
    # -----------------------------------------------------------------------
    # Profile: (radius, z, twist_flute_amp)
    cup_profile = [
        (0.165, 0.275, 0.000),
        (0.155, 0.295, 0.000),
        (0.088, 0.335, 0.004),
        (0.056, 0.390, 0.007),
        (0.048, 0.455, 0.008),  # narrow fluted waist
        (0.068, 0.515, 0.006),  # collar swell
        (0.055, 0.548, 0.003),
        (0.112, 0.605, 0.004),  # lower bowl flare
        (0.188, 0.685, 0.003),
        (0.238, 0.790, 0.000),
        (0.258, 0.905, 0.000),
        (0.274, 0.960, 0.000),  # rolled outer lip
        (0.264, 0.978, 0.000),
        (0.246, 0.965, 0.000),  # inner lip descent
        (0.228, 0.855, 0.000),
        (0.175, 0.725, 0.000),
        (0.095, 0.640, 0.000),
        (0.006, 0.620, 0.000),
    ]
    n_rad = 48
    cup_rings = []
    for (r, z, flute) in cup_profile:
        twist = (z - 0.30) * 3.2
        ring = []
        for k in range(n_rad):
            a = 2.0 * math.pi * k / n_rad
            rr = r + flute * math.cos(12.0 * a + twist)
            ring.append((rr * math.cos(a), rr * math.sin(a), z))
        cup_rings.append(ring)
    add_loft("ChaliceCup", cup_rings, mat=m_gold, cap_start=True, cap_end=True, subsurf=1)

    # Satin gold laurel collar & equatorial band around cup
    for bname, r_maj, r_min, z_pos, mat in [
        ("StemCollar", 0.072, 0.014, 0.515, m_gold_satin),
        ("CupBandLow", 0.226, 0.010, 0.765, m_gold_satin),
        ("CupBandHigh", 0.260, 0.009, 0.925, m_gold_satin),
    ]:
        bpy.ops.mesh.primitive_torus_add(
            major_segments=48, minor_segments=14,
            major_radius=r_maj, minor_radius=r_min,
            location=(0.0, 0.0, z_pos),
        )
        t = bpy.context.active_object
        t.name = bname
        t.data.materials.append(mat)
        for p in t.data.polygons:
            p.use_smooth = True

    # -----------------------------------------------------------------------
    # 2C. Twin Sculpted Multi-Feather Aerodynamic Driftwing Handles
    # -----------------------------------------------------------------------
    # 4 sweeping overlapping airfoil feather blades per side, mirrored across X=0
    feathers = [
        # (z_root, x_tip, z_tip, chord_root, chord_tip, y_sweep)
        (0.75, 0.56, 1.03, 0.068, 0.022, 0.045),
        (0.71, 0.50, 0.94, 0.062, 0.020, 0.032),
        (0.67, 0.43, 0.85, 0.056, 0.018, 0.020),
        (0.63, 0.36, 0.76, 0.048, 0.016, 0.010),
    ]
    for idx, (zr, xt, zt, cr, ct, ysw) in enumerate(feathers):
        f_rings = []
        steps = 7
        for s in range(steps):
            t = s / (steps - 1)
            # graceful upward wing sweep curve
            x = 0.21 + (xt - 0.21) * t
            z = zr + (zt - zr) * (t ** 1.35)
            y = ysw * (t ** 1.6)
            c = cr * (1.0 - t) + ct * t
            th = (0.018 * (1.0 - 0.65 * t))
            # diamond/airfoil cross-section in Y-Z plane
            f_rings.append([
                (x, y - c * 0.55, z),
                (x, y - c * 0.12, z + th),
                (x, y + c * 0.45, z + th * 0.25),
                (x, y + c * 0.45, z - th * 0.35),
                (x, y - c * 0.12, z - th * 0.75),
            ])
        f_obj = add_loft(f"WingFeather_{idx}", f_rings, mat=m_gold if idx % 2 == 0 else m_gold_satin,
                         cap_start=True, cap_end=True, subsurf=1)
        mirror_obj(f_obj, axis_x=True)

    # Sculpted wing root collar connecting feathers cleanly into the chalice wall
    root_pts = [
        (0.215, 0.0, 0.61),
        (0.242, 0.0, 0.69),
        (0.258, 0.0, 0.77),
        (0.248, 0.0, 0.81),
    ]
    w_root = add_tube("WingRootMount", root_pts, (0.028, 0.036), mat=m_gold, segs=12, subsurf=1)
    mirror_obj(w_root, axis_x=True)

    if PREVIEW_DIR:
        render_preview("trophy_3q.png", (0.85, -1.65, 0.85), (0.0, 0.0, 0.52), lens=55, bg=(0.03, 0.04, 0.05))

    export_glb(os.path.join(OUT_DIR, "trophy.glb"))


# ===========================================================================
# 3. GARAGE SHOWROOM TURNTABLE PLINTH (public/models/turntable.glb)
# ===========================================================================
# Top deck flush at z = -0.004 (so car wheels at y=0 sit seamlessly on it),
# outer beveled rim collar & recessed amber LED ring.

def build_turntable():
    print("\nBuilding Garage Showroom Turntable in Blender 5.3.0...")
    reset_scene()

    m_slate = make_mat("Turntable_Slate", (0.055, 0.06, 0.072), metallic=0.32, roughness=0.28, coat=0.55, coat_rough=0.15)
    m_steel = make_mat("Turntable_Steel", (0.34, 0.36, 0.40), metallic=0.92, roughness=0.22)
    m_led = make_mat("Turntable_LED", (1.0, 0.72, 0.14), roughness=0.12,
                     emission=(1.0, 0.68, 0.12), emission_strength=4.2)

    # 64-segment circular beveled turntable deck
    segs = 64
    profile = [
        (3.40, -0.14),
        (3.36, -0.04),
        (3.22,  0.022),  # chamfered outer lip
        (3.04,  0.022),
        (2.99, -0.010),  # recessed LED trough outer wall
        (2.91, -0.010),  # recessed LED trough inner wall
        (2.87, -0.003),  # main flat car deck (flush under wheels at y=0)
        (0.05, -0.003),
    ]
    rings = []
    for (r, z) in profile:
        rings.append([(r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), z) for k in range(segs)])
    add_loft("TurntableDeck", rings, mat=m_slate, cap_start=False, cap_end=True, smooth=True)

    # Outer brushed-steel bevel trim ring
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64, minor_segments=12,
        major_radius=3.13, minor_radius=0.024,
        location=(0.0, 0.0, 0.018),
    )
    trim = bpy.context.active_object
    trim.name = "TurntableSteelRim"
    trim.scale = (1.0, 1.0, 0.45)
    trim.data.materials.append(m_steel)
    for p in trim.data.polygons:
        p.use_smooth = True

    # Glowing recessed amber LED halo ring
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64, minor_segments=10,
        major_radius=2.95, minor_radius=0.026,
        location=(0.0, 0.0, -0.002),
    )
    led = bpy.context.active_object
    led.name = "TurntableLEDRing"
    led.scale = (1.0, 1.0, 0.35)
    led.data.materials.append(m_led)
    for p in led.data.polygons:
        p.use_smooth = True

    # 8 subtle recessed radial steel index markers around the deck perimeter
    for k in range(8):
        a = 2.0 * math.pi * k / 8.0
        r_mid = 2.52
        add_box(f"DeckIndex_{k}", (0.48, 0.045, 0.008),
                (math.cos(a) * r_mid, math.sin(a) * r_mid, -0.002),
                mat=m_steel, rot=(0.0, 0.0, a), bevel=0.002)

    if PREVIEW_DIR:
        render_preview("turntable_3q.png", (4.8, -5.2, 2.3), (0.0, 0.0, 0.0), lens=42)

    export_glb(os.path.join(OUT_DIR, "turntable.glb"))


# ===========================================================================
# Main Entry
# ===========================================================================

def main():
    build_f1_chassis()
    build_trophy()
    build_turntable()

    # Update public/models/index.json so Three.js loads all baked Blender GLBs
    index_path = os.path.join(OUT_DIR, "index.json")
    data = {}
    if os.path.exists(index_path):
        try:
            with open(index_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = {}
    data["f1_chassis"] = "models/f1_chassis.glb"
    data["trophy"] = "models/trophy.glb"
    data["turntable"] = "models/turntable.glb"
    with open(index_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
        f.write("\n")
    print(f"\nUpdated {os.path.relpath(index_path, REPO_ROOT)}: {data}")


if __name__ == "__main__":
    main()
