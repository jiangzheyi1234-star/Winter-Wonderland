# Winter Wonderland 🎄

A customized edition of the original interactive Christmas Snow Globe. This project deliberately preserves the original 3D winter village, the two walking characters, their animations, and their relationship interactions.

**Live experience:** https://jiangzheyi1234-star.github.io/Winter-Wonderland/

## What is preserved from the original scene

- Two fully animated 3D characters with their original clothing, walk cycles, footprints, breath and idle gestures
- Original character interactions: hand-holding, hugging, watching the tree together, dancing, and independent wandering
- Original Christmas tree, gifts, snowy island, village houses, forest, lanterns, sled and reflective ice
- Original 13-second staged entrance animation: the island, tree, decorations, gifts, village details, characters and lights appear in sequence
- Original keyboard movement, mobile joystick, camera orbit/zoom, snow and scene controls

## Winter Wonderland customizations

- Default two-person autonomous stroll mode: both characters choose walkable destinations around the tree, pause and look toward the tree; keyboard/mobile joystick can still take over the lead character
- Chinese greeting: **愿所有美好如约而至**
- Fairytale night-sky lighting, snowfall and slow camera rotation by default
- Settings panel folded initially to keep the scene unobstructed; reopen it with the **布置** button
- Opening animation plays automatically on first load

## Romantic Bilibili soundtrack

The project embeds the matching Bilibili video for Karencici — **爱你但说不出口**:

- Video: https://www.bilibili.com/video/BV1bS42197xd/
- Embedded player: https://player.bilibili.com/player.html?bvid=BV1bS42197xd

The player requests muted autoplay on page load where the browser permits it. The entrance button or the **开启爱情音乐** button then requests playback with sound. Browser autoplay policies may still require tapping the Bilibili player's own play control. Playback is subject to Bilibili availability, account/region restrictions and the uploader's embed settings.

The tree dedication is **永远爱小张**.

## Controls

- Desktop: WASD / arrow keys to walk, Shift to run, drag to orbit, wheel to zoom
- Mobile: use the on-screen joystick to move the lead character; drag to rotate the camera; pinch to zoom
- The **布置** panel lets you change the two characters' appearance and choose hand-holding, hug, watching the tree, dancing or independent wandering
- The top controls replay the entrance, toggle rotation and open photo mode

## Build and deployment

GitHub Actions restores the upstream scene at a pinned source revision, applies only the Winter Wonderland configuration and the additional two-person stroll behavior, runs the original Vite production build, and publishes `dist/` to GitHub Pages.

The scene source is pinned to:
- Upstream: https://github.com/talizen/christmas-snow-globe
- Revision: `6cdc31ad6b5934070ad3defa957cd719c46580c5`

To reproduce locally:

```bash
git clone https://github.com/talizen/christmas-snow-globe.git
cd christmas-snow-globe
npm ci
npm run dev
```

For the customized GitHub Pages build, see `.github/workflows/deploy.yml`.

## Credits and license

The original scene and its 3D character animation are by the authors of [talizen/christmas-snow-globe](https://github.com/talizen/christmas-snow-globe), licensed under MIT. This repository's customization workflow and documentation are also MIT-licensed. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
