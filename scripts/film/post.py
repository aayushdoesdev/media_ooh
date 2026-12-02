# After the render: grade each shot, then cut the files the website uses.
#   python3 -I post.py inter <shot...>     graded, nearly lossless copy of a shot (1600x900)
#   python3 -I post.py scenes <shot...>    the looping clip of a scene, wide and square, with its stills
#   python3 -I post.py hero                the whole film, wide and square, with its stills and the link-preview picture
#   python3 -I post.py full                the whole film with its six lines and an end card (to share; not used by the site)
# Everything is cut from frames/s<shot>/fNNNN.jpg. Files are written under a temporary name and renamed when ffmpeg exits 0.
import os, subprocess, sys

FILM = os.path.dirname(os.path.abspath(__file__)); FRAMES = f'{FILM}/frames'; INTER = f'{FILM}/inter'; OUT = f'{FILM}/site'
FPS, LEN = 30, 150
# The look: a glow around lights at two sizes, then a night grade (a little blue in the shadows, warm highlights).
LOOK = ("format=gbrp,split=3[base][g1][g2];"
        "[g1]curves=all='0/0 0.62/0 0.86/0.45 1/1',gblur=sigma=7[glow1];"
        "[g2]curves=all='0/0 0.5/0 0.8/0.3 1/1',scale=iw/4:ih/4,gblur=sigma=14,scale=iw*4:ih*4:flags=bilinear[glow2];"
        "[base][glow1]blend=all_mode=screen:all_opacity=0.5[b1];[b1][glow2]blend=all_mode=screen:all_opacity=0.6[b2];"
        "[b2]eq=contrast=1.06:saturation=1.12:gamma=1.1,"
        "curves=r='0/0 0.25/0.235 0.75/0.77 1/1':g='0/0 0.5/0.495 1/1':b='0/0.035 0.25/0.275 0.75/0.74 1/0.97'")
# Added to every finished file: a soft vignette centred on that file's own frame, and fine grain (it hides banding in the night sky).
FINISH = "vignette=angle=PI/6.6:eval=init,noise=alls=3:allf=t,format=yuv420p"
# Where the square cut sits in each 1600 px wide shot: the left edge of a 900 px window.
# A pair pans the window from the first value to the second over the shot (the street scene turns towards the bridge panel).
SQUARE_X = [350, 350, 350, 700, 300, (480, 600)]
X264 = ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60', '-movflags', '+faststart', '-an']

def run(args, out):
    base, ext = os.path.splitext(out); tmp = base + '.part' + ext
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *args, tmp], check=True)
    os.replace(tmp, out); print(out, round(os.path.getsize(out) / 1048576, 2), 'MB')

def frames_of(shot):
    # a shot drawn again lives in frames2/ and takes the place of the first take
    root = f'{FILM}/frames2' if os.path.isdir(f'{FILM}/frames2/s{shot}') else FRAMES
    names = sorted(f for f in os.listdir(f'{root}/s{shot}') if f.endswith('.jpg'))
    assert len(names) == LEN and names[0] == 'f0000.jpg' and names[-1] == f'f{LEN - 1:04d}.jpg', (shot, len(names))
    return ['-framerate', str(FPS), '-i', f'{root}/s{shot}/f%04d.jpg']

def inter(shot):
    os.makedirs(INTER, exist_ok=True)
    run([*frames_of(shot), '-filter_complex', LOOK + ',format=yuv444p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-g', '1', '-an'], f'{INTER}/s{shot}.mp4')

def square(shot, at=None):
    # the square cut of a shot, 720 px; `at` (seconds) gives the cut of one moment, for a still
    x = SQUARE_X[shot]
    if not isinstance(x, tuple): return f"crop=900:900:{x}:0,scale=720:720:flags=lanczos"
    if at is not None: return f"crop=900:900:{round(x[0] + (x[1] - x[0]) * at * FPS / LEN)}:0,scale=720:720:flags=lanczos"
    # a moving window is cut from the picture at twice its size, so it moves in half pixels and does not judder
    return f"scale=iw*2:ih*2:flags=bicubic,crop=1800:1800:'{2 * x[0]}+{2 * (x[1] - x[0])}*t*{FPS}/{LEN}':0,scale=720:720:flags=lanczos"

# A scene's clip loops without a jump: its last half second dissolves into its first, so the file is 4.5 s long.
LOOP = (f"split[a][b];[a]trim=start_frame={LEN - 15},setpts=PTS-STARTPTS[tail];[b]trim=end_frame={LEN - 15},setpts=PTS-STARTPTS[head];"
        "[tail][head]xfade=transition=fade:duration=0.5:offset=0")

def scenes(shot):
    os.makedirs(OUT, exist_ok=True); n = shot + 1; src = ['-i', f'{INTER}/s{shot}.mp4']
    run([*src, '-filter_complex', f"[0:v]{LOOP},{FINISH}", *X264, '-crf', '28'], f'{OUT}/scene-{n}.mp4')
    run([*src, '-filter_complex', f"[0:v]{square(shot)},{LOOP},{FINISH}", *X264, '-crf', '27'], f'{OUT}/scene-{n}-sq.mp4')
    # the still is the frame the loop starts on, so the clip takes over from it without a jump
    at = (LEN - 15) / FPS; still = ['-ss', f'{at:.3f}', *src, '-frames:v', '1']
    run([*still, '-vf', "vignette=angle=PI/6.6:eval=init", '-c:v', 'libwebp', '-quality', '80'], f'{OUT}/scene-{n}.webp')
    run([*still, '-vf', f"{square(shot, at)},vignette=angle=PI/6.6:eval=init", '-c:v', 'libwebp', '-quality', '80'], f'{OUT}/scene-{n}-sq.webp')

def hero():
    os.makedirs(OUT, exist_ok=True); total = 6 * LEN / FPS
    src = [x for shot in range(6) for x in ('-i', f'{INTER}/s{shot}.mp4')]
    fades = f"fade=t=in:st=0:d=0.35,fade=t=out:st={total - 0.45:.2f}:d=0.45"
    wide = ''.join(f'[{i}:v]' for i in range(6)) + f"concat=n=6:v=1:a=0,{fades},{FINISH}"
    run([*src, '-filter_complex', wide, *X264, '-crf', '27'], f'{OUT}/story-1600.mp4')
    sq = ';'.join(f'[{i}:v]{square(i)}[c{i}]' for i in range(6)) + ';' + ''.join(f'[c{i}]' for i in range(6)) + f"concat=n=6:v=1:a=0,{fades},{FINISH}"
    run([*src, '-filter_complex', sq, *X264, '-crf', '27'], f'{OUT}/story-720.mp4')
    # the still behind the headline: the first scene just after it has faded in, so the film takes over quietly
    first = ['-ss', '0.8', '-i', f'{INTER}/s0.mp4', '-frames:v', '1']
    run([*first, '-vf', "vignette=angle=PI/6.6:eval=init", '-c:v', 'libwebp', '-quality', '82'], f'{OUT}/story-poster.webp')
    run([*first, '-vf', f"{square(0, 0.8)},vignette=angle=PI/6.6:eval=init", '-c:v', 'libwebp', '-quality', '82'], f'{OUT}/story-poster-sq.webp')
    # the picture a shared link shows: the hoarding with AD Media's own line (the preview scene, before the sample campaigns)
    run(['-ss', '0.5', '-i', f'{INTER}/s2.mp4', '-frames:v', '1', '-vf', "scale=1200:675:flags=lanczos,vignette=angle=PI/6.6:eval=init", '-q:v', '3'], f'{OUT}/story-og.jpg')

def full():
    # The film to share: each scene carries its line, and an end card with the logo follows. 1600x900, no sound.
    os.makedirs(f'{FILM}/share', exist_ok=True); total = 6 * LEN / FPS
    src = [x for shot in range(6) for x in ('-i', f'{INTER}/s{shot}.mp4')]
    for n in range(1, 7): src += ['-loop', '1', '-framerate', str(FPS), '-t', f'{LEN / FPS}', '-i', f'{FILM}/titles/card-{n}.png']
    src += ['-loop', '1', '-framerate', str(FPS), '-t', '3.6', '-i', f'{FILM}/titles/card-end.png']
    graph = ';'.join(f"[{6 + i}:v]format=rgba,fade=t=in:st=0.35:d=0.45:alpha=1,fade=t=out:st=4.15:d=0.45:alpha=1[t{i}];[{i}:v][t{i}]overlay=0:0:format=auto,format=yuv444p[s{i}]" for i in range(6))
    graph += ';' + ''.join(f'[s{i}]' for i in range(6)) + f"concat=n=6:v=1:a=0,fps={FPS}[film];[12:v]format=yuv444p,fps={FPS}[end];[film][end]xfade=transition=fade:duration=0.6:offset={total - 0.6:.2f},fade=t=in:st=0:d=0.4,fade=t=out:st={total + 3.6 - 0.6 - 0.5:.2f}:d=0.5,{FINISH}"
    run([*src, '-filter_complex', graph, *X264, '-crf', '25'], f'{FILM}/share/AD-Media-OOH-3D-story-film.mp4')   # about 14 MB: light enough to forward from a phone

if __name__ == '__main__':
    what, rest = sys.argv[1], [int(x) for x in sys.argv[2:]]
    if what == 'inter': [inter(s) for s in rest]
    elif what == 'scenes': [scenes(s) for s in rest]
    elif what == 'hero': hero()
    elif what == 'full': full()
    else: raise SystemExit('unknown: ' + what)
