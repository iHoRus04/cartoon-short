# -*- coding: utf-8 -*-
"""Qua bong da cartoon dung chung. Blender Z-up, mat truoc -Y -> Three.js Y-up, +Z. Don vi: met.
Chay: blender --background --factory-startup --python common_football.py"""
import bpy, bmesh, os, math, itertools
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(ROOT, "..", "web", "assets", "common", "football.glb")
BLEND = os.path.join(ROOT, "common_football.blend")
R = 0.145
N = 5                                    # doan chia moi canh mui
SEAM, SHOULDER = 0.0018, 0.0048          # nua be rong duong chi, vai bo
R_SEAM, R_EDGE = R - 0.0028, R - 0.0009  # do lom ranh

def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def mat(name, hexc, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    col = [lin(int(hexc[i:i+2], 16) / 255) for i in (1, 3, 5)] + [1.0]
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = rough
    m.diffuse_color = col
    return m

def faces_32():
    """truncated icosahedron: 12 ngu giac + 20 luc giac"""
    p = (1 + 5 ** 0.5) / 2
    V = []
    for a, b in itertools.product((-1, 1), (-p, p)):
        V += [Vector((0, a, b)), Vector((a, b, 0)), Vector((b, 0, a))]
    near = lambda i, j: abs((V[i] - V[j]).length - 2) < 1e-6
    def ordered(pts):
        c = sum(pts, Vector()) / len(pts); n = c.normalized()
        u = (pts[0] - c).normalized(); v = n.cross(u)
        return sorted(pts, key=lambda q: math.atan2((q - c).dot(v), (q - c).dot(u)))
    cut = lambda i, j: V[i].lerp(V[j], 1 / 3)
    out = [ordered([cut(i, j) for j in range(12) if near(i, j)]) for i in range(12)]
    for t in itertools.combinations(range(12), 3):
        if all(near(i, j) for i, j in itertools.combinations(t, 2)):
            out.append(ordered([cut(i, j) for i, j in itertools.permutations(t, 2)]))
    # xoay de mot ngu giac nhin thang ra truoc
    q = (sum(out[0], Vector()) / 5).normalized().rotation_difference(Vector((0, -1, 0)))
    scale = R / out[0][0].length
    return [[q @ v * scale for v in f] for f in out]

def build(scene):
    white, black = mat("mat_white", "#f2efe6", 0.48), mat("mat_black", "#232838", 0.42)
    bm = bmesh.new()
    shared = {}
    def vert(p, r, share=False):
        co = p.normalized() * r
        if not share: return bm.verts.new(co)
        k = tuple(round(c, 5) for c in co)
        if k not in shared: shared[k] = bm.verts.new(co)
        return shared[k]
    for corners in faces_32():
        k = len(corners); c = sum(corners, Vector()) / k
        rim = [corners[i].lerp(corners[(i + 1) % k], s / N) for i in range(k) for s in range(N)]
        apo = ((corners[0] + corners[1]) / 2 - c).length
        s1, s2 = 1 - SEAM / apo, 1 - SHOULDER / apo
        rings = [[vert(q, R_SEAM, True) for q in rim]]
        for s, r in ((s1, R_EDGE), (s2, R), (s2 * 0.67, R), (s2 * 0.34, R)):
            rings.append([vert(c.lerp(q, s), r) for q in rim])
        mid = vert(c, R)
        fill = 1 if k == 5 else 0
        n = len(rim)
        for a in range(len(rings) - 1):
            for i in range(n):
                j = (i + 1) % n
                f = bm.faces.new((rings[a][i], rings[a][j], rings[a+1][j], rings[a+1][i]))
                f.material_index = 1 if a == 0 else fill
        for i in range(n):
            f = bm.faces.new((rings[-1][i], rings[-1][(i + 1) % n], mid))
            f.material_index = fill
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    assert all(e.is_manifold for e in bm.edges), "non-manifold"
    assert bm.calc_volume(signed=True) > 0, "normal huong vao trong"
    me = bpy.data.meshes.new("football"); bm.to_mesh(me); bm.free()
    me.materials.append(white); me.materials.append(black)
    me.shade_smooth()
    o = bpy.data.objects.new("football", me); scene.collection.objects.link(o)
    return o

def main():
    assert not os.path.exists(GLB), "football.glb da ton tai"
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        win, scene = None, bpy.context.scene
    else:   # khong dung cham scene dang mo
        win = bpy.context.window_manager.windows[0]
        orig = win.scene
        scene = bpy.data.scenes.new("common_football")
    kinds = ("meshes", "objects", "materials")
    before = {k: set(getattr(bpy.data, k)) for k in kinds}
    try:
        if win: win.scene = scene
        o = build(scene)
        assert o.name == "football" and [m.name for m in o.data.materials] == ["mat_white", "mat_black"]
        for x in scene.collection.objects: x.select_set(x == o)
        bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", use_selection=True, use_active_scene=True, export_yup=True,
            export_texcoords=False, export_animations=False, export_cameras=False, export_lights=False)
        co = [v.co for v in o.data.vertices]
        stats = {"bytes": os.path.getsize(GLB), "triangles": len(o.data.polygons), "vertices": len(co),
                 "size_xyz_blender": [round(max(v[i] for v in co) - min(v[i] for v in co), 4) for i in range(3)],
                 "max_radius": round(max(v.length for v in co), 4)}
        assert stats["bytes"] < 200_000
        if bpy.app.background:
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.wm.save_as_mainfile(filepath=BLEND)
        else:
            bpy.data.libraries.write(BLEND, {scene}, fake_user=True)
        return stats
    finally:
        if win:
            win.scene = orig
            bpy.data.scenes.remove(scene)
            for k in kinds:
                coll = getattr(bpy.data, k)
                for d in [d for d in coll if d not in before[k]]: coll.remove(d)

result = main()
