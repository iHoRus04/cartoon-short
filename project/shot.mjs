import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';

const rawArgs = process.argv.slice(2);
let isWide = false;
const cleanArgs = [];
for (let i = 0; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--16x9' || rawArgs[i] === '16:9') { isWide = true; continue; }
  if (rawArgs[i] === '--9x16' || rawArgs[i] === '9:16') { isWide = false; continue; }
  if (rawArgs[i] === '--aspect') { isWide = (rawArgs[++i] === '16:9'); continue; }
  cleanArgs.push(rawArgs[i]);
}
const [mode, a, b_, outDir = isWide ? 'frames_16x9' : 'frames'] = cleanArgs;
const VW = isWide ? 1920 : 1080;
const VH = isWide ? 1080 : 1920;

const root = path.resolve('web'), FR = JSON.parse(fs.readFileSync('web/fr.json'));
const srv = http.createServer((q, s) => {
  const p = path.join(root, q.url.split('?')[0]);
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : p.endsWith('.ttf') ? 'font/ttf' : 'text/html' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));

const exe = (() => {
  const d = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(d)) {
    for (const f of fs.readdirSync(d).sort().reverse()) {
      for (const sub of ['chrome-win64/chrome.exe', 'chrome-headless-shell-win64/chrome-headless-shell.exe']) {
        const p = path.join(d, f, sub);
        if (fs.existsSync(p)) return p;
      }
    }
  }
})();

const br = await chromium.launch({
  executablePath: exe,
  args: exe ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const pg = await br.newPage({ viewport: { width: VW, height: VH } });
pg.on('console', m => m.type() !== 'warning' && console.log('PAGE', m.text().slice(0, 300)));
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${VW}&h=${VH}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const pageErr = await pg.evaluate(() => window.err);
if (pageErr) { console.error('PAGE_ERR:', pageErr); process.exit(1); }

const SUBS = JSON.parse(fs.readFileSync('subs.json'));
await pg.evaluate((s) => { window._SUBS = s; }, SUBS);

const grab = (f) => pg.evaluate(({ f, W, H }) => {
  const SUBS = window._SUBS;
  const wide = W > H;
  const uiS = wide ? 0.80 : 1.0; // proportional UI scale for 1080p height vs 1920p height
  window.renderFrame(f);
  const t = f / 30, src = document.getElementById('c');
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const o = (window._o && window._o.width === W && window._o.height === H) ? window._o : (window._o = mk(W, H));
  const x = o.getContext('2d');
  const bw = Math.round(W / 4), bh = Math.round(H / 4);
  const bl = (window._b && window._b.width === bw && window._b.height === bh) ? window._b : (window._b = mk(bw, bh));
  const bx = bl.getContext('2d');

  // ==================== SCENE 7 (54.3667 - 56.8667s): 2.5s SILENT BLACK END CARD ====================
  // Placed strictly within 35%-60% height, avoiding bottom 20% and right edge
  if (t >= 54.366) {
    x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.globalAlpha = 1;
    x.fillStyle = '#000000'; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const cx0 = wide ? Math.round(W * 0.50) : Math.round(W * 0.47);
    const y1 = Math.round(H * 0.395);
    const y2a = Math.round(H * 0.468);
    const y2b = Math.round(H * 0.508);
    const y3 = Math.round(H * 0.555);

    // Line 1 (+0.0s, white, large): "Where do United end up?"
    const a1 = Math.min(1, (t - 54.366) / 0.14);
    x.save(); x.globalAlpha = a1;
    x.font = `900 ${Math.round(60 * uiS)}px DejaVu Sans`;
    x.lineWidth = Math.round(15 * uiS); x.strokeStyle = '#241726'; x.fillStyle = '#ffffff';
    x.strokeText('Where do United end up?', cx0, y1);
    x.fillText('Where do United end up?', cx0, y1);
    x.restore();

    // Line 2 (+0.5s): "BOUNCE BACK or NEXT LEEDS? Comment below." (answers in yellow #ffd93b)
    if (t >= 54.866) {
      const a2 = Math.min(1, (t - 54.866) / 0.14);
      x.save(); x.globalAlpha = a2;
      x.font = `900 ${Math.round(45 * uiS)}px DejaVu Sans`;
      x.textAlign = 'left'; x.lineWidth = Math.round(13 * uiS); x.strokeStyle = '#241726';
      const r1 = [['BOUNCE BACK', '#ffd93b'], [' or ', '#ffffff'], ['NEXT LEEDS', '#ffd93b'], ['?', '#ffffff']];
      const w1 = r1.reduce((acc, [s]) => acc + x.measureText(s).width, 0);
      let px = cx0 - w1 / 2;
      for (const [s, col] of r1) {
        x.strokeText(s, px, y2a); x.fillStyle = col; x.fillText(s, px, y2a);
        px += x.measureText(s).width;
      }
      x.textAlign = 'center'; x.fillStyle = '#ffffff';
      x.strokeText('Comment below.', cx0, y2b);
      x.fillText('Comment below.', cx0, y2b);
      x.restore();
    }

    // Line 3 (+1.0s, holds 1.5s, small): "Another What If coming soon"
    if (t >= 55.366) {
      const a3 = Math.min(1, (t - 55.366) / 0.14);
      x.save(); x.globalAlpha = a3;
      x.font = `800 ${Math.round(34 * uiS)}px DejaVu Sans`;
      const txt3 = 'Another What If coming soon';
      const tw3 = x.measureText(txt3).width;
      const padX = Math.round(34 * uiS), bh3 = Math.round(56 * uiS);
      const bx3 = cx0 - tw3 / 2 - padX, by3 = y3 - bh3 / 2, bw3 = tw3 + padX * 2;
      x.fillStyle = 'rgba(26, 34, 58, 0.88)'; x.strokeStyle = 'rgba(255, 217, 59, 0.78)'; x.lineWidth = 3;
      x.beginPath(); x.roundRect(bx3, by3, bw3, bh3, Math.round(16 * uiS)); x.fill(); x.stroke();
      x.fillStyle = '#ffe27a'; x.fillText(txt3, cx0, y3 + 1);
      x.restore();
    }
    return o.toDataURL('image/jpeg', .94).split(',')[1];
  }

  // 1) Draw 3D WebGL scene
  x.imageSmoothingQuality = 'high';
  x.filter = 'saturate(.96) contrast(1.03)';
  x.drawImage(src, 0, 0, W, H);
  x.filter = 'none';

  // 2) Overlay 2.5D IK + 240Hz Spring Puppets & Held Foreground Props (locked to 3D camera!)
  if (typeof window.drawPuppets === 'function') {
    window.drawPuppets(x, f, W, H);
  }

  // 3) Soft atmospheric bloom pass
  bx.filter = 'brightness(.90) contrast(1.85) blur(7px)';
  bx.drawImage(o, 0, 0, bw, bh);
  x.filter = 'none'; x.globalCompositeOperation = 'screen';
  x.globalAlpha = 0.11;
  x.drawImage(bl, 0, 0, W, H);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';

  // ==================== FIRST 3 SECONDS CORNER LABEL: "WHAT IF • UNITED GO DOWN" ====================
  if (t >= 0 && t < 3.02) {
    const al = Math.min(1, (3.02 - t) / 0.22);
    x.save(); x.globalAlpha = al;
    x.font = `900 ${Math.round(27 * uiS)}px DejaVu Sans`;
    const txt = 'WHAT IF  •  UNITED GO DOWN';
    const tw = x.measureText(txt).width;
    const bx0 = Math.round(42 * uiS), by0 = Math.round(44 * uiS);
    const bw0 = tw + Math.round(66 * uiS), bh0 = Math.round(52 * uiS);
    x.fillStyle = 'rgba(18, 22, 38, 0.88)';
    x.strokeStyle = 'rgba(255, 217, 59, 0.90)'; x.lineWidth = 3;
    x.beginPath(); x.roundRect(bx0, by0, bw0, bh0, Math.round(15 * uiS)); x.fill(); x.stroke();
    x.fillStyle = '#ff4d5e'; x.beginPath(); x.arc(bx0 + Math.round(24 * uiS), by0 + bh0 / 2, Math.round(7 * uiS), 0, 7); x.fill();
    x.fillStyle = '#f8f9fc'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(txt, bx0 + Math.round(42 * uiS), by0 + bh0 / 2 + 1);
    x.restore();
  }

  // Helper for crisp top HUD banner pills
  const hudY = wide ? 86 : 158;
  const drawHudBanner = (label, t0, t1, y = hudY, accent = '#ffd93b') => {
    if (t < t0 || t >= t1) return;
    const al = Math.min(1, (t - t0) / 0.16, (t1 - t) / 0.18);
    x.save(); x.globalAlpha = al;
    x.font = `900 ${Math.round(38 * uiS)}px DejaVu Sans`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const tw = x.measureText(label).width;
    const bw0 = tw + Math.round(70 * uiS), bh0 = Math.round(64 * uiS);
    const bx0 = W / 2 - bw0 / 2, by0 = y - bh0 / 2;
    x.fillStyle = 'rgba(20, 24, 42, 0.88)';
    x.strokeStyle = accent; x.lineWidth = 3.5;
    x.beginPath(); x.roundRect(bx0, by0, bw0, bh0, Math.round(17 * uiS)); x.fill(); x.stroke();
    x.lineWidth = Math.round(9 * uiS); x.strokeStyle = '#1d1424'; x.lineJoin = 'round';
    x.strokeText(label, W / 2, y + 1);
    x.fillStyle = '#ffffff';
    x.fillText(label, W / 2, y + 1);
    x.restore();
  };

  // ==================== SCENE 1 HOOK TITLE: "FINAL TABLE • WHAT IF", "RELEGATED", "1974 → 53 YEARS" ====================
  if (t >= 0.08 && t < 7.05) {
    const al = Math.min(1, (t - 0.08) / 0.18, (7.05 - t) / 0.22);
    const hookY = wide ? 162 : 254;
    drawHudBanner('FINAL TABLE  •  WHAT IF', 0.08, 7.05, hudY, '#ffd93b');
    x.save(); x.globalAlpha = al; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${Math.round(90 * uiS)}px DejaVu Sans`; x.lineJoin = 'round';
    x.shadowColor = '#180f22'; x.shadowBlur = Math.round(20 * uiS);
    x.lineWidth = Math.round(21 * uiS); x.strokeStyle = '#201326'; x.strokeText('RELEGATED', W / 2, hookY);
    x.shadowBlur = 0;
    const gr = x.createLinearGradient(0, hookY - 46 * uiS, 0, hookY + 46 * uiS);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.52, '#ffe074'); gr.addColorStop(1, '#f08c3a');
    x.fillStyle = gr; x.fillText('RELEGATED', W / 2, hookY);
    x.restore();
  }
  drawHudBanner('1974  →  53 YEARS', 7.22, 12.94, hudY, '#ffd93b');

  // ==================== SCENE 2 ON-SCREEN TEXT ====================
  drawHudBanner('PAINTING THE CHAMPIONSHIP RED', 13.16, 18.22, hudY, '#ffd93b');
  drawHudBanner('6 EASY POINTS GONE?', 18.36, 20.30, hudY, '#ffd93b');

  // ==================== SCENE 3 ON-SCREEN TEXT ====================
  drawHudBanner('-£100M+ TV MONEY', 20.52, 26.05, hudY, '#ff7584');
  drawHudBanner('ROOF REPAIR: NEXT SEASON', 26.22, 28.62, hudY, '#ffd93b');

  // ==================== SCENE 5 ON-SCREEN TEXT ====================
  drawHudBanner('46 GAMES  •  CHAMPIONSHIP', 41.05, 46.76, hudY, '#ffd93b');
  drawHudBanner('LEEDS: 16 YEARS', 46.92, 50.18, hudY, '#ff7584');

  // ==================== SCENE 6 ON-SCREEN TEXT ====================
  drawHudBanner('ONE SEASON OR SINKING?', 50.36, 54.28, hudY, '#ffd93b');

  // ==================== SUBTITLES (~83.5% HEIGHT [82-85%], ACTIVE WORD IN YELLOW #ffd93b) ====================
  const sub = SUBS.find(q => t >= q.s && t < q.e);
  if (sub) {
    const fSz = wide ? 50 : 58;
    const lGap = wide ? 68 : 80;
    const maxLineW = wide ? Math.round(W * 0.76) : 920;
    const baseSubY = Math.round(H * 0.838); // 1609 in 9:16 (83.8%), 905 in 16:9 (83.8%)
    x.font = `900 ${fSz}px DejaVu Sans`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.lineJoin = 'round'; x.lineWidth = Math.round(fSz * 0.24); x.strokeStyle = '#241726';
    const sp = x.measureText(' ').width, lines = [[]]; let lw = 0, act = 0;
    sub.w.forEach((q, i) => {
      if (t >= q[1]) act = i;
      const w = x.measureText(q[0]).width;
      if (lw + w > maxLineW && lines.at(-1).length) { lines.push([]); lw = 0; }
      lines.at(-1).push([q[0], w, i]); lw += w + sp;
    });
    lines.forEach((l, n) => {
      let px = W / 2 - (l.reduce((acc, q) => acc + q[1] + sp, -sp)) / 2;
      const py = baseSubY + n * lGap - (lines.length - 1) * (lGap * 0.5);
      for (const [s, w, i] of l) {
        x.strokeText(s, px, py);
        x.fillStyle = i === act ? '#ffd93b' : '#ffffff';
        x.fillText(s, px, py); px += w + sp;
      }
    });
  }
  return o.toDataURL('image/jpeg', .94).split(',')[1];
}, { f, W: VW, H: VH });

const t0 = Date.now(); let n = 0;
if (mode === 'shots') {
  fs.mkdirSync(outDir === 'frames' ? 'stills' : (outDir === 'frames_16x9' ? 'stills_16x9' : outDir), { recursive: true });
  const targetDir = outDir === 'frames' ? 'stills' : (outDir === 'frames_16x9' ? 'stills_16x9' : outDir);
  for (const t of a.split(',').map(Number)) {
    fs.writeFileSync(`${targetDir}/s${String(n++).padStart(2, '0')}.jpg`, Buffer.from(await grab(Math.round(t * 30)), 'base64'));
  }
} else {
  fs.mkdirSync(outDir, { recursive: true });
  for (let f = +a; f < Math.min(+b_, FR.length); f++) {
    const p = `${outDir}/f${String(f).padStart(4, '0')}.jpg`;
    if (fs.existsSync(p)) continue;
    fs.writeFileSync(p + '.tmp', Buffer.from(await grab(f), 'base64'));
    fs.renameSync(p + '.tmp', p);
    n++;
  }
}
console.log(`done ${n} frames (${VW}x${VH})`, ((Date.now() - t0) / 1000 / Math.max(1, n)).toFixed(2), 's/frame');
await br.close(); srv.close();
