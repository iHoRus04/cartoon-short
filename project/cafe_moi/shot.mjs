import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const mime = (p) => p.endsWith('.js') ? 'text/javascript' : p.endsWith('.ttf') ? 'font/ttf' : p.endsWith('.json') ? 'application/json' : 'text/html';
const srv = http.createServer((q, s) => {
  const u = q.url.split('?')[0];
  const p = path.join('web', u === '/' ? 'index.html' : u);
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': mime(p) });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));

const exe = (() => {
  const d = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(d)) {
    for (const f of fs.readdirSync(d).sort().reverse()) {
      for (const sub of ['chrome-headless-shell-win64/chrome-headless-shell.exe', 'chrome-win64/chrome.exe']) {
        const p = path.join(d, f, sub);
        if (fs.existsSync(p)) return p;
      }
    }
  }
})();

const args = process.argv.slice(2);
const wideIdx = args.findIndex(a => a === '--16x9' || a === '16:9');
const isWide = wideIdx !== -1 || args.includes('--aspect') && args[args.indexOf('--aspect') + 1] === '16:9';
const cleanArgs = args.filter((a, i) => a !== '--16x9' && a !== '16:9' && a !== '--aspect' && !(i > 0 && args[i - 1] === '--aspect'));
const vw = isWide ? 1920 : 1080;
const vh = isWide ? 1080 : 1920;

const br = await chromium.launch({
  executablePath: exe,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const pg = await br.newPage({ viewport: { width: vw, height: vh } });
pg.on('pageerror', e => console.log('ERR', e.message));
pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE_ERR', m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${vw}&h=${vh}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });
const err = await pg.evaluate(() => window.err);
if (err) { console.error('PAGE_ERR:', err); process.exit(1); }

const arg = cleanArgs[0];
if (arg === 'angles') {
  const outDir = cleanArgs[1] || 'stills_A';
  fs.mkdirSync(outDir, { recursive: true });
  for (let i = 0; i < 3; i++) {
    const d = await pg.evaluate((idx) => {
      window.renderAngle(idx);
      return document.getElementById('o').toDataURL('image/jpeg', 0.95).split(',')[1];
    }, i);
    fs.writeFileSync(`${outDir}/raw_angle${i + 1}.jpg`, Buffer.from(d, 'base64'));
  }
  console.log(`Rendered 3 Milestone A angles (${vw}x${vh}) into ${outDir}/`);
} else if (arg === 'demo') {
  const outDir = cleanArgs[1] || (isWide ? 'frames_16x9' : 'frames_30fps');
  const spec = cleanArgs[2];
  fs.mkdirSync(outDir, { recursive: true });
  const { fps, nFrames } = await pg.evaluate(() => ({ fps: window.FPS || 30, nFrames: window.N_FRAMES || 180 }));
  const list = spec
    ? (spec.includes('-') && !spec.includes(',')
      ? (() => { const [a, b] = spec.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, k) => a + k); })()
      : spec.split(',').map(t => Math.round(Number(t) * fps)))
    : [...Array(nFrames).keys()];
  for (const f of list) {
    const d = await pg.evaluate((fr) => {
      window.renderDemoFrame(fr);
      return document.getElementById('o').toDataURL('image/jpeg', 0.93).split(',')[1];
    }, f);
    fs.writeFileSync(`${outDir}/f${String(f).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64'));
  }
  console.log(`Rendered ${list.length} demo frames (${vw}x${vh} @ ${fps}fps) into ${outDir}/`);
}

await br.close();
srv.close();
