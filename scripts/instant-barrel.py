#!/usr/bin/env python3
"""v36: the displacement map for the boot's slight barrel curve (InstantHero.tsx, BARREL; an SVG feDisplacementMap).

Red moves a point across, green moves it down; mid-grey (0.5) moves nothing. At an output point p the picture is read
from p + scale * (colour - 0.5), further out towards the corners, so straight lines bow outwards a little, like a tube's.
Prints the data address to paste into InstantHero.tsx.

Usage: python3 scripts/instant-barrel.py
"""
import base64, io
from PIL import Image

W, H = 48, 30


def main():
    im = Image.new('RGB', (W, H))
    for j in range(H):
        for i in range(W):
            qx, qy = (i + .5) / W * 2 - 1, (j + .5) / H * 2 - 1
            r2 = (qx * qx + qy * qy) / 2
            im.putpixel((i, j), (round((.5 + qx * r2 * .5) * 255), round((.5 + qy * r2 * .5) * 255), 128))
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True)
    print('data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode())


if __name__ == '__main__':
    main()
