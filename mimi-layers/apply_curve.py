"""Apply a schedule of Mimi codebooks (one value per 80 ms frame) to a voice.

The clip is encoded once with all 32 codebooks, then decoded frame by frame
(streaming, as a live slider would) keeping only the first n codebooks of
each frame. Also writes the same clip decoded with 32 codebooks, and the
original, for comparison.

Usage: python apply_curve.py <audio> <schedule.json> <out_prefix> [start_s]
"""
import json
import sys
import time

import sphn
import torch
from huggingface_hub import hf_hub_download
from moshi.models import loaders

SR = 24000
src, sched_path, prefix = sys.argv[1:4]
start = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0

sched = json.load(open(sched_path))["codebooks"]
n_frames = len(sched)
dur = n_frames / 12.5

wav, _ = sphn.read(src, sample_rate=SR)
s0 = int(start * SR)
wav = torch.from_numpy(wav[:1, s0 : s0 + int(dur * SR)])[None]  # [1, 1, T]

torch.set_num_threads(2)
mimi = loaders.get_mimi(hf_hub_download(loaders.DEFAULT_REPO, loaders.MIMI_NAME), device="cpu")
mimi.set_num_codebooks(32)
with torch.no_grad():
    codes = mimi.encode(wav)  # [1, 32, F]
F = codes.shape[-1]
sched = (sched + [sched[-1]] * F)[:F]


def stream(schedule):
    outs, times = [], []
    with torch.no_grad(), mimi.streaming(batch_size=1):
        for t, n in enumerate(schedule):
            t0 = time.time()
            outs.append(mimi.decode(codes[:, :n, t : t + 1]))
            times.append(time.time() - t0)
    return torch.cat(outs, dim=-1)[0], times


curve, times = stream(sched)
full, _ = stream([32] * F)
sphn.write_wav(f"{prefix}_curve.wav", curve.numpy(), SR)
sphn.write_wav(f"{prefix}_32layers.wav", full.numpy(), SR)
sphn.write_wav(f"{prefix}_original.wav", wav[0].numpy(), SR)
ts = sorted(times)
print(f"{src}: {F} frames from {start:.1f} s; codebooks {min(sched)}..{max(sched)}; "
      f"kbps {min(sched)*0.1375:.2f}..{max(sched)*0.1375:.2f}; "
      f"decode per 80 ms frame median {1000*ts[len(ts)//2]:.1f} ms, max {1000*ts[-1]:.1f} ms; "
      f"peak {curve.abs().max().item():.3f}")
