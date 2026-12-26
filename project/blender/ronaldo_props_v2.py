"""Ronaldo 1,000 goals props v2.
Run: blender --background --factory-startup --python ronaldo_props_v2.py
Blender Z-up, front = -Y (glTF/Three.js +Z). Metres; 2.5D character is about 1.52 m tall."""
import bpy, bmesh, os, json, random, math
import numpy as np
from math import radians, sin, cos, tau, pi, tan
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "web", "assets", "ronaldo_v2"))
PRE = os.path.join(OUT, "previews")
os.makedirs(PRE, exist_ok=True)

PAL = {  # sRGB, roughness, metallic, emission
 "gold": ("#d6ad4e", .55, .35, 0), "gold_dk": ("#977132", .62, .35, 0),
 "stone": ("#7d8899", .80, 0, 0), "stone_lt": ("#98a3b2", .78, 0, 0), "stone_dk": ("#465066", .82, 0, 0),
 "black": ("#252b3a", .65, 0, 0), "navy": ("#26355c", .70, 0, 0), "red": ("#b93c46", .65, 0, 0),
 "screen": ("#111a30", .55, 0, 0), "glow": ("#ffcf55", .55, 0, .55), "net": ("#e5e2d6", .80, 0, 0),
 "letter": ("#f2d680", .55, .2, 0), "crack": ("#2c3344", .85, 0, 0),
 "skin": ("#d9a07c", .8, 0, 0), "shirt": ("#c8434d", .8, 0, 0), "floor": ("#59647c", .85, 0, 0),
 "wall": ("#8d9ab5", .85, 0, 0), "white": ("#ffffff", .8, 0, .6)}

def lin(c): return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4

def mat(k):
    m = bpy.data.materials.get("M_" + k)
    if m: return m
    h, r, me, e = PAL[k]
    c = [lin(int(h[i:i+2], 16) / 255) for i in (1, 3, 5)] + [1]
    m = bpy.data.materials.new("M_" + k); m.use_nodes = True; m.use_backface_culling = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = r
    b.inputs["Metallic"].default_value = me
    if e:
        b.inputs["Emission Color"].default_value = c; b.inputs["Emission Strength"].default_value = e
    return m

# ---------- geometry
def bevel_sharp(bm, off, seg):
    if off <= 0: return
    es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > radians(35)]
    bmesh.ops.bevel(bm, geom=es, offset=off, segments=seg, profile=.5, affect="EDGES", clamp_overlap=True)

def box_bm(size, center, bev=.04, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bevel_sharp(bm, min(bev, min(size) * .3), seg)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return bm

def lathe_bm(prof, seg=12, at=(0, 0, 0), bev=0, rot=None, bseg=1):
    bm = bmesh.new(); rot = pi / seg if rot is None else rot
    rings = [[bm.verts.new((r * cos(rot + tau*i/seg), r * sin(rot + tau*i/seg), z)) for i in range(seg)] for r, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((a[i], a[(i+1) % seg], b[(i+1) % seg], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bevel_sharp(bm, bev, bseg)
    bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
    return bm

def rod_bm(p0, p1, r, seg=8):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    bmesh.ops.transform(bm, verts=bm.verts, matrix=Matrix.Translation((p0+p1)/2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
    return bm

def link(name, data=None, parent=None, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, data); bpy.context.scene.collection.objects.link(o)
    o.parent = parent; o.location = at
    return o

class Node:
    def __init__(self): self.v, self.f, self.m = [], [], []
    def add(self, bm, k, free=True, off=(0, 0, 0)):
        bm.verts.index_update(); n = len(self.v)
        self.v += [tuple(v.co + Vector(off)) for v in bm.verts]
        self.f += [[n + v.index for v in f.verts] for f in bm.faces]; self.m += [k] * len(bm.faces)
        if free: bm.free()
    def box(self, s, c, k, bev=.04, seg=2): self.add(box_bm(s, c, bev, seg), k)
    def lathe(self, p, k, **kw): self.add(lathe_bm(p, **kw), k)
    def rod(self, a, b, r, k, seg=8): self.add(rod_bm(a, b, r, seg), k)
    def build(self, name, parent=None, at=(0, 0, 0)):
        me = bpy.data.meshes.new(name); me.from_pydata(self.v, [], self.f)
        keys = list(dict.fromkeys(self.m))
        for k in keys: me.materials.append(mat(k))
        for p, k in zip(me.polygons, self.m):
            p.material_index = keys.index(k); p.use_smooth = True
        me.set_sharp_from_angle(angle=radians(35))
        return link(name, me, parent, at)

def screen(name, w, h, at, parent):
    """Single quad facing front, UV 0..1, for a Three.js canvas."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="UVMap")
    for d, c in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]): d.uv = c
    me.materials.append(mat("screen"))
    o = link(name, me, parent, at); o["canvas_size_m"] = [w, h]
    return o

def frame(n, w, h, c, k="gold", t=.07, d=.1):
    x, y, z = c
    for s in (-1, 1):
        n.box((w + 2*t, d, t), (x, y, z + s*(h/2 + t/2)), k, .018)
        n.box((t, d, h), (x + s*(w/2 + t/2), y, z), k, .018)

# ---------- props
def trophy():
    g = Node()
    g.lathe([(.17, 0), (.17, .055)], "navy", seg=10, bev=.012)
    g.lathe([(.14, .055), (.14, .085)], "gold", seg=10)
    g.lathe([(.115, .085), (.115, .12)], "red", seg=10)
    g.lathe([(.10, .12), (.04, .18), (.033, .28), (.06, .34), (.10, .37)], "gold", seg=10)
    for i in range(4):
        a = tau*i/4 + pi/4
        g.rod((.07*cos(a), .07*sin(a), .36), (.125*cos(a), .125*sin(a), .47), .014, "gold_dk", 5)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.12, matrix=Matrix.Translation((0, 0, .50)))
    g.add(bm, "gold")
    for p in [(0, -1, 0), (.87, .5, 0), (-.87, .5, 0), (0, 0, 1)]:
        d = Vector(p).normalized(); c = Vector((0, 0, .50))
        g.rod(c + d*.098, c + d*.122, .042, "gold_dk", 5)
    g.build("world_cup_trophy")

def podium():
    root = link("counter_podium"); g = Node()
    g.box((3.0, 1.75, .14), (0, 0, .07), "stone_dk", .04)
    g.box((2.8, 1.6, .10), (0, 0, .19), "gold", .025)
    g.box((2.55, 1.4, .60), (0, 0, .54), "black", .07)
    g.box((2.75, 1.55, .06), (0, 0, .87), "gold", .02)
    g.box((2.68, 1.5, .10), (0, 0, .95), "black", .035)
    g.box((1.5, .9, .012), (0, -.05, 1.005), "red", .003)
    frame(g, 1.6, .42, (0, -.73, .54))
    for x in (-1.1, 1.1):
        g.box((.14, .09, .56), (x, -.71, .54), "stone", .025)
        for z in (.36, .54, .72): g.box((.08, .03, .05), (x, -.765, z), "glow", .008)
    g.build("podium_body", root)
    screen("counter_screen", 1.6, .42, (0, -.715, .54), root)
    link("ronaldo_anchor", parent=root, at=(0, -.05, 1.011))

def scale():
    PZ, ARM, DROP, R = 4.3, 2.2, 2.7, 1.25
    root = link("giant_balance_scale"); b = Node()
    b.lathe([(1.55, 0), (1.55, .22)], "stone_dk", seg=12, bev=.05, bseg=2)
    b.lathe([(1.25, .22), (1.25, .42)], "stone", seg=12, bev=.04, bseg=2)
    b.lathe([(.9, .42), (.9, .6)], "gold", seg=12, bev=.035)
    b.lathe([(.55, .6), (.4, .9), (.27, 3.55), (.4, 3.7), (.3, 3.85)], "stone_lt", seg=8, bev=.025)
    for z, r in ((.95, .46), (2.1, .39), (3.35, .34)):
        b.lathe([(r, z), (r, z + .1)], "gold", seg=8, bev=.02)
    b.rod((0, -.42, 1.55), (0, -.28, 1.55), .24, "gold_dk", 16)
    for i in range(10):
        a = tau*i/10
        b.box((.08, .09, .08), (.27*cos(a), -.36, 1.55 + .27*sin(a)), "gold_dk", .012)
    b.rod((0, -.47, 1.55), (0, -.4, 1.55), .08, "red", 12)
    for y in (-.27, .27):
        b.box((.42, .1, .85), (0, y, PZ - .25), "gold", .035)
        b.rod((0, y*1.1, PZ), (0, y*1.5, PZ), .13, "red", 12)
    b.build("scale_base", root)
    piv = link("scale_pivot", parent=root, at=(0, 0, PZ)); g = Node()
    g.box((2*ARM, .2, .2), (0, 0, 0), "gold", .05)
    g.box((1.7, .24, .3), (0, 0, 0), "gold_dk", .06)
    g.rod((0, -.36, 0), (0, .36, 0), .11, "stone_dk", 12)
    g.lathe([(.1, .12), (.05, .45), (.13, .6), (.02, .82)], "gold", seg=8)
    for x in (-ARM, ARM): g.rod((x, -.18, 0), (x, .18, 0), .17, "gold_dk", 12)
    g.build("scale_beam", piv)
    for side, s, cap in (("left", -1, 3), ("right", 1, 1)):
        p = Node()
        p.lathe([(R*.5, -DROP - .3), (R*.96, -DROP - .12), (R, -DROP + .08), (R - .09, -DROP + .08), (R - .1, -DROP)], "gold", seg=28, bev=.015)
        p.lathe([(R*.82, -DROP - .002), (R*.82, -DROP + .006)], "stone_lt", seg=28)
        p.lathe([(R*.98, -DROP - .09), (R*1.01, -DROP - .03)], "red", seg=28)
        for a in (35, 145):
            e = ((R-.05)*cos(radians(a)), (R-.05)*sin(radians(a)), -DROP + .08)
            p.rod((0, 0, -.12), e, .048, "gold_dk", 6)
            p.lathe([(.075, 0), (.05, .1)], "gold", seg=8, at=e)
        p.lathe([(.07, -.22), (.12, -.1), (.07, 0)], "gold", seg=8)
        o = p.build("pan_" + side, piv, (s*ARM, 0, 0))
        for i in range(cap):
            link(f"pan_{side}_slot_{i+1}", parent=o, at=((i - (cap-1)/2)*.74, -.1, -DROP + .006))

def text_bm(body, maxw, maxh, depth):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = body; cu.align_x = "CENTER"; cu.align_y = "CENTER"
    cu.resolution_u = 3; cu.extrude = depth/2; cu.offset = .018
    o = link("tmp", cu); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me)
    bpy.data.objects.remove(o); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    xs = [v.co.x for v in bm.verts]; ys = [v.co.y for v in bm.verts]
    s = min(maxw/(max(xs)-min(xs)), maxh/(max(ys)-min(ys)))
    cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
    for v in bm.verts:
        x, y, z = v.co; v.co = ((x-cx)*s, -z, (y-cy)*s)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def clip(src, cell, W, H, Z0):
    bm = src.copy()
    for a, b in zip(cell, cell[1:] + cell[:1]):
        if any(abs(a[i]-e) < 1e-6 and abs(b[i]-e) < 1e-6 for i, e in ((0, -W/2), (0, W/2), (1, Z0), (1, Z0+H))): continue
        no = Vector((b[1]-a[1], 0, a[0]-b[0]))
        if no.length < 1e-6: continue
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces), plane_co=(a[0], 0, a[1]),
                               plane_no=no.normalized(), clear_outer=True, dist=1e-5)
        ed = [e for e in bm.edges if e.is_boundary]
        if ed: bmesh.ops.holes_fill(bm, edges=ed, sides=0)
    return bm

def voronoi(seeds, rect):
    out = []
    for i, s in enumerate(seeds):
        poly = list(rect)
        for j, t in enumerate(seeds):
            if i == j: continue
            n = (t[0]-s[0], t[1]-s[1]); m = ((s[0]+t[0])/2, (s[1]+t[1])/2); res = []
            for a, b in zip(poly, poly[1:]+poly[:1]):
                da = (a[0]-m[0])*n[0] + (a[1]-m[1])*n[1]; db = (b[0]-m[0])*n[0] + (b[1]-m[1])*n[1]
                if da <= 0: res.append(a)
                if da*db < 0:
                    k = da/(da-db); res.append((a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k))
            poly = res
        out.append(poly)
    return out

def slab():
    W, H, D, Z0 = 4.4, 2.3, .55, .34
    root = link("shatter_slab_2022"); p = Node()
    p.box((5.1, 1.25, .16), (0, 0, .08), "stone_dk", .04)
    p.box((4.85, 1.05, .08), (0, 0, .2), "gold", .02)
    p.box((4.65, .9, .10), (0, 0, .29), "black", .03)
    p.build("slab_plinth", root)
    layers = [(box_bm((W, D, H), (0, 0, Z0 + H/2), .1, 2), "stone")]
    fy = -D/2
    layers.append((box_bm((W*.9, .05, 1.0), (0, fy - .012, Z0 + H*.5), .02, 1), "black"))
    tx = text_bm("2022 \u2022 16 GOALS", W*.84, .62, .09)
    bmesh.ops.translate(tx, vec=(0, fy - .075, Z0 + H*.5), verts=tx.verts); layers.append((tx, "letter"))
    for z in (.3, H - .3):
        layers.append((box_bm((W*.94, .04, .07), (0, fy - .01, Z0 + z), .012, 1), "stone_lt"))
    for z in (.13, H - .13):
        layers.append((box_bm((W*.96, .03, .022), (0, fy - .006, Z0 + z), .005, 1), "crack"))
    for pts in ([(-1.9, H-.02), (-1.55, H-.3), (-1.62, H-.55)], [(1.2, .02), (1.0, .3), (1.25, .55)], [(.45, H-.02), (.3, H-.28), (.52, H-.55)]):
        for a, b in zip(pts, pts[1:]):
            layers.append((rod_bm((a[0], fy - .025, Z0 + a[1]), (b[0], fy - .025, Z0 + b[1]), .014, 5), "crack"))
    rng = random.Random(16)
    seeds = [(-W/2 + (i + .5 + rng.uniform(-.3, .3))*W/5, Z0 + (j + .5 + rng.uniform(-.25, .25))*H/3) for j in range(3) for i in range(5)]
    cells = voronoi(seeds, [(-W/2, Z0), (W/2, Z0), (W/2, Z0+H), (-W/2, Z0+H)])
    for n, c in enumerate(cells):
        cx = sum(q[0] for q in c)/len(c); cz = sum(q[1] for q in c)/len(c); g = Node()
        for src, k in layers:
            piece = clip(src, c, W, H, Z0)
            if piece.faces: g.add(piece, k, off=(-cx, 0, -cz))
            else: piece.free()
        g.build(f"shard_{n:02d}", root, (cx, 0, cz))
    for src, _ in layers: src.free()

def ramps():
    root = link("record_ramps"); N, RISE, DEP, W = 4, .32, .62, 1.5
    for who, x, accent in (("mbappe", -.95, "navy"), ("haaland", .95, "red")):
        g = Node(); r = link("ramp_" + who, parent=root, at=(x, 0, 0)); out = 1 if x > 0 else -1
        for i in range(N):
            h = RISE*(i+1); y = -1.24 + DEP*i + DEP/2
            g.box((W, DEP, h - .07), (0, y, (h - .07)/2), "stone_dk" if i % 2 else "stone", .025)
            g.box((W + .07, DEP + .05, .07), (0, y - .02, h - .035), "stone_lt", .022)
            fy = y - DEP/2
            g.box((W + .08, .05, .035), (0, fy - .045, h - .035), "gold", .01)
            frame(g, .72, .2, (.24*out, fy - .02, h - .18), accent, .02, .04)
            for s in (-1, 1): g.box((.05, .05, .13), (s*.71, fy - .015, h - .18), "glow", .012)
        for s in (-1, 1):
            pts = [(s*(W/2 + .08), -1.24 + DEP*i + .08, RISE*(i+1)) for i in range(N)]
            for q in pts:
                g.rod((q[0], q[1], 0), (q[0], q[1], q[2] + .2), .035, "gold_dk")
                g.box((.12, .12, .12), (q[0], q[1], q[2] + .24), "glow", .03)
        g.build(f"ramp_{who}_steps", r)
        for i in range(N):
            h = RISE*(i+1); fy = -1.24 + DEP*i
            screen(f"year_label_{who}_{i+1}", .72, .2, (.24*out, fy - .006, h - .18), r)
            link(f"stand_{who}_{i+1}", parent=r, at=(-.45*out, fy + DEP/2, h))

def tower():
    root = link("milestone_tower_goal"); b = Node()
    for r, z0, z1, k in ((2.05, 0, .22, "black"), (1.85, .22, .3, "gold"), (1.72, .3, .62, "stone_dk"), (1.45, .62, .9, "black"), (1.5, .9, .98, "gold")):
        b.lathe([(r, z0), (r, z1)], k, seg=8, bev=.035)
    b.lathe([(1.15, .98), (.82, 4.55)], "stone_dk", seg=8, bev=.03)
    rr = lambda z: 1.15 - .33*(z - .98)/3.57
    for z in (1.15, 2.7, 4.25):
        b.lathe([(rr(z) + .07, z), (rr(z + .11) + .07, z + .11)], "gold", seg=8, bev=.015)
    for i in range(8):
        a = pi/8 + tau*i/8
        b.rod((1.15*cos(a), 1.15*sin(a), .98), (.82*cos(a), .82*sin(a), 4.55), .045, "gold_dk", 6)
    b.lathe([(.9, 4.55), (1.35, 4.82), (1.35, 4.98)], "stone", seg=8, bev=.03)
    b.lathe([(1.42, 4.98), (1.42, 5.08)], "gold", seg=8, bev=.02)
    b.box((1.72, .22, .84), (0, -1.05, 3.5), "black", .05)
    frame(b, 1.5, .62, (0, -1.17, 3.5))
    b.build("tower_body", root)
    p = Node()
    p.box((1.9, 1.15, .12), (0, 0, -.84), "stone_dk", .03)
    p.box((1.68, 1.0, .66), (0, 0, -.45), "black", .05)
    p.box((1.86, 1.14, .12), (0, 0, -.06), "stone_lt", .035)
    p.box((1.9, .06, .045), (0, -.57, -.06), "gold", .012)
    frame(p, 1.3, .44, (0, -.52, -.45), "gold", .045, .06)
    pf = p.build("messi_platform", root, (0, -1.95, .9))
    link("messi_anchor", parent=pf, at=(0, -.1, 0))
    screen("screen_937", 1.3, .44, (0, -.512, -.45), pf)
    screen("screen_1000", 1.5, .62, (0, -1.172, 3.5), root)
    g = Node(); hw, top, bk, low = 1.1, 1.05, .34, .78
    for x in (-hw, hw):
        g.rod((x, -bk, 0), (x, -bk, top), .06, "glow", 10)
        g.box((.2, .2, .07), (x, -bk, .035), "gold", .015)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.075, matrix=Matrix.Translation((x, -bk, top))); g.add(bm, "glow")
    g.rod((-hw, -bk, top), (hw, -bk, top), .06, "glow", 10)
    gf = g.build("goal_frame", root, (0, 0, 5.08))
    n = Node(); T = .014
    for i in range(12):
        x = -hw + i*2*hw/11
        n.rod((x, -bk, top), (x, bk, low), T, "net", 4); n.rod((x, bk, low), (x, bk, 0), T, "net", 4)
    for z in (.02, .2, .39, .58, low):
        n.rod((-hw, bk, z), (hw, bk, z), T, "net", 4)
    n.rod((-hw, 0, (top+low)/2), (hw, 0, (top+low)/2), T, "net", 4)
    for x in (-hw, hw):
        for z in (.25, .5, .75): n.rod((x, -bk, z), (x, bk, z), T, "net", 4)
        n.rod((x, 0, 0), (x, 0, (top+low)/2), T, "net", 4)
    n.build("goal_net", gf)

# ---------- export, checks, manifest
def g3(v): return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]

def describe(name, extra):
    bpy.context.view_layer.update()
    obs = list(bpy.context.scene.objects); meshes = [o for o in obs if o.type == "MESH"]
    pts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    open_edges = {}; tris = 0
    for o in meshes:
        tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
        if "canvas_size_m" in o: continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        bad = sum(1 for e in bm.edges if not e.is_manifold); bm.free()
        if bad: open_edges[o.name] = bad
    d = {"file": name + ".glb", "size_xyz_three": [round(hi[0]-lo[0], 3), round(hi[2]-lo[2], 3), round(hi[1]-lo[1], 3)],
         "bbox_min_three": [round(lo[0], 3), round(lo[2], 3), round(-hi[1], 3)],
         "bbox_max_three": [round(hi[0], 3), round(hi[2], 3), round(-lo[1], 3)],
         "origin": "bottom centre (0,0,0)", "front": "+Z", "triangles": tris, "non_manifold_edges": open_edges,
         "nodes": {o.name: {"parent": o.parent.name if o.parent else None, "local": g3(o.location),
                            "world": g3(o.matrix_world.translation)} for o in obs},
         "text_surfaces": [{"node": o.name, "center": g3(o.matrix_world.translation), "normal": [0, 0, 1],
                            "size_m": [round(v, 3) for v in o["canvas_size_m"]]} for o in meshes if "canvas_size_m" in o]}
    d.update(extra); return d

PROPS = [
 ("world_cup_trophy", trophy, {"moving_nodes": [], "placement": "InstancedMesh x497: one InstancedMesh per primitive (one per material), shared matrices.",
   "integration": "Single node, several materials. Rows spaced about 0.45 m; keep the front aisle clear for the podium."}),
 ("counter_podium", podium, {"moving_nodes": [], "placement": "set centre [0,0,0]", "integration": "Character feet at ronaldo_anchor. Draw 992 / 1,000? / 0 on counter_screen with a CanvasTexture, flipY=false."}),
 ("giant_balance_scale", scale, {"moving_nodes": ["scale_pivot", "pan_left", "pan_right"], "placement": "set centre [0,0,0]",
   "integration": "scale_pivot.rotation.z = a; pan_left.rotation.z = pan_right.rotation.z = -a; |a| <= 12 deg. Positive a lowers the left pan. Characters follow pan slot world positions."}),
 ("shatter_slab_2022", slab, {"moving_nodes": [f"shard_{i:02d}" for i in range(15)], "placement": "set centre [0,0,0]; slab_plinth stays still",
   "integration": "Each shard pivots at its cell centre; tween position/rotation from the loaded values. Clamp y so shards do not sink below the floor."}),
 ("record_ramps", ramps, {"moving_nodes": ["ramp_mbappe", "ramp_haaland"], "placement": "set centre [0,0,0]",
   "integration": "Step 1 is in front. Put Mbappe / Haaland at stand_<name>_<1..4>. Years are not modelled: draw them on year_label_* (flipY=false)."}),
 ("milestone_tower_goal", tower, {"moving_nodes": [], "separate_nodes": ["goal_frame", "goal_net", "messi_platform"], "placement": "set centre [0,0,0]",
   "integration": "Messi feet at messi_anchor. Draw 1,000 on screen_1000 and 937 on screen_937 (flipY=false)."})]

def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    man = {"axes": "three.js: X right, Y up, +Z front; metres", "character_height_assumed_m": 1.52,
           "integration": ["Load ./assets/ronaldo_v2/<file> with GLTFLoader.",
                           "If using toonPropMaterial, copy emissiveIntensity from the GLB material and skip the ink shell on canvas quads and goal_net.",
                           "Old GLBs in ./assets/ have a different scale and node layout: replace, do not mix."], "assets": []}
    for name, fn, extra in PROPS:
        sc = bpy.data.scenes.new(name); bpy.context.window.scene = sc
        fn(); d = describe(name, extra)
        path = os.path.join(OUT, name + ".glb")
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_active_scene=True, export_yup=True,
                                  export_animations=False, export_extras=True, export_apply=True)
        d["bytes"] = os.path.getsize(path); assert d["bytes"] < 2*1024*1024, name
        man["assets"].append(d)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f: json.dump(man, f, indent=1, ensure_ascii=False)
    s0 = bpy.data.scenes.get("Scene")
    if s0: bpy.data.scenes.remove(s0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "ronaldo_props_v2.blend"))

# ---------- previews (stand-ins and labels are not exported)
def person(at, k="shirt"):
    x, y, z = at; g = Node()
    for s in (-.11, .11): g.rod((x+s, y, z), (x+s, y, z+.6), .075, "navy")
    g.lathe([(.2, z+.55), (.23, z+1.0), (.12, z+1.05)], k, seg=16, at=(0, 0, 0))
    g.v = [(a + (x if i >= len(g.v) - 48 else 0), b + (y if i >= len(g.v) - 48 else 0), c) for i, (a, b, c) in enumerate(g.v)]
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.258, matrix=Matrix.Translation((x, y, z+1.26))); g.add(bm, "skin")
    g.build("dummy")

def label(body, at, w, h):
    bm = text_bm(body, w, h, .006); g = Node(); g.add(bm, "white"); g.build("lbl", at=at)

def W(name): return bpy.context.scene.objects[name].matrix_world.translation.copy()

def stage(i):
    name, fn, _ = PROPS[[1, 2, 3, 4, 5][i]]
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    fn(); bpy.context.view_layer.update()
    keys = list(sc.objects)
    if i == 0:
        person(W("ronaldo_anchor"))
        label("992", W("counter_screen") + Vector((0, -.012, 0)), 1.2, .3)
        keys = list(sc.objects)
        trophy(); t = sc.objects["world_cup_trophy"]
        for row in range(4):
            for col in range(-6, 7):
                if row == 0 and abs(col) < 4: continue
                c = t.copy(); sc.collection.objects.link(c); c.location = (col*.5, .2 + row*.75, row*.12); c.scale = (1.5,)*3
        t.location = (-2.1, -.3, 0); t.scale = (1.5,)*3
    if i == 1:
        for n in ("pan_left_slot_1", "pan_left_slot_2", "pan_left_slot_3"): person(W(n), "navy" if n.endswith("2") else "shirt")
        person(W("pan_right_slot_1"))
    if i == 3:
        person(W("stand_mbappe_2"), "navy"); person(W("stand_haaland_3"))
        for who in ("mbappe", "haaland"):
            for k in range(1, 5): label("20XX", W(f"year_label_{who}_{k}") + Vector((0, -.01, 0)), .6, .15)
    if i == 4:
        person(W("messi_anchor"), "stone_lt")
        label("1,000", W("screen_1000") + Vector((0, -.012, 0)), 1.25, .45)
        label("937", W("screen_937") + Vector((0, -.012, 0)), 1.0, .32)
    if i != 0: keys = list(sc.objects)
    else: keys += [o for o in sc.objects if o.name == "dummy"]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in keys if o.type == "MESH" for c in o.bound_box]
    fl = Node(); fl.box((60, 40, .1), (0, 8, -.052), "floor", 0); fl.box((60, .2, 30), (0, 9, 15), "wall", 0); fl.build("bg")
    wd = bpy.data.worlds.get("w") or bpy.data.worlds.new("w"); wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.35, .41, .55, 1); bg.inputs[1].default_value = .75; sc.world = wd
    for nm, e, col, rot in (("key", 2.4, (1, .93, .82), (48, 0, -32)), ("fill", .8, (.75, .83, 1), (65, 0, 48))):
        l = bpy.data.lights.new(nm, "SUN"); l.energy = e; l.color = col; l.angle = radians(12)
        link(nm, l).rotation_euler = [radians(a) for a in rot]
    sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
    return sc, pts

def shoot(sc, pts, rw, rh, path, elev):
    sc.render.resolution_x, sc.render.resolution_y = rw, rh
    cam = sc.camera
    if not cam:
        cam = link("cam", bpy.data.cameras.new("cam")); sc.camera = cam
    cam.data.sensor_fit = "VERTICAL"; cam.data.angle = radians(44)
    cz = (min(p.z for p in pts) + max(p.z for p in pts))/2
    d = Vector((0, -cos(radians(elev)), sin(radians(elev))))
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    dist = 4.0
    while dist < 80:
        tgt = Vector((0, 0, cz)); cam.location = tgt + d*dist
        for _ in range(3):  # centre content in the band above the subtitles (top 8% .. 78%)
            bpy.context.view_layer.update()
            uv = [world_to_camera_view(sc, cam, p) for p in pts]
            mid = (min(u.y for u in uv) + max(u.y for u in uv))/2
            tgt.z += (mid - .57)*2*dist*tan(radians(22)); cam.location = tgt + d*dist
        bpy.context.view_layer.update()
        uv = [world_to_camera_view(sc, cam, p) for p in pts]
        if min(u.x for u in uv) > .03 and max(u.x for u in uv) < .97 and min(u.y for u in uv) > .22 and max(u.y for u in uv) < .92: break
        dist += .25
    sc.render.filepath = path
    bpy.context.window.scene = sc
    bpy.ops.render.render(write_still=True)
    return {"position_three": g3(cam.location), "target_three": g3(tgt), "fov_vertical": 44}

def read(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size
    a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(h, w, 4)

def pivot_tests():
    sc, pts = stage(1)
    a = radians(12); o = sc.objects
    o["scale_pivot"].rotation_euler.y = -a
    for n in ("pan_left", "pan_right"): o[n].rotation_euler.y = a
    for d in [x for x in o if x.name.startswith("dummy")]: bpy.data.objects.remove(d)
    bpy.context.view_layer.update()
    for n in ("pan_left_slot_1", "pan_left_slot_2", "pan_left_slot_3", "pan_right_slot_1"): person(W(n))
    shoot(sc, pts, 960, 540, os.path.join(PRE, "pivot_test_scale.png"), 7)
    sc, pts = stage(2); rng = random.Random(3)
    for x in [x for x in sc.objects if x.name.startswith("shard_")]:
        x.location.x *= 1.35; x.location.z = .34 + (x.location.z - .34)*1.3; x.location.y -= rng.uniform(0, .5)
        x.rotation_euler = (rng.uniform(-.25, .25), rng.uniform(-.25, .25), rng.uniform(-.2, .2))
    bpy.context.view_layer.update()
    pts = pts + [Vector((s*3.3, 0, z)) for s in (-1, 1) for z in (0, 3.4)]
    shoot(sc, pts, 960, 540, os.path.join(PRE, "pivot_test_slab.png"), 9)

def previews():
    cams = {}
    for i in range(5):
        sc, pts = stage(i); el = [12, 7, 7, 17, 8][i]
        cams[f"scene{i+1}"] = {
            "9x16": shoot(sc, pts, 540, 960, os.path.join(PRE, f"scene{i+1}_9x16.png"), el),
            "16x9": shoot(sc, pts, 960, 540, os.path.join(PRE, f"scene{i+1}_16x9.png"), el)}
    sheet = np.zeros((960 + 540*3, 2700, 4), np.float32); sheet[..., :] = (.06, .07, .1, 1)
    H = sheet.shape[0]
    for i in range(5):
        sheet[H-960:H, i*540:(i+1)*540] = read(os.path.join(PRE, f"scene{i+1}_9x16.png"))
        r, c = divmod(i, 2)
        top = H - 960 - r*540
        sheet[top-540:top, 390 + c*960:390 + (c+1)*960] = read(os.path.join(PRE, f"scene{i+1}_16x9.png"))
    im = bpy.data.images.new("sheet", 2700, H, alpha=True); im.pixels.foreach_set(sheet.ravel())
    im.filepath_raw = os.path.join(OUT, "contact_sheet.png"); im.file_format = "PNG"; im.save()
    with open(os.path.join(OUT, "manifest.json"), encoding="utf-8") as f: man = json.load(f)
    man["preview_cameras"] = cams
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f: json.dump(man, f, indent=1)

export()
previews()
pivot_tests()
print("DONE")
