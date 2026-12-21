import csv, os, shutil

BANK = r"D:\sfx-bank\free-sfx-library"
OUT = r"d:\reborn-cartoon-short\project\sfx"
os.makedirs(OUT, exist_ok=True)

rows = list(csv.DictReader(open(os.path.join(BANK, "CATALOG.csv"), encoding="utf-8")))
print("TOTAL CATALOG FILES:", len(rows))

def search(terms, max_d=6.0, min_d=0.05, n=10):
    hits = []
    for r in rows:
        d = float(r.get("duration_s") or 0)
        if not (min_d <= d <= max_d):
            continue
        p = (r.get("path", "") + " " + r.get("category", "")).lower()
        if all(t in p for t in terms):
            score = sum(3 if t in os.path.basename(r["path"]).lower() else 1 for t in terms)
            hits.append((score, d, r["path"]))
    hits.sort(key=lambda x: (-x[0], x[1]))
    return hits[:n]

print("\n=== ALL MUSIC BEDS ===")
music_beds = [r for r in rows if "music-beds" in r.get("path", "").lower()]
for r in music_beds:
    print(f"  {float(r.get('duration_s') or 0):6.2f}s  {r['path']}")

queries = {
    "boom_heavy":     ([["cinematic", "boom"], ["cinematic", "hit"], ["booms-and-bass", "boom"], ["bass", "drop"]], 5.0),
    "rewind_tape":    ([["rewind"], ["tape", "stop"], ["reverse"], ["glitch"], ["whoosh", "fast"]], 3.5),
    "book_trash":     ([["book", "drop"], ["trash"], ["bin"], ["book"], ["box", "drop"], ["thud"]], 2.5),
    "bus_horn":       ([["bus", "horn"], ["truck", "horn"], ["car", "horn"], ["horn"]], 3.5),
    "bus_crash":      ([["metal", "crash"], ["car", "crash"], ["heavy", "impact"], ["metal", "slam"], ["smash"]], 4.0),
    "snap_wire":      ([["wire", "snap"], ["string", "snap"], ["whip"], ["snap"], ["rip"], ["slash"], ["swish"]], 1.8),
    "tackle_thud":    ([["body", "fall"], ["body", "hit"], ["punch", "heavy"], ["tackle"], ["thud"]], 2.0),
    "whistle":        ([["whistle", "referee"], ["sport", "whistle"], ["whistle"]], 2.5),
    "heartbeat":      ([["heartbeat"], ["heart", "beat"], ["heart"]], 5.0),
    "ball_kick":      ([["ball", "kick"], ["kick"], ["punch"]], 1.5),
    "aura_riser":     ([["risers-and-fallers", "riser"], ["riser"], ["shimmer"]], 5.0),
    "net_swish":      ([["net"], ["swishes-and-zips", "swish"], ["whoosh", "short"], ["swish"]], 1.8),
    "trophy_boom":    ([["cinematic-hits"], ["booms-and-bass"]], 4.5),
    "camera_shutter": ([["camera", "shutter"], ["camera", "flash"], ["camera"], ["shutter"]], 2.0),
    "plastic_crush":  ([["plastic", "bottle"], ["plastic", "crush"], ["plastic", "crumple"], ["bottle", "crush"], ["plastic"], ["crumple"]], 4.0),
    "whoosh_pan":     ([["sfx-kit/whooshes"], ["whoosh"]], 2.0),
}

copied = {}
for tag, (variants, max_d) in queries.items():
    print(f"\n=== {tag} ===")
    chosen = None
    for terms in variants:
        found = search(terms, max_d=max_d)
        if found:
            for sc, d, p in found[:6]:
                print(f"  [{terms}] {d:5.2f}s  {p}")
            if not chosen:
                chosen = found
    if chosen:
        # Copy top 2 candidates with their exact catalog basename so bank_sfx(rel) works seamlessly!
        copied[tag] = []
        for sc, d, rel in chosen[:2]:
            dst = os.path.join(OUT, os.path.basename(rel))
            shutil.copyfile(os.path.join(BANK, rel.replace("/", os.sep)), dst)
            copied[tag].append((rel, d))

# Also copy top music beds (dark/tension/orchestral/dramatic) so audio.py can load them inside sandbox
for r in music_beds:
    rel = r["path"]
    dst = os.path.join(OUT, os.path.basename(rel))
    if not os.path.exists(dst):
        shutil.copyfile(os.path.join(BANK, rel.replace("/", os.sep)), dst)

print("\n=== SUMMARY COPIED ===")
for k, v in copied.items():
    print(f"  {k}: {v}")
