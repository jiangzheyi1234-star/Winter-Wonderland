# Changelog

## 1.0.0 — 2026-12-07

- Rebuilt Winter Wonderland as an original, single-file interactive 3D snow globe.
- Added procedural tree branches, instanced needles, foliage particles, spiral fairy lights and glossy ornaments.
- Added transparent glass, miniature winter village, gifts, dynamic snowfall and star-dust wishes.
- Bundled Three.js r128 and Unreal Bloom modules inline for offline WebGL rendering.
- Added a Canvas fallback and touch-friendly camera controls.
- Replaced the upstream clone/build pipeline with a direct static GitHub Pages deployment.


## 1.1.0 — 2026-12-08

- Reduced final-pass Bloom, global exposure and night environment exposure to prevent highlight clipping.
- Softened the instanced LightTree core, glass shell, particle trails and wish burst while preserving its particle and trail counts.
- Reduced Santa's local fill lights so character details remain visible in the snowy scene.


## 1.2.0 — 2026-12-08

- Replaced the 1,000-instance LightTree with a native high-density particle canopy aligned to the original conical tree.
- Added 18,070 foliage points, 1,550 animated spiral lights, 1,250 ground sparks and 175 fireflies on desktop (21,045 points total); mobile uses a lighter 17,020-point profile.
- Kept the original textured tree mesh, baubles, star, garlands, snow village, Santa, reindeer, sleigh and interactions.
- Used GPU shader animation and a small number of point-cloud draw calls to keep the dense tree efficient.


## 1.3.0 — 2026-12-08

- Fixed particle visibility: the original foliage particles were mostly hidden behind the opaque tree canopy.
- Added a dedicated outer particle shell (7,000 desktop / 3,500 mobile) positioned just beyond the conical tree surface.
- Increased point size and contrast moderately, added more visible twinkle and a slow animated flow along the spiral lights.
- Increased the desktop composition to 28,045 points while keeping a 20,520-point mobile profile; Bloom settings remain restrained to avoid the previous overexposure.
