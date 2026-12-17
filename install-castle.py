"""Publish the continuous realm with the illustrated storybook and Vite village."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parent
CASTLE = ROOT / "castle"
REALM = ROOT / "realm"
DIST = Path("dist")
ASSETS = {".webp", ".avif", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff2", ".woff", ".mp3", ".ogg"}


def public_files():
    # Keep tests, preview-only HTML, scripts for tooling, and source maps out of Pages.
    for src in sorted(CASTLE.rglob("*")):
        rel = src.relative_to(CASTLE)
        if any(part.startswith(".") for part in rel.parts) or src.is_symlink() or not src.is_file():
            continue
        if src.suffix in ASSETS and (len(rel.parts) == 1 or rel.parts[0] == "assets"):
            yield src, rel
        elif len(rel.parts) == 1 and src.suffix in {".css", ".js", ".mjs"}:
            if not any(part in {"test", "spec", "config", "dev"} for part in src.stem.split(".")):
                yield src, rel
    for src in sorted(REALM.iterdir()):
        if src.name.startswith(".") or src.is_symlink() or not src.is_file():
            continue
        if src.suffix in {".js", ".css", ".svg"}:
            yield src, Path("realm") / src.name


def write_page(source, dest, dependencies):
    # Fingerprint the deployed bytes, including any versioned links in nested pages.
    html = source.read_text(encoding="utf-8")
    for rel in dependencies:
        url = "./" + rel.as_posix()
        if url not in html:
            continue
        version = sha256((DIST / rel).read_bytes()).hexdigest()[:12]
        for quote in ('"', "'"):
            html = html.replace(f"{quote}{url}{quote}", f"{quote}{url}?v={version}{quote}")
    (DIST / dest).write_text(html, encoding="utf-8")


def install():
    for directory in (CASTLE, REALM, DIST):
        if not (directory / "index.html").is_file():
            raise SystemExit(f"Missing entry point: {directory}/index.html")
    files = list(public_files())
    paths = [rel for _, rel in files]
    village, storybook = Path("village.html"), Path("storybook.html")
    for rel in [*paths, village, storybook]:
        if (DIST / rel).exists():
            raise SystemExit(f"Expected a fresh Vite build. Refusing to overwrite {rel}.")
    # The village must stay at the same depth for its hashed Vite URLs to resolve.
    (DIST / "index.html").rename(DIST / village)
    for src, rel in files:
        dest = DIST / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        copyfile(src, dest)
    scripts = [rel for rel in paths if rel.suffix in {".js", ".css", ".mjs"}]
    write_page(CASTLE / "index.html", storybook, [*scripts, village])
    write_page(REALM / "index.html", "index.html", [*paths, village, storybook])
    print(f"Installed {len(files)} assets and the realm, storybook and village pages.")


if __name__ == "__main__":
    install()
