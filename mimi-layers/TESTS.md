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

## 2026-12-06 — "Draw the layers" web page (first version)

- **What:** `server.py` (aiohttp, already installed with `moshi`; CPU, 2 threads, cores 2–3 of the instance) + `static/index.html` (plain HTML/JS, no build). The user draws the number of layers over 5 s; the server rebuilds the clip (English or French) and returns a WAV.
- **Method:** the "offline" decode of `mimi_vary.py` (per-frame latent with n codebooks, one decoder pass), not frame-by-frame streaming: same sound (measured difference 0.01–0.02 on 2026-12-04), faster answer.
- **Server checks (curl on the instance):** starts in 1.3 s (both clips encoded, 32 latents each kept in memory). Render of 5 s: 330–410 ms on 2 cores. Output: 16-bit mono 24 kHz WAV. A malformed request (1 value instead of 62) gets `400 codebooks must be a list of 62 numbers`.
- **Browser tests (`tests/ui_test.cjs`, Playwright 1.65.2, through an SSH tunnel to `localhost:8765`):** Chromium desktop, Firefox desktop, Chromium with Pixel 7 emulation. In each: page loads; drawing a stroke changes 20 frames and stays within 1..32; *Play my curve* sends exactly the drawn values and the selected voice, gets audio back (~330 ms), readout moves during playback, playback ends; *Play full quality* sends 32 layers with the French voice; *Reset* restores the example curve. **All checks pass, no console errors or warnings** in the three environments. Screenshots in `test-audio/mimi-web/` (local).
- **Issue met while deploying:** `pkill -f 'python server.py'` inside an `ssh "..."` command killed the SSH command itself (its own command line contains the pattern), leaving an orphan server on port 8765 (`address already in use` on restart). Fix: `start_server.sh` stores the server PID in `server.pid` and stops that process only; the orphan was stopped with `fuser -k 8765/tcp`.
- **Not covered by the automated tests:** sound quality (headless browsers play audio silently), real touch drawing on a phone (the mobile test uses mouse events), text size of the axis labels on small screens (small, readable in the screenshot).

## 2026-12-06 — Freehand drawing of a whole new curve (`tests/freehand_test.cjs`)

- **What:** one irregular stroke, as a person would draw it: starts left of the chart, uneven speed (some jumps of up to 86 px between pointer events), ±2 px tremor, one small backtrack, a moment above the top of the chart. Mouse in Chromium and Firefox desktop; **real touch events** (Chrome DevTools Protocol) in Chromium with Pixel 7 emulation.
- **Works in all three:** the stroke replaces the curve where it passes (mean gap 1.1 layers to the intended shape), gaps between fast pointer events are filled, the backtrack is handled, values above the chart are clamped to 32, the drawn curve is sent and played. No console errors.
- **Problem found (all three environments):** frames the stroke does not pass over keep the **old example curve**. Here the stroke ended at x=809 px, just before the last frame (starts at 815 px): the last 80 ms kept the example value 4 while the stroke was at ~32. Reproduce: `NODE_PATH=<path to node_modules with playwright> node mimi-layers/tests/freehand_test.cjs`. Cause: drawing only writes the frames between consecutive pointer positions; nothing resets or extends the rest. A person stopping a little before the edge, or drawing over part of the chart, hears pieces of the example curve. Status: fix to be agreed.
- **Test artefact (not a page bug):** in Chromium's touch emulation, the first tap after a swipe is ignored, even when the swipe is over plain text outside the chart; a second tap works. The test taps an empty corner first. To check on a real phone.
- **Resolution (same day):** the page now starts on an **empty chart** ("Draw a curve here"). Frames nobody drew take the value of the nearest drawn frame (shown lighter on the chart), so a stroke that stops short of an edge continues to it. "Reset" became **"Clear"**; the hand-drawn example moved to a **"Try an example"** button. "Play my curve" stays disabled until something is drawn; all buttons wait until the settings are loaded. Change in `static/index.html` only.
- **Retest after the fix,** in the same three environments (Chromium desktop, Firefox desktop, Chromium Pixel 7 with real touch events):
  - `freehand_test.cjs`: chart starts empty; the played curve follows the stroke everywhere, edges included (max gap 2.0 layers, mean 0.63–0.65, previously 28 at the last frame); sent and played. All pass.
  - `ui_test.cjs` (updated for the new buttons): empty start with Play disabled, *Try an example*, drawing, playback, French full quality, *Clear* empties the chart and disables Play. All pass.
  - No console errors or warnings. Screenshots checked: empty chart with hint, filled-in end drawn lighter.
  - A mistake in the first version of the updated freehand test (the "starts empty" check ran after the stroke) was fixed in the test, not the page.

## 2026-12-06 — Manual test by Zoé (screen recording)

- **Environment:** desktop browser on Windows, page served from the instance through the SSH tunnel (`http://localhost:8765`).
- **What:** a curve drawn freehand on the empty chart (8 → 1 → 16 layers, then a dip and a final rise), played with the English voice.
- **Result:** works. Recording shows the drawing with the filled-in end drawn lighter, "Rebuilding the voice…", playback with moving playhead and readout (1 layer · 0.14 kbit/s to 18 layers · 2.48 kbit/s), "rebuilt in 330 ms", then "Done".
- **Recording:** `media/manual-test-freehand.mp4` (sound) and `.gif` (preview), trimmed at 10.1 s from the original 10.8 s to drop the screen recorder's overlay and final black frame. Soundtrack checked with ffmpeg `silencedetect`: sound only from 5.0 to 10.0 s, i.e. the 5 s clip played by the demo (no microphone).

## 2026-12-07 — Generic start script, line endings

- **Change:** `start_server.sh` no longer contains paths of the test machine: it runs from its own folder and takes `PYTHON`, `EN_CLIP`, `FR_CLIP`, `CORES` as environment variables.
- **Bug found:** the script copied from a Windows checkout failed on Linux (`$'\r': command not found`, `cd: $'...\r': No such file or directory`). Cause: git on Windows converts text files to Windows line endings (CRLF) in the working copy; bash does not accept them. Reproduce: check out on Windows with `core.autocrlf=true`, copy `start_server.sh` to Linux, run it. Resolution: `.gitattributes` with `*.sh text eol=lf`, so shell scripts always keep Unix line endings.
- **Retest on the instance:** without clips the script stops with `set EN_CLIP to an English voice clip`; with clips it stops the previous server (by PID) and starts a new one, ready in 1.5 s; page reachable through the tunnel. `ui_test.cjs` and `freehand_test.cjs` rerun in Chromium desktop, Firefox desktop and Chromium mobile: all pass, no console errors.

## 2026-12-07 — Video link in the README did not play

- **Reported by Zoé:** clicking the MP4 link in `README.md` on GitHub downloads the file instead of playing it.
- **Reproduced:** GitHub's page for the file has no `<video>` player, only "View raw" / "Download raw file"; the raw file is served as `application/octet-stream`, so browsers download it.
- **Cause:** GitHub does not play video files stored in a repository. It plays videos uploaded through its web editor (hosted under `github.com/user-attachments/assets/...`) when the address is alone on a line of a README.
- **First attempt:** video uploaded in an edit that was then cancelled: its address answered `404 Not Found` without being logged in (visible only to the uploader). Not used.
- **Resolution:** Zoé uploaded the video in a README edit and committed it on GitHub. Checked logged out: the address serves the file (byte-identical to `media/manual-test-freehand.mp4`), and the README page contains a `<video>` player. The repository link is kept and labelled as a download.
