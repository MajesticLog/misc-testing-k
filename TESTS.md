# Test log

Each entry: date, what was tested, environment(s), result, console errors, and for bugs: cause, how to reproduce, resolution.

## 2026-12-04 — GPU instance access

- **What:** SSH connection to the L40S instance and environment check.
- **Environment:** Windows 11 client (Windows OpenSSH + ssh-agent) → Ubuntu 24.04 instance.
- **Result:** OK. L40S (46 GB VRAM) visible in `nvidia-smi`, driver 580 / CUDA 13.0, 176 GB free disk, 94 GB RAM, Python 3.12.3, Hugging Face reachable.
- **Issue met:** first attempt failed with `Permission denied (publickey)`.
  - Cause: the private key is passphrase-protected; non-interactive SSH cannot prompt for it. The server did accept the key.
  - Resolution: key loaded into the Windows ssh-agent; connection through the Windows built-in OpenSSH client.
- **Missing tools noted (not installed yet):** uv, ffmpeg, git-lfs, nvcc.
