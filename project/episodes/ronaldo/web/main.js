import {
  THREE, P, G, C, cv, TM, BASIC, add, bx, rbx, cy, cshad, sunBeam, warmPool, LT,
  camera, getFX, cl, ez, mix, registerSets, view, viewPath, shake, boot
} from './engine.js';
import {
  DEFAULT_INK, ik, springSim, makeShadowRig, updateShadowRig,
  drawLegsAndPelvis, drawArm, drawTorso, drawHead
} from './puppet25d.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { ROSTER, buildStandingPuppet, periodicBlink } from './characters/roster.js';

// ============================================================================
// WHAT IF CRISTIANO RONALDO SCORES 1,000 OFFICIAL GOALS?
// Fact vs What-If Timeline Note (SKILL.md 1b):
// - Real career facts: CR7 ~992+ official goals chasing 1,000; 497 World Cup winners in history;
//   R9 + Thierry Henry + Zinedine Zidane combined = 981 goals; CR7 2022 calendar year = 16 goals at age 37,
//   followed by +170+ goals over the next 4 years; Messi = 937 goals; Mbappe & Haaland career projections.
// - What-If premise: CR7 reaching 1,000 official goals live on camera & whether Messi can crash the 1,000 club.
// ============================================================================

const FR = await (await fetch('./fr.json')).json();
const FPS = 30;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// IMPORTANT: engine.js cl(v) only clamps to [0, 1] with 1 arg; use clamp(v, lo, hi) for arbitrary ranges!
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sm = (a, b, t) => { const u = cl((t - a) / Math.max(1e-5, b - a)); return u * u * (3 - 2 * u); };

const SET = { s1: 0, s2: 80, s3: 160, s4: 240, s5: 320 };

// 5 distinct emotional lighting & 60-30-10 color palettes (ColorQA verified: blk >= 16/255, clip <= 4%)
const lights = {
  // s1: Museum of Records — regal deep navy + warm golden trophy accent
  s1: LT({
    az: 70, el: 48, sun: '#ffd88a', sunI: 1.38, sky: '#9cb0ce', ground: '#43506a',
    hemi: 1.26, fog: '#222e47', fogNear: 19, fogFar: 60, skyTop: '#1b2640', skyHor: '#374866',
    sat: 0.95, vig: 0.16, lift: 0.048, ext: 18
  }),
  // s2: Grand Hall of the Scale — rich royal sapphire blue + golden pan spotlights
  s2: LT({
    az: 66, el: 54, sun: '#ffd36e', sunI: 1.56, sky: '#8fa9d4', ground: '#394c69',
    hemi: 1.20, fog: '#1e324f', fogNear: 18, fogFar: 58, skyTop: '#162742', skyHor: '#2f4c70',
    sat: 0.95, vig: 0.15, lift: 0.048, ext: 20
  }),
  // s3: 2022 Cold Rain -> Golden Comeback (base gloomy slate blue; warm golden lights ramp up at t >= 32.34s)
  s3: LT({
    az: 30, el: 34, sun: '#b5c7de', sunI: 0.68, sky: '#90a5bf', ground: '#506074',
    hemi: 1.15, fog: '#42536a', fogNear: 18, fogFar: 56, skyTop: '#384a62', skyHor: '#5d738c',
    sat: 0.94, vig: 0.13, lift: 0.062, ext: 18
  }),
  // s4: Record Race Ramps — modern steel blue arena + dynamic gold step-edge lights
  s4: LT({
    az: 80, el: 48, sun: '#c6dff6', sunI: 1.22, sky: '#a2bad2', ground: '#495f76',
    hemi: 1.26, fog: '#2f475f', fogNear: 19, fogFar: 58, skyTop: '#233952', skyHor: '#44617d',
    sat: 0.95, vig: 0.14, lift: 0.056, ext: 18
  }),
  // s5: 1,000 Summit Stage — high-contrast night gala, deep midnight navy vs warm gold accents
  s5: LT({
    az: 74, el: 50, sun: '#ffd98e', sunI: 1.46, sky: '#89a7d8', ground: '#374c6e',
    hemi: 1.18, fog: '#1d2d4a', fogNear: 18, fogFar: 58, skyTop: '#16243f', skyHor: '#2d4368',
    sat: 0.95, vig: 0.16, lift: 0.052, ext: 20
  })
};

const sunAz = 74 * Math.PI / 180, sunEl = 48 * Math.PI / 180;
const faceLightDir = V(Math.cos(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.sin(sunAz) * Math.cos(sunEl));
registerSets(SET, lights);

// Load Blender GLB props and convert to 32-step soft Toon material C() + world ink outline ol=1
const loader = new GLTFLoader();
const manifest = await (await fetch('./assets/ronaldo_v2/manifest.json')).json();
const models = {};
for (const a of manifest.assets) {
  const gltf = await loader.loadAsync('./assets/ronaldo_v2/' + a.file);
  gltf.scene.traverse(o => {
    if (o.isMesh) {
      const convert = m => {
        const mat = C(m.color);
        mat.name = m.name || '';
        mat.map = m.map;
        mat.emissive.copy(m.emissive);
        mat.emissiveIntensity = m.emissiveIntensity ?? 1;
        mat.side = m.side;
        mat.transparent = m.transparent;
        mat.opacity = m.opacity;
        if (m.transparent) mat.depthWrite = false;
        return mat;
      };
      o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.geometry?.type !== 'PlaneGeometry' && !/grid|wire|net|screen|label/i.test(o.name)) {
        o.userData.ol = 1;
      }
    }
  });
  models[a.file.replace('.glb', '')] = gltf.scene;
}

function prop(g, n, x = 0, y = 0, z = 0) {
  const o = models[n].clone(true);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}

const palettes = [
  { wall: '#25324c', floor: '#31405a', edge: '#b9934f', trim: '#4b5c78', hue: 222 }, // s1 Museum
  { wall: '#223856', floor: '#2e4766', edge: '#c49c50', trim: '#4a6382', hue: 214 }, // s2 Balance Hall
  { wall: '#4b5c72', floor: '#54667a', edge: '#9d875a', trim: '#6a7b92', hue: 210 }, // s3 Rain -> Gold
  { wall: '#364e67', floor: '#3f5871', edge: '#9dc0dc', trim: '#5b758f', hue: 207 }, // s4 Steel Ramps
  { wall: '#1f314e', floor: '#2b3f5e', edge: '#d2ac5c', trim: '#455c7e', hue: 218 }  // s5 Summit Stage
];

const mats = new Map();
function material(c) {
  if (!mats.has(c)) mats.set(c, C(c));
  return mats.get(c);
}

function box(g, x, y, z, w, h, d, c, mat = null, outline = false) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || material(c));
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  if (outline) o.userData.ol = 1;
  g.add(o);
  return o;
}

function room(x, i) {
  const g = G(x);
  const p = palettes[i];
  const floorMat = TM(P.marble(30 + i), 5, 4, { color: p.floor });
  const wallMat = TM(P.plaster(50 + i, p.hue), 4, 2, { color: p.wall });
  // Wide enough (48m x 32m) so 16:9 never reveals room edges
  box(g, 0, -0.15, 0, 48, 0.3, 32, p.floor, floorMat);
  box(g, 0, 5.2, -8.2, 48, 10.8, 0.35, p.wall, wallMat);
  // Keep vertical pilasters wide of center in s5 so behind CR7's head is 100% clean
  for (let col = -20; col <= 20; col += 4) {
    if (i === 4 && Math.abs(col) < 3) continue;
    box(g, col, 4.9, -7.93, 0.16, 9.8, 0.20, p.trim);
    box(g, col, 0.22, -7.75, 0.44, 0.44, 0.40, p.edge);
  }
  box(g, 0, 0.16, -7.9, 48, 0.18, 0.24, p.edge);
  box(g, 0, 8.2, -7.9, 48, 0.12, 0.22, p.edge);
  return g;
}

function cardPlane(g, tex, center, size) {
  const m = add(new THREE.PlaneGeometry(...size), BASIC(tex), ...center, g, { cast: false });
  m.userData.ndSkip = true;
  return m;
}

function makeBadgeTex(txt, {
  w = 640, h = 176, bg = '#1a233a', fg = '#ffe49c', border = '#8c7243',
  borderW = 8, glow = false, fontPx = 62, sub = ''
} = {}) {
  return cv(w, h, c => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    if (glow) {
      const grd = c.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.55);
      grd.addColorStop(0, 'rgba(255, 214, 92, 0.26)');
      grd.addColorStop(1, 'rgba(255, 214, 92, 0)');
      c.fillStyle = grd;
      c.fillRect(0, 0, w, h);
    }
    c.strokeStyle = border;
    c.lineWidth = borderW;
    c.strokeRect(borderW * 0.5 + 2, borderW * 0.5 + 2, w - borderW - 4, h - borderW - 4);
    if (glow) {
      c.strokeStyle = '#fff0a8';
      c.lineWidth = 2.5;
      c.strokeRect(borderW + 6, borderW + 6, w - (borderW + 6) * 2, h - (borderW + 6) * 2);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.font = `900 ${fontPx}px "DejaVu Sans", sans-serif`;
    c.strokeStyle = '#14101c';
    c.lineWidth = Math.max(4, Math.round(fontPx * 0.13));
    const yMid = sub ? h * 0.44 : h * 0.52;
    c.strokeText(txt, w * 0.5, yMid, w - 44);
    c.fillStyle = fg;
    c.fillText(txt, w * 0.5, yMid, w - 44);
    if (sub) {
      c.font = `800 ${Math.round(fontPx * 0.42)}px "DejaVu Sans", sans-serif`;
      c.fillStyle = '#d6deef';
      c.fillText(sub, w * 0.5, h * 0.79, w - 44);
    }
  });
}

// Odometer rolling slot texture between two numbers (scrollProgress in [0, 1])
function makeOdometerTex(prevTxt, nextTxt, scrollProgress, highlight = false) {
  return cv(640, 176, c => {
    c.fillStyle = '#192238';
    c.fillRect(0, 0, 640, 176);
    c.strokeStyle = highlight ? '#ffd93b' : '#9e8048';
    c.lineWidth = highlight ? 10 : 7;
    c.strokeRect(6, 6, 628, 164);
    c.save();
    c.beginPath();
    c.rect(14, 14, 612, 148);
    c.clip();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 66px "DejaVu Sans", sans-serif';
    const dy = scrollProgress * 118;
    c.fillStyle = '#ffe39b';
    c.globalAlpha = 1 - scrollProgress * 0.45;
    c.fillText(prevTxt, 320, 90 - dy, 580);
    c.globalAlpha = 0.55 + scrollProgress * 0.45;
    c.fillText(nextTxt, 320, 90 + (118 - dy), 580);
    c.restore();
  });
}

// Soft glowing floor landing ring (ndSkip=true so world outline shader never outlines it)
function makeLandingRing(parent, hexCol, maxR = 0.62) {
  const tex = cv(256, 256, c => {
    const col = new THREE.Color(hexCol);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    const g = c.createRadialGradient(128, 128, 24, 128, 128, 122);
    g.addColorStop(0.0, `rgba(${rgb}, 0.10)`);
    g.addColorStop(0.58, `rgba(${rgb}, 0.52)`);
    g.addColorStop(0.80, `rgba(255, 246, 210, 0.85)`);
    g.addColorStop(1.0, `rgba(${rgb}, 0.0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(maxR * 2, maxR * 2),
    new THREE.MeshBasicMaterial({
      map: P.tex(tex), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.userData.ndSkip = true;
  m.renderOrder = 3;
  m.visible = false;
  parent.add(m);
  return m;
}

function updateLandingRing(ring, x, y, z, t, tStart, dur = 0.62) {
  const dt = t - tStart;
  if (dt < 0 || dt > dur) {
    ring.visible = false;
    return;
  }
  ring.visible = true;
  const u = dt / dur;
  const sc = 0.42 + 0.88 * (1 - Math.pow(1 - u, 2.4));
  ring.position.set(x, y + 0.018, z);
  ring.scale.set(sc, sc, 1);
  ring.material.opacity = Math.sin(Math.min(1, u * 4.5) * Math.PI * 0.5) * Math.pow(1 - u, 1.35) * 0.92;
}

// Standard 3D pentagon-patched football + shared 12-pentagon BufferGeometry for 1,000-ball InstancedMesh
function makePentagonPatchesGeo(r) {
  const pos = [], norm = [];
  const dirs = [V(0, 1, 0), V(0, -1, 0), V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) dirs.push(V(a, b, c).normalize());
  const q = new THREE.Quaternion();
  const zAxis = V(0, 0, 1);
  const pr = r * 0.39, lift = r * 1.008;
  for (const dir of dirs) {
    q.setFromUnitVectors(zAxis, dir);
    const center = dir.clone().multiplyScalar(lift);
    const ring = [];
    for (let i = 0; i < 5; i++) {
      const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const v = V(Math.cos(ang) * pr, Math.sin(ang) * pr, 0).applyQuaternion(q).add(center);
      ring.push(v);
    }
    for (let i = 0; i < 5; i++) {
      const b1 = ring[i], b2 = ring[(i + 1) % 5];
      pos.push(center.x, center.y, center.z, b1.x, b1.y, b1.z, b2.x, b2.y, b2.z);
      for (let k = 0; k < 3; k++) norm.push(dir.x, dir.y, dir.z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return geo;
}

// Distribute EXACTLY totalN items into a crisp honeycombed outer shell + solid inner core tall tower!
// Every visible outer ball/cup has full non-overlapping spacing so individual footballs & trophies read clearly.
function buildTallStackSlots(totalN, tiers, baseY, dy, outerR0, itemDiam) {
  const outerRings = [];
  const innerCandidates = [];
  for (let lv = 0; lv < tiers; lv++) {
    const y = baseY + lv * dy;
    if (lv === tiers - 1) {
      outerRings.push([{ x: 0, y, z: 0, tier: lv }]);
      continue;
    }
    if (lv === tiers - 2) {
      const rad = itemDiam * 0.62;
      const ring = [];
      for (let j = 0; j < 3; j++) {
        const a = (Math.PI * 2 * j) / 3 + 0.4;
        ring.push({ x: Math.cos(a) * rad, y, z: Math.sin(a) * rad, tier: lv });
      }
      outerRings.push(ring);
      continue;
    }
    const u = lv / (tiers - 1);
    const rOut = Math.max(itemDiam * 0.95, outerR0 * Math.pow(1 - u * 0.88, 0.78));
    const nOut = Math.max(5, Math.floor((2 * Math.PI * rOut) / (itemDiam * 1.02)));
    const twist = (lv % 2) * (Math.PI / nOut) + lv * 0.11;
    const ring = [];
    for (let j = 0; j < nOut; j++) {
      const a = twist + (Math.PI * 2 * j) / nOut;
      ring.push({ x: Math.cos(a) * rOut, y, z: Math.sin(a) * rOut, tier: lv });
    }
    outerRings.push(ring);

    // Generate inner core slots strictly inside rOut - itemDiam*0.88 so they never poke through the crisp outer shell
    for (let rIn = rOut - itemDiam * 0.92; rIn >= itemDiam * 0.45; rIn -= itemDiam * 0.82) {
      const nIn = Math.max(4, Math.floor((2 * Math.PI * rIn) / (itemDiam * 0.85)));
      for (let j = 0; j < nIn; j++) {
        const a = twist + 0.35 + (Math.PI * 2 * j) / nIn;
        innerCandidates.push({ x: Math.cos(a) * rIn, y, z: Math.sin(a) * rIn, tier: lv });
      }
    }
    innerCandidates.push({ x: 0, y, z: 0, tier: lv });
  }

  const outerCount = outerRings.reduce((acc, r) => acc + r.length, 0);
  const needInner = Math.max(0, totalN - outerCount);
  const chosenInner = [];
  if (needInner > 0) {
    for (let i = 0; i < needInner; i++) {
      const src = innerCandidates[Math.min(innerCandidates.length - 1, Math.floor((i * innerCandidates.length) / Math.max(1, needInner)))];
      chosenInner.push({ ...src });
    }
  }
  const all = [...outerRings.flat(), ...chosenInner].slice(0, totalN);
  all.sort((a, b) => a.tier - b.tier);
  return all;
}

function football(g, x, y, z, r = 0.14) {
  const ball = new THREE.Group();
  ball.position.set(x, y, z);
  g.add(ball);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), material('#dfdace'));
  shell.castShadow = true;
  shell.receiveShadow = true;
  shell.userData.ol = 1;
  ball.add(shell);

  const patchShape = new THREE.Shape();
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 2 * i / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.39, py = Math.sin(a) * r * 0.39;
    if (i === 0) patchShape.moveTo(px, py);
    else patchShape.lineTo(px, py);
  }
  patchShape.closePath();
  const patchGeo = new THREE.ShapeGeometry(patchShape);
  const patchMat = material('#20222c');
  const dirs = [V(0, 1, 0), V(0, -1, 0), V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) dirs.push(V(a, b, c).normalize());
  for (const dir of dirs) {
    const patch = new THREE.Mesh(patchGeo, patchMat);
    patch.position.copy(dir).multiplyScalar(r * 1.006);
    patch.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    patch.userData.ndSkip = true;
    ball.add(patch);
  }
  return ball;
}

function anchor(o, n, offset) {
  const v = new THREE.Vector3();
  o.getObjectByName(n).getWorldPosition(v);
  if (offset) v.add(offset);
  return v;
}

const halls = Object.values(SET).map((x, i) => room(x, i));

// ============================================================================
// SCENE-SPECIFIC VENUE LIGHTING & FLOOR WARM POOLS (surfY = 0.015 ON FLOOR!)
// ============================================================================
// Scene 1: Museum of Records — warm floor pools under CR7 & counter table
sunBeam(halls[0], -0.25, 5.2, -0.6, 1.8, 5.8, 0.10, 0, -0.10, '#ffe2a6', 0.13);
sunBeam(halls[0],  1.15, 5.2, -0.6, 1.7, 5.8, 0.10, 0,  0.14, '#ffd484', 0.12);
warmPool(halls[0], -1.32, 2.75, 0.55, 0.015, 1.05, '#ffd78c', 1.15, 0.28);
warmPool(halls[0],  0.36, 3.20, 0.05, 0.015, 1.45, '#ffcf7c', 0.95, 0.22);
cshad(halls[0], 0.36, 0, 0.0, 3.20, 1.90, 0.44);

// Scene 2: Grand Hall of the Scale — twin golden spotlights & floor pools under left & right pans
sunBeam(halls[1], -2.2, 4.8, -1.8, 1.8, 5.6, 0.10, 0, -0.10, '#ffd884', 0.14);
sunBeam(halls[1],  2.2, 4.8, -1.8, 1.8, 5.6, 0.10, 0,  0.10, '#ffd884', 0.14);
warmPool(halls[1], -2.15, 3.10, 0.15, 0.015, 1.35, '#ffd278', 1.20, 0.28);
warmPool(halls[1],  2.15, 3.10, 0.15, 0.015, 1.35, '#ffd278', 1.20, 0.28);
cshad(halls[1], 0, 0, 0, 2.6, 2.2, 0.44);

// Scene 3: Cold 2022 Rain -> Golden Comeback (warm beams & floor pool start at 0, ramp up at t >= 32.34s!)
const s3CoolBeam = sunBeam(halls[2], -1.5, 4.6, -2.2, 2.0, 5.5, 0.14, 0, -0.18, '#8fa9c9', 0.13);
const s3WarmBeamL = sunBeam(halls[2], -1.6, 4.6, -2.0, 1.9, 5.5, 0.14, 0, -0.18, '#ffd480', 0.0);
const s3WarmBeamR = sunBeam(halls[2],  1.2, 4.6, -2.0, 2.1, 5.5, 0.14, 0,  0.18, '#ffcf70', 0.0);
const s3WarmLight = warmPool(halls[2], -1.82, 2.85, 1.05, 0.015, 1.25, '#ffd27a', 0.0, 0.28);
const s3WarmFloorDisc = halls[2].children[halls[2].children.length - 1];
const s3BoardPool = warmPool(halls[2], 0.45, 2.95, -0.55, 0.015, 1.55, '#ffd27a', 0.0, 0.25);
const s3BoardFloorDisc = halls[2].children[halls[2].children.length - 1];

// Scene 4: Record Race Ramps — crisp steel-blue beams + subtle stage pools under both ramps
sunBeam(halls[3], -1.35, 4.6, -2.2, 1.6, 5.4, 0.14, 0, -0.16, '#c8e3fa', 0.12);
sunBeam(halls[3],  1.35, 4.6, -2.2, 1.6, 5.4, 0.14, 0,  0.16, '#c8e3fa', 0.12);
warmPool(halls[3], -0.95, 2.90, 0.35, 0.015, 1.15, '#b8dcf8', 0.85, 0.18);
warmPool(halls[3],  0.95, 2.90, 0.35, 0.015, 1.15, '#b8dcf8', 0.85, 0.18);
cshad(halls[3], 0, 0, 0, 3.9, 2.7, 0.42);

// Scene 5: 1,000 Summit Stage — crisp moonlit stage beams + warm pool at base & Messi's platform
sunBeam(halls[4], -1.9, 6.4, -2.4, 1.9, 6.2, 0.12, 0, -0.22, '#b6d4ff', 0.12);
sunBeam(halls[4],  1.9, 6.4, -2.4, 1.9, 6.2, 0.12, 0,  0.22, '#b6d4ff', 0.12);
warmPool(halls[4], 0, 3.10, 2.05, 0.015, 1.45, '#a8d4ff', 0.95, 0.22);
cshad(halls[4], 0, 0, 0.2, 4.0, 4.2, 0.46);

// ============================================================================
// SCENE 1 PROPS: TABLE (counter_podium) WITH TALL 1,000-BALL STACK & TALL 497-CUP STACK ON TABLETOP!
// ============================================================================
// counter_podium is 3.0m wide x 1.75m deep, tabletop surface at y = 1.011m
const podiumX = 0.36, podiumZ = 0.0, tableTopY = 1.011;
const podium = prop(halls[0], 'counter_podium', podiumX, 0, podiumZ);

// Single hero ball resting on the tabletop during 0.0s - 1.75s before the 1,000-ball stack erupts on "hits one thousand"
const heroTableBall = football(halls[0], podiumX - 0.68, tableTopY + 0.115, podiumZ - 0.05, 0.115);

// 1) TALL 1,000-FOOTBALL STACK ON LEFT HALF OF TABLETOP (exact 1,000 balls, 20 tiers -> y = 1.01m..3.72m!)
const ballStackX = podiumX - 0.68, ballStackZ = podiumZ - 0.06;
const stackBallR = 0.088;
const ballSlots = buildTallStackSlots(1000, 20, tableTopY + stackBallR, stackBallR * 1.58, 0.63, stackBallR * 2.02);
const ballShellMat = C('#ded8c9');
const ballPatchMat = C('#1e202a');
const ballShellIM = new THREE.InstancedMesh(new THREE.SphereGeometry(stackBallR, 16, 12), ballShellMat, 1000);
const ballPatchIM = new THREE.InstancedMesh(makePentagonPatchesGeo(stackBallR), ballPatchMat, 1000);
ballShellIM.castShadow = true; ballShellIM.receiveShadow = true;
ballPatchIM.castShadow = false; ballPatchIM.receiveShadow = false;
const ballQuats = ballSlots.map((_, idx) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(idx * 1.71, idx * 2.39, idx * 1.13))
);
halls[0].add(ballShellIM, ballPatchIM);

// 2) TALL 497-WORLD-CUP STACK ON RIGHT HALF OF TABLETOP (exact 497 cups, 14 tiers -> y = 1.01m..3.40m!)
const cupStackX = podiumX + 0.70, cupStackZ = podiumZ - 0.06;
const cupScale = 0.48;
const cupSlots = buildTallStackSlots(497, 14, tableTopY, 0.162, 0.55, 0.158);
const cupQuats = cupSlots.map((sl, idx) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(sl.x, sl.z) + (idx % 3 - 1) * 0.08, 0))
);
models.world_cup_trophy.updateMatrixWorld(true);
const cupWalls = [];
const cupMeshMatrices = [];
models.world_cup_trophy.traverse(o => {
  if (!o.isMesh) return;
  const mat = o.material.clone();
  const im = new THREE.InstancedMesh(o.geometry, mat, 497);
  im.castShadow = true;
  im.receiveShadow = true;
  im.visible = false;
  halls[0].add(im);
  cupWalls.push(im);
  cupMeshMatrices.push(o.matrixWorld.clone());
});

// Odometer & keyword-synced podium counter screens
const countScreens = [
  makeBadgeTex('992', { border: '#8f7545', fg: '#ffe39c', fontPx: 68 }),
  makeOdometerTex('992', '994', 0.55, false),
  makeBadgeTex('994', { border: '#a9894c', fg: '#ffe6a3', fontPx: 68 }),
  makeOdometerTex('994', '997', 0.60, false),
  makeBadgeTex('997', { border: '#c7a152', fg: '#ffeba8', fontPx: 68 }),
  makeOdometerTex('997', '1,000?', 0.68, true),
  makeBadgeTex('1,000?', { bg: '#212b46', border: '#ffd93b', borderW: 11, fg: '#ffd93b', glow: true, fontPx: 68 }),
  makeBadgeTex('497 WORLD CUP', { bg: '#1d2742', border: '#e5bc58', borderW: 9, fg: '#ffe394', glow: true, fontPx: 54 }),
  makeBadgeTex('0 PLAYERS', { bg: '#14192a', border: '#e05563', borderW: 10, fg: '#ffffff', glow: false, fontPx: 62 })
].map(tex => cardPlane(halls[0], tex, [podiumX, 0.54, podiumZ + 0.736], [1.56, 0.40]));

const s1Spot = new THREE.SpotLight('#ffd884', 0, 15, Math.PI * 0.28, 0.6, 1.2);
s1Spot.position.set(-1.15, 5.8, 3.0);
s1Spot.target.position.set(-0.20, 1.3, 0.0);
halls[0].add(s1Spot, s1Spot.target);

const s1RingCR = makeLandingRing(halls[0], '#ffd95e', 0.64);
const cupWallLight = new THREE.PointLight('#ffd478', 0, 14, 1.4);
cupWallLight.position.set(cupStackX, 2.8, 1.2);
halls[0].add(cupWallLight);

// ============================================================================
// SCENE 2 PROPS: GIANT BALANCE SCALE, UNDER-PAN SCORE BOARDS & LANDING RINGS
// ============================================================================
const scale = prop(halls[1], 'giant_balance_scale', 0, 0, 0);
const pivot = scale.getObjectByName('scale_pivot');
const panLeft = scale.getObjectByName('pan_left');
const panRight = scale.getObjectByName('pan_right');
const pans = [panLeft, panRight];

// Attach score badges DIRECTLY to pan_left and pan_right BELOW the pan dish (pan dish is at y_local = -2.694)
// so they move UP and DOWN with each pan and NEVER overlap the players!
const scoreLeft = cardPlane(
  panLeft,
  makeBadgeTex('981 GOALS', { w: 560, h: 152, bg: '#18243c', border: '#c7a252', borderW: 8, fg: '#ffe39b', fontPx: 58 }),
  [0, -3.08, 0.42],
  [1.62, 0.42]
);
const scoreRight = cardPlane(
  panRight,
  makeBadgeTex('992+ GOALS', { w: 580, h: 156, bg: '#212942', border: '#ffd93b', borderW: 10, fg: '#ffd93b', glow: true, fontPx: 58 }),
  [0, -3.08, 0.42],
  [1.72, 0.44]
);
scoreLeft.visible = false;
scoreRight.visible = false;

const s2Rings = [
  makeLandingRing(halls[1], '#ffd84a', 0.54), // R9 Brazil gold
  makeLandingRing(halls[1], '#ff5c6c', 0.54), // Henry Arsenal crimson
  makeLandingRing(halls[1], '#5ca8ff', 0.54), // Zidane France blue
  makeLandingRing(halls[1], '#ffd93b', 0.78)  // CR7 Siuuu golden shockwave
];

// ============================================================================
// SCENE 3 PROPS: 2022 RAINY SLAB (PROGRESSIVE CARVED GLOW + FLOOR SHATTER) & +170 MONUMENT
// ============================================================================
// Place slab on a grounded 0.30m dark stone step at (0.24, 0.30, -0.60) so CR7 at (-1.48, 0, 0.95) has generous 9:16 margin & never blocks text
box(halls[2], 0.24, 0.15, -0.60, 5.55, 0.30, 1.68, '#384657', null, true);
cshad(halls[2], 0.24, 0, -0.60, 5.8, 2.0, 0.45);
const slab = prop(halls[2], 'shatter_slab_2022', 0.24, 0.30, -0.60);

const shards = [];
const letterMatsLeft = [];   // "2022 •"
const letterMatsRight = [];  // "16 GOALS"
const crackMats = [];

halls[2].updateMatrixWorld(true);
slab.updateMatrixWorld(true);
slab.traverse(o => {
  if (o.isMesh) {
    const cloneShardMats = (m) => {
      if (m.name === 'M_letter') {
        const cm = m.clone();
        cm.emissive = new THREE.Color('#ffbe4d');
        cm.emissiveIntensity = 0;
        if (o.position.x < 0.05) letterMatsLeft.push(cm);
        else letterMatsRight.push(cm);
        return cm;
      }
      if (m.name === 'M_crack') {
        const cm = m.clone();
        cm.emissive = new THREE.Color('#ff9d3b');
        cm.emissiveIntensity = 0;
        crackMats.push(cm);
        return cm;
      }
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(cloneShardMats) : cloneShardMats(o.material);
  }
  if (o.name.startsWith('shard_')) {
    const idx = shards.length;
    const wp = o.getWorldPosition(new THREE.Vector3());
    // Outward radial + forward/side scatter so shards land cleanly on the floor in front & around
    const dx = wp.x - (160 + 0.15);
    const vx = dx * 0.72 + Math.sin(idx * 17.31) * 0.95;
    const vy = 0.75 + (idx % 5) * 0.16;
    const vz = 0.65 + Math.abs(Math.cos(idx * 9.17)) * 1.35;
    shards.push({
      o,
      parent: o.parent,
      p: wp,
      q: o.getWorldQuaternion(new THREE.Quaternion()),
      vx, vy, vz,
      spinX: (idx % 2 ? 1 : -1) * (1.4 + (idx % 4) * 0.35),
      spinZ: (idx % 3 ? -1 : 1) * (1.1 + (idx % 3) * 0.30)
    });
  }
});

// Sculpted Golden Glowing Record Monument revealed behind the shattered slab
const recordGroup = new THREE.Group();
recordGroup.position.set(0.42, 1.74, -0.82);
halls[2].add(recordGroup);

const goldFrameMat = C('#dfb04a');
goldFrameMat.emissive = new THREE.Color('#ffbe42');
goldFrameMat.emissiveIntensity = 0.28;
const recOuter = new THREE.Mesh(new THREE.BoxGeometry(3.40, 1.22, 0.24), goldFrameMat);
recOuter.castShadow = true;
recOuter.receiveShadow = true;
recOuter.userData.ol = 1;
recordGroup.add(recOuter);

const recPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.96, 0.20), material('#2c364c'));
recPedestal.position.set(0, -1.02, -0.02);
recPedestal.castShadow = true;
recPedestal.userData.ol = 1;
recordGroup.add(recPedestal);

const recordScreens = [
  makeBadgeTex('+0 GOALS', { w: 720, h: 200, bg: '#1b243c', border: '#e3b952', borderW: 9, fg: '#ffe59c', fontPx: 66 }),
  makeOdometerTex('+0 GOALS', '+58 GOALS', 0.62, true),
  makeOdometerTex('+58 GOALS', '+124 GOALS', 0.64, true),
  makeBadgeTex('+148 GOALS', { w: 720, h: 200, bg: '#1e2842', border: '#f5ca54', borderW: 10, fg: '#ffea9f', glow: true, fontPx: 66 }),
  makeBadgeTex('+170 GOALS', { w: 720, h: 200, bg: '#222c48', border: '#ffd93b', borderW: 11, fg: '#ffd93b', glow: true, fontPx: 70 }),
  makeBadgeTex('992  •  8 TO GO', { w: 720, h: 200, bg: '#262e4c', border: '#ffd93b', borderW: 12, fg: '#fff2a6', glow: true, fontPx: 62 })
].map(tex => cardPlane(recordGroup, tex, [0, 0, 0.128], [3.12, 0.92]));
recordGroup.visible = false;

const s3GoldLight = new THREE.PointLight('#ffd27a', 0, 18, 1.5);
s3GoldLight.position.set(-0.6, 3.4, 1.6);
halls[2].add(s3GoldLight);

// Diagonal rain streaks (t < 32.34s)
const rainGeo = new THREE.BufferGeometry();
const RAIN_N = 260;
const rainBuf = new Float32Array(RAIN_N * 6);
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainBuf, 3));
const rain = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: '#a5c6eb', transparent: true, opacity: 0.40, depthWrite: false })
);
rain.userData.ndSkip = true;
halls[2].add(rain);

// ============================================================================
// SCENE 4 PROPS: RECORD RAMPS WITH STEP-BY-STEP GOLD BORDER & TREAD LIGHT BARS
// ============================================================================
const ramps = prop(halls[3], 'record_ramps', 0, 0, 0);
ramps.updateMatrixWorld(true);

const stepPlatesDim = [[], []];
const stepPlatesLit = [[], []];
const stepRimBars = [[], []];
const rampLights = [[], []];

const rampSurfaces = manifest.assets.find(a => a.file === 'record_ramps.glb').text_surfaces;
for (let side = 0; side < 2; side++) {
  const prefix = side === 0 ? 'mbappe' : 'haaland';
  const years = side === 0 ? [2027, 2031, 2035, 2039] : [2027, 2031, 2035, 2038];
  for (let step = 1; step <= 4; step++) {
    const s = rampSurfaces.find(q => q.node === `year_label_${prefix}_${step}`);
    const yr = String(years[step - 1]);
    const dimTex = makeBadgeTex(yr, {
      w: 360, h: 104, bg: '#1b263b', border: '#4b607d', borderW: 6, fg: '#9ab0cc', glow: false, fontPx: 50
    });
    const litTex = makeBadgeTex(yr, {
      w: 360, h: 104, bg: '#262f49', border: '#ffd93b', borderW: 9, fg: '#ffd93b', glow: true, fontPx: 52
    });
    const cPos = [s.center[0], s.center[1], s.center[2] + 0.013];
    const pDim = cardPlane(ramps, dimTex, cPos, s.size_m);
    const pLit = cardPlane(ramps, litTex, [s.center[0], s.center[1], s.center[2] + 0.015], s.size_m);
    pLit.visible = false;
    stepPlatesDim[side].push(pDim);
    stepPlatesLit[side].push(pLit);

    // Glowing gold step-edge border strip right across the front nose of each tread
    const standLocal = ramps.worldToLocal(anchor(ramps, `stand_${prefix}_${step}`));
    const rimMat = new THREE.MeshBasicMaterial({
      color: '#ffd93b', transparent: true, opacity: 0, toneMapped: false
    });
    const rimBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.036, 0.045), rimMat);
    rimBar.position.set(side === 0 ? -0.95 : 0.95, standLocal.y - 0.01, standLocal.z + 0.30);
    rimBar.userData.ndSkip = true;
    ramps.add(rimBar);
    stepRimBars[side].push(rimBar);

    const light = new THREE.PointLight('#ffd458', 0, 2.8, 1.8);
    light.position.copy(standLocal).add(V(0, 0.22, 0.20));
    ramps.add(light);
    rampLights[side].push(light);
  }
}

const s4Rings = [
  makeLandingRing(halls[3], '#68a8ff', 0.52),
  makeLandingRing(halls[3], '#7ee0ff', 0.54)
];

// ============================================================================
// SCENE 5 PROPS: 1,000 SUMMIT TOWER, SOFT GOLDEN HALO, KICK BALL & CAMERA FLASHES
// ============================================================================
const tower = prop(halls[4], 'milestone_tower_goal', 0, 0, 0);
const goalFrame = tower.getObjectByName('goal_frame');
if (goalFrame) goalFrame.visible = false; // Clean uncluttered sky/wall behind CR7!
// Cool slate-navy tower stone & rich true gold trim so warm skin faces separate cleanly (>= 0.15 ColorQA contrast)
const towerStoneMap = {
  M_stone: C('#364868'), M_stone_dk: C('#25344f'), M_stone_lt: C('#485d82'), M_gold_dk: C('#cfa03c')
};
tower.traverse(o => {
  if (!o.isMesh) return;
  const swap = m => towerStoneMap[m.name] || m;
  o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
});

// Clear circular summit podium pad for CR7's feet
const topPadBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.18, 28), material('#b38d46'));
topPadBase.position.set(0, 4.99, 0.34);
topPadBase.castShadow = true;
topPadBase.receiveShadow = true;
topPadBase.userData.ol = 1;
halls[4].add(topPadBase);

const topPad = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.80, 0.04, 28), material('#323f57'));
topPad.position.set(0, 5.08, 0.34);
topPad.castShadow = true;
topPad.receiveShadow = true;
halls[4].add(topPad);

// Soft golden halo behind CR7's back (uncluttered, warm regal glow, ndSkip=true)
const haloTex = cv(256, 256, c => {
  const g = c.createRadialGradient(128, 128, 48, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255, 214, 102, 0.04)');
  g.addColorStop(0.58, 'rgba(255, 210, 92, 0.30)');
  g.addColorStop(0.76, 'rgba(255, 234, 150, 0.55)');
  g.addColorStop(1.0, 'rgba(255, 200, 80, 0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
});
const summitHalo = new THREE.Mesh(
  new THREE.PlaneGeometry(1.75, 1.75),
  new THREE.MeshBasicMaterial({
    map: P.tex(haloTex), transparent: true, opacity: 0.65,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  })
);
summitHalo.position.set(0, 5.88, -0.22);
summitHalo.userData.ndSkip = true;
halls[4].add(summitHalo);

// Neat standard 3D pentagon-patched footballs placed LOW on both sides of the summit podium
[
  [-0.78, 5.21, -0.34],
  [ 0.78, 5.21, -0.34],
  [-1.00, 5.19, -0.08],
  [ 1.00, 5.19, -0.08]
].forEach(([bx_, by_, bz_], idx) => {
  const fb = football(halls[4], bx_, by_, bz_, idx < 2 ? 0.13 : 0.115);
  fb.rotation.set(idx * 0.6, idx * 0.9, idx * 0.4);
});

// Kickable football in front of CR7's right foot
const kickBall = football(halls[4], 0.24, 5.24, 0.60, 0.14);

// Tower screens: "1,000" pops radiant gold at 48.35s ("thousand"); "937" pops on at 50.48s ("Messi")
const towerSurfaces = manifest.assets.find(a => a.file === 'milestone_tower_goal.glb').text_surfaces;
const s1000Info = towerSurfaces.find(q => q.node === 'screen_1000');
const s937Info = towerSurfaces.find(q => q.node === 'screen_937');

const screen1000Dim = cardPlane(
  halls[4],
  makeBadgeTex('999', { w: 560, h: 230, bg: '#182138', border: '#5c6b8a', borderW: 7, fg: '#9ab0d0', fontPx: 76 }),
  [s1000Info.center[0], s1000Info.center[1], s1000Info.center[2] + 0.013],
  s1000Info.size_m
);
const screen1000Lit = cardPlane(
  halls[4],
  makeBadgeTex('1,000', { w: 560, h: 230, bg: '#242b48', border: '#ffd93b', borderW: 12, fg: '#ffd93b', glow: true, fontPx: 84 }),
  [s1000Info.center[0], s1000Info.center[1], s1000Info.center[2] + 0.016],
  s1000Info.size_m
);
const screen937Dim = cardPlane(
  halls[4],
  makeBadgeTex('---', { w: 520, h: 176, bg: '#151d32', border: '#3e4e6d', borderW: 6, fg: '#5d7094', fontPx: 60 }),
  [s937Info.center[0], s937Info.center[1], s937Info.center[2] + 0.013],
  s937Info.size_m
);
const screen937Lit = cardPlane(
  halls[4],
  makeBadgeTex('937', { w: 520, h: 176, bg: '#1a2a46', border: '#8ad4ff', borderW: 10, fg: '#eaf6ff', glow: true, fontPx: 74 }),
  [s937Info.center[0], s937Info.center[1], s937Info.center[2] + 0.016],
  s937Info.size_m
);

const s5GoldPulse = new THREE.PointLight('#ffd86b', 0, 12, 1.5);
s5GoldPulse.position.set(0, 4.3, 2.2);
halls[4].add(s5GoldPulse);

const s5RingCR = makeLandingRing(halls[4], '#ffd95e', 0.62);
const s5RingMessi = makeLandingRing(halls[4], '#8ad8ff', 0.60);

// Subtle twinkling camera flash stars in the background ("with the cameras rolling" 48.35s-50.25s)
const starTex = cv(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 58);
  g.addColorStop(0, 'rgba(255, 252, 235, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 224, 140, 0.45)');
  g.addColorStop(1, 'rgba(255, 210, 100, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = 'rgba(255, 252, 240, 0.9)';
  c.beginPath();
  c.ellipse(64, 64, 54, 4.5, 0, 0, Math.PI * 2);
  c.ellipse(64, 64, 4.5, 54, 0, 0, Math.PI * 2);
  c.fill();
});
const cameraFlashes = [
  [-2.6, 5.9, -3.6, 48.38],
  [ 2.5, 6.2, -3.8, 48.52],
  [-3.2, 4.5, -4.2, 48.70],
  [ 3.1, 4.8, -4.0, 48.86],
  [-2.1, 6.7, -4.4, 49.04],
  [ 2.2, 5.4, -3.5, 49.22],
  [-2.8, 3.8, -3.9, 49.42],
  [ 2.7, 6.5, -4.3, 49.62]
].map(([fx_, fy_, fz_, t0]) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshBasicMaterial({
      map: P.tex(starTex), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
    })
  );
  m.position.set(fx_, fy_, fz_);
  m.userData.ndSkip = true;
  m.visible = false;
  halls[4].add(m);
  return { m, t0 };
});

// ============================================================================
// 240Hz SPRING TRACKS & STEP INTERPOLATION
// ============================================================================
function springTrack(t0, t1, target, freq = 5.2, zeta = 0.64) {
  const n = Math.max(2, Math.ceil((t1 - t0) * 240) + 1);
  const raw = Array.from({ length: n }, (_, i) => target(t0 + i / 240));
  const out = springSim(raw, freq, zeta, 240).out;
  return t => out[clamp(Math.round((t - t0) * 240), 0, out.length - 1)];
}

const idleHip = springTrack(0, 60.8, t => Math.sin(t * 2.2) * 0.009, 4.3, 0.72);
const idleYaw = springTrack(0, 60.8, t => -0.10 + Math.sin(t * 1.6) * 0.055, 3.4, 0.72);
const idleHeadYaw = springTrack(0, 60.8, t => 0.12 * Math.sin(t * 1.35), 4.0, 0.68);

// Scene 1 springs
const entryCR = springTrack(0.06, 1.10, t => (t < 0.12 ? 0 : 1), 5.6, 0.56);
const podiumPoint = springTrack(0.08, 15.1, t => (t < 0.34 ? 0 : t < 14.32 ? 1 : 0), 4.6, 0.66);
const zeroCross = springTrack(14.1, 15.1, t => (t < 14.36 ? 0 : 1), 5.4, 0.62);
const s1GoalGlow = springTrack(1.9, 3.2, t => (t < 2.37 ? 0 : 1), 5.8, 0.54);

// Scene 2 springs: 3 legends drop sequentially, then CR7 slams scale to -12 deg with inertial overshoot
const legendStarts = [16.69, 17.90, 18.71, 20.75];
const legendPop = legendStarts.map((at, idx) =>
  springTrack(at - 0.04, at + 0.85, t => (t < at ? 0 : 1), idx === 3 ? 6.2 : 5.6, idx === 3 ? 0.50 : 0.56)
);
const siuuuArms = springTrack(20.5, 23.8, t => (t < 20.75 ? 0 : 1), 5.4, 0.52);
const scaleTrack = springTrack(
  15.1, 23.8,
  t => (
    t < 16.69 ? 0 :
    t < 17.90 ? (Math.PI * 3.5 / 180) :
    t < 18.71 ? (Math.PI * 7.0 / 180) :
    t < 20.75 ? (Math.PI * 10.5 / 180) :
                (-Math.PI * 12.0 / 180)
  ),
  3.5, 0.47
);

// Scene 3 springs
const s3ShatterSwing = springTrack(32.1, 36.85, t => (t < 32.34 ? 0 : t < 33.4 ? 1.0 : 0.35), 5.2, 0.56);
const s3FistRaise = springTrack(33.2, 36.85, t => (t < 33.8 ? 0 : 1), 4.8, 0.60);
const s3BoardPop = springTrack(32.28, 33.3, t => (t < 32.34 ? 0 : 1), 5.6, 0.55);
const s3Warm = springTrack(32.2, 34.4, t => (t < 32.34 ? 0 : 1), 3.2, 0.72);

// Scene 4 springs & true 4-step climbing trajectory
const rampPop = [37.75, 40.80].map(at => springTrack(at - 0.04, at + 0.72, t => (t < at ? 0 : 1), 5.5, 0.58));
// Exact step arrival timestamps [appear_step1, start_climb, hit_step2, hit_step3, hit_step4]
const mbappeTimes = [37.75, 38.00, 38.76, 39.53, 40.30];
const haalandTimes = [40.80, 41.50, 42.00, 43.50, 45.20];

function climbTrajectory(prefix, times, t) {
  const pts = [1, 2, 3, 4].map(s => anchor(ramps, `stand_${prefix}_${s}`));
  if (t <= times[1]) return { pos: pts[0], climbing: 0, progress: 0 };
  if (t >= times[4]) return { pos: pts[3], climbing: 0, progress: 1 };
  const segStarts = [times[1], times[2], times[3]];
  const segEnds = [times[2], times[3], times[4]];
  let seg = 0;
  if (t >= segStarts[2]) seg = 2;
  else if (t >= segStarts[1]) seg = 1;
  const uRaw = clamp((t - segStarts[seg]) / Math.max(0.05, segEnds[seg] - segStarts[seg]), 0, 1);
  const u = uRaw * uRaw * (3 - 2 * uRaw);
  const pos = pts[seg].clone().lerp(pts[seg + 1], u);
  // Subtle natural step-up arc over each riser
  pos.y += Math.sin(uRaw * Math.PI) * 0.055;
  return { pos, climbing: 1, progress: (seg + u) / 3 };
}

// Scene 5 springs
const s5CrPop = springTrack(46.46, 47.25, t => (t < 46.52 ? 0 : 1), 5.4, 0.58);
const finalCheer = springTrack(46.48, 58.3, t => (t < 48.32 ? 0 : t < 50.35 ? 1 : 0.18), 4.8, 0.58);
const screen1000Pop = springTrack(48.30, 49.10, t => (t < 48.35 ? 0 : 1), 6.2, 0.52);
const messiPop = springTrack(50.44, 51.25, t => (t < 50.48 ? 0 : 1), 5.4, 0.58);

// Cast imported directly from shared ./characters/roster.js
const { CR7: cr, R9: r9, HENRY: henry, ZIDANE: zidane, MBAPPE: mbappe, HAALAND: haaland, MESSI: messi } = ROSTER;

// ============================================================================
// SHADOW RIGS (WITH ndSkip = true AND PER-FRAME VISIBILITY RESET — ZERO GHOSTS!)
// ============================================================================
let activePuppets = [];
const footShadows = new Map();
const shadowRigs = new Map();

const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 128;
const shadowCtx = shadowCanvas.getContext('2d');
const shadowGrad = shadowCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
shadowGrad.addColorStop(0, 'rgba(10, 14, 24, 0.64)');
shadowGrad.addColorStop(0.5, 'rgba(10, 14, 24, 0.34)');
shadowGrad.addColorStop(1, 'rgba(10, 14, 24, 0)');
shadowCtx.fillStyle = shadowGrad;
shadowCtx.fillRect(0, 0, 128, 128);
const shadowMap = new THREE.CanvasTexture(shadowCanvas);
const shadowGeometry = new THREE.PlaneGeometry(1, 0.58);
const shadowMaterial = new THREE.MeshBasicMaterial({
  map: shadowMap, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide
});

function hideAllActorShadows() {
  for (const sr of shadowRigs.values()) {
    sr.cyls.forEach(m => { m.visible = false; });
    sr.ball.visible = false;
  }
  for (const sh of footShadows.values()) {
    sh.visible = false;
  }
}

function actor(cfg, p, t, phase = 0, walk = 0, celebrate = 0, parent = null, opt = {}) {
  const sc = opt.scale ?? 1;
  const Cfg = sc === 1 ? cfg : { ...cfg, scale: cfg.scale * sc };
  const yaw = opt.yaw ?? (idleYaw(t) + Math.sin(t * 1.7 + phase) * 0.025);
  const cel = opt.celebrate ?? celebrate;
  const handL = typeof opt.handL === 'function' ? opt.handL(t) : (opt.handL ||
    (cel > 0 ? V(p.x - 0.22 - cel * 0.17, p.y + 0.64 + cel * 0.88, p.z + 0.10) : undefined));
  const handR = typeof opt.handR === 'function' ? opt.handR(t) : (opt.handR ||
    (cel > 0 ? V(p.x + 0.22 + cel * 0.17, p.y + 0.64 + cel * 0.88, p.z + 0.10) : undefined));

  const J = buildStandingPuppet({
    cfg: Cfg,
    posX: p.x,
    posZ: p.z,
    yBase: p.y,
    yaw,
    hyaw: opt.hyaw ?? (yaw + idleHeadYaw(t) + Math.sin(t * 1.3 + phase) * 0.035),
    handL,
    handR,
    footL: typeof opt.footL === 'function' ? opt.footL(t) : opt.footL,
    footR: typeof opt.footR === 'function' ? opt.footR(t) : opt.footR,
    hipDy: opt.hipDy ?? (idleHip(t) + Math.sin(t * 2.1 + phase) * 0.004),
    lean: opt.lean ?? (0.035 + walk * 0.04),
    walkPhase: opt.walkPhase ?? (t * 1.7 + phase),
    walkAmp: opt.walkAmp ?? walk,
    face: {
      mouth: 'smile',
      eye: 1,
      brow: 0.32,
      lookX: Math.sin(t * 1.15 + phase) * 0.22,
      ...(opt.face || {}),
      blink: periodicBlink(t, 3.3, phase + 0.4, opt.blinkTimes || opt.face?.blinkTimes || [])
    },
    lightPos: V(p.x + faceLightDir.x * 4, p.y + faceLightDir.y * 4, p.z + faceLightDir.z * 4)
  });
  if (opt.stretchExtra) J.stretch = clamp((J.stretch || 0) + opt.stretchExtra, -0.14, 0.16);

  if (parent) {
    parent.updateMatrixWorld(true);
    const key = parent.uuid + ':' + cfg.detail + ':' + phase;
    let sr = shadowRigs.get(key);
    if (!sr) {
      sr = makeShadowRig(THREE, parent);
      shadowRigs.set(key, sr);
    }
    sr.cyls.forEach(m => { m.visible = true; });
    sr.ball.visible = true;
    updateShadowRig(THREE, sr, J);

    let sh = footShadows.get(key);
    if (!sh) {
      sh = new THREE.Mesh(shadowGeometry, shadowMaterial);
      sh.rotation.x = -Math.PI / 2;
      sh.userData.ndSkip = true;
      sh.renderOrder = 1;
      parent.add(sh);
      footShadows.set(key, sh);
    }
    const lp = parent.worldToLocal(p.clone());
    sh.visible = true;
    sh.scale.set(0.72 * Cfg.scale, 0.44 * Cfg.scale, 1);
    sh.position.set(lp.x - faceLightDir.x * 0.18, lp.y + 0.022, lp.z - faceLightDir.z * 0.18);
  }
  activePuppets.push(J);
}

// ============================================================================
// MAIN FRAME STATE
// ============================================================================
function state(i, k) {
  const t = getFX() / FPS;
  const wide = window._VW > window._VH;
  activePuppets = [];
  hideAllActorShadows();

  // ---- SCENE 1 UPDATES (0.00s - 15.10s) ----
  // Screen synced to voice: "992" -> rolls 1.96-2.37s to "1,000?" -> "497 WORLD CUP" at 7.80s ("four hundred and ninety-seven") -> "0 PLAYERS" at 14.36s ("Zero.")
  const scrIdx =
    t < 1.96 ? 0 :
    t < 2.04 ? 1 :
    t < 2.13 ? 2 :
    t < 2.21 ? 3 :
    t < 2.29 ? 4 :
    t < 2.37 ? 5 :
    t < 7.80 ? 6 :
    t < 14.36 ? 7 : 8;
  countScreens.forEach((o, idx) => { o.visible = (idx === scrIdx); });

  s1Spot.intensity = t >= 0.10 ? (t < 6.30 ? 2.2 + 0.8 * s1GoalGlow(t) : t < 14.36 ? 1.9 : 1.15) : 0;
  updateLandingRing(s1RingCR, -1.32, 0, 0.55, t, 0.12, 0.68);

  // Single ball on tabletop until 1.75s ("hits"), then 1,000-ball tall stack builds ON THE TABLE (1.75s -> 2.60s, "hits one thousand")!
  heroTableBall.visible = (t >= 0.12 && t < 1.82);
  const showBallStack = (i === 0 && t >= 1.75);
  ballShellIM.visible = showBallStack;
  ballPatchIM.visible = showBallStack;
  if (showBallStack) {
    const bm = new THREE.Matrix4();
    const bPos = new THREE.Vector3();
    const bSc = new THREE.Vector3();
    for (let idx = 0; idx < 1000; idx++) {
      const sl = ballSlots[idx];
      const start = 1.75 + 0.78 * (idx / 999);
      const dt = t - start;
      let s = 0.001;
      if (dt > 0) {
        const u = clamp(dt / 0.16, 0, 1);
        s = u < 1
          ? Math.max(0.001, u * 1.15)
          : 1.0 + 0.15 * Math.exp(-9 * (dt - 0.16)) * Math.cos(16 * (dt - 0.16));
      }
      bPos.set(ballStackX + sl.x, sl.y, ballStackZ + sl.z);
      bSc.set(s, s, s);
      bm.compose(bPos, ballQuats[idx], bSc);
      ballShellIM.setMatrixAt(idx, bm);
      ballPatchIM.setMatrixAt(idx, bm);
    }
    ballShellIM.instanceMatrix.needsUpdate = true;
    ballPatchIM.instanceMatrix.needsUpdate = true;
  }

  // 497-World-Cup tall stack builds ON THE TABLE right when narrator says "four hundred and ninety-seven" (7.80s -> 9.05s), off at 14.36s ("Zero.")
  const cupReveal = t >= 7.80 && t < 14.36;
  cupWallLight.intensity = cupReveal ? 2.2 * sm(7.80, 8.95, t) : 0;
  cupWalls.forEach((im, wi) => {
    im.visible = cupReveal;
    if (!cupReveal) return;
    const m = new THREE.Matrix4(), tr = new THREE.Matrix4();
    const cPos = new THREE.Vector3(), cSc = new THREE.Vector3();
    const source = cupMeshMatrices[wi];
    for (let idx = 0; idx < 497; idx++) {
      const sl = cupSlots[idx];
      const start = 7.80 + 1.18 * (idx / 496);
      const dt = t - start;
      let s = 0.001;
      if (dt > 0) {
        const u = clamp(dt / 0.18, 0, 1);
        const pop = u < 1
          ? Math.max(0.001, u * 1.15)
          : 1.0 + 0.15 * Math.exp(-9 * (dt - 0.18)) * Math.cos(16 * (dt - 0.18));
        s = cupScale * pop;
      }
      cPos.set(cupStackX + sl.x, sl.y, cupStackZ + sl.z);
      cSc.set(s, s, s);
      tr.compose(cPos, cupQuats[idx], cSc);
      m.multiplyMatrices(tr, source);
      im.setMatrixAt(idx, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });

  // ---- SCENE 2 UPDATES (15.10s - 23.80s) ----
  const tilt = scaleTrack(t);
  pivot.rotation.z = tilt;
  pans.forEach(p => { p.rotation.z = -tilt; });
  scoreLeft.visible = (t >= 18.71 && t < 23.80);
  scoreRight.visible = (t >= 20.75 && t < 23.80);

  // Impact camera shakes (single crisp frame trigger only, SKILL.md rule)
  if (Math.abs(t - 14.36) < 0.52 / FPS) shake(0.016);
  if (Math.abs(t - 20.75) < 0.52 / FPS) shake(0.018);
  if (Math.abs(t - 32.34) < 0.52 / FPS) shake(0.020);

  // ---- SCENE 3 UPDATES (23.80s - 36.85s) ----
  // Progressive carved inscription glow: "2022 •" at 25.63s -> "16 GOALS" at 28.98s
  const glow2022 = sm(25.50, 26.25, t);
  const glow16 = sm(28.55, 29.30, t);
  const preCrack = sm(31.85, 32.33, t);
  letterMatsLeft.forEach(m => { m.emissiveIntensity = 0.08 + 0.85 * glow2022; });
  letterMatsRight.forEach(m => { m.emissiveIntensity = 0.08 + 0.88 * glow16; });
  crackMats.forEach(m => { m.emissiveIntensity = 1.35 * preCrack; });

  // Gravity + floor bounce + settled rest physics for shattered stone shards (floor y = 0.12)
  const burst = t < 32.34 ? 0 : (t - 32.34);
  for (const s of shards) {
    const pos = s.p.clone();
    const qInv = s.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    let spinT = 0;
    if (burst > 0) {
      const g = 26.0;
      const floorY = 0.12;
      const h0 = Math.max(0.02, s.p.y - floorY);
      const tHit1 = (s.vy + Math.sqrt(s.vy * s.vy + 2 * g * h0)) / g;
      const vyImpact = Math.sqrt(s.vy * s.vy + 2 * g * h0);
      const vyBounce = 0.16 * vyImpact;
      const tBounceDur = (2 * vyBounce) / g;
      const tSettle = tHit1 + tBounceDur;

      const moveT = Math.min(burst, tHit1) + Math.max(0, Math.min(burst, tSettle) - tHit1) * 0.35;
      pos.x += s.vx * moveT;
      pos.z += s.vz * moveT;

      if (burst < tHit1) {
        pos.y = s.p.y + s.vy * burst - 0.5 * g * burst * burst;
        spinT = burst;
      } else if (burst < tSettle) {
        const tb = burst - tHit1;
        pos.y = Math.max(floorY, floorY + vyBounce * tb - 0.5 * g * tb * tb);
        spinT = tHit1 + tb * 0.35;
      } else {
        pos.y = floorY;
        spinT = tHit1 + tBounceDur * 0.35;
      }
    }
    s.o.position.copy(s.parent.worldToLocal(pos));
    const spinQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(s.spinX * spinT, 0, s.spinZ * spinT)
    );
    s.o.quaternion.copy(qInv.multiply(s.q).multiply(spinQ));
  }

  rain.visible = (t >= 23.80 && t < 32.34);
  if (rain.visible) {
    for (let j = 0; j < RAIN_N; j++) {
      const rx = ((j * 73.31) % 16) - 8.0;
      const rz = -1.8 + ((j * 17.13) % 4.2);
      const ry = (((j * 13.71 - t * 6.4) % 7.2) + 7.2) % 7.2;
      rainBuf.set([rx, ry, rz, rx - 0.06, ry + 0.24, rz], j * 6);
    }
    rainGeo.attributes.position.needsUpdate = true;
    rainGeo.computeBoundingSphere();
  }

  const warmU = s3Warm(t);
  s3GoldLight.intensity = 3.4 * warmU;
  s3WarmLight.intensity = 1.45 * warmU;
  s3BoardPool.intensity = 1.35 * warmU;
  s3WarmFloorDisc.visible = warmU > 0.02;
  s3BoardFloorDisc.visible = warmU > 0.02;
  if (s3CoolBeam.material?.uniforms?.op) s3CoolBeam.material.uniforms.op.value = 0.13 * (1 - warmU * 0.75);
  if (s3WarmBeamL.material?.uniforms?.op) s3WarmBeamL.material.uniforms.op.value = 0.15 * warmU;
  if (s3WarmBeamR.material?.uniforms?.op) s3WarmBeamR.material.uniforms.op.value = 0.15 * warmU;

  recordGroup.visible = (t >= 32.34 && t < 36.85);
  if (recordGroup.visible) {
    const bp = clamp(s3BoardPop(t), 0.001, 1.08);
    recordGroup.scale.set(bp, bp, 1);
    // Odometer roll +0 -> +170 GOALS (locks at 34.42s "hundred and seventy"), flashes at 35.92s to "992 • 8 TO GO"
    const rIdx =
      t < 32.65 ? 0 :
      t < 32.95 ? 1 :
      t < 33.30 ? 2 :
      t < 34.40 ? 3 :
      t < 35.92 ? 4 : 5;
    recordScreens.forEach((o, idx) => { o.visible = (idx === rIdx); });
    const flashPulse = (t >= 35.92 && t < 36.28) ? Math.sin(((t - 35.92) / 0.36) * Math.PI) : 0;
    goldFrameMat.emissiveIntensity = 0.28 + 0.65 * flashPulse;
  }

  // ---- SCENE 5 UPDATES (46.48s - 58.30s) ----
  const lit1000 = t >= 48.35;
  screen1000Dim.visible = !lit1000;
  screen1000Lit.visible = lit1000;
  if (lit1000) {
    const sc1000 = 0.92 + 0.08 * clamp(screen1000Pop(t), 0, 1.16);
    screen1000Lit.scale.set(sc1000, sc1000, 1);
  }
  const lit937 = t >= 50.48;
  screen937Dim.visible = !lit937;
  screen937Lit.visible = lit937;

  s5GoldPulse.intensity = lit1000 ? 1.5 + 1.8 * Math.exp(-Math.max(0, t - 48.35) * 2.2) : 0.3;
  summitHalo.material.opacity = lit1000 ? 0.72 : 0.44;

  // Kick ball trajectory at 48.10s: arcs cleanly UP-RIGHT-FORWARD away from CR7 (never through his body!)
  kickBall.visible = (t >= 46.52 && t < 49.65);
  if (kickBall.visible) {
    const u = sm(48.12, 48.95, t);
    kickBall.position.set(
      0.24 + u * 1.65,
      5.24 + u * 2.25 - u * u * 0.35,
      0.60 + u * 0.62
    );
    kickBall.rotation.set(u * 6.5, u * 3.0, -u * 5.2);
  }

  // Background twinkling camera flashes ("with the cameras rolling" 48.38s - 50.25s)
  for (const cf of cameraFlashes) {
    const dt = t - cf.t0;
    const pulse = (dt >= 0 && dt < 0.42) ? Math.sin((dt / 0.42) * Math.PI) :
                  (dt >= 0.62 && dt < 0.98) ? 0.75 * Math.sin(((dt - 0.62) / 0.36) * Math.PI) : 0;
    cf.m.visible = pulse > 0.02;
    if (cf.m.visible) {
      cf.m.material.opacity = pulse * 0.85;
      const sc = 0.55 + 0.65 * pulse;
      cf.m.scale.set(sc, sc, 1);
    }
  }

  // ==========================================================================
  // PER-SCENE ACTORS & CAMERA PATHS
  // ==========================================================================
  if (i === 0) {
    // SCENE 1: MUSEUM OF RECORDS & 497 WORLD CUP WALL
    const pop = clamp(entryCR(t), 0, 1.12);
    if (t >= 0.10 && pop > 0.02) {
      const dropY = t < 0.38 ? 0.46 * (1 - sm(0.12, 0.38, t)) : 0;
      const landSquash = (t >= 0.30 && t < 0.78)
        ? -0.09 * Math.sin(((t - 0.30) / 0.48) * Math.PI * 2) * Math.exp(-(t - 0.30) * 5)
        : 0;
      const pt = clamp(podiumPoint(t), 0, 1.05);
      const crX = -1.32, crZ = 0.55;
      const cross = clamp(zeroCross(t), 0, 1.05);
      // Right hand points directly toward the "992" / "1,000?" podium screen; at 14.36s crosses arms across chest!
      const hR = V(crX + 0.22, 0.66, crZ + 0.12)
        .lerp(V(-0.56, 0.78, 0.76), pt)
        .lerp(V(crX - 0.14, 0.89, crZ + 0.24), cross);
      const hL = V(crX - 0.22, 0.65, crZ + 0.10)
        .lerp(V(crX + 0.15, 0.91, crZ + 0.26), cross);

      const lookWall = (t >= 7.75 && t < 9.6) ? 0.30 : 0.22;
      actor(cr, V(crX, dropY, crZ), t, 0, 0, 0, halls[0], {
        scale: pop,
        stretchExtra: landSquash,
        hipDy: idleHip(t) + landSquash * 0.28,
        yaw: t >= 14.36 ? -0.04 : -0.12,
        hyaw: (t >= 7.75 && t < 9.6) ? 0.14 : -0.04,
        handL: hL,
        handR: hR,
        face: t >= 14.36
          ? { mouth: 'smirk', browL: 0.68, browR: 0.08, angL: -0.22, angR: 0.30, lookX: 0.10 }
          : (t >= 2.37 && t < 5.8)
          ? { mouth: 'smile', brow: 0.50, lookX: 0.22 }
          : { mouth: 'smirk', brow: 0.44, lookX: lookWall },
        blinkTimes: [0.14, 1.80, 2.37, 7.80, 14.36]
      });
    }

    const s1Keys = wide
      ? [
          [0.00, [0.05, 1.88, 8.6, 0.02, 1.65, 0.0]],
          [0.14, [0.08, 2.02, 9.4, 0.05, 1.82, 0.0]],
          [0.48, [0.16, 2.04, 9.6, 0.15, 1.84, 0.0]],
          [0.72, [0.16, 2.04, 9.6, 0.15, 1.84, 0.0]],
          [0.88, [-0.08, 1.88, 8.6, -0.10, 1.66, 0.0]],
          [1.00, [-0.08, 1.88, 8.6, -0.10, 1.66, 0.0]]
        ]
      : [
          [0.00, [0.04, 1.82, 8.3, 0.00, 1.58, 0.0]],
          [0.14, [0.08, 1.96, 8.9, 0.06, 1.76, 0.0]],
          [0.48, [0.18, 1.98, 9.2, 0.18, 1.78, 0.0]],
          [0.72, [0.18, 1.98, 9.2, 0.18, 1.78, 0.0]],
          [0.88, [-0.06, 1.84, 8.4, -0.08, 1.62, 0.0]],
          [1.00, [-0.06, 1.84, 8.4, -0.08, 1.62, 0.0]]
        ];
    viewPath('s1', s1Keys, k, 44, 5);

  } else if (i === 1) {
    // SCENE 2: GIANT BALANCE SCALE — 3 LEGENDS (981) vs CR7 ALONE (992+)
    halls[1].updateMatrixWorld(true);
    const leftCenter = anchor(scale, 'pan_left_slot_2');
    const rightCenter = anchor(scale, 'pan_right_slot_1');
    const slotPositions = [
      leftCenter.clone().add(V(-0.58, 0, 0)), // R9 neatly inside left pan
      leftCenter.clone(),                     // Thierry Henry center
      leftCenter.clone().add(V( 0.58, 0, 0)), // Zinedine Zidane right
      rightCenter.clone()                     // CR7 right pan
    ];
    const castList = [r9, henry, zidane, cr];

    castList.forEach((c, j) => {
      const at = legendStarts[j];
      updateLandingRing(s2Rings[j], slotPositions[j].x - 80, slotPositions[j].y, slotPositions[j].z, t, at, j === 3 ? 0.72 : 0.58);
      const pop = clamp(legendPop[j](t), 0, 1.14);
      if (t < at - 0.01 || pop < 0.02) return;

      const basePos = slotPositions[j];
      const dropDur = j === 3 ? 0.22 : 0.26;
      const drop = t < at + dropDur ? (j === 3 ? 0.86 : 0.66) * (1 - sm(at, at + dropDur, t)) : 0;
      const shocked = j < 3 && t >= 20.75;
      const tossJolt = shocked ? 0.14 * Math.sin((t - 20.75) * 13) * Math.exp(-(t - 20.75) * 3.0) : 0;
      const landSquash = (t >= at + dropDur * 0.7 && t < at + 0.68)
        ? -0.09 * Math.sin(((t - at) * 16)) * Math.exp(-(t - at) * 4.5)
        : 0;

      const p = V(basePos.x, basePos.y + drop + Math.max(0, tossJolt), basePos.z);
      let handL, handR, footL, footR;
      if (j === 3) {
        // CR7 iconic "SIUUU" wide-arm power landing stance!
        const su = clamp(siuuuArms(t), 0, 1.08);
        footL = V(p.x - 0.145, p.y + 0.042, p.z + 0.02);
        footR = V(p.x + 0.145, p.y + 0.042, p.z + 0.02);
        handL = V(p.x - 0.18, p.y + 0.86, p.z + 0.10).lerp(V(p.x - 0.43, p.y + 0.56, p.z + 0.18), su);
        handR = V(p.x + 0.18, p.y + 0.86, p.z + 0.10).lerp(V(p.x + 0.43, p.y + 0.56, p.z + 0.18), su);
      } else if (shocked) {
        // Legends startled outward when tossed upward!
        const flail = Math.exp(-(t - 20.75) * 2.4) * 0.18;
        handL = V(p.x - 0.22 - flail, p.y + 0.72 + flail * 1.1, p.z + 0.12);
        handR = V(p.x + 0.22 + flail, p.y + 0.72 + flail * 1.1, p.z + 0.12);
      } else if (j === 0) {
        // R9 friendly #1 gesture
        handR = V(p.x + 0.24, p.y + 0.92, p.z + 0.16);
      } else if (j === 1) {
        // Henry cool relaxed stance
        handL = V(p.x - 0.21, p.y + 0.64, p.z + 0.08);
        handR = V(p.x + 0.21, p.y + 0.64, p.z + 0.08);
      }

      actor(c, p, t, j * 0.67, 0, 0, halls[1], {
        scale: pop,
        stretchExtra: landSquash,
        yaw: shocked ? 0.22 : (j === 3 ? -0.18 : 0.04),
        hyaw: shocked ? 0.36 : (j === 3 ? -0.10 : 0.06),
        hipDy: 0.032 * Math.sin((t - at) * 14) * Math.exp(-Math.max(0, t - at) * 3.2),
        handL, handR, footL, footR,
        face: shocked
          ? { mouth: 'surprise', wide: true, brow: 0.48, lookX: 0.85, lookY: -0.12 }
          : j === 3
          ? { mouth: t < 21.3 ? 'cheer' : 'smirk', brow: 0.52, lookX: -0.22 }
          : j === 1
          ? { mouth: 'smirk', brow: 0.30, lookX: 0.08 }
          : { mouth: 'smile', brow: 0.34, lookX: 0.06 },
        blinkTimes: [at, 20.75]
      });
    });

    const s2Keys = wide
      ? [
          [0.00, [-0.5, 2.75, 11.2, -0.5, 2.35, 0]],
          [0.18, [-1.2, 2.55, 10.4, -1.3, 2.15, 0]],
          [0.50, [-1.2, 2.45, 10.4, -1.3, 2.00, 0]],
          [0.61, [ 1.0, 2.45, 10.4,  1.1, 2.05, 0]],
          [0.69, [ 0.0, 2.85, 11.5,  0.0, 2.50, 0]],
          [1.00, [ 0.0, 2.85, 11.5,  0.0, 2.50, 0]]
        ]
      : [
          [0.00, [-0.60, 2.75, 12.8, -0.60, 2.40, 0]],
          [0.18, [-1.45, 2.55, 11.4, -1.55, 2.12, 0]],
          [0.50, [-1.45, 2.45, 11.4, -1.55, 1.98, 0]],
          [0.61, [ 0.95, 2.45, 11.4,  1.05, 2.05, 0]],
          [0.69, [ 0.00, 2.88, 14.15, 0.00, 2.50, 0]],
          [1.00, [ 0.00, 2.88, 14.15, 0.00, 2.50, 0]]
        ];
    viewPath('s2', s2Keys, k, 44, 5);

  } else if (i === 2) {
    // SCENE 3: 2022 RAINY SLAB ("2022 • 16 GOALS") SHATTERS INTO "+170 GOALS" / "992 • 8 TO GO"
    const crX = 160 - 1.48, crZ = 0.95;
    const beforeBurst = t < 32.34;
    const swing = clamp(s3ShatterSwing(t), 0, 1.15);
    const raise = clamp(s3FistRaise(t), 0, 1.10);

    // Before 32.34s: dejected low arms; at 32.34s: forceful outward power swing; then triumphant raised fist!
    const hR = beforeBurst
      ? V(crX + 0.21, 0.56, crZ + 0.06)
      : V(crX + 0.21, 0.62, crZ + 0.10)
          .lerp(V(crX + 0.56, 1.06, crZ + 0.26), swing)
          .lerp(V(crX + 0.30, 1.62, crZ + 0.18), raise);
    const hL = beforeBurst
      ? V(crX - 0.20, 0.56, crZ + 0.05)
      : V(crX - 0.22, 0.68, crZ + 0.12);

    actor(cr, V(crX, 0, crZ), t, 0, 0, 0, halls[2], {
      lean: beforeBurst ? 0.15 : 0.045,
      yaw: beforeBurst ? 0.06 : 0.14,
      hyaw: beforeBurst ? 0.02 : 0.18,
      hipDy: beforeBurst
        ? -0.020 + Math.sin(t * 1.4) * 0.004
        : 0.028 * Math.sin((t - 32.34) * 12) * Math.exp(-Math.max(0, t - 32.34) * 2.2) + idleHip(t),
      handL: hL,
      handR: hR,
      face: beforeBurst
        ? { mouth: 'frown', curve: -0.36, brow: -0.18, ang: -0.24, lookY: -0.34, lookX: 0.10 }
        : (t >= 35.92)
        ? { mouth: 'cheer', brow: 0.54, ang: 0.18, lookY: 0.06, lookX: 0.14 }
        : { mouth: 'smirk', brow: 0.50, ang: 0.24, lookY: 0.06, lookX: 0.18 },
      blinkTimes: [25.63, 28.98, 32.34, 35.92]
    });

    // Elevated camera y (~2.40) keeps CR7's head completely BELOW the "2022 • 16 GOALS" carved letters with wide 9:16 side margins!
    const s3Keys = wide
      ? [
          [0.00, [-0.10, 2.34, 9.2, -0.05, 1.36, 0]],
          [0.48, [-0.12, 2.30, 8.8, -0.06, 1.36, 0]],
          [0.68, [-0.04, 1.92, 9.1, -0.04, 1.38, 0]],
          [1.00, [-0.06, 1.88, 9.3, -0.06, 1.36, 0]]
        ]
      : [
          [0.00, [-0.10, 2.42, 10.8, -0.04, 1.38, 0]],
          [0.48, [-0.12, 2.38, 10.3, -0.06, 1.38, 0]],
          [0.68, [-0.05, 1.94, 10.5, -0.04, 1.38, 0]],
          [1.00, [-0.06, 1.90, 10.7, -0.05, 1.36, 0]]
        ];
    viewPath('s3', s3Keys, k, 44, 5);

  } else if (i === 3) {
    // SCENE 4: MBAPPE & HAALAND CLIMBING THE 4-STEP RECORD RAMPS
    halls[3].updateMatrixWorld(true);
    const mStepLightTimes = [37.75, 38.72, 39.48, 40.25];
    const hStepLightTimes = [40.80, 42.00, 43.50, 45.20];

    for (let step = 0; step < 4; step++) {
      const mu = sm(mStepLightTimes[step], mStepLightTimes[step] + 0.18, t);
      stepPlatesDim[0][step].visible = mu < 0.5;
      stepPlatesLit[0][step].visible = mu >= 0.5;
      stepRimBars[0][step].material.opacity = 0.92 * mu;
      rampLights[0][step].intensity = 1.15 * mu;

      const hu = sm(hStepLightTimes[step], hStepLightTimes[step] + 0.18, t);
      stepPlatesDim[1][step].visible = hu < 0.5;
      stepPlatesLit[1][step].visible = hu >= 0.5;
      stepRimBars[1][step].material.opacity = 0.92 * hu;
      rampLights[1][step].intensity = 1.15 * hu;
    }

    const mStartPos = anchor(ramps, 'stand_mbappe_1');
    const hStartPos = anchor(ramps, 'stand_haaland_1');
    updateLandingRing(s4Rings[0], mStartPos.x - 240, mStartPos.y, mStartPos.z, t, 37.75, 0.56);
    updateLandingRing(s4Rings[1], hStartPos.x - 240, hStartPos.y, hStartPos.z, t, 40.80, 0.56);

    if (t >= 37.75) {
      const { pos, climbing, progress } = climbTrajectory('mbappe', mbappeTimes, t);
      const walkAmp = climbing ? 0.78 : 0;
      const pant = !climbing && t >= 40.30 ? Math.sin((t - 40.30) * 5.2) * 0.014 : 0;
      actor(mbappe, pos, t, 0, walkAmp, 0, halls[3], {
        scale: clamp(rampPop[0](t), 0, 1.10),
        walkPhase: (t - 38.00) * 1.95,
        lean: 0.08 + progress * 0.18 + (climbing ? 0.04 : -0.04),
        hipDy: idleHip(t) + pant,
        yaw: 0.05,
        face: {
          mouth: climbing ? 'grit' : 'frown',
          curve: -0.28,
          brow: -0.14,
          ang: 0.30,
          sweat: t >= 38.55,
          lookX: 0.06,
          lookY: climbing ? 0.14 : -0.10
        },
        blinkTimes: [37.75, 39.48, 40.32]
      });
    }

    if (t >= 40.80) {
      const { pos, climbing, progress } = climbTrajectory('haaland', haalandTimes, t);
      const walkAmp = climbing ? 0.85 : 0;
      const pant = !climbing && t >= 45.20 ? Math.sin((t - 45.20) * 5.0) * 0.016 : 0;
      actor(haaland, pos, t, 1.1, walkAmp, 0, halls[3], {
        scale: clamp(rampPop[1](t), 0, 1.10),
        walkPhase: (t - 41.50) * 1.65,
        lean: 0.09 + progress * 0.21 + (climbing ? 0.05 : -0.04),
        hipDy: idleHip(t) + pant,
        yaw: -0.05,
        face: {
          mouth: climbing ? 'grit' : 'frown',
          curve: -0.32,
          brow: -0.16,
          ang: 0.34,
          sweat: t >= 41.95,
          lookX: -0.06,
          lookY: climbing ? 0.12 : -0.12
        },
        blinkTimes: [40.80, 42.00, 43.50, 45.20]
      });
    }

    const s4Keys = wide
      ? [
          [0.00, [-0.65, 1.85, 8.0, -0.55, 1.18, 0]],
          [0.36, [-0.60, 2.15, 8.2, -0.50, 1.45, 0]],
          [0.44, [ 0.65, 1.85, 8.0,  0.55, 1.18, 0]],
          [0.78, [ 0.25, 2.25, 8.3,  0.18, 1.48, 0]],
          [0.92, [ 0.00, 2.35, 8.5,  0.00, 1.48, 0]],
          [1.00, [ 0.00, 2.35, 8.5,  0.00, 1.48, 0]]
        ]
      : [
          [0.00, [-0.85, 1.88, 9.2, -0.72, 1.18, 0]],
          [0.36, [-0.78, 2.20, 9.3, -0.65, 1.48, 0]],
          [0.44, [ 0.85, 1.88, 9.2,  0.72, 1.18, 0]],
          [0.78, [ 0.32, 2.32, 9.5,  0.22, 1.50, 0]],
          [0.92, [ 0.00, 2.45, 9.6,  0.00, 1.48, 0]],
          [1.00, [ 0.00, 2.45, 9.6,  0.00, 1.48, 0]]
        ];
    viewPath('s4', s4Keys, k, 44, 5);

  } else if (i === 4) {
    // SCENE 5: 1,000 SUMMIT (CR7) vs 937 PLATFORM (MESSI)
    halls[4].updateMatrixWorld(true);
    updateLandingRing(s5RingCR, 0, 5.10, 0.34, t, 46.52, 0.62);

    const crPop = clamp(s5CrPop(t), 0, 1.10);
    if (t >= 46.50 && crPop > 0.02) {
      const cheer = clamp(finalCheer(t), 0, 1.05);
      // IK right leg swing for the 48.10s shot
      const kickSwing = sm(48.00, 48.12, t) * (1 - sm(48.26, 48.46, t));
      const windUp = sm(47.82, 47.98, t) * (1 - sm(48.00, 48.10, t));
      const footR = (windUp > 0.01 || kickSwing > 0.01)
        ? V(320 + 0.10, 5.14, 0.34)
            .add(V(-0.04 * windUp, 0.10 * windUp, -0.22 * windUp))
            .add(V(0.18 * kickSwing, 0.24 * kickSwing, 0.34 * kickSwing))
        : undefined;

      // After 50.48s, CR7 stands tall looking slightly down toward Messi with confident smirk
      const latePose = t >= 50.48;
      actor(cr, V(320, 5.10, 0.34), t, 0, 0, cheer, halls[4], {
        scale: crPop,
        yaw: -0.05,
        hyaw: latePose ? -0.02 : 0.04,
        footR,
        handL: latePose && cheer < 0.25 ? V(320 - 0.22, 5.10 + 0.66, 0.44) : undefined,
        handR: latePose && cheer < 0.25 ? V(320 + 0.22, 5.10 + 0.66, 0.44) : undefined,
        hipDy: t >= 48.10 && t < 50.2
          ? 0.042 * Math.sin((t - 48.10) * 10) * Math.exp(-(t - 48.10) * 2.0)
          : idleHip(t),
        face: (t >= 48.35 && t < 50.45)
          ? { mouth: 'cheer', brow: 0.54, lookY: 0.08 }
          : latePose
          ? { mouth: 'smirk', brow: 0.46, lookY: -0.24 }
          : { mouth: 'smirk', brow: 0.44, lookY: -0.08 },
        blinkTimes: [46.54, 48.35, 50.6]
      });
    }

    const mAnchor = anchor(tower, 'messi_anchor');
    updateLandingRing(s5RingMessi, mAnchor.x - 320, mAnchor.y, mAnchor.z, t, 50.48, 0.64);
    const mp = clamp(messiPop(t), 0, 1.10);
    if (t >= 50.48 && mp > 0.02) {
      const mDrop = t < 50.72 ? 0.36 * (1 - sm(50.48, 50.72, t)) : 0;
      const mPos = V(mAnchor.x, mAnchor.y + mDrop, mAnchor.z);
      actor(messi, mPos, t, 1.2, 0, 0, halls[4], {
        scale: mp,
        yaw: 0.04,
        hyaw: 0.02,
        lean: -0.03, // tilting slightly back to gaze up at the 1,000 summit!
        handL: V(mPos.x - 0.19, mPos.y + 0.63, mPos.z + 0.09),
        handR: V(mPos.x + 0.19, mPos.y + 0.63, mPos.z + 0.09),
        face: {
          mouth: 'line',
          curve: -0.06,
          brow: 0.05,
          ang: 0.34, // focused, determined serious brow — NO happy squint!
          lookY: 0.38,
          lookX: -0.04
        },
        blinkTimes: [50.48, 53.10, 55.72]
      });
    }

    // Precision camera keyframes:
    // - k=0.00..0.30 (46.48-50.0s): Hero shot of CR7 kicking on summit & "1,000" lighting up
    // - k=0.35..0.52 (50.6-52.6s): Lowers smoothly onto Messi's platform so Messi's shoes & "937" sit WELL ABOVE subtitles!
    // - k=0.60..1.00 (53.5-58.3s): Mathematically verified full vertical duel shot:
    //   * CR7 hair top >= 140px below HUD "1,000? vs 937" (exceeds 110px requirement)
    //   * Messi shoes >= 105px above 83.8% subtitle line (exceeds 90px requirement)
    const s5Keys = wide
      ? [
          [0.00, [0.45, 5.15,  9.2, 0, 4.75, 0.2]],
          [0.29, [0.35, 5.10,  9.4, 0, 4.75, 0.2]],
          [0.36, [0.35, 2.05,  8.4, 0, 1.48, 1.2]],
          [0.51, [0.30, 2.05,  8.5, 0, 1.48, 1.2]],
          [0.60, [0.55, 3.42, 17.35, 0, 3.12, 0.0]],
          [1.00, [0.75, 3.42, 17.45, 0, 3.12, 0.0]]
        ]
      : [
          [0.00, [0.45, 5.20, 10.2, 0, 4.70, 0.2]],
          [0.29, [0.35, 5.15, 10.4, 0, 4.70, 0.2]],
          [0.36, [0.35, 2.15,  9.2, 0, 1.48, 1.2]],
          [0.51, [0.30, 2.15,  9.3, 0, 1.48, 1.2]],
          [0.60, [0.55, 3.38, 15.15, 0, 3.15, 0.0]],
          [1.00, [0.75, 3.38, 15.25, 0, 3.15, 0.0]]
        ];
    viewPath('s5', s5Keys, k, 44, 5);

  } else {
    // End card black frame
    view('s5', [0, 3, 12, 0, 3, 0.5], [0, 3, 12, 0, 3, 0.5], 0, 44, 0, undefined, '_end_black');
  }
}

window.drawPuppets = function drawPuppets(g, f, W, H) {
  if (!activePuppets.length) return;
  camera.updateMatrixWorld();

  const proj = (p) => {
    const q = p.clone().project(camera);
    const d = Math.max(0.2, p.distanceTo(camera.position));
    return {
      x: (q.x + 1) * W / 2,
      y: (1 - q.y) * H / 2,
      s: (H / 2) / Math.tan(camera.fov * Math.PI / 360) / d,
      d
    };
  };

  // Sort back-to-front by hip distance so closer characters cleanly occlude further ones
  const sorted = [...activePuppets].sort((a, b) => proj(b.hip).d - proj(a.hip).d);

  for (const J of sorted) {
    g.save();
    g.globalAlpha = J.alpha ?? 1;

    // 1. Legs & seamless pelvis
    drawLegsAndPelvis(g, proj, J, DEFAULT_INK);

    // 2. Far arm -> 360-deg cylinder torso -> Neck -> Near arm
    const d0 = proj(J.arms[0][0]).d, d1 = proj(J.arms[1][0]).d;
    const farIdx = d0 > d1 ? 0 : 1, nearIdx = 1 - farIdx;

    drawArm(g, proj, J.arms[farIdx], J, farIdx, !J.cfg.silhouette, W, H, DEFAULT_INK);
    drawTorso(g, proj, camera, J, DEFAULT_INK);

    const pC = proj(J.chest), pH = proj(J.head);
    const nw = 0.088 * J.cfg.scale * pC.s;
    g.lineCap = 'round';
    g.strokeStyle = DEFAULT_INK; g.lineWidth = nw + 11;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();
    g.strokeStyle = J.cfg.skin; g.lineWidth = nw;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();

    drawArm(g, proj, J.arms[nearIdx], J, nearIdx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    // 3. 360-deg spherical head with directional light shading & rim light
    drawHead(g, proj, camera, J.lightPos, J, J.face, DEFAULT_INK);

    g.restore();
  }
};

boot(FR, state, { smoothHalfWin: 2, flashScenes: [] });
