"""Read a hand-drawn curve (green) from an image and turn it into a number of
Mimi codebooks per 80 ms frame.

Axes are calibrated by hand from the drawing (pixel coordinates):
- vertical: 0 layers at the red axis, 32 layers at the "32" tick;
- horizontal: the green curve's first and last pixel are taken as 0 s and 5 s.

Usage: python extract_curve.py graphVoice.jpg schedule.json preview.png
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

DURATION_S = 5.0
FRAME_RATE = 12.5  # Mimi frames per second
Y_ZERO, Y_32 = 960, 205  # pixel rows of 0 and 32 layers on the drawing

src, out_json, out_png = sys.argv[1:4]
img = Image.open(src).convert("RGB")
a = np.asarray(img).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
green = (g > 150) & (r < 150) & (b < 150)

cols = np.where(green.any(axis=0))[0]
x0, x1 = cols.min(), cols.max()
xs, ys = [], []
for x in range(x0, x1 + 1):
    rows = np.where(green[:, x])[0]
    if len(rows):
        xs.append(x)
        ys.append(rows.mean())
xs, ys = np.array(xs), np.array(ys)

n_frames = int(round(DURATION_S * FRAME_RATE))  # 63 frames of 80 ms
t = (np.arange(n_frames) + 0.5) / FRAME_RATE  # centre of each frame, seconds
x_at_t = x0 + t / DURATION_S * (x1 - x0)
y_at_t = np.interp(x_at_t, xs, ys)
layers = (Y_ZERO - y_at_t) / (Y_ZERO - Y_32) * 32
# Mimi needs at least 1 codebook (0 would be silence)
n = np.clip(np.round(layers), 1, 32).astype(int).tolist()

json.dump({"frame_rate": FRAME_RATE, "codebooks": n, "raw": [round(v, 2) for v in layers]},
          open(out_json, "w"), indent=1)
print(f"curve: x {x0}..{x1} px, {n_frames} frames")
print("codebooks per frame:", n)
print("min", min(n), "max", max(n))

# Preview: the extracted steps drawn in black over the original image
d = ImageDraw.Draw(img)
pts = []
for i, k in enumerate(n):
    xa = x0 + i / n_frames * (x1 - x0)
    xb = x0 + (i + 1) / n_frames * (x1 - x0)
    y = Y_ZERO - k / 32 * (Y_ZERO - Y_32)
    pts += [(xa, y), (xb, y)]
d.line(pts, fill=(0, 0, 0), width=3)
img.save(out_png)
