import json, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# EPISODE 2/5: "REVIVING SIR ALEX'S DNA"
# voice = 66.1159s -> end card starts at 66.15s + 2.50s dimmed overlay end card (9:16) = 68.65s / 2060 frames @ 30fps
# 16:9 omits end card -> 66.15s / 1985 frames @ 30fps
CFG = json.load(open('sir_alex_dna_config.json', encoding='utf-8'))
N_FRAMES = CFG['n_frames']

S = [
    (sc['start_s'], sc['end_s'], sc['index'], [tuple(p) for p in sc['pins']])
    for sc in CFG['scenes']
]

# Load Rhubarb lip-sync cues for direct character dialogue ("Now! Finish it!" -> MANAGER_YOU)
LIP_CUES = []
for entry in CFG.get('lipsync', []):
    t0 = float(entry['start_s'])
    data = json.load(open(entry['file'], encoding='utf-8'))
    for c in data.get('mouthCues', []):
        v = c.get('value', 'X')
        if v != 'X':
            LIP_CUES.append((t0 + float(c['start']), t0 + float(c['end']), v))

FR = []
for f in range(N_FRAMES):
    t = f / 30
    a, b, i, m = next((s for s in S if s[0] <= t < s[1]), S[-1])
    p = [(a, 0)] + m + [(b, 1)]
    for (t0, k0), (t1, k1) in zip(p, p[1:]):
        if t0 <= t <= t1:
            k = k0 + (k1 - k0) * (t - t0) / max(1e-6, (t1 - t0))
            break
    else:
        k = 1
    mouth = ''
    for ls, le, lv in LIP_CUES:
        if ls <= t < le:
            mouth = lv
            break
    FR.append([i, round(k, 4), round(b - a, 3), mouth, 1, False])

os.makedirs('web', exist_ok=True)
json.dump(FR, open('web/fr.json', 'w'))

C = [tuple(row) for row in CFG['subtitles']]

syl = lambda w: 2 if w.isdigit() else max(1, len(re.findall('[aeiouyáéíóú]+', w.lower()))) + (1.5 if w[-1] in ',.:—?!' else 0)
out = []
for a, b, s in C:
    W = s.split()
    tot = sum(map(syl, W))
    t = a
    T = []
    for w in W:
        d = (b - a) * syl(w) / tot
        T.append((w, t, t + d))
        t += d
    n = max(1, -(-len(W) // 5))
    size = -(-len(W) // n)
    for j in range(0, len(W), size):
        g = T[j:j + size]
        out.append({'s': round(g[0][1], 3), 'e': round(g[-1][2], 3), 'w': [[w, round(x, 2)] for w, x, _ in g]})
for x, y in zip(out, out[1:]):
    x['e'] = round(min(y['s'], x['e'] + .35), 3)
json.dump(out, open('subs.json', 'w'))
print(f"Built Episode {CFG['episode']} ({CFG['title']}): {N_FRAMES} frames ({N_FRAMES/30:.3f}s), {len(S)} scenes, {len(LIP_CUES)} lip cues, {len(out)} subtitle cues")
