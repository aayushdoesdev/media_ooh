#!/usr/bin/env bash
set -euo pipefail
train_source_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
train_project_dir="$(cd -- "$train_source_dir/../../.." && pwd)"
train_frames_dir="/tmp/cinematic-train-v9-denoised"
# Three look-ahead frames close the repeating geometry loop for interpolation. 48 frames are rendered.
cp "$train_frames_dir/frame-0001.png" "$train_frames_dir/frame-0049.png"
cp "$train_frames_dir/frame-0002.png" "$train_frames_dir/frame-0050.png"
cp "$train_frames_dir/frame-0003.png" "$train_frames_dir/frame-0051.png"
ffmpeg -y -threads 1 -filter_threads 2 -framerate 8 -start_number 1 -i "$train_frames_dir/frame-%04d.png" -vf 'minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:search_param=32:vsbmc=1:scd=none' -t 6 -an -c:v libx264 -threads 2 -preset medium -crf 19 -pix_fmt yuv420p -movflags +faststart "/tmp/cinematic-train-v9-final.mp4"
mv "/tmp/cinematic-train-v9-final.mp4" "$train_project_dir/public/cinematic/media/train.mp4"

python - "$train_frames_dir/frame-0001.png" "$train_project_dir/public/cinematic/media/train.jpg" <<'PYTHON'
from PIL import Image
import sys
Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=96, subsampling=0)
PYTHON
