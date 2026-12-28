"""Assembles CDP screencast frames into an animated WebP (used by scripts/qa-phase1.mjs).
Usage: python frames-to-webp.py <frames-dir> <out.webp> [fps] [max-width]
frames.txt lists '<file> <timestamp-seconds>' per line. Frames are resampled to a fixed rate
on their real timestamps, so the recording plays at real speed."""
import sys
from pathlib import Path
from PIL import Image

src, dst = Path(sys.argv[1]), sys.argv[2]
fps = float(sys.argv[3]) if len(sys.argv) > 3 else 25
max_w = int(sys.argv[4]) if len(sys.argv) > 4 else 960
entries = [(n, float(t)) for n, t in (l.split() for l in (src / "frames.txt").read_text().splitlines() if l.strip())]
if not entries:
    sys.exit("no frames")
t0, t_end = entries[0][1], entries[-1][1]
step = 1 / fps
frames, i, t = [], 0, t0
cache = {}
while t <= t_end + 1e-9:
    while i + 1 < len(entries) and entries[i + 1][1] <= t:
        i += 1
    name = entries[i][0]
    if name not in cache:
        im = Image.open(src / name).convert("RGB")
        if im.width > max_w:
            im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
        cache = {name: im}
    frames.append(cache[name])
    t += step
frames[0].save(dst, save_all=True, append_images=frames[1:], duration=round(1000 / fps), loop=0, quality=72, method=2)
print(f"{len(frames)} frames, {t_end - t0:.1f}s")
