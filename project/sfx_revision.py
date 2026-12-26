# Rebuild only the existing CC0 sound effects. No music synthesis.
import ast, csv, json, os, subprocess
from pathlib import Path
import numpy as np
os.chdir(Path(__file__).resolve().parent)
source = Path('audio.py').read_text(encoding='utf-8-sig')
tree = ast.parse(source)
sr = 44100
SFX_BANK = r'D:\sfx-bank\free-sfx-library'
cfg = json.loads(Path('whatif_utd_config.json').read_text(encoding='utf-8'))
def decode(path):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ac','1','-ar',str(sr),'-']), np.float32).astype(float)
voice = decode(cfg['voice_file'])
n = round(cfg['n_frames'] / 30 * sr)
voice = np.pad(voice, (0,max(0,n-len(voice))))[:n]
pk = np.max(np.abs(voice))
fx = np.zeros(n)
allowed = {'put','norm','fade_io','load_sfx','bank_sfx'}
for node in tree.body:
    if isinstance(node, ast.FunctionDef) and node.name in allowed:
        exec(compile(ast.Module(body=[node], type_ignores=[]), 'audio_helpers', 'exec'))
start = source.index('# ==================== LOAD REAL CC0 SAMPLES')
end = source.index('# SCENE 5 (', start)
events = source[start:end]
# Check that every selected path belongs to the local CC0 catalog.
import re
catalog = {row['path'] for row in csv.DictReader(open(Path(SFX_BANK)/'CATALOG.csv', encoding='utf-8-sig'))}
paths = set(re.findall(r"bank_sfx\('([^']+)'", events))
for rel in sorted(paths):
    if rel not in catalog or not (Path(SFX_BANK)/rel).is_file():
        raise FileNotFoundError(rel)
exec(compile(events, 'existing_cc0_events', 'exec'))
s_boom = bank_sfx('sounds/sfx-kit/booms-and-bass/boom-hit-strong.wav', dur=0.75, lp=1500)
s_wood = bank_sfx('sounds/lavender-cc0-sounds/100-CC0-wood-metal-SFX/wood_slam_04.ogg', dur=0.48)
for t, sample, level in [(47.42,s_boom,.31),(47.42,s_thud_deep,.28),(47.43,s_wood,.25),(47.44,s_stamp_desk,.22)]:
    put(fx,t,norm(sample,level*pk))
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','pcm_s24le','fx_united_v2.wav'], input=fx.astype('<f4').tobytes(), check=True)
old = decode('mix.wav')[:n]
residual = old-voice
scale = np.dot(fx,residual)/np.dot(fx,fx)
corr = np.dot(fx,residual)/np.sqrt(np.dot(fx,fx)*np.dot(residual,residual))
print('FX projection on previous mix:',round(float(scale),3),'correlation:',round(float(corr),3))
for t in [2.2,13.48,19.16,27.72,32.75,34.3,47.42]:
    sl = slice(round(t*sr),round((t+.22)*sr))
    f,r=fx[sl],residual[sl]
    print(t,'FX gain',round(float(np.dot(f,r)/max(1e-12,np.dot(f,f))),2))

# Preserve the existing music and dialogue. Raise quieter effects selectively.
extra = np.zeros(n)
for a,b,boost in [(0,1,.5),(2,3,.15),(13.3,14.2,.85),(18.8,20,.85),
                   (20.5,24.3,1.1),(25.8,28.7,1.0),(31.4,33.5,.12),
                   (34.1,38.8,.85),(47.3,48.3,.12)]:
    sl = slice(int(a*sr),int(b*sr))
    extra[sl] += fx[sl]*boost
# Footfalls follow the four players' exit movements.
steps = [bank_sfx('sounds/jinglescript-sfx/footstep-concrete.wav', fade=0.025)]
steps += [bank_sfx('sounds/lavender-cc0-sounds/kenney_impactsounds/Audio/footstep_concrete_%03d.ogg' % i, fade=0.025) for i in range(3)]
for j,trig in enumerate([34.25,35.05,35.85,36.65]):
    for k,dt in enumerate([.84,1.44,2.05,2.65]):
        put(extra,trig+dt,norm(steps[(j+k)%len(steps)],(.085-.008*k)*pk))
zap = bank_sfx('sounds/soundkit/sfx/digital-zap.wav', fade=.025, lp=4500)
for t,level in [(50.28,.13),(52.92,.09),(54.18,.08)]:
    put(extra,t,norm(zap,level*pk))
revised = old + extra
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-',
                '-c:a','pcm_f32le','mix_united_v2_sfx.wav'],
               input=revised.astype('<f4').tobytes(),check=True)
print('Revised mix written; existing music and dialogue preserved.')
