import { THREE, C, G, cv, TM, BASIC, add, bx, rbx, cy, cshad, sunBeam, warmPool, wallClock,
  registerSets, act, view, boot, cl, ez, mix, getFX } from './engine.js';
import { CAST, DEFAULT_LIGHT } from './sets.js';
import { person } from './cast5.js';
import * as TN from './toon.js';
registerSets({ cafe: 0 }, { cafe: { ...DEFAULT_LIGHT.cafe, el: 34, sunI: 2.1, hemi: 1.15, ext: 7, vig: .24 } });
const g = G(0);
const std = (o) => new THREE.MeshStandardMaterial(o);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const wood = (base, line) => cv(512, 512, (x) => { x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { x.strokeStyle = line; x.globalAlpha = .05 + rnd() * .12; x.lineWidth = 1 + rnd() * 3; const y = rnd() * 512, s = rnd() * 512; x.beginPath(); x.moveTo(s, y); x.bezierCurveTo(s + 40, y + 4, s + 80, y - 4, s + 140, y); x.stroke(); }
  x.globalAlpha = .35; x.fillStyle = '#2a1a10'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 64, 512, 2); });
// floor, back wall, wainscot
bx(g, 14, .2, 14, TM(wood('#8a6244', '#3d2616'), 4, 4), 0, -.1, 1);
bx(g, 9, 5, .2, '#d9c3a1', 0, 2.5, -2.3);
bx(g, 9, 1.2, .1, TM(wood('#7a5236', '#38200f'), 4, 1), 0, .6, -2.16);
rbx(g, 9, .08, .16, '#5d3c27', 0, 1.23, -2.12);
// bar shelf, bottles, clock, frames
for (const y of [1.75, 2.35]) { rbx(g, 2, .07, .3, '#5d3c27', -1.7, y, -2.05);
  for (let i = 0; i < 9; i++) { const h = .22 + rnd() * .22, col = ['#3f6b55', '#8a3d33', '#c99a45', '#4a5c7c'][i % 4];
    cy(g, .055, .07, h, std({ color: col, roughness: .15, metalness: .2 }), -2.55 + i * .21, y + .04 + h / 2, -2.02, 14); } }
wallClock(g, 1.55, 2.55, -2.15, .24);
for (const [x, y] of [[.55, 2.0], [1.65, 1.75]]) { rbx(g, .6, .46, .05, '#4a3020', x, y, -2.15); bx(g, .48, .34, .01, '#e8dcc0', x, y, -2.115); }
// hanging lamps
for (const x of [-.75, .95]) { cy(g, .01, .01, 2, '#2b2220', x, 3.55, -1.1, 6); cy(g, .08, .3, .24, '#2f5d50', x, 2.5, -1.1, 24);
  add(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), x, 2.38, -1.1, g, { cast: false });
  warmPool(g, x, 2.3, -1.0, 0, 1.3, '#ffc27a', 1.6, .2); }
// facade with window the camera flies through (z = 3.4)
const before = g.children.length; const fz = 3.4, brick = cv(512, 512, (x) => { x.fillStyle = '#c9a58a'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { x.fillStyle = ['#9d4f3b', '#a85a42', '#8f4535'][(rnd() * 3) | 0]; x.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } });
const bm = TM(brick, 2, 2);
bx(g, 3, 5, .25, bm, -2.25, 2.5, fz); bx(g, 3, 5, .25, bm, 2.25, 2.5, fz); bx(g, 1.5, .9, .25, bm, 0, .45, fz); bx(g, 1.5, 2.4, .25, bm, 0, 3.8, fz);
for (const x of [-.78, .78]) rbx(g, .09, 1.75, .32, '#2f5d50', x, 1.75, fz);
for (const y of [.9, 2.62]) rbx(g, 1.68, .1, .42, '#2f5d50', 0, y, fz);
for (let i = 0; i < 8; i++) rbx(g, .23, .06, .6, i % 2 ? '#f1e7d2' : '#b8433a', -.8 + i * .23, 2.82, fz + .3);
const sg = cv(512, 128, (x) => { x.fillStyle = '#2f5d50'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#f3e6c4'; x.font = '900 76px DejaVu Serif'; x.textAlign = 'center'; x.fillText('CAFÉ', 256, 92); });
bx(g, 1.4, .35, .04, BASIC(sg), 0, 3.2, fz + .15);
bx(g, 14, .1, 8, '#77706a', 0, -.2, 11);
const facade = g.children.slice(before);
// table, chairs, cup
const tw = std({ map: new THREE.CanvasTexture(wood('#a8744a', '#4a2a14')), roughness: .38 }); tw.map.colorSpace = THREE.SRGBColorSpace;
cy(g, .58, .58, .06, tw, 0, .7, .45, 48); cy(g, .06, .08, .68, '#332c2c', 0, .34, .45); cy(g, .3, .34, .05, '#332c2c', 0, .03, .45, 32);
for (const [x, z, a] of [[-.82, .12, .35], [.76, -.2, -.35]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = a; g.add(c);
  rbx(c, .62, 1.0, .08, '#6b4129', 0, .9, -.18); rbx(c, .62, .08, .5, '#8a5536', 0, .46, 0);
  for (const i of [-.25, .25]) for (const j of [-.2, .2]) cy(c, .03, .03, .46, '#4a2c1a', i, .23, j, 8); cshad(c, 0, 0, 0, .9, .8, .4); }
// side walls make a real corner
for (const x of [-2.7, 2.9]) { bx(g, .2, 5, 5.7, '#c9ac88', x, 2.5, .55); bx(g, .24, 1.2, 5.7, TM(wood('#7a5236', '#38200f'), 3, 1), x, .6, .55); }
for (const z of [-1.2, .8, 2.4]) { rbx(g, .06, 1.3, 1.1, '#2f5d50', -2.58, 2.15, z); bx(g, .02, 1.12, .92, new THREE.MeshBasicMaterial({ color: '#ffe9c4' }), -2.54, 2.15, z); bx(g, .03, 1.12, .05, '#2f5d50', -2.52, 2.15, z); sunBeam(g, -1.9, 1.5, z, .8, 2.4, 0, 0, .75, '#ffe0ac', .1); }
// foreground and background furniture for parallax
const table2 = (x, z) => { cy(g, .45, .45, .06, '#7a5030', x, .74, z, 32); cy(g, .05, .07, .74, '#332c2c', x, .37, z); cshad(g, x, 0, z, 1.2, 1.1, .4); cy(g, .07, .06, .12, '#f6f1e8', x + .1, .83, z); };
table2(1.85, -1.35); table2(-1.75, -1.25);
for (const [x, z] of [[1.75, 1.55], [-2.2, 2.3]]) { cy(g, .17, .12, .34, '#a85a42', x, .17, z); for (let i = 0; i < 14; i++) { const m = add(new THREE.SphereGeometry(.12, 8, 6), C(i % 2 ? '#3f6b45' : '#568a52'), x + (rnd() - .5) * .4, .5 + rnd() * .7, z + (rnd() - .5) * .4, g); m.scale.set(.55, 1.3, .35); m.rotation.z = (rnd() - .5) * 1.2; } }

const white = std({ color: '#f6f1e8', roughness: .2 });
cy(g, .14, .12, .018, white, -.3, .74, .72, 32); cy(g, .075, .06, .11, white, -.3, .804, .72, 32); cy(g, .064, .064, .006, '#4a2a18', -.3, .861, .72, 32);
add(new THREE.TorusGeometry(.038, .012, 8, 20), white, -.38, .806, .72, g);
cy(g, .045, .038, .13, std({ color: '#cfe3ea', roughness: .05, transparent: true, opacity: .55 }), .3, .8, .5, 20);
cshad(g, 0, 0, .45, 1.6, 1.7, .45);
sunBeam(g, -.9, 2.1, -.3, .9, 3.4, 0, 0, .55, '#ffe0ac', .16);
// napkin in two torn halves
const art = cv(768, 512, (x) => { x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, 768, 512); x.strokeStyle = '#d8cfb8'; x.lineWidth = 8; x.strokeRect(20, 20, 728, 472);
  x.textAlign = 'center'; x.fillStyle = '#2c3f78'; x.font = '900 92px DejaVu Sans'; x.fillText('BARÇA', 384, 130);
  x.font = 'italic 44px DejaVu Serif'; ['Contract commitment', 'Lionel Messi', 'December 2000'].forEach((s, i) => x.fillText(s, 384, 220 + i * 72));
  x.lineWidth = 6; x.strokeStyle = '#2c3f78'; x.beginPath(); x.moveTo(430, 450); x.bezierCurveTo(520, 390, 540, 490, 690, 420); x.stroke(); });
const zig = [384, 410, 362, 402, 370, 398, 384];
const half = (side) => { const c = cv(768, 512, (x) => { x.beginPath(); x.moveTo(side < 0 ? 0 : 768, 0); zig.forEach((px, i) => x.lineTo(px, i * 512 / 6)); x.lineTo(side < 0 ? 0 : 768, 512); x.clip(); x.drawImage(art, 0, 0); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.56, .373), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, color: '#eee9de' }));
  m.userData.ndSkip = true; g.add(m); return m; };
const L = half(-1), R = half(1);
const bits = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.008 + rnd() * .016, 3), new THREE.MeshBasicMaterial({ color: '#fbf8ee', side: THREE.DoubleSide })); m.userData.ndSkip = true; g.add(m); return { m, vx: (rnd() - .5) * 1.6, vy: .5 + rnd() * 1.3, vz: (rnd() - .3), s: rnd() * 9 }; });
// ---------- lò xo: trễ, quá đà, lắng ----------
const HZ = 240, DUR = 6;
const spring = (fn, f, z) => { const w = 2 * Math.PI * f, a = []; let x = fn(0), v = 0;
  for (let i = 0; i <= HZ * DUR; i++) { v += (w * w * (fn(i / HZ) - x) - 2 * z * w * v) / HZ; x += v / HZ; a.push(x); }
  return (t) => a[Math.max(0, Math.min(a.length - 1, Math.round(t * HZ)))]; };
const bump = (t, t0, d) => Math.sin(cl((t - t0) / d) * Math.PI);
// ---------- kid: flat drawn body, turning head, drawn arms that reach in depth ----------
const U = .00214, V = (x, y, z) => new THREE.Vector3(x, y, z);
const tex = (cnv) => { const t = new THREE.CanvasTexture(cnv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const nd = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, use: { value: map ? 1 : 0 } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 v; varying float d; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform sampler2D map; uniform float use; varying vec2 v; varying float d; void main(){ if(use>.5 && texture2D(map,v).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,d); }` });
const flat = (cnv, w, h) => { const t = tex(cnv); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, alphaTest: .4, transparent: true, side: THREE.DoubleSide }));
  m.userData.nd = nd(t); m.userData.t = t; g.add(m); return m; };
const pen = (w, h, ox, oy, o) => { const c = cv(w, h, (x) => { x.translate(ox, oy); person(new TN.Pen(x).g, { ...CAST.KID, ...o, ld: -1 }); }); return c; };
const bc = pen(600, 1000, 0, 0, { part: 'body', sit: 1 }), body = flat(bc, 600 * U, 1000 * U);
body.castShadow = true; body.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: body.userData.t, alphaTest: .5 });
const hc = cv(480, 520, () => {}), head = flat(hc, 480 * U, 520 * U);
let hkey = '';
const drawHead = (o) => { const k = JSON.stringify(o); if (k === hkey) return; hkey = k; const x = hc.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 480, 520); x.translate(-60, -20);
  person(new TN.Pen(x).g, { ...CAST.KID, ...o, part: 'head', ld: -1 }); head.userData.t.needsUpdate = true; };
// camera-facing ribbon with round ends
const ribbon = (color, order) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.userData.nd = nd(null); m.frustumCulled = false; g.add(m);
  return (pts, w, eye, push) => { const p = [], idx = [];
    const Q = pts.map(q => q.clone().addScaledVector(eye.clone().sub(q).normalize(), push));
    Q.forEach((q, i) => { const dir = Q[Math.min(i + 1, Q.length - 1)].clone().sub(Q[Math.max(i - 1, 0)]); const n = dir.cross(eye.clone().sub(q)).normalize().multiplyScalar(w / 2);
      p.push(q.x + n.x, q.y + n.y, q.z + n.z, q.x - n.x, q.y - n.y, q.z - n.z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    for (const q of [Q[0], Q[Q.length - 1]]) { const f = eye.clone().sub(q).normalize(), a = V(0, 1, 0).cross(f).normalize(), b = f.clone().cross(a); const c0 = p.length / 3; p.push(q.x, q.y, q.z);
      for (let i = 0; i <= 20; i++) { const t = i / 20 * Math.PI * 2; const r = q.clone().addScaledVector(a, Math.cos(t) * w / 2).addScaledVector(b, Math.sin(t) * w / 2); p.push(r.x, r.y, r.z); if (i) idx.push(c0, c0 + i, c0 + i + 1); } }
    m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.geometry.setIndex(idx); }; };
const blobC = (thumb) => cv(128, 128, (x) => { x.fillStyle = '#ffd9b3'; x.strokeStyle = '#241726'; x.lineWidth = 9; x.beginPath();
  if (thumb) x.ellipse(64, 64, 40, 20, -.35, 0, 7); else x.ellipse(64, 66, 42, 38, 0, 0, 7); x.fill(); x.stroke(); });
const arms = [-1, 1].map(s => ({ s, o1: ribbon('#241726'), f1: ribbon('#ffd9b3'), o2: ribbon('#241726'), f2: ribbon(s < 0 ? '#c8102e' : '#18181c'),
  palm: flat(blobC(false), .12, .12), thumb: flat(blobC(true), .1, .1) }));
// ---------- acting: [time, open, lookX, lookY, browL, browR, mouth, extras] ----------
// word onsets from the captions: expensive .5, napkin 1.25, football 1.75, ripped 3.75, half 4.75
const KF = [
  [0, .9, .3, .8, [0, 4], [0, 4], 'smirk'],          // looks at the napkin
  [1.75, .9, .8, 0, [4, 4], [4, 4], 'smirk'],        // "football": glances at the man
  [3.0, .85, 0, .7, [-2, 14], [-2, 14], 'flat'],     // hands take the napkin
  [3.75, .45, 0, .4, [-4, 20], [-4, 20], 'grit'],    // "ripped": effort
  [4.75, .9, .7, 0, [8, 2], [2, 6], 'smirk']];       // "half": calm, looks at the man
const SF = [
  [0, 1, -.6, .4, [6, -4], [6, -4], 'smile'],        // waits, friendly
  [1.25, 1, -.6, .9, [8, -4], [8, -4], 'smile'],     // "napkin": looks down at it
  [3.2, 1.1, -.9, .2, [20, -8], [20, -8], 'o'],      // sees it lifted
  [3.85, 1.2, -.9, .4, [30, -12], [30, -12], 'gasp', { wide: 12 }],  // reacts just after the rip
  [4.75, 1, -.8, .7, [16, -20], [16, -20], 'wavy']]; // it sinks in
function faceAt(K, t) {
  let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++;
  const b = K[i], a = K[Math.max(0, i - 1)], since = i ? t - b[0] : 9, u = ez(since / .2), m = (p, q) => Math.round(mix(p, q, u) * 10) / 10;
  const ex = b[7] || {}, blink = since < .06 || (getFX() % 67) < 3;
  return { since, face: { open: blink && !ex.wide ? 0 : m(a[1], b[1]), lx: m(a[2], b[2]), ly: m(a[3], b[3]), bl: [m(a[4][0], b[4][0]), m(a[4][1], b[4][1])], br: [m(a[5][0], b[5][0]), m(a[5][1], b[5][1])], m: b[6], ...ex } };
}
const squash = (mesh, since) => { const s2 = getFX() / 30 - TEAR - .1, k = s2 > 0 && s2 < .4 ? Math.sin(s2 * 20) * Math.exp(-s2 * 9) * .5 : 0; mesh.scale.set(1 + k * .09, 1 - k * .11, 1); };
// the man: same flat body, separate head
const sbc = cv(600, 1000, () => {}), sbody = flat(sbc, 600 * U, 1000 * U);
sbody.castShadow = true; sbody.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sbody.userData.t, alphaTest: .5 });
const shc = cv(480, 520, () => {}), shead = flat(shc, 480 * U, 520 * U);
const paintOn = (cnv, mesh, o, dx, dy) => { const k = JSON.stringify(o); if (mesh.userData.k === k) return; mesh.userData.k = k; const x = cnv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cnv.width, cnv.height); x.translate(dx, dy); person(new TN.Pen(x).g, { ...CAST.SCOUT, ...o, ld: -1 }); mesh.userData.t.needsUpdate = true; };
function rigScout(t, cam) {
  const X = .54, Z = -.08, sc = 1.05, yc = Math.atan2(cam[0] - X, cam[2] - Z), { face } = faceAt(SF, t), br = faceAt(SF, t + .066).face;
  const since = faceAt(SF, t).since, q = (v) => Math.round(v * 24) / 24, arm = q(ARM(t)), open = q(OPEN(t));
  const L = t > RT ? ['down', 'wide', arm] : open > .02 ? ['down', 'open', open] : 'down', R = t > RT ? ['down', 'wide', q(ARM(t - .066))] : 'down';
  paintOn(sbc, sbody, { part: 'torso', sit: 1, L, R }, 0, 0);
  paintOn(shc, shead, { part: 'head', turn: q(mix(-.6, -.45, ez((t - 3.8) / .25))), face: { ...face, bl: br.bl, br: br.br } }, -60, -20);
  const dip = bump(t, RT - .1, .13) * .035, hop = bump(t, RT + .03, .34) * .09 - dip, land = bump(t, RT + .37, .2) * .025, lean = SLEAN(t);
  sbody.scale.set(sc * (1 + land * .8), sc * (1 - dip - land + bump(t, RT + .03, .2) * .04), sc);
  sbody.position.set(X - lean * .35, .007 + 475 * U * sc + hop * .4 - land, Z); sbody.rotation.order = 'YXZ'; sbody.rotation.set(0, yc * .7 - .12, lean * .5);
  squash(shead, since); shead.scale.multiplyScalar(sc);
  shead.position.set(X - SLEAN(t - .07) + Math.sin(yc) * .03, .007 + 695 * U * sc + bump(t - .045, RT + .03, .34) * .09 - dip - land, Z + Math.cos(yc) * .03);
  shead.rotation.set(0, yc, SLEAN(t - .07) * 1.6);
}
function rigKid(t, cam, nap, lift, k, expr, turn) {
  const yc = Math.atan2(cam[0] - KX, cam[2] - KZ), rx = V(Math.cos(yc), 0, -Math.sin(yc)), f = V(Math.sin(yc), 0, Math.cos(yc));
  const toTable = Math.atan2(.02 - KX, .5 - KZ), by = yc + Math.max(-.5, Math.min(.5, toTable - yc)) * .45;
  const eye = V(cam[0], cam[1], cam[2]);
  body.position.set(KX, .007 + 475 * U, KZ); body.rotation.order = 'YXZ'; body.rotation.set(0, by, -LEAN(t) * .45);
  const P = (x, y, z) => V(KX + x * Math.cos(by) + z * Math.sin(by), y, KZ - x * Math.sin(by) + z * Math.cos(by));
  for (const a of arms) {
    const sh = P(a.s * .19, .94, .02), rest = P(a.s * .2, .77, .3);
    const hk = PULL(t - .03); const hold = nap.clone().addScaledVector(rx, a.s * (.29 + hk * .24)).add(V(0, -.06 + Math.sin(cl(lift) * Math.PI) * .07, 0));
    const hand = rest.clone().lerp(hold, HANDLAG(t));
    const lag = HANDLAG(t) - HANDLAG(t - .08); const el = sh.clone().lerp(hand, .5).add(V(0, -.13 - lag * .12, 0)).addScaledVector(rx, a.s * .09);
    const pts = new THREE.QuadraticBezierCurve3(sh, el.clone().multiplyScalar(2).sub(sh.clone().add(hand).multiplyScalar(.5)), hand).getPoints(18);
    a.o1(pts, .086, eye, 0); a.f1(pts, .056, eye, .004);
    const sleeve = pts.slice(0, 10); a.o2(sleeve, .124, eye, .008); a.f2(sleeve, .094, eye, .012);
    a.palm.position.copy(hand).addScaledVector(f, -.012); a.palm.rotation.set(0, yc, 0);
    a.thumb.position.copy(hand).addScaledVector(rx, -a.s * .035 * lift).addScaledVector(f, .025).add(V(0, .012, 0)); a.thumb.rotation.set(0, yc, a.s * .5);
  }
  const kf = faceAt(KF, t), br = faceAt(KF, t + .066).face; drawHead({ face: { ...kf.face, bl: br.bl, br: br.br }, turn: Math.round(turn * 48) / 48 }); squash(head, kf.since);
  head.position.copy(P(LEAN(t - .06) * .35, .007 + 695 * U + NOD(t), 0)).addScaledVector(f, .03); head.rotation.set(0, yc, .03 - LEAN(t - .06) * .9);
}
// time, yaw(deg), radius, height, lookX, lookY
const K = [[0, 0, 7.3, 2.0, 0, 1.7], [.9, 0, 4.0, 1.75, 0, 1.3], [1.5, -8, 3.6, 1.95, 0, 1.0], [2.7, -28, 3.6, 1.85, -.05, 1.0],
  [3.5, -12, 3.45, 1.75, -.06, 1.05], [4.2, 14, 3.6, 1.7, 0, 1.05], [5.5, 26, 3.9, 1.9, .06, 1.05]];
const TEAR = 3.75, KX = -.56, KZ = .28;
const camKey = (i) => (t) => { let j = 0; while (j < K.length - 2 && t > K[j + 1][0]) j++;
  const u = cl((t - K[j][0]) / (K[j + 1][0] - K[j][0])); const p0 = K[Math.max(0, j - 1)][i], p1 = K[j][i], p2 = K[j + 1][i], p3 = K[Math.min(K.length - 1, j + 2)][i];
    return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); };
const CAMS = [1, 2, 3, 4, 5].map(i => { const k = camKey(i); return spring(t => k(t + .12), 2.2, 1); });
// diễn xuất: nhấc giấy, lấy đà, xé
const LIFT = spring(t => t < 2.95 ? 0 : t < 3.1 ? -.07 : 1, 2.6, .68);
const PULL = spring(t => t < TEAR - .2 ? 0 : t < TEAR ? -.12 : 1, 4.2, .48);
const HANDLAG = spring(t => LIFT(t), 5, .6);
const TURN = spring(t => t < 1.55 ? .85 : t < 2.85 ? .5 : t < TEAR + 1.05 ? 0 : .7, 2.4, .72);
const NOD = spring(t => (t > TEAR - .22 && t < TEAR ? -.035 : 0) + (t >= TEAR && t < TEAR + .12 ? .03 : 0) - (t > 3.0 && t < 3.12 ? .02 : 0), 4, .42);
const LEAN = spring(t => t > TEAR - .22 && t < TEAR ? .055 : t >= TEAR && t < TEAR + .6 ? -.035 : t > 3.05 && t < TEAR ? .02 : 0, 3.2, .55);
// người đàn ông phản ứng trễ 6 khung sau tiếng xé
const RT = TEAR + .2;
const ARM = spring(t => t > RT ? 1 : 0, 3.6, .5);
const OPEN = spring(t => t > 1.7 && t < 3 ? 1 : 0, 2.8, .6);
const SLEAN = spring(t => t > 1.9 && t < 2.9 ? .05 : t > RT ? -.06 : 0, 3, .48);
function state() {
  const t = getFX() / 30;
  const [yaw, r, h, lx, ly] = CAMS.map(c => c(t)), a = yaw * Math.PI / 180;
  const cam = [lx + r * Math.sin(a), h, .25 + r * Math.cos(a), lx, ly, .25];
  facade.forEach(m => m.visible = t < 1.35); view('cafe', cam, cam, 0, t < 1 ? 42 : mix(42, 50, ez((t - 1) / .5)), 1.2);
  const k = PULL(t), lift = LIFT(t), arc = Math.sin(cl(lift) * Math.PI) * .07;
  const yc = Math.atan2(cam[0] - KX, cam[2] - KZ), rx = Math.cos(yc), rz = -Math.sin(yc), fx = Math.sin(yc), fz = Math.cos(yc);
  for (const [m, s] of [[L, -1], [R, 1]]) {
    const off = s * Math.max(0, k) * .24;
    m.position.set(mix(.02, KX + fx * .34 + rx * off, lift), mix(.737, .98, lift) + arc, mix(.6, KZ + fz * .34 + rz * off, lift));
    m.rotation.order = 'YXZ'; m.rotation.set(mix(-Math.PI / 2, -.12, lift), mix(0, yc, lift), -s * Math.max(0, k) * .25);
  }
  const nap = new THREE.Vector3(KX + fx * .34, .98, KZ + fz * .34);
  const turn = TURN(t);
  rigKid(t, cam, nap, lift, k, t > 3.0 && t <= TEAR ? 'angry' : 'smirk', turn);
  for (const b of bits) { const w = t - TEAR; b.m.visible = w > 0;
    b.m.position.set(KX + fx * .15 + b.vx * w * .4, Math.max(.74, 1.02 + b.vy * w - 2.2 * w * w), KZ + fz * .15 + b.vz * w * .4); b.m.rotation.set(b.s * w, b.s, w * 5); }
  const torn = t > TEAR, arm = t < 3.0 ? 'down' : ['chest', 'open', k];
  rigScout(t, cam);
}
boot(Array.from({ length: 165 }, () => [0, 0, 1, '', 1, false]), state, { smoothHalfWin: 2 });
