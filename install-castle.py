"""Build a single self-contained Pages project, including redirects for bookmarks."""
from hashlib import sha256
from pathlib import Path
import re
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
DIST = Path.cwd() / "dist"


# Keep full PNG originals in the portable edition. Pages serves three
# independently cached WebPs. The browser can fetch them while the rest of
# the deferred scripts are still downloading, including on a project subpath.
def mountain_urls(dest):
    urls = []
    for name in ("north", "east", "west"):
        src = ROOT / "studio" / "paintings" / "web" / (name + ".webp")
        if not src.is_file() or src.is_symlink():
            raise RuntimeError(f"Missing web plate {name}")
        data = src.read_bytes()
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            raise RuntimeError(f"Invalid web plate {name}")
        (dest / "journey" / src.name).write_bytes(data)
        urls.append(f"{src.name}?v={sha256(data).hexdigest()[:12]}")
    return urls


def assemble(dest):
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    (dest / "journey").mkdir()
    assets = set(re.findall(r'(?:href|src)="\./(journey/[\w.-]+\.(?:js|css|svg))"', page))
    if not {"journey/game.js", "journey/field.css", "journey/horizon.js"}.issubset(assets):
        raise RuntimeError("Missing game assets")
    plates = mountain_urls(dest)
    preload = "".join(f'<link rel="preload" as="image" href="./journey/{url}">\n'
                      for url in plates)
    anchor = '<script defer src="./journey/horizon.js">'
    if page.count(anchor) != 1:
        raise RuntimeError("Missing or repeated mountain loader")
    page = page.replace(anchor, preload + anchor, 1)
    for relative in sorted(assets):
        src = ROOT / relative
        if src.is_symlink() or not src.is_file():
            raise RuntimeError(f"Invalid asset {src.name}")
        if relative == "journey/horizon.js":
            names = ", ".join(f'"{url}"' for url in plates)
            data = (f"window.sunrisePlates=[{names}]"
                    ".map(file=>new URL(file,document.currentScript.src).href);\n").encode()
        else:
            data = src.read_bytes()
        (dest / relative).write_bytes(data)
        version = sha256(data).hexdigest()[:12]
        page = page.replace(f'"./{relative}"', f'"./{relative}?v={version}"')
    (dest / "index.html").write_text(page, encoding="utf-8")
    (dest / ".nojekyll").touch()
    version = sha256(page.encode()).hexdigest()[:12]
    # A bookmark must resolve even when opened under a GitHub project subpath.
    for path in ("village.html", "storybook.html", "realm/index.html", "castle/index.html"):
        out = dest / path
        out.parent.mkdir(exist_ok=True)
        url = ("../" if "/" in path else "./") + "?v=" + version
        out.write_text(
            '<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
            f'<title>星铃物语</title><meta http-equiv="refresh" content="0;url={url}">'
            f'<script>location.replace("{url}")</script><a href="{url}">进入星铃物语</a></html>',
            encoding="utf-8")
    print(f"Built Starbell Valley {version} with {len(assets) + len(plates)} versioned assets")


if __name__ == "__main__":
    if DIST.parent not in (ROOT, ROOT / "upstream") or DIST.is_symlink():
        raise SystemExit("Run from the project directory")
    if DIST.exists() and not (DIST / "index.html").is_file() and any(DIST.iterdir()):
        raise SystemExit("Unrecognized dist directory")
    with TemporaryDirectory(dir=DIST.parent) as temp:
        built = Path(temp) / "site"
        built.mkdir()
        assemble(built)
        if DIST.exists():
            DIST.rename(Path(temp) / "previous-build")
        built.rename(DIST)
