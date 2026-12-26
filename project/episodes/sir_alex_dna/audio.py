import json
import os
import sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.abspath(os.path.join('..', '..')))
from sfx_presets import AudioMixer

# ============================================================================
# EPISODE 2/5: "REVIVING SIR ALEX'S DNA" -- Multi-Layer CC0 Audio Mix
# - 100% CC0 samples from D:\sfx-bank\free-sfx-library (cached in project/sfx/)
# - STRICTLY FORBIDDEN: crowd/audience cheer or applause, rain/static, raw white noise
# - 4-Act Music Arc <= -18 dB below active voice + dramatic Breath pauses
# ============================================================================
CFG = json.load(open('sir_alex_dna_config.json', encoding='utf-8'))
M = AudioMixer('voice.mp3', CFG['n_frames'])

# --- SCENE 1 (0.00 - 8.80s): BOARDROOM ULTIMATUM ---
# Opening punch right at frame 0 (Setup -> Breath -> Hit)
M.hit_table_slam(0.02, paper_burst=False)
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 2.15, 0.14, 0.18)                   # "zero points" mini board pop
M.put('sounds/plinkfx/alert/beep-1.wav', 2.18, 0.12, 0.14, lp=4600)
# Setup riser -> 0.20s music breath -> red ultimatum dossier slam!
M.put('sounds/sfx-kit/risers-and-fallers/riser-1s-soft.wav', 3.85, 0.80, 0.15, lp=3200)
M.hit_table_slam(4.85, paper_burst=True)                                                  # "slammed onto your desk"
# Exec finger tap-tap-tap on red dossier
M.put('sounds/sfx-kit/interface/click-tap-firm.wav', 5.45, 0.12, 0.18, pitch=0.92)
M.put('sounds/sfx-kit/interface/click-tap-firm.wav', 5.75, 0.12, 0.18, pitch=0.96)
M.put('sounds/sfx-kit/interface/click-tap-firm.wav', 6.05, 0.12, 0.18, pitch=0.90)
# Manager rises & snatches red notice ("one more loss, and you're out!")
M.put('sounds/sfx-kit/foley/fast-cloth-swish.wav', 6.32, 0.28, 0.16, lp=3600)
M.put('sounds/soundkit/sfx/paper-rip.wav', 6.52, 0.34, 0.22, lp=4800)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 6.54, 0.22, 0.20, lp=3200)

# --- SCENE 2 (8.80 - 31.20s): CARRINGTON TACTICAL ROOM ---
M.put('sounds/sfx-kit/foley/foley-fabric-slide.wav', 9.20, 0.38, 0.12, lp=3400)           # kids slumped
M.put('sounds/plinkfx/alert/beep-1.wav', 13.58, 0.12, 0.18, lp=4800)                      # "twenty shots a game" red zone
M.put('sounds/plinkfx/alert/beep-2.wav', 14.12, 0.14, 0.17, lp=4800)
# 0.55s Flashback memory hum (former captain silhouette)
M.put('sounds/sfx-kit/drones/dread-drone-1.wav', 17.68, 0.72, 0.10, lp=520, fade=0.18)
# Rip up fancy tactics & sweep papers off table
M.put('sounds/sfx-kit/foley/fast-cloth-swish.wav', 21.45, 0.25, 0.17, lp=3600)
M.put('sounds/soundkit/sfx/paper-rip.wav', 21.60, 0.42, 0.28, lp=5200)
M.put('sounds/lavender-cc0-sounds/bb - Books Paper Writing (Jan 2021)/Riffle Pages 1.wav', 21.66, 0.55, 0.20, lp=4800)
M.put('sounds/plinkfx/world/thud-1.wav', 21.62, 0.20, 0.18, lp=1800)                      # water cup recoil
# Setup -> 0.25s Breath -> Sir Alex 4-4-2 reveal + magnetic tokens clack-clack!
M.put('sounds/sfx-kit/risers-and-fallers/riser-1s-soft.wav', 24.30, 0.88, 0.15, lp=3400)
M.rule_snap(25.44)                                                                        # "four-four-two!"
for idx, tm in enumerate([25.54, 25.66, 25.78, 25.92, 26.06, 26.20]):
    M.put('sounds/sfx-kit/data/data-tick.wav', tm, 0.10, 0.20, pitch=0.95 + idx * 0.06, lp=5400)
M.put('sounds/sfx-kit/swishes-and-zips/swish-medium.wav', 26.65, 0.24, 0.16, lp=4200)     # wing arrows
# Two Carrington kids stand up & high-five!
M.put('sounds/sfx-kit/foley/fast-cloth-swish.wav', 27.68, 0.24, 0.14, lp=3400)
M.put('sounds/plinkfx/hit/slap-1.wav', 27.95, 0.18, 0.22, lp=4800)

# --- SCENE 3 (31.20 - 46.56s): AWAY STADIUM -- FERGIE TIME (NO CROWD, NO RAIN) ---
# Wristwatch tap-tap on touchline
M.put('sounds/sfx-kit/interface/click-tap-firm.wav', 36.10, 0.11, 0.22, pitch=1.35)
M.put('sounds/sfx-kit/interface/click-tap-firm.wav', 36.50, 0.11, 0.22, pitch=1.38)
M.put('sounds/plinkfx/alert/glass-ding.wav', 36.52, 0.25, 0.10, pitch=1.45, lp=5400)
# Wingers tearing defense apart on grass
M.footsteps_grass(39.35, 42.10, step=0.32, level=0.14)
M.put('sounds/plinkfx/hit/kick-1.wav', 40.80, 0.22, 0.24, lp=3600)                        # whipped cross
# 90+3' Volley strike -> rips the net -> referee whistle -> Fergie Time clock!
M.put('sounds/plinkfx/hit/kick-2.wav', 42.42, 0.26, 0.30, lp=3800)                        # volley strike
M.put('sounds/sfx-kit/impacts/impact-heavy-firm.wav', 42.43, 0.24, 0.22, lp=2600)
M.put('sounds/sfx-kit/swishes-and-zips/swish-hard.wav', 43.55, 0.22, 0.22, lp=5200)       # ball zipping in
M.put('sounds/soundkit/sfx/Slash.wav', 43.65, 0.32, 0.28, lp=5600)                        # net rip crisp!
M.put('sounds/sfx-kit/cinematic-hits/cinematic-drum-big.wav', 43.65, 1.15, 0.26, lp=2400) # goal impact boom
M.put('sounds/sound-cc0/Whistle 2.wav', 44.52, 0.65, 0.22, lp=4600, fade=0.08)            # full-time whistle
M.rule_snap(44.95)                                                                        # "Fergie Time is back!"
M.put('sounds/plinkfx/alert/glass-ding.wav', 44.97, 0.42, 0.15, lp=5200)

# --- SCENE 4 & 5 (46.56 - 68.65s): LEAGUE CLIMB, LEEDS SHOWDOWN & ENDCARD ---
# Odometer rank ticks #22 -> #3
for idx in range(11):
    ts = 47.45 + idx * 0.28
    M.put('sounds/sfx-kit/data/data-tick.wav', ts, 0.09, 0.16, pitch=0.88 + idx * 0.04, lp=5200)
M.put('sounds/plinkfx/alert/glass-ding.wav', 50.78, 0.42, 0.16, lp=5200)                  # hits #3!
# Cold betrayal hit on "Leeds United." + setting coffee mug down sharply!
M.hit_betrayal(57.04, with_riser=True)
M.put('sounds/lavender-cc0-sounds/BB_Retail Therapy Sample Pack/Ceramic Bowl 1.wav', 57.45, 0.26, 0.22, pitch=1.18, lp=4800)
M.put('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_01.ogg', 57.46, 0.18, 0.16, lp=3200)
# Tactical choice clicks: ALL-OUT ATTACK vs PRAGMATIC LOCK
M.put('sounds/soundkit/sfx/switch13.wav', 61.32, 0.14, 0.18, lp=4400)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 61.32, 0.22, 0.20, lp=2800)
M.put('sounds/soundkit/sfx/switch13.wav', 63.98, 0.14, 0.18, pitch=1.10, lp=4600)
M.put('sounds/sfx-kit/impacts/impact-medium-firm.wav', 63.98, 0.22, 0.20, lp=2800)
# End-card LIKE + SUBSCRIBE + BELL clicks (dt = 0.96s, 1.52s, 1.58s after 66.15s)
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 67.11, 0.12, 0.18)                  # LIKE click
M.put('sounds/sfx-kit/interface/click-snap-firm.wav', 67.67, 0.12, 0.20, pitch=1.15)      # SUBSCRIBE click
M.put('sounds/plinkfx/alert/glass-ding.wav', 67.73, 0.45, 0.16, lp=5200)                  # Notification bell!

# --- 4-ACT PURE INSTRUMENTAL MUSIC ARC (<= -18 dB below active voice, ZERO vocals!) ---
M.set_music_acts(
    acts=[
        (0.22, 8.80, 'sounds/soundkit/music-beds/insistent.mp3', -19.5),                  # Act 1: Boardroom tension
        (8.88, 25.18, 'sounds/soundkit/music-beds/now-thats-automation.mp3', -19.6),      # Act 2a: Tactical diagnosis
        (25.44, 31.18, 'sounds/soundkit/music-beds/power-of-the-beat.mp3', -18.8),        # Act 2b: 4-4-2 revival!
        (31.48, 46.56, 'sounds/soundkit/music-beds/techno-drive.mp3', -18.8),             # Act 3: Fergie Time surge!
        (46.60, 56.78, 'sounds/soundkit/music-beds/power-of-the-beat.mp3', -18.8),        # Act 4a: Unbeaten climb
        (57.04, CFG['total_duration_s'], 'sounds/soundkit/music-beds/insistent.mp3', -18.6), # Act 4b + Endcard showdown
    ],
    cuts=[
        (4.64, 4.84),   # 0.20s Breath before red ultimatum slam
        (25.18, 25.43), # 0.25s Breath before Sir Alex's 4-4-2 reveal
        (31.18, 31.48), # 0.30s Breath before Scene 3 Fergie Time opener
        (37.45, 37.65), # 0.20s Breath right before shouted "Now! Finish it!"
        (56.78, 57.03), # 0.25s Breath before cold Leeds United betrayal hit
    ],
    tail_fade_s=0.22
)

M.write('mix.wav')
