import json
import os
import sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.abspath(os.path.join('..', '..')))
from sfx_presets import AudioMixer

# ============================================================================
# EPISODE 1/5: "THE CARRINGTON PURGE" — Multi-Layer CC0 Audio Mix
# - 100% CC0 samples from D:\sfx-bank\free-sfx-library (cached in project/sfx/)
# - STRICTLY FORBIDDEN: crowd/audience, laugh track, whoosh transitions, rain/static
# - 4-Act Music Arc <= -18 dB below active voice + 3 dramatic breath cuts
# ============================================================================
CFG = json.load(open('carrington_purge_config.json', encoding='utf-8'))
M = AudioMixer('voice.mp3', CFG['n_frames'])

# --- SCENE 1 (0.00 - 16.32s): CARRINGTON MANAGER OFFICE ---
M.put('sounds/soundkit/sfx/switch13.wav', 0.08, 0.14, 0.14, lp=4600)
M.put('sounds/sound-cc0/cracker1.wav', 0.42, 0.34, 0.22, lp=3800)
M.put('sounds/sfx-kit/booms-and-bass/boom-hit-strong.wav', 1.68, 0.85, 0.24, lp=1400)  # "relegated"
M.hit_stamp(4.54, with_riser=True)                                                      # "fire!" -> 0.26s dry pause
M.put('sounds/sfx-kit/foley/fast-cloth-swish.wav', 6.76, 0.32, 0.14, lp=3600)           # "wake up"
M.put('sounds/sfx-kit/everyday-props/props-page-turn.wav', 6.92, 0.48, 0.16, lp=4800)
M.put('sounds/sfx-kit/foley/foley-paper-touch.wav', 10.48, 0.28, 0.14, lp=4400)
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 11.42, 0.12, 0.14)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 14.92, 0.20, 0.20, lp=3800)      # "ego" card pop
M.put('sounds/sfx-kit/booms-and-bass/bass-sub-drop-medium.wav', 14.94, 0.90, 0.18, lp=800)

# --- SCENE 2 (16.32 - 27.08s): CARRINGTON DRESSING ROOM ---
M.hit_table_slam(16.72, paper_burst=True)                                               # "slam the payroll"
M.rule_snap(19.64)                                                                      # "don't run"
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 20.42, 0.22, 0.22, lp=3600)      # "sit on the bench!"
M.put('sounds/sfx-kit/foley/foley-wood-slide.wav', 22.05, 0.42, 0.16, lp=3200)          # captain smirks
M.put('sounds/plinkfx/footstep/cloth-2.wav', 23.52, 0.34, 0.16, lp=3800)                # pushes back
M.put('sounds/plinkfx/world/thud-1.wav', 23.62, 0.20, 0.15, lp=1800)
M.put('sounds/sfx-kit/writing-and-drawing/writing-marker-draw.wav', 24.95, 0.56, 0.28, lp=5600)  # red slash
M.hit_metal_banish(25.75)                                                               # "RESERVES!"

# --- SCENE 3 (27.08 - 39.06s): GLASS ATRIUM & SUNNY PITCH ---
M.whisper_heartbeat(27.48, count=2, gap=0.84)                                           # [whispers] "room freezes"
M.put('sounds/soundkit/sfx/camera-shutter-snap.wav', 29.42, 0.24, 0.16, lp=4800)        # "press calls you insane"
M.put('sounds/sfx-kit/foley/foley-plastic-touch.wav', 31.22, 0.34, 0.16, lp=4000)       # newspaper glass frame
M.put('sounds/sfx-kit/risers-and-fallers/cinematic-tension-riser.wav', 33.20, 2.25, 0.16, lp=3600, fade=0.04)
M.put('sounds/sound-cc0/cracker1.wav', 33.35, 0.30, 0.22, lp=4800)                      # hairline crack 1
M.put('sounds/sound-cc0/cracker1.wav', 34.48, 0.28, 0.24, pitch=1.12, lp=5200)          # hairline crack 2
M.hit_glass_shatter(35.48, with_drum=True)                                              # glass shatter -> U18 trio
M.footsteps_grass(35.85, 38.55, step=0.36, level=0.13)

# --- SCENE 4 (39.06 - 49.86s): CHAMPIONSHIP STADIUM (NO RAIN, NO CROWD) ---
M.put('sounds/sfx-kit/drones/dread-drone-1.wav', 39.10, 10.60, 0.08, lp=420, fade=0.45)
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 42.60, 0.14, 0.22)                # HT: 0-2 flip
M.put('sounds/sfx-kit/impacts/impact-heavy-firm.wav', 42.61, 0.26, 0.24, lp=2600)
M.put('sounds/sound-cc0/whistle.wav', 43.55, 0.72, 0.24, lp=4400, fade=0.10)            # halftime whistle
M.put('sounds/plinkfx/alert/beep-1.wav', 44.54, 0.11, 0.20, lp=4800)                    # big screen alert
M.put('sounds/plinkfx/alert/beep-1.wav', 44.84, 0.11, 0.19, lp=4800)
M.hit_betrayal(46.22, with_riser=True)                                                  # Leeds United white reveal!

# --- SCENE 5 & DIMMED END CARD (49.86 - 58.00s): TACTICS ROOM CHOICE ---
M.put('sounds/sfx-kit/booms-and-bass/boom-hit-strong.wav', 50.10, 0.75, 0.20, lp=1200)  # "vows to destroy you"
M.put('sounds/soundkit/sfx/switch13.wav', 52.00, 0.14, 0.18, lp=4400)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 52.00, 0.22, 0.20, lp=2800)      # "iron discipline"
M.put('sounds/soundkit/sfx/switch13.wav', 53.46, 0.14, 0.18, lp=4600, pitch=1.10)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 53.46, 0.22, 0.20, lp=2800)      # "old stars"
# End-card LIKE + SUBSCRIBE + BELL crisp tactile clicks (dt = 1.38s, 1.66s, 1.72s after 55.50s)
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 56.88, 0.12, 0.18)                # LIKE click
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 57.16, 0.12, 0.20, pitch=1.15)    # SUBSCRIBE click
M.put('sounds/plinkfx/alert/glass-ding.wav', 57.22, 0.45, 0.16, lp=5200)                # Notification bell ding!

# --- 4-ACT PURE INSTRUMENTAL MUSIC ARC (<= -18 dB below active voice, ZERO vocals!) ---
M.set_music_acts(
    acts=[
        (4.82, 35.48, 'sounds/soundkit/music-beds/insistent.mp3', -19.6),
        (35.48, 39.06, 'sounds/soundkit/music-beds/now-thats-automation.mp3', -18.8),
        (39.06, 49.86, 'sounds/soundkit/music-beds/cinematic-synth-pad.mp3', -18.8),
        (49.86, CFG['total_duration_s'], 'sounds/soundkit/music-beds/insistent.mp3', -18.4),
    ],
    cuts=[
        (24.62, 24.92),  # 0.30s dramatic silence before "banish"
        (27.26, 29.16),  # Whisper silence under "The whole room freezes." (heartbeats carry tension)
        (45.96, 46.21),  # 0.25s breath cut before "Leeds United white!" betrayal braam
    ],
    tail_fade_s=0.25
)

M.write('mix.wav')
