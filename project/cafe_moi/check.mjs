import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const srv = http.createServer((q, s) => {
  const p = path.join('web', q.url.split('?')[0]);
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.ttf') ? 'font/ttf' : 'text/html' });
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

const br = await chromium.launch({
  executablePath: exe,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });

console.log(await pg.evaluate(() => {
  const fps = window.FPS || 30, nFrames = window.N_FRAMES || 180;
  const poseFn = window.poseMessiDemo || window.pose;
  let e = 0, mn = 180, mx = 0;
  for (let i = 0; i <= nFrames; i++) {
    const J = poseFn(i / fps);
    const feet = J.plantedFeet || window.FEET;
    J.legs.forEach((l, s) => {
      e = Math.max(e, l[2].distanceTo(feet[s]));
      const a = l[0].clone().sub(l[1]).angleTo(l[2].clone().sub(l[1])) * 180 / Math.PI;
      mn = Math.min(mn, a);
      mx = Math.max(mx, a);
    });
  }
  return { fps, nFrames, footErrorMax_m: e, kneeMin: mn, kneeMax: mx };
}));
await br.close();
srv.close();
