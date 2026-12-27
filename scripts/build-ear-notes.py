"""Builds the guitar notes of the ear training drill into src/audio/ear-notes: one file per note, in tune, evenly loud, 1.6 s long.

  python3 scripts/build-ear-notes.py <folder with zones.json and acoustic/>     needs numpy, scipy and ffmpeg

The recordings are Arpely's CC0 acoustic guitar (src/audio/samples in github.com/acarsondave/arpely, sources in its docs/ASSETS.md).
A phone's speaker plays almost nothing under 450 Hz, so the overtones of the low notes are lifted until every note is about as loud there.
"""
import json, os, subprocess, sys
import numpy as np
import scipy.signal as sig

SR, LO, HI, SEC, FADE = 44100, 42, 76, 1.6, 0.25
OPEN = [64, 59, 55, 50, 45, 40]
src, out = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'src', 'audio', 'ear-notes')
zones = [z for z in json.load(open(f'{src}/zones.json'))['acoustic'] if z['layer'] == 0]
phone = sig.butter(4, 450, 'hp', fs=SR, output='sos')
over = sig.butter(1, 700, 'hp', fs=SR, output='sos')

def loud(x):
    """A-weighted level of the first second, dB."""
    x = x[:SR]
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    a = 1.2589 * 12194**2 * f**4 / ((f * f + 20.6**2) * np.sqrt((f * f + 107.7**2) * (f * f + 737.9**2)) * (f * f + 12194**2))
    return 10 * np.log10(np.sum(np.abs(np.fft.rfft(x) * a) ** 2) / len(x) ** 2 + 1e-15)

def note(midi):
    string = next(i for i, o in enumerate(OPEN) if o <= midi)
    z = min(zones, key=lambda z: abs(z['key'] - midi) + 1.2 * abs(z['s'] - string))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f"{src}/acoustic/{z['s']}-{z['key']}-0.mp3", '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    rate = 2 ** ((midi - z['key'] - z['cents'] / 100) / 12)
    t = np.arange(0, SEC, 1 / SR) * SR * rate
    y = np.interp(t, np.arange(len(x)), x, right=0.0)
    y[-int(FADE * SR):] *= np.linspace(1, 0, int(FADE * SR)) ** 2
    lift = 0.0
    while loud(sig.sosfilt(phone, y + lift * sig.sosfilt(over, y))) < loud(y + lift * sig.sosfilt(over, y)) - 3 and lift < 4:
        lift += 0.1
    return y + lift * sig.sosfilt(over, y), lift

os.makedirs(out, exist_ok=True)
for midi in range(LO, HI + 1):
    y, lift = note(midi)
    y *= 10 ** ((-29 - loud(sig.sosfilt(phone, y))) / 20)
    peak = np.abs(y).max()
    if peak > 0.89: y *= 0.89 / peak
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f'{out}/{midi}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
    print(midi, f'lift {lift:.1f} peak {peak:.2f} phone {loud(sig.sosfilt(phone, y)):.1f} full {loud(y):.1f}')
