# Third-party notices

## Original Christmas Snow Globe scene

- Repository: https://github.com/talizen/christmas-snow-globe
- Pinned revision: `6cdc31ad6b5934070ad3defa957cd719c46580c5`
- License: MIT
- The original project provides the 3D winter village, Christmas tree, animated characters, character walk cycles, couple interactions, entrance animation, rendering and UI code.
- The GitHub Actions workflow fetches this pinned revision, applies the custom Winter Wonderland configuration and publishes its Vite build.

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

## Runtime dependencies

The upstream project declares React, React DOM, Three.js and Vite dependencies in its `package.json` and `package-lock.json`. Their respective licenses and notices remain with their packages in the upstream build process.

## Tevy CC0 3D model assets

The GitHub Actions build downloads and bundles the following pinned v1 LOD0 GLB models from [tevy.dev](https://tevy.dev/):

- Decorated Christmas Tree — 38,926 triangles
- Father Christmas — 27,997 triangles
- Reindeer — 26,998 triangles (three scene instances)
- Sleigh — 13,216 triangles

The model assets are dedicated to the public domain under **CC0 1.0 Universal**. Model metadata and license information: https://tevy.dev/models/christmas-tree, https://tevy.dev/models/santa, https://tevy.dev/models/reindeer, https://tevy.dev/models/sleigh. Pinned model downloads use each asset's `/v1/lod0.glb` URL.
