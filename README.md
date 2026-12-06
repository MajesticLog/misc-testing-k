# Hands-on tests of Kyutai's research

Notes, measurements and prototypes from testing the models and code that [Kyutai](https://kyutai.org) has published ([Hugging Face](https://huggingface.co/kyutai), [GitHub](https://github.com/kyutai-labs)), with the aim of building an interactive demo that is fun to use and explains the research to a general audience.

## Contents

| Path | What it is |
|---|---|
| [`inventory.md`](inventory.md) | Kyutai's projects, their licenses, measured performance and hosting needs; shortlist of three demo candidates (Mimi, CASA, Kairos) |
| [`TESTS.md`](TESTS.md) | Log of hands-on tests of six models (Pocket TTS, Mimi, OVIE, Kyutai STT, Hibiki-Zero, Kairos) on a single L40S GPU machine and on 2 CPU cores |
| [`mimi-layers/`](mimi-layers/README.md) | **"Draw the layers"**: draw how many Mimi codec layers a voice gets over time and hear the result. Working prototype, with browser tests and a recorded manual test |

## Status

Work in progress (December 2026). The Mimi prototype runs locally; nothing is hosted yet. CASA and Kairos are documented but have no prototype yet.

## Licenses of the models used

Model weights belong to Kyutai and keep their own licenses (listed in `inventory.md`). Mimi, used by the prototype, is under CC BY 4.0.
