// ============================================================================
// CORE ENGINE (READ-ONLY ACROSS EPISODES — DO NOT REWRITE PER EPISODE)
// Exports:
//   Math/Anim : cl, ez, mix, rx, poseSeq(t, seq, dur), pulse(t, tc, hw)
//   Materials : toon, C(hex), cv(w,h,fn), TM(canvas,rx,ry,opts), BASIC(canvas,rx,ry), sign(txt,bg,fg,w,h,font), P
//   Geometry  : G(x), add(geo,mat,x,y,z,parent,opts), box, tbox, rboxGeo, bx, rbx, cy, ball
//   Lighting  : LT(overrides), cshad(parent,x,y,z,sx,sz,op), sunBeam(...), warmPool(...), wallClock(...), makeFootball(parent)
//   Stage API : registerSets(SET, LIGHT), act(set,base,o,x,z,s,extra,y), view(set,a,b,k,fov,cinf,focus,segTag),
//               viewPath(set,keys,k,fov,cinf,focus,segTag), shake(amp), setFlash(v), getFX(), boot(FR, stateFn)
// ============================================================================
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { person } from './cast.js';
await Promise.all([document.fonts.load('900 80px "DejaVu Sans"'), document.fonts.load('italic 34px "DejaVu Serif"')]);

export { THREE, P };
export const W = Math.round((window._VW || 1080) * 1.25), H = Math.round((window._VH || 1920) * 1.25);
const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
export const rx = (a) => a * Math.PI / 180;
export const cl = (x) => Math.max(0, Math.min(1, x));
export const ez = (x) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const mix = (a, b, t) => a + (b - a) * t;

const grad = (() => {
  const n = 32, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const s = u < 0.32 ? 0.56 + (u / 0.32) * 0.16 : u < 0.72 ? 0.72 + ((u - 0.32) / 0.40) * 0.21 : 0.93 + ((u - 0.72) / 0.28) * 0.07;
    const v = Math.round(Math.min(255, s * 255));
    d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, 1);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });

const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

export const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true; m.receiveShadow = opts.recv ?? true;
  parent.add(m); return m;
};
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};
export function rboxGeo(w, h, d, r = 0.03) {
  r = Math.min(r, w * 0.28, h * 0.28, d * 0.28);
  const iw = Math.max(0.004, w - 2 * r), ih = Math.max(0.004, h - 2 * r), id = Math.max(0.004, d - 2 * r);
  const s = new THREE.Shape(), x0 = -iw / 2, y0 = -ih / 2, cr = Math.min(r * 0.65, iw * 0.25, ih * 0.25);
  s.moveTo(x0 + cr, y0); s.lineTo(x0 + iw - cr, y0); s.quadraticCurveTo(x0 + iw, y0, x0 + iw, y0 + cr);
  s.lineTo(x0 + iw, y0 + ih - cr); s.quadraticCurveTo(x0 + iw, y0 + ih, x0 + iw - cr, y0 + ih);
  s.lineTo(x0 + cr, y0 + ih); s.quadraticCurveTo(x0, y0 + ih, x0, y0 + ih - cr);
  s.lineTo(x0, y0 + cr); s.quadraticCurveTo(x0, y0, x0 + cr, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: id, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4 });
  g.center(); return g;
}

export const C = (c) => toon({ color: c });
export function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
export const TM = (c, rx_ = 1, ry_ = 1, o = {}) => toon({ map: P.tex(c, rx_, ry_), ...o });
export const BASIC = (c, rx_ = 1, ry_ = 1) => new THREE.MeshBasicMaterial({ map: P.tex(c, rx_, ry_), fog: false });
export const G = (x) => { const g = new THREE.Group(); g.position.x = x; scene.add(g); return g; };
export const bx = (g, w, h, d, m, x, y, z, o) => add(tbox(w, h, d, 2), typeof m == 'string' ? C(m) : m, x, y, z, g, o);
export const rbx = (g, w, h, d, m, x, y, z, r = 0.03, o) => add(rboxGeo(w, h, d, r), typeof m == 'string' ? C(m) : m, x, y, z, g, o);
export const cy = (g, a, b, h, m, x, y, z, n = 24, o) => add(new THREE.CylinderGeometry(a, b, h, n), typeof m == 'string' ? C(m) : m, x, y, z, g, o);
export const ball = (g, r, m, x, y, z) => add(new THREE.IcosahedronGeometry(r, 2), typeof m == 'string' ? C(m) : m, x, y, z, g);
export const sign = (txt, bg, fg, w = 512, h = 128, font = 70) => cv(w, h, (x) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 7; x.strokeRect(10, 10, w - 20, h - 20);
  x.fillStyle = fg; x.font = `900 ${font}px DejaVu Sans`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3);
});

export function cshad(parent, x, y, z, sx, sz, op = 0.36) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('20,16,30', op)), transparent: true, depthWrite: false, fog: true
  }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.008, z); m.userData.ndSkip = true; m.renderOrder = 1;
  parent.add(m); return m;
}
export function sunBeam(parent, x, y, z, w, len, rx_, ry_, rz_, col = '#fff2d6', op = 0.14) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { col: { value: new THREE.Color(col) }, op: { value: op } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 col; uniform float op; varying vec2 vUv;
      void main(){ float ex = sin(vUv.x*3.14159); float ey = pow(1.-vUv.y, 1.35)*smoothstep(0.,.14,vUv.y);
        gl_FragColor = vec4(col, op*ex*ex*ey); }`
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
  m.position.set(x, y, z); m.rotation.set(rx_, ry_, rz_); m.userData.ndSkip = true; m.renderOrder = 3;
  parent.add(m); return m;
}
export function warmPool(parent, x, y, z, surfY, rad, col = '#ffcf86', intensity = 1.4, poolOp = 0.32) {
  const pl = new THREE.PointLight(col, intensity, rad * 4.5, 1.6); pl.position.set(x, y, z); parent.add(pl);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2.2, rad * 2.2), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('255,208,132', poolOp)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, surfY + 0.005, z); m.userData.ndSkip = true; m.renderOrder = 2;
  parent.add(m); return pl;
}
export function wallClock(parent, x, y, z, r = 0.24, rimCol = '#b89658') {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const face = cv(256, 256, (c) => {
    c.fillStyle = '#f8f5ec'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
    c.strokeStyle = '#3c3530'; c.lineWidth = 6;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); c.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); c.stroke(); }
    c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 - 38, 128 - 42); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 22, 128 - 74); c.stroke();
    c.fillStyle = '#a84a3a'; c.beginPath(); c.arc(128, 128, 8, 0, 7); c.fill();
  });
  const body = cy(g, r, r, 0.06, rimCol, 0, 0, 0, 32); body.rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(r * 0.86, 32), BASIC(face), 0, 0, 0.033, g, { cast: false });
  return g;
}
export function makeFootball(parent) {
  const b = ball(parent, .19, '#f7f7fa', 0, .19, 0);
  for (const [a, q] of [[0, 0], [2, 1], [4, -1], [1, -.5]]) {
    const s = add(new THREE.CircleGeometry(.055, 5), C('#2a2532'), Math.sin(a) * .17, q * .09, Math.cos(a) * .17, b, { cast: false });
    s.lookAt(s.position.clone().multiplyScalar(2));
  }
  return b;
}
export const LT = (o) => Object.assign({
  az: 62, el: 46, sky: '#edf1fa', ground: '#9a9084', hemi: 1.42, sun: '#fff4e4', sunI: 1.75,
  fog: '#dce4ef', fogNear: 48, fogFar: 460, skyTop: '#6b93c9', skyHor: '#d6e2ef', sat: 0.96, vig: .18, ext: 9
}, o);

// ---------- sky, lights, cards & post-processing ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3.5;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('22,18,34', 0.56));
class Card {
  constructor() {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    this.c = c; this.g = c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.35 }, fogCol: { value: new THREE.Color() },
  sat: { value: 0.96 }, lift: { value: new THREE.Color(0.022, 0.021, 0.028) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.18 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .55, 1.15);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.010, .030, (ds - d)/d));
      if (!card && abs(ds-d)/d < .05) e = max(e, smoothstep(.86, .66, dot(n, ns)) * .65);
    }
    return e * (1. - smoothstep(90., 420., d)*.85);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.12,.11,.15), e * .46);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift*(1.-clamp(l,0.,1.)*.6);
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.0;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1.35 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.55); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

const tmpV = new THREE.Vector3();
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor);
  skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat;
}
function drawActors(list, cam_) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam_.position.x - a.x, cam_.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < 0.75) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.015, a.z); c.blob.scale.set(1.05 * s, 0.72 * s, 1); }
  });
}
const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

// ---------- Stage & Camera Choreography API ----------
export function poseSeq(t, seq, dur = 0.30) {
  let cur = seq[0][1];
  for (let j = 1; j < seq.length; j++) {
    const [ts, next] = seq[j];
    if (t < ts) break;
    if (t < ts + dur) return [cur, next, Math.round(ez((t - ts) / dur) * 20) / 20];
    cur = next;
  }
  return cur;
}
export const pulse = (t, tc, hw = 0.24) => { const u = Math.abs(t - tc) / hw; return u >= 1 ? 0 : Math.pow(Math.cos(u * Math.PI * 0.5), 2); };

let SET_MAP = {}, LIGHT_MAP = {}, actors = [], FX = 0, nA = 0, cam = null, dofv = null, set_ = '', camSegKey = '', flash = 0;
export const registerSets = (s, l) => { SET_MAP = s; LIGHT_MAP = l; };
export const getFX = () => FX;
export const setFlash = (v) => { flash = v; };
export const shake = (a) => { if (cam) cam.shk = a; };

export function act(set, base, o, x, z, s = 1, extra = {}, y = 0) {
  const t = FX / 30, id = nA++;
  const noBob = extra.freeze ? 0 : 1;
  const st = { ...base, ...o, blink: (!extra.freeze && ((FX + id * 13) % 71) < 4) ? 1 : 0 };
  if (st.step) st.step = Math.round(st.step * 12) / 12 % 1;
  if (st.nod) st.nod = Math.round(st.nod * 25) / 25;
  if (st.tilt) st.tilt = Math.round(st.tilt * 40) / 40;
  const bnc = extra.bounce || 0, sitY = st.sit ? -0.14 * s : 0;
  actors.push({
    key: JSON.stringify(st), draw: p => person(p.g, st),
    x: SET_MAP[set] + x, y: y + sitY + bnc + Math.sin(t * 3.0 + id) * .006 * noBob, z, s,
    roll: (extra.roll ?? 0) + Math.sin(t * 1.6 + id * 2) * .008 * noBob,
    blob: extra.lie ? false : true, ...extra
  });
}
export function view(set, a, b, k, fov, cinf = 6, focus, segTag = '') {
  const t = ez(k) * .78 + cl(k) * .22, p = [0, 1, 2, 3, 4, 5].map(i => mix(a[i], b[i], t));
  p[0] += SET_MAP[set]; p[3] += SET_MAP[set];
  cam = { pos: p.slice(0, 3), look: p.slice(3), fov: fov * (1 - .015 * cl(k)), shk: 0 };
  set_ = set; camSegKey = set + segTag;
  dofv = { focus: focus ?? Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]), cinf };
}
export function viewPath(set, keys, k, fov, cinf = 6, focus, segTag = '') {
  const kk = cl(k);
  for (let j = 0; j < keys.length - 1; j++) {
    const [k0, p0] = keys[j], [k1, p1] = keys[j + 1];
    if (kk <= k1 || j === keys.length - 2) return view(set, p0, p1, (kk - k0) / Math.max(1e-4, k1 - k0), fov, cinf, focus, segTag);
  }
}

export function boot(FR, stateFn, opts = {}) {
  const smoothWin = opts.smoothHalfWin ?? 4;
  const flashScenes = opts.flashScenes ?? null;
  let CAMS = null;
  function runState(f) {
    FX = f; actors = []; nA = 0; flash = 0;
    const [i, k, d, mth, , flag] = FR[Math.min(f, FR.length - 1)];
    stateFn(i, k, d, flag, mth || '');
    return i;
  }
  function buildCams() {
    const raw = [];
    for (let f = 0; f < FR.length; f++) {
      runState(f);
      raw.push({ v: [...cam.pos, ...cam.look, cam.fov, dofv.focus, dofv.cinf], seg: camSegKey, shk: cam.shk || 0 });
    }
    const seg = []; let n = 0;
    raw.forEach((r, f) => { if (f && r.seg !== raw[f - 1].seg) n++; seg.push(n); });
    const lo = seg.map(q => seg.indexOf(q)), hi = seg.map(q => seg.lastIndexOf(q));
    let cur = raw.map(r => r.v);
    const span = smoothWin * 2 + 1;
    for (let pass = 0; pass < 3; pass++) {
      cur = cur.map((_, f) => {
        const o = new Array(9).fill(0);
        for (let j = -smoothWin; j <= smoothWin; j++) { const v = cur[Math.max(lo[f], Math.min(hi[f], f + j))]; for (let c = 0; c < 9; c++) o[c] += v[c] / span; }
        return o;
      });
    }
    CAMS = cur.map((v, f) => ({ v, shk: raw[f].shk }));
  }
  window.renderFrame = (f) => {
    if (!CAMS) buildCams();
    const i = runState(f);
    const L = LIGHT_MAP[set_]; applyLight(L);
    const c = CAMS[Math.min(f, FR.length - 1)], v = c.v;
    cam = { pos: v.slice(0, 3), look: [v[3] + Math.sin(f * 2.7) * c.shk, v[4] + Math.cos(f * 3.9) * c.shk, v[5]], fov: v[6] };
    dofv = { focus: v[7], cinf: v[8] };
    if (flashScenes && !flashScenes.includes(i)) flash = 0;

    camera.position.set(...cam.pos); camera.up.set(0, 1, 0); camera.lookAt(...cam.look);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    placeSun({ ...L, shadowExt: L.ext }, new THREE.Vector3(...cam.look));
    drawActors(actors, camera); sky.position.copy(camera.position);

    renderer.setRenderTarget(rtColor); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, camera);
    const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
    swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
    swapForNd(false); scene.fog = fog; renderer.shadowMap.autoUpdate = true;

    inkU.px.value = 1.35; inkU.flash.value = Math.max(0, flash); inkU.vig.value = L.vig;
    inkU.gain.value.setScalar(1 + Math.min(0, flash));
    renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);

    dofU.focus.value = dofv.focus; dofU.cinf.value = dofv.cinf * 1.25; dofU.near.value = 1.35;
    renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
    return true;
  };
  window.FRAMES = FR.length; window.ready = true;
}
