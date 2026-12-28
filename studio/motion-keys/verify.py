"""Check a reopened Blender study and its JavaScript output without saving."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from export import export
from score import MODES


def hand_point(ctrl):
    guide = next(ob for ob in ctrl.children_recursive if ob.name.startswith("Mitten")
                 and ob.parent.parent.location.x > 0)
    return guide.matrix_world.translation.copy()


study = Path(bpy.data.filepath)
js = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
scene = bpy.context.scene
controls = [bpy.data.objects["Leap."+mode] for mode in MODES]
drivers = [curve.driver for ob in scene.objects if ob.animation_data
           for curve in ob.animation_data.drivers]
assert len(drivers) >= 60
points = []
for frame in [1, 6, 13, 18, 26, 40, 46, 52, 67]:
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    invalid = [(d.is_valid,d.is_simple_expression,d.expression) for d in drivers if not (d.is_valid and d.is_simple_expression)]
    assert not invalid, invalid[:3]
    points.append([hand_point(ctrl) for ctrl in controls])
    print(frame, [tuple(round(x,3) for x in p) for p in points[-1]], controls[0]["guideHeight"])
for i in range(len(controls)):
    assert (points[4][i]-points[0][i]).length > 1.15
    assert (points[2][i]-points[1][i]).length > .24

with TemporaryDirectory(dir=study.parent) as folder:
    test = Path(folder)/"leap.js"
    export(test)
    assert test.read_bytes() == js.read_bytes(), "Runtime does not match the opened actions"
    # Prove that moving a real Bezier key updates both the preview rig and
    # the export. This edit exists only in memory and is never saved.
    stand = controls[0]
    curve = stand.animation_data.action.fcurves.find('["frontArm"]')
    key = min(curve.keyframe_points, key=lambda k: abs(k.co.x-11))
    scene.frame_set(11)
    before = hand_point(stand)
    key.co.y += .13
    curve.update()
    stand.animation_data.action.update_tag()
    scene.frame_set(9)
    scene.frame_set(11)
    bpy.context.view_layer.update()
    delta = (hand_point(stand)-before).length
    assert delta > .02, f"Wrist did not follow the edited key ({delta})"
    export(test)
    assert test.read_bytes() != js.read_bytes()
    print("Verified", len(drivers), "drivers, byte-identical export and edited wrist",
          round(delta*1000, 2), "mm")
