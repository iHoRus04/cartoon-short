# -*- coding: utf-8 -*-
"""Hero props tap sir_alex_dna.
Chay: blender --background --factory-startup --python sir_alex_dna_props.py
Blender Z-up, mat truoc -Y -> glTF/Three.js Y-up, mat truoc +Z. Don vi: met."""
import bpy, bmesh, os, json, math, struct
from mathutils import Vector

assert bpy.app.background, "Chi chay o che do --background (script xoa scene)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")
EP, COMMON = os.path.join(ASSETS, "sir_alex_dna"), os.path.join(ASSETS, "common")
BLEND = os.path.join(ROOT, "blender", "sir_alex_dna_props.blend")
MANIFEST = os.path.join(EP, "manifest.json")
TARGETS = {"fergie_time_clock": EP, "league_table_board": COMMON}
if not os.path.exists(MANIFEST):   # khong ghi de file khong do script nay tao
    for n, d in TARGETS.items():
        assert not os.path.exists(os.path.join(d, n + ".glb")), "da ton tai: " + n
os.makedirs(EP, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene

def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def mat(name, hexc, rough=0.7, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    col = [lin(int(hexc[i:i+2], 16) / 255) for i in (1, 3, 5)] + [1.0]
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = col
        b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = col
    return m

STEEL = mat("M_steel_light", "#b4bfcb", 0.55, 0.3); STEEL_DK = mat("M_steel_blue", "#7d8a9d", 0.6, 0.25)
GOLD = mat("M_gold", "#e6b94e", 0.55, 0.3); NAVY = mat("M_bezel_navy", "#2e3d5c", 0.7)
OAK = mat("M_oak_light", "#dcae73", 0.65); OAK_DK = mat("M_oak", "#b98a57", 0.7)
CLOCK_SCR = mat("M_clock_screen", "#1f2b45", 0.6); TABLE_SCR = mat("M_table_screen", "#24324f", 0.6)
LAMP_A = mat("M_lamp_a", "#ffd873", 0.55, 0.0, 0.8); LAMP_B = mat("M_lamp_b", "#ffe9ae", 0.55, 0.0, 0.8)

def link(o): scene.collection.objects.link(o); return o

def outline(w, h, r, cz, seg=6):
    pts = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((sx * (w / 2 - r) + r * math.cos(a), cz + sz * (h / 2 - r) + r * math.sin(a)))
    return pts

class Part:
    """mot node glTF; hinh hoc ve trong toa do cua asset, origin = pivot"""
    def __init__(s, name, parent=None, pivot=(0, 0, 0)):
        s.name, s.parent, s.pivot = name, parent, Vector(pivot)
        s.bm, s.mats = bmesh.new(), []
    def add(s, t, m, bev=0.0):
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        if bev:
            rim = [e for e in t.edges if len(e.link_faces) == 2 and e.calc_face_angle() > 1.0]
            bmesh.ops.bevel(t, geom=rim, offset=bev, segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)
        if m not in s.mats: s.mats.append(m)
        for f in t.faces: f.material_index = s.mats.index(m)
        me = bpy.data.meshes.new("t"); t.to_mesh(me); t.free()
        s.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def plate(s, pts, y0, y1, m, bev=0.012):
        t = bmesh.new()
        f = [t.verts.new((x, y0, z)) for x, z in pts]; k = [t.verts.new((x, y1, z)) for x, z in pts]
        t.faces.new(f); t.faces.new(k[::-1])
        for i in range(len(pts)):
            j = (i + 1) % len(pts); t.faces.new((f[i], k[i], k[j], f[j]))
        s.add(t, m, bev)
    def ring(s, outer, inner, y0, y1, m, bev=0.012):
        t = bmesh.new()
        L = [[t.verts.new((x, y, z)) for x, z in pts] for pts, y in ((outer, y0), (inner, y0), (inner, y1), (outer, y1))]
        n = len(outer)
        for a in range(4):
            A, B = L[a], L[(a + 1) % 4]
            for i in range(n):
                j = (i + 1) % n; t.faces.new((A[i], A[j], B[j], B[i]))
        s.add(t, m, bev)
    def box(s, size, c, m, bev=0.012):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1)
        bmesh.ops.scale(t, vec=size, verts=t.verts); bmesh.ops.translate(t, vec=c, verts=t.verts)
        s.add(t, m, bev)
    def dome(s, c, r, ry, m):
        t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=12, v_segments=8, radius=r)
        bmesh.ops.scale(t, vec=(1, ry / r, 1), verts=t.verts); bmesh.ops.translate(t, vec=c, verts=t.verts)
        s.add(t, m)
    def make(s):
        bmesh.ops.translate(s.bm, vec=-s.pivot, verts=s.bm.verts)
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
        o = link(bpy.data.objects.new(s.name, me))
        o.parent = s.parent; o.location = s.pivot
        return o

def empty(name): return link(bpy.data.objects.new(name, None))

def screen(name, parent, w, h, y, cz, m):
    """quad phang quay ve -Y, UV phu kin 0..1, dung voi CanvasTexture flipY=false"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="UVMap")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    me.materials.append(m)
    o = link(bpy.data.objects.new(name, me)); o.parent = parent; o.location = (0, y, cz)
    return o

def fergie_time_clock():
    root = empty("fergie_time_clock"); cz = 0.50
    b = Part("clock_body", root)
    for sx in (-0.72, 0.72): b.box((0.22, 0.20, 0.06), (sx, 0, 0.03), STEEL_DK, 0.016)
    b.plate(outline(2.16, 0.86, 0.11, cz), -0.03, 0.125, STEEL_DK, 0.025)
    b.ring(outline(2.20, 0.90, 0.13, cz), outline(1.92, 0.64, 0.06, cz), -0.10, -0.02, STEEL, 0.018)
    b.ring(outline(1.94, 0.66, 0.07, cz), outline(1.88, 0.60, 0.045, cz), -0.107, -0.05, GOLD, 0.006)
    b.plate(outline(1.92, 0.64, 0.06, cz), -0.055, -0.025, NAVY, 0.004)
    b.make()
    lamps = [(-1.02 + i * 2.04 / 14, cz + 0.39) for i in range(15)]        # tren
    lamps += [(1.035, cz + dz) for dz in (0.195, 0.0, -0.195)]             # phai
    lamps += [(1.02 - i * 2.04 / 14, cz - 0.39) for i in range(15)]        # duoi
    lamps += [(-1.035, cz + dz) for dz in (-0.195, 0.0, 0.195)]            # trai
    for k, (name, m) in enumerate((("rim_lights_a", LAMP_A), ("rim_lights_b", LAMP_B))):
        p = Part(name, root)
        for x, z in lamps[k::2]: p.dome((x, -0.101, z), 0.026, 0.024, m)
        p.make()
    screen("clock_screen", root, 1.84, 0.56, -0.058, cz, CLOCK_SCR)
    return root

def league_table_board():
    root = empty("league_table_board"); cz = 0.93
    b = Part("board_body", root)
    for sx in (-0.50, 0.50): b.box((0.20, 0.18, 0.07), (sx, 0, 0.035), STEEL_DK, 0.018)
    b.plate(outline(1.46, 1.70, 0.11, cz), -0.005, 0.075, OAK_DK, 0.022)
    b.ring(outline(1.50, 1.74, 0.12, cz), outline(1.32, 1.56, 0.05, cz), -0.082, 0.01, OAK, 0.020)
    b.ring(outline(1.34, 1.58, 0.06, cz), outline(1.28, 1.52, 0.035, cz), -0.09, -0.05, GOLD, 0.006)
    b.plate(outline(1.32, 1.56, 0.05, cz), -0.045, -0.002, NAVY, 0.004)
    b.box((0.90, 0.02, 0.07), (0, 0.080, 1.50), STEEL, 0.006)               # nep treo tuong
    for sx in (-0.69, 0.69):
        for sz in (-0.81, 0.81): b.dome((sx, -0.080, cz + sz), 0.018, 0.009, GOLD)
    b.make()
    screen("table_screen", root, 1.26, 1.50, -0.048, cz, TABLE_SCR)
    return root

def tree(o): return [o] + list(o.children_recursive)

def export(root, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in tree(root): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=True, export_animations=False, export_cameras=False, export_lights=False)

def read_glb(path):
    data = open(path, "rb").read()
    n = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + n]), data[20 + n + 8:]

def read_acc(g, blob, i):
    a = g["accessors"][i]; v = g["bufferViews"][a["bufferView"]]
    k = {"VEC2": 2, "VEC3": 3}[a["type"]]
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0); step = v.get("byteStride", 4 * k)
    return [struct.unpack_from("<%df" % k, blob, off + j * step) for j in range(a["count"])]

def check_screen(path, name):
    """mat truoc +Z va goc tren-trai cua man hinh = UV (0,0)"""
    g, blob = read_glb(path)
    node = next(n for n in g["nodes"] if n["name"] == name)
    at = g["meshes"][node["mesh"]]["primitives"][0]["attributes"]
    pos, nor, uv = (read_acc(g, blob, at[k]) for k in ("POSITION", "NORMAL", "TEXCOORD_0"))
    assert all(n[2] > 0.99 for n in nor), name + ": mat khong huong +Z"
    for p, t in zip(pos, uv):
        assert abs(t[0] - (p[0] > 0)) < 1e-4 and abs(t[1] - (p[1] < 0)) < 1e-4, name + ": UV nguoc"
    return [round(c, 4) for c in node.get("translation", [0, 0, 0])]

def measure(root):
    bpy.context.view_layer.update()
    pts, tris, nm = [], 0, {}
    for o in tree(root):
        if o.type != "MESH": continue
        pts += [o.matrix_world @ v.co for v in o.data.vertices]
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
        if not o.name.endswith("_screen"):
            bm = bmesh.new(); bm.from_mesh(o.data)
            c = sum(1 for e in bm.edges if not e.is_manifold); bm.free()
            if c: nm[o.name] = c
    mn = [min(p[i] for p in pts) for i in range(3)]; mx = [max(p[i] for p in pts) for i in range(3)]
    r = lambda v: [round(x, 3) + 0.0 for x in v]
    return {"size_xyz_three": r((mx[0]-mn[0], mx[2]-mn[2], mx[1]-mn[1])),
            "bbox_min_three": r((mn[0], mn[2], -mx[1])), "bbox_max_three": r((mx[0], mx[2], -mn[1])),
            "triangles": tris, "non_manifold_edges": nm}

INFO = {
    "fergie_time_clock": ("clock_screen", [1.84, 0.56], [920, 280], ["rim_lights_a", "rim_lights_b"],
        "Canvas 920x280 cho \"90+3' \u2022 FERGIE TIME\". Nhap nhay den: doi emissiveIntensity xen ke rim_lights_a / rim_lights_b."),
    "league_table_board": ("table_screen", [1.26, 1.50], [840, 1000], [],
        "Canvas 840x1000: cuon hang #22 -> #3 va the MU vs LEEDS. Dat san (y=0) hoac treo tuong (nep o lung)."),
}
assets = []
for root in (fergie_time_clock(), league_table_board()):
    name = root.name
    path = os.path.join(TARGETS[name], name + ".glb")
    stats = measure(root)
    export(root, path)
    node, size, canvas, moving, note = INFO[name]
    center = check_screen(path, node)
    rel = os.path.relpath(path, EP).replace("\\", "/")
    assets.append(dict(file=rel, bytes=os.path.getsize(path), **stats,
        origin="(0,0,0) bottom centre", front="+Z",
        nodes=[o.name for o in tree(root)], animatable_nodes=moving,
        text_surfaces=[{"node": node, "center": center, "normal": [0, 0, 1], "size_m": size, "canvas_px": canvas}],
        integration=note))
    assert os.path.getsize(path) < 2_000_000

json.dump({"axes": "three.js: X right, Y up, +Z front; metres", "character_height_assumed_m": 1.55,
    "canvas_texture": "flipY=false",
    "reused": [{"prop": "tactical_board_442", "file": "../common/payroll_ledger_board.glb",
        "text_surface": "text_surface_board", "surface_size_m": [1.08, 1.08], "hide_nodes": ["ledger_body"],
        "note": "Bang dung 1.2 x 1.75 m, chan thang. Ve so do 4-4-2 + mui ten len text_surface_board."}],
    "assets": assets}, open(MANIFEST, "w", encoding="utf-8"), indent=1, ensure_ascii=False)

# .blend: xep hai mon canh nhau cho de mo xem (sau khi da xuat)
bpy.data.objects["league_table_board"].location.x = 2.3
bpy.ops.wm.save_as_mainfile(filepath=BLEND)
if os.path.exists(BLEND + "1"): os.remove(BLEND + "1")
for a in assets: print("ASSET", json.dumps({k: a[k] for k in ("file", "bytes", "size_xyz_three", "triangles", "non_manifold_edges")}))
