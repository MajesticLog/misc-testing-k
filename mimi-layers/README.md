# Draw the layers — hear what each Mimi layer adds to a voice

A small web demo of [Mimi](https://huggingface.co/kyutai/mimi), the neural audio codec under Kyutai's speech models (Moshi, Hibiki, Kyutai STT/TTS). Mimi turns speech into tokens: 12.5 frames per second, each frame a stack of up to 32 layers (codebooks). You draw how many layers the voice gets over 5 seconds, and hear the voice rebuilt with that many layers at each moment.

![Drawing a curve on the empty chart, then playing it](media/manual-test-freehand.gif)

Video with sound:

https://github.com/user-attachments/assets/3b1312d0-f46f-40ec-ba04-aeb40c2b42a3

The same video is in the repository (download): [media/manual-test-freehand.mp4](media/manual-test-freehand.mp4)

**Status:** work in progress, tested locally through an SSH tunnel; not hosted yet.

## How it works

1. At startup, `server.py` encodes two 5 s clips (English and French) once with all 32 Mimi codebooks, and keeps, for each number of codebooks from 1 to 32, the corresponding latent.
2. The page (`static/index.html`) lets you draw a curve on a chart: 0–5 s across, 1–32 layers up, one value per 80 ms frame (62 frames). Frames you did not draw take the value of the nearest drawn frame (shown lighter).
3. *Play my curve* sends the 62 values to the server. For each frame it takes the latent built from that many codebooks, runs Mimi's decoder once over the whole clip, and returns a WAV (~0.33 s on 2 CPU cores).
4. *Play full quality* plays the same clip with all 32 layers, for comparison.

One layer is 0.14 kbit/s (12.5 frames/s × 11 bits); 32 layers are 4.4 kbit/s.

## Run it

Requirements: Python with the `moshi` package (0.2.13 tested; it brings `torch`, `sphn`, `aiohttp`). CPU only; no GPU needed.

```bash
python server.py --en <english clip> --fr <french clip> --port 8765
# then open http://localhost:8765
```

`start_server.sh` (re)starts it in the background on 2 CPU cores and stops the previous copy: `PYTHON=<python with moshi> EN_CLIP=<clip> FR_CLIP=<clip> ./start_server.sh`. Other scripts:
- `extract_curve.py`: reads a hand-drawn curve (green line on an image) into one number of codebooks per frame (used for `default_curve.json`, the "Try an example" curve).
- `apply_curve.py`: applies such a curve to a clip from the command line (frame-by-frame streaming decode).

## Tests

Full log: [TESTS.md](TESTS.md).

- **Automated (Playwright, Chromium desktop, Firefox desktop, Chromium with Pixel 7 emulation):**
  - `tests/ui_test.cjs`: empty start, *Try an example*, drawing, playback, voice switch, full quality, *Clear*.
  - `tests/freehand_test.cjs`: one irregular, hand-like stroke over the empty chart (mouse on desktop, real touch events on mobile); the played curve must follow it everywhere, edges included.
  - Run with the server reachable at `http://localhost:8765`: `NODE_PATH=<path to node_modules with playwright> node tests/ui_test.cjs <screenshot dir>`
- **Manual test (2026-12-06, desktop browser through an SSH tunnel):** a curve drawn freehand on the empty chart, then played with the English voice. The recording above shows the drawing, the "Rebuilding the voice…" step, the playhead and layer readout during playback, and the end of playback. The soundtrack is the demo's output only (sound from 5.0 s to 10.0 s, the 5 s clip). Video trimmed at 10.1 s, before the screen recorder's own overlay appears.

## Credits and licenses

- Mimi by [Kyutai](https://kyutai.org), weights under CC BY 4.0, used through the [`moshi`](https://github.com/kyutai-labs/moshi) package.
- English clip: Kyutai sample (`bria.mp3`). French clip: generated with Kyutai's [Pocket TTS](https://github.com/kyutai-labs/pocket-tts).
