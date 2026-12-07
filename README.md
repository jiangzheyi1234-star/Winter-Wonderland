# Winter Wonderland 🎄

An interactive fairytale Christmas snow-globe experience published with GitHub Pages.

## Live experience

https://jiangzheyi1234-star.github.io/Winter-Wonderland/

## Current scene foundation

This repository's Pages workflow builds and publishes the full scene from **[talizen/christmas-snow-globe](https://github.com/talizen/christmas-snow-globe)**. The upstream project provides a complete React + Vite + Three.js snow-globe experience, including the miniature winter village, animated tree entrance, snowfall, camera controls, scene settings and photo mode.

The upstream project is MIT-licensed. Its source and license notices are fetched during CI; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Build and deploy

GitHub Actions:
1. Checks out this repository.
2. Clones the upstream scene source.
3. Installs Node.js 22 dependencies.
4. Runs `npm run build`.
5. Publishes the generated `dist/` directory to GitHub Pages.

Every push to `main` triggers a new deployment.

## Local development

To run the current full scene locally:

```bash
git clone https://github.com/talizen/christmas-snow-globe.git
cd christmas-snow-globe
npm install
npm run dev
```

## Project direction

The goal of this repository is to customize the scene into a Chinese fairytale Christmas experience, with the greeting:

**愿所有美好如约而至**

Planned customization includes original intro choreography, particle interactions, audio controls, mobile performance tuning and Chinese UI.

## License

This repository's original configuration and documentation are MIT-licensed. The current scene foundation is provided by the upstream project under its MIT license; preserve its copyright and license notices when redistributing.
