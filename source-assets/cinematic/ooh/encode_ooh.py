"""Composite and encode144 genuinely rendered24fps car/shadow frames.
No motion interpolation, frame blending or endpoint dissolve is used.
"""
from pathlib import Path
import argparse,importlib.util,subprocess,time,hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[3];SRC=Path(__file__).resolve().parent
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--oidn',default='/tmp/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');p.add_argument('--wait',action='store_true');p.add_argument('--draft',action='store_true');a=p.parse_args()
spec=importlib.util.spec_from_file_location('native_denoiser',SRC.parent/'tools/denoise_frames.py');den=importlib.util.module_from_spec(spec);spec.loader.exec_module(den)
work=Path('/tmp/cinematic-ooh-native-clean');work.mkdir(exist_ok=True);rawcomp=Path('/tmp/cinematic-ooh-native-composite');rawcomp.mkdir(exist_ok=True)
basepath=SRC/'background.png';baseclean=work/'background.png'
signature=hashlib.sha256(basepath.read_bytes()).hexdigest();stamp=work/'background.sha256'
if not baseclean.exists() or not stamp.exists() or stamp.read_text()!=signature:
 den.denoise(basepath,baseclean,Path(a.oidn),2);stamp.write_text(signature)
base=Image.open(baseclean).convert('RGBA');W,H=base.size
frames=[72] if a.draft else range(1,145)
for f in frames:
 source=Path('/tmp/cinematic-ooh-native')/f'{f:04}.png'
 if a.draft and not source.exists():source=Path('/tmp/ooh-native-draft.png')
 for attempt in range(180):
  try:
   overlay=Image.open(source).convert('RGBA');overlay.load();break
  except (FileNotFoundError,OSError):
   if not a.wait and not a.draft:raise
   time.sleep(2)
 else:raise RuntimeError(f'Frame timed out: {source}')
 w,h=overlay.size
 if w!=W:raise ValueError('Foreground width must match camera background')
 box=(0,H-h,W,H);ground=base.crop(box);ground.alpha_composite(overlay)
 inputcrop=rawcomp/f'{f:04}.png';outputcrop=rawcomp/f'{f:04}-clean.png';ground.convert('RGB').save(inputcrop)
 den.denoise(inputcrop,outputcrop,Path(a.oidn),2)
 clean=Image.open(outputcrop).convert('RGBA')
 # Blend only a narrow static strip at the render-border join, far above the car.
 join=Image.new('L',(W,h),255)
 for y in range(min(12,h)):
  join.paste(int(255*y/12),(0,y,W,y+1))
 original=base.crop(box);original.paste(clean,(0,0),join)
 result=base.copy();result.paste(original,box);result.convert('RGB').save(work/f'{f:04}.png')
 print('COMPOSITED_NATIVE',f,flush=True)
 if a.draft:
  result.convert('RGB').save('/tmp/ooh-detailed-car-draft.jpg',quality=96);print('DRAFT_READY /tmp/ooh-detailed-car-draft.jpg');raise SystemExit(0)
out=ROOT/'public/cinematic/media'
tmp=out/'ooh-new.mp4'
subprocess.run(['ffmpeg','-y','-framerate','24','-start_number','1','-i',str(work/'%04d.png'),'-frames:v','144','-an','-c:v','libx264','-threads','3','-preset','slow','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],check=True)
tmp.replace(out/'ooh.mp4')
# Decode the actual first delivery frame so loading-poster colour matches playback.
subprocess.run(['ffmpeg','-y','-v','error','-i',str(out/'ooh.mp4'),'-frames:v','1','-q:v','2',str(out/'ooh.jpg')],check=True)
print('OOH_READY: native24fps,144frames,6seconds,no interpolation',flush=True)
