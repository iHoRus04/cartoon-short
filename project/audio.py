import json, os, subprocess, wave
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try:
    import soundfile as sf
except ImportError:
    sf = None

CFG = json.load(open('ep5_config.json', encoding='utf-8'))
sr = 44100
N_FRAMES = CFG['n_frames']  # 2935 frames = 97.8333s @ 30fps (95.333s voice + 2.500s silent end card)
END_CUT_S = CFG['end_card_start_s']  # 95.333s
SFX_BANK = r'D:\sfx-bank\free-sfx-library'

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', CFG['voice_file'], '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True).stdout
voice = np.frombuffer(raw, dtype=np.float32).astype(float)
n = int(round(N_FRAMES / 30 * sr))
voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]

fx = np.zeros(n)
mus = np.zeros(n)
amb = np.zeros(n)

def put(b, t, y):
    i = max(0, int(t * sr))
    if i >= n or len(y) == 0:
        return
    m = min(len(y), n - i)
    b[i:i + m] += y[:m]

def norm(y, p):
    mx = np.max(np.abs(y)) if len(y) else 0
    return (y / mx * p) if mx > 1e-8 else y

def fade_io(y, fi=.02, fo=.04):
    if len(y) < 8:
        return y
    idx = np.arange(len(y))
    e1 = np.minimum(1.0, idx / max(1, int(fi * sr))) if fi > 0 else 1.0
    e2 = np.minimum(1.0, (len(y) - idx) / max(1, int(fo * sr))) if fo > 0 else 1.0
    return y * np.minimum(e1, e2)

def load_sfx(path, dur=None, fade=.03, ss=0.0, af=None):
    cmd = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss > 0 else []) + ['-i', path] + (['-t', str(dur)] if dur else [])
    if af:
        cmd += ['-af', af]
    cmd += ['-f', 'f32le', '-ac', '1', '-ar', str(sr), '-']
    y = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).astype(float)
    return fade_io(y, .01, fade) if fade else y

def bank_sfx(rel, dur=None, fade=.03, ss=0.0, pitch=1.0, lp=None):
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
    w = int(.4 * sr)
    r = np.array([np.sqrt(np.mean(y[i:i + w] ** 2)) for i in range(0, len(y) - w, w)])
    r = r[r > 1e-4]
    if len(r) == 0:
        return 1e-3
    r = r[r > r.mean() * .3]
    return np.sqrt(np.mean(r ** 2))

pk = np.max(np.abs(voice))
v_rms = grms(voice)

# ==================== REAL CC0 SAMPLES FROM D:\sfx-bank\free-sfx-library ====================
s_shutter1   = bank_sfx('sounds/soundkit/sfx/camera-shutter-snap.wav', dur=0.14)
s_shutter2   = bank_sfx('sounds/jinglescript-sfx/camera-shutter.wav', dur=0.12)
s_boom_drop  = bank_sfx('sounds/sfx-kit/booms-and-bass/boom-drop-strong.wav')
s_bass_sub   = bank_sfx('sounds/sfx-kit/booms-and-bass/bass-sub-drop-medium.wav')
s_boom_hit   = bank_sfx('sounds/sfx-kit/booms-and-bass/boom-hit-strong.wav')
s_riser_1s   = bank_sfx('sounds/sfx-kit/risers-and-fallers/riser-1s-strong.wav', dur=1.08)
s_braam      = bank_sfx('sounds/soundkit/sfx/cinematic-braam.wav', dur=2.25)
s_braam_aggr = bank_sfx('sounds/soundkit/sfx/aggressive-braam.wav', dur=2.05)

s_phone_vib  = bank_sfx('sounds/sfx-kit/phone/phone-vibrate-table.wav', dur=0.95)
s_phone_msg  = bank_sfx('sounds/sfx-kit/notifications/notification-message-in-clear.wav', dur=0.55)
s_whistle    = bank_sfx('sounds/Whistle 2.wav', dur=0.38, fade=0.05)
s_whistle_ft = bank_sfx('sounds/Whistle 3.wav', dur=0.45, fade=0.06)

s_drum_big   = bank_sfx('sounds/sfx-kit/cinematic-hits/cinematic-drum-big.wav', lp=2600)
s_drum_mass  = bank_sfx('sounds/sfx-kit/cinematic-hits/cinematic-drum-massive.wav', lp=2400)
s_stomp      = bank_sfx('sounds/plinkfx/hit/stomp-2.ogg', lp=1800)
s_metal_big  = bank_sfx('sounds/cinematic-metal-big.wav', dur=1.10)
s_metal_slam = bank_sfx('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/metal_slam_01.ogg', dur=0.75)
s_heartbeat  = bank_sfx('sounds/heartbeat-1.wav', dur=0.68, lp=900)
s_grass1     = bank_sfx('sounds/plinkfx/footstep/step-grass-1.wav', lp=2600)
s_grass2     = bank_sfx('sounds/plinkfx/footstep/step-grass-2.wav', lp=2600)
s_slide_fab  = bank_sfx('sounds/sfx-kit/foley/foley-fabric-slide.wav', dur=0.42, lp=2400)

def put_goal_sfx(t_kick, t_net, pitch=1.0, lp=2200, level=1.0):
    """Layered, warm low-passed kick + deep punch + net thud with per-goal pitch shift."""
    k1 = bank_sfx('sounds/plinkfx/hit/kick-2.wav', pitch=pitch, lp=lp)
    k2 = bank_sfx('sounds/sfx-kit/impacts/impact-deep-hard.wav', dur=0.45, pitch=pitch * 0.96, lp=lp - 300)
    k3 = bank_sfx('sounds/lavender-cc0-sounds/kenney_impactsounds/Audio/impactPunch_heavy_002.ogg', pitch=pitch, lp=lp)
    n1 = bank_sfx('sounds/jinglescript-sfx/cloth-2.wav', pitch=pitch * 0.95, lp=lp + 300)
    n2 = bank_sfx('sounds/plinkfx/world/thud-1.wav', pitch=pitch, lp=lp)
    put(fx, t_kick,        norm(k1, 0.30 * level * pk))
    put(fx, t_kick + 0.01, norm(k2, 0.28 * level * pk))
    put(fx, t_kick + 0.01, norm(k3, 0.20 * level * pk))
    put(fx, t_net,         norm(n1, 0.26 * level * pk))
    put(fx, t_net + 0.01,  norm(n2, 0.26 * level * pk))

# ==================== 1. LOW MUFFLED STADIUM RUMBLE (-30 dB, HIGH-CUT, ZERO CLAP HISS/CHEERING) ====================
# Double low-pass at 210 Hz isolates warm stadium bowl bass rumble from crowd-applause + bass-rumble
stad_a = bank_sfx('sounds/soundkit/sfx/stadium-crowd-applause.wav', dur=4.8, ss=0.6, lp=210)
stad_b = bank_sfx('sounds/sfx-kit/booms-and-bass/bass-rumble-long.wav', dur=4.2, lp=175)
stad_unit = norm(stad_a, 0.72) + norm(stad_b[:len(stad_a)] if len(stad_b) >= len(stad_a) else np.pad(stad_b, (0, len(stad_a) - len(stad_b))), 0.45)
stad_bed = loop_bed(stad_unit, 73.84 - 6.15, xfade=0.45)
put(amb, 6.15, fade_io(stad_bed, 0.85, 0.04))
amb *= v_rms * 10 ** (-30.0 / 20) / grms(amb)

# ==================== 2. DIEGETIC & CINEMATIC SFX (NEW POLISHED TIMING) ====================
# Scene 1 (0.00 - 6.15s): Sub-bass boom at 0:00 opening shirt hold + crisp shutter clicks
put(fx, 0.04, norm(s_boom_drop, 0.36 * pk))
put(fx, 0.05, norm(s_bass_sub,  0.30 * pk))
put(fx, 0.95, norm(s_shutter1,  0.18 * pk))
put(fx, 2.02, norm(s_bass_sub,  0.26 * pk))
put(fx, 3.45, norm(s_shutter1,  0.18 * pk))
put(fx, 4.75, norm(s_shutter2,  0.16 * pk))

# Scene 2 (6.15 - 20.32s): 2 thick varied-pitch goals for Ronaldo's brace (16.05s & 16.90s)
put_goal_sfx(16.05, 16.24, pitch=0.96, lp=2300, level=0.95)
put_goal_sfx(16.90, 17.09, pitch=1.03, lp=2300, level=1.00)

# Scene 3 (20.32 - 34.00s): Red card bass thump (30.02s) -> Whistle -5 dB shifted cleanly into 31.42s pause after "Straight red for Real."
put(fx, 30.02, norm(s_boom_hit, 0.28 * pk))
put(fx, 31.42, norm(s_whistle,  0.18 * pk))

# Scene 4 (34.00 - 52.50s): ~1s Riser -> Heavy Bass Drop on "shatter" (35.25s) -> Goal 2-1 (42.10->43.00s) -> Goal 2-2 (47.90->48.95s)
put(fx, 34.20, norm(s_riser_1s,  0.24 * pk))
put(fx, 35.25, norm(s_boom_drop, 0.38 * pk))
put(fx, 35.25, norm(s_bass_sub,  0.35 * pk))

put_goal_sfx(42.10, 43.00, pitch=0.92, lp=2200, level=1.00)
put(fx, 43.02, norm(s_drum_big, 0.24 * pk))
put_goal_sfx(48.22, 49.02, pitch=1.06, lp=2400, level=1.02)
put(fx, 49.04, norm(s_drum_big, 0.26 * pk))

# Scene 5 (52.50 - 68.98s): Crossbar clang (55.00s) -> Heartbeat (56.9->63.4s) -> Grass slides (1:00, 1:05) -> 3-2 Goal + EPIC BRAAM (67.00s) -> Whistle (68.73s)
put(fx, 55.00, norm(s_metal_slam, 0.36 * pk))
put(fx, 55.01, norm(s_metal_big,  0.30 * pk))
put(fx, 55.02, norm(s_boom_hit,   0.24 * pk))

for ht in [56.90, 57.85, 58.75, 59.60, 60.40, 61.15, 61.85, 62.50, 63.15]:
    put(fx, ht, norm(s_heartbeat, 0.24 * pk))

# Grass rustle SFX on slide tackles (~1:00 and ~1:04-1:05)
for gt in [59.88, 60.22, 63.82, 64.55]:
    put(fx, gt,        norm(s_grass1 if gt < 61 else s_grass2, 0.16 * pk))
    put(fx, gt + 0.04, norm(s_slide_fab, 0.15 * pk))

# 3-2 Winner (1:07 = 67.00s): deepest kick/net + Epic Braam + Sub-Bass Boom + Massive Drum -> Full-time Whistle -5 dB in 68.73s pause!
put_goal_sfx(66.15, 67.00, pitch=0.88, lp=2100, level=0.88)
put(fx, 67.00, norm(s_boom_drop,  0.30 * pk))
put(fx, 67.00, norm(s_bass_sub,   0.28 * pk))
put(fx, 67.00, norm(s_drum_mass,  0.24 * pk))
put(fx, 67.02, norm(s_braam,      0.24 * pk))
put(fx, 67.04, norm(s_braam_aggr, 0.16 * pk))
put(fx, 68.73, norm(s_whistle_ft, 0.17 * pk))

# Scene 6 (68.98 - 82.74s): 4 crisp shutters -6 dB softer spaced AFTER "high" (78.58s) BEFORE "Behind you" (79.12s) + Ronaldo fall bass
for st_idx, st_t in enumerate([78.58, 78.73, 78.88, 79.00]):
    put(fx, st_t, norm(s_shutter1 if st_idx % 2 == 0 else s_shutter2, 0.13 * pk))
put(fx, 80.04, norm(s_bass_sub, 0.28 * pk))

# Scene 7 (82.74 - 95.333s): 0.4s silence -> Phone buzz (84.26s) & chime (85.28s) -> Sub-bass boom on "World Cup 2014" (85.80s)
put(fx, 84.26, norm(s_phone_vib, 0.30 * pk))
put(fx, 85.28, norm(s_phone_msg, 0.24 * pk))
put(fx, 85.80, norm(s_boom_drop, 0.34 * pk))
put(fx, 85.80, norm(s_bass_sub,  0.32 * pk))

# ==================== 3. THREE-PHASE BGM (-16.5 dB BELOW VOICE, ZERO SOFT PIANO!) ====================
# Phase 1 (0.00 - 33.50s): Dark ominous cello/drone pulse swelling heaviest on CR7 brace (16-18.5s) & Red Card (30-33.4s)
dur1 = 33.50
p1_om  = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur1, fade=0.04, ss=0.5, lp=720)
p1_ins = bank_sfx('sounds/soundkit/music-beds/insistent.mp3', dur=dur1, fade=0.04, ss=4.0, lp=980)
p1_dr  = loop_bed(bank_sfx('sounds/plinkfx/horror/dread-drone-1.wav', lp=550), dur1, xfade=0.35)
p1_mix = norm(p1_om, 0.75) + norm(p1_ins[:len(p1_om)], 0.55) + norm(p1_dr[:len(p1_om)], 0.45)
t1 = np.arange(len(p1_mix)) / sr
env1 = 0.85 + 0.45 * np.exp(-((t1 - 17.2) / 1.8) ** 2) + 0.50 * np.exp(-((t1 - 31.4) / 1.8) ** 2)
put(mus, 0.00, fade_io(p1_mix * env1, 0.15, 0.45))

# Phase 2A (35.25 - 50.00s): Full orchestral strings climax (ss=80s, NO piano!) + driving trailer drum hits
dur2a = 50.00 - 35.25
p2a_orc = bank_sfx('sounds/soundkit/music-beds/orchestral-ending.mp3', dur=dur2a, fade=0.06, ss=80.0)
p2a_ins = bank_sfx('sounds/soundkit/music-beds/insistent.mp3', dur=dur2a, fade=0.06, ss=25.0)
put(mus, 35.25, fade_io(norm(p2a_orc, 0.95) + norm(p2a_ins[:len(p2a_orc)], 0.60), 0.08, 0.18))
for dt in np.arange(35.30, 49.70, 0.58):
    put(mus, dt, norm(s_stomp, 0.58))
for dt in [35.30, 38.20, 41.10, 44.00, 46.90]:
    put(mus, dt, norm(s_drum_big, 0.65))

# Phase 2B (50.00 - 52.48s): Drums CUT cleanly for Mourinho cold stare -> cold low ominous drone ONLY!
dur2b = 52.48 - 50.00
p2b_dr = bank_sfx('sounds/plinkfx/horror/dread-drone-2.wav', dur=dur2b, fade=0.04, lp=520)
p2b_om = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur2b, fade=0.04, ss=14.0, lp=620)
put(mus, 50.00, fade_io(norm(p2b_dr, 0.65) + norm(p2b_om[:len(p2b_dr)], 0.55), 0.10, 0.08))

# Phase 2C (52.50 - 63.94s): Driving climax trailer drums + orchestral strings up to 0.30s silence cut before "One shoulder drop"
dur2c = 63.94 - 52.50
p2c_orc = bank_sfx('sounds/soundkit/music-beds/orchestral-ending.mp3', dur=dur2c, fade=0.03, ss=96.0)
p2c_ins = bank_sfx('sounds/soundkit/music-beds/insistent.mp3', dur=dur2c, fade=0.03, ss=48.0)
put(mus, 52.50, fade_io(norm(p2c_orc, 0.95) + norm(p2c_ins[:len(p2c_orc)], 0.65), 0.12, 0.03))
for dt in np.arange(52.55, 63.65, 0.52):
    put(mus, dt, norm(s_stomp, 0.62))

# Phase 2D (64.24 - 73.84s): Post-drop explosion -> strings climax -> stops cleanly at 73.84s for 0.40s silence at shirt raise!
dur2d = 73.84 - 64.24
p2d_orc = bank_sfx('sounds/soundkit/music-beds/orchestral-ending.mp3', dur=dur2d, fade=0.04, ss=110.0)
put(mus, 64.24, fade_io(norm(p2d_orc, 1.05), 0.06, 0.04))
for dt in [64.26, 65.50, 67.00, 68.50, 70.00]:
    put(mus, dt, norm(s_drum_big, 0.72))

# Phase 3 (74.24 - 95.33s): Dark choir/ominous low drone from shirt hold -> locker room WORLD CUP 2014 -> hard cut at 95.333s!
dur3a = 82.74 - 74.24
p3a_om = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur3a, fade=0.05, ss=4.0, lp=900)
p3a_dr = loop_bed(bank_sfx('sounds/plinkfx/horror/dread-drone-2.wav', lp=650), dur3a, xfade=0.30)
put(mus, 74.24, fade_io(norm(p3a_om, 0.92) + norm(p3a_dr[:len(p3a_om)], 0.55), 0.15, 0.05))

dur3b = 95.32 - 84.85
p3b_om  = bank_sfx('sounds/redeclipse-ambience/ominous.ogg', dur=dur3b, fade=0.02, ss=18.0, lp=780)
p3b_pad = bank_sfx('sounds/soundkit/music-beds/cinematic-synth-pad.mp3', dur=dur3b, fade=0.02, ss=14.0, lp=880)
put(mus, 84.85, fade_io(norm(p3b_om, 0.85) + norm(p3b_pad[:len(p3b_om)], 0.60), 0.60, 0.02))

# Normalize active BGM strictly to -16.5 dB relative to voice (rich 15-18 dB window, clear speech)
mus *= v_rms * 10 ** (-16.5 / 20) / grms(mus)

# Enforce exact silence cuts:
# - Scene 3 end 0.50s (33.50 - 34.00s)
# - Scene 5 pre-drop 0.30s (63.94 - 64.24s)
# - Scene 6 shirt raise 0.40s (73.84 - 74.24s, both BGM and stadium rumble cut dead!)
# - Scene 7 locker room entry 0.40s (82.74 - 83.14s) + clean space for phone buzz/ting (83.14 - 84.85s)
for s0, s1 in [(33.50, 34.00), (63.94, 64.24), (73.84, 74.24), (82.74, 83.14)]:
    mus[int(s0 * sr):int(s1 * sr)] = 0
    amb[int(s0 * sr):int(s1 * sr)] = 0
    fx[int(s0 * sr):int(s1 * sr)] = 0
amb[int(73.84 * sr):] = 0

# Hard cut at 95.333s -> 2.500s TOTAL SILENCE for Scene 8 End Card
cut_end = int(round(END_CUT_S * sr))
voice[cut_end:] = 0
mus[cut_end:] = 0
amb[cut_end:] = 0
fx[cut_end:] = 0

print(f"Audio built: {n/sr:.4f}s (voice cut at {END_CUT_S:.3f}s, trailing silence={(n-cut_end)/sr:.3f}s)")
print('music dB vs voice:', round(20 * np.log10(grms(mus) / v_rms), 1),
      'stadium dB vs voice:', round(20 * np.log10(grms(amb) / v_rms), 1),
      'fx peak vs voice:', round(np.max(np.abs(fx)) / pk, 2))

mix = voice + mus + amb + fx
y = mix * min(1.0, 0.99 / max(1e-8, np.max(np.abs(mix))))
if sf:
    sf.write('mix.wav', y, sr)
else:
    with wave.open('mix.wav', 'wb') as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
