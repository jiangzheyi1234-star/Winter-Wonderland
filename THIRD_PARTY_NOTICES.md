# Third-party notices

## Starbell Valley · After the Snow

This local edition runs from `index.html` and the native WebGL 2 / Canvas modules in `journey/`. Its offline export embeds the same files, with no libraries or artwork loaded from the network. The three original mountain panoramas were created using the built-in image generation tool. See `studio/paintings/PROMPTS.md` for the source images and the prompts used. Blender, Playwright and FFmpeg are authoring or verification tools and are not bundled in the game.

The notices below document earlier versions and reference material. The current entry point does not load the historical snow-globe code, particle-tree experiments, React or Three.js.

## Cloth fitting at the pocket

The distance projection in `journey/welt-fit.js` is a JavaScript port of [XPBD::solve_DistanceConstraint](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics/blob/master/PositionBasedDynamics/XPBD.cpp) from [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics). The source file's Git blob is `1efa560e6caf7e44d2140e9dd6c5717b78b1bf0f`. The patch topology, hand load and pattern-space transfer are local to this game.

> The MIT License (MIT)
>
> Copyright (c) 2015-present, PositionBasedDynamics contributors
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## Body and motion in the 初绒 edition

The body, feet, hand and scalp vertices, the bind skeleton and the skin weights in `studio/rig/body.npz` are extracted from the same CC0 VRoid Studio beta Base_Female file identified below. The game uses a compact local build, `journey/base-body.js`. The source model's clothing, textures and hair are excluded. See the [body compiler notes](studio/rig/README.md).

[gl-matrix 3.4.4](https://github.com/toji/gl-matrix/tree/v3.4.4) is bundled locally as `journey/gl-matrix.js`. It supplies vector, quaternion and matrix operations for the pose and skin. The MIT licence and copyright notice are included in that file and reproduced here.

> Copyright (c) 2015-2025, Brandon Jones, Colin MacKenzie IV.
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in
> all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
> THE SOFTWARE.

## Facial base geometry in the 回眸 edition

The source for the skin topology and the initial facial shape deltas is **Base_Female** by VRoid Project, pixiv Inc., from the beta version of VRoid Studio. The source VRM declares CC0 in its metadata. See [pixiv's beta sample model terms](https://vroid.pixiv.help/hc/ja/articles/4402614652569), the [Base_Female mirror](https://handy.moe/3d/base-female/) and [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

The input file was `base-female.vrm` with SHA-256 `1995f174f6c8f2211f3c56c9e5fe4f9daf27ee5e648f129479582a259238149b`. The source archive contains the extracted numeric data in `studio/rig/base.npz`. The compiler selects two skin patches, reshapes the head, lips and eyelids, and produces the two detail levels and sparse expression controls in `journey/rig.js`. The game supplies its own eyes, hair, face painting, costume, motion, and rendering. It makes no runtime request for the source VRM or any remote model. This credit addresses this specific beta sample only.

## Hand geometry in the 雾灰 edition

The hands use the same **Base_Female** beta VRM by VRoid Project, pixiv Inc. (CC0 1.0, SHA-256 as above). The selected right-hand skin, skinning weights and bind joints are stored in `studio/rig/hands.npz`. The compiler retains the connected skin patch, welds UV seams and omits separate nail shells. It fits the wrist to the cuff, adjusts the finger pivots and adds original vertex colours for the knuckles and nail beds. The game mirrors that patch and animates both hands independently. No external textures or separate model loader are required.

Run `python -B studio/rig/sculpt.py` to rebuild both the face and hands in `journey/rig.js` from the included numeric sources. Use `python -B studio/rig/hands.py` for a hand-only rebuild. Both compilers also accept `--vrm path/to/base-female.vrm` to re-extract their data from the verified source file.

## Original Christmas Snow Globe scene

- Repository: https://github.com/talizen/christmas-snow-globe
- Pinned revision: `6cdc31ad6b5934070ad3defa957cd719c46580c5`
- License: MIT
- The original project provides the 3D winter village, Christmas tree, animated characters, character walk cycles, couple interactions, entrance animation, rendering and UI code.
- An older GitHub Actions workflow fetched this pinned revision, applied the custom Winter Wonderland configuration and published its Vite build.

The original project's MIT license:

```text
MIT License

Copyright (c) Talizen Motion and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

## Historical runtime dependencies

The upstream project declares React, React DOM, Three.js and Vite dependencies in its `package.json` and `package-lock.json`. Their respective licenses and notices remain with their packages in the upstream build process.

## Visual reference: low-poly Santa's sleigh

- Reference page: https://sketchfab.com/3d-models/animated-low-poly-santas-sleigh-with-reindeers-30382fc360644877927c647677150418
- Creator shown on the reference page: julija.pesticek
- The Sketchfab model is used only as a broad visual and interaction reference. Its model files, textures and animation data are not included in this repository.
- The Santa, two reindeer, sleigh, gifts, harness and interactions in Winter Wonderland are original Three.js geometry and animation code written for this project.

## High-density particle-tree visual reference

- Reference repository: https://github.com/simmszh/christmas_tree
- Its README describes a 15,518-element composition of foliage points, spiral lights, ornaments and ground sparks.
- Winter Wonderland uses an independent native Three.js implementation in `particle-tree.js`, fitted to the snow-globe tree dimensions. It reimplements the publicly described branch-whorl / needle-cloud distribution and the visual techniques of additive point sprites, spiral lights and twinkling ornaments.
- No source files, generated HTML, vendor bundles, textures or assets from the reference repository are copied. The reference repository did not expose an explicit license file at the revision inspected; it is credited as a visual and technical reference only.
