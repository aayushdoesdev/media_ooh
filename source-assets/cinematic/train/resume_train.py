"""Resume the packed scene without rebuilding or overwriting completed frames.
Example: blender -b source-assets/cinematic/train/train.blend --python source-assets/cinematic/train/resume_train.py -- --start 16 --threads 6
"""
import argparse, sys
from pathlib import Path
import bpy
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
p=argparse.ArgumentParser();p.add_argument('--start',type=int,required=True);p.add_argument('--threads',type=int,default=4);a=p.parse_args(args)
if not 1 <= a.start <= 48 or not 1 <= a.threads <= 6:raise ValueError('Expected frame 1–48 and one to six CPU threads')
s=bpy.context.scene;s.render.threads_mode='FIXED';s.render.threads=a.threads;s.frame_start=a.start;s.frame_end=48
out=Path('/tmp/cinematic-train-v9-frames');out.mkdir(exist_ok=True);s.render.filepath=str(out/'frame-')
print('RESUMING_TRAIN',a.start,'THREADS',a.threads,flush=True)
bpy.ops.render.render(animation=True)
