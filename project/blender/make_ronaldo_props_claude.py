r"""
Low-poly props for a cartoon sports short (Blender 3.6+, background mode).

blender --background --factory-startup --python-exit-code 1 --python make_props.py -- --out "D:\reborn-cartoon-short\project\web\assets\united_v2"

Existing outputs are never replaced unless --overwrite is given (each is backed up first).
The manifest is props_manifest.json, so a project manifest.json is left untouched.
Front of every prop is Blender -Y, which is glTF +Z.
"""
import argparse
import json
import os
import random
import shutil
import sys
import time
from math import cos, sin, pi, tau, radians

import bmesh
import bpy
from mathutils import Vector

DEFAULT_OUT = r"D:\reborn-cartoon-short\project\web\assets\united_v2"
MAX_BYTES = 2 * 1024 * 1024
# Check this stat against your story: Klose's 16 World Cup goals record dates to 2014.
DEFAULT_SLAB_TEXT = "2022 \u2022 16 GOALS"

# key: (sRGB hex, metallic, roughness, emission strength)
PALETTE = {
    "gold": ("#C9A552", 0.30, 0.45, 0.0),
    "gold_deep": ("#8F6F2E", 0.30, 0.55, 0.0),
    "stone": ("#8B8D90", 0.0, 0.92, 0.0),
    "stone_dark": ("#3D414A", 0.0, 0.90, 0.0),
    "lettering": ("#E4CE8C", 0.15, 0.60, 0.0),
    "glow": ("#FFD977", 0.0, 0.50, 2.2),
    "net": ("#D8D5C8", 0.0, 0.80, 0.0),
}


# ---------------------------------------------------------------- helpers
def fresh_scene():
    # Resets only the in-memory background session; no files are touched.
    bpy.ops.wm.read_factory_settings(use_empty=True)


def linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def material(key):
    name = "mat_" + key
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    color, metallic, roughness, glow = PALETTE[key]
    rgba = [linear(int(color[i:i + 2], 16) / 255) for i in (1, 3, 5)] + [1.0]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if glow:
        socket = "Emission Color" if "Emission Color" in bsdf.inputs else "Emission"
        bsdf.inputs[socket].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = glow
    return m


def link(name, data=None, parent=None, at=(0, 0, 0)):
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    ob.location = at
    return ob


def box_bm(size, center, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1,
                        profile=0.5, affect="EDGES")
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return bm


class Geo:
    """Collects faces in local coordinates, then builds one flat-shaded object."""

    def __init__(self):
        self.v, self.f, self.m = [], [], []

    def add(self, verts, faces, key):
        n = len(self.v)
        self.v.extend(Vector(p) for p in verts)
        self.f.extend([n + i for i in face] for face in faces)
        self.m.extend([key] * len(faces))

    def bm(self, bm, key, offset=(0, 0, 0)):
        bm.verts.index_update()
        self.add([v.co + Vector(offset) for v in bm.verts],
                 [[v.index for v in f.verts] for f in bm.faces], key)

    def box(self, size, center, key, bevel=0.0):
        bm = box_bm(size, center, bevel)
        self.bm(bm, key)
        bm.free()

    def lathe(self, profile, key, seg=10, at=(0, 0, 0), rot=0.0):
        x, y, z = at
        verts = [(x + r * cos(rot + tau * i / seg), y + r * sin(rot + tau * i / seg), z + h)
                 for r, h in profile for i in range(seg)]
        faces = [list(reversed(range(seg)))]
        for k in range(len(profile) - 1):
            a, b = k * seg, (k + 1) * seg
            faces += [[a + i, a + (i + 1) % seg, b + (i + 1) % seg, b + i] for i in range(seg)]
        faces.append([(len(profile) - 1) * seg + i for i in range(seg)])
        self.add(verts, faces, key)

    def rod(self, p0, p1, radius, key, seg=6):
        p0, p1 = Vector(p0), Vector(p1)
        d = (p1 - p0).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        ring = [(u * cos(tau * i / seg) + w * sin(tau * i / seg)) * radius for i in range(seg)]
        faces = [list(reversed(range(seg))), [seg + i for i in range(seg)]]
        faces += [[i, (i + 1) % seg, seg + (i + 1) % seg, seg + i] for i in range(seg)]
        self.add([p0 + q for q in ring] + [p1 + q for q in ring], faces, key)

    def ico(self, center, radius, key, subdivisions=1):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
        self.bm(bm, key, center)
        bm.free()

    def build(self, name, parent=None, at=(0, 0, 0)):
        mesh = bpy.data.meshes.new(name + "_mesh")
        mesh.from_pydata([tuple(v) for v in self.v], [], self.f)
        keys = list(dict.fromkeys(self.m))
        for key in keys:
            mesh.materials.append(material(key))
        for poly, key in zip(mesh.polygons, self.m):
            poly.material_index = keys.index(key)
            poly.use_smooth = False
        mesh.update()
        return link(name, mesh, parent, at)


# ---------------------------------------------------------------- trophy
def make_trophy(_args):
    """Original design, not a copy of any official trophy. One mesh for instancing."""
    g = Geo()
    g.lathe([(.30, 0), (.30, .07), (.245, .07), (.245, .14), (.19, .14), (.19, .20),
             (.075, .24), (.05, .40), (.085, .52), (.15, .60), (.15, .635), (.07, .65)],
            "gold", seg=10)
    for k in range(4):
        a = tau * k / 4 + pi / 4
        g.rod((.12 * cos(a), .12 * sin(a), .62), (.185 * cos(a), .185 * sin(a), .75),
              .018, "gold_deep", seg=4)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.17)
    bm.verts.index_update()
    for face in bm.faces:
        # Triangles around the 5-valent vertices read as football pentagons.
        key = "gold_deep" if any(len(v.link_faces) == 5 for v in face.verts) else "gold"
        verts = [v.co + Vector((0, 0, .80)) for v in face.verts]
        g.add(verts, [list(range(len(verts)))], key)
    bm.free()
    return g.build("world_cup_trophy"), {"intended_instances": 497}


# ---------------------------------------------------------------- balance scale
def make_scale(_args):
    pivot_z, arm, drop, radius = 6.6, 4.2, 4.0, 1.8
    root = link("giant_balance_scale")

    base = Geo()
    base.lathe([(2.2, 0), (2.2, .3), (1.75, .3), (1.75, .6), (1.25, .6), (1.25, .85)],
               "stone_dark", seg=12)
    base.lathe([(1.27, .85), (1.05, 1.0)], "gold", seg=12)
    base.lathe([(.6, .98), (.38, 2.0), (.24, 5.9), (.36, 6.1)], "stone", seg=8)
    for z in (2.0, 5.55):
        base.lathe([(.46, z), (.46, z + .16)], "gold", seg=8)
    for y in (-.36, .36):
        base.box((.5, .14, .95), (0, y, pivot_z - .1), "gold", .04)
    base.build("scale_base", root)

    pivot = link("scale_pivot", parent=root, at=(0, 0, pivot_z))
    beam = Geo()
    beam.box((2 * arm, .24, .28), (0, 0, 0), "gold", .05)
    beam.rod((0, -.52, 0), (0, .52, 0), .17, "gold_deep", seg=10)
    beam.lathe([(.18, .14), (.07, .7), (.15, .85), (.02, 1.05)], "gold", seg=8)
    for x in (-arm, arm):
        beam.ico((x, 0, 0), .22, "gold_deep", 2)
    beam.build("scale_beam", pivot)

    for side, sign, capacity in (("left", -1, 3), ("right", 1, 1)):
        g = Geo()
        g.rod((0, 0, 0), (0, 0, -.35), .08, "gold_deep")
        g.lathe([(radius * .55, -drop - .3), (radius, -drop), (radius, -drop + .15),
                 (radius - .12, -drop + .15), (radius - .18, -drop)], "gold", seg=20)
        for deg in (60, 120, 240, 300):
            a = radians(deg)
            g.rod((0, 0, -.3), ((radius - .06) * cos(a), (radius - .06) * sin(a), -drop + .15),
                  .035, "gold_deep", seg=5)
        pan = g.build(f"pan_{side}", pivot, (sign * arm, 0, 0))
        for i in range(capacity):
            x = (i - (capacity - 1) / 2) * 1.0
            link(f"pan_{side}_slot_{i + 1}", parent=pan, at=(x, 0, -drop))
    return root, {
        "animation": "Rotate scale_pivot about glTF Z; give pan_left and pan_right "
                     "the opposite Z rotation to keep them level.",
        "recommended_max_tilt_degrees": 15,
        "pan_standing_diameter": round(2 * (radius - .18), 3),
    }


# ---------------------------------------------------------------- shatter slab
def voronoi_cells(seeds, rect):
    cells = []
    for i, s in enumerate(seeds):
        poly = list(rect)
        for j, t in enumerate(seeds):
            if i == j:
                continue
            nx, nz = t[0] - s[0], t[1] - s[1]
            mx, mz = (s[0] + t[0]) / 2, (s[1] + t[1]) / 2
            out = []
            for a, b in zip(poly, poly[1:] + poly[:1]):
                da = (a[0] - mx) * nx + (a[1] - mz) * nz
                db = (b[0] - mx) * nx + (b[1] - mz) * nz
                if da <= 0:
                    out.append(a)
                if da * db < 0:
                    k = da / (da - db)
                    out.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
            poly = out
        cells.append(poly)
    return cells


def text_bm(body, max_width, max_height, depth):
    curve = bpy.data.curves.new("lettering", "FONT")
    curve.body = body
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    curve.size = 1.0
    curve.resolution_u = 2
    curve.extrude = depth / 2
    curve.offset = 0.008
    temp = link("temp_text", curve)
    mesh = bpy.data.meshes.new_from_object(
        temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bpy.data.objects.remove(temp)
    bpy.data.curves.remove(curve)
    bpy.data.meshes.remove(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    xs, ys = [v.co.x for v in bm.verts], [v.co.y for v in bm.verts]
    scale = min(max_width / (max(xs) - min(xs)), max_height / (max(ys) - min(ys)))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    for v in bm.verts:  # stand the text upright, facing -Y
        x, y, z = v.co
        v.co = ((x - cx) * scale, -z, (y - cy) * scale)
    return bm


def clip_to_cell(source, cell, rect):
    """Cut a mesh down to a convex cell in the XZ plane and cap the cuts."""
    bm = source.copy()
    xmin, zmin = rect[0]
    xmax, zmax = rect[2]
    for a, b in zip(cell, cell[1:] + cell[:1]):
        on_border = any(abs(a[axis] - edge) < 1e-6 and abs(b[axis] - edge) < 1e-6
                        for axis, edge in ((0, xmin), (0, xmax), (1, zmin), (1, zmax)))
        normal = Vector((b[1] - a[1], 0, a[0] - b[0]))
        if on_border or normal.length < 1e-6:
            continue
        bmesh.ops.bisect_plane(
            bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
            plane_co=(a[0], 0, a[1]), plane_no=normal.normalized(),
            clear_outer=True, dist=1e-6)
        boundary = [e for e in bm.edges if e.is_boundary]
        if boundary:
            bmesh.ops.holes_fill(bm, edges=boundary, sides=0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_slab(args):
    width, height, depth, relief = 6.4, 3.2, 0.7, 0.09
    rect = [(-width / 2, 0), (width / 2, 0), (width / 2, height), (-width / 2, height)]
    rng = random.Random(16)
    seeds = [(-width / 2 + (i + .5 + rng.uniform(-.3, .3)) * width / 5,
              (j + .5 + rng.uniform(-.3, .3)) * height / 3)
             for j in range(3) for i in range(5)]

    front = -depth / 2 - relief / 2 + .01
    slab = box_bm((width, depth, height), (0, 0, height / 2), .13)
    letters = text_bm(args.slab_text, width * .86, height * .30, relief)
    bmesh.ops.translate(letters, vec=(0, front, height / 2), verts=letters.verts)
    layers = [(slab, "stone"), (letters, "lettering")]
    for z in (height / 2 - .75, height / 2 + .75):
        layers.append((box_bm((width * .78, relief, .07), (0, front, z)), "gold_deep"))

    root = link("shatter_slab_2022")
    for n, cell in enumerate(voronoi_cells(seeds, rect)):
        cx = sum(p[0] for p in cell) / len(cell)
        cz = sum(p[1] for p in cell) / len(cell)
        g = Geo()
        for source, key in layers:
            piece = clip_to_cell(source, cell, rect)
            g.bm(piece, key, (-cx, 0, -cz))
            piece.free()
        g.build(f"shard_{n:02d}", root, (cx, 0, cz))
    for source, _ in layers:
        source.free()
    return root, {"lettering": args.slab_text, "shard_count": len(seeds),
                  "animation": "Shards start assembled; each pivots at its own centre."}


# ---------------------------------------------------------------- milestone tower
def make_tower(_args):
    root = link("milestone_tower_goal")
    rot = pi / 8  # puts a flat octagon face toward the front

    def shaft_radius(z):
        return 1.8 - .55 * (z - 1) / 7

    body = Geo()
    body.lathe([(3.25, 0), (3.25, .35), (2.65, .35), (2.65, .7), (2.15, .7), (2.15, 1.0)],
               "stone_dark", 8, rot=rot)
    body.lathe([(1.8, 1.0), (1.25, 8.0)], "stone_dark", 8, rot=rot)
    for z in (1.0, 4.9, 6.5):
        body.lathe([(shaft_radius(z) + .1, z), (shaft_radius(z + .18) + .1, z + .18)],
                   "gold", 8, rot=rot)
    for i in range(8):
        a = rot + tau * i / 8
        body.rod((1.8 * cos(a), 1.8 * sin(a), 1.0), (1.25 * cos(a), 1.25 * sin(a), 8.0),
                 .045, "gold_deep", seg=4)
    body.lathe([(1.35, 8.0), (2.0, 8.35), (2.0, 8.6)], "stone", 8, rot=rot)
    body.lathe([(2.07, 8.55), (2.07, 8.72)], "gold", 8, rot=rot)
    body.build("tower_body", root)

    platform = Geo()  # origin is on the standing surface
    platform.box((2.6, 1.55, .25), (0, .075, -.125), "stone", .06)
    platform.box((2.72, .12, .14), (0, -.69, -.07), "gold", .025)
    for x in (-1.3, 1.3):
        platform.box((.12, 1.5, .14), (x, .05, -.07), "gold", .025)
    for x in (-.9, .9):
        platform.rod((x, -.35, -.2), (x, .75, -1.2), .09, "gold_deep")
    deck = platform.build("messi_platform", root, (0, -2.25, 3.0))
    link("messi_anchor", parent=deck, at=(0, -.1, 0))

    half, top, back, low = 1.4, 1.5, .45, 1.1
    goal = Geo()
    for x in (-half, half):
        goal.rod((x, -back, 0), (x, -back, top), .09, "glow", seg=8)
    goal.rod((-half - .09, -back, top), (half + .09, -back, top), .09, "glow", seg=8)
    goal_ob = goal.build("goal_glow", root, (0, 0, 8.72))

    net = Geo()
    for i in range(9):
        x = -half + i * (2 * half / 8)
        net.rod((x, -back, top), (x, back, low), .014, "net", seg=3)
        net.rod((x, back, low), (x, back, 0), .014, "net", seg=3)
    for z in (.275, .55, .825, low):
        net.rod((-half, back, z), (half, back, z), .014, "net", seg=3)
    net.rod((-half, 0, (top + low) / 2), (half, 0, (top + low) / 2), .014, "net", seg=3)
    for x in (-half, half):
        for y in (-.15, .15):
            h = top + (low - top) * (y + back) / (2 * back)
            net.rod((x, y, 0), (x, y, h), .014, "net", seg=3)
        for z in (.37, .74):
            net.rod((x, -back, z), (x, back, z), .014, "net", seg=3)
    net.build("goal_net", goal_ob)
    return root, {"platform_standing_height": 3.0, "goal_deck_height": 8.72}


# ---------------------------------------------------------------- export and manifest
def describe(root, filename, extra):
    bpy.context.view_layer.update()
    objects = list(bpy.context.scene.objects)
    points = [o.matrix_world @ v.co for o in objects if o.type == "MESH" for v in o.data.vertices]
    lo = [min(p[i] for p in points) for i in range(3)]
    hi = [max(p[i] for p in points) for i in range(3)]
    size = [hi[i] - lo[i] for i in range(3)]
    info = {
        "file": filename,
        "root": root.name,
        "size_gltf_xyz": [round(size[0], 3), round(size[2], 3), round(size[1], 3)],
        "bounds_blender_z_up": {"min": [round(v, 3) for v in lo],
                                "max": [round(v, 3) for v in hi]},
        "triangles": sum(len(p.vertices) - 2 for o in objects if o.type == "MESH"
                         for p in o.data.polygons),
        "nodes": [{"name": o.name,
                   "parent": o.parent.name if o.parent else None,
                   "translation_gltf": [round(o.location.x, 3), round(o.location.z, 3),
                                        round(-o.location.y, 3)]}
                  for o in sorted(objects, key=lambda o: o.name)],
    }
    info.update(extra)
    return info


def export_glb(path):
    for ob in bpy.context.scene.objects:
        ob.select_set(True)
    wanted = dict(filepath=path, export_format="GLB", use_selection=True, export_yup=True,
                  export_animations=False, export_cameras=False, export_lights=False,
                  export_extras=True)
    known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    bpy.ops.export_scene.gltf(**{k: v for k, v in wanted.items() if k in known})


def main():
    if not bpy.app.background:
        raise RuntimeError("Run with --background so an open Blender session is never reset.")
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=DEFAULT_OUT)
    parser.add_argument("--overwrite", action="store_true")
    parser.add_argument("--slab-text", default=DEFAULT_SLAB_TEXT)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    builders = {
        "world_cup_trophy": make_trophy,
        "giant_balance_scale": make_scale,
        "shatter_slab_2022": make_slab,
        "milestone_tower_goal": make_tower,
    }
    out = os.path.abspath(args.out)
    manifest_path = os.path.join(out, "props_manifest.json")
    targets = [os.path.join(out, name + ".glb") for name in builders] + [manifest_path]
    existing = [p for p in targets if os.path.exists(p)]
    if existing and not args.overwrite:
        raise RuntimeError("Nothing written. These files exist (use --overwrite to back up "
                           "and replace):\n" + "\n".join(existing))
    os.makedirs(out, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    for path in existing:
        shutil.copy2(path, f"{path}.bak-{stamp}")

    manifest = {"units": "meters", "axes": "glTF Y up, front +Z",
                "origin": "bottom center", "props": {}}
    for name, builder in builders.items():
        fresh_scene()
        root, extra = builder(args)
        info = describe(root, name + ".glb", extra)
        path = os.path.join(out, info["file"])
        export_glb(path)
        info["bytes"] = os.path.getsize(path)
        if info["bytes"] >= MAX_BYTES:
            raise RuntimeError(f"{info['file']} is {info['bytes']} bytes, over the 2 MB limit.")
        manifest["props"][name] = info
        print(f"OK {info['file']}: {info['triangles']} tris, {info['bytes'] / 1024:.0f} KB")

    with open(manifest_path, "w", encoding="utf-8") as handle:
        json.dump(manifest, handle, indent=2, ensure_ascii=False)
    print("Manifest:", manifest_path)


if __name__ == "__main__":
    main()