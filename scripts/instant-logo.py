#!/usr/bin/env python3
"""v34: draws the Instant logo as SVG files (and PNG exports) in public/brand/.

The mark is the lowercase "i" of Instant drawn as a screen on a pole: the stem is the pole, the dot is a glowing
digital screen in the colours of the AD Media OOH logo (green, yellow, orange, red, magenta, purple, blue), as the
owner asked on 1 Dec 2026. The app icon sets it in a dark, softly lit rounded square. The wordmark is Inter SemiBold (SIL Open
Font License) converted to outlines, with the same screen as the dot of its "i", so no font file is needed to show it.

  python3 scripts/instant-logo.py --inter /path/to/inter-latin-opsz-normal.woff2 [--out public/brand] [--sheet sheet.png]
"""
import argparse, math, os, subprocess, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

INK, CREAM, ASH, AMBER, EMBER = '#0B0907', '#F3E8D8', '#A8988A', '#FFB547', '#FF5A1F'
# Sampled from public/brand/admedia-logo.png (the ribbons of its "AD" monogram), left to right.
OOH = ['#22A93A', '#DBDB00', '#F06A00', '#E01B24', '#DF1482', '#6D2683', '#2B3A9B', '#07B2F2']
SPECTRUM = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in zip(('0', '.17', '.34', '.48', '.62', '.76', '.88', '1'), OOH))

def squircle(cx, cy, r, n=5.0, steps=240):
    """A superellipse: corners that curve in continuously, with no straight-to-arc join."""
    pts = []
    for k in range(steps):
        a = 2 * math.pi * k / steps
        c, s = math.cos(a), math.sin(a)
        pts.append((cx + r * math.copysign(abs(c) ** (2 / n), c), cy + r * math.copysign(abs(s) ** (2 / n), s)))
    return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + ' Z'

# ---- the mark, on a 512 grid: pole (stem) and screen (dot) ----
POLE = dict(x=226, y=256, w=60, h=152)
SCREEN = dict(x=182, y=104, w=148, h=96, r=27)

def rect(d, r=None, **attrs):
    r = d.get('r', d['w'] / 2) if r is None else r
    extra = ''.join(f' {k.replace("_", "-")}="{v}"' for k, v in attrs.items())
    return f'<rect x="{d["x"]}" y="{d["y"]}" width="{d["w"]}" height="{d["h"]}" rx="{r}"{extra}/>'

def mark_defs(prefix=''):
    p = prefix
    s = SCREEN
    return f'''<linearGradient id="{p}led" x1="0" y1="0" x2="1" y2="0">{SPECTRUM}</linearGradient>
<linearGradient id="{p}pole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7D9C4"/></linearGradient>
<linearGradient id="{p}shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="{p}face"><rect x="{s["x"]}" y="{s["y"]}" width="{s["w"]}" height="{s["h"]}" rx="{s["r"]}"/></clipPath>
<filter id="{p}soft" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="15"/></filter>
<filter id="{p}glow" x="-80%" y="-120%" width="260%" height="340%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="{p}halo" x="-150%" y="-200%" width="400%" height="500%"><feGaussianBlur stdDeviation="62"/></filter>'''

def screen_paint(prefix=''):
    """The screen's colours: the AD Media spectrum left to right, with soft pools of the same colours so it is not a flat stripe."""
    p, s = prefix, SCREEN
    x, y, w, h = s['x'], s['y'], s['w'], s['h']
    pools = [(x + w * .10, y + h * .95, OOH[0]), (x + w * .16, y + h * .05, OOH[1]), (x + w * .42, y + h * 1.0, OOH[3]), (x + w * .52, y, OOH[2]),
             (x + w * .70, y + h * .05, OOH[4]), (x + w * .80, y + h * 1.0, OOH[6]), (x + w * .98, y + h * .12, OOH[7])]
    blobs = ''.join(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{w * .2:.1f}" ry="{h * .46:.1f}" fill="{c}"/>' for cx, cy, c in pools)
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="url(#{p}led)"/><g filter="url(#{p}soft)" opacity=".85">{blobs}</g>'

def mark_colour(prefix='', glow=True):
    p = prefix
    s = SCREEN
    out = []
    if glow:
        out.append(f'<g filter="url(#{p}halo)" opacity=".8">{rect(s, fill=f"url(#{p}led)")}</g>')
        out.append(f'<g filter="url(#{p}glow)" opacity="1">{rect(s, fill=f"url(#{p}led)")}</g>')
    out.append(rect(POLE, fill=f'url(#{p}pole)'))
    out.append(f'<g clip-path="url(#{p}face)">{screen_paint(p)}</g>')
    inner = dict(x=s['x'] + 5, y=s['y'] + 5, w=s['w'] - 10, h=s['h'] * .5)
    out.append(rect(inner, r=s['r'] - 5, fill=f'url(#{p}shine)', opacity='.42'))
    return '\n'.join(out)

def mark_mono(colour='currentColor'):
    return rect(POLE, fill=colour) + rect(SCREEN, fill=colour)

def icon_svg(size=512):
    sq = squircle(256, 256, 256)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{size}" height="{size}" role="img" aria-label="Instant">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24201F"/><stop offset=".55" stop-color="#110F0E"/><stop offset="1" stop-color="#060505"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
<clipPath id="clip"><path d="{sq}"/></clipPath>
{mark_defs()}
</defs>
<g clip-path="url(#clip)">
<path d="{sq}" fill="url(#bg)"/>
<ellipse cx="256" cy="-40" rx="380" ry="250" fill="url(#sheen)"/>
{mark_colour()}
<ellipse cx="256" cy="424" rx="74" ry="9" fill="#fff" opacity=".09"/>
</g>
<path d="{squircle(256, 256, 254.5)}" fill="none" stroke="url(#rim)" stroke-width="3"/>
</svg>'''

def mark_svg(mono=None, glow=False):
    body = mark_mono(mono) if mono else mark_colour(glow=glow)
    defs = '' if mono else f'<defs>{mark_defs()}</defs>'
    # cropped to the glyph with a little air
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 90 212 332" role="img" aria-label="Instant">{defs}{body}</svg>'

# ---- the wordmark: Inter SemiBold (display cut) as outlines ----
class Type:
    def __init__(self, path, wght=600, opsz=32):
        font = TTFont(path)
        self.font = instantiateVariableFont(font, {'wght': wght, 'opsz': opsz}, inplace=False)
        self.glyphs, self.cmap, self.upm = self.font.getGlyphSet(), self.font.getBestCmap(), self.font['head'].unitsPerEm
    def bounds(self, name):
        pen = BoundsPen(self.glyphs); self.glyphs[name].draw(pen); return pen.bounds
    def line(self, text, size, tracking=0.0, x=0.0, y=0.0, dotless=True):
        """Outlines of one line of text with its baseline at y. Returns (path data, width, stems of every 'i')."""
        k, d, cursor, stems = size / self.upm, [], x, []
        for ch in text:
            name = self.cmap[0x131] if ch == 'i' and dotless else self.cmap[ord(ch)]
            pen = SVGPathPen(self.glyphs, lambda v: f'{v:.2f}')
            self.glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, cursor, y)))
            d.append(pen.getCommands())
            if ch == 'i' and dotless:
                x0, _, x1, y1 = self.bounds(name); stems.append((cursor + x0 * k, cursor + x1 * k, y - y1 * k))
            cursor += self.glyphs[name].width * k + tracking * size
        return ' '.join(d), cursor - tracking * size - x, stems

def wordmark_parts(type_, size, x=0.0, y=0.0, colour=CREAM, dot=None, pid='w'):
    d, width, stems = type_.line('instant', size, tracking=-.028, x=x, y=y)
    x0, x1, top = stems[0]; stem = x1 - x0
    # the dot of the "i" is the mark's screen, in the mark's own proportions
    w, h, gap = stem * 2.3, stem * 1.5, stem * .62
    dx = x0 + stem / 2 - w / 2
    fill = dot or f'url(#{pid}led)'
    body = f'<path d="{d}" fill="{colour}"/><rect x="{dx:.2f}" y="{top - gap - h:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{h * .28:.2f}" fill="{fill}"/>'
    defs = '' if dot else f'<linearGradient id="{pid}led" x1="0" y1="0" x2="1" y2="0">{SPECTRUM}</linearGradient>'
    left = min(x, dx); return body, defs, left, width + (x - left), top - gap - h

def wordmark_svg(type_, colour=CREAM, dot=None, size=200):
    body, defs, left, width, top = wordmark_parts(type_, size, 0, size * .78, colour, dot)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left - 4:.1f} {top - 6:.1f} {width + 8:.1f} {size * .78 - top + size * .05 + 12:.1f}" role="img" aria-label="Instant"><defs>{defs}</defs>{body}</svg>'

def lockup_svg(type_, colour=CREAM, by=ASH, mono_icon=False):
    """Icon, wordmark and "by AD Media" on one line."""
    size, base = 150, 172
    body, defs, left, width, top = wordmark_parts(type_, size, 300, base, colour, pid='l')
    small = Type.line(small_type, 'by AD Media', 46, tracking=.004, x=300 + width + 34, y=base, dotless=False)
    total = 300 + width + 34 + small[1] + 8
    icon = icon_svg(256).replace('<svg ', '<svg x="0" y="0" ', 1)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total:.0f} 256" role="img" aria-label="Instant by AD Media"><defs>{defs}</defs>{icon}{body}<path d="{small[0]}" fill="{by}"/></svg>'

def png(svg_path, png_path, width):
    subprocess.run(['rsvg-convert', '-w', str(width), '-o', png_path, svg_path], check=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--inter', required=True); ap.add_argument('--out', default='public/brand'); ap.add_argument('--sheet')
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    semibold, small_type = Type(a.inter, 600, 32), Type(a.inter, 500, 24)
    files = {
        'instant-icon.svg': icon_svg(),
        'instant-mark.svg': mark_svg(),
        'instant-mark-cream.svg': mark_svg(mono=CREAM),
        'instant-mark-ink.svg': mark_svg(mono=INK),
        'instant-wordmark.svg': wordmark_svg(semibold),
        'instant-wordmark-ink.svg': wordmark_svg(semibold, colour=INK),
        'instant-lockup.svg': lockup_svg(semibold),
        'instant-lockup-ink.svg': lockup_svg(semibold, colour=INK, by='#5F5348'),
    }
    for name, svg in files.items():
        with open(os.path.join(a.out, name), 'w', encoding='utf8') as f: f.write(svg + '\n')
    for width in (512, 192, 180, 32):
        png(os.path.join(a.out, 'instant-icon.svg'), os.path.join(a.out, f'instant-icon-{width}.png'), width)
    print('wrote', ', '.join(sorted(files)), 'and PNG icons to', a.out)
