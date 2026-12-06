# Kyutai research inventory

Snapshot: 2026-12-04. Sources: https://kyutai.org (blog, papers), https://huggingface.co/kyutai (97 models, 13 datasets, 18 collections, 6 Spaces), https://github.com/kyutai-labs (37 repos).

**Reliability:** sections 1–3 were compiled on 2026-12-04 from listing pages and READMEs (weight licenses marked "?" were unverified at that point; items marked ⚠ had to be checked). Section 4 records what was then verified on model cards and by running the models; section 5 adds the three projects shortlisted for a demo (2026-12-05).

## 1. Projects by family

### Speech and audio (Kyutai's core)

| Project | What it does | Released | Size / hardware | License (code / weights) | Official public demo |
|---|---|---|---|---|---|
| **Moshi** | Full-duplex voice dialogue: listens and speaks at the same time, ~200 ms latency | 2024-09 | 7B, GPU ~24 GB (PyTorch); MLX on Mac; Rust | MIT/Apache / CC-BY 4.0 | moshi-chat.kyutai.org |
| **Mimi** | Neural audio codec: 24 kHz speech → 12.5 frames/s, 1.1 kbps | 2024-09 | 96M | Apache / CC-BY 4.0 | none (explainer blog post 2025-10 + `nanoGPTaudio`, `neural-audio-codecs-anims`) |
| **Interactivity alignment** | RL post-training of Moshi for pauses, turn-taking, backchannels, interruptions | 2026-06 | 8B, GPU | ? | samples dataset only |
| **MoshiRAG** | Moshi looks things up while still talking (async retrieval) | 2026-04 | 8B + retrieval LLM, 24 GB+ GPU, complex setup | MIT/Apache / CC-BY 4.0 | none |
| **MoshiVis** | Moshi that talks about an image | 2025-03 | 9B, GPU ~24 GB | MIT/Apache / CC-BY 4.0 (vision encoder ⚠) | vis.moshi.chat |
| **Hibiki** | Simultaneous speech translation FR→EN, keeps the speaker's voice | 2025-02 | 1B / 2B; GPU, MLX, iPhone | MIT/Apache / CC-BY 4.0 | samples Space only |
| **Hibiki-Zero** | Same idea, FR/ES/PT/DE→EN, trained without word alignments | 2026-02 | 3B, GPU 8–12 GB, `uvx hibiki-zero serve` | MIT / ? | samples Space only — **no live demo** |
| **Kyutai STT** | Streaming speech-to-text, word timestamps, semantic voice-activity detection | 2025-06 | 1B (EN+FR, 0.5 s delay), 2.6B (EN); GPU | MIT/Apache / CC-BY 4.0 | via unmute.sh |
| **Kyutai TTS 1.6B** | Streaming text-to-speech, EN+FR, voice conditioning | 2025-07 | 1.6B, GPU | ? | via unmute.sh |
| **Unmute** | Gives any text LLM ears and a voice (STT + LLM + TTS) | 2025-05 | GPU ≥16 GB, Docker, Linux only | MIT / ? | unmute.sh |
| **Pocket TTS** | TTS with voice cloning that runs on a laptop CPU, faster than real time; 6+ languages; models from 100M down to 1.9M params; training code released; RL update today (2026-12-04) | 2026-01 → now | CPU (2 cores), ~200 ms to first audio; community WASM / ONNX-web ports ⚠ | MIT / ? (per-voice licenses) | kyutai.org/pocket-tts |
| **Invincible Voice** | Dialogue assistant for people with ALS, built on STT + TTS | 2026-02 | — | MIT | invincible-voice.com |
| **Voice of Reason** | RL for spoken math (GLM-4-Voice) | 2026-09 | 9B | ? | none |
| **MuScriptor** | Multi-instrument music → MIDI | 2026-07 | 0.1–1B | ? | muscriptor.kyutai.org (+ your MuBirds) |

### Vision, video, world models

| Project | What it does | Released | Size / hardware | License | Official demo |
|---|---|---|---|---|---|
| **AURA** | Portrait photo + speech → streaming talking-head video | 2026-11 | 1.3B (576p, ~16–20 fps on H100) / 5B; GPU | weights **non-commercial** (CC BY-NC; 5B: Snap NC) | aura.kyutai.org (with Unmute) |
| **OVIE** | New viewpoints of a scene from a single photo, 116 FPS | 2026-04 | 0.1B | code: no license shown ⚠ | none |
| **CASA** | Vision-language model with cross-attention; real-time video captioning | 2025-12 | 3–4B, GPU | MIT / ? | gallery Space |
| **CADRE** | Video autoencoders for interactive world models | 2026-10 | 0.6B | MIT / ? | "live demo" mentioned ⚠ |
| **MIRA** | Playable multiplayer Rocket League world model (with General Intuition, Epic) | 2026-07 | 5B, B200 | ? | mira-wm.com |
| **Surflo** | 3D surfaces from unposed photos | 2026-07 | — | — | none |
| **REKI** | Robot vision-language-action model | 2026-10 | 2.4B | MIT / CC BY-NC-SA | none |

### Text / LLM and methods

| Project | What it does | Released | Notes |
|---|---|---|---|
| **Helium 1** | 2B multilingual LLM, plus domain variants (books, science, wiki…) | 2025-04 | GPU or CPU-quantized |
| **Kairos** | How the date of training data affects an LLM; 6B model pretrained on time-ordered web data; temporal QA benchmark | 2026-05 | ⚠ whether intermediate "by date" checkpoints are public |
| **ARC-Encoder** | Compresses LLM context into fewer continuous vectors | 2026-04 | technical |
| **Modular tokenizers, Neutral residues, Logit-PSV, FID lottery, Drifting, Structure-agnostic distillation** | Methods papers | 2025–26 | hard to turn into a public demo |

## 2. First assessment for a demo

Criteria: explainable to the general public, fun or shareable, **reliably hostable** (no permanent paid GPU), not just a copy of an existing official demo.

| Candidate | Explain | Fun | Hosting | Duplicates official demo? | Comment |
|---|---|---|---|---|---|
| **Pocket TTS** | ✅ "a voice that fits on a laptop CPU" | ✅ voice cloning, games with voices | ✅ CPU (HF free CPU Space) or even in-browser ⚠ | partly (try-it page exists) | Strongest on "it works". Voice cloning needs safeguards (consent, prohibited uses). Today's RL release is very recent. |
| **Mimi codec** | ✅ "how an AI turns sound into tokens" | ✅ if playful (hear your voice at different bitrates) | ✅ probably CPU ⚠ | no live demo | Explains the foundation of all their speech models. |
| **Hibiki-Zero** | ✅ "it translates while you're still talking, in your own voice" | ✅ | ⚠ GPU 8–12 GB (Kyutai GPU or ZeroGPU in non-live mode) | no live demo | Fills a gap; hosting is the risk. |
| **Moshi (+ interactivity)** | ✅ full-duplex vs walkie-talkie | ✅ | ❌ 24 GB GPU live | yes | Hard to beat moshi.chat. |
| **AURA** | ✅ | ✅ | ❌ GPU, non-commercial weights | yes | Deepfake concerns. |
| **OVIE** | ✅ "step into your photo" | ✅ | ✅ 0.1B, maybe CPU ⚠ | no | Further from Kyutai's speech identity; license unclear. |
| **Kairos** | ✅ "an AI frozen in time" | ✅ | ⚠ 6B GPU | no | Depends on public dated checkpoints ⚠. |
| **Kyutai STT** | ✅ semantic VAD, live timestamps | ~ | ⚠ GPU | via Unmute | Better as a component. |

## 3. To verify next (status as of 2026-12-07)

1. Weight licenses on model cards: Pocket TTS, Hibiki-Zero, TTS 1.6B, OVIE, Kairos. → done, section 4 (CASA: section 5).
2. Pocket TTS: does it run on the free Hugging Face CPU tier with acceptable latency? State of the in-browser ports. → 3.5x real time on 2 CPU cores of the test machine; a real free Space not measured yet.
3. Mimi: CPU speed for encode/decode at several bitrates (number of codebooks). → done, ~10x real time on 2 cores; variable number of codebooks in real time (`mimi-layers/`).
4. Hibiki-Zero: VRAM and latency on the L40S. → done, 13.2 GB, 3.4x real time (file mode; live mode not tested).
5. Kairos: are dated checkpoints public? → yes, see section 5.

## 4. Verified 2026-12-04 (model cards + hands-on tests on the L40S)

Details of each test in `TESTS.md`.

| Project | Weights license (model card) | Gated? | Measured | Hosting implication |
|---|---|---|---|---|
| Pocket TTS | CC BY 4.0; prohibited: cloning without consent, deception | voice-cloning weights gated (HF login + accept terms); non-cloning version works without login | 3.5x real time on **2 CPU cores**, 1.4 GB RAM | free CPU Space OK; cloning needs an HF token in the Space |
| Pocket TTS voices (`tts-voices`) | per voice: CC0, CC BY 4.0, some **CC BY-NC** (expresso, ears) | no | — | attribution for CC BY voices; avoid NC voices if unsure |
| Mimi | CC BY 4.0 | no | ~10x real time on **2 CPU cores** at all bitrates (0.14–4.4 kbps) | free CPU Space OK |
| Hibiki-Zero 3B | **CC BY-NC-SA 4.0** | no | 3.4x real time, 13.2 GB VRAM, correct FR→EN translation | GPU needed |
| STT 1B en/fr | CC BY 4.0 | no | ~4x real time on GPU, accurate EN and FR | GPU (CPU untested) |
| TTS 1.6B en/fr | CC BY 4.0; cloning only via pre-computed voice embeddings | no | not tested | GPU |
| OVIE | HF says MIT, but the GitHub repo has **no LICENSE file** | no | 14 ms/view on GPU (0.7 GB), 2.7 s/view on 2 CPU cores | CPU possible but slow; GPU for real time |
| Kairos (Sequential Helium 6B) | HF: CC BY-SA 4.0; GitHub README: CC BY 4.0 (conflict) | no | 12.6 GB VRAM, ~1 s per answer; year checkpoints 2020–2025 as subfolders | GPU needed; base model needs filtering |

Community in-browser ports of Pocket TTS (listed in its README, not official): WASM (laurentmazare.github.io/pocket-tts), ONNX Runtime Web (HF Space KevinAHM/pocket-tts-web), jax-js (jax-js.com/tts), sherpa-onnx WASM.

## 5. Shortlist for a demo (2026-12-05)

Three candidates, one folder each in the repo when work starts. Only one will become the final demo.

| Project | Demo idea | State |
|---|---|---|
| **Mimi** | Draw how many codec layers (1–32) a voice gets over time and hear it degrade and rebuild | prototype working: [`mimi-layers/`](mimi-layers/README.md) |
| **CASA** | Live commentary of a video, possibly as audio description for blind or low-vision people (to be confirmed) | not run yet; facts below come from the model cards and README |
| **Kairos** | Ask the model questions and guess the year its training data stops at | 4 of 6 yearly checkpoints tested on 2026-12-04 (section 4) |

**CASA** (read 2026-12-05, not tested): code MIT (github.com/kyutai-labs/casa). Weights CC BY-NC-SA 4.0, plus the Qwen Research License (frozen Qwen2.5-VL image encoder). Models of 2–3B parameters; `CASA-Qwen2_5-VL-3B-LiveCC` is fine-tuned for live video captioning (frames at 2 fps), English only, on transcripts of what people say over their videos (Live-WhisperX-526K), so it may comment rather than describe. Official scripts caption a video, narrate it with Pocket TTS, and provide a Gradio live UI. Reported on H100: ~74 ms per frame to first token, ~40 tokens/s, ~8 GiB, flat over 512 frames (a token-insertion model grows to 63 GiB). Requires flash-attention.

**Kairos** (model card read 2026-12-05): `kyutai/Sequential_Helium_6B` has one checkpoint per year of training data, 2020 to 2025 (root = 2025; 2021 and 2023 not downloaded yet), all starting in 2018, plus "shuffled" controls trained on the same data in random order (2020, 2024, 2025). Base models, not chat models: questions must be phrased as text to complete. Trained on 24 European languages. Benchmark: `kyutai/KairosQA` (7,000+ dated questions; license to check). The repo root now lists a `config.json` (it was missing when tested on 2026-12-04; to re-check).
