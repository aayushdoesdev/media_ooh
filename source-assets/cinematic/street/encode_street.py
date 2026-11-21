"""Composite native transparent Blender passes, preserving the static plate.
Only the small car/shadow pass is denoised. Bird wing motion is rendered at 24fps
and masked behind photographic foliage. No optical-flow interpolation is used.
"""
from pathlib import Path
import argparse, subprocess, sys, shutil, importlib.util, json
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[3]
WORK=Path('/tmp/cinematic-street-v9');OUT=ROOT/'public/cinematic/media';SRC=Path(__file__).resolve().parent
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--draft',action='store_true');p.add_argument('--skip-denoise',action='store_true');p.add_argument('--oidn',default='/tmp/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');args=p.parse_args()
meta=json.loads((SRC/'README.json').read_text())
car_box=meta['passes']['carCrop'];bird_box=meta['passes']['birdsCrop']
frames=[1] if args.draft else range(1,meta['nativeFrames']+1)
clean=WORK/'car-clean';clean.mkdir(exist_ok=True);final=WORK/'composite';final.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('oidn',ROOT/'source-assets/cinematic/tools/denoise_frames.py');oidn=importlib.util.module_from_spec(spec);spec.loader.exec_module(oidn)
background=Image.open(WORK/'background.png').convert('RGBA')
# Bright warm sky passes the gull silhouette; dark palm fronds act as holdouts.
region=np.asarray(background.crop(tuple(bird_box)).convert('RGB'),dtype=float)
sky=np.clip((region.min(axis=2)-95)/55,0,1)
for f in frames:
 name=f'{f:04d}.png';raw=WORK/'car'/name;target=clean/name
 if not raw.exists() or not (WORK/'birds'/name).exists():raise SystemExit(f'Missing native pass {f}')
 if not args.skip_denoise:
  oidn.denoise(raw,target,Path(args.oidn),threads=2)
  # Coverage carries Monte-Carlo shadow noise too; denoise it independently.
  alpha_in=clean/'alpha-source.png';alpha_out=clean/'alpha-clean.png'
  Image.open(raw).getchannel('A').convert('RGB').save(alpha_in)
  oidn.denoise(alpha_in,alpha_out,Path(args.oidn),threads=2)
  rgba=Image.open(target).convert('RGBA');rgba.putalpha(Image.open(alpha_out).getchannel('R'));rgba.save(target)
 frame=background.copy();car=Image.open(target).convert('RGBA')
 # The car remains inside the full-opacity core; only the far soft shadow
 # reaches these guard pixels. Feather the crop to avoid a rectangular seam.
 h,w=np.asarray(car.getchannel('A')).shape;yy,xx=np.mgrid[:h,:w]
 edge=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy))/24
 edge=np.clip(edge,0,1);edge=edge*edge*(3-2*edge)
 car.putalpha(Image.fromarray(np.rint(np.asarray(car.getchannel('A'),dtype=float)*edge).astype('uint8')))
 frame.alpha_composite(car,dest=tuple(car_box[:2]))
 bird=Image.open(WORK/'birds'/name).convert('RGBA');a=np.asarray(bird.getchannel('A'),dtype=float);bird.putalpha(Image.fromarray(np.rint(a*sky).astype('uint8')));frame.alpha_composite(bird,dest=tuple(bird_box[:2]))
 frame.convert('RGB').save(final/name)
 print(f'Composite {f}/132',flush=True)
if args.draft:
 frame.convert('RGB').save('/tmp/street-v9-draft.jpg',quality=96,subsampling=0)
 print('Draft /tmp/street-v9-draft.jpg')
else:
 temp=WORK/'street-final.mp4'
 subprocess.run(['ffmpeg','-y','-v','warning','-filter_threads','2','-framerate','24','-i',str(final/'%04d.png'),'-vf','fps=24,tpad=stop_mode=clone:stop=12','-frames:v','144','-an','-c:v','libx264','-threads','2','-preset','slow','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(temp)],check=True)
 pending=OUT/'street.mp4.tmp';shutil.copy2(temp,pending);pending.replace(OUT/'street.mp4')
 Image.open(final/'0001.png').save(OUT/'street.jpg',quality=94,subsampling=0)
 print('Delivered 132 native 24fps foreground samples + 12-frame hold; 6 seconds, forward only.')
