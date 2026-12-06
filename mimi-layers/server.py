"""Small web server for the "draw the layers" Mimi demo.

At startup, each voice clip (5 s) is encoded once with all 32 Mimi codebooks,
and the latent for every possible number of codebooks (1..32) is kept in
memory. When the page sends a curve (one number of codebooks per 80 ms
frame), the server picks, for each frame, the latent made from that many
codebooks, runs Mimi's decoder once, and returns a WAV file.

This is the "offline" method of mimi_vary.py: same sound as decoding frame by
frame (difference measured on 2026-12-04: max 0.01-0.02 for a peak of 0.53),
but one decoder pass instead of 62, so the answer comes back faster.

CPU only, 2 threads, to behave like a free Hugging Face CPU Space.

Usage: python server.py --en <english clip> --fr <french clip> [--port 8765]
"""
import argparse
import asyncio
import io
import json
import time
import wave
from pathlib import Path

import numpy as np
import sphn
import torch
from aiohttp import web
from huggingface_hub import hf_hub_download
from moshi.models import loaders

SR = 24000
FRAME_RATE = 12.5
N_FRAMES = 62  # 5 s of 80 ms frames (the last one is shorter)
MAX_CODEBOOKS = 32
HERE = Path(__file__).parent

torch.set_num_threads(2)


def load_mimi():
    mimi = loaders.get_mimi(hf_hub_download(loaders.DEFAULT_REPO, loaders.MIMI_NAME), device="cpu")
    mimi.set_num_codebooks(MAX_CODEBOOKS)
    return mimi


def prepare_voice(mimi, path):
    """Encode the first 5 s of a clip; keep one latent per number of codebooks."""
    wav, _ = sphn.read(path, sample_rate=SR)
    wav = torch.from_numpy(wav[:1, : int(N_FRAMES / FRAME_RATE * SR)])[None]  # [1, 1, T]
    with torch.no_grad():
        codes = mimi.encode(wav)[..., :N_FRAMES]  # [1, 32, F]
        latents = torch.stack(
            [mimi.decode_latent(codes[:, :n]) for n in range(1, MAX_CODEBOOKS + 1)]
        )  # [32, 1, D, F]: latents[n - 1] uses the first n codebooks
    return latents


def render(mimi, latents, codebooks):
    """Decode one clip where frame t uses codebooks[t] codebooks."""
    with torch.no_grad():
        frames = [latents[n - 1, ..., t] for t, n in enumerate(codebooks)]
        mixed = torch.stack(frames, dim=-1)  # [1, D, F]
        emb = mimi._to_encoder_framerate(mixed)
        (emb,) = mimi.decoder_transformer(emb)
        audio = mimi.decoder(emb)[0, 0].numpy()
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return buf.getvalue()


def parse_curve(data):
    """Check the request: a known voice and N_FRAMES whole numbers in 1..32."""
    voice = data.get("voice")
    values = data.get("codebooks")
    if not isinstance(values, list) or len(values) != N_FRAMES:
        raise web.HTTPBadRequest(text=f"codebooks must be a list of {N_FRAMES} numbers")
    try:
        values = [int(round(float(v))) for v in values]
    except (TypeError, ValueError):
        raise web.HTTPBadRequest(text="codebooks must be numbers")
    return voice, [min(MAX_CODEBOOKS, max(1, v)) for v in values]


async def handle_render(request):
    app = request.app
    voice, codebooks = parse_curve(await request.json())
    if voice not in app["voices"]:
        raise web.HTTPBadRequest(text=f"unknown voice {voice!r}")
    t0 = time.time()
    async with app["lock"]:  # one render at a time: the CPU has 2 threads
        wav_bytes = await asyncio.get_running_loop().run_in_executor(
            None, render, app["mimi"], app["voices"][voice], codebooks
        )
    ms = round(1000 * (time.time() - t0))
    print(f"render voice={voice} codebooks {min(codebooks)}..{max(codebooks)} in {ms} ms", flush=True)
    return web.Response(body=wav_bytes, content_type="audio/wav", headers={"X-Render-Ms": str(ms)})


async def handle_config(request):
    default = json.loads((HERE / "default_curve.json").read_text())
    return web.json_response({
        "frames": N_FRAMES,
        "frame_rate": FRAME_RATE,
        "max_codebooks": MAX_CODEBOOKS,
        "voices": list(request.app["voices"]),
        "default_curve": default["codebooks"],
    })


async def handle_index(request):
    return web.FileResponse(HERE / "static" / "index.html")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--en", required=True, help="English voice clip")
    p.add_argument("--fr", required=True, help="French voice clip")
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--port", type=int, default=8765)
    args = p.parse_args()

    t0 = time.time()
    mimi = load_mimi()
    voices = {"en": prepare_voice(mimi, args.en), "fr": prepare_voice(mimi, args.fr)}
    print(f"ready in {time.time() - t0:.1f} s", flush=True)

    app = web.Application()
    app["mimi"], app["voices"], app["lock"] = mimi, voices, asyncio.Lock()
    app.router.add_get("/", handle_index)
    app.router.add_get("/api/config", handle_config)
    app.router.add_post("/api/render", handle_render)
    app.router.add_static("/static", HERE / "static")
    web.run_app(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
