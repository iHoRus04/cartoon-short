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

const root = path.resolve('web');
const sharedRoot = path.resolve('../../web');
const FR = JSON.parse(fs.readFileSync('web/fr.json'));
const srv = http.createServer((q, s) => {
  const rel = q.url.split('?')[0];
  let p = path.join(root, rel);
  if (!fs.existsSync(p)) p = path.join(sharedRoot, rel);
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  const mime = p.endsWith('.js') ? 'text/javascript'
    : p.endsWith('.json') ? 'application/json'
    : p.endsWith('.glb') ? 'model/gltf-binary'
    : p.endsWith('.ttf') ? 'font/ttf'
    : 'text/html';
  s.writeHead(200, { 'Content-Type': mime });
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
  executablePath: exe || process.env.CHROME_EXE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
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


  const hudY = wide ? 86 : 158;
  const drawHudBanner = (label, t0, t1) => {
    if (t < t0 || t >= t1) return;
    x.save();
    x.globalAlpha = Math.min(1, (t - t0) / 0.16, (t1 - t) / 0.18);
    x.font = '900 ' + Math.round(38 * uiS) + 'px DejaVu Sans';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const w = x.measureText(label).width + 72 * uiS, h = 64 * uiS;
    x.fillStyle = '#14182a';
    x.strokeStyle = '#ffd93b';
    x.lineWidth = 3.5;
    x.beginPath();
    x.roundRect((W - w) / 2, hudY - h / 2, w, h, 17 * uiS);
    x.fill();
    x.stroke();
    x.lineJoin = 'round';
    x.lineWidth = 5 * uiS;
    x.strokeStyle = '#1d1424';
    x.strokeText(label, W / 2, hudY + 1);
    x.fillStyle = '#ffffff';
    x.fillText(label, W / 2, hudY + 1);
    x.restore();
  };

  // First 3s series corner badge with #ff4d5e red dot
  if (t < 3.0) {
    x.save();
    x.globalAlpha = Math.min(1, (3.0 - t) / 0.22);
    x.font = '900 ' + Math.round(26 * uiS) + 'px DejaVu Sans';
    const s = 'WHAT IF  •  1,000 GOALS';
    const textW = x.measureText(s).width;
    const pillW = textW + 66 * uiS, pillH = 52 * uiS;
    const px = 34 * uiS, py = 40 * uiS;
    x.fillStyle = '#182238';
    x.strokeStyle = '#ffd93b';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(px, py, pillW, pillH, 13 * uiS);
    x.fill();
    x.stroke();
    // Crisp #ff4d5e red circle indicator
    x.fillStyle = '#ff4d5e';
    x.beginPath();
    x.arc(px + 23 * uiS, py + pillH * 0.5, 7.5 * uiS, 0, Math.PI * 2);
    x.fill();
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 3.5 * uiS;
    x.strokeStyle = '#1d1424';
    x.strokeText(s, px + 41 * uiS, py + pillH * 0.5 + 1);
    x.fillStyle = '#ffffff';
    x.fillText(s, px + 41 * uiS, py + pillH * 0.5 + 1);
    x.restore();
  }

  // First 3.8s bold gold-orange gradient hook title in upper open space (above CR7)
  if (t >= 0.08 && t < 3.80) {
    x.save();
    x.globalAlpha = Math.min(1, (t - 0.08) / 0.18, (3.80 - t) / 0.24);
    const title = '1,000 GOALS';
    const ty = H * (wide ? 0.205 : 0.172);
    x.font = '900 ' + Math.round(70 * uiS) + 'px DejaVu Sans';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 11 * uiS;
    x.strokeStyle = '#241726';
    x.strokeText(title, W / 2, ty);
    const grad = x.createLinearGradient(W * 0.28, ty - 28 * uiS, W * 0.72, ty + 28 * uiS);
    grad.addColorStop(0.0, '#ff9f2e');
    grad.addColorStop(0.52, '#ffd93b');
    grad.addColorStop(1.0, '#fff1a8');
    x.fillStyle = grad;
    x.fillText(title, W / 2, ty);
    x.restore();
  }

  if (t >= 0.08 && t < 6.10) drawHudBanner('1,000 GOALS?', 0.08, 6.10);
  if (t >= 7.80 && t < 11.40) drawHudBanner('497 WORLD CUP', 7.80, 11.40);
  if (t >= 11.68 && t < 15.10) drawHudBanner('0 PLAYERS', 11.68, 15.10);
  if (t >= 15.40 && t < 20.40) drawHudBanner('3 LEGENDS', 15.40, 20.40);
  if (t >= 20.62 && t < 23.80) drawHudBanner('CR7  •  +11 GOALS', 20.62, 23.80);
  if (t >= 25.40 && t < 32.34) drawHudBanner('2022  •  16 GOALS', 25.40, 32.34);
  if (t >= 33.44 && t < 35.92) drawHudBanner('+170 GOALS', 33.44, 35.92);
  if (t >= 35.92 && t < 36.85) drawHudBanner('8 TO GO', 35.92, 36.85);
  if (t >= 37.06 && t < 40.78) drawHudBanner('MBAPPÉ  •  45/YR → AGE 40', 37.06, 40.78);
  if (t >= 40.80 && t < 46.48) drawHudBanner('HAALAND  •  50/YR × 12 YRS', 40.80, 46.48);
  if (t >= 46.70 && t < 50.48) drawHudBanner('1,000  •  ON CAMERA', 46.70, 50.48);
  if (t >= 50.48 && t < 52.98) drawHudBanner('MESSI  •  937', 50.48, 52.98);
  if (t >= 52.98 && t < 58.30) drawHudBanner('1,000? vs 937', 52.98, 58.30);

  // Silent End Card (58.30s - 60.80s): shared cartoon Debate Question + Animated LIKE & SUBSCRIBE
  if (t >= 58.30 && typeof window.drawEndCard === 'function') {
    window.drawEndCard(x, t - 58.30, W, H, {
      lines: ["Can Messi crash Ronaldo's", 'one-man club?'],
      optA: 'YES',
      optB: 'NO',
      nextText: 'More What If episodes coming next'
    });
  }
  // ==================== SUBTITLES (~83.5% HEIGHT [82-85%], ACTIVE WORD IN YELLOW #ffd93b) ====================
  const sub = t < 58.30 && SUBS.find(q => t >= q.s && t < q.e);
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
