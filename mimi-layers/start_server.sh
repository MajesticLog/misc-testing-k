#!/bin/bash
# (Re)start the "Draw the layers" server on port 8765, on 2 CPU cores
# (to behave like a small free CPU host). Run it from anywhere.
# Settings, as environment variables:
#   PYTHON   Python with the moshi package (default: python)
#   EN_CLIP  English voice clip (required)
#   FR_CLIP  French voice clip (required)
#   CORES    CPU cores to use (default: 2,3)
cd "$(dirname "$0")"
: "${EN_CLIP:?set EN_CLIP to an English voice clip}"
: "${FR_CLIP:?set FR_CLIP to a French voice clip}"
[ -f server.pid ] && kill "$(cat server.pid)" 2>/dev/null && sleep 1
nohup taskset -c "${CORES:-2,3}" "${PYTHON:-python}" server.py --en "$EN_CLIP" --fr "$FR_CLIP" > server.log 2>&1 &
echo $! > server.pid
for i in $(seq 60); do grep -q "Running on" server.log && break; sleep 1; done
grep -v NNPACK server.log
