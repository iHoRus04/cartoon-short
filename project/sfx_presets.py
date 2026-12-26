"""
Shared CC0 SFX & Multi-Act Music Engine for reborn-cartoon-short.
Packages battle-tested 3-beat combos (Setup -> Breath -> Hit) from D:/sfx-bank/free-sfx-library
(cached in project/sfx/) so each episode's audio.py only needs ~30-40 lines!
"""
import os
import subprocess
import wave
import numpy as np

try:
    import soundfile as sf
except ImportError:
    sf = None

SFX_BANK = r'D:\sfx-bank\free-sfx-library'
PROJ_SFX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx')


def fade_io(y, sr, fi=0.015, fo=0.04):
    if len(y) < 8:
        return y
    idx = np.arange(len(y))
    e1 = np.minimum(1.0, idx / max(1, int(fi * sr))) if fi > 0 else 1.0
    e2 = np.minimum(1.0, (len(y) - idx) / max(1, int(fo * sr))) if fo > 0 else 1.0
    return y * np.minimum(e1, e2)


def grms(y, sr=44100):
    w = int(0.4 * sr)
    r = np.array([np.sqrt(np.mean(y[i:i + w] ** 2)) for i in range(0, len(y) - w, w)])
    r = r[r > 1e-4]
    if len(r) == 0:
        return 1e-3
    r = r[r > r.mean() * 0.3]
    return float(np.sqrt(np.mean(r ** 2)))


def loop_bed(y, total_dur, sr=44100, xfade=0.35):
    need = int(total_dur * sr)
    if len(y) == 0:
        return np.zeros(need)
    xf = min(int(xfade * sr), max(16, len(y) // 4))
    step = max(1, len(y) - xf)
    out = np.zeros(need + len(y))
    pos = 0
    while pos < need:
        blk = fade_io(y, sr, xfade if pos > 0 else 0.04, xfade)
        out[pos:pos + len(blk)] += blk
        pos += step
    return out[:need]


class AudioMixer:
    """Reusable 3-layer mixer (voice + multi-layer CC0 fx + multi-act music bed)."""

    def __init__(self, voice_path, total_frames, fps=30, sr=44100):
        self.sr = sr
        self.n = int(round(total_frames / fps * sr))
        raw = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-i', voice_path,
            '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'
        ])
        v = np.frombuffer(raw, np.float32).astype(float)
        self.voice = np.pad(v, (0, max(0, self.n - len(v))))[:self.n]
        self.fx = np.zeros(self.n)
        self.mus = np.zeros(self.n)
        self.pk = float(np.max(np.abs(self.voice))) if len(self.voice) else 1.0
        self.vr = grms(self.voice, sr)

    def _resolve(self, rel):
        base = os.path.basename(rel)
        for cand in (os.path.join('sfx', base), os.path.join(PROJ_SFX, base), os.path.join(SFX_BANK, rel.replace('/', os.sep))):
            if os.path.isfile(cand):
                return cand
        raise FileNotFoundError(f"[sfx_presets] Missing CC0 sample: {rel}")

    def load(self, rel, dur=None, fade=0.03, ss=0.0, pitch=1.0, lp=None):
        p = self._resolve(rel)
        filters = []
        if abs(pitch - 1.0) > 1e-3:
            filters.append(f"asetrate={int(self.sr * pitch)},aresample={self.sr}")
        if lp:
            filters.append(f"lowpass=f={int(lp)},lowpass=f={int(lp)}")
        cmd = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss > 0 else []) + ['-i', p] + (['-t', str(dur)] if dur else [])
        if filters:
            cmd += ['-af', ','.join(filters)]
        cmd += ['-f', 'f32le', '-ac', '1', '-ar', str(self.sr), '-']
        y = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).astype(float)
        return fade_io(y, self.sr, 0.01, fade) if fade else y

    def put(self, rel, t, dur, level, ss=0.0, lp=None, pitch=1.0, fade=0.04):
        y = self.load(rel, dur=dur, fade=fade, ss=ss, pitch=pitch, lp=lp)
        mx = float(np.max(np.abs(y))) if len(y) else 0.0
        if mx > 1e-8:
            y = y / mx * (self.pk * level)
        i = max(0, int(t * self.sr))
        if i < self.n and len(y):
            m = min(len(y), self.n - i)
            self.fx[i:i + m] += y[:m]

    # ---- High-impact reusable 3-beat SFX combos (Setup -> Breath -> Hit) ----
    def hit_stamp(self, t, with_riser=True):
        if with_riser:
            self.put('sounds/sfx-kit/risers-and-fallers/riser-1s-soft.wav', max(0, t - 0.98), 0.96, 0.16, lp=3200, fade=0.03)
        self.put('sounds/jinglescript-sfx/book-place.wav', t, 0.26, 0.34)
        self.put('sounds/sfx-kit/impacts/impact-heavy-firm.wav', t, 0.28, 0.30, lp=3600)
        self.put('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_01.ogg', t + 0.01, 0.26, 0.24, lp=4000)
        self.put('sounds/sfx-kit/cinematic-hits/cinematic-slam-big.wav', t, 0.55, 0.22, lp=1100)

    def hit_table_slam(self, t, paper_burst=True):
        self.put('sounds/sfx-kit/foley/fast-cloth-swish.wav', max(0, t - 0.18), 0.22, 0.15, lp=3400)
        self.put('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_04.ogg', t, 0.38, 0.34)
        self.put('sounds/sfx-kit/impacts/impact-deep-hard.wav', t, 0.44, 0.28, lp=2000)
        if paper_burst:
            self.put('sounds/lavender-cc0-sounds/bb - Books Paper Writing (Jan 2021)/Riffle Pages 1.wav', t + 0.08, 0.45, 0.18, lp=4600)

    def hit_metal_banish(self, t):
        self.put('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/metal_slam_01.ogg', t, 0.44, 0.32, lp=4200)
        self.put('sounds/sfx-kit/cinematic-hits/cinematic-metal-big.wav', t, 0.85, 0.20, lp=2600)
        self.put('sounds/sfx-kit/interface/click-snap-firm.wav', t + 0.01, 0.14, 0.20)

    def hit_glass_shatter(self, t, with_drum=True):
        self.put('sounds/plinkfx/world/glass-break-1.wav', t, 0.72, 0.34, lp=7200)
        self.put('sounds/plinkfx/world/glass-break-2.wav', t + 0.04, 0.65, 0.24, lp=6800)
        self.put('sounds/lavender-cc0-sounds/kenney_impactsounds/Audio/impactGlass_heavy_001.ogg', t + 0.01, 0.56, 0.26, lp=6400)
        if with_drum:
            self.put('sounds/sfx-kit/cinematic-hits/cinematic-drum-big.wav', t + 0.04, 1.40, 0.26, lp=3200)

    def hit_betrayal(self, t, with_riser=True):
        if with_riser:
            self.put('sounds/sfx-kit/risers-and-fallers/riser-1s-strong.wav', max(0, t - 1.55), 1.52, 0.18, lp=3800, fade=0.03)
        self.put('sounds/plinkfx/alert/beep-2.wav', t, 0.14, 0.24, lp=5200)
        self.put('sounds/sfx-kit/cinematic-hits/cinematic-braam.wav', t, 2.20, 0.26, lp=1400, fade=0.35)
        self.put('sounds/sfx-kit/booms-and-bass/bass-sub-drop-medium.wav', t + 0.02, 1.90, 0.28, lp=850)

    def whisper_heartbeat(self, t0, count=2, gap=0.84):
        for k in range(count):
            self.put('sounds/plinkfx/alert/heartbeat-1.wav', t0 + k * gap, 0.52, 0.26 - k * 0.02, lp=650)

    def rule_snap(self, t):
        self.put('sounds/soundkit/sfx/quick-finger-snap.wav', t, 0.16, 0.22)
        self.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', t, 0.20, 0.20, lp=3600)

    def footsteps_grass(self, t0, t1, step=0.36, level=0.13):
        for idx, ts in enumerate(np.arange(t0, t1, step)):
            self.put(f'sounds/plinkfx/footstep/step-grass-{1 + idx % 2}.wav', float(ts), 0.18, level, lp=4200)

    def goal_home_cheer(self, t, dur=2.6, level=0.20):
        """Warm filtered home-stadium crowd eruption when the HOME team scores (never masks voice)."""
        self.put('sounds/soundkit/sfx/stadium-crowd-applause.wav', t, dur, level, lp=3400, fade=0.60)

    # ---- Multi-Act Music Bed with automatic >= 18 dB voice margin & dramatic cuts ----
    def set_music_acts(self, acts, cuts=(), tail_fade_s=0.20):
        """
        acts: list of (t_start, t_end, rel_path, db_below_voice)
              e.g. [(4.82, 35.48, 'sounds/soundkit/music-beds/insistent.mp3', -19.5), ...]
        cuts: list of (t0, t1) dramatic breath pauses where music drops to 0.
        """
        for t0, t1, rel, db in acts:
            a, b = max(0, int(t0 * self.sr)), min(self.n, int(t1 * self.sr))
            if b <= a:
                continue
            bed = self.load(rel, fade=0)
            seg = loop_bed(bed, (b - a) / self.sr + 0.5, self.sr)[:b - a]
            seg *= self.vr * (10 ** (db / 20.0)) / max(1e-8, grms(seg, self.sr))
            self.mus[a:b] = fade_io(seg, self.sr, fi=0.20, fo=0.15)
        for t0, t1 in cuts:
            a, b = max(0, int(t0 * self.sr)), min(self.n, int(t1 * self.sr))
            self.mus[a:b] = 0.0
            rmp = min(int(0.025 * self.sr), a)
            if rmp > 0:
                self.mus[a - rmp:a] *= np.linspace(1.0, 0.0, rmp)
            if b + rmp < self.n:
                self.mus[b:b + rmp] *= np.linspace(0.0, 1.0, rmp)
        tail = min(self.n, int(tail_fade_s * self.sr))
        if tail > 0:
            self.mus[self.n - tail:] *= np.linspace(1.0, 0.0, tail)
            self.fx[self.n - tail:] *= np.linspace(1.0, 0.0, tail)

    def write(self, out_path='mix.wav'):
        y = self.voice + self.fx + self.mus
        peak = float(np.max(np.abs(y)))
        y *= min(1.0, 0.99 / max(1e-8, peak))
        if sf:
            sf.write(out_path, y, self.sr)
        else:
            with wave.open(out_path, 'wb') as f:
                f.setnchannels(1)
                f.setsampwidth(2)
                f.setframerate(self.sr)
                f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
        m_db = 20 * np.log10(max(1e-8, grms(self.mus, self.sr)) / max(1e-8, self.vr))
        print(f"[sfx_presets] Wrote {out_path}: {len(y)/self.sr:.2f}s | music vs voice: {m_db:.2f} dB")
