"""Install the castle into the finished Vite build, preserving the 3D village."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile

CASTLE = Path(__file__).resolve().parent / "castle"
DIST = Path("dist")
ASSETS = {".webp", ".avif", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff2", ".woff", ".mp3", ".ogg"}


def public_files():
    # Keep tests, preview-only HTML, scripts for tooling, and source maps out of Pages.
    yield Path("index.html")
    for src in sorted(CASTLE.rglob("*")):
        rel = src.relative_to(CASTLE)
        if any(part.startswith(".") for part in rel.parts) or src.is_symlink() or not src.is_file():
            continue
        if src.suffix in ASSETS and (len(rel.parts) == 1 or rel.parts[0] == "assets"):
            yield rel
        elif len(rel.parts) == 1 and src.suffix in {".css", ".js", ".mjs"}:
            if not any(part in {"test", "spec", "config", "dev"} for part in src.stem.split(".")):
                yield rel


def install():
    files = list(public_files())
    if not (CASTLE / "index.html").is_file() or not (DIST / "index.html").is_file():
        raise SystemExit("Expected castle/index.html and the Vite dist/index.html.")
    if (DIST / "village.html").exists():
        raise SystemExit("Expected a fresh Vite build. Refusing to overwrite village.html.")
    for rel in files:
        if rel != Path("index.html") and (DIST / rel).exists():
            raise SystemExit(f"Castle asset would overwrite a village file: {rel}")
    # Keep the village at the same depth so its Vite URLs and links still resolve.
    (DIST / "index.html").rename(DIST / "village.html")
    for rel in files:
        dest = DIST / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        copyfile(CASTLE / rel, dest)
    # GitHub Pages can cache the HTML, CSS, and JS for different lengths
    # of time. The shell must fetch the exact files it was built against.
    index = DIST / "index.html"
    html = index.read_text(encoding="utf-8")
    for rel in [*files, Path("village.html")]:
        if rel.suffix not in {".js", ".css", ".mjs"} and rel.name != "village.html":
            continue
        version = sha256((DIST / rel).read_bytes()).hexdigest()[:12]
        html = html.replace(f'"./{rel}"', f'"./{rel}?v={version}"')
    index.write_text(html, encoding="utf-8")
    print(f"Installed {len(files)} castle files alongside the original village.")


if __name__ == "__main__":
    install()
