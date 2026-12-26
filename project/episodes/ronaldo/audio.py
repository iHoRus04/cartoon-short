import json, os, subprocess, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try:
    import soundfile as sf
except ImportError:
    sf = None

CFG = json.load(open('ronaldo_config.json', encoding='utf-8'))
sr = 44100
SFX_BANK = r'D:\sfx-bank\free-sfx-library'
n = round(CFG['n_frames'] / 30 * sr)
cut = round(CFG['end_card_start_s'] * sr)

raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'])
v = np.frombuffer(raw, np.float32).astype(float)
voice = np.pad(v, (0, max(0, n - len(v))))[:n]
fx = np.zeros(n)
mus = np.zeros(n)

def put(b, t, y):
    i = max(0, int(t * sr))
    if i >= n or len(y) == 0:
        return
    m = min(len(y), n - i)
    b[i:i + m] += y[:m]


def norm(y, p):
    mx = np.max(np.abs(y)) if len(y) else 0
    return (y / mx * p) if mx > 1e-8 else y


def mix2(a, wa, b, wb):
    m = min(len(a), len(b))
    return norm(a[:m], wa) + norm(b[:m], wb)


def fade_io(y, fi=0.02, fo=0.04):
    if len(y) < 8:
        return y
    idx = np.arange(len(y))
    e1 = np.minimum(1.0, idx / max(1, int(fi * sr))) if fi > 0 else 1.0
    e2 = np.minimum(1.0, (len(y) - idx) / max(1, int(fo * sr))) if fo > 0 else 1.0
    return y * np.minimum(e1, e2)


def load_sfx(path, dur=None, fade=0.03, ss=0.0, af=None):
    cmd = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss > 0 else []) + ['-i', path] + (['-t', str(dur)] if dur else [])
    if af:
        cmd += ['-af', af]
    cmd += ['-f', 'f32le', '-ac', '1', '-ar', str(sr), '-']
    y = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).astype(float)
    return fade_io(y, 0.01, fade) if fade else y


def bank_sfx(rel, dur=None, fade=0.03, ss=0.0, pitch=1.0, lp=None):
    local_p = os.path.join('sfx', os.path.basename(rel))
    p = local_p if os.path.isfile(local_p) else os.path.join(SFX_BANK, rel.replace('/', os.sep))
    filters = []
    if abs(pitch - 1.0) > 1e-3:
        filters.append(f"asetrate={int(sr * pitch)},aresample={sr}")
    if lp:
        filters.append(f"lowpass=f={int(lp)},lowpass=f={int(lp)}")
    af = ','.join(filters) if filters else None
    return load_sfx(p, dur, fade, ss, af=af)


def loop_bed(y, total_dur, xfade=0.35):
    need = int(total_dur * sr)
    if len(y) == 0:
        return np.zeros(need)
    xf = min(int(xfade * sr), max(16, len(y) // 4))
    step = max(1, len(y) - xf)
    out = np.zeros(need + len(y))
    pos = 0
    while pos < need:
        blk = fade_io(y, xfade if pos > 0 else 0.04, xfade)
        out[pos:pos + len(blk)] += blk
        pos += step
    return out[:need]


def grms(y):
    w = int(0.4 * sr)
    r = np.array([np.sqrt(np.mean(y[i:i + w] ** 2)) for i in range(0, len(y) - w, w)])
    r = r[r > 1e-4]
    if len(r) == 0:
        return 1e-3
    r = r[r > r.mean() * 0.3]
    return np.sqrt(np.mean(r ** 2))



pk = float(np.max(np.abs(voice)))
vr = grms(voice)

def effect(path, t, dur, level, ss=0.0, lp=None, pitch=1.0):
    y = bank_sfx(path, dur=dur, ss=ss, lp=lp, pitch=pitch)
    put(fx, t, norm(y, pk * level))

# Scene 1: CR7 pop-in (0.12s), 1,000-ball stack building on table (1.75-2.55s "hits one thousand"), 497-cup stack building on table (7.80-9.0s "four hundred and ninety-seven"), Zero slam (14.36s)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 0.12, 0.36, 0.11, lp=4200)
effect('sounds/sfx-kit/impacts/impact-light-soft.wav', 0.34, 0.20, 0.10, lp=3600)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 1.76, 0.85, 0.12, lp=4400)
for jt, p_ in [(1.96, 0.96), (2.06, 1.00), (2.16, 1.04), (2.26, 1.08)]:
    effect('sounds/sfx-kit/mechanical/mechanical-ratchet-light.wav', jt, 0.14, 0.13, pitch=p_)
effect('sounds/sfx-kit/impacts/impact-light-soft.wav', 2.37, 0.24, 0.13)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 7.80, 1.25, 0.12, lp=4800)
effect('sounds/sfx-kit/booms-and-bass/boom-hit-soft.wav', 14.36, 0.48, 0.19)

# Scene 2: 3 Legends warm pop + pan thuds (16.69s, 17.90s, 18.71s), then CR7 Siuuu heavy slam + scale reversal (20.75s)
for idx_l, t_l in enumerate((16.69, 17.90, 18.71)):
    effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', t_l, 0.30, 0.12, lp=4600, pitch=1.0 - idx_l * 0.04)
    effect('sounds/sfx-kit/impacts/impact-heavy-soft.wav', t_l + 0.21, 0.25, 0.16, lp=3800)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 20.75, 0.42, 0.18, lp=5000)
effect('sounds/sfx-kit/booms-and-bass/boom-hit-soft.wav', 20.75, 0.72, 0.25)
effect('sounds/plinkfx/world/metal-clang-1.wav', 20.79, 0.38, 0.15, lp=5200)

# Scene 3: Cold rain (23.80-32.34s), slab shatter + stones hitting floor (32.34-33.05s), +170 odometer roll & 8 TO GO
effect('sounds/plinkfx/nature/rain-loop-1.wav', 23.80, 8.54, 0.075, lp=4200)
effect('sounds/plinkfx/world/rock-crumble-1.wav', 32.34, 0.82, 0.24, lp=6200)
effect('sounds/lavender-cc0-sounds/75-cc0-breaking-falling-hit-sfx/bfh1_rock_falling_01.ogg', 32.48, 0.72, 0.16, lp=6400)
for j, t_st in enumerate((32.60, 32.76, 32.92)):
    effect(f'sounds/plinkfx/nature/stone-drop-{j + 1}.wav', t_st, 0.24, 0.13)
for jt, p_ in [(32.95, 0.96), (33.40, 1.02), (33.92, 1.08), (34.42, 1.14)]:
    effect('sounds/sfx-kit/mechanical/mechanical-ratchet-light.wav', jt, 0.16, 0.12, pitch=p_)
effect('sounds/sfx-kit/impacts/impact-light-soft.wav', 35.92, 0.22, 0.13)

# Scene 4: Mbappe (37.75s) & Haaland (40.80s) pop-in + stair climbing footsteps (38.0-45.6s)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 37.75, 0.34, 0.12, lp=4800)
for j, t_s in enumerate(np.arange(38.02, 40.32, 0.32)):
    effect(f'sounds/plinkfx/footstep/step-metal-{1 + j % 2}.wav', float(t_s), 0.18, 0.085)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 40.80, 0.34, 0.12, lp=4600)
for j, t_s in enumerate(np.arange(41.52, 45.60, 0.35)):
    effect(f'sounds/plinkfx/footstep/step-metal-{1 + j % 2}.wav', float(t_s), 0.18, 0.090, pitch=0.92)

# Scene 5: CR7 kick (48.10s), 1,000 screen pop & camera shutters (48.35-49.2s), Messi pop-in (50.48s)
effect('sounds/plinkfx/hit/kick-2.wav', 48.10, 0.30, 0.23)
effect('sounds/soundkit/sfx/light-switch-click.wav', 48.35, 0.18, 0.11)
for t_cam, lv in [(48.38, 0.12), (48.72, 0.10), (49.10, 0.09)]:
    effect('sounds/soundkit/sfx/camera-shutter-snap.wav', t_cam, 0.26, lv)
effect('sounds/sfx-kit/appear-and-vanish/appear-burst.wav', 50.48, 0.36, 0.12, lp=4800)

# Music bed: -19 dB below active voice (>= 18 dB margin), NO whoosh transitions, hard cut at 58.30s
bed = bank_sfx('sounds/soundkit/music-beds/cinematic-synth-pad.mp3', fade=0)
mus = loop_bed(bed, CFG['end_card_start_s'])
mus *= vr * (10 ** (-19.0 / 20.0)) / max(1e-8, grms(mus))
mus = np.pad(mus, (0, max(0, n - len(mus))))[:n]
mus[int(55.72 * sr):cut] *= 1.08
for a_m, b_m in [(14.08, 14.36), (20.42, 20.72), (32.06, 32.34)]:
    mus[int(a_m * sr):int(b_m * sr)] *= 0.15

# Strict absolute silence from 58.30s through 60.80s end card
voice[cut:] = 0
fx[cut:] = 0
mus[cut:] = 0

y = voice + fx + mus
y *= min(1.0, 0.99 / max(1e-8, float(np.max(np.abs(y)))))
if sf:
    sf.write('mix.wav', y, sr)
else:
    with wave.open('mix.wav', 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sr)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"Mix ready: {len(y)/sr:.2f}s; music -19.0 dB vs active voice; silent >= {CFG['end_card_start_s']}s")
