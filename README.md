# Winter Wonderland 🎄

An interactive fairytale Christmas snow globe built with Three.js and WebGL.

## Live demo

After GitHub Pages deployment completes:

https://jiangzheyi1234-star.github.io/Winter-Wonderland/

## Features

- Interactive 3D snow globe scene
- Drag to rotate the globe
- Click the scene to scatter and reassemble stardust
- Animated snowfall with an on/off control
- Auto-rotation toggle
- Original synthesized Christmas-style melody (user-initiated playback)
- Responsive layout for desktop and mobile

## Run locally

The project is a static HTML experience using Three.js ES modules from jsDelivr.

You can serve the repository with any static HTTP server. For example:

```bash
python -m http.server 8080
```

Then open http://localhost:8080.

Opening the HTML as a file may block ES modules in some browsers.

## Deploy

GitHub Actions publishes the repository root to GitHub Pages on every push to `main`.

## Notes

- A modern browser with WebGL support is required.
- Internet access is required to load Three.js from jsDelivr.
- Browsers require a user gesture before audio playback.
- This project is a work in progress; rendering quality and mobile performance should be tested on target devices.

## License

MIT. See [LICENSE](LICENSE).
