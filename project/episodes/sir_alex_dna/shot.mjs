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
  const END_START = 66.15;
  const t = f / 30;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const o = (window._o && window._o.width === W && window._o.height === H) ? window._o : (window._o = mk(W, H));
  const x = o.getContext('2d');
  const bw = Math.round(W / 4), bh = Math.round(H / 4);
  const bl = (window._b && window._b.width === bw && window._b.height === bh) ? window._b : (window._b = mk(bw, bh));
  const bx = bl.getContext('2d');

  // Render live 3D scene (also behind Scene 5 end card!)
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

  // 3b) 0.55s Flashback Memory Grade in Scene 2 (17.75 - 18.30s): cool desaturated grey-blue + vignette + subtle film grain
  if (t >= 17.65 && t <= 18.42) {
    const smF = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / Math.max(1e-5, b - a))); return u * u * (3 - 2 * u); };
    const fbW = smF(17.65, 17.78, t) * (1 - smF(18.28, 18.42, t));
    if (fbW > 0.01) {
      x.save();
      x.globalAlpha = fbW * 0.48;
      x.fillStyle = '#3b4e68';
      x.fillRect(0, 0, W, H);
      const vg = x.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.22, W * 0.5, H * 0.48, Math.max(W, H) * 0.70);
      vg.addColorStop(0, 'rgba(18, 28, 46, 0)');
      vg.addColorStop(1, `rgba(18, 28, 46, ${(0.55 * fbW).toFixed(3)})`);
      x.globalAlpha = 1;
      x.fillStyle = vg;
      x.fillRect(0, 0, W, H);
      // Subtle animated film grain specks
      x.fillStyle = `rgba(215, 230, 250, ${(0.12 * fbW).toFixed(3)})`;
      for (let i = 0; i < 42; i++) {
        const gx = ((Math.sin(f * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1;
        const gy = ((Math.sin(f * 93.9898 + i * 31.173) * 24634.6345) % 1 + 1) % 1;
        x.fillRect(gx * W, gy * H, 2.5, 2.5);
      }
      x.restore();
    }
  }

  // ==================== EMOTIONAL IMPACT FX SYNCED TO VOCAL PUNCHLINES ====================
  const fx = window.FX_OVERLAY;
  fx.drawImpactBurst(x, t, 4.85, W, H, { dur: 0.40, color: '#ff4d5e', rays: 26, cx: 0.50, cy: 0.56 });  // "slammed onto your desk"
  fx.drawImpactBurst(x, t, 6.50, W, H, { dur: 0.38, color: '#ff4d5e', rays: 24, cx: 0.50, cy: 0.52 });  // "one more loss"
  fx.drawImpactBurst(x, t, 21.65, W, H, { dur: 0.36, color: '#ffd93b', rays: 24, cx: 0.50, cy: 0.50 }); // "rip up the fancy tactics"
  fx.drawImpactBurst(x, t, 25.45, W, H, { dur: 0.44, color: '#ffd93b', rays: 28, cx: 0.52, cy: 0.48 }); // "four-four-two!"
  fx.drawImpactBurst(x, t, 37.68, W, H, { dur: 0.34, color: '#ffd93b', rays: 22, cx: 0.50, cy: 0.44 }); // "Now! Finish it!"
  fx.drawImpactBurst(x, t, 43.65, W, H, { dur: 0.46, color: '#ffd93b', rays: 30, cx: 0.52, cy: 0.48 }); // "rips the net!"
  fx.drawImpactBurst(x, t, 45.00, W, H, { dur: 0.40, color: '#ffe27a', rays: 26, cx: 0.50, cy: 0.40 }); // "Fergie Time is back!"
  fx.drawImpactBurst(x, t, 57.06, W, H, { dur: 0.44, color: '#ffd93b', rays: 26, cx: 0.52, cy: 0.46 }); // "Leeds United."

  // Tension Vignettes: boardroom threat (6.4-8.7s) & Leeds rival showdown (56.9-66.15s)
  fx.drawTensionVignette(x, t, 6.40, 8.75, W, H, { tint: '32, 12, 22', strength: 0.34 });
  fx.drawTensionVignette(x, t, 56.95, 66.15, W, H, { tint: '16, 26, 48', strength: 0.36 });

  // ==================== SCENE-SPECIFIC CLEAN TOP / CONTEXTUAL BANNERS ====================
  const drawPillBanner = (text, yFrac, bgCol, strokeCol, txtCol, alpha, fontSz = 30) => {
    if (alpha <= 0.01) return;
    x.save();
    x.globalAlpha = alpha;
    const sz = Math.round(fontSz * uiS);
    x.font = `900 ${sz}px DejaVu Sans`;
    const tw = x.measureText(text).width;
    const pw = tw + 52 * uiS, ph = (fontSz + 26) * uiS;
    const cx = W / 2, cy = H * yFrac;
    x.fillStyle = bgCol;
    x.strokeStyle = strokeCol;
    x.lineWidth = 3.5 * uiS;
    x.beginPath();
    x.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 16 * uiS);
    x.fill();
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(4, Math.round(sz * 0.14));
    x.strokeStyle = '#1b1324';
    x.strokeText(text, cx, cy + 1);
    x.fillStyle = txtCol;
    x.fillText(text, cx, cy + 1);
    x.restore();
  };

  // Scene 1: "LOSE 1 = SACKED" banner right on "one more loss" (6.45 - 8.70s)
  if (t >= 6.45 && t < 8.75) {
    const a = Math.min(1, (t - 6.45) / 0.14, (8.75 - t) / 0.18);
    drawPillBanner('LOSE 1 = SACKED', wide ? 0.13 : 0.115, 'rgba(176, 24, 42, 0.94)', '#ffd93b', '#ffffff', a, 38);
  }
  // Scene 2: "20+ SHOTS / GAME" (13.6 - 18.6s) -> "4-4-2 • SIR ALEX DNA" (25.3 - 31.1s)
  if (t >= 13.60 && t < 18.65) {
    const a = Math.min(1, (t - 13.60) / 0.18, (18.65 - t) / 0.22);
    drawPillBanner('20+ SHOTS / GAME', wide ? 0.115 : 0.105, 'rgba(162, 26, 40, 0.92)', '#ffb13b', '#ffffff', a, 34);
  }
  if (t >= 25.35 && t < 31.12) {
    const a = Math.min(1, (t - 25.35) / 0.16, (31.12 - t) / 0.20);
    drawPillBanner('4-4-2 • SIR ALEX DNA', wide ? 0.115 : 0.105, 'rgba(26, 36, 58, 0.92)', '#ffd93b', '#ffd93b', a, 35);
  }
  // Scene 3: "90+3' • FERGIE TIME" (44.85 - 46.50s)
  if (t >= 44.85 && t < 46.52) {
    const a = Math.min(1, (t - 44.85) / 0.14, (46.52 - t) / 0.16);
    drawPillBanner("90+3' • FERGIE TIME", wide ? 0.115 : 0.105, 'rgba(182, 24, 40, 0.94)', '#ffd93b', '#ffd93b', a, 36);
  }
  // Scene 4: "#22 -> #3 • 6 UNBEATEN" (47.8 - 53.8s), "NEXT: MU vs LEEDS (#1)" (56.9 - 61.2s), "ATTACK vs PRAGMATIC" (61.3 - 66.15s)
  if (t >= 47.80 && t < 53.80) {
    const a = Math.min(1, (t - 47.80) / 0.18, (53.80 - t) / 0.22);
    drawPillBanner('#22 → #3 • 6 UNBEATEN', wide ? 0.115 : 0.105, 'rgba(24, 34, 56, 0.92)', '#ffd93b', '#ffd93b', a, 34);
  }
  if (t >= 56.95 && t < 61.20) {
    const a = Math.min(1, (t - 56.95) / 0.16, (61.20 - t) / 0.20);
    drawPillBanner('NEXT: MU vs LEEDS (#1)', wide ? 0.115 : 0.105, 'rgba(24, 34, 56, 0.94)', '#ffd93b', '#ffffff', a, 34);
  }
  if (t >= 61.28 && t < END_START) {
    const a = Math.min(1, (t - 61.28) / 0.18);
    // Split 2-zone header pills: ALL-OUT ATTACK (left warm red) vs PRAGMATIC LOCK (right cool blue)
    const py = H * (wide ? 0.115 : 0.105);
    const sz = Math.round(28 * uiS);
    const pillW = (wide ? 350 : 380) * uiS, pillH = 54 * uiS, gap = (wide ? 36 : 22) * uiS;
    const drawHalf = (cx, lbl, bg, brd, active) => {
      x.save();
      x.globalAlpha = a * (active ? 1.0 : 0.72);
      x.fillStyle = bg;
      x.strokeStyle = brd;
      x.lineWidth = (active ? 4.2 : 2.6) * uiS;
      x.beginPath();
      x.roundRect(cx - pillW / 2, py - pillH / 2, pillW, pillH, 14 * uiS);
      x.fill();
      x.stroke();
      x.font = `900 ${sz}px DejaVu Sans`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.lineJoin = 'round';
      x.lineWidth = 4 * uiS;
      x.strokeStyle = '#1b1324';
      x.strokeText(lbl, cx, py + 1);
      x.fillStyle = active ? '#ffd93b' : '#ffffff';
      x.fillText(lbl, cx, py + 1);
      x.restore();
    };
    drawHalf(W / 2 - pillW / 2 - gap / 2, 'ALL-OUT ATTACK', 'rgba(176, 26, 40, 0.92)', '#ffd93b', t < 63.95);
    drawHalf(W / 2 + pillW / 2 + gap / 2, 'PRAGMATIC LOCK', 'rgba(26, 62, 128, 0.92)', '#8fd3ff', t >= 63.95);
  }

  // 4) First 3.0s Corner Badge: "EPISODE 2/5 • MU MANAGER"
  if (t < 3.0) {
    x.save();
    x.globalAlpha = Math.min(1, (3.0 - t) / 0.22);
    x.font = '900 ' + Math.round(25 * uiS) + 'px DejaVu Sans';
    const s = 'EPISODE 2/5 • MU MANAGER';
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

  // 5) First 3.0s Hook Title on Screen: "SACK ULTIMATUM" with punch-in scale spring
  if (t >= 0.06 && t < 3.00) {
    x.save();
    const dtH = t - 0.06;
    const popS = dtH < 0.28 ? 1 + 0.18 * Math.exp(-dtH * 11) * Math.cos(dtH * 22) : 1.0;
    x.globalAlpha = Math.min(1, dtH / 0.14, (3.00 - t) / 0.22);
    const title = 'SACK ULTIMATUM';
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
    grad.addColorStop(0.0, '#ff6b4a');
    grad.addColorStop(0.5, '#ffd93b');
    grad.addColorStop(1.0, '#fff2ad');
    x.fillStyle = grad;
    x.fillText(title, 0, 0);
    x.restore();
  }

  // 6) Subtitles at 74.5% HEIGHT (SKILL.md 72-76% H safe zone, above bottom 20% Shorts UI!)
  const sub = t < END_START && SUBS.find(q => t >= q.s && t < q.e);
  if (sub) {
    const fSz = wide ? 48 : 56;
    const lGap = wide ? 66 : 74;
    const maxLineW = wide ? Math.round(W * 0.76) : 900;
    const baseSubY = Math.round(H * 0.745);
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

  // ==================== SCENE 5 (t >= 66.15s): INTERACTIVE END CARD OVER DIMMED SHOWDOWN ====================
  if (t >= END_START && typeof window.drawEndCard === 'function') {
    window.drawEndCard(x, t - END_START, W, H, {
      dimAlpha: 0.66,
      lines: ['HOW DO YOU BEAT LEEDS?'],
      optA: 'ATTACK',
      optB: 'DEFEND',
      commentTail: '? Comment below.',
      nextText: 'Episode 3 coming next'
    });
  }

  return o.toDataURL('image/jpeg', .94).split(',')[1];
}, { f, W: VW, H: VH });

const t0 = Date.now(); let n = 0;
if (mode === 'shots') {
  const targetDir = outDir === 'frames' ? 'stills' : (outDir === 'frames_16x9' ? 'stills_16x9' : outDir);
  fs.mkdirSync(targetDir, { recursive: true });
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
