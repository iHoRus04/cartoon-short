import os, subprocess, wave
import numpy as np

sr = 44100
DUR = 6.0
n = int(sr * DUR)
mix = np.zeros(n, dtype=np.float64)
SFX_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'sfx'))

def load_sfx(name):
    p = os.path.join(SFX_DIR, name)
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'],
        capture_output=True
    ).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    pk = np.max(np.abs(x)) if len(x) else 1.0
    return x / max(pk, 1e-6)

def put(t_sec, snd, gain=0.25, max_dur=None, fade_in=0.01, fade_out=0.06):
    if len(snd) == 0:
        return
    y = snd.copy()
    if max_dur is not None:
        y = y[:int(max_dur * sr)]
    fi = min(len(y), max(1, int(fade_in * sr)))
    fo = min(len(y), max(1, int(fade_out * sr)))
    y[:fi] *= np.linspace(0, 1, fi)
    y[-fo:] *= np.linspace(1, 0, fo)
    i0 = max(0, int(t_sec * sr))
    if i0 >= n:
        return
    y = y[:n - i0]
    mix[i0:i0 + len(y)] += y * gain

# Warm gentle cafe music bed (very subtle so foley stays crisp)
bgm = load_sfx('casual-afternoon.mp3')
put(0.0, bgm, gain=0.11, max_dur=6.0, fade_in=0.35, fade_out=0.65)

# 1.38s: Messi pushes up & wooden chair slides back slightly
put(1.36, load_sfx('foley-fabric-slide.wav'), gain=0.22, max_dur=0.45, fade_in=0.02, fade_out=0.12)
put(1.44, load_sfx('wood_slam_01.ogg'), gain=0.14, max_dur=0.25, fade_in=0.01, fade_out=0.10)

# 2.10s: Open arms celebration cloth movement
put(2.08, load_sfx('cloth-2.wav'), gain=0.20, max_dur=0.40, fade_in=0.02, fade_out=0.10)

# 2.95s: Quick turn back toward chair
put(2.96, load_sfx('fast-cloth-swish.wav'), gain=0.13, max_dur=0.32, fade_in=0.02, fade_out=0.10)

# 3.85s: Confident hand gesture cloth rustle
put(3.82, load_sfx('cloth-2.wav'), gain=0.14, max_dur=0.30, fade_in=0.02, fade_out=0.08)

# 5.10s: Messi sits back down onto wooden chair (thud + wood settle + subtle cup clink)
put(5.08, load_sfx('thud-1.wav'), gain=0.34, max_dur=0.32, fade_in=0.005, fade_out=0.12)
put(5.11, load_sfx('wood_slam_04.ogg'), gain=0.18, max_dur=0.30, fade_in=0.01, fade_out=0.12)
put(5.15, load_sfx('book-place.wav'), gain=0.14, max_dur=0.22, fade_in=0.005, fade_out=0.08)

mix = np.clip(mix, -0.98, 0.98)
out_wav = os.path.join(os.path.dirname(__file__), 'mix_messi_demo.wav')
with wave.open(out_wav, 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((mix * 32767.0).astype('<i2').tobytes())
print('Wrote', out_wav)
