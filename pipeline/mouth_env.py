#!/usr/bin/env python3
"""Make mouth.json for presenter.mjs: one loudness value (0..1) per video frame.
Usage: python3 mouth_env.py OUT.json FPS AUDIO [AUDIO ...]
Pass the narration tracks aligned to the video timeline (e.g. the final English and
Hindi voice tracks, before the music bed if you have them). The value per frame is the
max over the tracks, gated and normalised, so the mouth moves while either track speaks.
"""
import json, subprocess, sys
import numpy as np

out, fps, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
SR = 16000
hop = SR // fps
envs = []
for f in files:
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a:0', '-ac', '1', '-ar', str(SR),
                          '-af', 'highpass=f=120,lowpass=f=3800', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    n = len(x) // hop
    rms = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-9)
    db = 20 * np.log10(rms)
    ref = np.percentile(db, 97)
    e = np.clip((db - (ref - 22)) / 22, 0, 1)          # 22 dB window under the loud speech level
    envs.append(e)
L = max(len(e) for e in envs)
env = np.zeros(L, np.float32)
for e in envs:
    env[:len(e)] = np.maximum(env[:len(e)], e)
# light smoothing, quick attack, slower release
sm = np.zeros_like(env)
for i, v in enumerate(env):
    p = sm[i - 1] if i else 0
    sm[i] = p + (v - p) * (0.75 if v > p else 0.35)
json.dump([round(float(v), 3) for v in sm], open(out, 'w'))
print(out, len(sm), 'frames')
