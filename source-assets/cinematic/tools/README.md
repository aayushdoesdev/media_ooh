# Cinematic render denoising

The cinematic films use actual **Intel Open Image Denoise 2.5.1**, running its
high-quality RT filter on the CPU. This is not a blur or sharpening substitute.
These tools are build-time utilities; the website does not download or run OIDN.

## Setup

Linux x86_64 and Python 3.12+ are required for the supplied installer. Install into
a virtual environment if your Python installation is externally managed:

```sh
python -m venv /tmp/ad-media-render-venv
/tmp/ad-media-render-venv/bin/pip install -r source-assets/cinematic/tools/requirements.txt
/tmp/ad-media-render-venv/bin/python source-assets/cinematic/tools/install_oidn.py
```

The installer downloads the official release and verifies the SHA-256 digest
published in its GitHub release metadata before extraction. Its default location
is `$XDG_CACHE_HOME/ad-media-render/` or `~/.cache/ad-media-render/`; dependencies
and binaries do not belong in this source package. Use `--root /some/cache` for
another location and `--archive /path/oidn-2.5.1.x86_64.linux.tar.gz` to reuse a
download. The installer prints the executable path. No administrative access is
required.

Official sources:

- https://www.openimagedenoise.org/downloads.html
- https://www.openimagedenoise.org/documentation.html
- https://github.com/RenderKit/oidn/releases/tag/v2.5.1

## Denoise rendered frames

First finish the Blender render, keeping the original lossless PNG frames.
Process each sequence serially, then interpolate/encode its denoised sequence:

```sh
python source-assets/cinematic/tools/denoise_frames.py /tmp/cinematic-ooh-frames /tmp/cinematic-ooh-denoised --threads 4
python source-assets/cinematic/tools/denoise_frames.py /tmp/cinematic-train-frames /tmp/cinematic-train-denoised --threads 4
python source-assets/cinematic/tools/denoise_frames.py /tmp/cinematic-street-frames /tmp/cinematic-street-denoised --threads 4
```

Use the virtual-environment Python above if dependencies were installed there.
An individual image also works: `denoise_frames.py input.png output.png`.
For a custom OIDN installation, append `--oidn /path/to/bin/oidnDenoise` or set
`OIDN_BIN`. Output filenames and any matched subdirectories preserve their input
paths, so recursive patterns cannot flatten same-named frames. Existing outputs cause
an error unless `--overwrite` is explicitly selected; originals cannot be
overwritten. The default directory pattern is `*.png`. RGBA PNG alpha is kept.

The wrapper transports display-referred RGB through float PFM and invokes
`--device cpu --filter RT --ldr --srgb --quality high --threads 4 --maxmem 1024`.
Blender 8-bit PNGs with their normal display transform are appropriate inputs. It does
not apply a second gamma transform. It supports 8-bit PNG/JPEG, not linear EXR;
high-bit-depth inputs are rejected to avoid silently clipping their data. PNG is
preferred to avoid JPEG compression artifacts. For a linear HDR PFM pipeline,
use the official binary directly with `--hdr` and optional `--alb`/`--nrm`
auxiliary passes. Do not mark color-managed normal passes as linear auxiliaries.

This is **per-frame spatial denoising**, not temporal denoising. Review motion
after encoding for texture flicker; very low sample counts may still need more
render samples. Denoising cannot repair geometry, camera, material or animation
issues. The CPU build can print a hwloc topology warning in a container; an exit
code of zero and a valid output frame indicate successful processing.
