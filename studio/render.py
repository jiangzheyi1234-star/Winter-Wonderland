"""Offline Cycles render. Set STAR_DEVICE=OPTIX or CUDA to opt in to Nvidia GPU rendering."""
import bpy,os
from pathlib import Path
sc=bpy.context.scene
engine=os.environ.get('STAR_DEVICE','CPU')
if engine!='CPU':
    options=bpy.context.preferences.addons['cycles'].preferences
    options.compute_device_type=engine;options.refresh_devices()
    for d in options.devices:d.use=d.type==engine
    if not any(d.use for d in options.devices):raise ValueError('No compatible device')
    sc.cycles.device='GPU'
sc.render.engine='CYCLES'
sc.render.use_persistent_data=True
sc.cycles.samples=int(os.environ.get('STAR_SAMPLES','16'))
denoiser=os.environ.get('STAR_DENOISER','OPENIMAGEDENOISE')
if denoiser not in ('OPENIMAGEDENOISE','OPTIX'):
    raise ValueError('STAR_DENOISER must be OPENIMAGEDENOISE or OPTIX')
sc.cycles.denoiser=denoiser
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.025
sc.cycles.use_animated_seed=False
sc.render.resolution_percentage=int(os.environ.get('STAR_PERCENT','100'))
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.compression=12
out=Path(os.environ.get('STAR_FRAMES',Path(__file__).resolve().parent/'build'/'cycles')).resolve()
out.mkdir(exist_ok=True,parents=True)
key=os.environ.get('STAR_KEYS')
frames=list(map(int,key.split(','))) if key else range(sc.frame_start,sc.frame_end+1)
for n in frames:
    dest=out/('f%04d.png'%n)
    if not key and dest.exists() and dest.stat().st_size>50000:continue
    sc.frame_set(n);sc.render.filepath=str(dest)
    bpy.ops.render.render(write_still=True)
    print('Frame',n,'of',sc.frame_end,' | ',dest.stat().st_size,'bytes',flush=True)

