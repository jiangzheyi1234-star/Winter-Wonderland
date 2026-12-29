# Full-body rig

The source is the same VRoid Studio beta **Base_Female** sample credited in
the project's third-party notices. The verified SHA-256 is
1995f174f6c8f2211f3c56c9e5fe4f9daf27ee5e648f129479582a259238149b.
The VRM metadata identifies VRoidプロジェクト as author and CC0 as the
licence, and explicitly allows modification and redistribution.

The local build loads gl-matrix, the packed model and the pose solver before
the traveler. See [the licence notices](../../THIRD_PARTY_NOTICES.md).
The original VRM is optional. It is needed only to extract a fresh archive.

## From motion to garments

- `begin` resets the palette in actor space. `lower` retargets each planted
  ankle and knee pole to the calibrated bone lengths. The hip pair and
  spinal base determine a common pelvic frame before either inseam is sewn.
- `torso` and `finish` distribute the chest turn and fit the head to the
  facial coordinate frame. `arm` and `hand` transfer the sleeve swing and
  wrist direction. Pocket openings and bag handles constrain hand targets.
  `complete` propagates remaining transforms in parent order.
- The exposed neck uses the weighted body triangles. The stocking pattern
  binds its rings to triangle intersections in the neutral leg. It eases
  away from the body near folds and joins the existing shoe seam exactly.
  Loose patterns follow the joint frames and the two moving leg axes.
  A new garment needs a cut, allowances and coverage rules. This is not
  an importer for arbitrary clothing files or external animation clips.
- `snowWardrobeRig.anchors()` returns the current humanoid pivots in metres.
  `body()` skins even covered vertices on demand. Copy the result if it
  needs to survive the next draw. The normal path only visits visible
  skin and the vertices needed for the fitted cloth.

## Hand and pocket

`reachArm` solves a shoulder, elbow and wrist using a target and a pole
for the bend plane. In the fitting room `freeWrist` uses coat width and
elbow flexion to set the target. The visible hand and rig share the same
palm direction. Finger curl and thumb opposition are authored separately
in `hands.js`. Regenerate `journey/rig.js` with `python -B studio/rig/hands.py`.

The target and pole follow the idea in the [ozz two-bone IK job](https://github.com/guillaumeblanc/ozz-animation/blob/master/include/ozz/animation/runtime/ik_two_bone_job.h).
The [Cascadeur balance guide](https://cascadeur.com/help/animation_pipeline/physics)
informs the static support check in `test/stance.cjs`. Both checks use local
JavaScript. Neither application is required at runtime. The support estimate
omits the mass of carried items and dynamic forces.

`node test/relaxed-arms.cjs --samples 24` measures the angle between
the forearm and the wrist-to-middle-knuckle vector in both detail modes.
The limits are art targets for the current outfits. Add `--report --source`
followed by a checkout path to measure an earlier pose.

When hanging freely the wool extends over the wrist. The amount depends
on the cut, the inclination of the forearm and the elbow bend. The lining
moves inside the outer shell until it reaches the fixed 18-point seam.
`node test/cuffs.cjs --samples 15 --extra` measures the signed distance
from that seam to the centre of the finished cuff along the forearm. It
also checks intersections between the knit, wool and visible hand. The
coverage requirement applies only to free hands in the fitting room.

In the pocket pose, `journey/welt-fit.js` samples a 13 × 13 patch in the
animated coat's pattern coordinates. The shoulder-to-pocket reach sets
the load. Three constrained points displace the welt down and outward.
Seven alternating XPBD sweeps spread that displacement along warp, weft,
diagonals and longer edges. The side seams and top of the patch stay
fixed. The last row follows the hem of the selected cut.

This is a local quasi-static solve with a reference step of 1/60 s.
The returned pattern feeds the arm target, shell, seams and welt before
existing sleeve contacts. It adds no persistent simulation state across
draws or wardrobe changes. It does not simulate the whole coat or fingers.
See the [source and MIT notice](../../THIRD_PARTY_NOTICES.md).

`node test/pocket.cjs --all --samples 2` checks load transfer, continuity
at the hem, wrist returns and contacts on both meshes. The visual test
`node test/dressing.cjs` exercises undo, persistence, camera restoration
and touch controls. Set `WINTER_REPORT_DIR` for screenshots.

## Bind data

Dimensions are metres in the source T-pose, with +X toward the character's
right, +Y up and −Z forward. Each bone has an original node name, a parent
index, an absolute rest pivot p and its VRM humanoid key in human. The root
has parent −1. The 29 non-humanoid joints have an empty human string.
Bones are in parent-first order. An unanimated child follows its parent.
This matters for the four weighted chest helper joints numbered 5 through 8.
The extra skirt and end joints carry no skin weights.

The inverse bind basis is identity, so an influence transforms a vertex by
subtracting the associated bind pivot, applying the posed bone basis, then
adding its posed world pivot. Blend up to four influences. Each vertex uses
three consecutive entries in positions and normals and four in joints and
weights. The triangle index stream has the original winding. Divide the
index count by three for the triangle count.

| Part | First triangle | Triangles | First vertex | Vertices |
|---|---:|---:|---:|---:|
| body | 0 | 4360 | 0 | 2418 |
| feet | 4360 | 844 | 2418 | 508 |
| hands | 5204 | 2302 | 2926 | 1580 |
| scalp | 7506 | 226 | 4506 | 142 |

The four columns correspond to first, count, start and vertices. Keep
the existing face and finger sculpts for the game. Skip the hand surface
and scalp while drawing when their replacements are visible. The neck
belongs to the body surface. The source skin ends in a 38-edge face opening.
No VRM clothing, textures, hair or face meshes are included.

## Rebuild and verify

Python needs NumPy. The checks also require Node with built-in atob.

~~~sh
python -B studio/rig/body.py
python -B studio/rig/body.py --check
node test/base-body.cjs
node test/humanoid.cjs
node test/mix-and-match.cjs
~~~

To compare the archive with the original verified source, add
--vrm path/to/base-female.vrm to --check. Running --vrm without --check
regenerates the archive and the JavaScript. The archive preserves the
selected source vertices and float weights. The runtime build quantizes
each position to 0.05 mm, normals to signed bytes, and cumulative weights
to 16 bits. The numeric check reads the actual decoded JavaScript arrays.

The independent deformation test exercises elbows, middle fingers, knees
and ankles on each side. It checks mixed influences, seam continuity and
the opposite side's isolation. This validates the input to the animation
system. The humanoid test checks the posed palette, hierarchy, head frame and rendered neck in both detail levels. The outfit test checks all 144 combinations.

## Standing poses

The look direction and the up axis are independent, following the principle
in [ozz-animation's aim job](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/ik_aim_job.cc#L115-L184).
The game inherits yaw about vertical from the torso. The head frame supplies
pitch and one small roll. The fitting clock keeps gaze and facial animation
active without the portrait shoulder turn. No additional runtime is needed.

For the static poses, [Cascadeur's pose balance guide](https://cascadeur.com/help/animation_pipeline/physics)
describes the support condition. Run `node test/stance.cjs --all` to compare
the estimated body centre with the contact area on the sloping lake shore.
This is a static check. The calculation excludes the mass of the bag and
clothing. `node test/eyeline.cjs` also measures the projected eyes in the actual
dressing room, accounting for perspective and the side panel.
