"""Build a single self-contained Pages project, including redirects for bookmarks."""
from hashlib import sha256
from pathlib import Path
import re
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
DIST = Path.cwd() / "dist"


def assemble(dest):
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    (dest / "journey").mkdir()
    assets = set(re.findall(r'(?:href|src)="\./(journey/[\w.-]+\.(?:js|css|svg))"', page))
    if not {"journey/game.js", "journey/field.css"}.issubset(assets):
        raise RuntimeError("Missing game assets")
    for relative in sorted(assets):
        src = ROOT / relative
        if src.is_symlink() or not src.is_file():
            raise RuntimeError(f"Invalid asset {src.name}")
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
    print(f"Built Starbell Valley {version} with {len(assets)} versioned assets")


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
