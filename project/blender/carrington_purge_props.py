import bpy, bmesh, os, sys, json, math
from mathutils import Vector, Matrix

ROOT = r"D:\reborn-cartoon-short\project"
ASSETS = os.path.join(ROOT, "web", "assets")
EP = os.path.join(ASSETS, "carrington_purge")
COMMON = os.path.join(ASSETS, "common")
BLEND = os.path.join(ROOT, "blender", "carrington_purge_props.blend")
TMP = os.path.join(ROOT, "blender", "_tmp_preview")
MANIFEST = os.path.join(EP, "manifest.json")
TARGETS = {"relegation_stamp_desk": COMMON, "payroll_ledger_board": COMMON,
           "newspaper_glass_frame": EP, "stadium_jumbotron_board": COMMON}
# never overwrite a file that this script did not create
if not os.path.exists(MANIFEST):
    for n, d in TARGETS.items():
        assert not os.path.exists(os.path.join(d, n + ".glb")), "already exists: " + n
os.makedirs(EP, exist_ok=True); os.makedirs(COMMON, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene

def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def mat(name, hexc, rough=0.7, metal=0.0, alpha=1.0, emit=0.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    col = [lin(int(hexc[i:i+2], 16) / 255) for i in (1, 3, 5)] + [1.0]
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Alpha"].default_value = alpha
    if emit:
        b.inputs["Emission Color"].default_value = col
        b.inputs["Emission Strength"].default_value = emit
    if alpha < 1: m.surface_render_method = "BLENDED"
    m.diffuse_color = col[:3] + [alpha]
    return m

CREAM = mat("M_cream", "#f0e6d0"); PAPER = mat("M_paper", "#f7f0de", 0.85)
OAK = mat("M_oak", "#c99a62", 0.65); OAK_DK = mat("M_oak_dk", "#9a6c3d", 0.65)
ALU = mat("M_alu", "#b9c0c8", 0.55, 0.45); ALU_DK = mat("M_alu_dk", "#4a515c", 0.55, 0.4)
RED = mat("M_red", "#c92a2a", 0.6); RED_DK = mat("M_red_dk", "#8e1c1c", 0.8)
LINE = mat("M_line", "#b7ad98", 0.85); BRASS = mat("M_brass", "#c8a557", 0.55, 0.5)
STEEL = mat("M_steel_dk", "#343b46", 0.55, 0.45); BLACK = mat("M_black", "#1d2028", 0.75)
SCREEN = mat("M_screen", "#141a26", 0.6); GLASS = mat("M_glass", "#cfe8f5", 0.55, 0.0, 0.2)

def link(o):
    scene.collection.objects.link(o); return o

class Part:
    """one glTF node; geometry is authored in asset space, origin = pivot"""
    def __init__(s, name, pivot=(0, 0, 0), parent=None, empty=False):
        s.name, s.pivot, s.parent = name, Vector(pivot), parent
        s.bm = None if empty else bmesh.new()
        s.mats = []; s.obj = None; s.rot = (0, 0, 0)
    def add(s, tb, m):
        if m not in s.mats: s.mats.append(m)
        for f in tb.faces: f.material_index = s.mats.index(m)
        me = bpy.data.meshes.new("t"); tb.to_mesh(me); tb.free()
        s.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def box(s, size, c, m, bev=0.0, rx=0.0):
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1)
        bmesh.ops.scale(t, vec=size, verts=t.verts)
        if bev:
            bmesh.ops.bevel(t, geom=t.edges[:], offset=bev, segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)
        if rx: bmesh.ops.rotate(t, verts=t.verts, matrix=Matrix.Rotation(rx, 3, "X"))
        bmesh.ops.translate(t, vec=c, verts=t.verts)
        s.add(t, m)
    def tube(s, a, b, r, m, seg=10, r2=None, bev=0.0):
        a, b = Vector(a), Vector(b); d = b - a
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
        if bev:
            rim = [e for e in t.edges if len(e.link_faces) == 2 and e.calc_face_angle() > 1.0]
            bmesh.ops.bevel(t, geom=rim, offset=bev, segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        bmesh.ops.rotate(t, verts=t.verts, matrix=q.to_matrix())
        bmesh.ops.translate(t, vec=(a + b) / 2, verts=t.verts)
        s.add(t, m)
    def prism(s, pts, y0, y1, m):
        t = bmesh.new()
        f = [t.verts.new((x, y0, z)) for x, z in pts]; k = [t.verts.new((x, y1, z)) for x, z in pts]
        t.faces.new(f); t.faces.new(k[::-1])
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n; t.faces.new((f[i], k[i], k[j], f[j]))
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        s.add(t, m)
    def make(s):
        if s.bm is None:
            o = bpy.data.objects.new(s.name, None)
        else:
            bmesh.ops.translate(s.bm, vec=-s.pivot, verts=s.bm.verts)
            me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
            for m in s.mats: me.materials.append(m)
            o = bpy.data.objects.new(s.name, me)
        o.name = s.name; link(o)
        if s.parent:
            o.parent = s.parent.obj; o.location = s.pivot - s.parent.pivot
        else:
            o.location = s.pivot
        o.rotation_euler = s.rot
        s.obj = o
        return o

def surface(name, parent, center, w, h, m, flat=False):
    """text quad with 0..1 UV. flat=True faces up (top of text toward back), else faces front (-Y)"""
    c = Vector(center)
    u = Vector((w / 2, 0, 0)); v = Vector((0, h / 2, 0)) if flat else Vector((0, 0, h / 2))
    pts = [c - u - v, c + u - v, c + u + v, c - u + v]
    me = bpy.data.meshes.new(name)
    me.from_pydata([p - c for p in pts], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="UVMap")
    for i, t in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = t
    me.materials.append(m)
    o = link(bpy.data.objects.new(name, me))
    o.parent = parent.obj; o.location = c - parent.pivot
    o["surface"] = {"size_m": [w, h], "flat": flat}
    return o

def stamp_kit():
    root = Part("relegation_stamp_desk", empty=True); root.make()
    # stamp (right of card); pivot = centre of rubber face
    x = 0.28
    st = Part("stamp_pivot", (x, 0, 0), root)
    st.box((0.170, 0.110, 0.016), (x, 0, 0.008), RED, 0.004)
    st.box((0.180, 0.120, 0.022), (x, 0, 0.027), ALU, 0.006)
    st.box((0.168, 0.108, 0.042), (x, 0, 0.059), OAK, 0.012)
    for sx in (-0.062, 0.062):
        st.tube((x + sx, -0.052, 0.059), (x + sx, -0.058, 0.059), 0.007, BRASS)
    st.tube((x, 0, 0.078), (x, 0, 0.096), 0.036, BRASS, 20, bev=0.003)
    st.tube((x, 0, 0.094), (x, 0, 0.165), 0.028, OAK_DK, 20, 0.019)
    st.tube((x, 0, 0.162), (x, 0, 0.220), 0.040, OAK, 24, bev=0.018)
    st.make()
    # ink pad with hinged lid
    x = -0.29
    base = Part("ink_base", (x, 0, 0), root)
    base.box((0.200, 0.140, 0.012), (x, 0, 0.006), STEEL, 0.004)
    for sy in (-0.064, 0.064): base.box((0.200, 0.012, 0.018), (x, sy, 0.019), ALU, 0.003)
    for sx in (-0.094, 0.094): base.box((0.012, 0.118, 0.018), (x + sx, 0, 0.019), ALU, 0.003)
    base.box((0.172, 0.112, 0.012), (x, 0, 0.017), RED, 0.004)
    for sx in (-0.06, 0.06): base.tube((x + sx - 0.018, 0.072, 0.030), (x + sx + 0.018, 0.072, 0.030), 0.006, BRASS)
    base.make()
    h = (x, 0.072, 0.034)
    lid = Part("ink_lid", h, root)
    lid.box((0.200, 0.140, 0.010), (x, 0.002, 0.037), ALU, 0.004)
    lid.box((0.168, 0.108, 0.004), (x, 0.002, 0.031), RED_DK, 0.001)
    lid.rot = (math.radians(-105), 0, 0)
    lid.make()
    # contract card
    card = Part("contract_card", (0, 0, 0), root)
    card.box((0.360, 0.480, 0.012), (0, 0, 0.006), OAK, 0.004)
    card.box((0.338, 0.458, 0.003), (0, 0, 0.0132), PAPER, 0.001)
    card.box((0.080, 0.022, 0.005), (0, 0.222, 0.0150), RED, 0.002)
    card.make()
    surface("text_surface_contract", card, (0, -0.008, 0.0153), 0.310, 0.410, PAPER, flat=True)
    return root

def ledger_board():
    root = Part("payroll_ledger_board", empty=True); root.make()
    fr = Part("tactics_board_frame", (0, 0, 0), root)
    for sx in (-0.50, 0.50):
        fr.box((0.07, 0.12, 0.035), (sx, 0, 0.0175), ALU_DK, 0.012)
        fr.tube((sx, 0.012, 0.03), (sx, 0.012, 0.62), 0.022, ALU, 16)
    fr.tube((-0.50, 0.012, 0.24), (0.50, 0.012, 0.24), 0.014, ALU)
    fr.box((1.15, 0.022, 1.15), (0, 0.012, 1.15), CREAM, 0.004)
    for z in (0.5775, 1.7225): fr.box((1.20, 0.055, 0.055), (0, 0.006, z), ALU, 0.012)
    for sx in (-0.5725, 0.5725): fr.box((0.055, 0.055, 1.10), (sx, 0.006, 1.15), ALU, 0.010)
    for sx in (-0.5725, 0.5725):
        for z in (0.5775, 1.7225): fr.tube((sx, -0.020, z), (sx, -0.027, z), 0.012, ALU_DK, 12)
    fr.box((0.95, 0.075, 0.018), (0, -0.0225, 0.545), ALU, 0.006)
    fr.box((0.12, 0.022, 0.022), (-0.30, -0.030, 0.565), RED, 0.009)
    fr.box((0.12, 0.022, 0.022), (-0.14, -0.030, 0.565), BLACK, 0.009)
    fr.make()
    surface("text_surface_board", fr, (0, -0.0006, 1.15), 1.08, 1.08, CREAM)
    # ledger clipboard, lying at desk height to the right of the board
    cx, cy, z = 1.10, -0.15, 0.72
    lb = Part("ledger_body", (cx, cy, z), root)
    lb.box((0.420, 0.550, 0.014), (cx, cy, z + 0.007), OAK_DK, 0.005)
    lb.box((0.385, 0.490, 0.010), (cx, cy - 0.018, z + 0.018), PAPER, 0.002)
    for i in range(9):
        lb.box((0.320, 0.005, 0.0012), (cx, cy - 0.215 + i * 0.043, z + 0.0234), LINE)
    lb.box((0.004, 0.390, 0.0014), (cx + 0.07, cy - 0.043, z + 0.0236), RED)
    lb.box((0.030, 0.075, 0.008), (cx + 0.200, cy + 0.09, z + 0.018), RED, 0.003)
    lb.box((0.170, 0.050, 0.008), (cx, cy + 0.240, z + 0.018), ALU_DK, 0.003)
    lb.make()
    h = (cx, cy + 0.240, z + 0.030)
    cl = Part("clip_pivot", h, lb)
    cl.tube((cx - 0.085, h[1], h[2]), (cx + 0.085, h[1], h[2]), 0.009, ALU, 14)
    cl.box((0.190, 0.058, 0.006), (cx, h[1] - 0.030, z + 0.027), ALU, 0.0025, rx=math.radians(4))
    for sx in (-0.05, 0.05): cl.tube((cx + sx, h[1], h[2]), (cx + sx, h[1] + 0.022, z + 0.037), 0.004, ALU, 8)
    cl.tube((cx - 0.05, h[1] + 0.022, z + 0.037), (cx + 0.05, h[1] + 0.022, z + 0.037), 0.004, ALU, 8)
    cl.make()
    return root

def newspaper():
    root = Part("newspaper_glass_frame", empty=True); root.make()
    W, H, B = 1.15, 1.45, 0.30          # frame outer size, bottom height
    zc = B + H / 2
    fr = Part("frame_body", (0, 0, 0), root)
    for z in (B + 0.025, B + H - 0.025): fr.box((W, 0.08, 0.05), (0, 0, z), ALU_DK, 0.012)
    for sx in (-1, 1): fr.box((0.05, 0.08, H - 0.09), (sx * (W / 2 - 0.025), 0, zc), ALU_DK, 0.010)
    fr.box((W - 0.06, 0.018, H - 0.06), (0, 0.024, zc), CREAM, 0.003)
    for sx in (-0.42, 0.42):
        fr.tube((sx, 0.015, 0.025), (sx, 0.015, B + 0.02), 0.018, ALU_DK, 14)
        fr.box((0.07, 0.28, 0.028), (sx, 0, 0.014), ALU_DK, 0.010)
    fr.tube((-0.42, 0.015, 0.14), (0.42, 0.015, 0.14), 0.010, ALU)
    fr.make()
    surface("text_surface_newspaper", fr, (0, 0.0145, zc), 1.04, 1.34, PAPER)
    # 12 shards: 6 triangles round the impact point + 6 outer pieces, exact tiling
    w, h = 1.05 / 2, 1.35 / 2
    O = Vector((0.04, zc + 0.08))
    angs = [math.radians(a) for a in (8, 63, 127, 184, 241, 309)]
    rad = [0.27, 0.23, 0.30, 0.25, 0.31, 0.24]
    corners = [Vector((w, zc + h)), Vector((-w, zc + h)), Vector((-w, zc - h)), Vector((w, zc - h))]
    def ang(p): return math.atan2(p.y - O.y, p.x - O.x) % (2 * math.pi)
    def hit(a):
        d = Vector((math.cos(a), math.sin(a))); ts = []
        if d.x: ts.append(((w if d.x > 0 else -w) - O.x) / d.x)
        if d.y: ts.append(((zc + h if d.y > 0 else zc - h) - O.y) / d.y)
        return O + d * min(ts)
    inner = [O + Vector((math.cos(a), math.sin(a))) * r for a, r in zip(angs, rad)]
    outer = [hit(a) for a in angs]
    polys = [[O, inner[i], inner[(i + 1) % 6]] for i in range(6)]
    for i in range(6):
        j = (i + 1) % 6
        span = (angs[j] - angs[i]) % (2 * math.pi)
        cs = sorted([c for c in corners if 0 < (ang(c) - angs[i]) % (2 * math.pi) < span],
                    key=lambda c: (ang(c) - angs[i]) % (2 * math.pi))
        polys.append([inner[i], outer[i]] + cs + [outer[j], inner[j]])
    for n, poly in enumerate(polys):
        cx = sum(p.x for p in poly) / len(poly); cz = sum(p.y for p in poly) / len(poly)
        sh = Part("shard_%02d" % n, (cx, -0.022, cz), root)
        sh.prism([(p.x, p.y) for p in poly], -0.025, -0.019, GLASS)
        sh.make()
    return root

def jumbotron():
    root = Part("stadium_jumbotron_board", empty=True); root.make()
    body = Part("screen_cabinet", (0, 0, 0), root)
    body.box((3.96, 0.25, 2.12), (0, -0.075, 1.30), STEEL, 0.04)
    for z in (0.295, 2.305): body.box((3.90, 0.045, 0.13), (0, -0.215, z), ALU_DK, 0.012)
    for sx in (-1.90, 1.90): body.box((0.13, 0.045, 1.90), (sx, -0.215, 1.30), ALU_DK, 0.012)
    for sx in (-1.90, 1.90):
        for z in (0.295, 2.305): body.tube((sx, -0.234, z), (sx, -0.246, z), 0.028, ALU, 12)
    for sx in (-0.66, 0.66): body.box((0.018, 0.006, 2.00), (sx, 0.052, 1.30), ALU_DK)
    body.make()
    tr = Part("truss_frame", (0, 0, 0), root)
    ys, zs = (0.08, 0.245), (0.03, 2.57)
    for y in ys:
        for z in zs: tr.tube((-2.10, y, z), (2.10, y, z), 0.03, ALU_DK, 10)
        for i in range(8):
            x = -2.10 + i * 0.60
            tr.tube((x, y, zs[0]), (x, y, zs[1]), 0.022, ALU_DK, 8)
        tr.tube((2.10, y, zs[0]), (2.10, y, zs[1]), 0.022, ALU_DK, 8)
    for i in range(7):
        x = -2.10 + i * 0.60
        for z in zs:
            tr.tube((x, ys[0], z), (x, ys[1], z), 0.016, ALU_DK, 8)
            tr.tube((x, ys[0], z), (x + 0.60, ys[1], z), 0.014, ALU, 6)
        tr.tube((x, ys[1], zs[i % 2]), (x + 0.60, ys[1], zs[1 - i % 2]), 0.016, ALU, 6)
    for z in zs: tr.tube((2.10, ys[0], z), (2.10, ys[1], z), 0.016, ALU_DK, 8)
    tr.make()
    sp = Part("speaker_clusters", (0, 0, 0), root)
    for sx in (-2.15, 2.15):
        for k in range(4):
            z = 0.55 + k * 0.50
            sp.box((0.30, 0.30, 0.46), (sx, -0.105, z), BLACK, 0.035)
            for dz, r in ((-0.09, 0.105), (0.12, 0.060)):
                sp.tube((sx, -0.250, z + dz), (sx, -0.268, z + dz), r, ALU_DK, 20, bev=0.005)
                sp.tube((sx, -0.264, z + dz), (sx, -0.275, z + dz), r * 0.45, STEEL, 16)
            sp.tube((sx, -0.02, z), (sx * 0.91, -0.02, z), 0.022, ALU_DK, 8)
    sp.make()
    for name, z in (("alert_bar_top", 2.43), ("alert_bar_bottom", 0.17)):
        lamp = mat("M_" + name, "#c92a2a", 0.55, 0.0, 1.0, 1.4)
        b = Part(name, (0, -0.19, z), root)
        b.box((3.90, 0.10, 0.11), (0, -0.17, z), ALU_DK, 0.015)
        for i in range(18):
            b.box((0.17, 0.03, 0.065), (-1.806 + i * 0.2125, -0.228, z), lamp, 0.008)
        b.make()
    surface("text_surface_screen", body, (0, -0.212, 1.30), 3.68, 1.90, SCREEN)
    return root

def tree(o):
    yield o
    for c in o.children: yield from tree(c)

def three(v):
    return [round(v.x, 4), round(v.z, 4), round(-v.y, 4) + 0.0]

NOTES = {
 "relegation_stamp_desk": "Origin = desk top. Put at y=0.72 on united_v2/stamp_desk.glb. Slam: move stamp_pivot over the card (x -> 0), y down to 0.016. ink_lid.rotation.x = -1.833 open, 0 closed.",
 "payroll_ledger_board": "Board stands on floor. ledger_body rests at y=0.72: put united_v2/money_desk.glb at [1.10,0,0.15]. clip_pivot.rotation.x = -0.35 rad opens the clip, 0 closed.",
 "newspaper_glass_frame": "Shards start assembled, pivot at own centre; fly toward +Z. M_glass: transparent=true, depthWrite=false, no ink shell. Faint seams may show before the break.",
 "stadium_jumbotron_board": "Origin = bottom centre; hang with root.position.y about 2.2, z behind the pitch. Recolour M_alert_top / M_alert_bottom (color + emissive).",
}
MOVING = {"relegation_stamp_desk": ["stamp_pivot", "ink_lid", "contract_card"],
          "payroll_ledger_board": ["ledger_body", "clip_pivot", "tactics_board_frame"],
          "newspaper_glass_frame": ["shard_%02d" % i for i in range(12)],
          "stadium_jumbotron_board": ["alert_bar_top", "alert_bar_bottom"]}

roots = {"relegation_stamp_desk": stamp_kit(), "payroll_ledger_board": ledger_board(),
         "newspaper_glass_frame": newspaper(), "stadium_jumbotron_board": jumbotron()}
bpy.context.view_layer.update()
entries = []
for name, r in roots.items():
    objs = list(tree(r.obj))
    path = os.path.join(TARGETS[name], name + ".glb")
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True,
                              export_yup=True, export_apply=True, export_animations=False, export_extras=False)
    pts, tris, bad, nodes, texts = [], 0, {}, {}, []
    for o in objs:
        w = o.matrix_world
        nodes[o.name] = {"parent": o.parent.name if o.parent else None, "world": three(w.translation)}
        if o.type != "MESH": continue
        pts += [w @ v.co for v in o.data.vertices]
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
        if "surface" in o:
            s = o["surface"]
            texts.append({"node": o.name, "center": three(w.translation),
                          "normal": [0, 1, 0] if s["flat"] else [0, 0, 1], "size_m": [round(a, 3) for a in s["size_m"]]})
        else:
            t = bmesh.new(); t.from_mesh(o.data)
            n = sum(1 for e in t.edges if not e.is_manifold); t.free()
            if n: bad[o.name] = n
    t3 = [three(p) for p in pts]
    lo = [min(p[i] for p in t3) for i in range(3)]; hi = [max(p[i] for p in t3) for i in range(3)]
    entries.append({"file": os.path.relpath(path, EP).replace("\\", "/"), "bytes": os.path.getsize(path),
        "size_xyz_three": [round(hi[i] - lo[i], 3) for i in range(3)], "bbox_min_three": lo, "bbox_max_three": hi,
        "origin": "(0,0,0) " + ("desk surface, centre" if name == "relegation_stamp_desk" else "bottom, centre of main body"),
        "front": "+Z", "triangles": tris, "non_manifold_edges": bad, "nodes": nodes,
        "pivot": {m: nodes[m]["world"] for m in MOVING[name]}, "moving_nodes": MOVING[name],
        "text_surfaces": texts, "integration": NOTES[name]})
json.dump({"axes": "three.js: X right, Y up, +Z front; metres", "character_height_assumed_m": 1.55,
           "reused": ["../united_v2/stamp_desk.glb", "../united_v2/money_desk.glb"],
           "canvas_texture": "flipY=false", "assets": entries},
          open(MANIFEST, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
# source file: spread the four assets so they do not overlap
for name, x in zip(roots, (-4.0, -2.0, 1.0, 5.0)):
    roots[name].obj.location.x = x
bpy.ops.wm.save_as_mainfile(filepath=BLEND)

# ---------- temporary previews ----------
if "--preview" in sys.argv:
    os.makedirs(TMP, exist_ok=True)
    for o in list(scene.collection.objects): bpy.data.objects.remove(o)
    scene.render.engine = "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Standard"
    wd = bpy.data.worlds.new("w"); scene.world = wd; wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.62, 0.56, 0.45, 1); bg.inputs[1].default_value = 0.75
    sun = link(bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")))
    sun.data.energy = 2.2; sun.rotation_euler = (math.radians(48), 0, math.radians(-32))
    cam = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); scene.camera = cam
    cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(44)
    def imp(p, loc):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=p)
        new = set(bpy.data.objects) - before
        for o in new:
            if not o.parent: o.location = Vector(o.location) + Vector(loc)
        return new
    def dummy(x, y):
        d = Part("dummy", empty=False)
        skin = mat("M_dummy", "#7d8796", 0.8)
        d.tube((x, y, 0), (x, y, 1.05), 0.17, skin, 20, bev=0.05)
        d.tube((x, y, 1.07), (x, y, 1.55), 0.22, skin, 24, bev=0.18)
        d.make()
    views = {
        "relegation_stamp_desk": ((0, 0, 0.72), (0.0, 0.55), [("united_v2/stamp_desk.glb", (0, 0, 0))], (0, 0, 0.90), 2.0, 22),
        "payroll_ledger_board": ((0, 0, 0), (-0.85, 0.1), [("united_v2/money_desk.glb", (1.10, -0.15, 0))], (0.25, 0, 0.95), 3.9, 12),
        "newspaper_glass_frame": ((0, 0, 0), (-0.85, 0.2), [], (-0.2, 0, 0.90), 3.4, 8),
        "stadium_jumbotron_board": ((0, 3.0, 2.2), (0, 0), [], (0, 2.0, 2.3), 10.5, -6),
    }
    for name, (loc, dm, extra, tgt, dist, pitch) in views.items():
        before = set(scene.collection.objects)
        imp(os.path.join(TARGETS[name], name + ".glb"), loc)
        for p, l in extra: imp(os.path.join(ASSETS, p), l)
        dummy(*dm)
        floor = Part("floor"); floor.box((14, 14, 0.02), (0, 0, -0.011), mat("M_floor", "#d9cdb2", 0.85)); floor.make()
        for asp, (rx, ry) in (("v", (540, 960)), ("h", (960, 540))):
            scene.render.resolution_x, scene.render.resolution_y = rx, ry
            k = 1.35 if (asp == "v" and name != "relegation_stamp_desk") else 1.0
            p = math.radians(pitch); t = Vector(tgt)
            cam.location = t + Vector((0.18 * math.cos(p), -math.cos(p), math.sin(p))).normalized() * dist * k
            cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = os.path.join(TMP, name + "_" + asp + ".png")
            bpy.ops.render.render(write_still=True)
        for o in set(scene.collection.objects) - before: bpy.data.objects.remove(o)
    # one sheet: top row 16:9, bottom row 9:16
    import numpy as np
    sheet = np.ones((960 + 270, 2160, 4), dtype=np.float32)
    for i, name in enumerate(views):
        for asp, w, h in (("v", 540, 960), ("h", 960, 540)):
            im = bpy.data.images.load(os.path.join(TMP, name + "_" + asp + ".png"))
            a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)
            if asp == "v": sheet[0:960, i * 540:(i + 1) * 540] = a
            else: sheet[960:1230, i * 540:i * 540 + 480] = a[::2, ::2]
    out = bpy.data.images.new("sheet", 2160, 1230, alpha=True)
    out.pixels.foreach_set(sheet.ravel()); out.filepath_raw = os.path.join(TMP, "sheet.png")
    out.file_format = "PNG"; out.save()
print("BUILD_OK")
