import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, mode, a, b_, outDir = 'frames'] = process.argv, root = path.resolve('web'), FR = JSON.parse(fs.readFileSync('web/fr.json'));
const srv = http.createServer((q, s) => { const p = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : p.endsWith('.ttf') ? 'font/ttf' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const exe = (() => { const d = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'); if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort().reverse()) for (const sub of ['chrome-win64/chrome.exe', 'chrome-headless-shell-win64/chrome-headless-shell.exe']) { const p = path.join(d, f, sub); if (fs.existsSync(p)) return p; } })();
const br = await chromium.launch({ executablePath: exe, args: exe ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => m.type() !== 'warning' && console.log('PAGE', m.text().slice(0, 300))); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const SUBS = JSON.parse(fs.readFileSync('subs.json'));
await pg.evaluate((s) => { window._SUBS = s; }, SUBS);

const grab = (f) => pg.evaluate((f) => {
  const SUBS = window._SUBS; window.renderFrame(f); const t = f / 30, src = document.getElementById('c');
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const o = window._o || (window._o = mk(1080, 1920)), x = o.getContext('2d');
  const bl = window._b || (window._b = mk(270, 480)), bx = bl.getContext('2d');

  // ==================== SCENE 8 (95.333 - 97.833s): 2.5s SILENT BLACK END CARD ====================
  if (t >= 95.333) {
    x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.globalAlpha = 1;
    x.fillStyle = '#000000'; x.fillRect(0, 0, 1080, 1920);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const cx0 = 510; // shifted slightly left to avoid right-edge Shorts UI column; y in 35%-60% (672-1152)

    // Line 1 (+0.0s at 95.333s, white, large): "CAN THIS COLD MESSI BEAT GERMANY?"
    const a1 = Math.min(1, (t - 95.333) / 0.14);
    x.save(); x.globalAlpha = a1;
    x.font = '900 62px DejaVu Sans'; x.lineWidth = 15; x.strokeStyle = '#241726'; x.fillStyle = '#ffffff';
    x.strokeText('CAN THIS COLD MESSI', cx0, 742); x.fillText('CAN THIS COLD MESSI', cx0, 742);
    x.strokeText('BEAT GERMANY?', cx0, 822); x.fillText('BEAT GERMANY?', cx0, 822);
    x.restore();

    // Line 2 (+0.5s at 95.833s, yellow answers): "YES or NO? Comment below."
    if (t >= 95.833) {
      const a2 = Math.min(1, (t - 95.833) / 0.14);
      x.save(); x.globalAlpha = a2;
      x.font = '900 48px DejaVu Sans'; x.textAlign = 'left'; x.lineWidth = 13; x.strokeStyle = '#241726';
      const r1 = [['YES', '#ffd93b'], [' or ', '#ffffff'], ['NO', '#ffd93b'], ['?', '#ffffff']];
      const w1 = r1.reduce((acc, [s]) => acc + x.measureText(s).width, 0);
      let px = cx0 - w1 / 2;
      for (const [s, col] of r1) {
        x.strokeText(s, px, 932); x.fillStyle = col; x.fillText(s, px, 932);
        px += x.measureText(s).width;
      }
      x.textAlign = 'center'; x.fillStyle = '#ffffff';
      x.strokeText('Comment below.', cx0, 994); x.fillText('Comment below.', cx0, 994);
      x.restore();
    }

    // Line 3 (+1.0s at 96.333s, small, holds 1.5s until 97.833s): "Season 2 coming next"
    if (t >= 96.333) {
      const a3 = Math.min(1, (t - 96.333) / 0.14);
      x.save(); x.globalAlpha = a3;
      x.font = '800 36px DejaVu Sans';
      const txt3 = 'Season 2 coming next';
      const tw3 = x.measureText(txt3).width, bx3 = cx0 - tw3 / 2 - 34, by3 = 1064, bw3 = tw3 + 68, bh3 = 60;
      x.fillStyle = 'rgba(26, 34, 58, 0.88)'; x.strokeStyle = 'rgba(255, 217, 59, 0.78)'; x.lineWidth = 3;
      x.beginPath(); x.roundRect(bx3, by3, bw3, bh3, 16); x.fill(); x.stroke();
      x.fillStyle = '#ffe27a'; x.fillText(txt3, cx0, by3 + bh3 / 2 + 1);
      x.restore();
    }
    return o.toDataURL('image/jpeg', .94).split(',')[1];
  }

  x.imageSmoothingQuality = 'high';
  x.filter = 'saturate(.96) contrast(1.03)';
  x.drawImage(src, 0, 0, 1080, 1920);
  x.filter = 'none';

  // Base soft bloom pass (gives Scene 7's glowing blue phone screen & Scene 1/6 backlit jersey a crisp halo)
  bx.filter = 'brightness(.90) contrast(1.90) blur(7px)'; bx.drawImage(o, 0, 0, 270, 480);
  x.filter = 'none'; x.globalCompositeOperation = 'screen';
  x.globalAlpha = (t >= 82.74) ? .16 : .12;
  x.drawImage(bl, 0, 0, 1080, 1920); x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';

  // ==================== FIRST 3 SECONDS CORNER LABEL: "EPISODE 5/5 • WEMBLEY FINAL" ====================
  if (t >= 0 && t < 3.05) {
    const al = Math.min(1, (3.05 - t) / 0.25);
    x.save(); x.globalAlpha = al;
    x.font = '900 28px DejaVu Sans';
    const txt = 'EPISODE 5/5  •  WEMBLEY FINAL';
    const tw = x.measureText(txt).width, bx0 = 46, by0 = 64, bw = tw + 68, bh = 58;
    x.fillStyle = 'rgba(14, 18, 34, 0.86)';
    x.strokeStyle = 'rgba(255, 217, 59, 0.88)'; x.lineWidth = 3;
    x.beginPath(); x.roundRect(bx0, by0, bw, bh, 16); x.fill(); x.stroke();
    x.fillStyle = '#ffd93b'; x.beginPath(); x.arc(bx0 + 26, by0 + bh / 2, 7, 0, 7); x.fill();
    x.fillStyle = '#f8f9fc'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(txt, bx0 + 44, by0 + bh / 2 + 1);
    x.restore();
  }

  // ==================== SCENE 1 CENTER-TOP TITLE: "WEMBLEY FINAL" (0.10 - 3.65s, cleanly above Messi's head!) ====================
  if (t >= 0.10 && t < 3.65) {
    const al = Math.min(1, (t - 0.10) / 0.20, (3.65 - t) / 0.25);
    x.save(); x.globalAlpha = al; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 94px DejaVu Sans'; x.lineJoin = 'round';
    x.shadowColor = '#1c1124'; x.shadowBlur = 24;
    x.lineWidth = 22; x.strokeStyle = '#181122'; x.strokeText('WEMBLEY FINAL', 540, 224);
    x.shadowBlur = 0;
    const gr = x.createLinearGradient(0, 172, 0, 276);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#ffe37d'); gr.addColorStop(1, '#e8962c');
    x.fillStyle = gr; x.fillText('WEMBLEY FINAL', 540, 224);
    x.restore();
  }

  // ==================== SUBTITLES (~3/4 HEIGHT, ACTIVE WORD IN YELLOW #ffd93b) ====================
  const sub = SUBS.find(q => t >= q.s && t < q.e);
  if (sub) {
    x.font = '900 64px DejaVu Sans'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.lineJoin = 'round'; x.lineWidth = 15; x.strokeStyle = '#241726';
    const sp = x.measureText(' ').width, lines = [[]]; let lw = 0, act = 0;
    sub.w.forEach((q, i) => {
      if (t >= q[1]) act = i;
      const w = x.measureText(q[0]).width;
      if (lw + w > 920 && lines.at(-1).length) { lines.push([]); lw = 0; }
      lines.at(-1).push([q[0], w, i]); lw += w + sp;
    });
    lines.forEach((l, n) => {
      let px = 540 - (l.reduce((acc, q) => acc + q[1] + sp, -sp)) / 2;
      const py = 1510 + n * 88 - (lines.length - 1) * 44;
      for (const [s, w, i] of l) {
        x.strokeText(s, px, py);
        x.fillStyle = i === act ? '#ffd93b' : '#ffffff';
        x.fillText(s, px, py); px += w + sp;
      }
    });
  }
  return o.toDataURL('image/jpeg', .94).split(',')[1];
}, f);

const t0 = Date.now(); let n = 0;
if (mode === 'shots') { for (const t of a.split(',').map(Number)) { fs.writeFileSync(`stills/s${String(n++).padStart(2, '0')}.jpg`, Buffer.from(await grab(Math.round(t * 30)), 'base64')); } }
else { fs.mkdirSync(outDir, { recursive: true }); for (let f = +a; f < Math.min(+b_, FR.length); f++) { const p = `${outDir}/f${String(f).padStart(4, '0')}.jpg`; if (fs.existsSync(p)) continue; fs.writeFileSync(p + '.tmp', Buffer.from(await grab(f), 'base64')); fs.renameSync(p + '.tmp', p); n++; } }
console.log('done', n, ((Date.now() - t0) / 1000 / Math.max(1, n)).toFixed(2), 's/frame'); await br.close(); srv.close();
