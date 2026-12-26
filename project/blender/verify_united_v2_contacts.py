"""Surface-contact checks at selected poses used by web/main.js.
Intersections at mounting and support joints can be intentional.
Run with Blender in background mode from the project root.
"""
import bpy, json, math
from pathlib import Path
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
assets = root / 'web/assets/united_v2'
C = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
I = C.inverted()
# name, position in Three.js, Euler XYZ, uniform scale
poses = {
 'vault': ('bank_vault',(-1.78,0,-1.46),(0,0,0),1),
 'counter': ('money_counter',(-.78,.72,-.90),(0,0,0),1),
 'money_desk': ('money_desk',(-.78,0,-.92),(0,0,0),1),
 'chart': ('chart_board',(-.18,1.57,-1.94),(0,0,0),1),
 'stamp_desk': ('stamp_desk',(1,0,-.58),(0,0,0),1),
 'papers': ('desk_papers',(1,.72,-.54),(0,0,0),1),
 'bracket': ('roof_bracket',(1.36,1.52,-1.52),(0,0,0),1),
 'roof': ('stadium_roof',(1.36-.15225*.74,1.58,-.58-.342*.74),(0,0,0),.74),
 'bucket': ('bucket',(1.36,.94,-.58),(0,0,0),1),
 'sign': ('glass_sign',(-1.35,1.42,-1.10),(0,0,0),1),
 'debt': ('debt_block',(-1.55,.89,-.70),(0,0,-.07),1),
 'pay': ('pay_cut_block',(-1.06,1.32,-.94),(0,0,.06),1),
}
pairs = [
 ('vault','counter','review'),('vault','money_desk','review'),
 ('counter','chart','review'),('counter','money_desk','support'),
 ('stamp_desk','papers','support'),('bracket','roof','support'),
 ('roof','bucket','review'),('sign','debt','review'),
 ('sign','pay','impact pose; glass disappears at impact'),
]
trees = {}
for key,(name,pos,rot,scale) in poses.items():
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=str(assets / (name+'.glb')))
 bpy.context.view_layer.update()
 R = Matrix.Rotation(rot[0],4,'X') @ Matrix.Rotation(rot[1],4,'Y') @ Matrix.Rotation(rot[2],4,'Z')
 T = Matrix.Translation(Vector(pos)) @ R @ Matrix.Scale(scale,4)
 transform = C @ T @ I
 verts, faces = [], []
 for o in bpy.context.scene.objects:
  if o.type != 'MESH' or 'Shard_' in o.name: continue
  mat = transform @ o.matrix_world
  offset = len(verts)
  verts.extend(mat @ v.co for v in o.data.vertices)
  faces.extend(tuple(offset+i for i in p.vertices) for p in o.data.polygons)
 if faces: trees[key] = BVHTree.FromPolygons(verts,faces,all_triangles=False,epsilon=0.00001)
result = []
for a,b,kind in pairs:
 hits = len(trees[a].overlap(trees[b]))
 result.append(dict(a=a,b=b,kind=kind,intersecting_face_pairs=hits))
out = root / 'blender/united_v2_contact_report.json'
out.write_text(json.dumps(result,indent=2),encoding='utf-8')
for row in result: print('CONTACT',row)
