#!/usr/bin/env python3
"""Denoise display-referred Blender PNG/JPEG frames with official OIDN RT.

Uses lossless float PFM transport with --ldr --srgb. This is spatial, per-frame
neural denoising; it does not synthesize frames or perform temporal denoising.
"""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile
import time

import numpy as np
from PIL import Image

DEFAULT_BINARY = (
    Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache"))
    / "ad-media-render/oidn-2.5.1.x86_64.linux/bin/oidnDenoise"
)


def denoise(source, target, binary, threads=4, quality="high"):
    if source.resolve() == target.resolve():
        raise ValueError("Input and output must differ; keep the original render")
    with Image.open(source) as image:
        if image.format == "PNG":
            with source.open("rb") as stream:
                header = stream.read(25)
            if len(header) == 25 and header[24] > 8:
                raise ValueError("High-bit-depth PNGs are unsupported; export 8-bit display-referred PNGs or use OIDN directly")
        if image.mode == "F" or image.mode.startswith("I"):
            raise ValueError("High-bit-depth input is unsupported by this 8-bit display-referred wrapper")
        alpha = image.getchannel("A").copy() if image.mode == "RGBA" else None
        rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    height, width = rgb.shape[:2]
    with tempfile.TemporaryDirectory(prefix="oidn-frame-") as temp:
        input_pfm, output_pfm = Path(temp) / "source.pfm", Path(temp) / "denoised.pfm"
        with input_pfm.open("wb") as stream:
            stream.write(f"PF\n{width} {height}\n-1.0\n".encode("ascii"))
            np.flipud(rgb).astype("<f4").tofile(stream)
        result = subprocess.run([
            str(binary), "--device", "cpu", "--filter", "RT", "--ldr", str(input_pfm),
            "--srgb", "--quality", quality, "--threads", str(threads), "--maxmem", "1024",
            "--output", str(output_pfm),
        ], text=True, capture_output=True)
        if result.returncode:
            raise RuntimeError(f"OIDN failed for {source.name}:\n{result.stdout}\n{result.stderr}")
        with output_pfm.open("rb") as stream:
            if stream.readline().strip() != b"PF":
                raise ValueError("Expected RGB PFM output")
            size = stream.readline()
            while size.startswith(b"#"):
                size = stream.readline()
            output_width, output_height = map(int, size.split())
            scale = float(stream.readline())
            values = np.fromfile(stream, dtype="<f4" if scale < 0 else ">f4")
        if (output_width, output_height) != (width, height):
            raise ValueError("OIDN changed the frame dimensions")
        values = np.flipud(values.reshape(height, width, 3)) * abs(scale)
        if not np.isfinite(values).all():
            raise ValueError("OIDN returned non-finite color values")
        output = Image.fromarray(np.rint(np.clip(values, 0, 1) * 255).astype(np.uint8))
        if alpha is not None and target.suffix.lower() == ".png":
            output.putalpha(alpha)
        target.parent.mkdir(parents=True, exist_ok=True)
        # Write atomically, so an interrupted batch cannot leave a partial PNG.
        with tempfile.NamedTemporaryFile(prefix=f".{target.stem}.", suffix=target.suffix, dir=target.parent, delete=False) as stream:
            temporary = Path(stream.name)
        try:
            if target.suffix.lower() in {".jpg", ".jpeg"}:
                output.save(temporary, quality=96, subsampling=0)
            else:
                output.save(temporary)
            temporary.replace(target)
        finally:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="A PNG/JPEG frame or a directory of PNG frames")
    parser.add_argument("output", type=Path, help="A different image path or output directory")
    parser.add_argument("--oidn", type=Path, default=Path(os.environ.get("OIDN_BIN", DEFAULT_BINARY)))
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--quality", choices=["high", "balanced", "fast"], default="high")
    parser.add_argument("--pattern", default="*.png", help="Input directory glob; frames are processed serially")
    parser.add_argument("--overwrite", action="store_true", help="Explicitly replace existing denoised outputs")
    args = parser.parse_args()
    if args.threads < 1:
        parser.error("--threads must be positive")
    if not args.oidn.is_file():
        parser.error("oidnDenoise not found; run install_oidn.py or pass --oidn /path/to/oidnDenoise")
    if args.input.is_dir():
        if args.input.resolve() == args.output.resolve():
            parser.error("Input and output directories must differ")
        frames = sorted(path for path in args.input.glob(args.pattern) if path.is_file())
        jobs = [(frame, args.output / frame.relative_to(args.input)) for frame in frames]
    else:
        jobs = [(args.input, args.output)] if args.input.is_file() else []
    if not jobs:
        parser.error("No input frames found")
    for source, target in jobs:
        if source.suffix.lower() not in {".png", ".jpg", ".jpeg"} or target.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
            parser.error("This wrapper supports display-referred PNG/JPEG only; use OIDN directly for linear HDR PFM")
        if source.resolve() == target.resolve():
            parser.error("Input and output paths must differ")
        if target.exists() and not args.overwrite:
            parser.error(f"Output exists: {target}; use --overwrite intentionally")
    for index, (source, target) in enumerate(jobs, 1):
        started = time.monotonic()
        denoise(source, target, args.oidn, args.threads, args.quality)
        print(f"[{index}/{len(jobs)}] {target} ({time.monotonic() - started:.2f}s)", flush=True)


if __name__ == "__main__":
    main()
