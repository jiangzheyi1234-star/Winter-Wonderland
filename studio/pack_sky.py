"""Bundle the three original background plates into a local (file:// safe) source."""
from pathlib import Path
from base64 import b64encode
import json
root=Path(__file__).resolve().parent
plates=[]
for p in ('north','east','west'):
    data=(root/'paintings'/(p+'.png')).read_bytes()
    plates.append('data:image/png;base64,'+b64encode(data).decode('ascii'))
(root.parent/'journey/horizon.js').write_text(
    '// Built from studio/paintings by pack_sky.py\nwindow.sunrisePlates='
    +json.dumps(plates)+';\n',encoding='utf-8')

