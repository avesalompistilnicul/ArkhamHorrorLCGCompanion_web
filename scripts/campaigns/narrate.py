"""Narrate story passages to MP3 with the voice Cioli chose (11 Dec 2026).

Usage: python3 scripts/campaigns/narrate.py src/data/story/<campaign>.json [--models DIR] [--force]

Recipe: kokoro-onnx v1.0 (model-files-v1.0 from github.com/thewh1teagle/kokoro-onnx releases:
kokoro-v1.0.onnx + voices-v1.0.bin), voice bm_fable, lang en-gb, speed 0.85, 0.9 s pause between
paragraphs; then ffmpeg -af "asetrate=24000*0.89,aresample=24000,atempo=1.1236,bass=g=4:f=120,loudnorm"
-ar 44100 -b:a 160k. No echo. Writes public/<passage.audio>, skipping files that exist unless --force.
Needs: pip install kokoro-onnx soundfile; ffmpeg.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

args = sys.argv[1:]
models = args[args.index('--models') + 1] if '--models' in args else os.path.expanduser('~/tts')
force = '--force' in args
story = json.load(open(args[0]))
k = Kokoro(os.path.join(models, 'kokoro-v1.0.onnx'), os.path.join(models, 'voices-v1.0.bin'))
FILTER = 'asetrate=24000*0.89,aresample=24000,atempo=1.1236,bass=g=4:f=120,loudnorm'

for p in story['passages']:
    dest = os.path.join('public', p['audio'])
    if os.path.exists(dest) and not force:
        print('skip', dest)
        continue
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    chunks, sr = [], 24000
    for para in p['paragraphs']:
        audio, sr = k.create(para, voice='bm_fable', speed=0.85, lang='en-gb')
        chunks += [audio, np.zeros(int(sr * 0.9), dtype=audio.dtype)]
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name, np.concatenate(chunks), sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-af', FILTER, '-ar', '44100', '-b:a', '160k', dest], check=True)
    print('wrote', dest)
