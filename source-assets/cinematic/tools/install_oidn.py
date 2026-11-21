#!/usr/bin/env python3
"""Install the official checksum-pinned OIDN CPU-capable Linux x86_64 binary."""
import argparse
import hashlib
import os
from pathlib import Path
import platform
import tarfile
import tempfile
import urllib.request

VERSION = "2.5.1"
PACKAGE = f"oidn-{VERSION}.x86_64.linux"
URL = f"https://github.com/RenderKit/oidn/releases/download/v{VERSION}/{PACKAGE}.tar.gz"
# Published digest in the official RenderKit/oidn GitHub release asset metadata.
SHA256 = "743c3e2aff8c220d5d70fe6cb970fb3d36f2702d2693c61d1d148e404cf37cd6"
DEFAULT_ROOT = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "ad-media-render"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--archive", type=Path, help="Use a previously downloaded official archive; checksum is still verified")
    args = parser.parse_args()
    if platform.system() != "Linux" or platform.machine().lower() not in {"x86_64", "amd64"}:
        parser.error("This installer is for Linux x86_64; obtain your platform release from openimagedenoise.org")
    args.root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="oidn-install-") as temp:
        archive = args.archive or Path(temp) / f"{PACKAGE}.tar.gz"
        if not args.archive:
            print(f"Downloading official OIDN {VERSION} release", flush=True)
            request = urllib.request.Request(URL, headers={"User-Agent": "AD-Media-render-tools"})
            with urllib.request.urlopen(request, timeout=120) as source, archive.open("wb") as target:
                while data := source.read(1024 * 1024):
                    target.write(data)
        with archive.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        if digest != SHA256:
            raise SystemExit(f"SHA-256 mismatch; refusing to extract: {digest}")
        with tarfile.open(archive, "r:gz") as package:
            package.extractall(args.root, filter="data")
    binary = args.root.resolve() / PACKAGE / "bin" / "oidnDenoise"
    if not binary.is_file():
        raise SystemExit("Archive extracted but oidnDenoise was not found")
    print(binary)


if __name__ == "__main__":
    main()
