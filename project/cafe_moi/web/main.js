import * as THREE from './three.module.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (a, b, t) => { const u = cl((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;

const O = '#241726';
const QS = new URLSearchParams(location.search);
const W = Number(QS.get('w')) || 1080;
const H = Number(QS.get('h')) || 1920;
const IS_WIDE = W > H;
for (const id of ['gl', 'o']) { const el_ = document.getElementById(id); if (el_) { el_.width = W; el_.height = H; } }

const R = new THREE.WebGLRenderer({
  canvas: document.getElementById('gl'),
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true
});
R.setSize(W, H, false);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#241a16');
const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);

// ---------- Old Cafe 3D Environment (from cafe6_muot.js: warm tan walls, oak wainscot, green lamps) ----------
const gd = new THREE.DataTexture(new Uint8Array([118, 118, 118, 255, 198, 198, 198, 255, 255, 255, 255, 255]), 3, 1);
gd.needsUpdate = true;
gd.minFilter = gd.magFilter = THREE.NearestFilter;
const M = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: gd });

const roomGrp = new THREE.Group();
const fgGrp = new THREE.Group(); // Pass 2: table + mug occluding legs & lower torso
scene.add(roomGrp);
scene.add(fgGrp);

function addTo(parent, g, m, x, y, z, ink = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  if (ink) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: O }));
    o.add(e);
  }
  return o;
}
const B = (w, h, d, c, x, y, z, i = true, p = roomGrp) => addTo(p, new THREE.BoxGeometry(w, h, d), M(c), x, y, z, i);

// Warm oak wooden floor planks (#8a6244 / #7c563a)
for (let i = 0; i < 18; i++) B(0.5, 0.1, 9, i % 2 ? '#8f6647' : '#7f583b', -4.25 + i * 0.5, -0.05, 0.8);

// Warm cream/sand back wall (#d9c3a1) + oak wainscoting (#7a5236) + trim (#5d3c27)
B(9, 5, 0.2, '#d9c3a1', 0, 2.5, -2.1);
B(9, 1.05, 0.04, '#7a5236', 0, 0.525, -1.98, false);
for (let i = -10; i <= 10; i++) B(0.36, 0.72, 0.02, '#69442b', i * 0.44, 0.48, -1.955, false);
B(9, 0.08, 0.10, '#5d3c27', 0, 1.06, -1.96);

// Side walls matching warm cafe palette
for (const sx of [-3.4, 3.4]) {
  B(0.2, 5, 9, '#ceb590', sx, 2.5, 1.0);
  B(0.24, 1.05, 9, '#7a5236', sx, 0.525, 1.0, false);
  B(0.26, 0.08, 9, '#5d3c27', sx, 1.06, 1.0, false);
}

// Warm glowing side window (#2f5d50 frame + #ffe9c4 glass)
B(0.08, 1.35, 1.15, '#2f5d50', -3.26, 2.15, -0.35);
addTo(roomGrp, new THREE.BoxGeometry(0.02, 1.16, 0.96), new THREE.MeshBasicMaterial({ color: '#ffe9c4' }), -3.22, 2.15, -0.35, false);
B(0.04, 1.16, 0.05, '#2f5d50', -3.20, 2.15, -0.35, false);
B(0.04, 0.05, 0.96, '#2f5d50', -3.20, 2.15, -0.35, false);

// Bar shelves + bottles + framed pictures + wall clock (from cafe6_muot.js)
B(1.6, 0.06, 0.28, '#5d3c27', -1.25, 1.85, -1.85);
B(1.6, 0.06, 0.28, '#5d3c27', -1.25, 2.38, -1.85);
['#3f6b55', '#8a3d33', '#c99a45', '#4a5c7c', '#3f6b55', '#c99a45'].forEach((c, i) => {
  const h = 0.24 + (i % 3) * 0.06;
  addTo(roomGrp, new THREE.CylinderGeometry(0.055, 0.07, h, 14), M(c), -1.82 + i * 0.22, 1.88 + h / 2, -1.85);
  addTo(roomGrp, new THREE.CylinderGeometry(0.055, 0.07, 0.26, 14), M(c), -1.72 + i * 0.20, 2.41 + 0.13, -1.85);
});
for (const [fx, fy] of [[0.62, 2.02], [1.62, 1.82]]) {
  B(0.60, 0.46, 0.05, '#4a3020', fx, fy, -1.96);
  B(0.48, 0.34, 0.02, '#e8dcc0', fx, fy, -1.93, false);
}
addTo(roomGrp, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 28), M('#5d3c27'), 1.55, 2.55, -1.96, true).rotation.x = Math.PI / 2;
addTo(roomGrp, new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24), new THREE.MeshBasicMaterial({ color: '#f5ebd6' }), 1.55, 2.55, -1.93, false).rotation.x = Math.PI / 2;

// Potted plants in background corners
for (const [px, pz] of [[-2.4, -1.45], [2.4, -1.45]]) {
  addTo(roomGrp, new THREE.CylinderGeometry(0.18, 0.13, 0.32, 16), M('#a85a42'), px, 0.16, pz);
  for (let i = 0; i < 8; i++) {
    addTo(roomGrp, new THREE.SphereGeometry(0.13, 8, 6), M(i % 2 ? '#568a52' : '#3f6b45'),
      px + Math.sin(i * 2.4) * 0.15, 0.44 + i * 0.05, pz + Math.cos(i * 2.4) * 0.12, false);
  }
}

// Forest-green hanging lamps (#2f5d50) with warm cream bulbs (#ffe9b0)
const LAMPS = [[-0.62, 1.88, -0.55], [0.68, 1.88, -0.55]];
for (const [lx, ly, lz] of LAMPS) {
  B(0.014, 1.4, 0.014, '#2b2220', lx, ly + 0.72, lz, false);
  addTo(roomGrp, new THREE.CylinderGeometry(0.08, 0.28, 0.22, 28), M('#2f5d50'), lx, ly + 0.07, lz, false);
  addTo(roomGrp, new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), lx, ly - 0.04, lz, false);
}

// Wooden Cafe Chairs (spaced comfortably beside table so standing/leaning never collides with tabletop)
const CHAIR_DATA = [
  { x: -0.72, z: 0.18, yaw: 1.05 },
  { x: 0.70, z: 0.14, yaw: -1.05 }
];
const chairs = CHAIR_DATA.map((cd) => {
  const c = new THREE.Group();
  c.position.set(cd.x, 0, cd.z);
  c.rotation.y = cd.yaw;
  roomGrp.add(c);
  const part = (w, h, d, col, x, y, z) => addTo(c, new THREE.BoxGeometry(w, h, d), M(col), x, y, z, true);
  part(0.46, 0.06, 0.40, '#8a5536', 0, 0.36, 0);
  for (const x of [-0.18, 0.18]) for (const z of [-0.15, 0.15]) part(0.048, 0.34, 0.048, '#4a2c1a', x, 0.17, z);
  for (const x of [-0.18, 0.18]) part(0.048, 0.56, 0.048, '#4a2c1a', x, 0.65, -0.18);
  part(0.46, 0.18, 0.05, '#6b4129', 0, 0.85, -0.18);
  part(0.38, 0.05, 0.04, '#6b4129', 0, 0.60, -0.18);
  return c;
});

// Round Cafe Table (#a8744a) + Coffee Mug (#f6f1e8) in Pass 2 (fgGrp)
const TABLE = { x: 0.0, y: 0.68, z: 0.28, r: 0.47 };
addTo(fgGrp, new THREE.CylinderGeometry(TABLE.r, TABLE.r, 0.055, 40), M('#a8744a'), TABLE.x, TABLE.y, TABLE.z, true);
addTo(fgGrp, new THREE.CylinderGeometry(0.055, 0.075, TABLE.y - 0.02, 20), M('#332c2c'), TABLE.x, (TABLE.y - 0.02) / 2, TABLE.z, true);
addTo(fgGrp, new THREE.CylinderGeometry(0.28, 0.32, 0.045, 28), M('#332c2c'), TABLE.x, 0.022, TABLE.z, true);

const mug = new THREE.Group();
mug.position.set(0.02, TABLE.y + 0.028, 0.02);
fgGrp.add(mug);
addTo(mug, new THREE.CylinderGeometry(0.065, 0.054, 0.10, 20), M('#f6f1e8'), 0, 0.05, 0, true);
addTo(mug, new THREE.CylinderGeometry(0.056, 0.056, 0.008, 16), M('#4a2a18'), 0, 0.098, 0, false);

// Soft ground contact shadows
function makeContactShadow(rx, rz, op = 0.45) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, `rgba(28, 16, 20, ${op})`);
  g.addColorStop(0.6, `rgba(32, 18, 22, ${op * 0.45})`);
  g.addColorStop(1, 'rgba(32, 18, 22, 0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  roomGrp.add(m);
  return m;
}
chairs.forEach(c => { const s = makeContactShadow(0.36, 0.34, 0.48); s.position.set(c.position.x, 0.015, c.position.z); });
const tShad = makeContactShadow(0.56, 0.54, 0.44);
tShad.position.set(TABLE.x, 0.015, TABLE.z);

// Warm daylight + lamp lighting matching old cafe
scene.add(new THREE.HemisphereLight('#ffe9cc', '#6d4c3d', 1.35));
const sun = new THREE.DirectionalLight('#ffd59c', 2.2);
sun.position.set(2.2, 4.2, 3.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 });
scene.add(sun);
const lampLight = new THREE.PointLight('#ffc27a', 3.0, 4.8);
lampLight.position.set(0.0, 1.78, -0.35);
scene.add(lampLight);

// Invisible 3D shadow casters
const hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function makeShadowRig() {
  const cyls = [...Array(7)].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), hid); m.castShadow = true; roomGrp.add(m); return m; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hid); ball.castShadow = true; roomGrp.add(ball);
  return { cyls, ball };
}
const shadowRigs = { kid: makeShadowRig(), man: makeShadowRig() };
function boneShadow(m, a, b, r) {
  const d = b.clone().sub(a);
  if (d.lengthSq() < 1e-6) return;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(r, d.length(), r);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
}

// ---------- Original Characters (CAST.KID & CAST.SCOUT) on Seated 3D IK Rig ----------
const CHAR_CFG = {
  kid: {
    scale: 0.96,
    chairIdx: 0,
    seatX: -0.68, seatZ: 0.20, yaw: 1.05,
    l1: 0.29, l2: 0.29, a1: 0.24, a2: 0.23,
    hipSitY: 0.435, torsoLen: 0.355, neckToHead: 0.295,
    headR: 0.260,
    skin: '#f4c6a0', hair: '#3b2214', beard: '#4a2c17', hairStyle: 'messi_current',
    shirt: 'argentina', shirtA: '#f7f9fc', shirtB: '#6cabdd',
    pants: '#1a1a26', shoes: '#f0be3d',
    glasses: false, tie: false
  },
  man: {
    scale: 1.0,
    chairIdx: 1,
    seatX: 0.66, seatZ: 0.16, yaw: -1.05,
    l1: 0.30, l2: 0.30, a1: 0.245, a2: 0.235,
    hipSitY: 0.44, torsoLen: 0.37, neckToHead: 0.305,
    headR: 0.265,
    skin: '#f5c9a0', hair: '#2b2430', hairStyle: 'buzz',
    shirt: 'suit', shirtA: '#434d6b', shirtB: '#f4f1ea',
    pants: '#323a52', shoes: '#2a2230',
    glasses: true, tie: true
  }
};

for (const C of Object.values(CHAR_CFG)) {
  const fw = V(Math.sin(C.yaw), 0, Math.cos(C.yaw));
  const sd = V(Math.cos(C.yaw), 0, -Math.sin(C.yaw));
  C.feet = [0, 1].map(s => {
    const k = s ? 1 : -1;
    return V(C.seatX, 0.040, C.seatZ)
      .addScaledVector(fw, 0.31 * C.scale)
      .addScaledVector(sd, k * 0.105 * C.scale);
  });
}

function ik(a, c, l1, l2, pole) {
  const d = c.clone().sub(a);
  let n = Math.max(0.001, d.length());
  const u = d.clone().normalize();
  n = Math.min(n, l1 + l2 - 0.001);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return [a.clone().addScaledVector(u, x).addScaledVector(p, h), a.clone().addScaledVector(u, n)];
}

function poseChar(id, t) {
  const C = CHAR_CFG[id];
  const yaw = C.yaw;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  const hip = V(C.seatX, C.hipSitY + Math.sin(t * 2.2) * 0.002, C.seatZ);
  const lean = id === 'man' ? 0.14 : 0.10;
  const up = V(0, 1, 0).multiplyScalar(Math.cos(lean)).addScaledVector(fw, Math.sin(lean));
  const chest = hip.clone().addScaledVector(up, C.torsoLen);
  const head = chest.clone().addScaledVector(up, C.neckToHead);
  const hyaw = id === 'kid' ? yaw - 0.25 : yaw + 0.22;

  const legs = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const h = hip.clone().addScaledVector(sd, k * 0.095 * C.scale).addScaledVector(fw, 0.05);
    const [knee, end] = ik(h, C.feet[s], C.l1, C.l2, fw);
    legs.push([h, knee, end]);
  }

  const TABLE_TOP = TABLE.y + 0.028;
  const arms = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.162 * C.scale).add(V(0, -0.028 * C.scale, 0));
    // Keep each hand strictly on its OWN side k (sd * k) so left & right arms NEVER cross!
    let handTarget;
    if (id === 'man') {
      // Man rests elbows comfortably wide on table edge, hands relaxed on his side of the table
      handTarget = V(C.seatX, TABLE_TOP + 0.024, C.seatZ)
        .addScaledVector(fw, 0.43 * C.scale)
        .addScaledVector(sd, k * 0.11 * C.scale);
    } else {
      // Messi rests elbows/forearms naturally on table flanking his side of the napkin
      handTarget = V(C.seatX, TABLE_TOP + 0.024, C.seatZ)
        .addScaledVector(fw, 0.44 * C.scale)
        .addScaledVector(sd, k * 0.11 * C.scale);
    }
    // Pole points OUTWARD (sd * k) so elbows flare naturally to the sides and rest ON the table, never drooping below it!
    const poleArm = sd.clone().multiplyScalar(k * 0.8).add(V(0, -0.35, 0)).addScaledVector(fw, -0.2);
    const [elPt, hdPt] = ik(sh, handTarget, C.a1, C.a2, poleArm);
    // Prevent elbow from ever sinking through the tabletop surface
    if (Math.hypot(elPt.x - TABLE.x, elPt.z - TABLE.z) < TABLE.r + 0.08) {
      elPt.y = Math.max(elPt.y, TABLE_TOP + 0.022);
    }
    arms.push([sh, elPt, hdPt]);
  }

  return { id, cfg: C, hip, chest, head, yaw, hyaw, fw, sd, legs, arms, plantedFeet: C.feet, stretch: 0 };
}

// ---------- 2.5D Canvas Drawing (Original CAST.KID & CAST.SCOUT Look on 3D Seated Rig) ----------
const out = document.getElementById('o');
const g = out.getContext('2d');

const proj = (p) => {
  const q = p.clone().project(cam);
  const d = Math.max(0.2, p.distanceTo(cam.position));
  return {
    x: (q.x + 1) * W / 2,
    y: (1 - q.y) * H / 2,
    s: (H / 2) / Math.tan(cam.fov * Math.PI / 360) / d,
    d
  };
};

function tube(pts, w, col) {
  g.lineCap = g.lineJoin = 'round';
  for (const [c, ww] of [[O, w + 12], [col, w]]) {
    g.strokeStyle = c;
    g.lineWidth = ww;
    const [a, m, b] = pts;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo(m.x * 1.8 - (a.x + b.x) * 0.4, m.y * 1.8 - (a.y + b.y) * 0.4, b.x, b.y);
    g.stroke();
  }
}

function el(x, y, rx, ry, f, w = 7, r = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, Math.PI * 2);
  g.fillStyle = f;
  g.fill();
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = O;
    g.stroke();
  }
}

function drawLegsAndPelvis(J) {
  // Seamless pants/shorts join: draw all outlines first, then fill pelvis + thighs smoothly with NO bubble-butt seam!
  const C = J.cfg;
  const h = proj(J.hip);
  const hs = h.s * C.scale;
  const legsProj = J.legs.map(l => l.map(proj));

  // 1. Draw shoes first (far-to-near)
  J.legs.forEach((l, idx) => {
    const p = legsProj[idx], s = p[2].s;
    const toe = proj(l[2].clone().addScaledVector(J.fw, 0.075 * C.scale));
    el(
      (p[2].x + toe.x) / 2,
      (p[2].y + toe.y) / 2 + 0.008 * s,
      Math.hypot(toe.x - p[2].x, toe.y - p[2].y) / 2 + 0.062 * C.scale * s,
      0.044 * C.scale * s,
      C.shoes,
      7,
      Math.atan2(toe.y - p[2].y, Math.abs(toe.x - p[2].x) + 1) * 0.4
    );
  });

  // 2. Outer dark ink strokes for pelvis + both legs
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.ellipse(h.x, h.y + 0.01 * hs, 0.105 * hs, 0.065 * hs, 0, 0, Math.PI * 2);
  g.fillStyle = O;
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = O;
  g.stroke();

  legsProj.forEach((p) => {
    const w = 0.080 * C.scale * p[2].s;
    g.strokeStyle = O;
    g.lineWidth = w + 12;
    const [a, m, b] = p;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo(m.x * 1.8 - (a.x + b.x) * 0.4, m.y * 1.8 - (a.y + b.y) * 0.4, b.x, b.y);
    g.stroke();
  });

  // 3. Seamless pants fill (pelvis + far leg + near leg with subtle crease between legs, NO round ball outline!)
  g.beginPath();
  g.ellipse(h.x, h.y + 0.01 * hs, 0.105 * hs, 0.065 * hs, 0, 0, Math.PI * 2);
  g.fillStyle = C.pants;
  g.fill();

  // Sort legs far-to-near so near thigh overlaps far thigh naturally
  const order = [0, 1].sort((i, j) => legsProj[j][1].d - legsProj[i][1].d);
  order.forEach((idx, rank) => {
    const p = legsProj[idx];
    const w = 0.080 * C.scale * p[2].s;
    const [a, m, b] = p;
    const cx = m.x * 1.8 - (a.x + b.x) * 0.4, cy = m.y * 1.8 - (a.y + b.y) * 0.4;
    if (rank === 1) {
      // Subtle ink separation along lower thigh/knee of near leg (starts past hip so pelvis stays seamless!)
      const midX = mix(a.x, cx, 0.45), midY = mix(a.y, cy, 0.45);
      g.strokeStyle = O;
      g.lineWidth = w + 11;
      g.beginPath();
      g.moveTo(midX, midY);
      g.quadraticCurveTo(cx, cy, b.x, b.y);
      g.stroke();
    }
    g.strokeStyle = C.pants;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo(cx, cy, b.x, b.y);
    g.stroke();
  });
}

function splitQuadBezier(a, ctrl, b, t) {
  const p01 = { x: mix(a.x, ctrl.x, t), y: mix(a.y, ctrl.y, t) };
  const p12 = { x: mix(ctrl.x, b.x, t), y: mix(ctrl.y, b.y, t) };
  const mid = { x: mix(p01.x, p12.x, t), y: mix(p01.y, p12.y, t) };
  return { first: [a, p01, mid], second: [mid, p12, b], mid };
}

function strokeQuad(pts3, width, color, cap = 'round') {
  g.lineCap = cap;
  g.lineJoin = 'round';
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(pts3[0].x, pts3[0].y);
  g.quadraticCurveTo(pts3[1].x, pts3[1].y, pts3[2].x, pts3[2].y);
  g.stroke();
}

function torsoSilhouettePath(J) {
  const C = J.cfg;
  const c = proj(J.chest), h = proj(J.hip), s = c.s * C.scale;
  const dx = c.x - h.x, dy = c.y - h.y, n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n, px = -uy, py = ux;
  const P = (u, v) => [h.x + ux * u * n + px * v * s, h.y + uy * u * n + py * v * s];
  g.beginPath();
  g.moveTo(...P(0.04, -0.155));
  g.quadraticCurveTo(...P(0.5, -0.20), ...P(0.95, -0.165));
  g.quadraticCurveTo(...P(1.18, 0), ...P(0.95, 0.165));
  g.quadraticCurveTo(...P(0.5, 0.20), ...P(0.04, 0.155));
  g.quadraticCurveTo(...P(-0.04, 0), ...P(0.04, -0.155));
  g.closePath();
  return { P, s };
}

function drawHandClean(x, y, s, skinCol, forearmAngle, inwardSign, withThumb) {
  // Sleek cartoon mitt aligned with forearm angle + subtle thumb tucked on inner side (no dimple crack in middle!)
  const rx = 0.046 * s, ry = 0.033 * s;
  const thAngle = forearmAngle + inwardSign * 0.65;
  const tx = x - Math.cos(forearmAngle) * rx * 0.18 + Math.cos(thAngle) * ry * 0.78;
  const ty = y - Math.sin(forearmAngle) * rx * 0.18 + Math.sin(thAngle) * ry * 0.78;
  const trx = 0.022 * s, try_ = 0.014 * s;

  // Combined outer ink outline
  g.strokeStyle = O;
  g.lineWidth = 11.5;
  if (withThumb) { g.beginPath(); g.ellipse(tx, ty, trx, try_, thAngle, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.ellipse(x, y, rx, ry, forearmAngle, 0, Math.PI * 2); g.stroke();

  // Smooth skin fill
  g.fillStyle = skinCol;
  if (withThumb) { g.beginPath(); g.ellipse(tx, ty, trx, try_, thAngle, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(x, y, rx, ry, forearmAngle, 0, Math.PI * 2); g.fill();
}

function drawArm(a, J, sideIdx, withThumb = true) {
  const p = a.map(proj);
  const s = p[2].s;
  const C = J.cfg;
  const wArm = 0.066 * C.scale * s;
  const [p0, pm, p2] = p;
  const ctrl = { x: pm.x * 1.8 - (p0.x + p2.x) * 0.4, y: pm.y * 1.8 - (p0.y + p2.y) * 0.4 };

  // If this shoulder is on the FAR side of the chest from the camera, clip out the torso silhouette
  // so the far shoulder tucks naturally BEHIND the body while the forearm & hand still rest ON TOP of the table!
  const isFarArm = p0.d > proj(J.chest).d + 0.02;
  g.save();
  if (isFarArm) {
    torsoSilhouettePath(J);
    g.rect(0, 0, W, H);
    g.clip('evenodd');
  }

  if (C.shirt === 'argentina') {
    // Split the EXACT arm Bezier at t=0.44 so the short sleeve curves 100% smoothly along the upper arm!
    const spSleeve = splitQuadBezier(p0, ctrl, p2, 0.44);
    const spCuff = splitQuadBezier(spSleeve.first[0], spSleeve.first[1], spSleeve.first[2], 0.78);

    // 1. Bare skin forearm (from t=0.40 to wrist)
    const spSkin = splitQuadBezier(p0, ctrl, p2, 0.38);
    strokeQuad(spSkin.second, wArm * 0.82 + 11.5, O, 'round');
    strokeQuad(spSkin.second, wArm * 0.82, C.skin, 'round');

    // 2. Curved white short sleeve (from shoulder to t=0.44, flat cuff at hem!)
    const wSl = wArm * 1.06;
    // Shoulder cap (rounded) + flat cuff hem
    g.beginPath(); g.arc(p0.x, p0.y, (wSl + 11.5) / 2, 0, Math.PI * 2); g.fillStyle = O; g.fill();
    strokeQuad(spSleeve.first, wSl + 11.5, O, 'butt');
    g.beginPath(); g.arc(p0.x, p0.y, wSl / 2, 0, Math.PI * 2); g.fillStyle = '#f7f9fc'; g.fill();
    strokeQuad(spCuff.first, wSl, '#f7f9fc', 'butt');

    // 3. Crisp flat sky-blue cuff band at sleeve end
    strokeQuad(spCuff.second, wSl + 2, O, 'butt');
    strokeQuad(spCuff.second, wSl, C.shirtB, 'butt');
  } else {
    const sleeveCol = C.shirt === 'newells' ? (sideIdx === 0 ? C.shirtA : C.shirtB) : C.shirtA;
    // Full suit sleeve + crisp white shirt cuff ring at wrist for Scout!
    strokeQuad([p0, ctrl, p2], wArm + 11.5, O, 'round');
    strokeQuad([p0, ctrl, p2], wArm, sleeveCol, 'round');
    if (C.shirt === 'suit') {
      const spWrist = splitQuadBezier(p0, ctrl, p2, 0.88);
      strokeQuad(spWrist.second, wArm * 0.88 + 8, O, 'butt');
      strokeQuad(spWrist.second, wArm * 0.88, '#f4f1ea', 'butt');
    }
  }

  // Hand aligned smoothly with forearm tangent at wrist
  const wristAngle = Math.atan2(p2.y - ctrl.y, p2.x - ctrl.x);
  const chestScreen = proj(J.chest);
  const inwardSign = (chestScreen.y - p2.y) >= 0 ? -1 : 1;
  drawHandClean(p2.x, p2.y, C.scale * s, C.skin, wristAngle, inwardSign, withThumb);

  g.restore();
}

function drawTorso(J) {
  const C = J.cfg;
  const { P, s } = torsoSilhouettePath(J);
  const path = () => torsoSilhouettePath(J);

  path();
  g.fillStyle = C.shirtA;
  g.fill();

  g.save();
  path();
  g.clip();

  const relYaw = normAng(J.yaw - Math.atan2(cam.position.x - J.hip.x, cam.position.z - J.hip.z));
  const wrap = (a, u0, u1, w, col) => {
    const th = normAng(a + relYaw), z = Math.cos(th);
    if (z < -0.15) return;
    const v = Math.sin(th) * 0.165, ww = w * Math.max(0.15, z);
    g.beginPath();
    g.moveTo(...P(u0, v - ww)); g.lineTo(...P(u1, v - ww));
    g.lineTo(...P(u1, v + ww)); g.lineTo(...P(u0, v + ww));
    g.closePath();
    g.fillStyle = col;
    g.fill();
  };

  // True 360-degree cylinder band projection (zero pop at silhouette edges!)
  const wrapBand360 = (aCenter, halfAng, u0, u1, col) => {
    const cAng = normAng(aCenter + relYaw);
    const lo = Math.max(-Math.PI * 0.5, cAng - halfAng);
    const hi = Math.min(Math.PI * 0.5, cAng + halfAng);
    if (hi <= lo + 0.002) return;
    const v0 = Math.sin(lo) * 0.168, v1 = Math.sin(hi) * 0.168;
    g.beginPath();
    g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v0));
    g.lineTo(...P(u1, v1)); g.lineTo(...P(u0, v1));
    g.closePath();
    g.fillStyle = col;
    g.fill();
  };

  // Wrapped kit number ("10") foreshortening smoothly around front (a=0) and back (a=PI) of cylinder
  const drawCylNumber = (aCenter, uPos, numStr, fontScale) => {
    const th = normAng(aCenter + relYaw);
    const z = Math.cos(th);
    if (z <= 0.16) return;
    const v = Math.sin(th) * 0.155;
    const [nx, ny] = P(uPos, v);
    const [topX, topY] = P(uPos + 0.1, v);
    const torsoAng = Math.atan2(topX - nx, ny - topY); // upright angle of spine on screen
    g.save();
    g.translate(nx, ny);
    g.rotate(torsoAng);
    g.scale(z, 1);
    g.font = `900 ${Math.round(fontScale * s)}px "DejaVu Sans", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(3, 0.018 * s);
    g.strokeStyle = '#ffffff';
    g.strokeText(numStr, 0, 0);
    g.fillStyle = '#18243d';
    g.fillText(numStr, 0, 0);
    g.restore();
  };

  if (C.shirt === 'argentina') {
    // 8 sky-blue vertical stripes all around the 360-deg cylinder + V-collar + front/back #10!
    for (let k = -4; k <= 3; k++) {
      wrapBand360(k * (Math.PI / 3.0), 0.21, -0.1, 1.2, C.shirtB);
    }
    wrapBand360(0, 0.42, 0.92, 1.15, '#18243d'); // front navy collar
    wrapBand360(Math.PI, 0.55, 0.94, 1.15, '#18243d'); // back navy collar
    drawCylNumber(0, 0.64, '10', 0.095);
    drawCylNumber(Math.PI, 0.56, '10', 0.155);
  } else if (C.shirt === 'newells') {
    // 50/50 Red & Black Newell's jersey wrapping cleanly around cylinder
    wrap(1.25, -0.1, 1.2, 0.16, C.shirtB);
    wrap(0.75, -0.1, 1.2, 0.10, C.shirtB);
    wrap(0, 0.92, 1.15, 0.048, '#ffffff');
  } else {
    // Scout's suit (#434d6b) + white shirt V + red tie (#b83b2e)
    wrap(0, 0.22, 1.15, 0.070, '#f4f1ea');
    wrap(0, 0.18, 1.05, 0.024, '#b83b2e');
    wrap(-0.09, 0.50, 1.15, 0.022, '#2d354d');
    wrap(0.09, 0.50, 1.15, 0.022, '#2d354d');
  }

  g.fillStyle = 'rgba(26, 16, 42, 0.20)';
  g.beginPath();
  g.moveTo(...P(-0.3, -0.04)); g.lineTo(...P(1.3, -0.07));
  g.lineTo(...P(1.3, -0.32)); g.lineTo(...P(-0.3, -0.32));
  g.fill();
  g.restore();

  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,250,235,0.68)';
  g.lineWidth = 0.020 * s;
  g.beginPath();
  g.moveTo(...P(0.42, 0.135));
  g.quadraticCurveTo(...P(0.7, 0.145), ...P(0.88, 0.115));
  g.stroke();

  path();
  g.lineWidth = 8;
  g.strokeStyle = O;
  g.stroke();
}

function normAng(a) {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

function drawHead(J, face) {
  const C = J.cfg;
  const c = proj(J.head), s = c.s, r = C.headR * s;
  const camYaw = Math.atan2(cam.position.x - J.head.x, cam.position.z - J.head.z);
  const relYaw = normAng(J.hyaw - camYaw);
  const tilt = (proj(J.head).x - proj(J.chest).x) / r * 0.35 + (face.tiltExtra || 0);
  const pop = face.pop || 1;
  const stretch = J.stretch || 0;

  // Spherical projection helpers: alpha=0 is nose/center of face, +-PI/2 are ears, +-PI is back of skull
  const sph = (a, rad = r * 0.90) => {
    const th = normAng(a + relYaw);
    return [Math.sin(th) * rad, Math.cos(th), th];
  };

  g.save();
  g.translate(c.x, c.y);
  g.rotate(tilt);
  g.scale((1 - stretch * 0.65) / pop, (1 + stretch * 0.9) * pop);

  // 1. Back/limb ears drawn BEHIND head circle (when ear is near/behind silhouette)
  const earAngles = [-1.48, 1.48];
  for (const ea of earAngles) {
    const [ex, ez] = sph(ea, r * 0.98);
    if (ez <= 0.22) {
      el(ex, r * 0.06, r * 0.16, r * 0.22, C.skin, 6.5);
    }
  }

  // 2. Head base circle (warm peach skin)
  el(0, 0, r, r * 1.02, C.skin, 0);

  // 3. Clipped interior layers: Beard (360-deg safe front hemisphere!), Hair (wraps to nape!), Shading!
  g.save();
  g.beginPath();
  g.ellipse(0, 0, r, r * 1.02, 0, 0, Math.PI * 2);
  g.clip();

  // --- Beard (360-deg safe interval intersection with [-PI/2, +PI/2], zero back-of-head wrap glitch!) ---
  if (C.beard) {
    const thLo = Math.max(-Math.PI * 0.5, relYaw - 1.32);
    const thHi = Math.min(Math.PI * 0.5, relYaw + 1.32);
    if (thHi > thLo + 0.01) {
      const N = 24;
      const beardTopY = (a) => {
        const aa = Math.abs(a);
        if (aa < 0.34) return r * (0.28 + 0.08 * (aa / 0.34));
        if (aa < 1.12) {
          const u = (aa - 0.34) / (1.12 - 0.34);
          return r * (0.36 - 0.26 * u * u);
        }
        return r * 0.08;
      };
      g.beginPath();
      for (let i = 0; i <= N; i++) {
        const th = mix(thLo, thHi, i / N);
        const a = th - relYaw;
        const x = Math.sin(th) * r * 1.01;
        const y = beardTopY(a);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      const xR = Math.sin(thHi) * r * 1.01;
      const xL = Math.sin(thLo) * r * 1.01;
      const xMid = Math.sin(cl(relYaw, thLo, thHi)) * r * 0.6;
      g.lineTo(xR, r * 0.62);
      g.quadraticCurveTo(xR, r * 1.08, xMid, r * 1.08);
      g.quadraticCurveTo(xL, r * 1.08, xL, r * 0.62);
      g.closePath();

      // Cut out skin window around mouth & soul-patch centered at alpha = 0!
      const [mx0, mz0] = sph(0, r * 0.88);
      if (mz0 > 0.05) {
        const mOpen = (face.mouth === 'cheer' || face.mouth === 'surprise' || face.mouth === 'D') ? 1.25 : 1.0;
        const mw = r * 0.22 * Math.max(0.28, mz0);
        const mh = r * 0.135 * mOpen;
        const my = r * 0.50;
        g.moveTo(mx0 - mw, my - mh * 0.65);
        g.quadraticCurveTo(mx0, my - mh * 0.95, mx0 + mw, my - mh * 0.65);
        g.quadraticCurveTo(mx0 + mw * 1.05, my + mh * 1.05, mx0 + mw * 0.32, my + mh * 1.15);
        g.quadraticCurveTo(mx0, my + mh * 0.48, mx0 - mw * 0.32, my + mh * 1.15);
        g.quadraticCurveTo(mx0 - mw * 1.05, my + mh * 1.05, mx0 - mw, my - mh * 0.65);
      }

      g.fillStyle = C.beard;
      g.fill('evenodd');
      g.lineWidth = 5.5;
      g.strokeStyle = O;
      g.stroke();
    }
  }

  // --- Hair (spherical hairline wrapping cleanly from forehead around temples down to back nape!) ---
  if (C.hairStyle === 'messi_current') {
    const hairLineY = (a) => {
      const aa = Math.abs(a);
      if (aa < 0.95) {
        // Forehead hairline with subtle swept wave
        return r * (-0.54 + 0.05 * Math.sin(a * 2.4 + 0.5));
      } else if (aa < 1.55) {
        // High fade curving smoothly above the ear
        const u = (aa - 0.95) / 0.60;
        return r * mix(-0.50, -0.18, u * u);
      } else {
        // Back of head tapering neatly down toward the nape!
        const u = cl((aa - 1.55) / (Math.PI - 1.55));
        return r * mix(-0.18, 0.30, Math.sin(u * Math.PI * 0.5));
      }
    };
    g.beginPath();
    g.moveTo(-r * 1.05, -r * 1.12);
    for (let i = 0; i <= 32; i++) {
      const th = mix(-Math.PI * 0.5, Math.PI * 0.5, i / 32);
      const a = normAng(th - relYaw);
      g.lineTo(Math.sin(th) * r * 1.05, hairLineY(a));
    }
    g.lineTo(r * 1.05, -r * 1.12);
    g.closePath();
    g.fillStyle = C.hair;
    g.fill();
    g.lineWidth = 6.5;
    g.strokeStyle = O;
    g.stroke();
  }

  // --- Volumetric shading crescent + warm rim light from lamp ---
  g.beginPath();
  g.rect(-2 * r, -2 * r, 4 * r, 4 * r);
  const L = proj(lampLight.position), dx = L.x - c.x, dy = L.y - c.y, n = Math.hypot(dx, dy) || 1;
  g.ellipse(dx / n * r * 0.24, dy / n * r * 0.24, r * 1.02, r * 1.04, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(75, 32, 48, 0.17)';
  g.fill('evenodd');

  g.beginPath();
  g.ellipse(0, 0, r * 0.93, r * 0.95, 0, -Math.PI * 0.25, Math.PI * 0.35);
  g.strokeStyle = 'rgba(255, 253, 242, 0.72)';
  g.lineWidth = 5;
  g.stroke();

  g.restore(); // end head interior clip

  // Outer head ink outline
  el(0, 0, r, r * 1.02, 'transparent', 8);

  // 4. Eyes, Brows, Glasses, Nose, Mouth (spherical projection)
  const fx = (a) => { const [x, z] = sph(a, r * 0.88); return [x, z]; };

  for (const k of [-1, 1]) {
    const [x, z] = fx(k * 0.36);
    if (z < 0.10) continue;
    const sx = Math.max(0.26, z), y = r * 0.05;
    const blink = face.blink || 0;
    const eyeOpen = face.eye * (1 - blink);

    if (face.happyArc && blink < 0.5) {
      // Joyful arched crescent eye!
      g.lineWidth = 6.5;
      g.lineCap = 'round';
      g.strokeStyle = O;
      g.beginPath();
      g.moveTo(x - r * 0.11 * sx, y + r * 0.03);
      g.quadraticCurveTo(x, y - r * 0.11, x + r * 0.11 * sx, y + r * 0.03);
      g.stroke();
    } else if (eyeOpen < 0.22) {
      // Closed blink arc (hides 1-frame expression cut!)
      g.lineWidth = 6.5;
      g.lineCap = 'round';
      g.strokeStyle = O;
      g.beginPath();
      g.moveTo(x - r * 0.115 * sx, y + r * 0.01);
      g.quadraticCurveTo(x, y + r * 0.06, x + r * 0.115 * sx, y + r * 0.01);
      g.stroke();
    } else if (face.wide) {
      // Surprised wide eye with white sclera ring!
      el(x, y, r * 0.135 * sx, r * 0.165 * Math.min(1.2, eyeOpen), '#ffffff', 5.5);
      el(x + face.lookX * r * 0.04, y + face.lookY * r * 0.03, r * 0.068 * sx, r * 0.088, O, 0);
      el(x + face.lookX * r * 0.04 + r * 0.022 * sx, y + face.lookY * r * 0.03 - r * 0.028, r * 0.024 * sx, r * 0.028, '#ffffff', 0);
    } else {
      // Signature cute solid dark oval eye + catchlight dot
      el(x + face.lookX * r * 0.045, y + face.lookY * r * 0.03, r * 0.095 * sx, r * 0.135 * eyeOpen, O, 0);
      el(x + face.lookX * r * 0.045 + r * 0.03 * sx, y + face.lookY * r * 0.03 - r * 0.04 * eyeOpen, r * 0.032 * sx, r * 0.038 * eyeOpen, '#f2f4fa', 0);
    }

    if (C.glasses) {
      g.beginPath();
      g.ellipse(x, y, r * 0.21 * sx, r * 0.21, 0, 0, Math.PI * 2);
      g.lineWidth = 5.5;
      g.strokeStyle = O;
      g.stroke();
    }

    // Independent left/right brow height & tilt (supports asymmetric cocked eyebrow!)
    const bLift = (k < 0 ? (face.browL ?? face.brow) : (face.browR ?? face.brow));
    const bAng = (k < 0 ? (face.angL ?? face.ang) : (face.angR ?? face.ang));
    const by = y - r * 0.28 - bLift * r * 0.095;
    g.lineWidth = r * 0.068;
    g.lineCap = 'round';
    g.strokeStyle = O;
    g.beginPath();
    g.moveTo(x - r * 0.13 * sx, by + k * bAng * r * 0.065);
    g.quadraticCurveTo(x, by - r * 0.03, x + r * 0.13 * sx, by - k * bAng * r * 0.065);
    g.stroke();
  }

  if (C.glasses) {
    const [bx, bz] = fx(0);
    if (bz > 0.15) {
      g.lineWidth = 5;
      g.strokeStyle = O;
      g.beginPath();
      g.moveTo(bx - r * 0.14 * bz, r * 0.04);
      g.lineTo(bx + r * 0.14 * bz, r * 0.04);
      g.stroke();
    }
  }

  // Cute minimal nose hint (protrudes gently in profile!)
  const [nx, nz] = sph(0, r * 0.92);
  if (nz > 0.05) {
    g.lineWidth = 5;
    g.strokeStyle = O;
    g.beginPath();
    g.arc(nx + Math.sin(relYaw) * r * 0.05, r * 0.21, r * 0.045, 0.2, Math.PI - 0.2);
    g.stroke();
  }

  // Rich Mouth Shapes & Lip-Sync Visemes (exact same alpha=0 projection as beard opening!)
  const [mx, mz] = fx(0);
  if (mz > 0.05) {
    const scX = Math.max(0.28, mz);
    const w = r * 0.165 * scX;
    const y = C.beard ? r * 0.49 : r * 0.44;
    const mType = face.mouth || 'line';
    g.lineCap = g.lineJoin = 'round';

    if (mType === 'smirk') {
      g.beginPath();
      g.moveTo(mx - w * 0.85, y + r * 0.015);
      g.quadraticCurveTo(mx + w * 0.1, y + r * 0.045, mx + w * 0.98, y - r * 0.045);
      g.lineWidth = 6.2; g.strokeStyle = O; g.stroke();
      g.beginPath();
      g.moveTo(mx + w * 0.88, y - r * 0.075);
      g.quadraticCurveTo(mx + w * 1.12, y - r * 0.045, mx + w * 1.02, y - r * 0.005);
      g.lineWidth = 4.2; g.stroke();
    } else if (mType === 'smile' || mType === 'cheer' || mType === 'D') {
      const openH = mType === 'cheer' ? r * 0.145 : (mType === 'D' ? r * 0.125 : r * 0.105);
      const mw = w * (mType === 'cheer' ? 1.12 : 1.0);
      const mPath = () => {
        g.beginPath();
        g.moveTo(mx - mw, y - r * 0.025);
        g.quadraticCurveTo(mx, y - r * 0.005, mx + mw, y - r * 0.025);
        g.quadraticCurveTo(mx, y + openH, mx - mw, y - r * 0.025);
        g.closePath();
      };
      mPath(); g.fillStyle = '#5a1b2d'; g.fill();
      g.save(); mPath(); g.clip();
      g.fillStyle = '#ffffff'; g.fillRect(mx - mw, y - r * 0.04, mw * 2, r * 0.052);
      g.fillStyle = '#d95b6d'; g.beginPath(); g.ellipse(mx, y + openH * 0.72, mw * 0.55, openH * 0.35, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      mPath(); g.lineWidth = 5.5; g.strokeStyle = O; g.stroke();
    } else if (mType === 'grit' || mType === 'B') {
      const mw = w * 0.96, mh = r * 0.046;
      const gPath = () => {
        g.beginPath();
        g.moveTo(mx - mw, y - mh * 0.6);
        g.quadraticCurveTo(mx, y - mh * 0.9, mx + mw, y - mh * 0.6);
        g.lineTo(mx + mw * 0.92, y + mh * 0.85);
        g.quadraticCurveTo(mx, y + mh * 1.1, mx - mw * 0.92, y + mh * 0.85);
        g.closePath();
      };
      gPath(); g.fillStyle = '#ffffff'; g.fill();
      if (mType === 'grit') {
        g.save(); gPath(); g.clip();
        g.strokeStyle = O; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(mx - mw, y + mh * 0.12); g.lineTo(mx + mw, y + mh * 0.12); g.stroke();
        for (const tx of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(mx + mw * tx, y - mh); g.lineTo(mx + mw * tx, y + mh * 1.2); g.stroke(); }
        g.restore();
      }
      gPath(); g.lineWidth = 5.5; g.strokeStyle = O; g.stroke();
    } else if (mType === 'surprise' || mType === 'F') {
      const rxM = mType === 'F' ? w * 0.48 : w * 0.62;
      const ryM = mType === 'F' ? r * 0.052 : r * 0.088;
      g.beginPath(); g.ellipse(mx, y + r * 0.015, rxM, ryM, 0, 0, Math.PI * 2);
      g.fillStyle = '#5a1b2d'; g.fill();
      if (mType === 'surprise') {
        g.save(); g.clip();
        g.fillStyle = '#d95b6d'; g.beginPath(); g.ellipse(mx, y + ryM * 0.85, rxM * 0.7, ryM * 0.45, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        g.beginPath(); g.ellipse(mx, y + r * 0.015, rxM, ryM, 0, 0, Math.PI * 2);
      }
      g.lineWidth = 5.8; g.strokeStyle = O; g.stroke();
    } else {
      const cu = (face.curve || 0.4) * r * 0.11;
      g.beginPath();
      g.moveTo(mx - w, y - cu * 0.4);
      g.quadraticCurveTo(mx, y + cu, mx + w, y - cu * 0.4);
      g.lineWidth = 6.2; g.strokeStyle = O; g.stroke();
    }
  }

  // 5. Hair crown volume / non-spherical styles (protruding quiff merged seamlessly, NO internal divider line!)
  const hx = Math.sin(relYaw) * r * 0.32;
  if (C.hairStyle === 'messi_current') {
    const qx = Math.sin(relYaw) * r * 0.35;
    // Fill seamless quiff silhouette over top of head
    g.beginPath();
    g.moveTo(-r * 0.74, -r * 0.74);
    g.bezierCurveTo(-r * 0.52, -r * 1.18, qx + r * 0.34, -r * 1.24, r * 0.76, -r * 0.72);
    g.quadraticCurveTo(qx, -r * 0.62, -r * 0.74, -r * 0.74);
    g.closePath();
    g.fillStyle = C.hair;
    g.fill();
    // Stroke ONLY the outer top arch (no black seam line across the middle of the hair!)
    g.beginPath();
    g.moveTo(-r * 0.74, -r * 0.74);
    g.bezierCurveTo(-r * 0.52, -r * 1.18, qx + r * 0.34, -r * 1.24, r * 0.76, -r * 0.72);
    g.lineWidth = 7.5;
    g.strokeStyle = O;
    g.stroke();
  } else {
    g.beginPath();
    if (C.hairStyle === 'kid_jagged') {
      g.moveTo(-r * 0.98, -r * 0.06);
      g.bezierCurveTo(-r * 1.06, -r * 1.24, r * 1.06, -r * 1.28, r * 0.98, -r * 0.06);
      g.bezierCurveTo(r * 0.80, -r * 0.46, r * 0.62 + hx * 0.5, -r * 0.54, r * 0.45 + hx * 0.7, -r * 0.58);
      g.lineTo(r * 0.34 + hx * 0.8, -r * 0.36);
      g.lineTo(r * 0.14 + hx * 0.9, -r * 0.58);
      g.lineTo(-r * 0.08 + hx * 0.9, -r * 0.37);
      g.lineTo(-r * 0.24 + hx * 0.8, -r * 0.59);
      g.bezierCurveTo(-r * 0.58, -r * 0.52, -r * 0.85, -r * 0.38, -r * 0.98, -r * 0.06);
    } else {
      g.moveTo(-r * 0.94, -r * 0.28);
      g.bezierCurveTo(-r * 0.88, -r * 1.20, r * 0.88, -r * 1.20, r * 0.94, -r * 0.28);
      g.quadraticCurveTo(0, -r * 0.76, -r * 0.94, -r * 0.28);
    }
    g.closePath();
    g.fillStyle = C.hair;
    g.fill();
    g.lineWidth = 7.5;
    g.strokeStyle = O;
    g.stroke();
  }

  // 6. Near-side ear drawn IN FRONT of head side in 3/4 & profile views (sits cleanly between back hair & sideburn!)
  for (const ea of earAngles) {
    const [ex, ez] = sph(ea, r * 0.88);
    if (ez > 0.22) {
      el(ex, r * 0.06, r * 0.13, r * 0.20, C.skin, 6);
      g.beginPath();
      g.arc(ex, r * 0.06, r * 0.06, -0.8, 1.4);
      g.lineWidth = 4;
      g.strokeStyle = O;
      g.stroke();
    }
  }

  g.restore();
}

function drawNapkinOnTable() {
  const p = [
    proj(V(-0.14, TABLE.y + 0.032, 0.22)),
    proj(V(0.12, TABLE.y + 0.032, 0.22)),
    proj(V(0.14, TABLE.y + 0.032, 0.40)),
    proj(V(-0.12, TABLE.y + 0.032, 0.40))
  ];
  g.beginPath();
  g.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 4; i++) g.lineTo(p[i].x, p[i].y);
  g.closePath();
  g.fillStyle = '#fbf8ee';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = O;
  g.stroke();
}

function drawAtmosphere(t) {
  g.save();
  g.globalCompositeOperation = 'screen';
  const glowAt = (p, rx, ry, c) => {
    if (rx <= 1 || ry <= 1) return;
    g.save();
    g.translate(p.x, p.y);
    g.scale(rx, ry);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, c);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  for (const [lx, ly, lz] of LAMPS) {
    const L = proj(V(lx, ly - 0.08, lz + 0.15));
    glowAt(L, L.s * 0.65, L.s * 0.65, 'rgba(255,194,122,0.32)');
    glowAt(L, L.s * 0.15, L.s * 0.15, 'rgba(255,244,210,0.85)');
  }
  // Warm window sunbeam
  const a = proj(V(-3.2, 2.7, -0.9)), b = proj(V(-3.2, 2.7, 0.2)), c = proj(V(-0.2, 0, 0.8)), d = proj(V(-0.8, 0, -0.6));
  const q = g.createLinearGradient(a.x, a.y, c.x, c.y);
  q.addColorStop(0, 'rgba(255,224,172,0.22)');
  q.addColorStop(1, 'rgba(255,224,172,0)');
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y);
  g.fill();
  g.restore();

  const vRad0 = Math.min(W, H) * 0.56;
  const vRad1 = Math.max(W, H) * 0.72;
  const v = g.createRadialGradient(W / 2, H / 2, vRad0, W / 2, H / 2, vRad1);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(36, 18, 28, 0.34)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

// ---------- Two-Pass Layered Renderer ----------
function renderWithCamera(camPos, lookTarget, fov, t = 0.8) {
  cam.fov = fov;
  cam.updateProjectionMatrix();
  cam.position.copy(camPos);
  cam.lookAt(lookTarget);
  cam.updateMatrixWorld();

  const Jkid = poseChar('kid', t);
  const Jman = poseChar('man', t);
  for (const J of [Jkid, Jman]) {
    const sr = shadowRigs[J.id];
    let i = 0;
    for (const l of J.legs) { boneShadow(sr.cyls[i++], l[0], l[1], 0.05); boneShadow(sr.cyls[i++], l[1], l[2], 0.045); }
    for (const a of J.arms) { boneShadow(sr.cyls[i++], a[0], a[2], 0.04); }
    boneShadow(sr.cyls[i++], J.hip, J.chest, 0.14);
    sr.ball.position.copy(J.head);
  }

  scene.background = new THREE.Color('#241a16');
  roomGrp.visible = true;
  fgGrp.visible = false;
  R.setClearColor(0x241a16, 1);
  R.clear();
  R.render(scene, cam);
  g.drawImage(R.domElement, 0, 0);

  const chars = [
    { J: Jkid, face: { brow: 0.1, ang: 0.0, eye: 1.0, lookX: 0.15, lookY: 0.35, curve: 0.4 }, d: proj(Jkid.chest).d },
    { J: Jman, face: { brow: 0.25, ang: -0.05, eye: 1.0, lookX: -0.25, lookY: 0.15, curve: 0.85 }, d: proj(Jman.chest).d }
  ].sort((a, b) => b.d - a.d);

  for (const ch of chars) {
    drawLegsAndPelvis(ch.J);
    drawTorso(ch.J);
  }

  scene.background = null;
  roomGrp.visible = false;
  fgGrp.visible = true;
  R.setClearColor(0x000000, 0);
  R.clear();
  R.render(scene, cam);
  g.drawImage(R.domElement, 0, 0);

  drawNapkinOnTable();
  for (const ch of chars) {
    // Sort arms far-to-near so near arm cleanly overlaps far arm!
    const armOrder = [0, 1].sort((i, j) => proj(ch.J.arms[j][1]).d - proj(ch.J.arms[i][1]).d);
    for (const idx of armOrder) drawArm(ch.J.arms[idx], ch.J, idx, true);
    const neckA = proj(ch.J.chest.clone().lerp(ch.J.head, 0.15));
    const neckB = proj(ch.J.chest.clone().lerp(ch.J.head, 0.65));
    tube([neckA, { x: (neckA.x + neckB.x) / 2, y: (neckA.y + neckB.y) / 2 }, neckB], 0.075 * ch.J.cfg.scale * neckA.s, ch.J.cfg.skin);
    drawHead(ch.J, ch.face);
  }

  drawAtmosphere(t);
  roomGrp.visible = true;
  fgGrp.visible = true;
  scene.background = new THREE.Color('#241a16');
}

window.renderAngle = (idx) => {
  const angles = [
    { pos: V(0.0, 1.62, 4.45), look: V(0.0, 0.76, 0.22), fov: 39 },
    { pos: V(-1.65, 1.66, 3.95), look: V(-0.02, 0.76, 0.22), fov: 39 },
    { pos: V(1.90, 1.60, 3.55), look: V(-0.02, 0.74, 0.22), fov: 39 }
  ];
  const a = angles[idx] || angles[0];
  renderWithCamera(a.pos, a.look, a.fov, 0.8);
};

// ============================================================================
// 6-SECOND (180 FRAMES @ 30FPS) MESSI FULL-MOTION, MULTI-ANGLE & EXPRESSION DEMO
// 240Hz Spring Physics + 2-Bone IK + Head-Leads-Torso + Zero Overlap Depth Sorting
// ============================================================================

const FPS = 30;
const HZ_DEMO = 240;
const DUR_DEMO = 6.0;
const N_FRAMES = Math.round(DUR_DEMO * FPS);

function springSim(vals, f, z) {
  const w = 2 * Math.PI * f, dt = 1 / HZ_DEMO;
  let x = vals[0], v = 0;
  const out = [], vel = [];
  for (const q of vals) {
    v += (w * w * (q - x) - 2 * z * w * v) * dt;
    x += v * dt;
    out.push(x);
    vel.push(v);
  }
  return { out, vel };
}

function messiDemoTarget(t) {
  const C = CHAR_CFG.kid;
  const baseYaw = C.yaw; // +1.05 (~+60 deg facing table/Man)
  const fw0 = V(Math.sin(baseYaw), 0, Math.cos(baseYaw));
  const sd0 = V(Math.cos(baseYaw), 0, -Math.sin(baseYaw));
  const TABLE_TOP = TABLE.y + 0.028;

  // Sit curve: 1 = seated (0..1.35s & 5.10..6.0s), 0 = standing (1.95..4.60s)
  const standUp = sm(1.30, 1.98, t);
  const sitDown = sm(4.58, 5.16, t);
  const qSit = cl(1 - standUp + sitDown);

  // Spine lean: moderate forward anticipation so chest stays natural & never clips tabletop
  const antUp = sm(1.12, 1.42, t) * (1 - sm(1.65, 2.05, t)) * 0.26;
  const antSit = sm(4.48, 4.82, t) * (1 - sm(5.08, 5.42, t)) * 0.25;
  const proudArch = sm(2.08, 2.38, t) * (1 - sm(2.75, 3.02, t)) * 0.12;
  const settleBack = sm(5.18, 5.55, t) * (1 - sm(5.55, 5.95, t)) * 0.10;
  const lean = 0.07 * qSit + antUp + antSit - proudArch - settleBack;

  // Body Yaw choreography: Front, 3/4 Left, 3/4 Right, Full Profile, AND clear Back-3/4 (#10 on back!)
  let yaw = baseYaw;
  yaw = mix(yaw, 0.10, sm(1.38, 2.05, t));
  yaw = mix(yaw, -2.38, sm(2.88, 3.32, t) * (1 - sm(3.58, 4.02, t)));
  yaw = mix(yaw, 0.24, sm(3.62, 4.05, t) * (1 - sm(4.52, 5.05, t)));
  yaw = mix(yaw, baseYaw, sm(4.58, 5.15, t));

  // Head Yaw LEADS Body Yaw! (turns ~0.14s earlier and slightly further!)
  let hyaw = yaw - 0.18 * qSit;
  // 0.62..1.15s: confident side glance toward camera/Man
  hyaw -= 0.36 * sm(0.58, 0.78, t) * (1 - sm(1.15, 1.38, t));
  // 2.80..3.45s: head leads the look-back toward chair!
  hyaw -= 0.45 * sm(2.76, 2.98, t) * (1 - sm(3.45, 3.75, t));
  // 3.55..4.50s: faces camera directly during talking beat
  hyaw = mix(hyaw, 0.15, sm(3.55, 3.88, t) * (1 - sm(4.48, 4.82, t)));

  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  // Hip position: shifts forward over planted feet when standing, pushes back onto cushion when sitting!
  // Planted feet center is at seat + fw0 * (0.31 * scale)
  const standHipXZ = V(C.seatX, 0, C.seatZ).addScaledVector(fw0, 0.23 * C.scale);
  const sitHipXZ = V(C.seatX, 0, C.seatZ);
  // Anticipation dip right before standing lift
  const dipY = sm(1.12, 1.36, t) * (1 - sm(1.38, 1.60, t)) * 0.025;
  const cheerLift = sm(2.08, 2.35, t) * (1 - sm(2.72, 2.98, t)) * 0.022;
  const hipY = mix(0.602, C.hipSitY, qSit) - dipY + cheerLift + Math.sin(t * 2.6) * 0.0025;
  const hipXZ = standHipXZ.clone().lerp(sitHipXZ, qSit);
  const hip = V(hipXZ.x, hipY, hipXZ.z);

  const leanDir = fw0.clone().lerp(fw, 1 - qSit).normalize();
  const up = V(0, 1, 0).multiplyScalar(Math.cos(lean)).addScaledVector(leanDir, Math.sin(lean));
  const chest = hip.clone().addScaledVector(up, C.torsoLen);
  // Subtle conversational head nods during 3.75..4.50s talking beat
  const talkNod = sm(3.75, 3.90, t) * (1 - sm(4.45, 4.60, t)) * Math.sin(t * 15) * 0.014;
  const head = chest.clone().addScaledVector(up, C.neckToHead).add(V(0, talkNod, 0));

  // Arm targets (each strictly on its OWN side k so arms NEVER cross or cover face!)
  const wTable = qSit;
  const wPush = sm(1.12, 1.38, t) * (1 - sm(1.55, 1.88, t));
  const wCheer = sm(2.02, 2.32, t) * (1 - sm(2.72, 3.05, t));
  const wLookChair = sm(2.90, 3.20, t) * (1 - sm(3.55, 3.85, t));
  const wTalk = sm(3.68, 3.96, t) * (1 - sm(4.42, 4.72, t));
  const wReachChair = sm(4.55, 4.82, t) * (1 - sm(5.08, 5.32, t));

  const hands = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.162 * C.scale).add(V(0, -0.028 * C.scale, 0));

    // Default standing relaxed hang at sides
    const hang = sh.clone().addScaledVector(sd, k * 0.085).add(V(0, -0.33, 0)).addScaledVector(fw, 0.06);
    // Seated hands resting cleanly on table on own side k
    const onTable = V(C.seatX, TABLE_TOP + 0.024, C.seatZ)
      .addScaledVector(fw0, 0.44 * C.scale)
      .addScaledVector(sd0, k * 0.115 * C.scale);

    let h = hang.clone().lerp(onTable, wTable);
    // Push off knees/table edge during stand-up anticipation
    h.lerp(hip.clone().addScaledVector(fw0, 0.22).addScaledVector(sd0, k * 0.15).add(V(0, 0.10, 0)), wPush * 0.85);
    // Wide open celebration arms (well clear of head/face!)
    h.lerp(sh.clone().addScaledVector(sd, k * 0.34).add(V(0, 0.18 + Math.sin(t * 12) * 0.012, 0)).addScaledVector(fw, 0.08), wCheer);
    // Natural waist/side balance when glancing back at chair
    h.lerp(sh.clone().addScaledVector(sd, k * 0.16).add(V(0, -0.24, 0)).addScaledVector(fw, 0.04), wLookChair * 0.85);
    // Confident talking gesture: s=0 (outer left arm in open space) gestures expressively; s=1 (inner right arm) rests cleanly on waist clear of mug!
    const talkPose = s === 0
      ? sh.clone().addScaledVector(sd, -0.26).addScaledVector(fw, 0.20).add(V(0, -0.05 + Math.sin(t * 14) * 0.025, 0))
      : hip.clone().addScaledVector(sd, 0.14).add(V(0, 0.09, 0)).addScaledVector(fw, 0.04);
    h.lerp(talkPose, wTalk);
    // Reaching back toward chair cushion before sitting down
    h.lerp(sh.clone().addScaledVector(fw0, -0.16).addScaledVector(sd0, k * 0.16).add(V(0, -0.26, 0)), wReachChair * 0.88);

    hands.push(h.sub(sh));
  }

  return { hip, chest: chest.clone().sub(hip), head: head.clone().sub(chest), yaw, hyaw, hands };
}

const SIM_DEMO = (() => {
  const n = Math.round(HZ_DEMO * DUR_DEMO) + 1;
  const T = [...Array(n)].map((_, i) => messiDemoTarget(i / HZ_DEMO));
  const vec = (get, f, z) => {
    const c = ['x', 'y', 'z'].map(a => springSim(T.map(q => get(q)[a]), f, z));
    return i => V(c[0].out[i], c[1].out[i], c[2].out[i]);
  };
  return {
    T,
    hipY: springSim(T.map(q => q.hip.y), 4.6, 0.58),
    hipP: vec(q => q.hip, 5.8, 0.88),
    chest: vec(q => q.chest, 3.6, 0.60),
    head: vec(q => q.head, 3.1, 0.46),
    hands: [0, 1].map(s => vec(q => q.hands[s], 2.9, 0.56)),
    yaw: springSim(T.map(q => q.yaw), 2.1, 0.72),
    hyaw: springSim(T.map(q => q.hyaw), 2.8, 0.68)
  };
})();

function poseMessiDemo(t) {
  const C = CHAR_CFG.kid;
  const TABLE_TOP = TABLE.y + 0.028;
  const i = Math.min(SIM_DEMO.T.length - 1, Math.max(0, Math.round(t * HZ_DEMO)));
  const yaw = SIM_DEMO.yaw.out[i];
  const hyaw = SIM_DEMO.hyaw.out[i];
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  const hp = SIM_DEMO.hipP(i);
  const hip = V(hp.x, SIM_DEMO.hipY.out[i], hp.z);
  const chest = hip.clone().add(SIM_DEMO.chest(i));
  const head = chest.clone().add(SIM_DEMO.head(i));
  const stretch = cl(SIM_DEMO.hipY.vel[i] * 0.09, -0.07, 0.09);

  // Feet stay planted on floor; keep hip-socket lateral basis anchored smoothly to stance so twisting torso 140 deg never crosses legs!
  const fw0 = V(Math.sin(C.yaw), 0, Math.cos(C.yaw));
  const sd0 = V(Math.cos(C.yaw), 0, -Math.sin(C.yaw));
  const kneePole = fw0.clone().lerp(fw, 0.25).normalize();
  const sdLeg = sd0.clone().lerp(sd, 0.25).normalize();
  const legs = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const h = hip.clone().addScaledVector(sdLeg, k * 0.095 * C.scale).addScaledVector(fw0, 0.03);
    const [knee, end] = ik(h, C.feet[s], C.l1, C.l2, kneePole);
    legs.push([h, knee, end]);
  }

  const arms = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.162 * C.scale).add(V(0, -0.028 * C.scale, 0));
    const handWorld = sh.clone().add(SIM_DEMO.hands[s](i));
    // Prevent hand from dipping inside tabletop cylinder
    if (Math.hypot(handWorld.x - TABLE.x, handWorld.z - TABLE.z) < TABLE.r + 0.04) {
      handWorld.y = Math.max(handWorld.y, TABLE_TOP + 0.022);
    }
    const poleArm = sd.clone().multiplyScalar(k * 0.85).add(V(0, -0.35, 0)).addScaledVector(fw, -0.25);
    const [elPt, hdPt] = ik(sh, handWorld, C.a1, C.a2, poleArm);
    if (Math.hypot(elPt.x - TABLE.x, elPt.z - TABLE.z) < TABLE.r + 0.06) {
      elPt.y = Math.max(elPt.y, TABLE_TOP + 0.022);
    }
    arms.push([sh, elPt, hdPt]);
  }

  return { id: 'kid', cfg: C, hip, chest, head, yaw, hyaw, fw, sd, legs, arms, plantedFeet: C.feet, stretch };
}

// Blink-masked 1-frame expression cuts + lip-sync talking sequence!
const MESSI_EX = [
  // t,    browL, browR, angL,  angR,  eye,  lookX, lookY, mouth,      extra
  [0.00,   0.08,  0.08,  0.02,  0.02,  1.00,  0.15,  0.30, 'smirk',    {}],
  [0.65,   0.05,  0.48,  0.08, -0.18,  1.02,  0.32,  0.00, 'smirk',    {}],                  // cocked-brow confident glance
  [1.35,  -0.22, -0.22,  0.32,  0.32,  0.86,  0.10,  0.12, 'grit',     {}],                  // determined stand-up effort
  [2.05,   0.42,  0.42, -0.12, -0.12,  1.05,  0.00, -0.05, 'cheer',    { happyArc: true }],  // joyful open-arms celebration!
  [2.95,   0.58,  0.58, -0.20, -0.20,  1.18, -0.35,  0.12, 'surprise', { wide: true }],      // surprised look-back at chair
  [3.70,   0.22,  0.22,  0.12,  0.12,  1.02,  0.00,  0.00, 'D',        {}],                  // animated talking visemes: D -> F -> B -> D -> smirk
  [3.92,   0.28,  0.28,  0.06,  0.06,  1.00, -0.05,  0.00, 'F',        {}],
  [4.12,   0.18,  0.32,  0.10, -0.06,  1.00,  0.05,  0.00, 'B',        {}],
  [4.30,   0.30,  0.30, -0.05, -0.05,  1.04,  0.00,  0.00, 'smile',    {}],
  [4.65,   0.20,  0.20,  0.00,  0.00,  0.98,  0.12,  0.22, 'smile',    {}],                  // looking down/back to sit
  [5.20,   0.14,  0.38,  0.04, -0.14,  1.00,  0.08,  0.05, 'smirk',    {}]                   // settled cool Messi smirk
];

const BLINK_TIMES = [0.65, 1.35, 2.05, 2.95, 3.70, 4.65, 5.20, 5.72];

function messiFaceAt(t) {
  let e = MESSI_EX[0];
  for (const k of MESSI_EX) if (t >= k[0]) e = k;
  // Brow leads expression slightly by evaluating 0.05s ahead
  let eb = MESSI_EX[0];
  for (const k of MESSI_EX) if (t + 0.05 >= k[0]) eb = k;
  const blink = Math.max(...BLINK_TIMES.map(b => cl(1.55 - Math.abs(t - b) / 0.045)));
  const pop = 1 + [0.65, 2.05, 2.95, 3.70, 5.14].reduce((a, k) => a + (t > k ? Math.sin((t - k) * 22) * Math.exp(-(t - k) * 9) * 0.055 : 0), 0);
  return {
    browL: eb[1], browR: eb[2], angL: eb[3], angR: eb[4],
    brow: eb[1], ang: eb[3],
    eye: e[5], lookX: e[6], lookY: e[7], mouth: e[8],
    blink, pop, ...e[9]
  };
}

function manFaceAt(t) {
  // Subtle reactive expressions from the Man across the table watching Messi!
  const blink = Math.max(...[0.95, 2.35, 3.85, 5.30].map(b => cl(1.5 - Math.abs(t - b) / 0.045)));
  const watchingUp = sm(1.5, 2.1, t) * (1 - sm(4.7, 5.2, t));
  const surprised = t >= 2.15 && t < 3.65;
  return {
    brow: surprised ? 0.48 : 0.25,
    ang: surprised ? -0.15 : -0.05,
    eye: 1.0,
    blink,
    lookX: -0.32,
    lookY: mix(0.15, -0.22, watchingUp),
    mouth: surprised ? 'surprise' : 'smile',
    curve: 0.85
  };
}

// Smooth Catmull-Rom camera orbit keeping BOTH characters & outstretched hands 100% inside frame!
const CAM_KEYS = [
  // t,   camX,  camY,  camZ,  lookX, lookY, lookZ, fov
  [0.0,   1.65,  1.56,  4.05, -0.10,  0.76,  0.20,  38],
  [1.1,   0.55,  1.60,  4.35, -0.08,  0.80,  0.20,  39],
  [2.3,  -0.70,  1.64,  4.60, -0.14,  0.86,  0.18,  39],
  [3.3,  -0.60,  1.60,  4.35, -0.12,  0.86,  0.18,  39],
  [4.3,   0.70,  1.58,  4.35, -0.12,  0.84,  0.20,  38],
  [5.3,   0.10,  1.60,  4.45, -0.05,  0.76,  0.22,  39],
  [6.0,   0.45,  1.58,  4.30, -0.06,  0.76,  0.22,  39]
];

function evalCamSpline(t) {
  let j = 0;
  while (j < CAM_KEYS.length - 2 && t > CAM_KEYS[j + 1][0]) j++;
  const u = cl((t - CAM_KEYS[j][0]) / (CAM_KEYS[j + 1][0] - CAM_KEYS[j][0]));
  const out = [];
  for (let c = 1; c <= 7; c++) {
    const p0 = CAM_KEYS[Math.max(0, j - 1)][c];
    const p1 = CAM_KEYS[j][c];
    const p2 = CAM_KEYS[j + 1][c];
    const p3 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, j + 2)][c];
    out.push(0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u));
  }
  return out;
}

function drawCharacterUpper(ch, onlyAboveTable = false) {
  const TABLE_TOP = TABLE.y + 0.028;
  // Sort arms far-to-near so near arm always overlaps far arm cleanly
  const armOrder = [0, 1].sort((i, j) => proj(ch.J.arms[j][1]).d - proj(ch.J.arms[i][1]).d);
  for (const idx of armOrder) {
    const a = ch.J.arms[idx];
    const overTable = a[2].y >= TABLE_TOP - 0.02 || a[1].y >= TABLE_TOP - 0.02;
    if (onlyAboveTable && !overTable) continue;
    if (!onlyAboveTable && overTable) continue;
    drawArm(a, ch.J, idx, true);
  }
}

window.renderDemoFrame = (f) => {
  const t = cl(f / FPS, 0, DUR_DEMO);

  // Chair & mug physical reaction when Messi stands up (1.38s) & sits down (5.12s)
  const Ck = CHAR_CFG.kid;
  const fwK = V(Math.sin(Ck.yaw), 0, Math.cos(Ck.yaw));
  const chairSlide = sm(1.36, 1.72, t) * (1 - sm(4.78, 5.12, t)) * 0.11;
  const sitHit = t > 5.10 ? Math.exp(-(t - 5.10) * 9) * Math.sin((t - 5.10) * 36) : 0;
  chairs[0].position.set(CHAIR_DATA[0].x - fwK.x * chairSlide, sitHit * 0.012, CHAIR_DATA[0].z - fwK.z * chairSlide);
  mug.rotation.z = t > 5.12 ? Math.exp(-(t - 5.12) * 4.2) * Math.sin((t - 5.12) * 25) * 0.18 : 0;

  // Camera with subtle single impact impulse at sit-down (5.12s); auto-tighten FOV slightly in 16:9 wide mode
  const [cx, cy, cz, lx, ly, lz, fov] = evalCamSpline(t);
  const sh = t > 5.10 ? Math.exp(-(t - 5.10) * 12) * 0.010 : 0;
  cam.fov = IS_WIDE ? fov * 0.76 : fov;
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  cam.position.set(cx + Math.sin(t * 88) * sh, cy + Math.cos(t * 75) * sh, cz);
  cam.lookAt(lx, ly, lz);
  cam.updateMatrixWorld();

  const Jkid = poseMessiDemo(t);
  const Jman = poseChar('man', t);
  // Subtle alive head tracking on Man
  Jman.hyaw = CHAR_CFG.man.yaw + 0.22 + sm(1.5, 2.2, t) * (1 - sm(4.6, 5.2, t)) * 0.16;

  for (const J of [Jkid, Jman]) {
    const sr = shadowRigs[J.id];
    let si = 0;
    for (const l of J.legs) { boneShadow(sr.cyls[si++], l[0], l[1], 0.05); boneShadow(sr.cyls[si++], l[1], l[2], 0.045); }
    for (const a of J.arms) { boneShadow(sr.cyls[si++], a[0], a[2], 0.04); }
    boneShadow(sr.cyls[si++], J.hip, J.chest, 0.14);
    sr.ball.position.copy(J.head);
  }

  // PASS 1: Background cafe room + chairs + real shadows
  scene.background = new THREE.Color('#241a16');
  roomGrp.visible = true;
  fgGrp.visible = false;
  R.setClearColor(0x241a16, 1);
  R.clear();
  R.render(scene, cam);
  g.drawImage(R.domElement, 0, 0);

  // Subtle dust puff BEHIND Messi's chair on sit-down impact (5.10..5.60s)
  const du = (t - 5.10) / 0.50;
  if (du > 0 && du < 1) {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const p = proj(V(
        chairs[0].position.x - fwK.x * 0.14 + Math.cos(a) * (0.18 + du * 0.24),
        0.05 + Math.abs(Math.sin(a * 2)) * du * 0.07,
        chairs[0].position.z - fwK.z * 0.14 + Math.sin(a) * 0.14
      ));
      g.fillStyle = `rgba(240,225,200,${(1 - du) * 0.48})`;
      g.beginPath();
      g.arc(p.x, p.y, p.s * (0.014 + du * 0.022), 0, Math.PI * 2);
      g.fill();
    }
  }

  const chars = [
    { J: Jkid, face: messiFaceAt(t), d: proj(Jkid.chest).d },
    { J: Jman, face: manFaceAt(t),   d: proj(Jman.chest).d }
  ].sort((a, b) => b.d - a.d);

  // Consistent zero-pop 2.5D depth layering:
  // 1. Legs & Pelvis (physically below tabletop y=0.708) ALWAYS drawn BEFORE Pass 2 Table
  for (const ch of chars) {
    drawLegsAndPelvis(ch.J);
  }

  // 2. PASS 2: Transparent Table + Mug (occludes legs/knees under table, never cuts across upper chest!)
  scene.background = null;
  roomGrp.visible = false;
  fgGrp.visible = true;
  R.setClearColor(0x000000, 0);
  R.clear();
  R.render(scene, cam);
  g.drawImage(R.domElement, 0, 0);
  drawNapkinOnTable();

  // 3. Upper Body (above tabletop): Torso -> Far/Near Arms (far shoulder clipped behind torso!) -> Neck -> Head
  for (const ch of chars) {
    drawTorso(ch.J);
    const armOrder = [0, 1].sort((i, j) => proj(ch.J.arms[j][1]).d - proj(ch.J.arms[i][1]).d);
    for (const idx of armOrder) drawArm(ch.J.arms[idx], ch.J, idx, true);
    const neckA = proj(ch.J.chest.clone().lerp(ch.J.head, 0.15));
    const neckB = proj(ch.J.chest.clone().lerp(ch.J.head, 0.65));
    tube([neckA, { x: (neckA.x + neckB.x) / 2, y: (neckA.y + neckB.y) / 2 }, neckB], 0.075 * ch.J.cfg.scale * neckA.s, ch.J.cfg.skin);
    drawHead(ch.J, ch.face);
  }

  drawAtmosphere(t);
  roomGrp.visible = true;
  fgGrp.visible = true;
  scene.background = new THREE.Color('#241a16');
};

window.FPS = FPS;
window.N_FRAMES = N_FRAMES;
window.poseMessiDemo = poseMessiDemo;
window.poseChar = poseChar;
window.TABLE = TABLE;
await document.fonts.ready;
window.ready = true;
