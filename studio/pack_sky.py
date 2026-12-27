"""Bundle the three original background plates into a local (file:// safe) source."""
from pathlib import Path
from base64 import b64encode
import argparse
import json
import subprocess
import tempfile
root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--web',action='store_true',help='Refresh Pages WebP assets only')
parser.add_argument('--ffmpeg',default='ffmpeg',help='FFmpeg executable with libwebp')
options=parser.parse_args()
if options.web:
    folder=root/'paintings'/'web'
    folder.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        for name in ('north','east','west'):
            src=folder.parent/(name+'.png')
            dst=Path(temp)/(name+'.webp')
            subprocess.run([options.ffmpeg,'-hide_banner','-loglevel','error','-nostdin',
                            '-i',str(src),'-vframes','1','-c:v','libwebp',
                            '-compression_level','5','-q:v','95',str(dst)],check=True)
        for path in Path(temp).glob('*.webp'):
            path.replace(folder/path.name)
    raise SystemExit(0)
plates=[]
for p in ('north','east','west'):
    data=(root/'paintings'/(p+'.png')).read_bytes()
    plates.append('data:image/png;base64,'+b64encode(data).decode('ascii'))
(root.parent/'journey/horizon.js').write_text(
    '// Built from studio/paintings by pack_sky.py\nwindow.sunrisePlates='
    +json.dumps(plates)+';\n',encoding='utf-8')

