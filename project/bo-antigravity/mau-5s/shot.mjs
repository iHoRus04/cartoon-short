import {chromium} from 'playwright';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,s)=>{const p=path.join('web',q.url);if(!fs.existsSync(p)){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html'});fs.createReadStream(p).pipe(s)}).listen(0);
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await br.newPage({viewport:{width:1080,height:1920}});
pg.on('pageerror',e=>console.log('ERR',e.message));await pg.goto(`http://localhost:${srv.address().port}/index.html`);await pg.waitForFunction(()=>window.ready,null,{timeout:30000});
const list=process.argv[2]?process.argv[2].split(',').map(t=>Math.round(t*60)):[...Array(300).keys()];fs.mkdirSync('frames',{recursive:true});
for(const f of list){const d=await pg.evaluate(f=>{window.renderFrame(f);return document.getElementById('o').toDataURL('image/jpeg',.93).split(',')[1]},f);fs.writeFileSync(`frames/f${String(f).padStart(4,'0')}.jpg`,Buffer.from(d,'base64'))}
await br.close();srv.close();
