"""Encode the two silent 1080p previews with FFmpeg. Use --help for options."""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory


# Keep a hint of peach in the morning sky and the skin midtones. Push the
# darker reflections slightly toward cool blue without whitening the snow.
PRINT = (
    "curves=master='0/0.009 0.16/0.144 0.44/0.45 0.72/0.762 0.90/0.923 1/0.988':"
    "red='0/0.014 0.43/0.416 0.68/0.686 0.86/0.895 1/0.997':"
    "green='0/0 0.4/0.402 0.8/0.809 1/1':"
    "blue='0/0.025 0.35/0.391 0.66/0.687 0.9/0.894 1/0.991',vibrance=intensity=0.04"
)
BUILD = Path(__file__).resolve().parent / 'build'


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=['blender', 'game'])
    parser.add_argument('output', type=Path, nargs='?')
    parser.add_argument('--frames', type=Path, help='Frame directory from render.py or capture.cjs')
    parser.add_argument('--ffmpeg', default='ffmpeg', help='FFmpeg executable')
    parser.add_argument('--neutral', action='store_true', help='Skip the Cycles colour grade')
    args = parser.parse_args()
    cycles = args.kind == 'blender'
    start, count, ext = (1, 264, 'png') if cycles else (0, 960, 'jpg')
    location = args.frames or BUILD / ('cycles' if cycles else 'movie')
    sequence = location / ('f%04d.' + ext)
    for n in range(start, start + count):
        f = location / (f'f{n:04d}.' + ext)
        if not f.is_file() or f.stat().st_size < 1024:
            raise SystemExit(f'Incomplete frame {n}: {f}')
    dest = args.output or Path('AfterSnow.mp4' if cycles else 'Starbell.mp4')
    if dest.suffix.lower() != '.mp4':
        raise SystemExit('Please choose an .mp4 destination')
    filters = []
    if cycles and not args.neutral:
        filters.append(PRINT)
    filters.extend(['scale=out_color_matrix=bt709:out_range=tv', 'format=yuv420p',
                    f'fade=t=out:st={count / 24 - .5}:d=0.5'])
    dest.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=dest.parent) as tmp:
        staged = Path(tmp) / 'preview.mp4'
        run([args.ffmpeg, '-hide_banner', '-loglevel', 'error', '-xerror',
             '-framerate', '24', '-start_number', str(start), '-i', str(sequence),
             '-frames:v', str(count), '-vf', ','.join(filters), '-an',
             '-c:v', 'libx264', '-threads', '5', '-crf', '16', '-preset', 'fast',
             '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
             '-movflags', '+faststart', '-metadata', 'title=星铃物语 · 雪晴 | 风与雪', str(staged)], check=True)
        staged.replace(dest)
    print(dest, count, 'frames at 24 fps')


if __name__ == '__main__':
    main()
