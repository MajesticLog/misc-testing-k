# Test log — Mimi layers demo

Each entry: date, what was tested, environment(s), result, console errors, and for bugs: cause, how to reproduce, resolution.

## 2026-12-06 — Voice shaped by a hand-drawn curve of layers

- **What:** a hand-drawn curve (number of Mimi codebooks 0–32 over 0–5 s, green line on a JPG) is turned into one value per 80 ms frame, then applied to a voice.
- **Step 1, `extract_curve.py` (Windows, local Python, Pillow + NumPy):** green pixels detected column by column; axes calibrated by hand (0 layers = red axis at pixel row 960, 32 = tick at row 205; first/last green pixel = 0 s / 5 s). Result: 62 frames, 1 to 22 codebooks. A preview with the extracted steps drawn over the curve matches it closely (checked by eye). Values below 1 are raised to 1 (0 codebooks would be silence).
- **Step 2, `apply_curve.py` (L40S instance, CPU only, 2 cores via `taskset -c 2,3`, `moshi` 0.2.13):** clip encoded once with 32 codebooks, then decoded frame by frame (streaming) with n codebooks per frame. Also writes the 32-codebook decode and the original clip.
  - English (`bria.mp3`, first 5 s): 51.7 ms median per 80 ms frame (max 61.5 ms).
  - French (`fr_long.wav`, first 5 s): 48.8 ms median (max 54.6 ms).
  - Real time on 2 cores, with less margin than on 2026-12-04 (47 ms): to watch on a free CPU Space.
- **Check:** SNR of each frame against the 32-codebook decode. It rises with the number of layers (English: −3.8 dB at 1–5 layers → 9.0 dB at 17–22; French: −4.9 dB → ~19 dB). Correlation 0.46–0.49 (pauses and the content of each frame also affect SNR).
- **Console:** many `NNPACK ... Unsupported hardware` warnings from PyTorch on the instance's CPU: harmless (an optional CPU speed-up is not available), no errors.
- **To check by ear:** whether the changes are audible where the curve moves, and whether there are clicks at the transitions.
