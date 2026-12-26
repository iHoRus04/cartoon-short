"""Props for the episode "If United Go Down" (stylized cartoon 3D).

Run:  blender --background --factory-startup --python build_united_props.py
Units: metres. Blender Z-up, model front = -Y (becomes +Z in three.js).
Every model: root empty at (0,0,0) = bottom centre; no rotation/scale on any node.
"""
import bpy, bmesh, math, json, os, struct, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, "..", "web", "assets"))
PREVIEWS = os.path.join(HERE, "previews")
BLEND = os.path.join(HERE, "united_what_if_props.blend")
random.seed(7)

VAULT_OPEN = math.radians(48)

# name: (sRGB hex, roughness, metallic, emission strength)
PAL = {
    "steel":      ("#6f829b", .55, .25, 0), "steel_dk":  ("#4d5b73", .60, .25, 0),
    "steel_lt":   ("#94a5ba", .55, .25, 0), "interior":  ("#2f3a58", .80, 0, 0),
    "cream_gold": ("#e6cd8e", .55, .20, 0), "gold":      ("#d8b25a", .55, .25, 0),
    "bill":       ("#98c39c", .80, 0, 0),   "bill_dk":   ("#6f9f7c", .80, 0, 0),
    "paper":      ("#eee4c6", .80, 0, 0),
    "cream_gray": ("#dad6c9", .65, 0, 0),   "soft_blue": ("#6f9ec4", .60, 0, 0),
    "slate":      ("#3a4762", .70, 0, 0),   "screen":    ("#24414c", .60, 0, 0),
    "mint":       ("#a9e6c4", .60, 0, .5),  "red":       ("#a9454e", .65, 0, 0),
    "brick":      ("#8d474b", .80, 0, 0),   "roof":      ("#8a9db2", .60, .10, 0),
    "roof_dk":    ("#586881", .65, .10, 0), "stain":     ("#66788f", .70, 0, 0),
    "concrete":   ("#b6bcc6", .80, 0, 0),   "plinth":    ("#4c576c", .75, 0, 0),
    "water":      ("#9edcff", .55, 0, .35), "bucket":    ("#5b88bb", .60, .10, 0),
    "grass_a":    ("#4f8c56", .80, 0, 0),   "grass_b":   ("#467e4f", .80, 0, 0),
    "line":       ("#e4e8e2", .80, 0, 0),   "stand":     ("#7f8ca0", .80, 0, 0),
    "stand_dk":   ("#616e86", .80, 0, 0),   "seat_a":    ("#56709a", .65, 0, 0),
    "seat_b":     ("#6c86ac", .65, 0, 0),   "lamp":      ("#ffd47c", .55, 0, .8),
}
MATS = {}


def mat(key):
    if key in MATS:
        return MATS[key]
    hx, rough, metal, emit = PAL[key]
    srgb = [int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb] + [1]
    m = bpy.data.materials.new("M_" + key)
    if m.node_tree is None:
        m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = lin
        b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = lin
    m.use_backface_culling = True
    MATS[key] = m
    return m


# ---------------------------------------------------------------- primitives
def _extract(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    v = [x.co.copy() for x in bm.verts]
    f = [[x.index for x in fc.verts] for fc in bm.faces]
    bm.free()
    return v, f


def _from_lists(verts, faces):
    bm = bmesh.new()
    bv = [bm.verts.new(p) for p in verts]
    for f in faces:
        bm.faces.new([bv[i] for i in f])
    return _extract(bm)


def _bevel(bm, offset, seg, min_angle=.6):
    edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > min_angle]
    bmesh.ops.bevel(bm, geom=edges, offset=offset, segments=seg, affect='EDGES',
                    profile=.5, clamp_overlap=True)


def box(size, c, bev=0.0, seg=2, rx=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bev > 0:
        _bevel(bm, bev, seg)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(rx, 4, 'X'), verts=bm.verts)
    return _extract(bm)


def span(x0, x1, y0, y1, z0, z1, bev=0.0, seg=2):
    return box((x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), bev, seg)


def cyl(r, depth, c, axis='Z', seg=20, bev=0.0, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth)
    bm.normal_update()
    if bev > 0:
        _bevel(bm, bev, 2, 1.0)
    rot = {'Z': Matrix(), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y'),
           'Y': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ rot, verts=bm.verts)
    return _extract(bm)


def rod(p0, p1, r, seg=8):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    M = Matrix.Translation((p0 + p1) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return _extract(bm)


def torus(R, r, c, seg=36, sub=10):
    """Ring lying in the XZ plane (faces -Y)."""
    v, f = [], []
    for i in range(seg):
        a = i / seg * math.tau
        for j in range(sub):
            b = j / sub * math.tau
            q = R + r * math.cos(b)
            v.append(Vector(c) + Vector((q * math.cos(a), r * math.sin(b), q * math.sin(a))))
    for i in range(seg):
        for j in range(sub):
            n, m = (i + 1) % seg, (j + 1) % sub
            f.append([i * sub + j, n * sub + j, n * sub + m, i * sub + m])
    return _from_lists(v, f)


def lathe(profile, c, seg=24):
    """Revolve (r, z) points about Z; the profile starts and ends on the axis."""
    v, rings, f = [], [], []
    for r, z in profile:
        if r <= 1e-9:
            rings.append([len(v)])
            v.append(Vector(c) + Vector((0, 0, z)))
        else:
            rings.append(list(range(len(v), len(v) + seg)))
            v += [Vector(c) + Vector((r * math.cos(i / seg * math.tau), r * math.sin(i / seg * math.tau), z)) for i in range(seg)]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            n = (i + 1) % seg
            q = [a[i % len(a)], a[n % len(a)], b[n % len(b)], b[i % len(b)]]
            f.append(list(dict.fromkeys(q)))
    return _from_lists(v, f)


def rrect(w, h, r, n=5):
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def slab_xz(outer, inner, y0, y1, c, bev=0.0):
    """Rounded-rectangle plate (inner=None) or frame, extruded along Y."""
    bm = bmesh.new()
    loops = [rrect(*outer)] + ([rrect(*inner)] if inner else [])
    rows = [[[bm.verts.new((c[0] + x, y, c[1] + z)) for x, z in lp] for y in (y0, y1)] for lp in loops]
    n = len(loops[0])
    for li, (front, back) in enumerate(rows):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([front[i], front[j], back[j], back[i]])
    if inner:
        for s in (0, 1):
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new([rows[0][s][i], rows[0][s][j], rows[1][s][j], rows[1][s][i]])
    else:
        bm.faces.new(rows[0][0])
        bm.faces.new(rows[0][1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    if bev > 0:
        _bevel(bm, bev, 2)
    return _extract(bm)


def sheet(x0, x1, y0, y1, nx, ny, zf, t, hole=(), jit=0.0):
    """Curved closed slab; `hole` cells are cut out. Returns geo and cell ids per face."""
    hole = set(hole)
    keep = {(i, j) for i in range(nx) for j in range(ny)} - hole
    rim = {(i + a, j + b) for i, j in hole for a in (0, 1) for b in (0, 1)}
    v, idx, f, cells = [], {}, [], []

    def vid(i, j, s):
        k = (i, j, s)
        if k not in idx:
            x = x0 + (x1 - x0) * i / nx
            y = y0 + (y1 - y0) * j / ny
            if (i, j) in rim and 0 < i < nx and 0 < j < ny:
                x += jit * math.sin(i * 12.9 + j * 4.1)
                y += jit * math.cos(i * 7.3 + j * 9.7)
            idx[k] = len(v)
            v.append(Vector((x, y, zf(y) - (t if s else 0))))
        return idx[k]

    for i, j in sorted(keep):
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        f.append([vid(a, b, 0) for a, b in q]); cells.append((i, j))
        f.append([vid(a, b, 1) for a, b in q[::-1]]); cells.append((i, j))
        for k, nb in enumerate(((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j))):
            if nb not in keep:
                a, b = q[k], q[(k + 1) % 4]
                f.append([vid(*a, 0), vid(*a, 1), vid(*b, 1), vid(*b, 0)]); cells.append((i, j))
    return _from_lists(v, f), cells


# ---------------------------------------------------------------- objects
class Part:
    def __init__(self, name, pivot=(0, 0, 0), smooth=True):
        self.name, self.pivot, self.smooth = name, Vector(pivot), smooth
        self.v, self.f, self.fm, self.keys = [], [], [], []

    def add(self, geo, key, face_keys=None):
        v, f = geo
        base = len(self.v)
        self.v += v
        for n, face in enumerate(f):
            k = face_keys[n] if face_keys else key
            if k not in self.keys:
                self.keys.append(k)
            self.f.append([base + i for i in face])
            self.fm.append(self.keys.index(k))
        return self

    def turn(self, angle, about):
        R = Matrix.Rotation(angle, 3, 'Z')
        P = Vector(about)
        self.v = [P + R @ (p - P) for p in self.v]
        self.pivot = P + R @ (self.pivot - P)
        return self


def wpos(o):
    p = Vector((0, 0, 0))
    while o:
        p += o.location
        o = o.parent
    return p


def empty(sc, name, pos, parent=None):
    o = bpy.data.objects.new(name, None)
    sc.collection.objects.link(o)
    o.empty_display_size = .05
    if parent:
        o.parent = parent
        o.location = Vector(pos) - wpos(parent)
    else:
        o.location = pos
    return o


def make(sc, part, parent):
    me = bpy.data.meshes.new(part.name)
    me.from_pydata([p - part.pivot for p in part.v], [], part.f)
    for k in part.keys:
        me.materials.append(mat(k))
    for poly, mi in zip(me.polygons, part.fm):
        poly.material_index = mi
        poly.use_smooth = part.smooth
    me.update()
    o = bpy.data.objects.new(part.name, me)
    sc.collection.objects.link(o)
    o.parent = parent
    o.location = part.pivot - wpos(parent)
    if part.smooth:
        me.set_sharp_from_angle(angle=math.radians(40))
        md = o.modifiers.new("WeightedNormal", 'WEIGHTED_NORMAL')
        md.keep_sharp = True
    return o


# ---------------------------------------------------------------- 1. leaking roof miniature
def build_roof(sc):
    root = empty(sc, "StadiumRoofModel", (0, 0, 0))
    make(sc, Part("RoofModelBase").add(span(-.44, .44, -.30, .30, 0, .035, .012), "plinth"), root)

    p = Part("RoofModelPitch")
    p.add(span(-.40, .40, -.285, -.064, .0352, .043, .002, 1), "grass_a")
    p.add(span(-.38, .38, -.176, -.164, .0432, .045), "line")
    make(sc, p, root)

    st = Part("RoofModelStand")
    for i in range(4):
        y0, top = -.06 + i * .065, .066 + i * .032
        st.add(span(-.37, .37, y0, y0 + .065, .0352, top, .004, 1), "concrete")
        for k in range(-7, 8):
            if k == 0:
                continue
            x = k * .046
            st.add(box((.034, .026, .016), (x, y0 + .034, top + .008), .004, 1), "red")
            st.add(box((.034, .012, .030), (x, y0 + .053, top + .015), .004, 1), "red")
    st.add(span(-.40, .40, .243, .29, .0352, .235, .01), "brick")
    for k in range(-3, 4):
        st.add(box((.052, .006, .040), (k * .10, .2915, .15), .006), "paper")
    for s in (-1, 1):
        for i in range(4):
            y0 = -.06 + i * .065
            st.add(box((.026, .065, .06 + i * .032), (s * .386, y0 + .0325, .065 + i * .016), .006), "brick")
    make(sc, st, root)

    yf, yb, t = -.17, .27, .014

    def zr(y):
        u = (y - yf) / (yb - yf)
        return .285 + .025 * u + .03 * math.sin(math.pi * u)

    cols = Part("RoofColumns")
    for x in (-.36, -.118, .04, .36):
        cols.add(rod((x, .227, .036), (x, .227, zr(.227) - t - .018), .009, 10), "steel_lt")
    make(sc, cols, root)

    asm = empty(sc, "RoofAssembly", (0, .227, zr(.227)), root)
    hole = {(2, 1), (3, 1), (4, 1), (5, 1), (1, 2), (2, 2), (3, 2), (4, 2), (5, 2),
            (2, 3), (3, 3), (4, 3), (5, 3), (3, 4), (4, 4)}
    hx = 0.0
    for n in range(5):
        cx = -.32 + n * .16
        leak = n == 3
        geo, cells = sheet(cx - .0775, cx + .0775, yf, yb, 8 if leak else 3, 16, zr, t,
                           hole if leak else (), .006 if leak else 0)
        keys = None
        if leak:
            near = {(i + a, j + b) for i, j in hole for a in (-1, 0, 1) for b in (-1, 0, 1)}
            keys = ["stain" if c in near else "roof" for c in cells]
            hx = cx - .0775 + .155 * 3.6 / 8
        make(sc, Part("RoofPanel_%02d" % (n + 1), (cx, yb, zr(yb))).add(geo, "roof", keys), asm)

    hy = yf + (yb - yf) * 2.0 / 16
    flap = Part("RoofTornFlap")
    fx0, fx1, fy = hx - .028, hx + .036, yf + (yb - yf) * 5.05 / 16
    zz = zr(fy) + .0015
    fv = [Vector(q) for q in ((fx0, fy, zz), (fx1, fy, zz), (hx + .008, fy - .040, zz + .058))]
    fv += [q + Vector((0, .006, .004)) for q in fv]
    flap.add(_from_lists(fv, [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]]), "roof_dk")
    flap.smooth = False
    make(sc, flap, asm)

    raft = Part("RoofRafters")
    for x in (-.392, -.24, -.08, .08, .24, .392):
        geo, _ = sheet(x - .009, x + .009, yf + .004, yb - .004, 1, 12, lambda y: zr(y) - t - .0008, .017)
        raft.add(geo, "roof_dk")
    raft.add(span(-.40, .40, .214, .240, zr(.227) - t - .040, zr(.227) - t - .0185, .004), "roof_dk")
    make(sc, raft, asm)

    tr = Part("RoofTrusses")
    r = .0065
    ys = [yf + .012 + i * (.415 / 5) for i in range(6)]
    for x in (-.395, -.24, -.08, .08, .24, .395):
        low = [Vector((x, y, zr(y) + r + .0028)) for y in ys]
        high = [Vector((x, y, zr(y) + r + .008 + .095 * (i / 5) ** 1.2)) for i, y in enumerate(ys)]
        for i in range(5):
            tr.add(rod(low[i], low[i + 1], r), "red")
            tr.add(rod(high[i], high[i + 1], r), "red")
            tr.add(rod(high[i], low[i + 1], r * .7, 6), "red")
        for i in range(1, 6):
            tr.add(rod(low[i], high[i], r * .8, 6), "red")
    top = Vector((0, ys[-1], zr(ys[-1]) + r + .103))
    tr.add(rod(top + Vector((-.41, 0, 0)), top + Vector((.41, 0, 0)), .010, 10), "red")
    make(sc, tr, asm)

    gz = zr(yf) - t - .006
    g = Part("RoofGutter")
    g.add(span(-.415, .415, -.202, -.171, gz - .016, gz - .008, .002, 1), "steel_lt")
    g.add(span(-.415, .415, -.206, -.198, gz - .014, gz + .012, .003), "cream_gray")
    g.add(span(-.415, .415, -.1745, -.1710, gz - .014, gz + .008), "steel_lt")
    for x in (-.419, .419):
        g.add(span(x - .006, x + .006, -.207, -.170, gz - .018, gz + .014, .003), "roof_dk")
    g.add(span(-.405, .405, -.197, -.176, gz - .0078, gz - .003), "water")
    make(sc, g, asm)

    dp = Part("RoofDownpipe")
    top_z = gz - .0165
    dp.add(rod((.400, -.187, top_z), (.400, -.187, .068), .012, 12), "roof_dk")
    dp.add(rod((.400, -.187, .068), (.400, -.228, .054), .012, 12), "roof_dk")
    for z in (.105, .215):
        dp.add(cyl(.0155, .014, (.400, -.187, z), seg=12), "red")
    make(sc, dp, root)

    under = zr(hy) - t
    lp = empty(sc, "LeakPoint", (hx, hy, under), asm)
    profile = [(0, -.072), (.015, -.068), (.022, -.052), (.018, -.035), (.006, -.015), (0, 0)]
    for dname, z in (("LeakDrop", under - .004), ("LeakDrop_Falling", .196)):
        drop = Part(dname, (hx, hy, z))
        drop.add(lathe(profile, (hx, hy, z), 14), "water")
        make(sc, drop, asm if dname == "LeakDrop" else root)

    b = Part("DripBucket", (hx, hy, .0452))
    b.add(lathe([(0, 0), (.036, 0), (.049, .066), (.053, .070), (.047, .073), (.043, .068), (.033, .008), (0, .008)],
                (hx, hy, .0452), 24), "bucket")
    b.add(cyl(.0395, .004, (hx, hy, .0452 + .046), seg=24), "water")
    make(sc, b, root)

    pud = Part("LeakPuddle", (hx + .10, hy - .03, .0452))
    pud.add(cyl(.036, .0026, (hx + .095, hy - .025, .0467), seg=20), "water")
    pud.add(cyl(.020, .0030, (hx + .135, hy - .052, .0469), seg=14), "water")
    make(sc, pud, root)
    return root


# ---------------------------------------------------------------- 2. bank vault
def build_vault(sc):
    root = empty(sc, "BankVault", (0, 0, 0))
    zc = 1.13
    body = Part("VaultBody")
    body.add(slab_xz((1.40, 2.14, .10), (.96, 1.72, .06), -.31, -.235, (0, zc), .018), "steel_lt")
    for s in (-1, 1):
        x0, x1 = sorted((s * .485, s * .675))
        body.add(span(x0, x1, -.25, .31, .09, 2.17, .035), "steel_dk")
    body.add(span(-.50, .50, -.25, .31, 1.99, 2.17, .035), "steel_dk")
    body.add(span(-.50, .50, -.25, .31, .09, .27, .035), "steel_dk")
    body.add(span(-.50, .50, .22, .30, .26, 2.00), "interior")
    for s in (-1, 1):
        x0, x1 = sorted((s * .474, s * .487))
        body.add(span(x0, x1, -.238, .22, .28, 1.98), "interior")
    for z0, z1 in ((.268, .282), (1.978, 1.992)):
        body.add(span(-.474, .474, -.238, .22, z0, z1), "interior")
    for z in (.62, 1.13, 1.64):
        body.add(box((.012, .12, .11), (-.470, -.12, z), .004, 1), "slate")
    for x in (-.59, .59):
        for y in (-.20, .24):
            body.add(cyl(.065, .10, (x, y, .05), bev=.015), "slate")
    for x, z in ((-.60, .19), (0, .155), (.40, .155), (-.60, 2.07), (-.20, 2.11), (.20, 2.11), (-.61, zc + .25), (-.61, zc - .25)):
        body.add(cyl(.032, .028, (x, -.318, z), 'Y', 16, .010), "cream_gold")
    make(sc, body, root)

    sh = Part("VaultShelves")
    for z in (.84, 1.42):
        sh.add(span(-.4735, .4735, -.19, .219, z, z + .035, .008), "steel")
    make(sc, sh, root)

    cash = Part("VaultContents")

    def bundle(x, y, z):
        cash.add(box((.18, .13, .062), (x, y, z + .031), .008, 1), "bill")
        cash.add(box((.045, .134, .066), (x, y, z + .033), .006, 1), "paper")

    for z, xs in ((.876, (-.31, -.10)), (1.456, (.06, .28))):
        for x in xs:
            for lv in range(3 if x in (-.31, .28) else 2):
                bundle(x, -.04, z + lv * .068)
    for x in (-.30, -.07, .17):
        bundle(x, -.02, .283)
    bundle(-.18, -.02, .351)

    def ingot(x, y, z):
        w, d, h = .085, .15, .05
        v = [Vector((x + sx * w * k, y + sy * d * k, z + zz)) for zz, k in ((0, .5), (h, .38))
             for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        cash.add(_from_lists(v, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]), "gold")

    for x in (.14, .235, .33):
        ingot(x, -.05, .877)
    for x in (.19, .285):
        ingot(x, -.05, .928)
    for x in (-.33, -.235, -.14):
        ingot(x, -.05, 1.456)
    cash.smooth = False
    make(sc, cash, root)

    hinge = Vector((.625, -.50, zc))
    hb = Part("VaultHingeBody")
    for hz in (.52, 1.74):
        for s in (-1, 1):
            z = hz + s * .128
            hb.add(cyl(.052, .086, (hinge.x, hinge.y, z), seg=18, bev=.012), "steel_dk")
            hb.add(span(.605, .695, -.50, -.3095, z - .034, z + .034, .012), "steel_dk")
        hb.add(cyl(.026, .03, (hinge.x, hinge.y, hz + .184), seg=14, bev=.008), "cream_gold")
    make(sc, hb, root)

    door = Part("VaultDoor", hinge)
    door.add(slab_xz((1.12, 1.90, .11), None, -.50, -.32, (0, zc), .030), "steel")
    door.add(slab_xz((.86, 1.62, .05), None, -.321, -.255, (0, zc), .012), "steel_dk")
    door.add(slab_xz((.90, 1.66, .10), (.74, 1.50, .05), -.528, -.498, (0, zc), .010), "steel_lt")
    for hz in (.52, 1.74):
        door.add(span(.34, .61, -.548, -.497, hz - .060, hz + .060, .016), "steel_dk")
        door.add(cyl(.056, .156, (hinge.x, hinge.y, hz), seg=18, bev=.012), "steel_lt")
    door.add(cyl(.095, .05, (0, -.522, zc), 'Y', 24, .012), "steel_dk")
    for x in (-.345, .28):
        for z in (.36, 1.90):
            door.add(cyl(.028, .024, (x, -.505, z), 'Y', 14, .009), "cream_gold")

    bolts = Part("VaultBolts", (-.56, -.41, zc))
    for z in (.62, 1.13, 1.64):
        bolts.add(cyl(.047, .13, (-.605, -.41, z), 'X', 18, .014), "cream_gold")
        bolts.add(cyl(.062, .022, (-.567, -.41, z), 'X', 18, .007), "steel_dk")

    wc = Vector((0, -.60, zc))
    wheel = Part("VaultHandle", wc)
    wheel.add(torus(.225, .032, wc), "cream_gold")
    wheel.add(cyl(.072, .085, (0, -.592, zc), 'Y', 24, .018), "cream_gold")
    for i in range(6):
        a = math.pi / 2 + i * math.pi / 3
        d = Vector((math.cos(a), 0, math.sin(a)))
        wheel.add(rod(wc + d * .05, wc + d * .285, .021, 10), "cream_gold")
        wheel.add(cyl(.040, .052, wc + d * .29, 'Y', 14, .016), "cream_gold")

    dial = Part("VaultDial", (0, -.515, 1.66))
    dial.add(cyl(.105, .03, (0, -.515, 1.66), 'Y', 28, .008), "cream_gold")
    dial.add(cyl(.062, .045, (0, -.548, 1.66), 'Y', 24, .012), "slate")
    dial.add(box((.016, .008, .048), (0, -.5725, 1.682), .003, 1), "paper")

    group = [door, bolts, wheel, dial]
    for q in group:
        q.turn(VAULT_OPEN, hinge)
    d_obj = make(sc, door, root)
    for q in group[1:]:
        make(sc, q, d_obj)
    n = (math.sin(VAULT_OPEN), 0.0, math.cos(VAULT_OPEN))   # door normal in glTF axes
    d_obj["close_rotation_y_rad"] = -VAULT_OPEN
    for q in (wheel, dial):
        bpy.data.objects[q.name]["spin_axis_gltf"] = [round(c, 4) for c in n]
    return root


# ---------------------------------------------------------------- 3. money counter
def build_counter(sc):
    root = empty(sc, "MoneyCounter", (0, 0, 0))
    base = Part("CounterBase")
    base.add(span(-.215, .215, -.18, .18, .014, .065, .018), "soft_blue")
    for x in (-.17, .17):
        for y in (-.135, .135):
            base.add(cyl(.022, .0145, (x, y, .00725), seg=14, bev=.004), "slate")
    make(sc, base, root)

    body = Part("CounterBody")
    for s in (-1, 1):
        x0, x1 = sorted((s * .145, s * .212))
        body.add(span(x0, x1, -.152, .172, .066, .268, .026, 3), "cream_gray")
        x0, x1 = sorted((s * .2115, s * .219))
        body.add(span(x0, x1, -.11, .13, .105, .205, .003, 1), "soft_blue")
    body.add(span(-.147, .147, .070, .168, .066, .246, .008), "slate")
    body.add(span(-.147, .147, -.100, .072, .192, .265, .014), "cream_gray")
    body.add(span(-.147, .147, -.176, -.156, .066, .094, .007), "soft_blue")
    make(sc, body, root)

    for name, y, z, r in (("CounterRoller_A", -.100, .150, .035), ("CounterRoller_B", -.022, .142, .031)):
        ro = Part(name, (0, y, z))
        ro.add(cyl(r - .004, .280, (0, y, z), 'X', 24, .004), "gold")
        for i in range(6):
            a = i * math.tau / 6
            d = Vector((0, math.cos(a), math.sin(a)))
            c = Vector((0, y, z)) + d * (r - .0035)
            ro.add(rod(c - Vector((.128, 0, 0)), c + Vector((.128, 0, 0)), .0042, 8), "slate")
        make(sc, ro, root)

    scr = Part("CounterBezel")
    scr.add(span(-.132, .018, -.109, -.099, .202, .258, .006), "slate")
    make(sc, scr, root)
    make(sc, Part("CounterScreen", (-.057, -.110, .230)).add(span(-.122, .008, -.1112, -.1092, .208, .252), "screen"), root)

    digits = Part("CounterDigits", (-.057, -.112, .230))
    segs = {"a": (0, .014, 1), "b": (.008, .007, 0), "c": (.008, -.007, 0), "d": (0, -.014, 1),
            "e": (-.008, -.007, 0), "f": (-.008, .007, 0), "g": (0, 0, 1)}
    for x, word in ((-.095, "bc"), (-.060, "abcdef"), (-.025, "abcdef")):
        for k in word:
            dx, dz, hor = segs[k]
            digits.add(box((.013, .0016, .004) if hor else (.004, .0016, .011), (x + dx, -.1122, .230 + dz)), "mint")
    make(sc, digits, root)

    for n, (x, key) in enumerate(((.048, "red"), (.085, "cream_gold"), (.122, "soft_blue"))):
        make(sc, Part("CounterButton_%d" % (n + 1), (x, -.100, .229)).add(
            cyl(.0155, .018, (x, -.109, .229), 'Y', 18, .005), key), root)

    ang = math.atan2(.084, .150)
    along = Vector((0, math.cos(ang), math.sin(ang)))
    up = Vector((0, -math.sin(ang), math.cos(ang)))
    mid = Vector((0, .098, .317))
    tray = Part("CounterFeedTray")
    tray.add(box((.30, .180, .012), mid, .005, 2, ang), "soft_blue")
    for x in (-.134, .134):
        tray.add(box((.018, .175, .040), mid + up * .025 + Vector((x, 0, 0)), .007, 2, ang), "cream_gray")
    tray.add(span(-.10, .10, .112, .158, .258, .304, .006), "slate")
    make(sc, tray, root)

    def note(part, c, rx, shift):
        part.add(box((.228, .128, .0052), c + Vector((shift, 0, 0)), .0015, 1, rx), "bill")

    def face(part, c, rx):
        n = Vector((0, -math.sin(rx), math.cos(rx)))
        a = Vector((0, math.cos(rx), math.sin(rx)))
        top = c + n * .0032
        part.add(box((.034, .130, .0016), top + Vector((.055, 0, 0)), 0, 1, rx), "paper")
        for sx in (-.085, -.030):
            for sy in (-.038, .038):
                part.add(box((.020, .014, .0012), top + Vector((sx, 0, 0)) + a * sy, 0, 1, rx), "bill_dk")
        dv = [top + Vector((-.058, 0, 0)) + Vector((px, 0, 0)) + a * py + n * pz
              for pz in (-.0006, .0006) for px, py in ((0, -.026), (.022, 0), (0, .026), (-.022, 0))]
        part.add(_from_lists(dv, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]), "bill_dk")

    feed = Part("CounterFeedBills", mid)
    for i in range(8):
        c = mid + up * (.0092 + i * .0056) + along * .010
        note(feed, c, ang, random.uniform(-.004, .004))
    face(feed, mid + up * (.0092 + 7 * .0056) + along * .010, ang)
    make(sc, feed, root)

    out = Part("CounterOutputBills", (0, -.086, .066))
    for i in range(5):
        c = Vector((0, -.086, .0690 + i * .0056))
        note(out, c, 0, random.uniform(-.008, .008))
    face(out, Vector((0, -.086, .0690 + 4 * .0056)), 0)
    make(sc, out, root)
    return root


# ---------------------------------------------------------------- 4. rainy stadium stand
def build_stadium(sc):
    root = empty(sc, "RainyStadium", (0, 0, 0))
    pitch = Part("PitchGrass", smooth=False)
    for i in range(16):
        x = -16 + i * 2
        pitch.add(span(x, x + 2, -5, -.02, 0, .02), "grass_a" if i % 2 else "grass_b")
    make(sc, pitch, root)
    ln = Part("PitchTouchline", smooth=False)
    ln.add(span(-16, 16, -1.75, -1.63, .021, .032), "line")
    ln.add(span(-16, 16, -.62, -.03, .021, .040), "stand_dk")
    make(sc, ln, root)

    wall = Part("StandFrontWall")
    wall.add(span(-15, 15, 0, .28, 0, .92, .05), "stand_dk")
    wall.add(span(-15.05, 15.05, -.05, .30, .921, 1.04, .045), "concrete")
    for i in range(-6, 7):
        wall.add(box((1.9, .05, .52), (i * 2.28, -.02, .47), .022), "stand")
    make(sc, wall, root)

    rows, run = 7, .75
    floor = lambda i: .74 + i * .45
    tiers = Part("StandTiers", smooth=False)
    aisles = (-7.5, 0, 7.5)
    for i in range(rows):
        y0 = .301 + i * run
        tiers.add(span(-15, 15, y0, y0 + run, 0, floor(i)), "stand" if i % 2 else "stand_dk")
        for a in aisles:
            tiers.add(span(a - .55, a + .55, y0 - .002, y0 + .36, floor(i) + .001, floor(i) + .22), "concrete")
        for s in (-1, 1):
            x0, x1 = sorted((s * 15.0, s * 15.3))
            tiers.add(span(x0, x1, y0, y0 + run, 0, floor(i) + .75), "stand_dk")
    make(sc, tiers, root)

    seats = Part("StandSeats")
    for i in range(rows):
        y = .301 + i * run + .30
        for k in range(-23, 24):
            x = k * .63
            if any(abs(x - a) < .82 for a in aisles):
                continue
            key = "seat_a" if (abs(x) < 7.5) else "seat_b"
            seats.add(box((.46, .36, .26), (x, y, floor(i) + .131)), key)
            seats.add(box((.48, .11, .46), (x, y + .24, floor(i) + .44), .045, 1), key)
    make(sc, seats, root)

    back = Part("StandBackWall")
    back.add(span(-15.3, 15.3, 5.56, 5.86, 0, 5.15, .05), "stand_dk")
    back.add(span(-15.3, 15.3, 5.48, 5.60, 4.90, 5.10, .03), "concrete")
    make(sc, back, root)
    win = Part("StandWindows")
    for i in range(-9, 10):
        x = i * 1.55
        win.add(box((1.20, .06, .50), (x, 5.53, 4.48), .03, 1), "slate")
        win.add(box((1.02, .03, .34), (x, 5.49, 4.48), .012, 1), "lamp" if i % 4 else "stain")
    make(sc, win, root)

    yf, yb, t = 1.25, 6.10, .14

    def zr(y):
        u = (y - yf) / (yb - yf)
        return 5.55 + .35 * u + .32 * math.sin(math.pi * u)

    roof = Part("StandRoof")
    for i in range(12):
        x = -15.3 + i * 2.55
        geo, _ = sheet(x + .03, x + 2.52, yf, yb, 1, 10, zr, t)
        roof.add(geo, "roof")
    roof.add(span(-15.35, 15.35, yf - .12, yf + .10, zr(yf) - .36, zr(yf) - t - .002, .05), "roof_dk")
    for i in range(13):
        x = -15.3 + i * 2.55
        geo, _ = sheet(x - .07, x + .07, yf + .10, yb - .02, 1, 10, lambda y: zr(y) - t - .002, .18)
        roof.add(geo, "roof_dk")
    make(sc, roof, root)

    col = Part("StandColumns")
    for x in (-15.15, -7.5, 0, 7.5, 15.15):
        col.add(rod((x, 5.30, floor(6)), (x, 5.30, zr(5.30) - t - .18), .10, 12), "steel_dk")
    make(sc, col, root)

    tr = Part("StandRoofTrusses")
    ys = [yf + .15 + i * (4.6 / 4) for i in range(5)]
    for x in (-12.75, -7.65, -2.55, 2.55, 7.65, 12.75):
        lo = [Vector((x, y, zr(y) + .095)) for y in ys]
        hi = [Vector((x, y, zr(y) + .14 + .95 * (i / 4))) for i, y in enumerate(ys)]
        for i in range(4):
            tr.add(rod(lo[i], lo[i + 1], .065), "steel")
            tr.add(rod(hi[i], hi[i + 1], .065), "steel")
            tr.add(rod(hi[i], lo[i + 1], .045, 6), "steel")
            tr.add(rod(lo[i + 1], hi[i + 1], .045, 6), "steel")
    make(sc, tr, root)

    lamps = Part("StandRoofLamps")
    for i in range(-5, 6):
        x = i * 2.55
        lamps.add(box((.62, .26, .20), (x, yf - .02, zr(yf) - .47), .06), "slate")
        lamps.add(box((.48, .05, .12), (x, yf - .165, zr(yf) - .48), .02, 1), "lamp")
    make(sc, lamps, root)

    for n, x in enumerate((-13.6, -5.1, 5.1, 13.6)):
        fl = Part("Floodlight_%02d" % (n + 1), (x, 6.45, 0))
        fl.add(rod((x, 6.45, 0), (x, 6.45, 8.0), .14, 12), "steel_dk")
        fl.add(span(x - 1.0, x + 1.0, 6.22, 6.58, 7.75, 8.95, .10), "slate")
        for k in range(4):
            for j in range(2):
                c = (x - .66 + k * .44, 6.20, 8.07 + j * .54)
                fl.add(cyl(.19, .08, c, 'Y', 16, .025), "lamp")
        make(sc, fl, root)
    return root


# ---------------------------------------------------------------- QA / export / preview
def meshes(sc):
    return [o for o in sc.collection.objects if o.type == 'MESH']


def bbox(sc):
    pts = [wpos(o) + v.co for o in meshes(sc) for v in o.data.vertices]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    return lo, hi


def recentre(sc, root):
    lo, hi = bbox(sc)
    off = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    for o in root.children:
        o.location -= off
    return off


def check_normals(sc):
    """Every closed shell must have positive volume (faces point outwards)."""
    bad = []
    for o in meshes(sc):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        open_edges = sum(1 for e in bm.edges if not e.is_manifold or not e.is_contiguous)
        seen, inverted = set(), 0
        for f in bm.faces:
            if f.index in seen:
                continue
            stack, vol = [f], 0.0
            seen.add(f.index)
            while stack:
                a = stack.pop()
                vs = [l.vert.co for l in a.loops]
                for i in range(1, len(vs) - 1):
                    vol += vs[0].dot(vs[i].cross(vs[i + 1])) / 6
                for e in a.edges:
                    for g in e.link_faces:
                        if g.index not in seen:
                            seen.add(g.index)
                            stack.append(g)
            inverted += vol <= 0
        bm.free()
        if open_edges or inverted:
            bad.append({"object": o.name, "open_or_flipped_edges": open_edges, "inverted_shells": inverted})
    return bad


def tree(o, xf=None):
    base = wpos(o)
    vs = [base + v.co for v in o.data.vertices]
    if xf:
        vs = [xf(p) for p in vs]
    return BVHTree.FromPolygons(vs, [list(p.vertices) for p in o.data.polygons])


def overlaps(sc):
    obs = meshes(sc)
    trees = {o.name: tree(o) for o in obs}
    out = []
    for i, a in enumerate(obs):
        for b in obs[i + 1:]:
            n = len(trees[a.name].overlap(trees[b.name]))
            if n:
                out.append([a.name, b.name, n])
    return out


def motion_checks(name, sc):
    res = {}
    if name == "bank_vault":
        hinge = wpos(bpy.data.objects["VaultDoor"])
        fixed = [tree(bpy.data.objects[n]) for n in ("VaultBody", "VaultHingeBody", "VaultShelves", "VaultContents")]
        moving = [bpy.data.objects[n] for n in ("VaultDoor", "VaultBolts", "VaultHandle", "VaultDial")]
        for a in (0, 12, 24, 36, 48, 50):
            deg = a - math.degrees(VAULT_OPEN)
            R = Matrix.Rotation(math.radians(deg), 3, 'Z')
            hits = sum(len(tree(m, lambda p: hinge + R @ (p - hinge)).overlap(f)) for m in moving for f in fixed)
            res["door_at_%d_deg" % a] = hits
    if name == "money_counter":
        for rn in ("CounterRoller_A", "CounterRoller_B"):
            ro = bpy.data.objects[rn]
            c = wpos(ro)
            others = [tree(o) for o in meshes(sc) if o != ro]
            hits = 0
            for deg in range(0, 60, 10):
                R = Matrix.Rotation(math.radians(deg), 3, 'X')
                hits += sum(len(tree(ro, lambda p: c + R @ (p - c)).overlap(t)) for t in others)
            res[rn + "_spin_hits"] = hits
    return res


def glb_info(path):
    with open(path, "rb") as fh:
        data = fh.read()
    n = struct.unpack("<I", data[12:16])[0]
    j = json.loads(data[20:20 + n])
    lo, hi = [1e9] * 3, [-1e9] * 3
    stats = {"tris": 0, "prims": 0, "rot_or_scale": []}
    nodes = j["nodes"]

    def walk(i, p):
        nd = nodes[i]
        if any(k in nd for k in ("rotation", "scale", "matrix")):
            stats["rot_or_scale"].append(nd.get("name"))
        t = [p[k] + nd.get("translation", [0, 0, 0])[k] for k in range(3)]
        if "mesh" in nd:
            for pr in j["meshes"][nd["mesh"]]["primitives"]:
                a = j["accessors"][pr["attributes"]["POSITION"]]
                stats["prims"] += 1
                stats["tris"] += j["accessors"][pr["indices"]]["count"] // 3
                for k in range(3):
                    lo[k] = min(lo[k], t[k] + a["min"][k])
                    hi[k] = max(hi[k], t[k] + a["max"][k])
        for c in nd.get("children", []):
            walk(c, t)

    for i in j["scenes"][j.get("scene", 0)]["nodes"]:
        walk(i, [0, 0, 0])
    stats.update(bytes=len(data), size_xyz=[round(hi[k] - lo[k], 3) for k in range(3)],
                 min=[round(v, 3) for v in lo], max=[round(v, 3) for v in hi],
                 textures=len(j.get("textures", [])), nodes=len(nodes))
    return stats


def activate(sc):
    wm = bpy.context.window_manager
    (bpy.context.window or wm.windows[0]).scene = sc


def setup_preview(sc):
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.get("PreviewWorld")
    if not w:
        w = bpy.data.worlds.new("PreviewWorld")
        if w.node_tree is None:
            w.use_nodes = True
        bg = w.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (.17, .20, .29, 1)
        bg.inputs["Strength"].default_value = 1.0
    sc.world = w
    for nm, energy, rot in (("Key", 2.6, (48, 0, -32)), ("Fill", 1.0, (65, 0, 55))):
        l = bpy.data.lights.new(sc.name + nm, 'SUN')
        l.energy = energy
        l.angle = .3
        o = bpy.data.objects.new(sc.name + nm, l)
        o.rotation_euler = [math.radians(a) for a in rot]
        sc.collection.objects.link(o)
    cam = bpy.data.cameras.new(sc.name + "Cam")
    co = bpy.data.objects.new(sc.name + "Cam", cam)
    sc.collection.objects.link(co)
    sc.camera = co
    return co


def shoot(sc, path, res, fov, az=None, el=None, pos=None, look=None):
    co = sc.camera
    cam = co.data
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    horiz = res[0] >= res[1]
    cam.sensor_fit = 'HORIZONTAL' if horiz else 'VERTICAL'
    cam.angle = math.radians(fov)
    if pos is None:
        lo, hi = bbox(sc)
        mid = (lo + hi) / 2
        a, e = math.radians(az), math.radians(el)
        back = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        q = (-back).to_track_quat('-Z', 'Y')
        right, up = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
        th = math.tan(cam.angle / 2)
        tx, ty = (th, th * res[1] / res[0]) if horiz else (th * res[0] / res[1], th)
        dist = 0
        for i in range(8):
            p = Vector((hi.x if i & 1 else lo.x, hi.y if i & 2 else lo.y, hi.z if i & 4 else lo.z)) - mid
            dist = max(dist, p.dot(back) + abs(p.dot(right)) / tx * 1.06, p.dot(back) + abs(p.dot(up)) / ty * 1.06)
        co.location = mid + back * dist
    else:
        co.location = pos
        q = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y')
    co.rotation_euler = q.to_euler()
    cam.clip_end = 500
    activate(sc)
    bpy.ops.render.render(write_still=True, scene=sc.name)


def contact_sheet(paths, out, cell=(640, 640), cols=4):
    rows = math.ceil(len(paths) / cols)
    W, H = cell[0] * cols, cell[1] * rows
    canvas = np.zeros((H, W, 4), np.float32)
    canvas[..., :] = (.10, .11, .15, 1)
    for n, p in enumerate(paths):
        im = bpy.data.images.load(p)
        w, h = im.size
        k = min(cell[0] / w, cell[1] / h)
        im.scale(int(w * k), int(h * k))
        w, h = im.size
        buf = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(buf)
        x = (n % cols) * cell[0] + (cell[0] - w) // 2
        y = H - (n // cols + 1) * cell[1] + (cell[1] - h) // 2
        canvas[y:y + h, x:x + w] = buf.reshape(h, w, 4)
        bpy.data.images.remove(im)
    img = bpy.data.images.new("sheet", W, H, alpha=True)
    img.pixels.foreach_set(canvas.ravel())
    img.filepath_raw = out
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def main():
    os.makedirs(ASSETS, exist_ok=True)
    os.makedirs(PREVIEWS, exist_ok=True)
    bpy.data.batch_remove(list(bpy.data.objects) + list(bpy.data.meshes) + list(bpy.data.materials)
                          + list(bpy.data.cameras) + list(bpy.data.lights))
    MATS.clear()
    builders = [("stadium_roof", "StadiumRoof", build_roof), ("bank_vault", "BankVault", build_vault),
                ("money_counter", "MoneyCounter", build_counter), ("rainy_stadium", "RainyStadium", build_stadium)]
    first = bpy.data.scenes[0]
    report, scenes = {}, []
    for i, (fname, sname, fn) in enumerate(builders):
        sc = first if i == 0 else bpy.data.scenes.new(sname)
        sc.name = sname
        root = fn(sc)
        recentre(sc, root)
        activate(sc)
        bpy.context.view_layer.update()
        path = os.path.join(ASSETS, fname + ".glb")
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_active_scene=True,
                                  export_apply=True, export_yup=True, export_extras=True,
                                  export_texcoords=False, export_animations=False,
                                  export_cameras=False, export_lights=False)
        report[fname] = {"glb": glb_info(path), "normal_problems": check_normals(sc),
                         "touching_pairs": overlaps(sc), "motion": motion_checks(fname, sc)}
        scenes.append((fname, sc))

    shots34, fronts = [], []
    az34 = {"stadium_roof": -32, "bank_vault": -16, "money_counter": -34, "rainy_stadium": -30}
    el34 = {"stadium_roof": 30, "bank_vault": 14, "money_counter": 30, "rainy_stadium": 20}
    for fname, sc in scenes:
        setup_preview(sc)
        res = (1600, 1000) if fname == "rainy_stadium" else (1200, 1200)
        p = os.path.join(PREVIEWS, fname + "_34.png")
        shoot(sc, p, res, 34, az34[fname], el34[fname])
        shots34.append(p)
        f = os.path.join(PREVIEWS, fname + "_front.png")
        if fname == "rainy_stadium":
            shoot(sc, f, (1600, 900), 66, pos=(0, -17.5, 3.2), look=(0, 2, 3.4))
            v = os.path.join(PREVIEWS, fname + "_9x16.png")
            shoot(sc, v, (900, 1600), 58, pos=(0, -11.5, 2.3), look=(0, 2, 3.5))
        else:
            shoot(sc, f, res, 30, 0, 12)
        fronts.append(f)
    contact_sheet(shots34 + fronts, os.path.join(PREVIEWS, "contact_sheet.png"))

    with open(os.path.join(HERE, "build_report.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=1)
    activate(scenes[0][1])
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print("BUILD_OK")


main()
