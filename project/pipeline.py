"""
Shared low-token CLI pipeline for reborn-cartoon-short (Windows / Python 3).
Supports both root episode and modular `episodes/<name>/` folders without duplicating core files.

Examples:
  python project/pipeline.py --ep ronaldo analyze
  python project/pipeline.py --ep ronaldo stills 0.8,2.8,9.2,14.5 --cols 4
  python project/pipeline.py --ep ronaldo export --workers 4
  python project/pipeline.py --ep ronaldo export --workers 4 --aspect 16:9
"""
import argparse
import glob
import json
import math
import os
import shutil
import subprocess
import sys
import time
import numpy as np

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))


def run_checked(cmd, label=""):
    res = subprocess.run(cmd)
    if res.returncode != 0:
        raise SystemExit(f"[pipeline] FAILED ({res.returncode}) {label}: {' '.join(cmd)}")


def detect_segments(pcm, sr, win=0.02, thresh_db=-37, min_sil=0.16, min_sp=0.12):
    hop = int(sr * win)
    n = len(pcm) // hop
    rms = np.sqrt(np.mean(pcm[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    active = db > thresh_db
    segs = []
    in_sp = False
    s0 = 0
    sil_cnt = 0
    min_sil_f = int(round(min_sil / win))
    for i, a in enumerate(active):
        if a:
            if not in_sp:
                in_sp = True
                s0 = i
            sil_cnt = 0
        else:
            if in_sp:
                sil_cnt += 1
                if sil_cnt >= min_sil_f:
                    e = i - sil_cnt + 1
                    if (e - s0) * win >= min_sp:
                        segs.append((round(s0 * win, 3), round(e * win, 3)))
                    in_sp = False
                    sil_cnt = 0
    if in_sp:
        e = n
        if (e - s0) * win >= min_sp:
            segs.append((round(s0 * win, 3), round(e * win, 3)))
    return segs


def cmd_analyze(args):
    if not os.path.exists(args.voice):
        raise SystemExit(f"[pipeline] Voice file not found: {args.voice}")
    sr = 16000
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", args.voice, "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"]
    )
    pcm = np.frombuffer(raw, dtype=np.float32)
    dur = len(pcm) / sr
    frames = math.ceil(dur * 30)
    print(f"VOICE={args.voice}  DURATION={dur:.4f}s  FRAMES_30FPS={frames}")

    asr_candidates = [
        os.path.join("asr", "sherpa-onnx-whisper-base.en", "base.en-encoder.onnx"),
        os.path.join(PROJ_DIR, "asr", "sherpa-onnx-whisper-base.en", "base.en-encoder.onnx"),
    ]
    asr_script = "asr.py" if os.path.exists("asr.py") else os.path.join(PROJ_DIR, "asr.py")
    if any(os.path.exists(p) for p in asr_candidates) and os.path.exists(asr_script):
        print("[pipeline] Running local Whisper ONNX (asr.py) -> segs.json...")
        run_checked([sys.executable, asr_script], "asr.py")

    for ms in (0.16, 0.10):
        segs = detect_segments(pcm, sr, min_sil=ms)
        print(f"\n--- Speech segments (min_sil={ms}s): {len(segs)} phrases ---")
        for idx, (s, e) in enumerate(segs):
            gap = round(segs[idx + 1][0] - e, 3) if idx + 1 < len(segs) else 0.0
            print(f"  [{idx:02d}] {s:6.2f} -> {e:6.2f}  (dur={e-s:5.2f}s, gap_after={gap:4.2f}s)")


def find_rhubarb():
    for base in ("tools", os.path.join(PROJ_DIR, "tools")):
        if os.path.isdir(base):
            for root, _, files in os.walk(base):
                for f in files:
                    if f.lower() == "rhubarb.exe":
                        return os.path.join(root, f)
    return shutil.which("rhubarb")


def cmd_lipsync(args):
    rhubarb = find_rhubarb()
    if not rhubarb:
        raise SystemExit("[pipeline] rhubarb.exe not found under project/tools/ or PATH!")
    wav_out = f"{args.out}.wav"
    txt_out = f"{args.out}.txt"
    json_out = f"{args.out}_lips.json"

    with open(txt_out, "w", encoding="utf-8") as f:
        f.write(args.text.strip() + "\n")

    run_checked([
        "ffmpeg", "-y", "-v", "error",
        "-ss", str(args.start), "-t", str(args.dur),
        "-i", args.voice, "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav_out
    ], "ffmpeg slice wav")

    run_checked([
        rhubarb, "-f", "json", "-d", txt_out, "-o", json_out, wav_out
    ], "rhubarb lip-sync")

    data = json.load(open(json_out, encoding="utf-8"))
    cues = data.get("mouthCues", [])
    print(f"[pipeline] Wrote {json_out} ({len(cues)} cues, offset +{args.start}s):")
    for c in cues:
        gs = round(args.start + c["start"], 3)
        ge = round(args.start + c["end"], 3)
        print(f"  {c['value']} : local {c['start']:.2f}-{c['end']:.2f}s  ->  video {gs:.2f}-{ge:.2f}s")


# ---------------- Color QA (SKILL.md muc 1c) ----------------
SKIN_HEX = [
    '#ffd9b3', '#a8714c', '#ad7954', '#d9a270', '#e8b88a', '#e8bea0',
    '#ebbda0', '#efc092', '#f1c39c', '#f2c7a2', '#f4cba8', '#f5c9a0', '#ffd9c0'
]
QA_W, QA_H = 270, 480


def _load_small(path, wide=False):
    qw, qh = (480, 270) if wide else (QA_W, QA_H)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={qw}:{qh}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(qh, qw, 3).astype(float) / 255.0


def color_qa(paths, wide=False, times=None):
    end_card_s = None
    for cfg_p in glob.glob("*_config.json"):
        try:
            d = json.load(open(cfg_p, encoding="utf-8"))
            if d.get("end_card_start_s"):
                end_card_s = float(d["end_card_start_s"])
                break
        except Exception:
            pass
    active_hex = SKIN_HEX
    if os.path.exists("whatif_utd_config.json"):
        cfg_hex = json.load(open("whatif_utd_config.json", encoding="utf-8")).get("rules", {}).get("skin_hex")
        if cfg_hex:
            active_hex = cfg_hex
    pal = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in active_hex], float)
    pal_c = pal[:, :2] / pal.sum(1, keepdims=True)
    pal_y = (pal @ np.array([0.2126, 0.7152, 0.0722])) / 255.0
    min_skin_y = max(0.10, float(np.min(pal_y)) * 0.42)
    bad = 0
    for idx_p, p in enumerate(paths):
        im = _load_small(p, wide=wide)
        qh = im.shape[0]
        Y = im @ np.array([0.2126, 0.7152, 0.0722])
        if Y.mean() < 0.05 and np.percentile(Y, 95) < 0.12:
            continue
        if end_card_s is not None and times and idx_p < len(times) and times[idx_p] >= end_card_s:
            continue
        mx, mn = im.max(2), im.min(2)
        S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        msg = []
        blk = np.percentile(Y, 1) * 255
        if blk < 16:
            msg.append(f"den bet {blk:.0f}/255 (<16)")
        clip = (Y > 0.98).mean()
        if clip > 0.04:
            msg.append(f"trang chay {clip*100:.0f}% (>4%)")
        mY = Y.mean()
        if mY < 0.18:
            msg.append(f"qua toi {mY:.2f} (<0.18)")
        elif mY > 0.65:
            msg.append(f"qua sang {mY:.2f} (>0.65)")
        bgS = S[:qh * 2 // 5].mean()
        if bgS > 0.55:
            msg.append(f"nen bao hoa {bgS:.2f} (>0.55)")

        c = im[..., :2] / np.maximum(im.sum(2, keepdims=True), 1e-6)
        d = np.min(np.linalg.norm(c[:, :, None, :] - pal_c[None, None], axis=3), axis=2)
        skin = (d < 0.020) & (Y > min_skin_y) & (S > 0.15) & (S < 0.72)
        if skin.mean() > 0.004:
            remain = skin.copy()
            face_candidates = []
            for sy, sx in np.argwhere(skin):
                sy, sx = int(sy), int(sx)
                if not remain[sy, sx]:
                    continue
                stack = [(sy, sx)]
                remain[sy, sx] = False
                comp = []
                while stack:
                    cy, cx = stack.pop()
                    comp.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < skin.shape[0] and 0 <= nx < skin.shape[1] and remain[ny, nx]:
                            remain[ny, nx] = False
                            stack.append((ny, nx))
                min_face_area = 40 if wide else 180
                max_face_area = 1000 if wide else 2600
                if min_face_area <= len(comp) <= max_face_area:
                    yy = [q[0] for q in comp]
                    xx = [q[1] for q in comp]
                    hh, ww = max(yy) - min(yy) + 1, max(xx) - min(xx) + 1
                    if 0.42 <= hh / max(1, ww) <= 1.55:
                        face_candidates.append((float(np.median(Y[yy, xx])), comp))
            face_regions = []
            if face_candidates:
                brightest = max(q[0] for q in face_candidates)
                face_regions = [comp for lum, comp in face_candidates if lum >= max(0.45, brightest - 0.10)]
            if face_regions:
                face = np.zeros_like(skin)
                fy, fx = np.array([point for comp in face_regions for point in comp]).T
                face[fy, fx] = True
            else:
                ys0, _ = np.nonzero(skin)
                cutoff = int(np.min(ys0) + max(12, (np.max(ys0) - np.min(ys0)) * 0.32))
                face = skin.copy()
                face[cutoff:, :] = False
            if face.any():
                fY = np.median(Y[face])
                ys, xs = np.nonzero(face)
            else:
                fY = np.median(Y[skin])
                ys, xs = np.nonzero(skin)
            y0, y1 = np.percentile(ys, [5, 95]).astype(int)
            x0, x1 = np.percentile(xs, [5, 95]).astype(int)
            py, px = max(8, (y1 - y0) // 3), max(8, (x1 - x0) // 3)
            ring = np.zeros_like(skin)
            ring[max(0, y0 - py):y1 + py, max(0, x0 - px):x1 + px] = True
            ring &= ~skin
            bC = np.median(im[ring], axis=0) if ring.any() else np.median(im[skin], axis=0)
            sep = np.linalg.norm(np.median(im[skin], axis=0) - bC)
            if fY < 0.45:
                msg.append(f"mat toi {fY:.2f} (<0.45)")
            if sep < 0.15:
                msg.append(f"mat chim vao nen lech mau {sep:.2f} (<0.15)")
        if msg:
            bad += 1
            print(f"  [colorqa] {os.path.basename(p)}: " + "; ".join(msg))
    print(f"[colorqa] {'OK' if not bad else f'{bad}/{len(paths)} anh chua dat'}")


def cmd_colorqa(args):
    color_qa(sorted(glob.glob(os.path.join("stills", "s[0-9]*.jpg"))))


def cmd_stills(args):
    times = [float(x.strip()) for x in args.times.split(",") if x.strip()]
    if not times:
        raise SystemExit("[pipeline] Provide comma-separated timestamps, e.g. 1.5,7.1,22.5")

    wide = (args.aspect == "16:9")
    sdir = "stills_16x9" if wide else "stills"

    run_checked([sys.executable, "build.py"], "build.py")

    os.makedirs(sdir, exist_ok=True)
    for old in glob.glob(os.path.join(sdir, "s*.jpg")) + [os.path.join(sdir, "stills_grid.jpg")]:
        if os.path.exists(old):
            os.remove(old)

    csv_arg = ",".join(f"{t:g}" for t in times)
    shot_cmd = ["node", "shot.mjs", "shots", csv_arg, "0", sdir] + (["--aspect", "16:9"] if wide else [])
    run_checked(shot_cmd, "shot.mjs shots")

    cols = max(1, min(args.cols, len(times)))
    rows = math.ceil(len(times) / cols)
    grid_path = os.path.join(sdir, "stills_grid.jpg")
    vf = (f"scale=480:-1,pad=488:278:4:4:color=#10131c,tile={cols}x{rows}" if wide
          else f"scale=360:-1,pad=368:648:4:4:color=#10131c,tile={cols}x{rows}")
    run_checked([
        "ffmpeg", "-y", "-v", "error",
        "-i", os.path.join(sdir, "s%02d.jpg"),
        "-vf", vf, "-frames:v", "1", "-q:v", "3", grid_path
    ], "ffmpeg stills_grid.jpg")

    print(f"[pipeline] Rendered {len(times)} full-HD stills ({args.aspect}) + 1 AI QA contact sheet: {grid_path} ({cols}x{rows})")
    for idx, t in enumerate(times):
        r, c = divmod(idx, cols)
        print(f"  tile(row={r+1}, col={c+1}) -> {sdir}/s{idx:02d}.jpg @ t={t:.2f}s (frame {round(t*30)})")
    color_qa(sorted(glob.glob(os.path.join(sdir, "s[0-9]*.jpg"))), wide=wide, times=times)


def cmd_export(args):
    t_start = time.time()
    wide = (args.aspect == "16:9")
    fdir = args.frames_dir or ("frames_16x9" if wide else "frames")
    out_mp4 = args.out if args.out != "AUTO" else ("out_16x9.mp4" if wide else "out.mp4")
    qa_jpg = (os.path.splitext(os.path.basename(out_mp4))[0] + "_qa.jpg") if args.frames_dir else ("qa_16x9.jpg" if wide else "qa.jpg")

    run_checked([sys.executable, "build.py"], "build.py")

    fr = json.load(open(os.path.join("web", "fr.json"), encoding="utf-8"))
    total = len(fr)
    cfg_files = sorted(glob.glob("*_config.json"))
    ep_cfg = json.load(open(cfg_files[0], encoding="utf-8")) if cfg_files else {}
    if wide and ep_cfg.get("omit_end_card_16x9") and ep_cfg.get("end_card_start_s"):
        total = min(total, int(round(float(ep_cfg["end_card_start_s"]) * 30)))
    workers = max(1, args.workers)
    print(f"[pipeline] Rendering {total} frames ({args.aspect}) across {workers} parallel GPU workers...")

    if os.path.exists(fdir) and not args.resume:
        shutil.rmtree(fdir)
    os.makedirs(fdir, exist_ok=True)

    chunk = math.ceil(total / workers)
    procs = []
    for w in range(workers):
        a = w * chunk
        b = min(total, (w + 1) * chunk)
        if a >= b:
            continue
        cmd = ["node", "shot.mjs", "full", str(a), str(b), fdir] + (["--aspect", "16:9"] if wide else [])
        p = subprocess.Popen(cmd)
        procs.append((w, a, b, p))

    failed = []
    for w, a, b, p in procs:
        rc = p.wait()
        if rc != 0:
            failed.append((w, a, b, rc))
    if failed:
        raise SystemExit(f"[pipeline] Frame worker(s) failed: {failed}")

    rendered = len(glob.glob(os.path.join(fdir, "f*.jpg")))
    if rendered != total:
        raise SystemExit(f"[pipeline] Frame count mismatch: rendered {rendered} != expected {total}")

    audio_path = args.audio or "mix.wav"
    if not os.path.isfile(audio_path) and os.path.isfile("audio.py"):
        print("[pipeline] Building audio mix via audio.py...")
        run_checked([sys.executable, "audio.py"], "audio.py")
    if not os.path.isfile(audio_path):
        raise SystemExit(f"[pipeline] Audio file missing: {audio_path}")
    print(f"[pipeline] Using audio: {audio_path}")

    print(f"[pipeline] Encoding 2-pass H.264 + loudnorm (-14 LUFS) -> {out_mp4}...")
    null_sink = "NUL" if os.name == "nt" else "/dev/null"
    v_bitrate = "3200k" if wide else "2550k"
    passlog = (os.path.basename(fdir) + "_pass") if args.frames_dir else ("ffmpeg2pass_16x9" if wide else "ffmpeg2pass")
    bt709 = [
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"
    ]
    run_checked([
        "ffmpeg", "-y", "-v", "error",
        "-framerate", "30", "-i", f"{fdir}/f%04d.jpg", *bt709,
        "-c:v", "libx264", "-preset", "medium", "-profile:v", "high",
        "-pix_fmt", "yuv420p", "-b:v", v_bitrate, "-pass", "1", "-passlogfile", passlog, "-an", "-f", "mp4", null_sink
    ], "ffmpeg pass 1")
    dur_arg = ["-t", f"{total / 30:.4f}"] if (wide and ep_cfg.get("omit_end_card_16x9")) else []
    run_checked([
        "ffmpeg", "-y", "-v", "error",
        "-framerate", "30", "-i", f"{fdir}/f%04d.jpg", "-i", audio_path, *bt709,
        "-af", "loudnorm=I=-14:TP=-1",
        "-c:v", "libx264", "-preset", "medium", "-profile:v", "high",
        "-pix_fmt", "yuv420p", "-b:v", v_bitrate, "-pass", "2", "-passlogfile", passlog,
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", *dur_arg, "-shortest", out_mp4
    ], "ffmpeg pass 2")

    for logf in glob.glob(f"{passlog}*"):
        try:
            os.remove(logf)
        except OSError:
            pass

    # Auto-clean temporary JPEG frame cache so project never bloats!
    if not args.keep_frames and os.path.isdir(fdir):
        shutil.rmtree(fdir, ignore_errors=True)
        print(f"[pipeline] Auto-cleaned temporary frame cache: {fdir}/")

    qa_step = max(1, round(total / 30 / 20))
    qa_w = 480 if wide else 270
    run_checked([
        "ffmpeg", "-y", "-v", "error", "-i", out_mp4,
        "-vf", f"fps=1/{qa_step},scale={qa_w}:-1,tile=5x4", "-frames:v", "1", qa_jpg
    ], "ffmpeg qa.jpg")

    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames",
        "-of", "json", out_mp4
    ]).decode("utf-8", errors="replace")
    info = json.loads(probe)
    mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f"[pipeline] DONE in {time.time() - t_start:.1f}s -> {out_mp4} ({mb:.2f} MB) + {qa_jpg}")
    print(json.dumps(info, indent=2))


def main():
    ap = argparse.ArgumentParser(description="Shared low-token cartoon video pipeline")
    ap.add_argument("--ep", default=None, help="Episode folder name under project/episodes/<ep>")
    ap.add_argument("--workdir", default=None, help="Explicit working directory")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_an = sub.add_parser("analyze")
    p_an.add_argument("--voice", default="voice.mp3")
    p_an.set_defaults(func=cmd_analyze)

    p_ls = sub.add_parser("lipsync")
    p_ls.add_argument("start", type=float)
    p_ls.add_argument("dur", type=float)
    p_ls.add_argument("text")
    p_ls.add_argument("--out", default="dlg1")
    p_ls.add_argument("--voice", default="voice.mp3")
    p_ls.set_defaults(func=cmd_lipsync)

    p_st = sub.add_parser("stills")
    p_st.add_argument("times", help="Comma-separated timestamps in seconds")
    p_st.add_argument("--cols", type=int, default=5)
    p_st.add_argument("--aspect", choices=["9:16", "16:9"], default="9:16")
    p_st.set_defaults(func=cmd_stills)

    p_cq = sub.add_parser("colorqa", help="Do mau stills/sXX.jpg co san, khong render lai")
    p_cq.set_defaults(func=cmd_colorqa)

    p_ex = sub.add_parser("export")
    p_ex.add_argument("--workers", type=int, default=4)
    p_ex.add_argument("--resume", action="store_true", help="Reuse existing frames for an interrupted export")
    p_ex.add_argument("--keep-frames", action="store_true", help="Keep temporary frames/ folder after encoding")
    p_ex.add_argument("--frames-dir", default=None)
    p_ex.add_argument("--audio", default=None)
    p_ex.add_argument("--out", default="AUTO")
    p_ex.add_argument("--aspect", choices=["9:16", "16:9"], default="9:16")
    p_ex.set_defaults(func=cmd_export)

    args = ap.parse_args()
    if args.workdir:
        target_dir = os.path.abspath(args.workdir)
    elif args.ep:
        target_dir = os.path.join(PROJ_DIR, "episodes", args.ep)
    else:
        target_dir = PROJ_DIR
    if not os.path.isdir(target_dir):
        raise SystemExit(f"[pipeline] Episode directory not found: {target_dir}")
    os.chdir(target_dir)
    args.func(args)


if __name__ == "__main__":
    main()
