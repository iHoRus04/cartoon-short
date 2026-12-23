// Dùng:  node render_cafe_muot.mjs            -> render đủ 165 khung vào cafe_muot_frames/ (chạy lại để tiếp tục nếu bị dừng)
//        node render_cafe_muot.mjs 30,75,100  -> chỉ render vài khung để xem thử
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web');
const srv = http.createServer((q, s) => { const p = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.ttf') ? 'font/ttf' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
const br = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/cafe_muot.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
const SUBS = [[0, 1.5, 'The most expensive napkin'], [1.5, 3.3, 'in football history.'], [3.4, 4.5, 'You just ripped'], [4.5, 5.5, 'it in half.']];
const out = 'cafe_muot_frames'; fs.mkdirSync(out, { recursive: true });
const list = process.argv[2] ? process.argv[2].split(',').map(Number) : [...Array(165).keys()];
for (const f of list) {
  const p = `${out}/f${String(f).padStart(4, '0')}.jpg`; if (fs.existsSync(p)) continue;
  const d = await pg.evaluate(([f, S]) => { window.renderFrame(f); const o = document.createElement('canvas'); o.width = 1080; o.height = 1920; const x = o.getContext('2d');
    x.drawImage(document.getElementById('c'), 0, 0, 1080, 1920);
    const t = f / 30, s = S.find(q => t >= q[0] && t < q[1]);
    if (s) { x.font = '900 63px DejaVu Sans'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#241726'; x.fillStyle = '#fff'; x.strokeText(s[2], 540, 1575); x.fillText(s[2], 540, 1575); }
    return o.toDataURL('image/jpeg', .93).split(',')[1]; }, [f, SUBS]);
  fs.writeFileSync(p, Buffer.from(d, 'base64'));
}
await br.close(); srv.close(); console.log('xong', list.length, 'khung');
