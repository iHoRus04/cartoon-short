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
  const uiS = wide ? 0.80 : 1.0;
  const END_START = 55.50;
  const t = f / 30;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const o = (window._o && window._o.width === W && window._o.height === H) ? window._o : (window._o = mk(W, H));
  const x = o.getContext('2d');
  const bw = Math.round(W / 4), bh = Math.round(H / 4);
  const bl = (window._b && window._b.width === bw && window._b.height === bh) ? window._b : (window._b = mk(bw, bh));
  const bx = bl.getContext('2d');

  // Render live 3D scene (even during Scene 6 end card so end card overlays dimmed final scene!)
  window.renderFrame(f);
  const src = document.getElementById('c');

  // 1) Draw 3D WebGL scene
  x.imageSmoothingQuality = 'high';
  x.filter = 'saturate(.96) contrast(1.03)';
  x.drawImage(src, 0, 0, W, H);
  x.filter = 'none';

  // 2) Overlay 2.5D IK + 240Hz Spring Puppets & Foreground DoF Elements
  if (typeof window.drawPuppets === 'function') {
    window.drawPuppets(x, f, W, H);
  }

  // 3) Soft atmospheric bloom pass
  bx.filter = 'brightness(.90) contrast(1.80) blur(7px)';
  bx.drawImage(o, 0, 0, bw, bh);
  x.filter = 'none'; x.globalCompositeOperation = 'screen';
  x.globalAlpha = 0.085;
  x.drawImage(bl, 0, 0, W, H);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';

  // ==================== EMOTIONAL IMPACT FX SYNCED TO VOCAL PUNCHLINES (shared FX_OVERLAY) ====================
  const fx = window.FX_OVERLAY;
  fx.drawImpactBurst(x, t, 4.54, W, H, { dur: 0.42, color: '#ff4d5e', rays: 28, cx: 0.52, cy: 0.54 });  // "fire!" stamp slam
  fx.drawImpactBurst(x, t, 16.72, W, H, { dur: 0.38, color: '#ffd93b', rays: 24, cx: 0.50, cy: 0.55 }); // "slam the payroll"
  fx.drawImpactBurst(x, t, 20.42, W, H, { dur: 0.34, color: '#ffd93b', rays: 20, cx: 0.54, cy: 0.46 }); // "you sit on the bench!"
  fx.drawImpactBurst(x, t, 25.75, W, H, { dur: 0.44, color: '#ff4d5e', rays: 28, cx: 0.46, cy: 0.50 }); // "banish him to reserves!"
  fx.drawImpactBurst(x, t, 35.48, W, H, { dur: 0.48, color: '#ffe27a', rays: 30, cx: 0.50, cy: 0.48 }); // glass shatter -> 3 U18 kids
  fx.drawImpactBurst(x, t, 42.60, W, H, { dur: 0.34, color: '#ff4d5e', rays: 22, cx: 0.50, cy: 0.32 }); // "two-nil down by halftime"
  fx.drawImpactBurst(x, t, 46.22, W, H, { dur: 0.48, color: '#ffd93b', rays: 30, cx: 0.50, cy: 0.48 }); // "rival Leeds United white!"

  // Dramatic focus vignettes on whisper ("The whole room freezes.") & threat ("He vows to destroy you.")
  fx.drawTensionVignette(x, t, 27.25, 29.20, W, H, { tint: '16, 28, 52', strength: 0.42 });
  fx.drawTensionVignette(x, t, 50.00, 51.85, W, H, { tint: '28, 16, 28', strength: 0.32 });

  // 4) First 3.0s Corner Badge: "EPISODE 1/5 • UNITED BOSS"
  if (t < 3.0) {
    x.save();
    x.globalAlpha = Math.min(1, (3.0 - t) / 0.22);
    x.font = '900 ' + Math.round(25 * uiS) + 'px DejaVu Sans';
    const s = 'EPISODE 1/5 • UNITED BOSS';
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

  // 5) First 3.0s Hook Title on Screen: "UNITED RELEGATED" with punch-in scale spring
  if (t >= 0.06 && t < 3.00) {
    x.save();
    const dtH = t - 0.06;
    const popS = dtH < 0.28 ? 1 + 0.18 * Math.exp(-dtH * 11) * Math.cos(dtH * 22) : 1.0;
    x.globalAlpha = Math.min(1, dtH / 0.14, (3.00 - t) / 0.22);
    const title = 'UNITED RELEGATED';
    const ty = H * (wide ? 0.168 : 0.142);
    x.translate(W / 2, ty);
    x.scale(popS, popS);
    x.font = '900 ' + Math.round(64 * uiS) + 'px DejaVu Sans';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 11 * uiS;
    x.strokeStyle = '#241726';
    x.strokeText(title, 0, 0);
    const grad = x.createLinearGradient(-W * 0.28, -28 * uiS, W * 0.28, 28 * uiS);
    grad.addColorStop(0.0, '#ffb13b');
    grad.addColorStop(0.5, '#ffd93b');
    grad.addColorStop(1.0, '#fff2ad');
    x.fillStyle = grad;
    x.fillText(title, 0, 0);
    x.restore();
  }

  // 6) Subtitles at 74.5% HEIGHT (updated SKILL.md 72-76% H safe zone, above bottom 20% Shorts UI!)
  const sub = t < END_START && SUBS.find(q => t >= q.s && t < q.e);
  if (sub) {
    const fSz = wide ? 48 : 56;
    const lGap = wide ? 66 : 74;
    const maxLineW = wide ? Math.round(W * 0.76) : 900;
    const baseSubY = Math.round(H * 0.745); // 1430 in 9:16 (74.5%), 805 in 16:9 (74.5%)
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

  // ==================== SCENE 6 (t >= 55.50s): END CARD OVER DIMMED FINAL SCENE (shared FX_OVERLAY) ====================
  if (t >= END_START) {
    fx.drawDimmedEndCard(x, t - END_START, W, H, {
      lines: ['HOLD THE IRON DISCIPLINE', 'OR CALL THE STARS BACK?'],
      optA: 'DISCIPLINE',
      optB: 'STARS',
      commentTail: '? Comment below.',
      nextText: 'Episode 2 coming next'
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
