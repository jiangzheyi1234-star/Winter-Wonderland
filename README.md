# Winter Wonderland

An original, single-file interactive 3D Christmas snow globe.

**Live experience:** https://jiangzheyi1234-star.github.io/Winter-Wonderland/

## What is in the scene

- Procedural conifer built from **5,460 instanced needles**, **6,200 foliage points** and 140 curved branch structures
- A rising gold garland with **168 animated fairy lights**, 42 glossy ornaments and a beveled star
- A transparent glass hemisphere with specular arcs, metallic trim and an enamel pedestal
- Procedural snowdrifts, four miniature winter cottages, fir trees, a winding cobblestone lane, timber fences, lanterns, a snowman and gift boxes
- Drifting firefly motes and chimney wisps, plus a slow cinematic camera dolly during the opening
- 520 snow particles inside the globe, 950 foreground/background flakes and 1,500 distant stars
- Three.js WebGL rendering, ACES tone mapping, shadow maps and Unreal Bloom
- A Canvas renderer fallback when WebGL is unavailable
- Original synthesized bell music; no external image or audio assets

## Interaction

| Input | Action |
|---|---|
| Drag | Rotate the snow globe |
| Mouse wheel | Zoom in / out |
| Two-finger pinch | Zoom on touch screens |
| Click the scene / **许愿** | Trigger a star-dust burst |
| **飘雪** | Toggle snowfall |
| **自动旋转** | Toggle slow rotation |
| **灯光模式** | Aurora → Champagne → Ice Blue |
| **音乐** | Toggle the original synthesized chime |
| **全屏** | Enter / exit fullscreen |

Keyboard shortcuts: `Space` rotation, `S` snow, `W` wish, `R` reset view, `M` music.

## Run locally

Open `index.html` directly in a modern browser. The file embeds Three.js r128 and its post-processing modules, so the WebGL version does not need a build step or network access. If WebGL is unavailable, the page falls back to its Canvas renderer.

## Deployment

GitHub Actions publishes `index.html` to GitHub Pages whenever a commit is pushed to `main`. The workflow is in `.github/workflows/deploy.yml`.

## Visual research

The implementation uses original scene code and procedural geometry. Its visual direction was informed by studying:
- [simmszh/christmas_tree](https://github.com/simmszh/christmas_tree) — dense foliage/light particles and a spiral garland
- [talizen/christmas-snow-globe](https://github.com/talizen/christmas-snow-globe) — miniature winter-world composition, glass, lighting and camera interaction

No project source code, images, or audio files from those references are bundled here.

## Third-party software

Three.js r128 is embedded in the HTML under the MIT License. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
