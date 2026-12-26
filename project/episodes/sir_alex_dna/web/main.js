import {
  THREE, P, G, C, cv, TM, BASIC, add, bx, rbx, cy, cshad, sunBeam, warmPool, LT,
  camera, getFX, cl, ez, mix, registerSets, view, viewPath, shake, boot
} from './engine.js';
import {
  DEFAULT_INK, springSim, makeShadowRig, updateShadowRig,
  drawLegsAndPelvis, drawArm, drawTorso, drawHead
} from './puppet25d.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import {
  BASE_PUPPET, ROSTER, heightScale, buildStandingPuppet, buildSeatedPuppet, periodicBlink,
  arcReach, slamMotion, snapZoom, naturalArms
} from './characters/roster.js';
import { LIGHT_PRESETS, ENV_LIGHTS, pulseLight, surgeLight } from './light_presets.js';
import {
  applyPopSquash, dropBounce, secondaryRecoil, makeContactRing, updateContactRing
} from './prop_fx.js';
import { buildStadiumCrowd, updateStadiumCrowd } from './stadium_crowd.js';

// ============================================================================
// EPISODE 2/5: "REVIVING SIR ALEX'S DNA" (2026-27 Season)
// Timeline & Fact vs What-If Note (SKILL.md Section 1b):
// - Setting: Hypothetical 2026-27 season after Episode 1 ("The Carrington Purge").
// - Real elements preserved: Carrington tactical analysis room, classic Sir Alex
//   direct 4-4-2 wing-play philosophy & "Fergie Time" late winners, Old Trafford
//   rivalry with Leeds United, authentic club colors (United red/white/black;
//   Leeds white/blue/gold) with ZERO logos or sponsors.
// - Core What-If premise: After 3 games and 0 points, the board slams a red sack
//   ultimatum on your desk. You tear up half-baked possession tactics, revive
//   Sir Alex's 4-4-2 with Carrington U18 wingers, win 90+3' away in Fergie Time,
//   go 6 games unbeaten (#22 -> #3), and face #1 Leeds led by your former captain.
// ============================================================================

const FR = await (await fetch('./fr.json')).json();
const N_FRAMES = FR.length;
const FPS = 30;
const SIM_HZ = 240;
const SUB = SIM_HZ / FPS;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sm = (a, b, t) => { const u = cl((t - a) / Math.max(1e-5, b - a)); return u * u * (3 - 2 * u); };

function bakeSpring(fnAtTime, freq = 3.4, zeta = 0.68) {
  const nSim = N_FRAMES * SUB;
  const raw = new Float32Array(nSim);
  for (let i = 0; i < nSim; i++) raw[i] = fnAtTime(i / SIM_HZ);
  const { out } = springSim(raw, freq, zeta, SIM_HZ);
  const res = new Float32Array(N_FRAMES);
  for (let f = 0; f < N_FRAMES; f++) res[f] = out[f * SUB];
  return res;
}

// Reused Main Characters from shared ROSTER + standard BASE_PUPPET supporting cast
const MANAGER_YOU = ROSTER.UNITED_BOSS;
const FORMER_CAPTAIN = ROSTER.CLUB_CAPTAIN_LEEDS;
const KID_A = ROSTER.ACADEMY_U18_A;
const KID_B = ROSTER.ACADEMY_U18_B;

const BOARD_EXEC = {
  ...BASE_PUPPET,
  scale: heightScale(1.84), skin: '#e8bea0', hair: '#565d6b', hairStyle: 'slick_back',
  kit: null, shirt: 'plain', shortSleeve: false,
  shirtA: '#3d4558', shirtB: '#dfe4ee', sleeveCol: '#3d4558',
  pants: '#282d3b', shoes: '#1f232e'
};

const OPP_DEF_A = {
  ...BASE_PUPPET,
  scale: heightScale(1.83), skin: '#d9a270', hair: '#2a1e18', hairStyle: 'buzz',
  kit: 'utd_clean', shirtA: '#245eb8', shirtB: '#eceae2',
  shortSleeve: true, sleeveCol: '#245eb8', cuffCol: '#eceae2',
  shorts: '#eceae2', socks: '#245eb8', shoes: '#222838'
};
const OPP_DEF_B = {
  ...BASE_PUPPET,
  scale: heightScale(1.81), skin: '#f2c7a2', hair: '#4a3525', hairStyle: 'cropped',
  kit: 'utd_clean', shirtA: '#245eb8', shirtB: '#eceae2',
  shortSleeve: true, sleeveCol: '#245eb8', cuffCol: '#eceae2',
  shorts: '#eceae2', socks: '#245eb8', shoes: '#222838'
};
const OPP_GK = {
  ...BASE_PUPPET,
  scale: heightScale(1.88), skin: '#efc092', hair: '#302218', hairStyle: 'boss_part',
  kit: 'utd_clean', shirtA: '#2c9fb8', shirtB: '#1d2d44',
  shortSleeve: false, sleeveCol: '#2c9fb8', cuffCol: '#1d2d44',
  shorts: '#1e2738', socks: '#2c9fb8', shoes: '#222838'
};

// 4 Sets spaced 90m apart so 16:9 wide FOV never sees neighboring sets
const SET = { s1: 0, s2: 90, s3: 180, s4: 270 };

// Lighting: ONLY Scene 1 uses DARK_CLIMAX (mean Y ~ 0.30, p1 >= 22/255).
// Scenes 2, 3, 4 (~87% of episode!) are bright warm/sunny/gold (mean Y ~ 0.48-0.55).
const lights = {
  s1: LIGHT_PRESETS.DARK_CLIMAX({ sun: '#c8daf2', sunI: 1.04, sky: '#7a90b0', hemi: 1.20, fog: '#3a4a64', lift: 0.072 }),
  s2: LIGHT_PRESETS.WARM_OFFICE(),
  s3: LIGHT_PRESETS.SUNNY_PITCH({ sunI: 1.38, hemi: 1.28, skyTop: '#649fd4', skyHor: '#b0cde6', fog: '#b2cde4' }),
  s4: LIGHT_PRESETS.GOLD_TRIUMPH({ sun: '#fff4dc', sunI: 1.40, sky: '#dce8f8', ground: '#5e7292', hemi: 1.36, fog: '#c4d4e8', skyTop: '#789ac4', skyHor: '#c6d6ea', lift: 0.032 })
};
registerSets(SET, lights);

// ============================================================================
// LOAD BLENDER GLB HERO PROPS & REUSED COMMON ASSETS
// ============================================================================
const loader = new GLTFLoader();
const GLB_LIST = [
  ['payroll_ledger_board', './assets/common/payroll_ledger_board.glb'],
  ['fergie_time_clock', './assets/sir_alex_dna/fergie_time_clock.glb'],
  ['league_table_board', './assets/common/league_table_board.glb'],
  ['football', './assets/common/football.glb'],
  ['desk_papers', './assets/united_v2/desk_papers.glb'],
  ['locker_bench', './assets/united_v2/locker_bench.glb'],
  ['world_cup_trophy', './assets/common/world_cup_trophy.glb']
];

const models = {};
for (const [key, url] of GLB_LIST) {
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const isGlass = /shard_|glass/i.test(o.name) || /glass/i.test(o.material?.name || '');
    const isScreen = /^text_surface_|clock_screen|table_screen/i.test(o.name);
    const isRimLight = /^rim_lights_/i.test(o.name);
    const convert = m => {
      if (isGlass) {
        return new THREE.MeshBasicMaterial({
          color: '#d9effa', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide
        });
      }
      if (isRimLight) {
        return new THREE.MeshStandardMaterial({
          color: m.color ? m.color.clone() : new THREE.Color('#ffd93b'),
          emissive: new THREE.Color('#ffcf33'),
          emissiveIntensity: 1.2,
          roughness: 0.35
        });
      }
      const mat = C(m.color);
      mat.name = m.name || '';
      mat.map = m.map;
      if (m.emissive) mat.emissive.copy(m.emissive);
      mat.emissiveIntensity = m.emissiveIntensity ?? 1;
      mat.side = m.side;
      mat.transparent = m.transparent;
      mat.opacity = m.opacity;
      if (m.transparent) mat.depthWrite = false;
      return mat;
    };
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
    o.castShadow = !isGlass && !isScreen;
    o.receiveShadow = !isGlass && !isScreen;
    if (isGlass || isScreen || isRimLight) {
      o.userData.ndSkip = true;
      o.userData.ol = 0;
    } else if (!/screen|label|line/i.test(o.name)) {
      o.userData.ol = 1;
    }
  });
  models[key] = gltf.scene;
}

function spawnProp(parent, key, x = 0, y = 0, z = 0, ry = 0, sc = 1) {
  const o = models[key].clone(true);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.scale.setScalar(sc);
  parent.add(o);
  return o;
}

function makeGlbCanvasTex(w, h, flipY = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = flipY; // Mandatory false for GLTF UV surfaces per manifest.json!
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

function bindSurfaceTex(rootObj, nodeName, tex) {
  const node = rootObj.getObjectByName(nodeName);
  if (!node) {
    console.warn('[sir_alex_dna] Missing GLB surface node:', nodeName);
    return null;
  }
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  node.material = mat;
  node.userData.ndSkip = true;
  node.userData.ol = 0;
  return node;
}

function makePlant(parent, x, z, sc = 1) {
  const pg = new THREE.Group();
  pg.position.set(x, 0, z);
  pg.scale.setScalar(sc);
  parent.add(pg);
  cshad(parent, x, 0, z, 0.34 * sc, 0.34 * sc, 0.30);
  cy(pg, 0.19, 0.14, 0.36, '#c88c64', 0, 0.18, 0, 14);
  cy(pg, 0.17, 0.17, 0.04, '#543c2c', 0, 0.35, 0, 12);
  cy(pg, 0.024, 0.030, 0.50, '#6b4c35', 0, 0.58, 0, 10);
  const cols = ['#4a8a52', '#5aa062', '#3f7848'];
  for (let i = 0; i < 8; i++) {
    const a = i * 2.18;
    const rad = 0.13 + (i % 3) * 0.055;
    const ly = 0.52 + i * 0.08;
    const lf = add(new THREE.SphereGeometry(0.14, 10, 8), C(cols[i % 3]),
      Math.cos(a) * rad, ly, Math.sin(a) * rad, pg);
    lf.scale.set(1.15, 0.72, 1.0);
    lf.userData.ol = 1;
  }
  return pg;
}

function makeCoffeeMug(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  cy(g, 0.052, 0.044, 0.105, '#f2ece0', 0, 0.052, 0, 14);
  cy(g, 0.044, 0.044, 0.012, '#4d2f1e', 0, 0.098, 0, 12);
  const handle = add(new THREE.TorusGeometry(0.032, 0.009, 8, 14, Math.PI), C('#e4dccb'), 0.048, 0.055, 0, g);
  handle.rotation.z = -Math.PI / 2;
  parent.add(g);
  return g;
}

function makeWallClock(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rim = cy(g, 0.28, 0.28, 0.05, '#2b3244', 0, 0, 0, 20);
  rim.rotation.x = Math.PI / 2;
  const face = cy(g, 0.24, 0.24, 0.054, '#f0eadb', 0, 0, 0.004, 20);
  face.rotation.x = Math.PI / 2;
  bx(g, 0.018, 0.14, 0.02, '#1f2433', 0, 0.05, 0.034);
  const minH = bx(g, 0.014, 0.19, 0.02, '#c81d2e', 0.06, 0.02, 0.036);
  minH.rotation.z = -1.1;
  parent.add(g);
  return g;
}

// ============================================================================
// SCENE 1 (0.00 - 8.80s): BOARDROOM ULTIMATUM (DARK_CLIMAX, ONLY DARK SCENE)
// ============================================================================
const S1 = (() => {
  const ox = SET.s1;
  const root = G(ox);

  // Wide room for both 9:16 and 16:9 (cool slate-navy #354663 walls & cool walnut desk -> high face separation >= 0.22!)
  bx(root, 32, 0.24, 20, TM(P.planks(12), 10, 6, { color: '#5d4e47' }), 0, -0.12, 0);
  bx(root, 32, 6.6, 0.30, TM(P.plaster(14, 38), 8, 2, { color: '#354663' }), 0, 3.3, -3.2);
  bx(root, 32, 1.05, 0.28, '#2d3b54', 0, 0.52, -3.02);
  rbx(root, 32, 0.10, 0.30, '#4f6282', 0, 1.06, -3.00, 0.02);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#31405c' }), -12, 3.3, 0);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#31405c' }), 12, 3.3, 0);

  // Dark window curtains on both sides + muted dusk blue sky glass behind
  for (const sx of [-2.45, 2.45]) {
    bx(root, 1.85, 2.45, 0.08, '#557096', sx, 2.55, -3.02);
    bx(root, 1.98, 0.10, 0.18, '#2b3347', sx, 3.82, -2.94);
    rbx(root, 0.42, 2.65, 0.18, '#323f5e', sx - 0.88, 2.52, -2.90, 0.04);
    rbx(root, 0.42, 2.65, 0.18, '#323f5e', sx + 0.88, 2.52, -2.90, 0.04);
  }
  // 2 Bookcases on outer edges (set dressing)
  for (const sx of [-4.6, 4.6]) {
    rbx(root, 1.35, 2.85, 0.44, '#664a38', sx, 1.42, -2.82, 0.04);
    for (let r = 0; r < 4; r++) {
      bx(root, 1.20, 0.06, 0.36, '#82614b', sx, 0.55 + r * 0.62, -2.74);
      const bookCols = ['#9c3440', '#44689c', '#c29e56', '#527a62', '#765687'];
      for (let b = 0; b < 6; b++) {
        bx(root, 0.14, 0.34 + (b % 3) * 0.05, 0.24, bookCols[(b + r) % 5], sx - 0.45 + b * 0.18, 0.76 + r * 0.62, -2.72);
      }
    }
  }
  makeWallClock(root, 0, 2.75, -3.00);

  // Conference desk with cool charcoal-walnut tone (separates warm skin cleanly!)
  rbx(root, 2.75, 0.11, 1.05, '#4b4554', 0, 0.73, 0.52, 0.03);
  rbx(root, 2.55, 0.68, 0.82, '#393645', 0, 0.34, 0.52, 0.03);
  cshad(root, 0, 0, 0.52, 1.65, 0.72, 0.42);

  // Desk lamp moved cleanly to far left edge (never blocks the 0 PTS scoreboard!)
  const lampGrp = new THREE.Group();
  lampGrp.position.set(-1.26, 0.78, 0.24);
  cy(lampGrp, 0.10, 0.12, 0.05, '#2b3142', 0, 0.025, 0, 14);
  cy(lampGrp, 0.02, 0.02, 0.36, '#b89652', 0, 0.20, 0, 10);
  const shade = cy(lampGrp, 0.10, 0.18, 0.16, '#d9b56c', 0.05, 0.40, 0.02, 14);
  shade.rotation.z = -0.22;
  root.add(lampGrp);
  warmPool(root, -0.35, 1.65, 0.48, 0.12, 1.45, '#ffd48a', 0.28, 0.16);

  // Subtle red alert pulseLight on back-right wall + warm desk lamp PointLight
  const redAlertLight = new THREE.PointLight('#ff4054', 0.6, 9.0, 1.5);
  redAlertLight.position.set(1.6, 2.4, -1.8);
  root.add(redAlertLight);
  const deskLampLight = new THREE.PointLight('#ffd48a', 1.45, 6.0, 1.4);
  deskLampLight.position.set(-1.1, 1.35, 0.55);
  root.add(deskLampLight);

  // Electronic Mini Scoreboard centered cleanly between both characters ("0 PTS / 3 GAMES" -> 100% readable in 9:16 & 16:9!)
  const miniBoard = new THREE.Group();
  miniBoard.position.set(0.02, 0.785, 0.18);
  miniBoard.rotation.y = 0.0;
  rbx(miniBoard, 0.72, 0.40, 0.06, '#23293a', 0, 0.22, 0, 0.02);
  bx(miniBoard, 0.28, 0.04, 0.14, '#323a50', 0, 0.02, 0);
  const sbTex = makeGlbCanvasTex(512, 256, true);
  {
    const c = sbTex.ctx;
    c.fillStyle = '#182032';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#c81d2e';
    c.fillRect(14, 14, 484, 58);
    c.fillStyle = '#ffffff';
    c.font = '900 32px DejaVu Sans';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('LEAGUE START', 256, 44);
    c.fillStyle = '#ffd93b';
    c.font = '900 72px DejaVu Sans';
    c.fillText('0 PTS', 256, 138);
    c.fillStyle = '#ff8a96';
    c.font = '800 34px DejaVu Sans';
    c.fillText('3 GAMES • 0 WINS', 256, 212);
    sbTex.tex.needsUpdate = true;
  }
  const sbPlane = add(new THREE.PlaneGeometry(0.64, 0.32), new THREE.MeshBasicMaterial({ map: sbTex.tex, toneMapped: false }), 0, 0.22, 0.033, miniBoard);
  sbPlane.castShadow = false;
  sbPlane.userData.ndSkip = true;
  root.add(miniBoard);

  // Red Ultimatum Dossier ("LOSE 1 = SACKED") — larger & crisply angled on front desk so every word reads clearly!
  const dossier = new THREE.Group();
  dossier.position.set(0.04, 0.80, 0.66);
  rbx(dossier, 0.56, 0.034, 0.40, '#c81d2e', 0, 0, 0, 0.01);
  rbx(dossier, 0.52, 0.012, 0.36, '#f4efe2', 0.012, 0.016, 0.008, 0.005);
  const dosTex = makeGlbCanvasTex(512, 360, true);
  {
    const c = dosTex.ctx;
    c.fillStyle = '#c81d2e';
    c.fillRect(0, 0, 512, 360);
    c.strokeStyle = '#ffd93b';
    c.lineWidth = 14;
    c.strokeRect(18, 18, 476, 324);
    c.fillStyle = '#ffffff';
    c.font = '900 40px DejaVu Sans';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('BOARD NOTICE', 256, 92);
    c.fillStyle = '#ffd93b';
    c.font = '900 58px DejaVu Sans';
    c.fillText('LOSE 1 =', 256, 186);
    c.fillStyle = '#ffffff';
    c.font = '900 66px DejaVu Sans';
    c.fillText('SACKED', 256, 274);
    dosTex.tex.needsUpdate = true;
  }
  const dosTop = add(new THREE.PlaneGeometry(0.52, 0.36), new THREE.MeshBasicMaterial({ map: dosTex.tex, toneMapped: false }), 0, 0.025, 0, dossier);
  dosTop.rotation.x = -Math.PI / 2;
  dosTop.castShadow = false;
  dosTop.userData.ndSkip = true;
  root.add(dossier);

  // Coffee cup + metal pen pushed slightly wider so center desk props stay 100% unobstructed
  const cup = makeCoffeeMug(root, -0.54, 0.785, 0.70);
  const pen = cy(root, 0.008, 0.008, 0.22, '#d8c07c', 0.64, 0.795, 0.68, 8);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.25;

  // Office chair behind Manager
  rbx(root, 0.54, 0.56, 0.10, '#323c52', -0.58, 0.74, -0.26, 0.03);
  rbx(root, 0.54, 0.10, 0.48, '#323c52', -0.58, 0.44, -0.05, 0.03);

  const slamRing = makeContactRing(root, '#ff4d5e', 0.56);

  return {
    root, ox, miniBoard, dossier, cup, pen, slamRing, redAlertLight,
    mgrShad: makeShadowRig(THREE, root),
    execShad: makeShadowRig(THREE, root)
  };
})();

// ============================================================================
// SCENE 2 (8.80 - 31.20s): CARRINGTON TACTICAL ANALYSIS ROOM (WARM_OFFICE)
// ============================================================================
const S2 = (() => {
  const ox = SET.s2;
  const root = G(ox);

  // Bright warm cream tactics room (wide for 16:9)
  bx(root, 34, 0.24, 20, TM(P.planks(12), 10, 6, { color: '#ba946b' }), 0, -0.12, 0);
  bx(root, 34, 6.6, 0.30, TM(P.plaster(14, 38), 8, 2, { color: '#e8dcc6' }), 0, 3.3, -3.2);
  bx(root, 34, 0.96, 0.26, '#c7ab88', 0, 0.48, -3.02);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#dfd2ba' }), -12, 3.3, 0);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#dfd2ba' }), 12, 3.3, 0);

  // Diagonal sunlight shaft from left window
  sunBeam(root, -1.9, 2.55, -1.35, 0.55, 1.35, 3.4, '#fff2c6', 0.14);

  // Overhead pendant lights + surge light for 4-4-2 reveal
  for (const lx of [-2.2, 0, 2.2]) {
    cy(root, 0.015, 0.015, 0.9, '#3a4254', lx, 4.45, -0.4, 8);
    cy(root, 0.12, 0.24, 0.18, '#30384a', lx, 3.95, -0.4, 14);
  }
  const surgePt = new THREE.PointLight('#ffe08c', 0.4, 10, 1.4);
  surgePt.position.set(0.0, 2.4, 0.8);
  root.add(surgePt);
  const gapRedLight = new THREE.PointLight('#ff4254', 0.0, 6.5, 1.5);
  gapRedLight.position.set(0.1, 1.5, 0.2);
  root.add(gapRedLight);

  // Set dressing on outer edges: lockers, plants (leaves center wall clean behind heads!)
  for (const sx of [-4.4, -3.55, 3.85, 4.7]) {
    rbx(root, 0.76, 2.15, 0.56, sx < 0 ? '#a82b38' : '#3a465c', sx, 1.08, -2.75, 0.03);
    bx(root, 0.62, 0.05, 0.04, '#e8e2d5', sx, 1.85, -2.45);
  }
  makePlant(root, -2.85, -2.45, 1.15);
  makePlant(root, 3.05, -2.45, 1.10);

  // Training bench on right for the 2 Carrington U18 kids
  spawnProp(root, 'locker_bench', 1.42, 0, 0.62, -0.22, 1.02);

  // Side table on left for old possession sheets & water cup (secondaryRecoil when swept!)
  rbx(root, 0.95, 0.07, 0.62, '#8c6548', -1.32, 0.74, 0.44, 0.02);
  for (const dx of [-0.40, 0.40]) {
    for (const dz of [-0.24, 0.24]) cy(root, 0.025, 0.025, 0.72, '#3a4254', -1.32 + dx, 0.36, 0.44 + dz, 8);
  }
  cshad(root, -1.32, 0, 0.44, 0.56, 0.38, 0.32);
  const waterCup = cy(root, 0.046, 0.038, 0.12, '#a8daf2', -1.56, 0.835, 0.48, 12);
  const paperStack = spawnProp(root, 'desk_papers', -1.16, 0.775, 0.44, 0.15, 0.85);

  // Flying torn/swept tactic sheets (6 animated 3D planes launched at t=21.60s!)
  const flyingSheets = [];
  for (let i = 0; i < 6; i++) {
    const sh = bx(root, 0.24, 0.008, 0.30, i % 2 ? '#f5efe2' : '#ece4d0', -1.16, 0.80, 0.44);
    sh.visible = false;
    flyingSheets.push({ m: sh, vx: -0.7 - i * 0.22, vy: 1.45 + (i % 3) * 0.32, vz: 0.45 + (i % 2) * 0.35, rx: 3.5 + i, rz: -2.8 - i * 0.7 });
  }

  // [HERO PROP 3D] Reused payroll_ledger_board.glb as tactical_board_442 (hide ledger_body!)
  const tacBoard = spawnProp(root, 'payroll_ledger_board', 0.12, 0.0, -0.58, -0.06, 1.06);
  const ledgerBody = tacBoard.getObjectByName('ledger_body');
  if (ledgerBody) ledgerBody.visible = false;
  cshad(root, 0.12, 0, -0.58, 0.78, 0.32, 0.34);
  const tacSurf = makeGlbCanvasTex(1024, 1024, false); // flipY=false per manifest.json!
  bindSurfaceTex(tacBoard, 'text_surface_board', tacSurf.tex);

  let lastTacKey = '';
  function updateTacBoard(t) {
    const mode = t < 13.55 ? 'old' : t < 21.55 ? 'gap' : t < 25.35 ? 'clear' : '442';
    const qStep = Math.floor(t * 20);
    const key = `${mode}_${qStep}`;
    if (key === lastTacKey) return;
    lastTacKey = key;

    const c = tacSurf.ctx;
    c.fillStyle = '#2d6e42';
    c.fillRect(0, 0, 1024, 1024);
    c.fillStyle = '#337a49';
    for (let y = 0; y < 1024; y += 128) c.fillRect(0, y, 1024, 64);

    // Pitch chalk lines
    c.strokeStyle = 'rgba(248, 246, 236, 0.85)';
    c.lineWidth = 7;
    c.strokeRect(52, 52, 920, 920);
    c.beginPath(); c.moveTo(52, 512); c.lineTo(972, 512); c.stroke();
    c.beginPath(); c.arc(512, 512, 118, 0, Math.PI * 2); c.stroke();
    c.strokeRect(272, 52, 480, 155);
    c.strokeRect(272, 817, 480, 155);

    const drawToken = (x, y, col, label, sc = 1) => {
      if (sc <= 0.02) return;
      c.save();
      c.translate(x, y);
      c.scale(sc, sc);
      c.fillStyle = '#1b1424';
      c.beginPath(); c.arc(4, 6, 35, 0, Math.PI * 2); c.fill();
      c.fillStyle = col;
      c.strokeStyle = '#f8f5ea';
      c.lineWidth = 6;
      c.beginPath(); c.arc(0, 0, 33, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffffff';
      c.font = '900 24px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, 0, 1);
      c.restore();
    };

    if (mode === 'old' || mode === 'gap') {
      const oldPts = [[512, 900, 'GK'], [240, 760, 'LB'], [410, 790, 'CB'], [615, 790, 'CB'], [785, 760, 'RB'],
      [240, 340, 'LW'], [420, 290, 'CM'], [620, 290, 'CM'], [790, 340, 'RW'], [512, 200, 'ST']];
      oldPts.forEach(([x, y, lb]) => drawToken(x, y, '#9c2434', lb, 1));

      c.strokeStyle = '#ffb84d';
      c.lineWidth = 10;
      c.setLineDash([20, 14]);
      for (const ax of [360, 512, 664]) {
        c.beginPath(); c.moveTo(ax, 190); c.lineTo(ax, 720); c.stroke();
      }
      c.setLineDash([]);

      if (mode === 'gap') {
        const pulse = 0.55 + 0.45 * Math.sin((t - 13.55) * 10);
        const popU = clamp((t - 13.55) / 0.25, 0, 1);
        c.save();
        c.fillStyle = `rgba(224, 42, 58, ${(0.34 + 0.20 * pulse) * popU})`;
        c.strokeStyle = '#ff4d5e';
        c.lineWidth = 12;
        c.beginPath(); c.ellipse(512, 535, 290 * popU, 150 * popU, 0, 0, Math.PI * 2); c.fill(); c.stroke();

        c.fillStyle = 'rgba(24, 18, 34, 0.92)';
        c.strokeStyle = '#ffd93b';
        c.lineWidth = 6;
        c.beginPath(); c.roundRect(138, 455, 748, 160, 22); c.fill(); c.stroke();
        c.fillStyle = '#ff5a6a';
        c.font = '900 46px DejaVu Sans';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('MIDFIELD GAP', 512, 506);
        c.fillStyle = '#ffd93b';
        c.font = '900 44px DejaVu Sans';
        c.fillText('20+ SHOTS / GAME', 512, 568);
        c.restore();
      }
    } else if (mode === 'clear') {
      c.fillStyle = 'rgba(255, 217, 59, 0.95)';
      c.font = '900 56px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BACK TO BASICS...', 512, 512);
    } else {
      const dt4 = t - 25.35;
      const spring = (delay) => {
        const u = dt4 - delay;
        if (u <= 0) return 0;
        return Math.max(0.01, 1 - Math.exp(-u * 13) * Math.cos(u * 22));
      };
      c.fillStyle = 'rgba(20, 26, 42, 0.92)';
      c.strokeStyle = '#ffd93b';
      c.lineWidth = 6;
      c.beginPath(); c.roundRect(160, 68, 704, 86, 18); c.fill(); c.stroke();
      c.fillStyle = '#ffd93b';
      c.font = '900 44px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText("SIR ALEX'S CLASSIC 4-4-2", 512, 112);

      const arrU = sm(25.75, 26.35, t);
      if (arrU > 0.01) {
        c.save();
        c.strokeStyle = '#ffd93b';
        c.fillStyle = '#ffd93b';
        c.lineWidth = 22;
        c.lineCap = 'round';
        for (const [sx, dir] of [[168, 1], [856, -1]]) {
          const yEnd = 680 - 445 * arrU;
          c.beginPath(); c.moveTo(sx, 700); c.lineTo(sx, yEnd); c.stroke();
          c.beginPath();
          c.moveTo(sx, yEnd - 34);
          c.lineTo(sx - 28, yEnd + 16);
          c.lineTo(sx + 28, yEnd + 16);
          c.closePath();
          c.fill();
          if (arrU > 0.72) {
            const cu = (arrU - 0.72) / 0.28;
            c.lineWidth = 14;
            c.setLineDash([18, 12]);
            c.beginPath(); c.moveTo(sx, 235); c.lineTo(sx + dir * 210 * cu, 270); c.stroke();
            c.setLineDash([]);
          }
        }
        c.restore();
      }

      drawToken(512, 912, '#222b42', 'GK', spring(0.02));
      const f442 = [
        [205, 760, 'LB', 0.06], [405, 775, 'CB', 0.10], [619, 775, 'CB', 0.14], [819, 760, 'RB', 0.18],
        [168, 530, 'LW', 0.26], [405, 555, 'CM', 0.32], [619, 555, 'CM', 0.38], [856, 530, 'RW', 0.44],
        [395, 315, 'ST', 0.54], [629, 315, 'ST', 0.60]
      ];
      for (const [tx, ty, lb, dly] of f442) {
        drawToken(tx, ty, (lb === 'LW' || lb === 'RW') ? '#e02438' : '#c81d2e', lb, spring(dly));
      }
    }
    tacSurf.tex.needsUpdate = true;
  }

  return {
    root, ox, tacBoard, waterCup, paperStack, flyingSheets, surgePt, gapRedLight, updateTacBoard,
    mgrShad: makeShadowRig(THREE, root),
    kidAShad: makeShadowRig(THREE, root),
    kidBShad: makeShadowRig(THREE, root)
  };
})();

// ============================================================================
// SCENE 3 (31.20 - 46.56s): AWAY STADIUM -- FERGIE TIME (SUNNY_PITCH)
// ============================================================================
const S3 = (() => {
  const ox = SET.s3;
  const root = G(ox);

  // Expansive sunny football pitch (42m x 36m so 16:9 never exposes edges!)
  bx(root, 42, 0.16, 36, '#4f9a52', 0, -0.08, -3);
  for (let i = -9; i <= 9; i += 2) {
    bx(root, 2.0, 0.01, 34, '#468c4a', i * 2.0, 0.005, -3);
  }
  // White touchlines & penalty box chalk markings
  bx(root, 38, 0.015, 0.12, '#f2f0e8', 0, 0.012, 2.75);
  bx(root, 38, 0.015, 0.12, '#f2f0e8', 0, 0.012, -5.2);
  bx(root, 8.8, 0.015, 0.12, '#f2f0e8', 0.4, 0.012, -0.6);
  bx(root, 0.12, 0.015, 4.6, '#f2f0e8', -4.0, 0.012, -2.9);
  bx(root, 0.12, 0.015, 4.6, '#f2f0e8', 4.8, 0.012, -2.9);
  // Technical area box on touchline
  bx(root, 2.4, 0.014, 0.08, '#f2f0e8', -1.8, 0.012, 2.05);
  bx(root, 0.08, 0.014, 1.3, '#f2f0e8', -3.0, 0.012, 2.65);
  bx(root, 0.08, 0.014, 1.3, '#f2f0e8', -0.6, 0.012, 2.65);

  // Plain colored advertising boards behind goal line (ZERO club logos / ZERO sponsors!)
  const adCols = ['#27528c', '#c82636', '#33629e', '#d6a438', '#27528c'];
  for (let i = -7; i <= 7; i++) {
    rbx(root, 2.75, 0.85, 0.16, adCols[Math.abs(i) % adCols.length], i * 2.8, 0.42, -7.2, 0.02);
  }

  // Self-contained stepped stadium bleachers + dense animated crowd + waving home flags!
  const crowd = buildStadiumCrowd(root, {
    width: 44,
    homeColors: ['#2c5ba8', '#dce4f2', '#3c4d6b'],
    awayColors: ['#c81d2e', '#f2efe8', '#232838'],
    flagStripeColors: ['#2c5ba8', '#f2efe8', '#2c5ba8'],
    awaySectionRange: [0.72, 1.0]
  });
  // 4 Floodlight towers on distant corners
  for (const fx of [-11.5, -5.8, 5.8, 11.5]) {
    cy(root, 0.18, 0.26, 9.8, '#8b99ad', fx, 4.9, -11.4, 10);
    rbx(root, 1.5, 0.85, 0.25, '#dfe8f5', fx, 9.8, -11.2, 0.04);
  }
  // Corner flags
  for (const cx of [-6.8, 7.6]) {
    cy(root, 0.025, 0.025, 1.35, '#f2f0e8', cx, 0.67, -5.15, 8);
    const fl = bx(root, 0.42, 0.28, 0.02, '#e03646', cx + 0.22, 1.18, -5.15);
    fl.rotation.y = 0.22;
  }

  // 3D Goalposts + Animated Bulging Net (centered at x=0.4, z=-5.2)
  const goalGrp = new THREE.Group();
  goalGrp.position.set(0.4, 0, -5.2);
  root.add(goalGrp);
  const gW = 4.6, gH = 2.05, gD = 1.25;
  cy(goalGrp, 0.065, 0.065, gH, '#f5f4f0', -gW / 2, gH / 2, 0, 12);
  cy(goalGrp, 0.065, 0.065, gH, '#f5f4f0', gW / 2, gH / 2, 0, 12);
  const xbar = cy(goalGrp, 0.065, 0.065, gW + 0.13, '#f5f4f0', 0, gH, 0, 12);
  xbar.rotation.z = Math.PI / 2;
  cy(goalGrp, 0.035, 0.035, gH, '#d8dde6', -gW / 2, gH / 2, -gD, 8);
  cy(goalGrp, 0.035, 0.035, gH, '#d8dde6', gW / 2, gH / 2, -gD, 8);

  const netTex = makeGlbCanvasTex(512, 256, true);
  {
    const c = netTex.ctx;
    c.clearRect(0, 0, 512, 256);
    c.strokeStyle = 'rgba(246, 248, 252, 0.85)';
    c.lineWidth = 3;
    for (let x = 0; x <= 512; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
    for (let y = 0; y <= 256; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
    netTex.tex.needsUpdate = true;
  }
  const netMat = new THREE.MeshBasicMaterial({ map: netTex.tex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
  const backNetGeo = new THREE.PlaneGeometry(gW, gH, 14, 8);
  const backNetOrig = backNetGeo.attributes.position.array.slice();
  const backNet = add(backNetGeo, netMat, 0, gH / 2, -gD, goalGrp);
  backNet.castShadow = false; backNet.userData.ndSkip = true;
  const topNet = add(new THREE.PlaneGeometry(gW, gD), netMat, 0, gH, -gD / 2, goalGrp);
  topNet.rotation.x = Math.PI / 2; topNet.castShadow = false; topNet.userData.ndSkip = true;
  for (const s of [-1, 1]) {
    const sNet = add(new THREE.PlaneGeometry(gD, gH), netMat, s * gW / 2, gH / 2, -gD / 2, goalGrp);
    sNet.rotation.y = Math.PI / 2; sNet.castShadow = false; sNet.userData.ndSkip = true;
  }

  function updateGoalNetBulge(bulgeAmt, hitLocalX = 0.85, hitLocalY = 0.25) {
    const pos = backNetGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx0 = backNetOrig[i * 3];
      const by0 = backNetOrig[i * 3 + 1];
      const dist = Math.hypot(bx0 - hitLocalX, by0 - hitLocalY);
      const push = bulgeAmt * Math.exp(-dist * dist * 1.45) * 0.72;
      pos.setZ(i, -push);
    }
    pos.needsUpdate = true;
  }

  // [HERO PROP 3D] fergie_time_clock.glb mounted prominently above goal / stadium gantry!
  const clockGrp = spawnProp(root, 'fergie_time_clock', 0.4, 2.48, -5.55, 0, 1.18);
  const clockSurf = makeGlbCanvasTex(920, 280, false); // flipY=false per manifest.json!
  bindSurfaceTex(clockGrp, 'clock_screen', clockSurf.tex);
  const rimA = clockGrp.getObjectByName('rim_lights_a');
  const rimB = clockGrp.getObjectByName('rim_lights_b');

  let lastClockMode = '';
  function updateClockScreen(isFergieTime, blinkPhase) {
    const mode = isFergieTime ? 'fergie' : '90';
    if (mode !== lastClockMode) {
      lastClockMode = mode;
      const c = clockSurf.ctx;
      c.fillStyle = '#141926';
      c.fillRect(0, 0, 920, 280);
      c.strokeStyle = isFergieTime ? '#ffd93b' : '#586985';
      c.lineWidth = 10;
      c.strokeRect(14, 14, 892, 252);
      if (isFergieTime) {
        c.fillStyle = '#c81d2e';
        c.fillRect(26, 26, 868, 78);
        c.fillStyle = '#ffffff';
        c.font = '900 48px DejaVu Sans';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('GOAL! • WINNER', 460, 66);
        c.fillStyle = '#ffd93b';
        c.font = '900 66px DejaVu Sans';
        c.fillText("90+3' • FERGIE TIME", 460, 186);
      } else {
        c.fillStyle = '#dce6f5';
        c.font = '900 72px DejaVu Sans';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText("90+2' • 1 - 1", 460, 142);
      }
      clockSurf.tex.needsUpdate = true;
    }
    const setRim = (obj, val) => {
      if (!obj) return;
      obj.traverse(m => { if (m.isMesh && m.material && 'emissiveIntensity' in m.material) m.material.emissiveIntensity = val; });
    };
    if (isFergieTime) {
      const aOn = Math.floor(blinkPhase) % 2 === 0;
      setRim(rimA, aOn ? 2.6 : 0.25);
      setRim(rimB, aOn ? 0.25 : 2.6);
    } else {
      setRim(rimA, 0.35);
      setRim(rimB, 0.35);
    }
  }

  // [HERO PROP 3D] Blender 32-panel cartoon football.glb (0.29m diameter, origin at center!)
  const ball = spawnProp(root, 'football', 2.6, 0.145, 0.6, 0, 1.0);
  ball.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const ballShad = cshad(root, 2.6, 0, 0.6, 0.20, 0.20, 0.36);

  const shotCurve = new THREE.CatmullRomCurve3([
    V(0.15, 0.38, -1.65),
    V(0.62, 0.86, -3.25),
    V(1.05, 1.24, -4.80),
    V(1.25, 1.32, -6.15)
  ]);
  const trailGeo = new THREE.TubeGeometry(shotCurve, 32, 0.068, 8, false);
  const trailTotalIdx = trailGeo.index.count;
  const trailMat = new THREE.MeshBasicMaterial({ color: '#ffd93b', transparent: true, opacity: 0.92, toneMapped: false });
  const shotTrail = new THREE.Mesh(trailGeo, trailMat);
  shotTrail.userData.ndSkip = true;
  shotTrail.visible = false;
  root.add(shotTrail);

  const dust = [];
  for (let i = 0; i < 10; i++) {
    const p = add(new THREE.SphereGeometry(0.055, 8, 6), C(i % 2 ? '#8ed468' : '#ffe27a'), 0, -5, 0, root);
    p.castShadow = false;
    p.userData.ndSkip = true;
    p.visible = false;
    dust.push({ m: p, ang: (i / 10) * Math.PI * 2, spd: 0.7 + (i % 3) * 0.45, up: 0.9 + (i % 4) * 0.32 });
  }

  const watchRing = makeContactRing(root, '#ffd93b', 0.24);
  watchRing.rotation.x = 0;
  const netRing = makeContactRing(root, '#ffd93b', 0.85);
  netRing.rotation.x = 0;

  const goalSurgeLight = new THREE.PointLight('#ffd966', 0.0, 14, 1.3);
  goalSurgeLight.position.set(1.0, 2.2, -3.8);
  root.add(goalSurgeLight);

  return {
    root, ox, crowd, clockGrp, ball, ballShad, shotCurve, shotTrail, trailGeo, trailTotalIdx,
    dust, watchRing, netRing, goalSurgeLight, updateGoalNetBulge, updateClockScreen,
    mgrShad: makeShadowRig(THREE, root),
    kidAShad: makeShadowRig(THREE, root),
    kidBShad: makeShadowRig(THREE, root),
    defAShad: makeShadowRig(THREE, root),
    defBShad: makeShadowRig(THREE, root),
    gkShad: makeShadowRig(THREE, root)
  };
})();

// ============================================================================
// SCENE 4 (46.56 - 68.65s): TACTICS ROOM -- TABLE CLIMB & LEEDS SHOWDOWN
// ============================================================================
const S4 = (() => {
  const ox = SET.s4;
  const root = G(ox);

  // Wide cool stone-slate floor & slate-blue back wall (zero brown-tan overlap with skin chromaticity!)
  bx(root, 34, 0.24, 20, TM(P.planks(12), 10, 6, { color: '#6b7d96' }), 0, -0.12, 0);
  const backWallLeft = bx(root, 17, 6.6, 0.30, TM(P.plaster(14, 38), 4, 2, { color: '#9ab4d6' }), -8.5, 3.3, -3.2);
  const backWallRight = bx(root, 17, 6.6, 0.30, TM(P.plaster(14, 38), 4, 2, { color: '#9ab4d6' }), 8.5, 3.3, -3.2);
  bx(root, 34, 0.96, 0.26, '#4f627d', 0, 0.48, -3.02);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#92accf' }), -12, 3.3, 0);
  bx(root, 0.30, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#92accf' }), 12, 3.3, 0);

  // Crisp daylight window sunbeam from left (cool daylight preserves face-background contrast in 16:9)
  sunBeam(root, -2.4, 2.55, -1.25, 0.55, 1.35, 3.2, '#e2f0ff', 0.11);

  // Trophy cabinet on right edge (cool steel-slate frame so 16:9 outer edges never match warm skin chromaticity!)
  rbx(root, 1.45, 2.35, 0.48, '#3b4860', 4.35, 1.18, -2.76, 0.03);
  bx(root, 1.26, 0.06, 0.38, '#536482', 4.35, 1.15, -2.70);
  bx(root, 1.26, 0.06, 0.38, '#536482', 4.35, 1.82, -2.70);
  spawnProp(root, 'world_cup_trophy', 4.05, 1.18, -2.70, 0.2, 0.85);
  spawnProp(root, 'world_cup_trophy', 4.65, 1.18, -2.70, -0.2, 0.72);
  makePlant(root, -4.15, -2.55, 1.15);

  // 2 Standing Floor Lamps flanking the scene (shift Red Left / Blue Right on Leeds reveal!)
  const pillarLights = [];
  for (const sx of [-3.15, 3.15]) {
    cy(root, 0.16, 0.20, 0.08, '#2b3244', sx, 0.04, -2.1, 14);
    cy(root, 0.045, 0.045, 1.95, '#3b4458', sx, 1.02, -2.1, 10);
    const bulb = add(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 12),
      new THREE.MeshStandardMaterial({ color: '#fff0c4', emissive: '#ffd966', emissiveIntensity: 1.1 }),
      sx, 2.15, -2.1, root);
    bulb.castShadow = false;
    bulb.userData.ndSkip = true;
    const pt = new THREE.PointLight('#ffd966', 0.9, 8.5, 1.4);
    pt.position.set(sx, 2.15, -1.5);
    root.add(pt);
    pillarLights.push({ bulb, pt });
  }

  // Tactics table in front (cool slate-dark modern surface for crisp face/hand contrast!)
  rbx(root, 2.35, 0.10, 0.92, '#434c60', 0, 0.73, 0.56, 0.03);
  rbx(root, 2.15, 0.68, 0.72, '#333b4d', 0, 0.34, 0.56, 0.03);
  cshad(root, 0, 0, 0.56, 1.45, 0.62, 0.38);

  // Coffee cup + papers on tactics table
  const cup = makeCoffeeMug(root, -0.58, 0.785, 0.56);
  const tablePapers = spawnProp(root, 'desk_papers', 0.10, 0.782, 0.54, -0.10, 0.80);
  const cupRing = makeContactRing(root, '#ffe08a', 0.28);

  // [HERO PROP 3D] league_table_board.glb mounted prominently at center-back (elevated cleanly above faces)
  const tableBoard = spawnProp(root, 'league_table_board', 0.0, 0.62, -1.55, 0, 1.04);
  const tblBody = tableBoard.getObjectByName('board_body');
  if (tblBody) {
    tblBody.traverse(m => { if (m.isMesh) m.material = C('#2e3952'); });
  }
  cshad(root, 0, 0, -1.45, 0.92, 0.30, 0.32);
  const tableSurf = makeGlbCanvasTex(840, 1000, false); // flipY=false per manifest.json!
  bindSurfaceTex(tableBoard, 'table_screen', tableSurf.tex);

  let lastTblKey = '';
  function updateLeagueTable(t) {
    const stage = t < 56.95 ? 'climb' : t < 61.28 ? 'fixture' : 'split';
    const qStep = Math.floor(t * 16);
    const key = `${stage}_${qStep}`;
    if (key === lastTblKey) return;
    lastTblKey = key;

    const c = tableSurf.ctx;
    c.fillStyle = '#161e30';
    c.fillRect(0, 0, 840, 1000);

    if (stage === 'climb') {
      c.fillStyle = '#c81d2e';
      c.fillRect(24, 24, 792, 112);
      c.fillStyle = '#ffd93b';
      c.font = '900 44px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CHAMPIONSHIP TABLE', 420, 80);

      const u = sm(47.20, 50.80, t);
      const rank = Math.max(3, Math.round(22 - 19 * u));
      const pts = Math.round(0 + 18 * u);
      const leedsPulse = t >= 53.90 ? (0.5 + 0.5 * Math.sin((t - 53.90) * 10)) : 0;

      const rows = [
        [1, 'LEEDS UNITED', '24 PTS', '#f0ede4', '#1d4ea8', leedsPulse > 0.3],
        [2, 'BURNLEY', '20 PTS', '#7c2b48', '#89bce0', false],
        [rank, 'MAN UNITED', `${pts} PTS`, '#c81d2e', '#ffd93b', true],
        [Math.min(24, rank + 1), 'SUNDERLAND', `${Math.max(0, pts - 1)} PTS`, '#5c6a82', '#c8d2e0', false],
        [Math.min(24, rank + 2), 'SHEFFIELD UTD', `${Math.max(0, pts - 3)} PTS`, '#5c6a82', '#c8d2e0', false]
      ];
      rows.forEach(([rk, name, pt, badgeCol, hiCol, highlight], idx) => {
        const y = 178 + idx * 124;
        c.fillStyle = highlight ? (rk === 1 ? 'rgba(34, 86, 178, 0.85)' : 'rgba(196, 28, 46, 0.88)') : 'rgba(34, 44, 68, 0.86)';
        c.strokeStyle = highlight ? '#ffd93b' : '#4a5a78';
        c.lineWidth = highlight ? 6 : 3;
        c.beginPath(); c.roundRect(36, y, 768, 102, 16); c.fill(); c.stroke();

        c.fillStyle = highlight ? '#ffd93b' : '#dce6f5';
        c.font = '900 44px DejaVu Sans';
        c.textAlign = 'left';
        c.fillText(`#${rk}`, 64, y + 54);
        c.fillStyle = '#ffffff';
        c.font = '900 38px DejaVu Sans';
        c.fillText(name, 195, y + 54);
        c.fillStyle = hiCol;
        c.textAlign = 'right';
        c.fillText(pt, 774, y + 54);
      });

      c.fillStyle = '#202a42';
      c.strokeStyle = '#ffd93b';
      c.lineWidth = 5;
      c.beginPath(); c.roundRect(36, 824, 768, 136, 18); c.fill(); c.stroke();
      c.fillStyle = '#ffd93b';
      c.font = '900 36px DejaVu Sans';
      c.textAlign = 'center';
      c.fillText(rank <= 3 ? '#22 → #3 • 6 UNBEATEN!' : `CLIMBING FAST: #${rank}`, 420, 866);
      const winsShown = Math.min(6, Math.floor(u * 6.9));
      for (let w = 0; w < 6; w++) {
        const cx = 190 + w * 92;
        c.fillStyle = w < winsShown ? '#34b868' : '#35415c';
        c.beginPath(); c.arc(cx, 922, 24, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.font = '900 26px DejaVu Sans';
        c.fillText(w < winsShown ? 'W' : '-', cx, 924);
      }
    } else if (stage === 'fixture') {
      const grad = c.createLinearGradient(0, 0, 840, 1000);
      grad.addColorStop(0.0, '#7a1826');
      grad.addColorStop(0.5, '#192238');
      grad.addColorStop(1.0, '#1c468f');
      c.fillStyle = grad;
      c.fillRect(0, 0, 840, 1000);
      c.strokeStyle = '#ffd93b';
      c.lineWidth = 14;
      c.strokeRect(20, 20, 800, 960);

      c.fillStyle = '#ffd93b';
      c.font = '900 44px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('NEXT FIXTURE • OLD TRAFFORD', 420, 128);

      c.fillStyle = '#c81d2e';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 6;
      c.beginPath(); c.roundRect(70, 250, 300, 290, 24); c.fill(); c.stroke();
      c.fillStyle = '#ffffff';
      c.font = '900 66px DejaVu Sans';
      c.fillText('MU', 220, 360);
      c.fillStyle = '#ffd93b';
      c.font = '900 46px DejaVu Sans';
      c.fillText('#3', 220, 455);

      c.fillStyle = '#ffd93b';
      c.beginPath(); c.arc(420, 395, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#181424';
      c.font = '900 48px DejaVu Sans';
      c.fillText('VS', 420, 398);

      c.fillStyle = '#f0ede4';
      c.strokeStyle = '#1d4ea8';
      c.lineWidth = 8;
      c.beginPath(); c.roundRect(470, 250, 300, 290, 24); c.fill(); c.stroke();
      c.fillStyle = '#1d4ea8';
      c.font = '900 58px DejaVu Sans';
      c.fillText('LEEDS', 620, 360);
      c.fillStyle = '#d49a1a';
      c.font = '900 46px DejaVu Sans';
      c.fillText('#1', 620, 455);

      c.fillStyle = 'rgba(18, 22, 36, 0.90)';
      c.beginPath(); c.roundRect(64, 650, 712, 230, 22); c.fill();
      c.fillStyle = '#ffffff';
      c.font = '900 44px DejaVu Sans';
      c.fillText('LEAGUE LEADERS', 420, 730);
      c.fillStyle = '#ffd93b';
      c.font = '900 42px DejaVu Sans';
      c.fillText('FORMER CAPTAIN RETURNS', 420, 812);
    } else {
      c.fillStyle = '#8f1b2b';
      c.fillRect(0, 0, 420, 1000);
      c.fillStyle = '#1d468a';
      c.fillRect(420, 0, 420, 1000);
      c.fillStyle = '#ffd93b';
      c.fillRect(415, 0, 10, 1000);

      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffd93b';
      c.font = '900 50px DejaVu Sans';
      c.fillText('ALL-OUT', 210, 310);
      c.fillText('ATTACK', 210, 378);
      c.fillStyle = '#ffffff';
      c.font = '900 40px DejaVu Sans';
      c.fillText('4-4-2', 210, 490);
      c.font = '800 30px DejaVu Sans';
      c.fillText('SIR ALEX DNA', 210, 565);

      c.fillStyle = '#8fd3ff';
      c.font = '900 46px DejaVu Sans';
      c.fillText('PRAGMATIC', 630, 310);
      c.fillText('LOCK', 630, 378);
      c.fillStyle = '#ffffff';
      c.font = '900 40px DejaVu Sans';
      c.fillText('5-4-1', 630, 490);
      c.font = '800 30px DejaVu Sans';
      c.fillText('SHUT HIM DOWN', 630, 565);
    }
    tableSurf.tex.needsUpdate = true;
  }

  return {
    root, ox, backWallLeft, backWallRight, pillarLights, cup, tablePapers, cupRing, tableBoard, updateLeagueTable,
    mgrShad: makeShadowRig(THREE, root),
    capShad: makeShadowRig(THREE, root)
  };
})();

// ============================================================================
// PRE-BAKED 240Hz SPRING CHANNEL FOR LIVING IDLE BREATHING
// ============================================================================
const BREATH_240 = bakeSpring((t) => Math.sin(t * 2.4) * 0.011 + Math.sin(t * 4.8) * 0.004, 3.6, 0.72);

// ============================================================================
// ACTIVE PUPPETS & FOREGROUND DoF OVERLAYS
// ============================================================================
let activePuppets = [];
let activeFgOverlay = null;
let watchCloseData = null;

function state(i, k) {
  const f = Math.min(N_FRAMES - 1, Math.max(0, Math.round(getFX())));
  const t = getFX() / FPS;
  const wide = (window._VW || 1080) > (window._VH || 1920);
  const viseme = FR[f]?.[3] || '';
  const breath = BREATH_240[f];
  activePuppets = [];
  activeFgOverlay = i;
  watchCloseData = null;
  camera.up.set(0, 1, 0);

  // ==================== SCENE 1 (0.00 - 8.80s): BOARDROOM ULTIMATUM ====================
  if (i === 0) {
    const ox = S1.ox;
    const tSlam = 4.85;
    const tGrab = 6.52;

    S1.redAlertLight.intensity = pulseLight(t, 0.2, 7.5, 0.35, 1.35);
    // Mini scoreboard pops in cleanly at center desk on "three games, zero points" (t = 1.65s)
    applyPopSquash(S1.miniBoard, t, 1.65, 1.0, 0.16);

    const db = dropBounce(t, 4.55, tSlam, 1.32, 0.805, 0.045);
    const grabU = sm(tGrab, tGrab + 0.36, t);
    if (t < 4.55) {
      S1.dossier.visible = false;
    } else {
      S1.dossier.visible = true;
      S1.dossier.position.set(mix(0.04, -0.26, grabU), mix(db.y, 0.96, grabU), mix(0.66, 0.48, grabU));
      S1.dossier.scale.set(db.sx, db.sy, db.sz);
      // Slight tilt toward camera while resting on desk so "BOARD NOTICE / LOSE 1 = SACKED" reads effortlessly!
      S1.dossier.rotation.x = mix(0.18, 0.52, grabU);
      S1.dossier.rotation.y = mix(0.04, -0.14, grabU);
    }
    updateContactRing(S1.slamRing, 0.04, 0.79, 0.66, t, tSlam, 0.48);

    secondaryRecoil(S1.cup, 0.785, 0, t, tSlam, 0.022, 0.065);
    secondaryRecoil(S1.pen, 0.795, Math.PI / 2, t, tSlam, 0.018, 0.055);

    const envS1 = ENV_LIGHTS.DARK_CLIMAX(ox, [
      { pos: V(ox - 0.9, 1.35, 0.55), col: '#ffd48a', int: 0.24 },
      { pos: V(ox + 1.6, 2.4, -1.8), col: '#ff485c', int: 0.10 * S1.redAlertLight.intensity }
    ]);

    const execRestR = V(ox + 0.80, 0.84, 0.46);
    const execSlam = slamMotion(V(ox + 0.34, 0.92, 0.32), V(ox + 0.12, 0.82, 0.52), t, tSlam, {
      anticDur: 0.42, slamDur: 0.14, holdDur: 0.40, returnDur: 0.38, liftY: 0.24
    });
    let execHandL = execSlam.hand;
    if (t >= 5.35 && t < 6.45) {
      const tapY = Math.abs(Math.sin((t - 5.35) * 10.5)) * 0.055;
      execHandL = V(ox + 0.14, 0.825 + tapY, 0.50);
    }
    const execBlink = periodicBlink(t, 3.6, 0.4, [4.82, 6.48]);
    const execFace = { mouth: t < 4.80 ? 'frown' : 'grit', eye: 1 - execBlink, brow: -0.65 };
    const execP = buildStandingPuppet({
      cfg: BOARD_EXEC, posX: ox + 0.70, posZ: -0.04,
      yaw: -0.42, hyaw: -0.48, hipDy: breath + execSlam.hipDip,
      lean: 0.15 + execSlam.leanAdd,
      handL: execHandL, handR: execRestR, pointHandL: t >= 5.35 && t < 6.45,
      face: execFace, lightPos: V(ox - 0.9, 2.6, 1.4), envLight: envS1
    });
    execP.deskClipBox = { x0: ox - 1.40, x1: ox + 1.40, y0: 0, y1: 0.785, z0: 0.00, z1: 1.06 };
    updateShadowRig(THREE, S1.execShad, execP);
    activePuppets.push(execP);

    const standU = sm(6.15, 6.55, t);
    const mgrBlink = periodicBlink(t, 3.1, 1.1, [4.86, 6.50]);
    const mgrFace = t < 4.85
      ? { mouth: 'frown', eye: 1 - mgrBlink, brow: -0.35, sweat: true }
      : t < 5.35
        ? { mouth: 'surprise', wide: true, eye: 1 - mgrBlink, brow: 0.55, sweat: true }
        : t < 6.48
          ? { mouth: 'frown', eye: 1 - mgrBlink, brow: -0.45, sweat: true }
          : { mouth: 'grit', eye: 1 - mgrBlink, brow: -0.75, sweat: false };

    const restMgrL = V(ox - 0.80, mix(0.84, 0.94, standU), 0.36);
    const restMgrR = V(ox - 0.38, mix(0.84, 0.92, standU), 0.38);
    const grabHandR = t < 6.18 ? restMgrR
      : t < tGrab ? arcReach(restMgrR, V(ox + 0.06, 0.83, 0.52), sm(6.18, tGrab, t), 0.14)
        : arcReach(V(ox + 0.06, 0.83, 0.52), V(ox - 0.28, 1.02, 0.40), grabU, 0.08);

    const mgrP = standU < 0.15
      ? buildSeatedPuppet({
        cfg: MANAGER_YOU, seatX: ox - 0.66, seatY: 0.46, seatZ: -0.04,
        yaw: 0.36, hyaw: 0.42, hipDy: breath, lean: t >= 4.85 && t < 5.35 ? -0.04 : 0.08,
        handL: restMgrL, handR: grabHandR,
        face: mgrFace, lightPos: V(ox - 0.9, 2.6, 1.4), envLight: envS1
      })
      : buildStandingPuppet({
        cfg: MANAGER_YOU, posX: ox - 0.66, posZ: -0.04,
        yaw: mix(0.36, 0.22, standU), hyaw: mix(0.42, 0.18, standU),
        hipDy: mix(-0.12, 0.0, standU) + breath,
        lean: mix(0.08, 0.05, standU),
        handL: restMgrL, handR: grabHandR,
        face: mgrFace, lightPos: V(ox - 0.9, 2.6, 1.4), envLight: envS1
      });
    mgrP.deskClipBox = { x0: ox - 1.40, x1: ox + 1.40, y0: 0, y1: 0.785, z0: 0.00, z1: 1.06 };
    updateShadowRig(THREE, S1.mgrShad, mgrP);
    activePuppets.push(mgrP);

    // Scene 1 Camera Choreography — dedicated crisp push-ins to desk contents!
    //  1) 0.00..1.80: Establishing wide/medium boardroom
    //  2) 2.00..3.45: Dedicated close-in onto centered "0 PTS / 3 GAMES" desk scoreboard!
    //  3) 4.85..5.95: High-angle push-in down onto desk surface to read "BOARD NOTICE / LOSE 1 = SACKED" + finger tap!
    //  4) 6.52..8.80: Dramatic close-in onto Manager rising & snatching red dossier!
    const baseCam = wide ? [0.02, 1.62, 3.85, 0.02, 1.08, 0.10] : [0.02, 1.68, 4.65, 0.02, 1.08, 0.10];
    const closeScore = wide ? [0.02, 1.24, 1.98, 0.02, 1.00, 0.18] : [0.02, 1.26, 2.38, 0.02, 1.00, 0.18];
    const closeDossier = wide ? [0.04, 1.96, 2.05, 0.04, 0.84, 0.56] : [0.04, 2.12, 2.38, 0.04, 0.84, 0.56];
    const closeGrab = wide ? [-0.46, 1.54, 2.75, -0.50, 1.18, 0.14] : [-0.48, 1.56, 3.42, -0.48, 1.16, 0.14];

    const zScore = snapZoom(baseCam, closeScore, t, 2.12, {
      inDur: 0.34, holdDur: 1.10, outDur: 0.42, baseFov: wide ? 40 : 44, closeFov: wide ? 31 : 33
    });
    const z1 = snapZoom(zScore.pose, closeDossier, t, tSlam, {
      inDur: 0.30, holdDur: 1.05, outDur: 0.42, baseFov: zScore.fov, closeFov: wide ? 32 : 34
    });
    const z2 = snapZoom(z1.pose, closeGrab, t, tGrab, {
      inDur: 0.32, holdDur: 2.2, outDur: 0.30, baseFov: z1.fov, closeFov: 35
    });

    const rollW = sm(tSlam - 0.18, tSlam, t) * (1 - sm(tSlam + 0.52, tSlam + 0.95, t));
    const rollRad = (4 * Math.PI / 180) * rollW;
    camera.up.set(Math.sin(rollRad), Math.cos(rollRad), 0);

    view('s1', z2.pose, z2.pose, 0, z2.fov, 6);
    if (t >= tSlam && t < tSlam + 0.24) shake(0.055 * (1 - (t - tSlam) / 0.24));
    return;
  }

  // ==================== SCENE 2 (8.80 - 31.20s): CARRINGTON TACTICAL ROOM ====================
  if (i === 1) {
    const ox = S2.ox;
    S2.updateTacBoard(t);

    S2.gapRedLight.intensity = (t >= 13.55 && t < 21.55) ? pulseLight(t, 13.55, 8.5, 0.15, 0.95) : 0;
    S2.surgePt.intensity = surgeLight(t, 25.44, 0.45, 2.05, 0.20, 1.30);

    const tSweep = 21.60;
    S2.paperStack.visible = t < tSweep + 0.04;
    secondaryRecoil(S2.waterCup, 0.835, 0, t, tSweep, 0.024, 0.075);
    S2.flyingSheets.forEach(s => {
      const dt = t - tSweep;
      if (dt < 0 || dt > 1.8) { s.m.visible = false; return; }
      s.m.visible = true;
      s.m.position.set(-1.16 + s.vx * dt, Math.max(0.02, 0.80 + s.vy * dt - 2.9 * dt * dt), 0.44 + s.vz * dt);
      s.m.rotation.set(s.rx * dt, dt * 2.2, s.rz * dt);
    });

    const envS2 = ENV_LIGHTS.WARM_OFFICE(ox, [
      { pos: V(ox + 0.0, 2.4, 0.8), col: '#ffe28a', int: 0.14 * Math.min(1.5, S2.surgePt.intensity) }
    ]);

    const mgrBlink = periodicBlink(t, 3.2, 0.6, [13.58, 21.62, 25.46]);
    const mgrFace = t < 13.55
      ? { mouth: 'frown', eye: 1 - mgrBlink, brow: -0.45 }
      : t < 21.55
        ? { mouth: 'frown', eye: 1 - mgrBlink, brow: -0.55, sweat: true }
        : t < 25.40
          ? { mouth: 'smirk', eye: 1 - mgrBlink, browL: 0.30, browR: -0.10 }
          : { mouth: t > 28.0 ? 'cheer' : 'smile', eye: 1 - mgrBlink, brow: 0.25 };

    const restL = V(ox - 1.02, 0.92, 0.24);
    const restR = V(ox - 0.54, 0.94, 0.26);
    let mgrHandL = restL, mgrHandR = restR, mgrLean = 0.05, mgrHip = breath, ptR = false;

    if (t >= 12.1 && t < 20.6) {
      const u = sm(12.1, 12.6, t) * (1 - sm(20.1, 20.6, t));
      mgrHandR = arcReach(restR, V(ox - 0.30, 1.14, -0.18), u, 0.12);
      ptR = u > 0.3;
    } else if (t >= 20.8 && t < 23.0) {
      const sw = slamMotion(restL, V(ox - 1.16, 0.84, 0.42), t, tSweep, {
        anticDur: 0.45, slamDur: 0.14, holdDur: 0.30, returnDur: 0.42, liftY: 0.20
      });
      mgrHandL = sw.hand;
      mgrLean += sw.leanAdd;
      mgrHip += sw.hipDip;
    } else if (t >= 25.25) {
      const u = sm(25.25, 25.65, t);
      mgrHandR = arcReach(restR, V(ox - 0.28, 1.24, -0.10), u, 0.14);
      ptR = true;
    }

    const mgrP = buildStandingPuppet({
      cfg: MANAGER_YOU, posX: ox - 0.80, posZ: 0.18,
      yaw: 0.42, hyaw: t >= 25.2 && t < 27.5 ? 0.52 : 0.24,
      hipDy: mgrHip, lean: mgrLean,
      handL: mgrHandL, handR: mgrHandR, pointHandR: ptR,
      face: mgrFace, lightPos: V(ox - 2.4, 3.2, 1.6), envLight: envS2
    });
    updateShadowRig(THREE, S2.mgrShad, mgrP);
    activePuppets.push(mgrP);

    const tPop = 25.55, tStand = 27.55, tHigh5 = 27.95;
    const standKidsU = sm(tStand, tStand + 0.38, t);
    const kBlink = periodicBlink(t, 2.9, 1.5, [25.52, 27.85]);
    const kidFace = t < tPop
      ? { mouth: 'frown', eye: 1 - kBlink, brow: -0.45 }
      : t < 26.6
        ? { mouth: 'surprise', wide: true, eye: 1 - kBlink, brow: 0.55 }
        : { mouth: 'cheer', eye: 1 - kBlink, brow: 0.35 };

    const h5Pulse = Math.exp(-Math.pow((t - tHigh5) / 0.24, 2));
    const h5Center = V(ox + 1.44, 1.38, 0.56);

    const makeKid = (cfg, shad, kx, kz, side) => {
      const yaw = side < 0 ? -0.45 : -0.58;
      const baseH = standKidsU > 0.2 ? 1.02 : 0.78;
      const rL = V(kx - 0.18, baseH, kz + 0.14);
      const rR = V(kx + 0.18, baseH, kz + 0.14);
      const handL = (side > 0 && h5Pulse > 0.02) ? arcReach(rL, h5Center.clone().add(V(0.05, 0, 0)), h5Pulse, 0.10) : rL;
      const handR = (side < 0 && h5Pulse > 0.02) ? arcReach(rR, h5Center.clone().add(V(-0.05, 0, 0)), h5Pulse, 0.10) : rR;
      const p = standKidsU < 0.2
        ? buildSeatedPuppet({
          cfg, seatX: kx, seatY: 0.44, seatZ: kz, yaw, hyaw: t < tPop ? -0.20 : -0.55,
          hipDy: breath * 0.7, lean: t < tPop ? 0.18 : 0.02,
          handL, handR, face: kidFace, lightPos: V(ox - 2.4, 3.2, 1.6), envLight: envS2
        })
        : buildStandingPuppet({
          cfg, posX: kx, posZ: kz, yaw: side < 0 ? 0.35 : -0.55, hyaw: side < 0 ? 0.25 : -0.45,
          hipDy: breath + h5Pulse * 0.05, lean: 0.02,
          handL, handR, face: kidFace, lightPos: V(ox - 2.4, 3.2, 1.6), envLight: envS2
        });
      updateShadowRig(THREE, shad, p);
      return p;
    };
    activePuppets.push(makeKid(KID_A, S2.kidAShad, ox + 1.08, 0.54, -1));
    activePuppets.push(makeKid(KID_B, S2.kidBShad, ox + 1.78, 0.62, 1));

    // 0.55s Flashback silhouette of FORMER_CAPTAIN's back in Leeds white (17.65 - 18.42s)
    if (t >= 17.65 && t <= 18.42) {
      const fbA = sm(17.65, 17.80, t) * (1 - sm(18.25, 18.42, t));
      const capBack = buildStandingPuppet({
        cfg: FORMER_CAPTAIN, posX: ox + 0.12, posZ: 0.95,
        yaw: Math.PI - 0.32, hyaw: Math.PI - 0.32,
        hipDy: breath, lean: 0.04,
        face: { mouth: 'smirk', eye: 1 }, alpha: fbA * 0.90,
        lightPos: V(ox, 3.0, 2.2), envLight: ENV_LIGHTS.DARK_CLIMAX(ox)
      });
      activePuppets.push(capBack);
    }

    const keysS2 = wide
      ? [
        [0.00, [0.15, 1.56, 4.15, 0.18, 1.05, -0.10]],
        [0.32, [-0.15, 1.48, 3.55, 0.05, 1.06, -0.35]],
        [0.64, [-0.55, 1.46, 3.35, -0.35, 1.02, -0.15]],
        [0.85, [0.22, 1.50, 3.75, 0.25, 1.08, -0.12]],
        [1.00, [0.42, 1.52, 4.05, 0.42, 1.08, 0.05]]
      ]
      : [
        [0.00, [0.10, 1.60, 5.15, 0.04, 1.06, -0.10]],
        [0.32, [-0.18, 1.54, 4.90, -0.16, 1.08, -0.30]],
        [0.64, [-0.46, 1.50, 4.50, -0.32, 1.04, -0.15]],
        [0.85, [0.16, 1.54, 4.70, 0.18, 1.08, -0.12]],
        [1.00, [0.42, 1.56, 5.05, 0.42, 1.08, 0.05]]
      ];
    const evalKeys = (keys, kk) => {
      for (let j = 0; j < keys.length - 1; j++) {
        const [k0, p0] = keys[j], [k1, p1] = keys[j + 1];
        if (kk <= k1 || j === keys.length - 2) {
          const u = ez(cl((kk - k0) / Math.max(1e-4, k1 - k0)));
          return p0.map((v, idx) => mix(v, p1[idx], u));
        }
      }
      return keys[keys.length - 1][1];
    };
    const basePose2 = evalKeys(keysS2, k);
    const close442 = wide ? [0.08, 1.24, 2.38, 0.12, 1.12, -0.58] : [0.08, 1.26, 2.68, 0.12, 1.12, -0.58];
    const z442 = snapZoom(basePose2, close442, t, 25.44, {
      inDur: 0.35, holdDur: 1.55, outDur: 0.55, baseFov: wide ? 40 : 44, closeFov: 32
    });
    view('s2', z442.pose, z442.pose, 0, z442.fov, 6);
    if (t >= tSweep && t < tSweep + 0.18) shake(0.032 * (1 - (t - tSweep) / 0.18));
    return;
  }

  // ==================== SCENE 3 (31.20 - 46.56s): AWAY STADIUM -- FERGIE TIME ====================
  if (i === 2) {
    const ox = S3.ox;
    const tGoal = 43.65;
    const tClock = 44.95;
    // Away match: when United scores at 90+3', home stands slump quietly while United's away section erupts!
    updateStadiumCrowd(S3.crowd, t, { awayGoalTime: tGoal });

    S3.updateClockScreen(t >= tGoal, (t - tGoal) * 7.0);
    if (t >= tClock) {
      applyPopSquash(S3.clockGrp, t, tClock, 1.22, 0.12);
    } else {
      S3.clockGrp.visible = true;
      S3.clockGrp.scale.setScalar(1.04);
    }

    S3.goalSurgeLight.intensity = surgeLight(t, tGoal, 0.0, 2.4, 0.15, 1.4);

    const netDt = t - tGoal;
    const bulge = (netDt > 0 && netDt < 1.8) ? Math.sin(Math.min(1, netDt * 9) * Math.PI * 0.5) * Math.exp(-netDt * 2.4) * (1 + 0.25 * Math.cos(netDt * 18)) : 0;
    S3.updateGoalNetBulge(Math.max(0, bulge));

    let bxPos = V(2.4, 0.15, 0.6);
    if (t < 39.2) {
      bxPos.set(2.8 - (t - 31.2) * 0.06, 0.15, 0.5);
    } else if (t < 40.8) {
      const u = (t - 39.2) / 1.6;
      bxPos.set(mix(2.6, 3.2, u), 0.15 + Math.abs(Math.sin(u * Math.PI * 4)) * 0.06, mix(0.6, -2.1, u));
    } else if (t < 42.4) {
      const u = (t - 40.8) / 1.6;
      bxPos.set(mix(3.2, 0.15, u), 0.15 + Math.sin(u * Math.PI) * 0.85, mix(-2.1, -1.65, u));
    } else if (t < tGoal) {
      const u = clamp((t - 42.4) / (tGoal - 42.4), 0, 1);
      bxPos.copy(S3.shotCurve.getPoint(u));
    } else {
      const dt = Math.min(1.5, t - tGoal);
      bxPos.set(1.25 - dt * 0.12, Math.max(0.15, 1.32 - 1.8 * dt * dt), -6.15 + dt * 0.15);
    }
    S3.ball.position.copy(bxPos);
    // Deterministic 3D spin by time t (identical across parallel render workers!)
    const spinRate = t >= 42.40 ? 14.0 : (t >= 39.20 ? 9.0 : 2.5);
    S3.ball.rotation.set(t * spinRate, t * spinRate * 0.62, t * 2.8);
    S3.ballShad.position.set(bxPos.x, 0.02, bxPos.z);

    if (t >= 42.40 && t < 44.35) {
      const uDraw = clamp((t - 42.40) / (tGoal - 42.40), 0.05, 1);
      S3.shotTrail.visible = true;
      S3.trailGeo.setDrawRange(0, Math.floor(S3.trailTotalIdx * uDraw));
      S3.shotTrail.material.opacity = t < tGoal ? 0.92 : Math.max(0, 0.92 * (1 - (t - tGoal) / 0.70));
    } else {
      S3.shotTrail.visible = false;
    }

    S3.dust.forEach((d, idx) => {
      const isKick = idx < 5;
      const dt = t - (isKick ? 42.42 : tGoal);
      if (dt < 0 || dt > 0.65) { d.m.visible = false; return; }
      d.m.visible = true;
      const base = isKick ? V(0.15, 0.14, -1.65) : V(1.25, 1.25, -5.85);
      d.m.position.set(base.x + Math.cos(d.ang) * d.spd * dt, Math.max(0.04, base.y + d.up * dt - 2.4 * dt * dt), base.z + Math.sin(d.ang) * d.spd * dt);
      d.m.scale.setScalar(Math.max(0.05, 1 - dt / 0.65));
    });

    updateContactRing(S3.netRing, 1.25, 1.28, -5.30, t, tGoal, 0.55);

    const envS3 = ENV_LIGHTS.SUNNY_PITCH(ox, [
      { pos: V(ox + 1.0, 2.2, -3.8), col: '#ffd966', int: 0.14 * Math.min(1.5, S3.goalSurgeLight.intensity) }
    ]);

    const isShouting = t >= 37.52 && t <= 39.15;
    const isTapping = t >= 35.45 && t < 37.52;
    const isCelebrating = t >= 44.80;
    const mgrX = ox + (isCelebrating ? -0.95 : -1.85), mgrZ = isCelebrating ? 1.85 : 2.05;
    const mBlink = periodicBlink(t, 3.3, 0.5, [35.45, 37.60, 44.88]);

    const mgrFace = isShouting
      ? { mouth: 'grit', viseme, shout: true, eye: 1 - mBlink, brow: -0.80 }
      : isCelebrating
        ? { mouth: 'cheer', eye: 1 - mBlink, brow: 0.45 }
        : isTapping
          ? { mouth: 'grit', eye: 1 - mBlink, brow: -0.55 }
          : { mouth: 'smile', eye: 1 - mBlink, brow: 0.15 };

    const mRestL = V(mgrX - 0.22, 0.94, mgrZ + 0.08);
    const mRestR = V(mgrX + 0.22, 0.94, mgrZ + 0.08);
    let mHandL = mRestL, mHandR = mRestR, ptR = false, jumpY = 0;

    if (isTapping) {
      const raiseU = sm(35.45, 35.85, t);
      const wristPos = V(mgrX - 0.06, 1.12, mgrZ + 0.30);
      mHandL = arcReach(mRestL, wristPos, raiseU, 0.08);
      const tap1 = Math.exp(-Math.pow((t - 36.10) / 0.09, 2));
      const tap2 = Math.exp(-Math.pow((t - 36.50) / 0.09, 2));
      const tapH = Math.max(tap1, tap2);
      const hoverPos = wristPos.clone().add(V(0.11, 0.10 - tapH * 0.08, 0.04));
      mHandR = arcReach(mRestR, hoverPos, raiseU, 0.10);
      ptR = true;
      watchCloseData = { pos: wristPos.clone(), tapPulse: tapH };
      updateContactRing(S3.watchRing, wristPos.x - ox, wristPos.y, wristPos.z + 0.04, t, tap2 > tap1 ? 36.50 : 36.10, 0.30);
    } else {
      S3.watchRing.visible = false;
    }

    if (isShouting) {
      const shU = sm(37.52, 37.72, t);
      mHandR = arcReach(mRestR, V(mgrX + 0.44, 1.24, mgrZ + 0.22), shU, 0.10);
      mHandL = arcReach(mRestL, V(mgrX - 0.34, 1.06, mgrZ + 0.16), shU, 0.06);
      ptR = true;
    } else if (isCelebrating) {
      const dtC = t - 44.80;
      jumpY = Math.abs(Math.sin(dtC * 6.5)) * Math.exp(-dtC * 0.7) * 0.22;
      mHandL = V(mgrX - 0.44, 1.52 + jumpY, mgrZ + 0.12);
      mHandR = V(mgrX + 0.44, 1.56 + jumpY, mgrZ + 0.14);
    }

    const mgrP = buildStandingPuppet({
      cfg: MANAGER_YOU, posX: mgrX, posZ: mgrZ,
      yaw: isShouting || isTapping ? 0.12 : (isCelebrating ? 0.08 : 0.48),
      hyaw: isShouting || isTapping ? 0.04 : (isCelebrating ? 0.05 : 0.36),
      yBase: jumpY, hipDy: breath, lean: isShouting ? 0.10 : 0.04,
      handL: mHandL, handR: mHandR, pointHandR: ptR,
      face: mgrFace, lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    updateShadowRig(THREE, S3.mgrShad, mgrP);
    activePuppets.push(mgrP);

    const wU = sm(39.20, 40.80, t);
    const sU = sm(40.80, 42.45, t);
    const kidAX = ox + mix(2.4, 3.1, wU);
    const kidAZ = mix(0.6, -2.15, wU);
    const kidAP = buildStandingPuppet({
      cfg: KID_A, posX: kidAX, posZ: kidAZ,
      yaw: t < 40.5 ? Math.PI - 0.2 : -1.25, hyaw: t < 40.5 ? Math.PI - 0.3 : -1.15,
      hipDy: breath, lean: 0.12, walkPhase: t * 2.2, walkAmp: (t >= 39.2 && t < 41.2) ? 1.25 : 0.2,
      face: { mouth: t > tGoal ? 'cheer' : 'grit', eye: 1 },
      lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    updateShadowRig(THREE, S3.kidAShad, kidAP);
    activePuppets.push(kidAP);

    const kidBX = ox + mix(-0.85, 0.05, sU);
    const kidBZ = mix(-0.2, -1.55, sU);
    const kickLift = Math.exp(-Math.pow((t - 42.42) / 0.14, 2));
    const kidBP = buildStandingPuppet({
      cfg: KID_B, posX: kidBX, posZ: kidBZ,
      yaw: t > tGoal ? 0.25 : (t < 40.2 ? -0.42 : Math.PI - 0.18),
      hyaw: t > tGoal ? 0.15 : (t < 40.2 ? -0.52 : Math.PI - 0.10),
      yBase: t > tGoal ? Math.abs(Math.sin((t - tGoal) * 7)) * 0.14 : 0,
      hipDy: breath, lean: 0.10 - kickLift * 0.08,
      walkPhase: t * 2.4, walkAmp: (t >= 39.8 && t < 42.3) ? 1.3 : 0.15,
      handL: t > tGoal ? V(kidBX - 0.42, 1.50, kidBZ) : undefined,
      handR: t > tGoal ? V(kidBX + 0.42, 1.50, kidBZ) : undefined,
      face: { mouth: t > tGoal ? 'cheer' : 'grit', eye: 1 },
      lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    updateShadowRig(THREE, S3.kidBShad, kidBP);
    activePuppets.push(kidBP);

    const defAP = buildStandingPuppet({
      cfg: OPP_DEF_A, posX: ox + 2.05, posZ: -1.65, yaw: 0.65, hyaw: 0.75,
      hipDy: breath, lean: 0.08, walkPhase: t * 1.8, walkAmp: t < 42.5 ? 0.7 : 0,
      face: { mouth: t > tGoal ? 'surprise' : 'frown', eye: 1, sweat: t > 41.0 },
      lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    const defBP = buildStandingPuppet({
      cfg: OPP_DEF_B, posX: ox - 0.95, posZ: -2.45, yaw: 0.30, hyaw: 0.40,
      hipDy: breath, lean: 0.06,
      face: { mouth: 'frown', eye: 1 },
      lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    const diveU = sm(42.55, 43.65, t);
    const gkX = ox + 0.15 + diveU * 0.62;
    const gkP = buildStandingPuppet({
      cfg: OPP_GK, posX: gkX, posZ: -4.75, yaw: 0.08, hyaw: 0.25,
      hipDy: breath - diveU * 0.22, lean: 0.04 + diveU * 0.12, roll: -diveU * 0.55,
      handR: diveU > 0.05 ? V(gkX + 0.52, 1.18, -4.70) : undefined,
      face: { mouth: diveU > 0.3 ? 'surprise' : 'grit', wide: diveU > 0.3, eye: 1 },
      lightPos: V(ox + 2.2, 4.4, 2.0), envLight: envS3
    });
    updateShadowRig(THREE, S3.defAShad, defAP);
    updateShadowRig(THREE, S3.defBShad, defBP);
    updateShadowRig(THREE, S3.gkShad, gkP);
    activePuppets.push(defAP, defBP, gkP);

    if (t < 35.25) {
      const u = sm(31.20, 35.25, t);
      const a = wide ? [-0.6, 2.15, 6.2, 0.2, 1.15, -1.8] : [-0.6, 2.25, 6.8, 0.2, 1.15, -1.8];
      const b = wide ? [-1.55, 1.62, 4.35, -1.65, 1.28, 1.6] : [-1.55, 1.66, 4.75, -1.65, 1.28, 1.6];
      view('s3', a, b, u, wide ? 40 : 44, 6);
    } else if (t < 39.25) {
      // Keep Manager's face & wristwatch well above 74.5% subtitle band!
      const u = sm(35.25, 39.25, t);
      const a = wide ? [-1.72, 1.42, 4.10, -1.82, 1.14, 2.05] : [-1.74, 1.42, 4.35, -1.84, 1.12, 2.05];
      const b = wide ? [-1.80, 1.44, 3.78, -1.85, 1.18, 2.05] : [-1.80, 1.44, 4.02, -1.85, 1.16, 2.05];
      view('s3', a, b, u, wide ? 34 : 37, 6, undefined, '_cu');
    } else if (t < 44.80) {
      const u = cl((t - 39.25) / (44.80 - 39.25));
      const pKeys = wide
        ? [
          [0.00, [1.8, 2.45, 3.8, 1.6, 0.95, -1.8]],
          [0.45, [0.4, 2.10, 2.2, 0.4, 0.95, -2.8]],
          [0.82, [0.35, 1.95, 0.4, 0.65, 1.25, -5.2]],
          [1.00, [0.40, 2.15, -0.3, 0.55, 1.65, -5.4]]
        ]
        : [
          [0.00, [1.7, 2.55, 4.4, 1.4, 0.95, -1.8]],
          [0.45, [0.35, 2.15, 2.7, 0.4, 0.95, -2.8]],
          [0.82, [0.35, 2.00, 1.0, 0.65, 1.25, -5.2]],
          [1.00, [0.40, 2.20, 0.3, 0.55, 1.65, -5.4]]
        ];
      viewPath('s3', pKeys, u, wide ? 40 : 44, 6, undefined, '_play');
    } else {
      // Frame celebrating Manager cleanly alongside the glowing 90+3' Fergie Time clock in both 9:16 & 16:9!
      const u = sm(44.80, 45.35, t);
      const a = wide ? [-0.45, 1.92, 5.25, -0.25, 1.62, -1.8] : [-0.48, 1.88, 5.95, -0.30, 1.62, -1.8];
      const b = wide ? [-0.58, 1.78, 4.88, -0.32, 1.66, -1.8] : [-0.58, 1.80, 5.65, -0.36, 1.66, -1.8];
      view('s3', a, b, u, wide ? 38 : 44, 6, undefined, '_cel');
    }

    if (t >= tGoal && t < tGoal + 0.26) shake(0.062 * (1 - (t - tGoal) / 0.26));
    return;
  }

  // ==================== SCENE 4 & 5 (46.56 - 68.65s): TABLE CLIMB & LEEDS SHOWDOWN ====================
  if (i >= 3) {
    const ox = S4.ox;
    const tLeeds = 57.04;
    const tCupDown = 57.45;
    const tSplit = 61.28;

    S4.updateLeagueTable(t);

    if (t >= 50.75 && t < 51.45) {
      applyPopSquash(S4.tableBoard, t, 50.75, 1.08, 0.08);
    } else if (t >= tLeeds && t < tLeeds + 0.70) {
      applyPopSquash(S4.tableBoard, t, tLeeds, 1.08, 0.10);
    } else {
      S4.tableBoard.visible = true;
      S4.tableBoard.scale.setScalar(1.08);
    }

    const splitU = sm(tLeeds - 0.15, tLeeds + 0.45, t);
    const wallSplitU = sm(tSplit, tSplit + 0.45, t);
    // Crisp deep crimson-rose left & royal-blue right split tones (zero skin-tone chromaticity!)
    S4.backWallLeft.material.color.lerpColors(new THREE.Color('#9ab4d6'), new THREE.Color('#8a203c'), wallSplitU * 0.92);
    S4.backWallRight.material.color.lerpColors(new THREE.Color('#9ab4d6'), new THREE.Color('#1d448a'), wallSplitU * 0.92);

    const [lampL, lampR] = S4.pillarLights;
    lampL.pt.color.lerpColors(new THREE.Color('#c8def8'), new THREE.Color('#ff5a52'), splitU);
    lampL.pt.intensity = mix(0.65, 1.45, splitU);
    lampL.bulb.material.emissive.copy(lampL.pt.color);

    lampR.pt.color.lerpColors(new THREE.Color('#c8def8'), new THREE.Color('#66b2ff'), splitU);
    lampR.pt.intensity = mix(0.65, 1.45, splitU);
    lampR.bulb.material.emissive.copy(lampR.pt.color);

    const envS4L = ENV_LIGHTS.GOLD_TRIUMPH(ox, [
      { pos: V(ox - 2.6, 2.1, -1.2), col: splitU > 0.3 ? '#ff645c' : '#ffe38c', int: 0.22 }
    ]);
    const envS4R = ENV_LIGHTS.GOLD_TRIUMPH(ox, [
      { pos: V(ox + 2.6, 2.1, -1.2), col: '#66b4ff', int: 0.24 },
      { pos: V(ox + 1.4, 2.4, 0.6), col: '#ffd93b', int: 0.14 }
    ]);

    const mgrX = ox - 0.86, mgrZ = 0.08;
    const mBlink = periodicBlink(t, 3.3, 0.8, [50.80, tLeeds, tSplit]);
    const sipWave = t < 56.8 ? 0.5 + 0.5 * Math.sin((t - 47.0) * 1.4) : 0;
    const mgrFace = t < tLeeds
      ? { mouth: 'smile', eye: 1 - mBlink, brow: 0.20 }
      : { mouth: 'grit', eye: 1 - mBlink, brow: -0.70 };

    const cupTablePos = V(ox - 0.56, 0.785, 0.54);
    const cupSipPos = V(mgrX + 0.24, 1.24 + sipWave * 0.08, mgrZ + 0.26);
    const downU = sm(tLeeds + 0.05, tCupDown, t);
    let mHandR;
    if (t < tLeeds + 0.05) {
      mHandR = cupSipPos.clone();
      S4.cup.position.set(mHandR.x - ox, mHandR.y - 0.05, mHandR.z + 0.02);
    } else if (t < tCupDown) {
      mHandR = arcReach(cupSipPos, cupTablePos.clone().add(V(0, 0.06, 0)), downU, 0.05);
      S4.cup.position.set(mHandR.x - ox, mHandR.y - 0.05, mHandR.z);
    } else {
      S4.cup.position.set(cupTablePos.x - ox, cupTablePos.y, cupTablePos.z);
      secondaryRecoil(S4.cup, cupTablePos.y, 0, t, tCupDown, 0.015, 0.045);
      const retU = sm(tCupDown + 0.12, tCupDown + 0.55, t);
      mHandR = arcReach(cupTablePos.clone().add(V(0, 0.06, 0)), V(mgrX + 0.26, 0.86, mgrZ + 0.34), retU, 0.06);
    }
    secondaryRecoil(S4.tablePapers, 0.782, 0, t, tCupDown, 0.014, 0.035);
    updateContactRing(S4.cupRing, cupTablePos.x - ox, 0.79, cupTablePos.z, t, tCupDown, 0.36);

    const mgrP = buildStandingPuppet({
      cfg: MANAGER_YOU, posX: mgrX, posZ: mgrZ,
      yaw: mix(0.28, 0.52, splitU), hyaw: mix(0.18, 0.58, splitU),
      hipDy: breath, lean: mix(0.03, 0.09, splitU),
      handL: V(mgrX - 0.22, 0.90, mgrZ + 0.20), handR: mHandR,
      face: mgrFace, lightPos: V(ox - 1.8, 3.4, 1.8), envLight: envS4L
    });
    mgrP.deskClipBox = { x0: ox - 1.20, x1: ox + 1.20, y0: 0, y1: 0.785, z0: 0.08, z1: 1.04 };
    updateShadowRig(THREE, S4.mgrShad, mgrP);
    activePuppets.push(mgrP);

    if (t >= tLeeds - 0.16) {
      const entU = sm(tLeeds - 0.16, tLeeds + 0.62, t);
      const capX = ox + mix(1.75, 0.86, entU);
      const capZ = 0.08;
      const cBlink = periodicBlink(t, 3.4, 0.3, [tLeeds + 0.20, tSplit]);
      const crossed = naturalArms(FORMER_CAPTAIN, capX, capZ, -0.52, 'crossed');
      const capP = buildStandingPuppet({
        cfg: FORMER_CAPTAIN, posX: capX, posZ: capZ,
        yaw: -0.52, hyaw: -0.58,
        hipDy: breath * 0.9, lean: 0.02,
        walkPhase: (1 - entU) * 1.4, walkAmp: (1 - entU) * 0.9,
        ...crossed,
        face: { mouth: 'smirk', eye: 1 - cBlink, browL: -0.15, browR: 0.35 },
        alpha: sm(tLeeds - 0.16, tLeeds + 0.10, t),
        lightPos: V(ox + 1.8, 3.4, 1.8), envLight: envS4R
      });
      capP.deskClipBox = { x0: ox - 1.20, x1: ox + 1.20, y0: 0, y1: 0.785, z0: 0.08, z1: 1.04 };
      updateShadowRig(THREE, S4.capShad, capP);
      activePuppets.push(capP);
    }

    const baseCam4 = wide ? [-0.20, 1.56, 3.95, -0.12, 1.20, -0.45] : [-0.26, 1.62, 4.95, -0.18, 1.20, -0.45];
    const climbEnd = wide ? [0.00, 1.52, 3.75, 0.00, 1.20, -0.45] : [-0.14, 1.58, 4.85, -0.10, 1.20, -0.45];
    const standoff = wide ? [0.00, 1.58, 4.25, 0.00, 1.20, -0.25] : [0.00, 1.64, 5.45, 0.00, 1.20, -0.25];
    const closeCard = wide ? [0.00, 1.48, 2.85, 0.00, 1.32, -1.35] : [0.00, 1.50, 3.45, 0.00, 1.32, -1.35];

    let curPose;
    if (t < 56.6) {
      const u = sm(46.56, 56.6, t);
      curPose = baseCam4.map((v, idx) => mix(v, climbEnd[idx], u));
    } else {
      const u = sm(59.8, 62.5, t);
      curPose = climbEnd.map((v, idx) => mix(v, standoff[idx], u));
    }
    const zL = snapZoom(curPose, closeCard, t, tLeeds, {
      inDur: 0.30, holdDur: 1.55, outDur: 0.70, baseFov: wide ? 40 : 44, closeFov: 33
    });
    view('s4', zL.pose, zL.pose, 0, zL.fov, 6);
    if (t >= tCupDown && t < tCupDown + 0.16) shake(0.025 * (1 - (t - tCupDown) / 0.16));
    return;
  }
}

// ============================================================================
// 2D CONVEX HULL FOR DESK CLIPPING + FOREGROUND DoF + 2.5D PUPPET RENDERER
// ============================================================================
function convexHull2D(pts) {
  const sorted = [...pts].sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);
  if (sorted.length <= 2) return sorted;
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}

function drawForegroundDoF(g, sceneIdx, t, W, H) {
  const s = Math.min(W, H) / 1080;
  g.save();
  g.filter = `blur(${Math.round(7 * s)}px)`;
  g.globalAlpha = 0.42;
  if (sceneIdx === 0) {
    g.fillStyle = '#242c42';
    g.fillRect(-10, H - 150 * s, 95 * s, 170 * s);
    g.fillStyle = '#362a24';
    g.beginPath(); g.arc(W + 25 * s, H - 50 * s, 115 * s, 0, Math.PI * 2); g.fill();
  } else if (sceneIdx === 1) {
    g.fillStyle = '#3d7044';
    g.beginPath(); g.ellipse(38 * s, 92 * s, 86 * s, 44 * s, 0.45, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5c4636';
    g.fillRect(W - 95 * s, H - 115 * s, 115 * s, 130 * s);
  } else if (sceneIdx === 2) {
    g.fillStyle = '#36683a';
    g.beginPath(); g.moveTo(0, H); g.lineTo(145 * s, H); g.lineTo(70 * s, H - 65 * s); g.lineTo(0, H - 78 * s); g.closePath(); g.fill();
  } else if (sceneIdx === 3) {
    g.fillStyle = '#47362b';
    g.fillRect(W - 85 * s, H - 140 * s, 100 * s, 160 * s);
    g.fillStyle = '#2d3344';
    g.fillRect(-15, H - 130 * s, 78 * s, 150 * s);
  }
  g.restore();
}

window.drawPuppets = function drawPuppets(g, f, W, H) {
  const t = f / FPS;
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

  const sorted = [...activePuppets].sort((a, b) => proj(b.hip).d - proj(a.hip).d);

  for (const J of sorted) {
    g.save();
    g.globalAlpha = J.alpha ?? 1;

    let hull = null;
    if (J.deskClipBox) {
      const B = J.deskClipBox;
      const corners = [];
      for (const x of [B.x0, B.x1]) {
        for (const y of [B.y0, B.y1]) {
          for (const z of [B.z0, B.z1]) corners.push(proj(V(x, y, z)));
        }
      }
      hull = convexHull2D(corners);
    }

    g.save();
    if (hull && hull.length >= 3) {
      g.beginPath();
      g.rect(0, 0, W, H);
      g.moveTo(hull[0].x, hull[0].y);
      for (let k = hull.length - 1; k >= 1; k--) g.lineTo(hull[k].x, hull[k].y);
      g.closePath();
      g.clip('evenodd');
    }
    drawLegsAndPelvis(g, proj, J, DEFAULT_INK);
    g.restore();

    const chestD = proj(J.chest).d;
    const headD = proj(J.head).d;
    const backArms = [], midArms = [], fgArms = [];
    for (const idx of [0, 1]) {
      const shP = proj(J.arms[idx][0]), elP = proj(J.arms[idx][1]), hdP = proj(J.arms[idx][2]);
      const reachesFront = Math.min(elP.d, hdP.d) < chestD - 0.035;
      const isBack = !reachesFront && (shP.d > chestD + 0.03);
      const isInFrontOfHead = hdP.d < headD - 0.06 && J.arms[idx][2].y > J.chest.y + 0.06;
      if (isBack) backArms.push(idx);
      else if (isInFrontOfHead) fgArms.push(idx);
      else midArms.push(idx);
    }
    const byDepth = (i, j) => (proj(J.arms[j][0]).d + proj(J.arms[j][2]).d) - (proj(J.arms[i][0]).d + proj(J.arms[i][2]).d);
    backArms.sort(byDepth); midArms.sort(byDepth); fgArms.sort(byDepth);

    for (const idx of backArms) drawArm(g, proj, J.arms[idx], J, idx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    g.save();
    if (J.deskClipBox) {
      const B = J.deskClipBox;
      const frontFace = convexHull2D([
        proj(V(B.x0, B.y0, B.z1)), proj(V(B.x1, B.y0, B.z1)),
        proj(V(B.x1, B.y1, B.z1)), proj(V(B.x0, B.y1, B.z1)),
        proj(V(B.x0, B.y1, B.z0)), proj(V(B.x1, B.y1, B.z0))
      ]);
      if (frontFace.length >= 3) {
        g.beginPath();
        g.rect(0, 0, W, H);
        g.moveTo(frontFace[0].x, frontFace[0].y);
        for (let k = frontFace.length - 1; k >= 1; k--) g.lineTo(frontFace[k].x, frontFace[k].y);
        g.closePath();
        g.clip('evenodd');
      }
    }
    drawTorso(g, proj, camera, J, DEFAULT_INK);
    g.restore();

    const pC = proj(J.chest), pH = proj(J.head);
    const nw = 0.088 * J.cfg.scale * pC.s;
    g.lineCap = 'round';
    g.strokeStyle = DEFAULT_INK; g.lineWidth = nw + 11;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();
    g.strokeStyle = J.cfg.skin; g.lineWidth = nw;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();

    for (const idx of midArms) drawArm(g, proj, J.arms[idx], J, idx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    drawHead(g, proj, camera, J.lightPos, J, J.face, DEFAULT_INK);
    for (const idx of fgArms) drawArm(g, proj, J.arms[idx], J, idx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    g.restore();
  }

  // Draw crisp cartoon wristwatch dial on Manager's left wrist during Fergie Time tap!
  if (watchCloseData) {
    const wp = proj(watchCloseData.pos);
    const r = 0.052 * wp.s;
    g.save();
    g.translate(wp.x, wp.y);
    g.fillStyle = '#222838';
    g.strokeStyle = DEFAULT_INK;
    g.lineWidth = Math.max(2, r * 0.18);
    g.beginPath(); g.roundRect(-r * 0.65, -r * 1.45, r * 1.3, r * 2.9, r * 0.3); g.fill(); g.stroke();
    g.fillStyle = '#ffd93b';
    g.beginPath(); g.arc(0, 0, r * 1.18, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, 0, r * 0.88, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c81d2e';
    g.lineWidth = Math.max(2, r * 0.16);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.62); g.moveTo(0, 0); g.lineTo(r * 0.48, -r * 0.18); g.stroke();
    if (watchCloseData.tapPulse > 0.15) {
      g.strokeStyle = '#ffd93b';
      g.globalAlpha = watchCloseData.tapPulse;
      g.lineWidth = Math.max(2, r * 0.22);
      g.beginPath(); g.arc(0, 0, r * (1.45 + (1 - watchCloseData.tapPulse) * 1.1), 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  if (activeFgOverlay !== null && activeFgOverlay < 4) {
    drawForegroundDoF(g, activeFgOverlay, t, W, H);
  }
};

boot(FR, state, { smoothHalfWin: 2, flashScenes: [] });
