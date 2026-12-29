"""Export the same game as one self-contained HTML file for offline play."""
import argparse
from base64 import b64encode
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent


def render(portrait=False, lake=False, motion=False, outfit=False, pocket=False, wardrobe=False, dress=False):
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    if pocket or wardrobe or dress:
        outfit = True
    if motion or outfit:
        if portrait or lake or (motion and outfit):
            raise ValueError('Choose one starting camera')
        view = 'dress' if dress else 'wardrobe' if wardrobe else 'outfit' if outfit else 'motion'
        look = ' data-look="pocket"' if pocket else ''
        page = page.replace('<html lang="zh-CN">', f'<html lang="zh-CN" data-view="{view}"{look}>', 1)
        if f'data-view="{view}"' not in page:
            raise ValueError(f'{view} entry point unavailable')
    elif portrait or lake:
        scene = ' data-scene="lake"' if lake else ''
        page = page.replace('<html lang="zh-CN">', f'<html lang="zh-CN" data-view="portrait"{scene}>', 1)
        if 'data-view="portrait"' not in page:
            raise ValueError('Portrait entry point unavailable')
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
    for name in ('field', 'dress'):
        css = (ROOT / f'journey/{name}.css').read_text(encoding='utf-8')
        page = page.replace(f'<link rel="stylesheet" href="./journey/{name}.css">',
                            f'<style>\n{css}\n</style>')
    icon = b64encode((ROOT / 'journey/mark.svg').read_bytes()).decode('ascii')
    page = page.replace('./journey/mark.svg', 'data:image/svg+xml;base64,' + icon)
    if re.search(r'(?:href|src)="\./journey/', page):
        raise ValueError('Unbundled asset found')
    notices = '\n'.join((ROOT / n).read_text(encoding='utf-8')
                        for n in ['LICENSE', 'THIRD_PARTY_NOTICES.md'])
    return page.replace('</head>', '<!--\n' + notices.replace('--', '—') + '\n-->\n</head>')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, nargs='?', default=Path('Starbell.html'))
    parser.add_argument('--portrait', action='store_true', help='Open with the reversible portrait camera')
    parser.add_argument('--lake', action='store_true', help='Open in the clean, temporary lakeside portrait')
    parser.add_argument('--motion', action='store_true', help='Open in the non-saving movement rehearsal')
    parser.add_argument('--pocket', action='store_true', help='Start the outfit view with one hand in the coat pocket')
    parser.add_argument('--wardrobe', action='store_true', help='Start in the full-length fitting room with all four garment slots open')
    parser.add_argument('--outfit', action='store_true', help='Open in the reversible full-body outfit view')
    parser.add_argument('--dress', action='store_true', help='Open the dressing room with live preview and favourites')
    args = parser.parse_args()
    output = args.output
    if output.suffix.lower() != '.html' or output.resolve() == ROOT / 'index.html':
        raise SystemExit('Choose an HTML file other than the source index.html')
    output.write_text(render(args.portrait, args.lake, args.motion, args.outfit, args.pocket, args.wardrobe, args.dress), encoding='utf-8')
    print('Exported', output, output.stat().st_size, 'bytes')
