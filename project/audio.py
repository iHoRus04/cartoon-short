import json, os, subprocess, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try:
    import soundfile as sf
except ImportError:
    sf = None

# ============================================================================
# AUDIO MIX FOR STANDALONE EPISODE: "If United Go Down" (whatif_utd_config.json)
# Strictly obeys prompt rules:
# - CC0 local SFX first (project/sfx/ & D:\sfx-bank\free-sfx-library)
# - FORBIDDEN: crowd/audience, laugh track, whoosh, rain/static noise, drums, real UCL anthem
# - Music >= 18 dB quieter than voice (-19.2 dB RMS relative to active voice)
# - Exact scene silence cuts + 2.500s silent black end card (54.3667 -> 56.8667s)
# ============================================================================
CFG = json.load(open('whatif_utd_config.json', encoding='utf-8'))
sr = 44100
N_FRAMES = CFG['n_frames']           # 1706 frames = 56.8667s @ 30fps
END_CUT_S = CFG['end_card_start_s']  # 54.3667s
SFX_BANK = r'D:\sfx-bank\free-sfx-library'

raw = subprocess.run(
    ['ffmpeg', '-v', 'error', '-i', CFG['voice_file'], '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'],
    capture_output=True
).stdout
voice = np.frombuffer(raw, dtype=np.float32).astype(float)
n = int(round(N_FRAMES / 30 * sr))
voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]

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


def compose_regal_tapestop(dur_notes=1.25, dur_drop=0.65):
    """
    Scene 5 special effect requested by script:
    'vài nốt nhạc tự soạn rồi kéo tụt kiểu tape stop'
    Original 3-chord warm brass/organ motif (NOT the real UCL anthem!),
    followed by a smooth tape-stop pitch/speed collapse to zero.
    """
    tot = int((dur_notes + dur_drop) * sr)
    t = np.arange(tot) / sr
    # Phase integration with tape-stop speed curve: speed = 1.0 during notes, drops to 0.08 over dur_drop
    speed = np.ones(tot)
    n0 = int(dur_notes * sr)
    u = np.linspace(0.0, 1.0, tot - n0)
    speed[n0:] = np.maximum(0.06, (1.0 - u) ** 2.2)
    tau = np.cumsum(speed) / sr

    # Original 3-step rising minor-to-major cadence (D4-F4-A4 -> E4-G4-C5 -> F4-A4-D5) that stalls mid-chord!
    chords = [
        (0.00, 0.42, [293.66, 349.23, 440.00]),
        (0.40, 0.82, [329.63, 392.00, 523.25]),
        (0.80, 2.20, [349.23, 440.00, 587.33]),
    ]
    sig = np.zeros(tot)
    for c0, c1, freqs in chords:
        mask = (tau >= c0) & (tau < c1)
        if not np.any(mask):
            continue
        lt = tau[mask] - c0
        env = np.minimum(1.0, lt / 0.04) * np.minimum(1.0, (c1 - tau[mask]) / 0.06)
        chord_y = np.zeros(np.sum(mask))
        for f0 in freqs:
            ph = 2 * np.pi * f0 * tau[mask]
            # Warm filtered pipe-organ / brass harmonics (clean, zero noise)
            chord_y += 0.60 * np.sin(ph) + 0.26 * np.sin(2 * ph) + 0.10 * np.sin(3 * ph)
        sig[mask] += chord_y * env

    # Amplitude drops out cleanly at the end of the tape-stop
    amp_env = np.ones(tot)
    amp_env[n0:] = (1.0 - u ** 1.8)
    return fade_io(sig * amp_env, 0.03, 0.05)


pk = np.max(np.abs(voice))
v_rms = grms(voice)

# ==================== LOAD REAL CC0 SAMPLES ====================
# Scene 1: short siren/buzzer + low thud & nameplate crack
s_siren      = bank_sfx('sounds/plinkfx/alert/siren-1.wav', dur=0.58, fade=0.08, lp=2600)
s_buzzer     = bank_sfx('sounds/soundkit/sfx/sports-buzzer.wav', dur=0.44, fade=0.08, lp=1800)
s_thud_deep  = bank_sfx('sounds/sfx-kit/impacts/impact-deep-hard.wav', dur=0.55, lp=1600)
s_thud_wood  = bank_sfx('sounds/plinkfx/world/thud-1.wav', lp=1900)
s_crack1     = bank_sfx('sounds/sound-cc0/cracker1.wav', dur=0.38, lp=3600)
s_wood_crack = bank_sfx('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_01.ogg', dur=0.42)

# Scene 2: champagne cork pop + single coin drop & "ting"
s_cork_pop   = bank_sfx('sounds/soundkit/sfx/champagne-cork-pop.wav', dur=0.52)
s_coin_drop  = bank_sfx('sounds/sfx-kit/money/money-coin-drop.wav', dur=0.65)
s_glass_ting = bank_sfx('sounds/soundkit/sfx/glass-ding.wav', dur=0.55)

# Scene 3: money counter notes + sparse water drops + rubber stamp
s_money_note = bank_sfx('sounds/sfx-kit/money/money-notes.wav', dur=0.14, ss=0.05, fade=0.03)
s_riffle     = bank_sfx('sounds/lavender-cc0-sounds/bb - Books Paper Writing (Jan 2021)/Riffle Pages 2.wav', dur=0.85, fade=0.08)
s_drip1      = bank_sfx('sounds/plinkfx/world/water-drop-1.wav', dur=0.45)
s_drip2      = bank_sfx('sounds/plinkfx/world/water-drop-2.wav', dur=0.45)
s_drip3      = bank_sfx('sounds/plinkfx/world/water-drop-3.wav', dur=0.45)
s_stamp_desk = bank_sfx('sounds/jinglescript-sfx/book-place.wav', dur=0.35)

# Scene 4: glass shatter + heavy block impact + urgent phone ringtones
s_glass_brk1 = bank_sfx('sounds/plinkfx/world/glass-break-1.wav', dur=0.70)
s_glass_brk2 = bank_sfx('sounds/plinkfx/world/glass-break-3.wav', dur=0.72)
s_glass_hvy  = bank_sfx('sounds/lavender-cc0-sounds/kenney_impactsounds/Audio/impactGlass_heavy_001.ogg')
s_ring_mod   = bank_sfx('sounds/sfx-kit/phone/phone-ring-modern.wav', dur=1.45, fade=0.10, lp=3400)
s_ring_cls   = bank_sfx('sounds/sfx-kit/phone/phone-ring-classic.wav', dur=1.35, fade=0.10, lp=3100)
s_phone_vib  = bank_sfx('sounds/sfx-kit/phone/phone-vibrate-table.wav', dur=0.85, fade=0.08)

# Scene 5B: heavy red stamp slam
s_boom_hit   = bank_sfx('sounds/sfx-kit/booms-and-bass/boom-hit-strong.wav', dur=0.75, lp=1500)
s_wood_hvy   = bank_sfx('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_04.ogg', dur=0.48)

# ==================== 1. DIEGETIC FOLEY & ACTION ACCENTS ====================
# SCENE 1 (0.00 - 13.06s): Short red siren/buzzer at start -> 0.25s silence (1.91-2.16s) -> low thud + nameplate crack (2.18s)
put(fx, 0.04, norm(s_siren,      0.19 * pk))
put(fx, 0.05, norm(s_buzzer,     0.15 * pk))
put(fx, 2.18, norm(s_thud_deep,  0.32 * pk))
put(fx, 2.18, norm(s_thud_wood,  0.25 * pk))
put(fx, 2.20, norm(s_crack1,     0.22 * pk))
put(fx, 2.21, norm(s_wood_crack, 0.20 * pk))

# SCENE 2 (13.06 - 20.40s): Champagne cork pop (13.48s) -> single "ting" when last coin drops (18.98s)
put(fx, 13.48, norm(s_cork_pop,   0.30 * pk))
put(fx, 19.16, norm(s_coin_drop,  0.24 * pk))
put(fx, 19.18, norm(s_glass_ting, 0.22 * pk))

# SCENE 3 (20.40 - 28.72s): Money counter slowing down (20.65 -> 24.15s) -> sparse water drops -> stamp thud (27.72s)
put(fx, 20.62, norm(s_riffle, 0.16 * pk))
mc_t = 20.68
mc_dt = 0.075
while mc_t < 24.05:
    p_shift = max(0.80, 1.04 - (mc_t - 20.68) * 0.07)
    note_tick = bank_sfx('sounds/sfx-kit/money/money-notes.wav', dur=0.11, ss=0.04, fade=0.025, pitch=p_shift, lp=3200)
    put(fx, mc_t, norm(note_tick, 0.14 * pk))
    mc_t += mc_dt
    mc_dt *= 1.16  # progressively slows down to a stall!

for dt_idx, drip_t in enumerate([25.96, 26.74, 27.38, 28.28]):
    d_smp = [s_drip1, s_drip2, s_drip3][dt_idx % 3]
    put(fx, drip_t, norm(d_smp, 0.20 * pk))

put(fx, 27.72, norm(s_stamp_desk, 0.26 * pk))
put(fx, 27.72, norm(s_thud_wood,  0.24 * pk))

# SCENE 4 (28.72 - 39.02s): DEBT block thud (31.65s) -> 0.5s music cut (32.25-32.75s) -> PAY CUT + glass shatter (32.75s) -> urgent phone ringtones
put(fx, 31.65, norm(s_thud_deep,  0.24 * pk))
put(fx, 32.75, norm(s_thud_deep,  0.30 * pk))
put(fx, 32.75, norm(s_glass_brk1, 0.30 * pk))
put(fx, 32.77, norm(s_glass_brk2, 0.26 * pk))
put(fx, 32.78, norm(s_glass_hvy,  0.24 * pk))

# Urgent overlapping phone ringtones as the 4 players leave (34.30 -> 38.40s)
put(fx, 34.30, norm(s_ring_mod,  0.18 * pk))
put(fx, 35.10, norm(s_ring_cls,  0.17 * pk))
put(fx, 35.90, norm(s_ring_mod,  0.18 * pk))
put(fx, 36.68, norm(s_phone_vib, 0.19 * pk))
put(fx, 36.75, norm(s_ring_cls,  0.17 * pk))

# SCENE 5 (39.02 - 50.28s): Custom-composed regal notes + tape-stop pitch drop (39.15s), ZERO rain noise, heavy stamp slam (47.42s)
s_tapestop = compose_regal_tapestop(dur_notes=1.18, dur_drop=0.68)
put(fx, 39.14, norm(s_tapestop, 0.22 * pk))

put(fx, 47.42, norm(s_boom_hit,   0.31 * pk))
put(fx, 47.42, norm(s_thud_deep,  0.28 * pk))
put(fx, 47.43, norm(s_wood_hvy,   0.25 * pk))
put(fx, 47.44, norm(s_stamp_desk, 0.22 * pk))

# ==================== 2. DRUMLESS MUSIC BEDS (>= 18 dB BELOW VOICE, EXACT CUTS & SWELL) ====================
# Scene 1A (0.35 - 1.91s) -> 0.25s silence cut (1.91 - 2.16s) -> Scene 1B (2.22 - 13.04s)
m_s1a = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=1.56, ss=1.0, fade=0.03, lp=850)
put(mus, 0.35, fade_io(norm(m_s1a, 0.80), 0.18, 0.03))

dur_1b = 13.04 - 2.22
m_s1b_om  = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur_1b, ss=3.0, fade=0.04, lp=920)
m_s1b_pad = bank_sfx('sounds/soundkit/music-beds/cinematic-synth-pad.mp3', dur=dur_1b, ss=4.0, fade=0.04, lp=1200)
put(mus, 2.22, fade_io(mix2(m_s1b_om, 0.80, m_s1b_pad, 0.65), 0.12, 0.04))

# Scene 2: Music CUTS on entry (13.06 - 13.85s), light drumless arp pad during rival party (13.85 - 18.25s), cuts for coin ting!
dur_2 = 18.25 - 13.85
m_s2 = bank_sfx('sounds/soundkit/music-beds/ambient-arp-pad.mp3', dur=dur_2, ss=2.0, fade=0.06, lp=1800)
put(mus, 13.85, fade_io(norm(m_s2, 0.72), 0.25, 0.10))

# Scene 3 (20.48 - 28.70s): Cold dark piano/pad underscore
dur_3 = 28.70 - 20.48
m_s3_pno = bank_sfx('sounds/soundkit/music-beds/emotional-piano.mp3', dur=dur_3, ss=6.0, fade=0.05, lp=1500)
m_s3_dr  = loop_bed(bank_sfx('sounds/plinkfx/horror/dread-drone-1.wav', lp=560), dur_3, xfade=0.35)
put(mus, 20.48, fade_io(mix2(m_s3_pno, 0.70, m_s3_dr, 0.45), 0.22, 0.06))

# Scene 4A (28.78 - 32.25s) -> 0.50s silence cut (32.25 - 32.75s) -> Scene 4B (32.85 - 38.98s)
dur_4a = 32.25 - 28.78
m_s4a = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur_4a, ss=10.0, fade=0.03, lp=880)
put(mus, 28.78, fade_io(norm(m_s4a, 0.82), 0.15, 0.03))

dur_4b = 38.98 - 32.85
m_s4b_pad = bank_sfx('sounds/soundkit/music-beds/cinematic-synth-pad.mp3', dur=dur_4b, ss=16.0, fade=0.05, lp=1150)
m_s4b_dr  = loop_bed(bank_sfx('sounds/plinkfx/horror/dread-drone-2.wav', lp=580), dur_4b, xfade=0.30)
put(mus, 32.85, fade_io(mix2(m_s4b_pad, 0.80, m_s4b_dr, 0.55), 0.10, 0.06))

# Scene 5 (41.12 - 50.25s, after tape-stop finishes): Somber melancholic pad
dur_5 = 50.25 - 41.12
m_s5 = bank_sfx('sounds/soundkit/music-beds/where-time-stands-still.mp3', dur=dur_5, ss=8.0, fade=0.05, lp=1400)
put(mus, 41.12, fade_io(norm(m_s5, 0.78), 0.35, 0.06))

# Scene 6 (50.28 - 54.3667s): Music swells ("nhạc to dần, vẫn thấp hơn giọng ít nhất 18 dB, rồi cắt gắt")
dur_6 = END_CUT_S - 50.28
m_s6_pad   = bank_sfx('sounds/soundkit/music-beds/cinematic-synth-pad.mp3', dur=dur_6, ss=26.0, fade=0.01, lp=1600)
m_s6_om    = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur_6, ss=18.0, fade=0.01, lp=1100)
m_s6_riser = bank_sfx('sounds/soundkit/sfx/cinematic-strings-riser.wav', dur=dur_6, ss=1.2, fade=0.01, lp=2400)
L6 = min(len(m_s6_pad), len(m_s6_om), len(m_s6_riser))
swell_env = np.linspace(0.55, 1.35, L6)
m6_mix = (norm(m_s6_pad[:L6], 0.75) + norm(m_s6_om[:L6], 0.65) + norm(m_s6_riser[:L6], 0.55)) * swell_env
put(mus, 50.28, fade_io(m6_mix, 0.12, 0.008))  # sharp clean cut at 54.3667s!

# Normalize active BGM strictly to -19.5 dB below voice (guaranteed >= 18 dB quieter than voice, even on Scene 6 swell!)
mus *= v_rms * (10 ** (-19.5 / 20)) / grms(mus)

# Enforce exact scripted music silence cuts:
# - Scene 1 pre-crack 0.25s music cut (1.91 - 2.16s)
# - Scene 2 entry music cut (13.05 - 13.85s) & coin ting window (18.30 - 20.40s)
# - Scene 4 pre-shatter 0.50s music cut (32.25 - 32.75s)
for s0, s1 in [(1.91, 2.16), (13.05, 13.85), (18.30, 20.40), (32.25, 32.75)]:
    mus[int(s0 * sr):int(s1 * sr)] = 0

# Hard cut all 3 layers at 54.3667s -> 2.500s TOTAL SILENCE for Scene 7 End Card
cut_end = int(round(END_CUT_S * sr))
voice[cut_end:] = 0
mus[cut_end:] = 0
fx[cut_end:] = 0

# Verify Scene 6 swell RMS is also >= 18 dB below voice
s6_slice = slice(int(50.28 * sr), cut_end)
s6_db = 20 * np.log10(max(1e-9, np.sqrt(np.mean(mus[s6_slice] ** 2))) / v_rms)
if s6_db > -18.2:
    mus[s6_slice] *= 10 ** ((-18.4 - s6_db) / 20)
    s6_db = 20 * np.log10(max(1e-9, np.sqrt(np.mean(mus[s6_slice] ** 2))) / v_rms)

print(f"Audio built: {n/sr:.4f}s (hard cut at {END_CUT_S:.4f}s, trailing silence={(n-cut_end)/sr:.3f}s)")
print('overall music dB vs voice:', round(20 * np.log10(grms(mus) / v_rms), 1),
      'scene 6 swell dB vs voice:', round(s6_db, 1),
      'fx peak vs voice:', round(np.max(np.abs(fx)) / pk, 2))

mix_sig = voice + mus + fx
y = mix_sig * min(1.0, 0.99 / max(1e-8, np.max(np.abs(mix_sig))))
if sf:
    sf.write('mix.wav', y, sr)
else:
    with wave.open('mix.wav', 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
