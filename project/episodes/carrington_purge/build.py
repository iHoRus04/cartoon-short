import json, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# EPISODE 1/5: "THE CARRINGTON PURGE"
# voice = 55.4841s -> end card starts at 55.50s + 2.50s silent black end card (9:16) = 58.00s / 1740 frames @ 30fps
# 16:9 omits end card -> 55.50s / 1665 frames @ 30fps
CFG = json.load(open('carrington_purge_config.json', encoding='utf-8'))
N_FRAMES = CFG['n_frames']

S = [
    (sc['start_s'], sc['end_s'], sc['index'], [tuple(p) for p in sc['pins']])
    for sc in CFG['scenes']
]

# Narrator-only episode -> no character lip-sync
LIPS = []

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
    FR.append([i, round(k, 4), round(b - a, 3), '', 1, False])
os.makedirs('web', exist_ok=True)
json.dump(FR, open('web/fr.json', 'w'))

C = [tuple(row) for row in CFG['subtitles']]

syl = lambda w: 2 if w.isdigit() else max(1, len(re.findall('[aeiouyáéíóú]+', w.lower()))) + (1.5 if w[-1] in ',.:—?!' else 0)
out = []
for a, b, s in C:
    W = s.split(); tot = sum(map(syl, W)); t = a; T = []
    for w in W:
        d = (b - a) * syl(w) / tot; T.append((w, t, t + d)); t += d
    n = max(1, -(-len(W) // 5)); size = -(-len(W) // n)
    for j in range(0, len(W), size):
        g = T[j:j + size]; out.append({'s': round(g[0][1], 3), 'e': round(g[-1][2], 3), 'w': [[w, round(x, 2)] for w, x, _ in g]})
for x, y in zip(out, out[1:]):
    x['e'] = round(min(y['s'], x['e'] + .35), 3)
json.dump(out, open('subs.json', 'w'))
print(f"Built Episode {CFG['episode']} ({CFG['title']}): {N_FRAMES} frames ({N_FRAMES/30:.3f}s), {len(S)} scenes, {len(out)} subtitle cues")
