"""Render staging studies for the Ronaldo props. Run in Blender background mode."""
import importlib.util
import math
from pathlib import Path
from types import SimpleNamespace

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'stills' / 'ronaldo_prop_review'
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location('props', HERE / 'make_ronaldo_props_claude.py')
props = importlib.util.module_from_spec(spec)
spec.loader.exec_module(props)
args = SimpleNamespace(slab_text='2022 • 16 GOALS')


def mat(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    return m


def cube(name, loc, scale, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name, o.scale = name, scale
    o.data.materials.clear()
    o.data.materials.append(material)
    return o


def sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=loc)
    o = bpy.context.object
    o.name, o.scale = name, scale
    o.data.materials.clear()
    o.data.materials.append(material)
    return o


def figure(x, y, z, shirt, shorts):
    # Neutral scale figures mark standing positions in these studies.
    cube('shirt', (x, y, z + 1.10), (.53, .28, .58), shirt)
    sphere('head', (x, y, z + 1.65), (.23, .21, .27), skin)
    sphere('hair', (x, y + .025, z + 1.82), (.23, .21, .13), hair)
    for side in (-1, 1):
        cube('leg', (x + side * .14, y, z + .42), (.16, .20, .75), shorts)
        cube('boot', (x + side * .14, y - .07, z + .07), (.18, .34, .14), hair)
        cube('arm', (x + side * .34, y, z + 1.08), (.14, .20, .52), shirt)


def setup():
    global skin, hair, red, blue, yellow, white, dark, floor, trim
    props.fresh_scene()
    skin = mat('skin', (.55, .30, .18))
    hair = mat('hair', (.045, .03, .035))
    red = mat('Portugal red', (.65, .035, .055))
    blue = mat('Argentina blue', (.12, .39, .65))
    yellow = mat('Brazil yellow', (.85, .59, .08))
    white = mat('white', (.78, .80, .75))
    dark = mat('navy', (.045, .065, .12))
    floor = mat('slate floor', (.13, .17, .23))
    trim = mat('trim', (.32, .23, .09))
    cube('floor', (0, 0, -.20), (35, 24, .4), floor)
    cube('back wall', (0, 7, 4), (35, .4, 8), dark)
    for x in range(-16, 17, 4):
        cube('wall rib', (x, 6.72, 4), (.13, .18, 8), trim)
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree:
            p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if p:
                m.diffuse_color = p.inputs['Base Color'].default_value


def place(root, xyz):
    root.location = xyz


def camera(target, offset, scale):
    bpy.ops.object.camera_add(location=Vector(target) + Vector(offset))
    cam = bpy.context.object
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = scale
    bpy.context.scene.camera = cam


def render(name):
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree:
            p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if p:
                m.diffuse_color = p.inputs['Base Color'].default_value
    s = bpy.context.scene
    s.render.engine = 'BLENDER_WORKBENCH'
    s.display.shading.light = 'STUDIO'
    s.display.shading.color_type = 'MATERIAL'
    s.display.shading.show_shadows = True
    s.display.shading.show_cavity = True
    s.display.shading.cavity_type = 'BOTH'
    s.display.shading.curvature_ridge_factor = 1.0
    s.display.shading.curvature_valley_factor = 1.0
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = 1280, 720
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'PNG'
    s.render.filepath = str(OUT / (name + '.png'))
    bpy.ops.render.render(write_still=True)


setup()
root, _ = props.make_trophy(args)
root.location = (-1.4, 0, .95)
cube('counter plinth', (-1.4, 0, .45), (1.6, 1.4, .9), dark)
figure(-3.0, .15, 0, red, dark)
source = root.data
for row in range(7):
    for col in range(71):
        o = props.link(f'cup_{row}_{col}', source, at=(-11.4 + col * .32, 4.5, .5 + row * .70))
        o.scale = (.55, .55, .55)
cube('display wall', (-.2, 4.85, 2.9), (24, .3, 5.8), dark)
camera((-.4, 1, 2.6), (7, -23, 8), 13.5)
render('s01_hall')

setup()
root, _ = props.make_scale(args)
place(root, (0, 0, 0))
bpy.data.objects['scale_pivot'].rotation_euler.y = math.radians(8)
for side in ('left', 'right'):
    bpy.data.objects['pan_' + side].rotation_euler.y = -math.radians(8)
bpy.context.view_layer.update()
positions = [(bpy.data.objects[f'pan_left_slot_{i + 1}'].matrix_world.translation.copy(), c)
             for i, c in enumerate((yellow, red, blue))]
positions.append((bpy.data.objects['pan_right_slot_1'].matrix_world.translation.copy(), red))
for p, color in positions:
    figure(p.x, p.y, p.z + .01, color, dark)
camera((0, 0, 3.8), (7, -23, 8), 17)
render('s02_balance')

setup()
root, _ = props.make_slab(args)
place(root, (0, 0, 0))
figure(-4, .5, 0, red, dark)
cube('pillar', (4.6, 1, 2.4), (1.1, 1.1, 4.8), trim)
camera((0, 0, 1.9), (5, -17, 5), 12)
render('s03_slab')

setup()
for x, color, height in [(-2.7, blue, 2.1), (2.7, yellow, 3.2)]:
    for step in range(7):
        h = (step + 1) * height / 7
        cube('step', (x, step * .9 - 3, h / 2), (2.5, .9, h), floor)
    figure(x, .6, height, color, dark)
camera((0, 0, 2.5), (7, -18, 9), 15)
render('s04_ramps')

setup()
root, _ = props.make_tower(args)
place(root, (0, 0, 0))
figure(0, -.85, 8.72, red, dark)
figure(0, -2.35, 3, blue, white)
camera((0, -.5, 5.2), (6, -21, 5), 22)
render('s05_tower')
