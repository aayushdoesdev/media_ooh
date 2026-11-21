"""Render the phone stills of the five chapter shots, by day and by night, from the phone tier of the city.
Usage: python3 -I stills.py <base_url> <out_dir> [WxH] [scale] [chapters, e.g. 3]
Writes still-<chapter>.webp and still-<chapter>n.webp (the canvas only: tags and page furniture are not in them)."""
import sys, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
base, out = sys.argv[1].rstrip("/"), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
w, h = [int(v) for v in (sys.argv[3] if len(sys.argv) > 3 else "412x769").split("x")]
scale = float(sys.argv[4]) if len(sys.argv) > 4 else 1.75
only = [int(v) for v in sys.argv[5].split(",")] if len(sys.argv) > 5 else None
STORY = [{"progress": 0, "train": 0, "panels": 0}, {"progress": 1, "train": 0, "panels": 0}, {"progress": 2, "train": 1, "panels": 0},
         {"progress": 3, "train": 1, "panels": 1}, {"progress": 4, "train": 2, "panels": 1}]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    page = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale).new_page()
    page.set_default_timeout(900000)
    page.on("pageerror", lambda e: print("pageerror:", e, flush=True))
    page.goto(f"{base}/journey/index.html?debug&settled&quality=low&still", wait_until="domcontentloaded")
    page.wait_for_function("() => window.__city && document.documentElement.dataset.painted === '1'")
    page.evaluate("() => { const t = document.getElementById('tags'); if (t) t.style.display = 'none'; }")
    print("painted; ratio", page.evaluate("window.__city.renderer.getPixelRatio()"), flush=True)
    for night in (False, True):
        for c, story in enumerate(STORY):
            if only is not None and c not in only: continue
            d = dict(story, playing=False, reduced=True, night=night, lights=0)
            page.evaluate("d => window.__city.set(d)", d); page.wait_for_timeout(3500 if c or night else 6000)
            png = page.locator("canvas").first.screenshot(timeout=900000)
            im = Image.open(io.BytesIO(png)).convert("RGB")
            name = out / f"still-{c}{'n' if night else ''}.webp"
            im.save(name, "WEBP", quality=78, method=6)
            print(name.name, im.size, name.stat().st_size, flush=True)
    b.close()
