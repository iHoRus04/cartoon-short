"""Build additional scenery and props for If United Go Down.

Run with Blender in background. Outputs only the new sets/ directory and
united_sets.blend. Existing models and build_united_props.py are untouched.
Coordinates below use Three.js axes (X right, Y up, Z toward camera).
"""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'web', 'assets', 'sets'))
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
materials, batches, collections = {}, {}, {}
active = ''

def xyz(p):
    return Vector((p[0], -p[2], p[1]))

def material(hexcol):
    if hexcol not in materials:
        c = [int(hexcol[i:i+2], 16)/255 for i in (1, 3, 5)]
        c = [v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c]
        m = bpy.data.materials.new('Set ' + hexcol)
        m.diffuse_color = (*c, 1)
        m.use_nodes = True
        b = m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value = (*c, 1)
        b.inputs['Roughness'].default_value = .72
        materials[hexcol] = m
    return materials[hexcol]

def start(name):
    global active
    active = name
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    collections[name] = col

def collect(bm, pos, col):
    bm.normal_update()
    bm.verts.ensure_lookup_table()
    ids = {v: i for i, v in enumerate(bm.verts)}
    vs, fs = batches.setdefault((active, col), ([], []))
    offset = len(vs)
    t = xyz(pos)
    vs.extend(tuple(v.co+t) for v in bm.verts)
    fs.extend(tuple(offset+ids[v] for v in f.verts) for f in bm.faces)
    bm.free()

def box(pos, size, col, bevel=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.transform(bm, matrix=Matrix.Diagonal((size[0], size[2], size[1], 1)),
                        verts=list(bm.verts))
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size)*.42),
                        segments=2, affect='EDGES', profile=.5)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    collect(bm, pos, col)

def cyl(pos, radius, height, col, axis='y', radius2=None, n=20):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n,
        radius1=radius, radius2=radius if radius2 is None else radius2, depth=height)
    if axis == 'z':
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi/2, 4, 'X'), verts=list(bm.verts))
    elif axis == 'x':
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi/2, 4, 'Y'), verts=list(bm.verts))
    collect(bm, pos, col)

def rod(a, b, radius, col, n=10):
    av, bv = xyz(a), xyz(b)
    d = bv-av
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n,
        radius1=radius, radius2=radius, depth=d.length)
    bmesh.ops.transform(bm, matrix=d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=list(bm.verts))
    mid = (av+bv)/2
    collect(bm, (mid.x, mid.z, -mid.y), col)

def room(name, floor, wall, trim, accent, back=-2.45):
    start(name)
    box((0,-.105,0),(28,.20,16),floor,.02)
    box((0,3,back-.15),(28,6,.30),wall,.03)
    for x in (-12.5,12.5):
        box((x,3,0),(.30,6,16),wall,.03)
    box((0,.085,back+.025),(25,.17,.10),trim,.025)
    box((0,.88,back+.04),(25,.10,.12),trim,.025)
    box((0,3.18,back+.04),(25,.11,.13),trim,.025)
    # Shallow inset panels and narrow seams keep the middle of each shot quiet.
    for x in range(-12, 13, 2):
        if abs(x) < 3:
            continue
        box((x,2.0,back+.045),(1.72,1.90,.08),trim,.035)
        box((x,2.0,back+.093),(1.57,1.74,.04),wall,.025)
        box((x,1.05,back+.11),(1.44,.025,.035),accent,.008)
    for x in range(-12,13):
        box((x,.46,back+.04),(.025,.62,.06),trim,.01)
    # Floor joints, placed just below the actors' feet.
    for x in range(-12,13,2):
        box((x,-.003,0),(.012,.007,15),trim)

room('room_table','#303950','#29334b','#38445e','#66738d')
room('room_party','#9a846b','#9eafba','#727f90','#c8ab78')
# Timber planks on the party floor.
for x in range(-28,29):
    box((x*.48,-.002,0),(.008,.006,15),'#806a55')
for x in range(-8,9):
    box((x*.9,1.45,-2.37),(.035,1.0,.08),'#af9274',.01)

room('room_vault','#30374c','#262d42','#39445e','#7e859c')
room('room_locker','#293b53','#202e43','#34455d','#59718b',-3.10)
for i in range(-8,9):
    x = i*.90
    if .35 < x < 2.95:
        continue
    box((x,1.31,-2.82),(.82,2.62,.44),'#30445e',.035)
    box((x,1.55,-2.57),(.70,1.62,.075),'#27374f',.025)
    for y in (2.25,2.34,2.43):
        box((x,y,-2.52),(.46,.026,.035),'#516782',.01)
    box((x+.25,1.30,-2.50),(.055,.22,.065),'#a2b2c6',.02)
box((1.65,1.70,-2.96),(2.30,3.40,.26),'#344760',.04)
box((1.65,1.58,-2.80),(1.96,3.15,.04),'#151c2c',.02)
box((1.35,.40,-.30),(2.95,.08,.42),'#765b44',.025)
for x in (.05,1.35,2.65):
    box((x,.19,-.30),(.08,.38,.36),'#3e506b',.02)
for x in (.24,.96,1.68,2.40):
    box((x,.12,.12),(.44,.24,.26),'#343f58',.055)
    box((x,.25,.12),(.26,.04,.10),'#a62b3a',.02)
    for dx in (-.10,.10):
        box((x+dx,.22,.12),(.035,.05,.23),'#52617a',.015)

room('room_choice','#303149','#282b43','#383852','#73566c')
box((-7,3,-2.48),(14,6,.05),'#302940',.02)
# Door shells are separate so their text and arrow overlays remain animated.
start('door_left')
for dx, fc, pc in [(0,'#795d40','#43394f')]:
    box((dx,1.18,0),(.98,2.36,.15),fc,.04)
    box((dx,1.12,.055),(.82,2.18,.10),pc,.035)
    box((dx,2.52,.05),(.98,.32,.11),'#292438',.025)
    cyl((dx+.28,1.06,.12),.048,.07,'#dfb960','z')
start('door_right')
box((0,1.18,0),(.98,2.36,.15),'#42516d',.04)
box((0,1.12,.055),(.82,2.18,.10),'#303b53',.035)
box((0,2.52,.05),(.98,.32,.11),'#292438',.025)
cyl((-.28,1.06,.12),.048,.07,'#dfb960','z')

start('party_table')
cyl((0,.76,0),.24,.05,'#b58d63')
cyl((0,.37,0),.045,.74,'#66503d',radius2=.055)
cyl((0,.02,0),.21,.04,'#66503d',radius2=.19)

start('champagne')
cyl((0,0,0),.072,.28,'#285b40',radius2=.068)
cyl((0,.20,0),.064,.15,'#285b40',radius2=.030)
cyl((0,.29,0),.034,.08,'#d7ad56')
cyl((0,.01,0),.073,.11,'#e9dfc5')
cyl((0,.33,0),.036,.018,'#e3bd69')

start('phone')
box((0,0,0),(.32,.56,.045),'#293147',.022)
box((0,0,.019),(.285,.515,.018),'#596b88',.015)
cyl((0,.248,.031),.012,.01,'#20283a','z',n=12)
box((0,-.248,.032),(.065,.009,.008),'#8291a9',.004)

start('jar')
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=24,
    radius1=.135, radius2=.135, depth=.34)
collect(bm,(0,0,0),'#829cb4')
cyl((0,-.185,0),.14,.05,'#62748f',n=24)
for i in range(24):
    a, b = i*math.tau/24, (i+1)*math.tau/24
    rod((.14*math.cos(a),.17,.14*math.sin(a)),
        (.14*math.cos(b),.17,.14*math.sin(b)),.012,'#a9bbcb')
for y in (-.13,.13):
    cyl((0,y,0),.138,.012,'#aec4d4',n=24)

start('umbrella')
rod((0,0,0),(0,.88,0),.016,'#aab7cb')
rod((0,0,0),(-.05,-.045,0),.022,'#53647c')
# Segmented canopy with one torn panel and exposed ribs.
for i in range(8):
    a, b = i*math.tau/8, (i+1)*math.tau/8
    p = (.49*math.cos(a),.76,.49*math.sin(a))
    rod((0,.88,0),p,.008,'#9aa8bc')
    if i == 1:
        continue
    q = (.49*math.cos(b),.76,.49*math.sin(b))
    bm = bmesh.new()
    mid_a = (.26*math.cos(a),.875,.26*math.sin(a))
    mid_b = (.26*math.cos(b),.875,.26*math.sin(b))
    v = [bm.verts.new(xyz(t)) for t in [(0,.90,0),mid_a,mid_b,p,q]]
    bm.faces.new((v[0],v[1],v[2])); bm.faces.new((v[1],v[3],v[4],v[2]))
    collect(bm,(0,0,0),'#526582' if i%2 else '#647995')

start('fixture_stand')
box((0,.28,0),(1.12,.56,.42),'#303b51',.035)
box((0,1.34,0),(1.04,1.56,.34),'#3b4860',.04)
for x in (-.49,.49):
    box((x,1.34,.17),(.026,1.46,.025),'#68758d',.01)

start('tactical_frame')
for x in (-.56,.56):
    for z in (-.32,.32):
        rod((x,0,z),(x,.96,z),.035,'#515e75')
        cyl((x,.025,z),.065,.05,'#343f54')
box((0,.55,0),(1.20,.045,.68),'#536078',.015)
start('tactical_panel')
box((0,0,0),(1.36,.08,.98),'#3f4a62',.03)
start('red_stamp')
box((0,.045,0),(.40,.085,.22),'#46536b',.02)
cyl((0,.18,0),.06,.20,'#38465e')
cyl((0,.31,0),.085,.10,'#aa273a',radius2=.07)

start('score_frame')
box((0,0,-.04),(2.02,1.72,.24),'#354361',.05)
box((0,0,.07),(1.86,1.56,.08),'#20283f',.025)
for x in (-.97,.97):
    for y in (-.77,.77):
        cyl((x,y,.09),.022,.018,'#8393aa','z',n=12)

start('calendar_frame')
box((0,0,-.02),(1.12,1.34,.10),'#47394b',.03)
box((0,-.03,.04),(1,1.18,.09),'#e6decb',.02)
for x in (-.32,.32):
    box((x,.59,.06),(.052,.14,.06),'#a8b4c8',.018)

start('siren_body')
box((0,0,-.04),(.26,.26,.16),'#39435e',.035)
cyl((0,.02,.06),.11,.10,'#495473')
cyl((0,.08,.14),.09,.17,'#dc354a','z',n=24)
cyl((0,.08,.23),.068,.015,'#fa6370','z',n=24)

start('team_plaque')
box((0,0,0),(.96,.30,.09),'#332a3a',.025)

start('chart_frame')
box((0,0,0),(1.78,1.18,.10),'#303b57',.03)
for x in (-.84,.84):
    cyl((x,.53,.055),.018,.012,'#8b98ae','z',n=12)

start('sign_stand')
for x in (-.74,.74):
    cyl((x,-.51,0),.035,1.82,'#526680')
    box((x,-1.40,0),(.22,.04,.27),'#394963',.015)
for y in (-.39,.39):
    box((0,y,0),(1.56,.075,.09),'#526680',.02)

for name,col in [('debt_block','#8f1e2c'),('pay_block','#38435e')]:
    start(name)
    box((0,0,0),(.56,.34,.30),col,.03)
    for x in (-.25,.25):
        box((x,0,-.145),(.03,.25,.035),'#69758a',.01)

start('bucket')
# Open vessel with a thick rim, a bottom and a curved metal bail.
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=28,
    radius1=.115, radius2=.15, depth=.26)
collect(bm,(0,0,0),'#4a7eb8')
cyl((0,-.125,0),.115,.018,'#416da0')
for i in range(24):
    a, b = i*math.tau/24, (i+1)*math.tau/24
    rod((.15*math.cos(a),.13,.15*math.sin(a)),
        (.15*math.cos(b),.13,.15*math.sin(b)),.012,'#80a8d0')
for i in range(12):
    a, b = math.pi*i/12, math.pi*(i+1)/12
    rod((.145*math.cos(a),.13+.145*math.sin(a),0),
        (.145*math.cos(b),.13+.145*math.sin(b),0),.012,'#b8c5d4')

for (name,col),(verts,faces) in batches.items():
    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name + '_' + col[1:], mesh)
    obj.data.materials.append(material(col))
    collections[name].objects.link(obj)

# Export each collection at its authored origin. Save editable source first.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'united_sets.blend'))
for name,col in collections.items():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in col.objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = next(iter(col.objects))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name+'.glb'),
        export_format='GLB', use_selection=True, export_yup=True,
        export_cameras=False, export_lights=False)
print('UNITED_SETS_OK', len(collections))
