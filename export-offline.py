"""Export the same game as one self-contained HTML file for offline play."""
from base64 import b64encode
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent


def render():
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    scripts = []

    def collect(match):
        path = ROOT / match.group(1)
        source = path.read_text(encoding='utf-8')
        if '</script' in source.lower():
            raise ValueError(f'Unescaped closing tag in {path.name}')
        scripts.append(f'<script>\n{source}\n</script>')
        return ''

    # Inline scripts do not honor defer. Run them at the end of the body in
    # dependency order so the game sees the same complete DOM as on Pages.
    page = re.sub(r'<script defer src="\./(journey/[\w.-]+\.js)"></script>\s*', collect, page)
    if not scripts:
        raise ValueError('No game modules found')
    page = page.replace('</body>', '\n'.join(scripts) + '\n</body>')
    css = (ROOT / 'journey/field.css').read_text(encoding='utf-8')
    page = page.replace('<link rel="stylesheet" href="./journey/field.css">',
                        f'<style>\n{css}\n</style>')
    icon = b64encode((ROOT / 'journey/mark.svg').read_bytes()).decode('ascii')
    page = page.replace('./journey/mark.svg', 'data:image/svg+xml;base64,' + icon)
    if re.search(r'(?:href|src)="\./journey/', page):
        raise ValueError('Unbundled asset found')
    notices = '\n'.join((ROOT / n).read_text(encoding='utf-8')
                        for n in ['LICENSE', 'THIRD_PARTY_NOTICES.md'])
    return page.replace('</head>', '<!--\n' + notices.replace('--', '—') + '\n-->\n</head>')


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'Starbell.html')
    if output.suffix.lower() != '.html' or output.resolve() == ROOT / 'index.html':
        raise SystemExit('Choose an HTML file other than the source index.html')
    output.write_text(render(), encoding='utf-8')
    print('Exported', output, output.stat().st_size, 'bytes')
