"""Build three original editable actions and the live pose study.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  --python studio/motion-keys/build.py -- study.blend journey/leap.js
"""
from math import cos, sin, sqrt, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
from score import END, FPS, GROUPS, MODES, PUSH, STRIKE, TABLES
from export import export

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Windrise | Leap poses"
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, END + 1
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.render.resolution_x, scene.render.resolution_y = 1200, 672
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("Soft skylight")
scene.world.color = (.38, .47, .59)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'PNG'
scene.render.film_transparent = False
scene["action_instructions"] = "Select Leap.Stand, Leap.Stride or Leap.Sprint; edit custom property channels in Graph Editor."
for index, label in [(1,"Input"),(6,"Load"),(9,"Push"),(15,"Drive"),(26,"Float"),
                     (39,"Reach"),(46,"Touch"),(51,"Catch"),(61,"Rebound"),(67,"Reset")]:
    scene.timeline_markers.new(label, frame=index)


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


stage = collection("01 • Floor and camera")
controls = collection("02 • EDIT ACTIONS HERE")
group = stage


def material(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.roughness = .8
    return mat


ink = material("Ink", (.046, .082, .162))
felt = material("Felt", (.118, .22, .347))
near = material("Leading knee", (.087, .485, .526))
far = material("Swing arm", (.81, .31, .16))
glove = material("Joint", (.37, .168, .133))
porcelain = material("Warm canvas", (.93, .693, .478))
ground = material("Snow card", (.706, .787, .841))
trace = material("Timing band", (.354, .533, .646))


def obj(name, data=None, parent=None, at=(0, 0, 0), owner=None):
    item = bpy.data.objects.new(name, data)
    (owner or group).objects.link(item)
    item.parent = parent
    item.location = at
    if data is None:
        item.empty_display_size = .018
    return item


def drive(ob, path, axis, ctrl, expression, *names):
    fc = ob.driver_add(path, axis)
    d = fc.driver
    d.type = 'SCRIPTED'
    for field in names:
        v = d.variables.new()
        v.name = field
        v.type = 'SINGLE_PROP'
        v.targets[0].id = ctrl
        v.targets[0].data_path = f'["{field}"]'
    d.expression = expression


def shape(name, parent, at, profile, mat, n=16):
    mesh = bpy.data.meshes.new(name)
    verts = [(rx*cos(tau*i/n), ry*sin(tau*i/n), z) for z, rx, ry in profile for i in range(n)]
    faces = [tuple(reversed(range(n)))]
    for k in range(len(profile)-1):
        for i in range(n):
            a, b = n*k+i, n*k+(i+1)%n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(len(verts)-n, len(verts))))
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj(name, mesh, parent, at)


def limb(name, root, xyz, length, r, color):
    return shape(name, root, xyz, [(-length, .54*r, .54*r), (-length+.019, .81*r, .81*r),
                 (-.047, r, r), (-.012, .83*r, .83*r), (0, .46*r, .46*r)], color)


def ball(name, root, xyz, r, color):
    return shape(name, root, xyz, [(r*sin(i*tau/24), r*cos(i*tau/24), r*cos(i*tau/24))
                                    for i in range(-6, 7)], color)


def flight_height(frame, push):
    # Reference guide only. Terrain and actual flight belong to the game.
    gravity = 23.45
    launch = sqrt(2*gravity*1.32+(gravity*push/5)**2)-gravity*push/5
    length = push + launch/gravity + sqrt(2*1.32/gravity)
    t = frame/STRIKE*length
    if t < push:
        return launch*push/5*(t/push)**5
    free = t-push
    return max(0, launch*push/5+launch*free-.5*gravity*free**2)


def action(index, pos):
    name = MODES[index]
    ctrl = obj("Leap."+name, owner=controls, at=pos)
    ctrl.empty_display_type = 'CIRCLE'
    ctrl.empty_display_size = .67
    ctrl.show_in_front = True
    ctrl["push_seconds"] = PUSH[index]
    ctrl.id_properties_ui("push_seconds").update(min=.06, max=.155,
        description="Seconds from button press to the end of the accelerating push")
    for (label, fields), takes in zip(GROUPS.items(), TABLES, strict=True):
        for t, *values in takes[index]:
            for field, value in zip(fields.split(), values, strict=True):
                ctrl[field] = float(value)
                ctrl.keyframe_insert(data_path=f'["{field}"]', frame=t+1, group=label)
    for frame in range(END+1):
        ctrl["guideHeight"] = float(flight_height(frame, PUSH[index]))
        ctrl.keyframe_insert(data_path='["guideHeight"]', frame=frame+1, group="08 Guide only")
    track = ctrl.animation_data.action
    track.name = name+" | Jump phrasing"
    track.use_fake_user = True
    for fc in track.fcurves:
        for key in fc.keyframe_points:
            key.interpolation = 'BEZIER'
            key.handle_left_type = key.handle_right_type = 'AUTO_CLAMPED'
        fc.update()
    return ctrl


def figure(ctrl):
    hips = obj("Pelvis", parent=ctrl)
    drive(hips, "location", 0, ctrl, "shift", "shift")
    drive(hips, "location", 1, ctrl, "sit", "sit")
    drive(hips, "location", 2, ctrl, ".998+guideHeight-drop", "guideHeight", "drop")
    drive(hips, "rotation_euler", 2, ctrl, "hip", "hip")
    shape("Belt", hips, (0,0,0), [(-.05,.134,.084),(.01,.146,.096),(.061,.115,.08)], ink)
    tor = obj("Torso", parent=hips)
    drive(tor, "rotation_euler", 0, ctrl, "lean*2.04", "lean")
    drive(tor, "rotation_euler", 2, ctrl, "-hip-twist", "hip","twist")
    shape("Coat", tor, (0,0,0), [(.047,.113,.082),(.195,.131,.096),(.371,.174,.115),
          (.438,.194,.093),(.489,.078,.061)], felt)
    shape("Collar", tor, (0,0,.501), [(-.05,.119,.091),(.01,.114,.096),(.041,.096,.086)], far)
    head = ball("Head", tor, (0,-.016,.651), .134, porcelain)
    head.scale = (.8, .961, 1.119)
    drive(head, "rotation_euler", 0, ctrl, "-lean*2.04-chin", "lean", "chin")
    shape("Hair", head, (0,.004,0), [(.023,.137,.137),(.062,.13,.13),(.092,.11,.11),
          (.12,.082,.082),(.14,.04,.04)], ink)
    ball("Nose", head, (0,-.128,-.017), .017, porcelain)
    lips = ball("Breath", head, (0,-.121,-.052), .012, ink)
    lips.scale.x = 1.66
    drive(lips, "scale", 2, ctrl, ".104+2.6*exhale", "exhale")
    for s in (-1, 1):
        eye = ball("Gaze", head, (s*.054,-.117,.004), .009, ink)
        drive(eye, "location", 2, ctrl, ".004+.028*sight", "sight")
        drive(eye, "scale", 2, ctrl, "1-.55*brace", "brace")
        arm = "front" if s == 1 else "rear"
        upper = limb("Upper arm", tor, (s*.177,0,.432), .247, .053, far if s==1 else felt)
        drive(upper, "rotation_euler", 0, ctrl, arm+"Arm", arm+"Arm")
        drive(upper, "rotation_euler", 1, ctrl, f"{-s}*(.224+{arm}Open)", arm+"Open")
        lower = limb("Forearm", upper, (0,0,-.247), .25, .05, far if s==1 else felt)
        drive(lower, "rotation_euler", 0, ctrl, "-"+arm+"Elbow", arm+"Elbow")
        hand = limb("Mitten", lower, (0,0,-.25), .111, .038, glove)
        drive(hand, "rotation_euler", 0, ctrl, "-"+arm+"Hand", arm+"Hand")
        leg = "lead" if s==-1 else "trail"
        color = near if s==-1 else ink
        thigh = limb("Thigh", hips, (.086*s,0,0), .45, .073, color)
        shin = limb("Shin", thigh, (0,0,-.45), .45, .057, color)
        boot = shape("Boot", shin, (0,-.059,-.45), [(-.12,.049,.124),(-.076,.061,.127),
                     (-.034,.046,.099),(.022,.042,.046)], glove)
        params = (leg+"Y",leg+"Z",leg+"Toe","drop","sit")
        height = f"(.874-drop-{leg}Y-.142*sin({leg}Toe))"
        depth = f"({leg}Z-sit-.116*sin({leg}Toe))"
        bend = f"acos(min(1,sqrt({height}*{height}+{depth}*{depth})/.9))"
        align = f"atan2({depth},{height})"
        drive(thigh, "rotation_euler", 0, ctrl, align+"-"+bend, *params)
        drive(shin, "rotation_euler", 0, ctrl, "2*"+bend, *params)
        drive(boot, "rotation_euler", 0, ctrl, leg+"Toe-"+align+"-"+bend, *params)


for idx, mode in enumerate(MODES):
    group = collection(f"0{idx+3} • {mode} blocking")
    pos = Vector((.551, 1.862, 0))*(idx-1)
    control = action(idx, pos)
    figure(control)
    shape("Contact patch", None, pos, [(-.019,.649,.649),(-.014,.649,.649)], trace, 64)

group = stage
shape("Floor", None, (0,0,0), [(-.1,40,40),(-.023,40,40)], ground)
target = Vector((0,0,1.56))
cam = obj("Pose camera", bpy.data.cameras.new("Ortho"), at=(9,-2.7,2.96))
cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type, cam.data.ortho_scale = 'ORTHO', 6.86
scene.camera = cam
for i, name in enumerate(MODES):
    text = bpy.data.curves.new("Action legend", 'FONT')
    text.body = f"{i+1:02}   /   {name.upper()}"
    text.align_x = 'CENTER'
    text.size = .098
    text.space_character = 1.12
    text.materials.append(ink)
    pos = Vector((.551, 1.862, 0))*(i-1) + Vector((.844, -.251, .011))
    label = obj("Legend | "+name, text, at=pos)
    label.rotation_euler = cam.rotation_euler
for name, loc, power, size in [("Key", (2,-4,7), 600, 5), ("Rim", (-3,5,4), 410, 3)]:
    lamp = obj(name, bpy.data.lights.new(name, 'AREA'), at=loc)
    lamp.data.energy, lamp.data.shape, lamp.data.size = power, 'DISK', size
    lamp.rotation_euler = (target-lamp.location).to_track_quat('-Z','Y').to_euler()

notes = bpy.data.texts.new("START HERE")
notes.write("""Windrise  /  Jump study

Three independent actions, arranged as Stand, Stride, Sprint.
Select an object in 02, open Graph Editor and edit its custom property keys.
The timing strip and reference rigs use 60 frames per second. Contact is frame 46.
Group 07 controls gaze, chin, lid tension and exhalation.
The world path in group 08 is only a guide. The game solves floor and roof contact.
Save a new .blend and run studio/motion-keys/export.py on it to update leap.js.
No external assets, scripts or plug-ins are needed for preview or editing.
""")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.shading.show_shadows = True
        if area.type == 'DOPESHEET_EDITOR' and area.height > 100:
            area.type = 'GRAPH_EDITOR'
control.select_set(True)
bpy.context.view_layer.objects.active = control
scene.frame_set(18)
bpy.context.view_layer.update()
drivers = [fc for ob in scene.objects if ob.animation_data for fc in ob.animation_data.drivers]
invalid = [(fc.data_path,fc.driver.expression) for fc in drivers
           if not fc.driver.is_valid or not fc.driver.is_simple_expression]
assert not invalid, invalid
print("Editable preview drivers",len(drivers))
dest, script = sys.argv[sys.argv.index("--")+1:]
dest = Path(dest).resolve()
dest.parent.mkdir(parents=True, exist_ok=True)
if dest.exists():
    raise FileExistsError("Use a fresh name to keep existing hand-edited actions intact")
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
export(script)
