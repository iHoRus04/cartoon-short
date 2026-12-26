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
  arcReach, slamMotion
} from './characters/roster.js';
import { LIGHT_PRESETS, ENV_LIGHTS, pulseLight, surgeLight } from './light_presets.js';
import {
  applyPopSquash, dropBounce, secondaryRecoil, makeContactRing, updateContactRing
} from './prop_fx.js';

// ============================================================================
// EPISODE 1/5: "THE CARRINGTON PURGE"
// Timeline & Fact vs What-If Note (SKILL.md Section 1b):
// - Setting: Hypothetical Championship season following Manchester United's relegation (#18).
// - Real elements preserved: Carrington training complex architecture (sunny training pitches,
//   modern dressing room, glass atrium), Championship 46-game opening day context, club colors
//   (United red/white/black; rival Leeds United white/blue/gold) with ZERO real logos or sponsors.
// - Core What-If premise: You take over as new United boss at Carrington, cut the £350K/wk captain
//   on day one, promote three 18-year-olds into the Starting XI, go 0-2 down at halftime on opening
//   day, and watch your cut captain appear on the stadium big screen in rival Leeds United white.
// ============================================================================

const FR = await (await fetch('./fr.json')).json();
const N_FRAMES = FR.length;
const FPS = 30;
const SIM_HZ = 240;
const SUB = SIM_HZ / FPS; // 8 substeps/frame -> exact 240Hz spring simulation
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sm = (a, b, t) => { const u = cl((t - a) / Math.max(1e-5, b - a)); return u * u * (3 - 2 * u); };

// Supporting squad players for Scene 2 benches (shared BASE_PUPPET frame per SKILL.md 1b)
const SQUAD_BENCH_A = {
  ...BASE_PUPPET,
  scale: heightScale(1.80), skin: '#d9a270', hair: '#231a15', hairStyle: 'buzz',
  kit: 'utd_training', shirtA: '#c81d2e', shirtB: '#222634',
  shortSleeve: true, sleeveCol: '#222634', cuffCol: '#f0ede6',
  shorts: '#1e2230', socks: '#202432', shoes: '#2c3347'
};
const SQUAD_BENCH_B = {
  ...BASE_PUPPET,
  scale: heightScale(1.83), skin: '#f2c7a2', hair: '#4a3321', hairStyle: 'cropped',
  kit: 'utd_training', shirtA: '#c81d2e', shirtB: '#222634',
  shortSleeve: true, sleeveCol: '#222634', cuffCol: '#f0ede6',
  shorts: '#1e2230', socks: '#202432', shoes: '#2c3347'
};

// 5 Sets spaced 90m apart so 16:9 wide FOV never sees neighboring sets
const SET = { s1: 0, s2: 90, s3: 180, s4: 270, s5: 360 };

// 80% bright warm daylight / modern cream (s1, s2, s3, s5: mean Y ~ 0.48-0.56)
// ONLY 1 dark dramatic scene (s4 stadium: mean Y ~ 0.30, black floor >= 22/255)
const lights = {
  s1: LIGHT_PRESETS.WARM_OFFICE(),
  s2: LIGHT_PRESETS.MODERN_BRIGHT(),
  s3: LIGHT_PRESETS.SUNNY_PITCH({ sunI: 1.32, hemi: 1.24, skyTop: '#6098cc', skyHor: '#a4c2de', fog: '#aac4dc' }),
  s4: LIGHT_PRESETS.DARK_CLIMAX(),
  s5: LIGHT_PRESETS.WARM_OFFICE({ az: 54, el: 40, sun: '#ffe7be', sunI: 1.44, sky: '#eee4d4', ground: '#94806a', fog: '#dad0bf', vig: 0.13 })
};
registerSets(SET, lights);

// ============================================================================
// LOAD BLENDER GLB HERO PROPS & REUSED ENVIRONMENT PROPS
// ============================================================================
const loader = new GLTFLoader();
const GLB_LIST = [
  ['relegation_stamp_desk', './assets/common/relegation_stamp_desk.glb'],
  ['payroll_ledger_board', './assets/common/payroll_ledger_board.glb'],
  ['newspaper_glass_frame', './assets/carrington_purge/newspaper_glass_frame.glb'],
  ['stadium_jumbotron_board', './assets/common/stadium_jumbotron_board.glb'],
  ['stamp_desk', './assets/united_v2/stamp_desk.glb'],
  ['money_desk', './assets/united_v2/money_desk.glb'],
  ['desk_papers', './assets/united_v2/desk_papers.glb'],
  ['locker_bench', './assets/united_v2/locker_bench.glb'],
  ['kit_bags', './assets/united_v2/kit_bags.glb'],
  ['world_cup_trophy', './assets/common/world_cup_trophy.glb'],
  ['rainy_stadium', './assets/united_v2/rainy_stadium.glb']
];

const models = {};
for (const [key, url] of GLB_LIST) {
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const isGlass = /shard_|glass/i.test(o.name) || /glass/i.test(o.material?.name || '');
    const isTextSurf = /^text_surface_/i.test(o.name);
    const convert = m => {
      if (isGlass) {
        return new THREE.MeshBasicMaterial({
          color: '#d9effa',
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          side: THREE.DoubleSide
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
    o.castShadow = !isGlass && !isTextSurf;
    o.receiveShadow = !isGlass;
    if (isGlass || isTextSurf) {
      o.userData.ndSkip = true;
      o.userData.ol = 0;
    } else if (!/screen|label|line/i.test(o.name)) {
      o.userData.ol = 1;
    }
  });
  models[key] = gltf.scene;
}

function spawnProp(parent, key, x = 0, y = 0, z = 0, ry = 0) {
  const o = models[key].clone(true);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  parent.add(o);
  return o;
}

function makeGlbCanvasTex(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false; // Mandatory for GLTF UV coordinates (manifest.json)
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

function bindSurfaceTex(rootObj, nodeName, tex) {
  const node = rootObj.getObjectByName(nodeName);
  if (!node) return null;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  node.material = mat;
  node.userData.ndSkip = true;
  node.userData.ol = 0;
  return node;
}

// Helper for potted office/atrium plant (wing set dressing)
function addOfficePlant(parent, x, z, scale = 1.0) {
  const pg = new THREE.Group();
  pg.position.set(x, 0, z);
  pg.scale.setScalar(scale);
  parent.add(pg);
  cshad(parent, x, 0, z, 0.42 * scale, 0.42 * scale, 0.30);
  cy(pg, 0.20, 0.15, 0.38, '#d6cbb8', 0, 0.19, 0, 16);
  cy(pg, 0.18, 0.18, 0.04, '#6e5239', 0, 0.37, 0, 14);
  cy(pg, 0.025, 0.032, 0.55, '#6b4c35', 0, 0.62, 0, 10);
  const leafCols = ['#4d8c52', '#5ea363', '#3f7844'];
  for (let i = 0; i < 9; i++) {
    const ang = i * 2.15;
    const rad = 0.14 + (i % 3) * 0.06;
    const ly = 0.54 + i * 0.085;
    const lf = add(new THREE.SphereGeometry(0.145, 10, 8), C(leafCols[i % 3]),
      Math.cos(ang) * rad, ly, Math.sin(ang) * rad, pg);
    lf.scale.set(1.15, 0.72, 1.0);
    lf.userData.ol = 1;
  }
  return pg;
}

// Helper for 240Hz pre-baked spring channel over all frames
function bakeSpring(fnAtTime, freq = 3.4, zeta = 0.68) {
  const totalSub = N_FRAMES * SUB;
  const raw = new Array(totalSub);
  for (let s = 0; s < totalSub; s++) raw[s] = fnAtTime(s / SIM_HZ);
  const { out } = springSim(raw, freq, zeta, SIM_HZ);
  return (t) => out[clamp(Math.round(t * SIM_HZ), 0, totalSub - 1)];
}

// ============================================================================
// BUILD SCENE 1: CARRINGTON MANAGER OFFICE (Warm Cream Daylight, mean Y ~ 0.50)
// ============================================================================
function buildScene1(ox) {
  const g = G(ox);
  // 60% warm cream walls & light oak floor
  bx(g, 34, 0.24, 20, TM(P.planks(12), 10, 6, { color: '#c49d71' }), 0, -0.12, 0);
  bx(g, 34, 6.6, 0.32, TM(P.plaster(14, 38), 8, 2, { color: '#e6d9c5' }), 0, 3.3, -2.55);
  bx(g, 0.32, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#dfd1bc' }), -14, 3.3, 0);
  bx(g, 0.32, 6.6, 20, TM(P.plaster(14, 38), 4, 2, { color: '#dfd1bc' }), 14, 3.3, 0);
  // Warm light-oak wainscot rail & baseboard (center wall behind Boss head stays completely clean!)
  rbx(g, 30, 0.14, 0.07, '#c79e6e', 0, 0.08, -2.38, 0.02);
  rbx(g, 30, 0.09, 0.07, '#cfb089', 0, 0.92, -2.38, 0.02);

  // LEFT WING SET DRESSING (x = -4.8 .. -1.45): Large Carrington window overlooking sunny green pitch
  const winGrp = new THREE.Group();
  winGrp.position.set(-2.95, 1.85, -2.38);
  g.add(winGrp);
  // Outdoor sunny sky & green Carrington training pitch backdrop inside window recess
  add(new THREE.PlaneGeometry(2.70, 1.95), BASIC(cv(512, 384, c => {
    const sk = c.createLinearGradient(0, 0, 0, 215);
    sk.addColorStop(0, '#85bff0'); sk.addColorStop(1, '#cde7fb');
    c.fillStyle = sk; c.fillRect(0, 0, 512, 215);
    // Soft clouds
    c.fillStyle = 'rgba(255,255,255,0.65)';
    for (const [cx, cy, rx, ry] of [[120, 74, 68, 22], [355, 58, 82, 24]]) {
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
    }
    // Distant green trees
    c.fillStyle = '#4a8550'; c.fillRect(0, 192, 512, 28);
    // Sunny Carrington grass stripes + crisp white pitch lines
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 === 0 ? '#5fb062' : '#53a157';
      c.fillRect(0, 218 + i * 28, 512, 29);
    }
    c.strokeStyle = 'rgba(245,250,245,0.75)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(20, 285); c.lineTo(492, 285); c.stroke();
    c.beginPath(); c.ellipse(256, 285, 65, 20, 0, 0, Math.PI * 2); c.stroke();
  })), 0, 0, 0.01, winGrp, { cast: false }).userData.ndSkip = true;
  // Stone-grey window frame & mullions (30% secondary palette)
  rbx(winGrp, 2.86, 0.10, 0.12, '#7d8899', 0, 1.00, 0.04, 0.02);
  rbx(winGrp, 2.86, 0.12, 0.14, '#7d8899', 0, -1.00, 0.04, 0.02);
  for (const wx of [-1.38, -0.46, 0.46, 1.38]) {
    rbx(winGrp, 0.09, 2.04, 0.11, '#7d8899', wx, 0, 0.04, 0.02);
  }
  // Angled warm sunlight beam from left window + floating dust motes
  sunBeam(g, -1.75, 2.45, -1.35, 0.55, 1.25, 3.1, '#fff0c2', 0.13);
  addOfficePlant(g, -1.38, -1.92, 0.96);

  const dustMotes = [];
  for (let i = 0; i < 16; i++) {
    const m = add(
      new THREE.SphereGeometry(0.014 + (i % 3) * 0.005, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: 0.48, depthWrite: false }),
      -1.85 + (i % 5) * 0.36, 1.15 + (i % 4) * 0.34, -1.45 + (i % 3) * 0.32, g, { cast: false }
    );
    m.userData.ndSkip = true;
    dustMotes.push({ m, x0: m.position.x, y0: m.position.y, ph: i * 0.9 });
  }

  // RIGHT WING SET DRESSING (x = +1.55 .. +4.2): Light-oak bookshelf & trophy cabinet
  const cab = new THREE.Group();
  cab.position.set(2.35, 0, -2.08);
  g.add(cab);
  cshad(g, 2.35, 0, -2.05, 1.65, 0.55, 0.34);
  rbx(cab, 1.52, 2.18, 0.42, '#c89e6e', 0, 1.09, 0, 0.03);
  rbx(cab, 1.38, 1.98, 0.08, '#dcc5a5', 0, 1.10, -0.14, 0.01);
  for (const sy of [0.58, 1.12, 1.64]) {
    rbx(cab, 1.40, 0.05, 0.38, '#b38858', 0, sy, 0.01, 0.01);
  }
  // Tactical binders on shelves
  const binderCols = ['#2d3c59', '#b82433', '#d9cdb8', '#3c4f70', '#c89b4f'];
  for (let b = 0; b < 7; b++) {
    rbx(cab, 0.07, 0.34, 0.24, binderCols[b % 5], -0.52 + b * 0.11, 0.78, 0.04, 0.01);
  }
  const miniTrophy = spawnProp(cab, 'world_cup_trophy', 0.28, 1.15, 0.04);
  miniTrophy.scale.setScalar(0.42);
  addOfficePlant(g, 3.45, -1.88, 0.92);

  // MANAGER CHAIR behind left-center of desk (x = -0.26, z = -0.40) so contract & 3D stamp sit unobstructed on the oak desk to his right-front!
  const chair = new THREE.Group();
  chair.position.set(-0.26, 0, -0.40);
  g.add(chair);
  cshad(g, -0.26, 0, -0.40, 0.46, 0.46, 0.35);
  rbx(chair, 0.54, 0.68, 0.09, '#2b3142', 0, 0.92, -0.20, 0.04);
  rbx(chair, 0.52, 0.09, 0.48, '#2b3142', 0, 0.44, 0, 0.03);
  cy(chair, 0.04, 0.04, 0.38, '#555e70', 0, 0.22, 0, 12);

  // EXECUTIVE DESK (reusing united_v2/stamp_desk.glb + light oak tabletop extension so y = 0.72)
  const deskGrp = new THREE.Group();
  deskGrp.position.set(0, 0, 0);
  g.add(deskGrp);
  cshad(g, 0, 0, 0, 1.85, 0.80, 0.42);
  const baseDesk = spawnProp(deskGrp, 'stamp_desk', 0, 0, 0);
  baseDesk.scale.set(2.10, 1.0, 1.25);
  // Warm light-oak executive wrap over baseDesk keeping top surface cleanly at y = 0.722
  rbx(deskGrp, 1.80, 0.055, 0.76, '#cfa372', 0, 0.695, 0, 0.02);
  rbx(deskGrp, 1.68, 0.66, 0.06, '#c29563', 0, 0.34, 0.32, 0.02);
  rbx(deskGrp, 1.44, 0.14, 0.02, '#b08352', 0, 0.50, 0.355, 0.01);

  // Reused tactical papers on left of desk under Boss's left hand
  const papers = spawnProp(deskGrp, 'desk_papers', -0.62, 0.723, -0.02, 0.14);
  papers.scale.setScalar(0.74);

  // HERO PROP 1: common/relegation_stamp_desk.glb at (+0.10, 0.723, +0.08) — completely clear of Boss's torso!
  // Move ink_base slightly forward-left or keep kit clean: ink_base is at x = +0.10 - 0.29 = -0.19, z = +0.08 (in front of Boss on desk),
  // contract_card is at x = +0.10, z = +0.08 (100% clear of Boss's torso at x = -0.26!), stamp_pivot starts at x = +0.38!
  const stampKit = spawnProp(deskGrp, 'relegation_stamp_desk', 0.10, 0.723, 0.08);
  const stampPivot = stampKit.getObjectByName('stamp_pivot');
  const inkLid = stampKit.getObjectByName('ink_lid');
  const contractSurf = makeGlbCanvasTex(512, 680);
  bindSurfaceTex(stampKit, 'text_surface_contract', contractSurf.tex);

  function updateContractTex(stamped, stampBounce = 1) {
    const c = contractSurf.ctx;
    c.fillStyle = '#f8f1df';
    c.fillRect(0, 0, 512, 680);
    // Header bar
    c.fillStyle = '#202636';
    c.fillRect(28, 28, 456, 74);
    c.fillStyle = '#ffd93b';
    c.font = '900 32px DejaVu Sans';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('STAR CONTRACT', 256, 66);

    // Stylized crestless shield outline
    c.fillStyle = '#c81d2e';
    c.beginPath();
    c.moveTo(256, 125); c.lineTo(304, 142); c.lineTo(296, 194); c.lineTo(256, 218); c.lineTo(216, 194); c.lineTo(208, 142);
    c.closePath();
    c.fill();

    // Big bold £350K/WK
    c.fillStyle = '#1e2230';
    c.font = '900 74px DejaVu Sans';
    c.fillText('£350K/WK', 256, 300);

    c.fillStyle = '#6c6558';
    c.font = '800 26px DejaVu Sans';
    c.fillText('HIGHEST-PAID PLAYER', 256, 362);

    // Mock clauses
    c.fillStyle = '#cfc5b0';
    for (let i = 0; i < 4; i++) {
      c.fillRect(58, 412 + i * 34, i === 3 ? 260 : 396, 13);
    }

    // Bold crimson "CUT" rubber stamp mark after slam at t >= 4.54s
    if (stamped) {
      c.save();
      c.translate(256, 488);
      c.rotate(-0.16);
      c.scale(stampBounce, stampBounce);
      c.fillStyle = 'rgba(200, 29, 46, 0.14)';
      c.strokeStyle = '#c81d2e';
      c.lineWidth = 16;
      c.strokeRect(-168, -68, 336, 136);
      c.fillRect(-168, -68, 336, 136);
      c.strokeStyle = '#c81d2e';
      c.lineWidth = 5;
      c.strokeRect(-152, -52, 304, 104);
      c.fillStyle = '#c81d2e';
      c.font = '900 104px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CUT', 0, 5);
      c.restore();
    }
    contractSurf.tex.needsUpdate = true;
  }
  updateContractTex(false);

  // DESKTOP MONITOR on right side of desk (+0.58, 0.723, -0.10) showing "#18 CHAMPIONSHIP"
  const monGrp = new THREE.Group();
  monGrp.position.set(0.58, 0.723, -0.10);
  monGrp.rotation.y = -0.42;
  deskGrp.add(monGrp);
  rbx(monGrp, 0.22, 0.025, 0.16, '#363e4d', 0, 0.013, 0, 0.01);
  rbx(monGrp, 0.055, 0.16, 0.05, '#464f61', 0, 0.09, -0.03, 0.01);
  rbx(monGrp, 0.62, 0.40, 0.045, '#252c3b', 0, 0.33, 0, 0.02);
  const monCanvas = makeGlbCanvasTex(640, 400);
  monCanvas.tex.flipY = true; // Standard Three.js PlaneGeometry uses flipY=true
  const monPlane = add(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshBasicMaterial({ map: monCanvas.tex, toneMapped: false }), 0, 0.33, 0.025, monGrp, { cast: false });
  monPlane.userData.ndSkip = true;

  function updateMonitorTex(t) {
    const c = monCanvas.ctx;
    const bootU = sm(0.06, 0.38, t);
    c.fillStyle = '#161e30';
    c.fillRect(0, 0, 640, 400);
    if (bootU <= 0.01) { monCanvas.tex.needsUpdate = true; return; }
    c.save();
    c.globalAlpha = bootU;
    // Header bar
    c.fillStyle = '#c81d2e';
    c.fillRect(0, 0, 640, 74);
    c.fillStyle = '#ffffff';
    c.font = '900 35px DejaVu Sans';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('STATUS: RELEGATED', 24, 38);
    // Blinking cursor dot
    if (Math.floor(t * 2.4) % 2 === 0) {
      c.fillStyle = '#ffd93b';
      c.fillRect(590, 22, 22, 30);
    }
    // Stylized crestless shield on left with red crack running across
    const crackU = sm(0.35, 0.95, t);
    c.save();
    c.translate(115, 225);
    c.fillStyle = '#26324d';
    c.strokeStyle = '#d9b458';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, -82); c.lineTo(68, -56); c.lineTo(56, 36); c.lineTo(0, 82); c.lineTo(-56, 36); c.lineTo(-68, -56);
    c.closePath();
    c.fill(); c.stroke();
    if (crackU > 0.02) {
      c.strokeStyle = '#ff3b4e';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-64, -26);
      c.lineTo(mix(-64, -8, cl(crackU * 2)), mix(-26, 4, cl(crackU * 2)));
      if (crackU > 0.5) {
        const u2 = (crackU - 0.5) * 2;
        c.lineTo(mix(-8, 16, u2), mix(4, -14, u2));
        c.lineTo(mix(16, 66, u2), mix(-14, 28, u2));
      }
      c.stroke();
    }
    c.restore();

    // Big "#18" & "CHAMPIONSHIP"
    c.fillStyle = '#ff5a6a';
    c.font = '900 94px DejaVu Sans';
    c.textAlign = 'center';
    c.fillText('#18', 402, 184);
    c.fillStyle = '#ffd93b';
    c.font = '900 44px DejaVu Sans';
    c.fillText('CHAMPIONSHIP', 402, 282);
    c.fillStyle = '#a8b8d6';
    c.font = '800 25px DejaVu Sans';
    c.fillText('46-GAME SEASON AHEAD', 402, 342);
    c.restore();
    monCanvas.tex.needsUpdate = true;
  }

  // FLOATING CARD "EGO PROBLEM" (pops in with squash-and-stretch at "rotten with ego" t = 14.92s)
  const egoCard = new THREE.Group();
  egoCard.position.set(0.68, 1.44, -0.22);
  egoCard.visible = false;
  g.add(egoCard);
  rbx(egoCard, 0.78, 0.24, 0.05, '#22283a', 0, 0, 0, 0.02);
  const egoTex = cv(560, 172, c => {
    c.fillStyle = '#1d2233'; c.fillRect(0, 0, 560, 172);
    c.strokeStyle = '#ff4d5e'; c.lineWidth = 10; c.strokeRect(8, 8, 544, 156);
    c.fillStyle = '#ff4d5e'; c.fillRect(24, 24, 16, 124);
    c.fillStyle = '#ffffff'; c.font = '900 56px DejaVu Sans';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('EGO PROBLEM', 292, 88);
  });
  add(new THREE.PlaneGeometry(0.73, 0.20), BASIC(egoTex), 0, 0, 0.028, egoCard, { cast: false }).userData.ndSkip = true;

  // MICRO-BEAT: 3 comic visual "HA!" speech badges popping outside window at "all of England is laughing" (visual only, NO laugh audio!)
  const laughBubbles = [];
  const laughLabels = ['HA HA!', 'RELEGATED?!', 'LOL!'];
  const laughPos = [[-1.78, 1.98, -2.18], [-2.58, 1.56, -2.16], [-1.95, 1.24, -2.18]];
  laughLabels.forEach((lbl, idx) => {
    const bg = new THREE.Group();
    bg.position.set(...laughPos[idx]);
    bg.visible = false;
    g.add(bg);
    const tex = cv(360, 128, c => {
      c.fillStyle = '#fff9e6';
      c.strokeStyle = '#241726';
      c.lineWidth = 12;
      c.beginPath(); c.roundRect(10, 10, 340, 104, 26); c.fill(); c.stroke();
      c.fillStyle = idx === 1 ? '#c81d2e' : '#1d2436';
      c.font = '900 48px DejaVu Sans';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(lbl, 180, 62);
    });
    const pl = add(new THREE.PlaneGeometry(0.56, 0.20), BASIC(tex), 0, 0, 0, bg, { cast: false });
    pl.userData.ndSkip = true;
    laughBubbles.push(bg);
  });

  // Stamp impact contact ring + crimson ink droplets on slam ("fire!" t = 4.54s)
  const stampRing = makeContactRing(g, '#ff4d5e', 0.36);
  const inkDrops = [];
  for (let i = 0; i < 6; i++) {
    const drop = add(
      new THREE.SphereGeometry(0.016, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#d91e30', transparent: true, opacity: 0 }),
      0.10, 0.74, 0.08, g, { cast: false }
    );
    drop.userData.ndSkip = true;
    inkDrops.push(drop);
  }

  const shadowRig = makeShadowRig(THREE, g);
  return {
    g, stampKit, stampPivot, inkLid, papers, updateContractTex, updateMonitorTex,
    dustMotes, egoCard, laughBubbles, stampRing, inkDrops, shadowRig
  };
}

// ============================================================================
// BUILD SCENE 2: CARRINGTON DRESSING ROOM (Bright Modern Daylight, mean Y ~ 0.52)
// ============================================================================
function buildScene2(ox) {
  const g = G(ox);
  // 60% bright cool-stone walls & slate-cream lockers (strong contrast against warm skin tones in 16:9!)
  bx(g, 34, 0.24, 20, TM(P.marble(22), 10, 6, { color: '#94a1b4' }), 0, -0.12, 0);
  bx(g, 34, 6.6, 0.32, TM(P.plaster(24, 215), 8, 2, { color: '#c4d0e0' }), 0, 3.3, -2.65);
  bx(g, 0.32, 6.6, 20, TM(P.plaster(24, 215), 4, 2, { color: '#bac7d9' }), -14, 3.3, 0);
  bx(g, 0.32, 6.6, 20, TM(P.plaster(24, 215), 4, 2, { color: '#bac7d9' }), 14, 3.3, 0);
  // Subtle crimson-and-stone trim stripe low on wall (keeping behind heads at y=1.35..1.85 clean!)
  rbx(g, 30, 0.10, 0.05, '#c81d2e', 0, 0.86, -2.48, 0.015);
  rbx(g, 30, 0.14, 0.06, '#b8c1cf', 0, 0.07, -2.48, 0.02);

  // Overhead modern LED light boxes (animated soft sweep)
  const ceilingBars = [];
  for (const lx of [-2.4, 0.0, 2.4]) {
    rbx(g, 1.55, 0.09, 0.42, '#cfd6e2', lx, 3.18, -1.05, 0.02);
    const glow = add(new THREE.PlaneGeometry(1.42, 0.32), new THREE.MeshBasicMaterial({
      color: '#fff9eb', transparent: true, opacity: 0.90
    }), lx, 3.13, -1.05, g, { cast: false });
    glow.rotation.x = Math.PI / 2;
    glow.userData.ndSkip = true;
    ceilingBars.push(glow);
  }
  warmPool(g, 0.0, 3.05, -0.85, 0.02, 2.8, '#fff4dc', 0.36, 0.14);

  // WING SET DRESSING (left x = -4.5..-2.05 & right x = +2.05..+4.5): Cream-white wooden locker bays with red shirts
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const lx = side * (2.25 + k * 0.84);
      const bay = new THREE.Group();
      bay.position.set(lx, 0, -2.22);
      g.add(bay);
      rbx(bay, 0.78, 2.32, 0.48, '#ced7e4', 0, 1.16, 0, 0.02);
      rbx(bay, 0.70, 1.42, 0.06, '#b7c3d4', 0, 1.24, -0.18, 0.01);
      rbx(bay, 0.74, 0.44, 0.46, '#c79d6e', 0, 0.24, 0.02, 0.02);
      // Hanging red training jersey inside locker
      rbx(bay, 0.36, 0.52, 0.06, '#c81d2e', 0, 1.34, 0.02, 0.02);
      rbx(bay, 0.48, 0.15, 0.06, '#222634', 0, 1.54, 0.02, 0.02);
    }
    const bench = spawnProp(g, 'locker_bench', side * 3.05, 0, -1.35);
    bench.scale.set(0.72, 1.0, 0.92);
  }
  const bags = spawnProp(g, 'kit_bags', -3.65, 0, -0.75);
  bags.scale.setScalar(0.82);
  // Ball bin on far right wing
  rbx(g, 0.62, 0.52, 0.52, '#6f7b8e', 2.45, 0.26, -0.72, 0.03);
  for (const [bx_, by_, bz_] of [[2.36, 0.55, -0.74], [2.55, 0.56, -0.68], [2.44, 0.64, -0.78]]) {
    const ball = add(new THREE.SphereGeometry(0.11, 14, 12), C('#f2efe8'), bx_, by_, bz_, g);
    ball.userData.ol = 1;
  }

  // HERO PROP 2: common/payroll_ledger_board.glb at (-0.95, 0, -1.05) + united_v2/money_desk.glb
  // tactics_board_frame is at (-0.95, 0, -1.05); ledger_body is at (+0.15, 0.72, -0.90)
  const boardRootX = -0.95, boardRootZ = -1.05;
  const ledgerBoard = spawnProp(g, 'payroll_ledger_board', boardRootX, 0, boardRootZ);
  const moneyDesk = spawnProp(g, 'money_desk', boardRootX + 1.10, 0, boardRootZ + 0.15);
  // Light-oak dressing room table wrap over moneyDesk (top stays at y = 0.72)
  rbx(g, 0.96, 0.05, 0.58, '#cfa474', boardRootX + 1.10, 0.696, boardRootZ + 0.15, 0.02);
  cshad(g, boardRootX, 0, boardRootZ, 1.25, 0.55, 0.35);
  cshad(g, boardRootX + 1.10, 0, boardRootZ + 0.15, 1.02, 0.64, 0.38);

  const ledgerBody = ledgerBoard.getObjectByName('ledger_body');
  const clipPivot = ledgerBoard.getObjectByName('clip_pivot');
  const boardSurf = makeGlbCanvasTex(768, 768);
  bindSurfaceTex(ledgerBoard, 'text_surface_board', boardSurf.tex);

  function updateTacticsBoardTex(slashU, reservesSlamU) {
    const c = boardSurf.ctx;
    c.fillStyle = '#f6efe0';
    c.fillRect(0, 0, 768, 768);
    // Header
    c.fillStyle = '#202636';
    c.fillRect(26, 26, 716, 88);
    c.fillStyle = '#ffd93b';
    c.font = '900 42px DejaVu Sans';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('MATCHDAY SQUAD', 384, 72);

    // Pitch tactical lines lightly in lower half
    c.strokeStyle = '#d4cab4';
    c.lineWidth = 5;
    c.strokeRect(54, 420, 660, 306);
    c.beginPath(); c.moveTo(384, 420); c.lineTo(384, 726); c.stroke();
    c.beginPath(); c.arc(384, 573, 66, 0, Math.PI * 2); c.stroke();

    // Squad rows: top row is CLUB CAPTAIN
    const rows = [
      ['#10  CAPTAIN (STAR)', true],
      ['#06  MIDFIELD', false],
      ['#04  DEFENDER', false]
    ];
    rows.forEach(([txt, isCap], idx) => {
      const ry = 142 + idx * 86;
      c.fillStyle = isCap ? '#fff7e5' : '#ece4d2';
      c.strokeStyle = isCap ? '#c89d4c' : '#cfc5b0';
      c.lineWidth = 4;
      c.beginPath(); c.roundRect(48, ry, 672, 68, 12); c.fill(); c.stroke();
      c.fillStyle = isCap ? '#1d2233' : '#525866';
      c.font = '900 35px DejaVu Sans';
      c.textAlign = 'left';
      c.fillText(txt, 76, ry + 36);
    });

    // Bold crimson red marker slash cutting across Captain's name ("You banish him..." t >= 24.95s)
    if (slashU > 0.01) {
      c.save();
      c.strokeStyle = '#d91e30';
      c.lineWidth = 22;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(58, 184);
      c.lineTo(mix(58, 708, slashU), mix(184, 168, slashU));
      c.stroke();
      c.restore();
    }

    // Heavy red "RESERVES" stamp/card slamming down at t >= 25.75s
    if (reservesSlamU > 0.01) {
      const sc = 1.35 - 0.35 * ez(reservesSlamU);
      c.save();
      c.translate(384, 540);
      c.rotate(-0.08);
      c.scale(sc, sc);
      c.globalAlpha = cl(reservesSlamU * 2.2);
      c.fillStyle = '#c81d2e';
      c.strokeStyle = '#241726';
      c.lineWidth = 12;
      c.beginPath(); c.roundRect(-275, -82, 550, 164, 18); c.fill(); c.stroke();
      c.strokeStyle = '#ffd93b';
      c.lineWidth = 6;
      c.beginPath(); c.roundRect(-256, -64, 512, 128, 12); c.stroke();
      c.fillStyle = '#ffffff';
      c.font = '900 84px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('RESERVES', 0, 4);
      c.restore();
    }
    boardSurf.tex.needsUpdate = true;
  }
  updateTacticsBoardTex(0, 0);

  // Paper dust puffs when payroll ledger slams onto money_desk at t = 16.72s
  const dustSheets = [];
  for (let i = 0; i < 6; i++) {
    const sh = add(new THREE.PlaneGeometry(0.11, 0.15), new THREE.MeshBasicMaterial({
      color: '#faf4e6', side: THREE.DoubleSide, transparent: true, opacity: 0
    }), boardRootX + 1.10, 0.78, boardRootZ + 0.15, g, { cast: false });
    sh.userData.ndSkip = true;
    dustSheets.push(sh);
  }

  // FLOATING RULE BADGE "NO RUN = BENCH" ("don't run, you sit on the bench!" t = 19.66s)
  const ruleBadge = new THREE.Group();
  ruleBadge.position.set(0.32, 1.66, -0.58);
  ruleBadge.visible = false;
  g.add(ruleBadge);
  rbx(ruleBadge, 0.94, 0.24, 0.055, '#1e2436', 0, 0, 0, 0.02);
  const ruleTex = cv(680, 172, c => {
    c.fillStyle = '#1b2133'; c.fillRect(0, 0, 680, 172);
    c.strokeStyle = '#ffd93b'; c.lineWidth = 10; c.strokeRect(8, 8, 664, 156);
    c.fillStyle = '#c81d2e'; c.fillRect(22, 22, 18, 128);
    c.fillStyle = '#ffffff'; c.font = '900 58px DejaVu Sans';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('NO RUN = BENCH', 350, 88);
  });
  add(new THREE.PlaneGeometry(0.89, 0.20), BASIC(ruleTex), 0, 0, 0.03, ruleBadge, { cast: false }).userData.ndSkip = true;

  // Contact rings for payroll slam (16.72s) & RESERVES slam (25.75s)
  const ledgerRing = makeContactRing(g, '#ffd93b', 0.44);
  const reservesRing = makeContactRing(g, '#ff4d5e', 0.52);
  reservesRing.rotation.x = 0; // Upright ring facing camera on tactics board

  const bossRig = makeShadowRig(THREE, g);
  const capRig = makeShadowRig(THREE, g);
  const subRigA = makeShadowRig(THREE, g);
  const subRigB = makeShadowRig(THREE, g);

  return {
    g, ledgerBoard, ledgerBody, clipPivot, moneyDesk, boardRootX, boardRootZ,
    updateTacticsBoardTex, dustSheets, ruleBadge, ceilingBars, ledgerRing, reservesRing,
    bossRig, capRig, subRigA, subRigB
  };
}

// ============================================================================
// BUILD SCENE 3: CARRINGTON GLASS ATRIUM & SUNNY TRAINING PITCH (mean Y ~ 0.56)
// ============================================================================
function buildScene3(ox) {
  const g = G(ox);
  // Bright atrium stone terrace (z > -0.65) + lush green Carrington training pitch (z <= -0.65)
  bx(g, 40, 0.24, 9.0, TM(P.marble(32), 10, 4, { color: '#dce2ea' }), 0, -0.12, 3.8);
  // Alternating mown grass stripes on training pitch
  for (let s = 0; s < 10; s++) {
    const col = s % 2 === 0 ? '#57a85b' : '#4d9c52';
    bx(g, 40, 0.22, 2.4, C(col), 0, -0.11, -0.7 - s * 2.4);
  }
  // Crisp white training pitch touchline & penalty arc
  add(new THREE.PlaneGeometry(28, 0.09), new THREE.MeshBasicMaterial({ color: '#f2f6f0' }),
    0, 0.008, -1.25, g, { cast: false }).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(28, 0.08), new THREE.MeshBasicMaterial({ color: '#f2f6f0' }),
    0, 0.008, -7.20, g, { cast: false }).rotation.x = -Math.PI / 2;

  // Distant sunny tree line & soft drifting clouds on horizon (keeps upper background saturation < 0.48!)
  for (let tx = -14; tx <= 14; tx += 1.9) {
    const tr = add(new THREE.SphereGeometry(0.95 + (Math.abs(tx) % 3) * 0.22, 10, 8),
      C(tx % 2 === 0 ? '#548c58' : '#487e4d'), tx, 1.05, -15.5, g);
    tr.scale.set(1.25, 0.95, 0.8);
  }
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    const clGrp = new THREE.Group();
    clGrp.position.set(-8 + i * 4.2, 4.8 + (i % 2) * 0.65, -16.5);
    g.add(clGrp);
    for (const [dx, dy, r] of [[-0.7, 0, 0.65], [0, 0.18, 0.85], [0.75, 0.02, 0.62]]) {
      const puff = add(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: '#f5f8fc' }), dx, dy, 0, clGrp, { cast: false });
      puff.scale.set(1.4, 0.68, 0.5);
      puff.userData.ndSkip = true;
    }
    clouds.push({ grp: clGrp, x0: clGrp.position.x });
  }

  // White glass atrium columns pushed wide to the wings (x = ±2.35, ±4.6) so center pitch view is wide open!
  for (const cx of [-4.6, -2.35, 2.35, 4.6]) {
    rbx(g, 0.24, 4.4, 0.26, '#eef2f7', cx, 2.2, -0.68, 0.03);
  }
  rbx(g, 14.0, 0.26, 0.30, '#e8edf5', 0, 4.32, -0.68, 0.03);
  sunBeam(g, 1.4, 3.6, -1.8, 0.8, 1.8, 4.2, '#fff4c8', 0.11);

  // WING SET DRESSING: Orange-gold training cones, slalom poles & footballs on left/right wings
  for (const [cx, cz, col] of [[-1.95, -2.2, '#f07d2e'], [-2.45, -3.4, '#f2c038'], [1.95, -2.1, '#f07d2e'], [2.55, -3.3, '#f2c038']]) {
    cy(g, 0.03, 0.16, 0.24, col, cx, 0.12, cz, 12).userData.ol = 1;
  }
  for (const px of [-2.85, 2.85]) {
    cy(g, 0.022, 0.022, 1.45, '#f2c230', px, 0.72, -2.8, 10).userData.ol = 1;
  }
  for (const [bx_, bz_] of [[-1.55, -1.75], [1.72, -1.85]]) {
    cshad(g, bx_, 0, bz_, 0.18, 0.18, 0.35);
    add(new THREE.SphereGeometry(0.115, 14, 12), C('#f4f2ec'), bx_, 0.115, bz_, g).userData.ol = 1;
  }
  addOfficePlant(g, -3.15, 0.35, 0.95);

  // HERO PROP 3: carrington_purge/newspaper_glass_frame.glb
  const newsFrame = spawnProp(g, 'newspaper_glass_frame', 0.08, 0, 0.32);
  newsFrame.visible = false;
  const frameBody = newsFrame.getObjectByName('frame_body');
  const shards = [];
  for (let i = 0; i < 12; i++) {
    const sh = newsFrame.getObjectByName(`shard_${String(i).padStart(2, '0')}`);
    if (sh) {
      shards.push({
        node: sh,
        p0: sh.position.clone(),
        vx: (sh.position.x - 0.02) * 3.8 + (i % 3 - 1) * 0.45,
        vy: (sh.position.y - 1.02) * 2.6 + 0.95,
        vz: 2.6 + (i % 4) * 0.55,
        rx: (i % 2 ? 1 : -1) * (4.2 + i * 0.35),
        ry: (i % 3 - 1) * 3.8,
        rz: (i % 2 ? -1 : 1) * 3.4
      });
    }
  }
  const newsSurf = makeGlbCanvasTex(720, 928);
  bindSurfaceTex(newsFrame, 'text_surface_newspaper', newsSurf.tex);

  function updateNewspaperTex(crackU) {
    const c = newsSurf.ctx;
    c.fillStyle = '#c4c9d1';
    c.fillRect(0, 0, 720, 928);
    // Masthead
    c.fillStyle = '#b81d2d';
    c.fillRect(32, 30, 656, 94);
    c.fillStyle = '#ffffff';
    c.font = '900 46px DejaVu Sans';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('DAILY FOOTBALL', 360, 78);

    c.fillStyle = '#202432';
    c.fillRect(32, 136, 656, 8);

    // Giant front-page headline: "SACK HIM NOW!"
    c.fillStyle = '#191d29';
    c.font = '900 104px DejaVu Sans';
    c.fillText('SACK HIM', 360, 258);
    c.fillStyle = '#c81d2e';
    c.font = '900 124px DejaVu Sans';
    c.fillText('NOW!', 360, 384);

    // Subheadline & dark slate photo box (distinct from warm skin chromaticity for ColorQA)
    c.fillStyle = '#2c3345';
    c.font = '800 32px DejaVu Sans';
    c.fillText('CAPTAIN AXED BEFORE GAME 1', 360, 468);

    c.fillStyle = '#283347';
    c.fillRect(54, 516, 612, 236);
    c.strokeStyle = '#57657d';
    c.lineWidth = 5;
    c.strokeRect(54, 516, 612, 236);
    // Stylized broken red shirt silhouette inside newspaper photo
    c.fillStyle = '#c81d2e';
    c.fillRect(292, 558, 136, 152);
    c.fillStyle = '#ffd93b';
    c.font = '900 28px DejaVu Sans';
    c.fillText('CRISIS AT CARRINGTON', 360, 728);
    c.fillStyle = '#222634';
    c.font = '900 36px DejaVu Sans';
    c.fillText('FANS FURIOUS', 360, 812);
    c.fillStyle = '#b0a58e';
    c.fillRect(54, 856, 612, 16);

    // Pre-shatter tension cracks (t = 33.10..35.48s)
    if (crackU > 0.02) {
      c.strokeStyle = `rgba(36, 48, 68, ${0.65 * crackU})`;
      c.lineWidth = 5;
      for (const [dx, dy] of [[-180, -140], [210, -120], [-220, 150], [195, 175], [40, -210]]) {
        c.beginPath();
        c.moveTo(375, 430);
        c.lineTo(375 + dx * crackU, 430 + dy * crackU);
        c.stroke();
      }
    }
    newsSurf.tex.needsUpdate = true;
  }
  updateNewspaperTex(0);

  // GOLDEN BADGE "U18 • STARTING XI" (pops up at t = 35.62s after glass shatters)
  const u18Badge = new THREE.Group();
  u18Badge.position.set(0.28, 1.92, -1.05);
  u18Badge.visible = false;
  g.add(u18Badge);
  rbx(u18Badge, 1.08, 0.25, 0.055, '#1d2436', 0, 0, 0, 0.02);
  const u18Tex = cv(740, 172, c => {
    c.fillStyle = '#1b2236'; c.fillRect(0, 0, 740, 172);
    c.strokeStyle = '#ffd93b'; c.lineWidth = 11; c.strokeRect(8, 8, 724, 156);
    c.fillStyle = '#ffd93b'; c.font = '900 58px DejaVu Sans';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('U18 • STARTING XI', 370, 88);
  });
  add(new THREE.PlaneGeometry(1.02, 0.21), BASIC(u18Tex), 0, 0, 0.03, u18Badge, { cast: false }).userData.ndSkip = true;

  // MICRO-BEAT: Press callout card "INSANE?!" popping during "The press calls you insane." (29.38 - 31.12s)
  const pressCard = new THREE.Group();
  pressCard.position.set(0.18, 1.56, -0.35);
  pressCard.visible = false;
  g.add(pressCard);
  rbx(pressCard, 0.78, 0.26, 0.05, '#202636', 0, 0, 0, 0.02);
  const pressTex = cv(560, 184, c => {
    c.fillStyle = '#f8f2e2'; c.fillRect(0, 0, 560, 184);
    c.fillStyle = '#c81d2e'; c.fillRect(0, 0, 560, 48);
    c.fillStyle = '#ffffff'; c.font = '900 26px DejaVu Sans';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('PRESS BACKLASH', 280, 25);
    c.fillStyle = '#1b2030'; c.font = '900 74px DejaVu Sans';
    c.fillText('"INSANE?!"', 280, 120);
  });
  add(new THREE.PlaneGeometry(0.73, 0.22), BASIC(pressTex), 0, 0, 0.028, pressCard, { cast: false }).userData.ndSkip = true;

  // Golden sun-burst contact ring on newspaper glass shatter (35.48s)
  const shatterRing = makeContactRing(g, '#ffe27a', 0.56);
  shatterRing.rotation.x = 0;

  const bossRig = makeShadowRig(THREE, g);
  const kidRigs = [makeShadowRig(THREE, g), makeShadowRig(THREE, g), makeShadowRig(THREE, g)];

  return {
    g, clouds, newsFrame, frameBody, shards, updateNewspaperTex, u18Badge,
    pressCard, shatterRing, bossRig, kidRigs
  };
}

// ============================================================================
// BUILD SCENE 4: CHAMPIONSHIP STADIUM & JUMBOTRON (ONLY DARK SCENE, mean Y ~ 0.30)
// ============================================================================
function buildScene4(ox) {
  const g = G(ox);
  // Deep floodlit emerald pitch (30% secondary) + overcast slate stadium stands (60% primary)
  for (let s = 0; s < 10; s++) {
    bx(g, 42, 0.24, 2.2, C(s % 2 === 0 ? '#2f6340' : '#295838'), 0, -0.12, 3.2 - s * 2.2);
  }
  // Touchline & technical area white markings
  add(new THREE.PlaneGeometry(30, 0.08), new THREE.MeshBasicMaterial({ color: '#cad8ce' }),
    0, 0.008, 0.15, g, { cast: false }).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(2.6, 0.07), new THREE.MeshBasicMaterial({ color: '#cad8ce' }),
    1.15, 0.009, 0.85, g, { cast: false }).rotation.x = -Math.PI / 2;

  // Stylized blank perimeter ad boards (zero logos/sponsors!)
  for (let ax = -12; ax <= 12; ax += 3.2) {
    rbx(g, 3.05, 0.68, 0.14, ax % 2 === 0 ? '#2d3d54' : '#384a63', ax, 0.34, -3.15, 0.02);
  }
  // Background misty stadium tier (reused united_v2/rainy_stadium.glb pushed back + side stands)
  const bgStad = spawnProp(g, 'rainy_stadium', 0, 0, -5.8);
  bgStad.scale.set(2.4, 0.95, 1.2);
  // Technical dugout frame on right wing
  rbx(g, 1.85, 1.95, 0.95, '#2b394f', 3.35, 0.98, 0.35, 0.04);

  // Floodlight towers on left & right wings with soft volumetric light beams (NO rain particles!)
  const floodBeams = [];
  for (const sx of [-4.6, 4.6]) {
    cy(g, 0.14, 0.18, 6.8, '#3a485e', sx, 3.4, -4.4, 12);
    rbx(g, 1.15, 0.58, 0.24, '#4c5d75', sx, 6.75, -4.3, 0.03);
    add(new THREE.PlaneGeometry(1.02, 0.44), new THREE.MeshBasicMaterial({ color: '#e4f0ff' }),
      sx, 6.75, -4.16, g, { cast: false }).userData.ndSkip = true;
    const beam = sunBeam(g, sx * 0.72, 5.8, -2.8, 0.65, 2.2, 5.4, '#c7dfff', 0.085);
    floodBeams.push(beam);
  }

  // HERO PROP 4: common/stadium_jumbotron_board.glb hung at (0, 2.05, -3.35) on steel support legs
  for (const px of [-1.85, 1.85]) {
    cy(g, 0.11, 0.13, 2.35, '#343d4b', px, 1.15, -3.42, 12).userData.ol = 1;
  }
  const jumbo = spawnProp(g, 'stadium_jumbotron_board', 0, 2.05, -3.35);
  const alertTop = jumbo.getObjectByName('alert_bar_top');
  const alertBot = jumbo.getObjectByName('alert_bar_bottom');
  const jumboSurf = makeGlbCanvasTex(1024, 528);
  bindSurfaceTex(jumbo, 'text_surface_screen', jumboSurf.tex);

  // Live Jumbotron Canvas Renderer: Scoreboard ("HT: 0 - 2") -> Rival Captain in Leeds White ("LEEDS UNITED")
  function updateJumbotronTex(t) {
    const c = jumboSurf.ctx;
    const showCaptain = t >= 46.20;
    const warnPhase = t >= 44.54 && t < 46.20;

    if (!showCaptain) {
      // Dark stadium LED scoreboard background
      c.fillStyle = '#151e30';
      c.fillRect(0, 0, 1024, 528);
      c.strokeStyle = warnPhase ? '#ff4254' : '#3d5273';
      c.lineWidth = 14;
      c.strokeRect(12, 12, 1000, 504);

      // Top Championship match bar
      c.fillStyle = warnPhase ? '#b81d2e' : '#23324d';
      c.fillRect(26, 26, 972, 86);
      c.fillStyle = '#ffd93b';
      c.font = '900 40px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(warnPhase ? 'BREAKING RIVAL TRANSFER ALERT' : 'CHAMPIONSHIP  •  OPENING DAY', 512, 70);

      // Score flip at t = 42.60s ("two-nil down by halftime")
      const isTwoNil = t >= 42.58;
      const flipPop = isTwoNil ? 1 + 0.14 * Math.exp(-Math.max(0, t - 42.58) * 7) * Math.cos((t - 42.58) * 18) : 1;

      // Team color blocks (no logos!)
      c.fillStyle = '#c81d2e';
      c.fillRect(88, 178, 160, 180);
      c.fillStyle = '#ffffff';
      c.font = '900 42px DejaVu Sans';
      c.fillText('UTD', 168, 268);

      c.fillStyle = '#2d4b7a';
      c.fillRect(776, 178, 160, 180);
      c.fillStyle = '#ffffff';
      c.fillText('OPP', 856, 268);

      c.save();
      c.translate(512, 272);
      c.scale(flipPop, flipPop);
      c.fillStyle = '#0f1624';
      c.strokeStyle = isTwoNil ? '#ff4d5e' : '#566d91';
      c.lineWidth = 8;
      c.beginPath(); c.roundRect(-225, -108, 450, 216, 22); c.fill(); c.stroke();
      c.fillStyle = isTwoNil ? '#ffd93b' : '#dce6f7';
      c.font = '900 102px DejaVu Sans';
      c.fillText(isTwoNil ? 'HT: 0 - 2' : '38\'  0 - 1', 0, 8);
      c.restore();

      if (warnPhase) {
        const blink = Math.sin((t - 44.54) * 18) > 0;
        c.fillStyle = blink ? '#ff3b4e' : '#ffd93b';
        c.font = '900 38px DejaVu Sans';
        c.fillText('INCOMING LIVE FEED...', 512, 452);
      }
    } else {
      // T >= 46.20s: LIVE BROADCAST OF CUT CAPTAIN IN RIVAL LEEDS UNITED WHITE!
      const dt = t - 46.20;
      const bg = c.createLinearGradient(0, 0, 1024, 528);
      bg.addColorStop(0, '#162c5c');
      bg.addColorStop(0.55, '#1f3f82');
      bg.addColorStop(1, '#152852');
      c.fillStyle = bg;
      c.fillRect(0, 0, 1024, 528);

      // Diagonal Leeds gold-and-white graphic speed stripes on left
      c.fillStyle = 'rgba(242, 194, 48, 0.22)';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(240, 0); c.lineTo(120, 528); c.lineTo(0, 528); c.closePath(); c.fill();
      c.strokeStyle = '#f2c230';
      c.lineWidth = 12;
      c.strokeRect(10, 10, 1004, 508);

      // Left text block: "LEEDS UNITED"
      c.fillStyle = '#f2c230';
      c.fillRect(48, 62, 430, 58);
      c.fillStyle = '#142447';
      c.font = '900 34px DejaVu Sans';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('RIVAL SIGNING', 263, 92);

      c.fillStyle = '#ffffff';
      c.strokeStyle = '#121d38';
      c.lineWidth = 10;
      c.lineJoin = 'round';
      c.font = '900 76px DejaVu Sans';
      c.strokeText('LEEDS', 263, 212);
      c.fillText('LEEDS', 263, 212);
      c.fillStyle = '#ffd93b';
      c.strokeText('UNITED', 263, 298);
      c.fillText('UNITED', 263, 298);

      c.fillStyle = '#d7e5ff';
      c.font = '800 31px DejaVu Sans';
      c.fillText('FORMER UTD CAPTAIN', 263, 392);

      // Right side (x ~ 735): Live animated 2.5D Cartoon Portrait of CLUB_CAPTAIN_LEEDS!
      const breathe = Math.sin(t * 3.2) * 4;
      const turnYaw = mix(0.28, -0.08, sm(0, 0.55, dt));
      const cx = 742, cy = 232 + breathe;
      const r = 98;
      c.save();
      // Torso in Leeds off-white (#eceae2) with royal blue & gold collar/stripes + #241726 ink
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.fillStyle = '#eceae2';
      c.strokeStyle = DEFAULT_INK;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(cx - 135, 535);
      c.quadraticCurveTo(cx - 142, cy + 122, cx - 96, cy + 104);
      c.lineTo(cx + 96, cy + 104);
      c.quadraticCurveTo(cx + 142, cy + 122, cx + 135, 535);
      c.closePath();
      c.fill(); c.stroke();
      // Blue & gold Leeds shoulder/collar trim
      c.fillStyle = '#1d4ea8';
      c.fillRect(cx - 126, cy + 114, 24, 180);
      c.fillRect(cx + 102, cy + 114, 24, 180);
      c.fillStyle = '#f2c230';
      c.fillRect(cx - 102, cy + 114, 11, 180);
      c.fillRect(cx + 91, cy + 114, 11, 180);
      // Collar V
      c.beginPath();
      c.arc(cx, cy + 102, 46, 0, Math.PI);
      c.strokeStyle = '#1d4ea8'; c.lineWidth = 16; c.stroke();
      c.strokeStyle = '#f2c230'; c.lineWidth = 6; c.stroke();

      // Crossed defiant arms across chest
      c.fillStyle = '#e8b88a';
      c.strokeStyle = DEFAULT_INK; c.lineWidth = 11;
      c.beginPath(); c.roundRect(cx - 112, cy + 218, 224, 52, 26); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(cx - 98, cy + 198, 206, 48, 24); c.fill(); c.stroke();

      // Neck
      c.fillStyle = '#e8b88a';
      c.beginPath(); c.roundRect(cx - 26, cy + 68, 52, 46, 14); c.fill(); c.stroke();

      // Round 2.5D Head + Designer Stubble + Slick Back Glossy Hair + Menacing Smirk
      c.translate(cx, cy);
      const sx = turnYaw * 24;
      c.fillStyle = '#e8b88a';
      c.beginPath(); c.ellipse(0, 0, r, r * 1.02, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      // Designer jawline trim
      c.save();
      c.beginPath(); c.ellipse(0, 0, r * 0.98, r * 1.0, 0, 0, Math.PI * 2); c.clip();
      c.fillStyle = 'rgba(36, 26, 21, 0.82)';
      c.beginPath();
      c.moveTo(-r, r * 0.35); c.quadraticCurveTo(sx * 0.4, r * 0.72, r, r * 0.35);
      c.lineTo(r, r * 1.1); c.lineTo(-r, r * 1.1); c.closePath(); c.fill();
      c.restore();
      c.beginPath(); c.ellipse(0, 0, r, r * 1.02, 0, 0, Math.PI * 2); c.stroke();

      // Eyes + arrogant angled brows
      for (const k of [-1, 1]) {
        const ex = sx + k * 34, ey = 5;
        c.fillStyle = DEFAULT_INK;
        c.beginPath(); c.ellipse(ex, ey, 9.5, 13, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(ex + 3, ey - 4, 3.2, 0, Math.PI * 2); c.fill();
        // Arrogant smirk brows (left low-angled, right cocked high)
        const by = ey - 28 - (k > 0 ? 9 : -3);
        c.strokeStyle = DEFAULT_INK; c.lineWidth = 7.5;
        c.beginPath();
        c.moveTo(ex - 15, by + k * 6);
        c.quadraticCurveTo(ex, by - 4, ex + 15, by - k * 6);
        c.stroke();
      }
      // Nose
      c.strokeStyle = DEFAULT_INK; c.lineWidth = 5;
      c.beginPath(); c.arc(sx, 21, 5, 0.2, Math.PI - 0.2); c.stroke();
      // Menacing Smirk
      c.lineWidth = 6.5;
      c.beginPath();
      c.moveTo(sx - 20, 46);
      c.quadraticCurveTo(sx + 4, 52, sx + 26, 36);
      c.stroke();
      c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(sx + 23, 30); c.lineTo(sx + 29, 41); c.stroke();

      // Slicked-back glossy star hair
      c.fillStyle = '#1d1613';
      c.strokeStyle = DEFAULT_INK; c.lineWidth = 9;
      c.beginPath();
      c.moveTo(-r * 0.95, -r * 0.16);
      c.quadraticCurveTo(-r * 1.02, -r * 0.78, -r * 0.76, -r * 1.08);
      c.bezierCurveTo(-r * 0.42, -r * 1.38, r * 0.44, -r * 1.38, r * 0.78, -r * 1.06);
      c.quadraticCurveTo(r * 1.01, -r * 0.74, r * 0.95, -r * 0.16);
      c.lineTo(r * 0.82, -r * 0.20);
      c.lineTo(r * 0.75, -r * 0.62);
      c.quadraticCurveTo(sx * 0.3, -r * 0.82, -r * 0.75, -r * 0.62);
      c.lineTo(-r * 0.82, -r * 0.20);
      c.closePath();
      c.fill(); c.stroke();
      c.strokeStyle = 'rgba(170, 190, 224, 0.45)'; c.lineWidth = 4;
      for (const hx of [-32, 0, 28]) {
        c.beginPath(); c.moveTo(hx, -72); c.quadraticCurveTo(hx + 8, -104, hx + 2, -122); c.stroke();
      }
      c.restore();
    }
    jumboSurf.tex.needsUpdate = true;
  }
  updateJumbotronTex(39.1);

  const bossRig = makeShadowRig(THREE, g);
  const kidRigs = [makeShadowRig(THREE, g), makeShadowRig(THREE, g), makeShadowRig(THREE, g)];

  return { g, jumbo, alertTop, alertBot, updateJumbotronTex, floodBeams, bossRig, kidRigs };
}

// ============================================================================
// BUILD SCENE 5: CARRINGTON TACTICS ROOM — SPLIT CHOICE (Warm Sunset, mean Y ~ 0.48)
// ============================================================================
function buildScene5(ox) {
  const g = G(ox);
  // 60% warm cream walls & light oak floor, center behind Boss head kept clean warm cream!
  bx(g, 34, 0.24, 20, TM(P.planks(52), 10, 6, { color: '#c29a6c' }), 0, -0.12, 0);
  bx(g, 34, 6.6, 0.32, TM(P.plaster(54, 36), 8, 2, { color: '#e5d8c4' }), 0, 3.3, -2.60);
  // Subtle split color backdrop panels far enough to left/right so center [-0.65..+0.65] stays clean warm cream
  rbx(g, 4.8, 4.6, 0.05, '#c6d6e8', -3.15, 2.3, -2.42, 0.02);
  rbx(g, 4.8, 4.6, 0.05, '#e6d3b3', 3.15, 2.3, -2.42, 0.02);
  rbx(g, 30, 0.12, 0.06, '#c49b6c', 0, 0.06, -2.42, 0.02);

  // Split soft floor & wall glow pools (left cool sapphire discipline, right warm amber stars)
  const leftLight = new THREE.PointLight('#6aa8e8', 0.4, 5.5);
  leftLight.position.set(-1.35, 1.85, -1.15);
  g.add(leftLight);
  const rightLight = new THREE.PointLight('#f5be58', 0.4, 5.5);
  rightLight.position.set(1.35, 1.85, -1.15);
  g.add(rightLight);
  const sunS5 = sunBeam(g, -1.95, 2.65, -1.25, 0.55, 1.35, 3.2, '#ffe8ba', 0.11);

  // WING SET DRESSING (for 16:9 richness): Window on left wing, tactical whiteboard & shelf on right wing
  rbx(g, 1.95, 1.75, 0.10, '#7d8899', -3.45, 1.85, -2.35, 0.02);
  add(new THREE.PlaneGeometry(1.76, 1.56), new THREE.MeshBasicMaterial({ color: '#fce8c0' }),
    -3.45, 1.85, -2.29, g, { cast: false }).userData.ndSkip = true;
  addOfficePlant(g, -2.35, -1.95, 0.90);

  const wb = new THREE.Group();
  wb.position.set(3.25, 1.68, -2.34);
  g.add(wb);
  rbx(wb, 1.65, 1.15, 0.08, '#8d97a8', 0, 0, 0, 0.02);
  add(new THREE.PlaneGeometry(1.52, 1.02), BASIC(cv(512, 340, c => {
    c.fillStyle = '#f6f3eb'; c.fillRect(0, 0, 512, 340);
    c.strokeStyle = '#9aa5b8'; c.lineWidth = 5; c.strokeRect(24, 24, 464, 292);
    for (const [x, y, col] of [[140, 170, '#c81d2e'], [230, 110, '#c81d2e'], [230, 230, '#c81d2e'], [350, 170, '#2c4d8a']]) {
      c.fillStyle = col; c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill();
    }
  })), 0, 0, 0.045, wb, { cast: false }).userData.ndSkip = true;
  addOfficePlant(g, 2.38, -1.95, 0.90);

  // LIGHT OAK TACTICAL TABLE at center (x = 0, y = 0..0.74, z = -0.14)
  const tacTable = new THREE.Group();
  tacTable.position.set(0, 0, -0.14);
  g.add(tacTable);
  cshad(g, 0, 0, -0.14, 1.55, 0.78, 0.42);
  rbx(tacTable, 1.44, 0.065, 0.68, '#cfa474', 0, 0.71, 0, 0.025);
  rbx(tacTable, 1.30, 0.68, 0.52, '#c19565', 0, 0.34, 0, 0.02);
  // Mini tactical pitch board & coach whistle on tabletop
  add(new THREE.PlaneGeometry(0.68, 0.42), BASIC(cv(512, 320, c => {
    c.fillStyle = '#4a9450'; c.fillRect(0, 0, 512, 320);
    c.strokeStyle = '#eef5ee'; c.lineWidth = 6; c.strokeRect(20, 20, 472, 280);
    c.beginPath(); c.moveTo(256, 20); c.lineTo(256, 300); c.stroke();
    c.beginPath(); c.arc(256, 160, 48, 0, Math.PI * 2); c.stroke();
    for (const [px, py] of [[120, 160], [210, 95], [210, 225], [320, 160]]) {
      c.fillStyle = '#c81d2e'; c.beginPath(); c.arc(px, py, 14, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
    }
  })), 0, 0.745, 0.02, tacTable, { cast: false }).rotation.x = -Math.PI / 2;
  const whistle = cy(tacTable, 0.028, 0.028, 0.05, '#c8d0dc', 0.48, 0.755, 0.12, 12);

  // TWO 3D BEVELED CHOICE BOARDS flanking Boss (fit 100% inside 9:16 AND 16:9 without clipping!)
  function makeChoiceBoard(isLeft) {
    const grp = new THREE.Group();
    grp.position.set(isLeft ? -0.82 : 0.82, 1.48, -1.38);
    grp.rotation.y = isLeft ? 0.14 : -0.14;
    g.add(grp);
    const frameMesh = rbx(grp, 0.82, 1.00, 0.08, isLeft ? '#233654' : '#4a3a22', 0, 0, 0, 0.03);
    const rimMat = new THREE.MeshBasicMaterial({
      color: isLeft ? '#5bb2ff' : '#ffd93b', transparent: true, opacity: 0.25
    });
    const rim = add(new THREE.PlaneGeometry(0.86, 1.04), rimMat, 0, 0, -0.045, grp, { cast: false });
    rim.userData.ndSkip = true;

    const surf = makeGlbCanvasTex(540, 640);
    surf.tex.flipY = true;
    add(new THREE.PlaneGeometry(0.75, 0.92), new THREE.MeshBasicMaterial({ map: surf.tex, toneMapped: false }), 0, 0, 0.044, grp, { cast: false }).userData.ndSkip = true;

    const drawCard = (litU) => {
      const c = surf.ctx;
      c.fillStyle = isLeft ? mixHex('#1d2a40', '#1a355c', litU) : mixHex('#2e261c', '#473619', litU);
      c.fillRect(0, 0, 540, 640);
      c.strokeStyle = isLeft ? (litU > 0.4 ? '#66c2ff' : '#4a688a') : (litU > 0.4 ? '#ffd93b' : '#8c7444');
      c.lineWidth = 14;
      c.strokeRect(10, 10, 520, 620);

      if (isLeft) {
        // 3 clean red U18 jersey icons
        for (const dx of [-135, 0, 135]) {
          const jx = 270 + dx, jy = 195;
          c.fillStyle = '#c81d2e';
          c.strokeStyle = '#ffffff';
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(jx - 34, jy - 52); c.lineTo(jx + 34, jy - 52);
          c.lineTo(jx + 54, jy - 18); c.lineTo(jx + 36, jy - 4); c.lineTo(jx + 30, jy - 18);
          c.lineTo(jx + 30, jy + 52); c.lineTo(jx - 30, jy + 52);
          c.lineTo(jx - 30, jy - 18); c.lineTo(jx - 36, jy - 4); c.lineTo(jx - 54, jy - 18);
          c.closePath();
          c.fill(); c.stroke();
          c.fillStyle = '#ffd93b';
          c.font = '900 24px DejaVu Sans';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('U18', jx, jy + 6);
        }
        c.fillStyle = '#ffffff';
        c.font = '900 62px DejaVu Sans';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('IRON', 270, 382);
        c.fillStyle = '#7ad0ff';
        c.font = '900 56px DejaVu Sans';
        c.fillText('DISCIPLINE', 270, 456);
        c.fillStyle = '#c7dcf2';
        c.font = '800 28px DejaVu Sans';
        c.fillText('BACK THE KIDS', 270, 542);
      } else {
        // Golden £350K/WK Star Contract icon
        c.fillStyle = '#f6ebd2';
        c.strokeStyle = '#ffd93b';
        c.lineWidth = 7;
        c.beginPath(); c.roundRect(120, 128, 300, 134, 16); c.fill(); c.stroke();
        c.fillStyle = '#8c1d2b';
        c.font = '900 44px DejaVu Sans';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('£350K/WK', 270, 196);

        c.fillStyle = '#ffffff';
        c.font = '900 54px DejaVu Sans';
        c.fillText('CALL THE', 270, 382);
        c.fillStyle = '#ffd93b';
        c.font = '900 54px DejaVu Sans';
        c.fillText('STARS BACK', 270, 456);
        c.fillStyle = '#efe0be';
        c.font = '800 28px DejaVu Sans';
        c.fillText('DROP THE RULE', 270, 542);
      }
      surf.tex.needsUpdate = true;
    };
    drawCard(0);
    return { grp, frameMesh, rimMat, drawCard };
  }

  const boardLeft = makeChoiceBoard(true);
  const boardRight = makeChoiceBoard(false);
  const bossRig = makeShadowRig(THREE, g);

  return { g, tacTable, whistle, boardLeft, boardRight, leftLight, rightLight, sunS5, bossRig };
}

function mixHex(h1, h2, u) {
  const c1 = new THREE.Color(h1), c2 = new THREE.Color(h2);
  c1.lerp(c2, cl(u));
  return '#' + c1.getHexString();
}

const S1 = buildScene1(SET.s1);
const S2 = buildScene2(SET.s2);
const S3 = buildScene3(SET.s3);
const S4 = buildScene4(SET.s4);
const S5 = buildScene5(SET.s5);

// ============================================================================
// PRE-BAKED 240Hz SPRING CHANNELS (IDLE MOTION + KEYWORD POP/SLAM PHYSICS)
// ============================================================================
const spIdleHip = (t, ph = 0) => Math.sin(t * 2.35 + ph) * 0.009 + Math.sin(t * 4.7 + ph) * 0.003;

// Scene 1 springs: stamp slam at 4.54s ("fire"), head turn at 6.82s ("wake up"), EGO card at 14.95s
const s1EgoPop = bakeSpring(t => (t >= 14.92 ? 1.0 : 0.0), 3.6, 0.56);
const s1BossHyaw = bakeSpring(t => {
  if (t < 4.85) return 0.12;
  if (t < 6.80) return 0.34; // glancing at #18 CHAMPIONSHIP monitor
  if (t < 10.40) return -0.18; // waking up, glancing toward sunny Carrington window
  if (t < 14.85) return 0.04;
  return 0.24; // glancing at EGO PROBLEM card
}, 2.8, 0.72);

// Scene 2 springs: payroll slam at 16.72s ("slam"), rule badge at 19.66s ("don't run"), captain pushback at 23.60s
const s2RulePop = bakeSpring(t => (t >= 19.64 ? 1.0 : 0.0), 3.8, 0.55);
const s2BossYaw = bakeSpring(t => (t < 24.75 ? 0.18 : -0.36), 3.0, 0.72);
const s2CapLean = bakeSpring(t => (t >= 23.45 && t < 25.15 ? 0.11 : (t >= 25.15 ? -0.03 : 0.04)), 3.2, 0.65);

// Scene 3 springs: newspaper frame slide at 31.22s, U18 badge pop at 35.60s
const s3NewsSlide = bakeSpring(t => (t >= 31.18 ? 1.0 : 0.0), 3.2, 0.66);
const s3U18Pop = bakeSpring(t => (t >= 35.58 ? 1.0 : 0.0), 3.8, 0.54);

// Scene 4 springs: Boss snapping head up toward big screen at 44.54s
const s4BossHyaw = bakeSpring(t => (t >= 44.50 ? -0.28 : -0.52), 3.2, 0.68);

// Scene 5 springs: Left board pop at 52.00s, Right board pop at 53.46s
const s5LeftPop = bakeSpring(t => (t >= 51.96 ? 1.0 : 0.0), 3.5, 0.58);
const s5RightPop = bakeSpring(t => (t >= 53.42 ? 1.0 : 0.0), 3.5, 0.58);
const s5BossHyaw = bakeSpring(t => {
  if (t < 51.95) return 0.0;
  if (t < 53.40) return -0.18;
  if (t < 54.55) return 0.18;
  return 0.0;
}, 3.0, 0.72);

// ============================================================================
// PER-FRAME SCENE STATE & CONTINUOUS CATMULL-ROM CAMERA DRIFT (ZERO DEAD FRAMES)
// ============================================================================
let activePuppets = [];
let activeFgOverlay = null; // Scene-specific subtle DoF foreground corner garnish

function state(i, k) {
  const t = getFX() / FPS;
  const wide = (window._VW || 1080) > (window._VH || 1920);
  activePuppets = [];
  activeFgOverlay = i;

  // ==================== SCENE 1 (0.00 - 16.32s): CARRINGTON MANAGER OFFICE ====================
  if (i === 0) {
    const ox = SET.s1;
    S1.updateMonitorTex(t);

    // Floating dust motes drifting slowly in window sunbeam
    S1.dustMotes.forEach(d => {
      d.m.position.x = d.x0 + Math.sin(t * 0.55 + d.ph) * 0.08;
      d.m.position.y = d.y0 + Math.cos(t * 0.42 + d.ph) * 0.07;
    });

    // Stamp 3-phase slam kinematics synced to "fire!" at t = 4.54s
    const liftU = sm(3.85, 4.38, t) * (1 - sm(4.40, 4.54, t));
    const slamDone = t >= 4.54;
    const retractU = sm(5.05, 5.65, t);
    const stX = slamDone ? mix(0.0, 0.26, retractU) : mix(0.28, 0.0, sm(3.75, 4.35, t));
    const stHop = slamDone ? Math.abs(Math.sin((t - 4.54) * 20)) * Math.exp(-(t - 4.54) * 11) * 0.022 : 0;
    const stY = slamDone ? mix(0.016, 0.0, retractU) + stHop + (1 - retractU) * sm(4.85, 5.05, t) * 0.05 : liftU * 0.24;
    if (S1.stampPivot) {
      S1.stampPivot.position.set(stX, stY, 0);
      const stSq = slamDone ? Math.exp(-(t - 4.54) * 12) * Math.cos((t - 4.54) * 26) * 0.14 : 0;
      S1.stampPivot.scale.set(1 + stSq, 1 - stSq * 1.2, 1 + stSq);
    }
    if (S1.inkLid) {
      const lidBase = mix(-1.833, -0.35, retractU);
      const lidKick = slamDone && t < 5.0 ? Math.sin((t - 4.54) * 28) * Math.exp(-(t - 4.54) * 9) * 0.14 : 0;
      S1.inkLid.rotation.x = lidBase + lidKick;
    }
    // Secondary recoil on nearby tactical papers + contact ring + crimson ink droplets on slam!
    if (S1.papers) secondaryRecoil(S1.papers, 0.723, 0, t, 4.54, 0.018, 0.055);
    updateContactRing(S1.stampRing, 0.10, 0.725, 0.08, t, 4.54, 0.48);
    const inkDt = t - 4.54;
    S1.inkDrops.forEach((dr, idx) => {
      if (inkDt < 0 || inkDt > 0.55) { dr.material.opacity = 0; return; }
      const u = inkDt / 0.55;
      const ang = idx * 1.05 + 0.4;
      dr.position.set(0.10 + Math.cos(ang) * (0.06 + u * 0.24), 0.75 + Math.sin(u * Math.PI) * (0.14 + (idx % 2) * 0.06), 0.08 + Math.sin(ang) * (0.05 + u * 0.16));
      dr.material.opacity = (1 - u) * 0.9;
    });

    const stampBounce = slamDone ? 1 + 0.12 * Math.exp(-Math.max(0, t - 4.54) * 9) : 1;
    S1.updateContractTex(slamDone, stampBounce);
    if (Math.abs(t - 4.55) < 0.05) shake(0.022);

    // MICRO-BEAT: 3 comic visual "HA!" speech bubbles outside window ("all of England is laughing" 10.44 - 13.05s)
    const laughStarts = [10.48, 11.12, 11.78];
    S1.laughBubbles.forEach((bg, idx) => {
      if (t >= laughStarts[idx] && t < 13.15) {
        const fadeOut = 1 - sm(12.78, 13.15, t);
        applyPopSquash(bg, t, laughStarts[idx], 1.0 * fadeOut, 0.20);
        bg.position.y = [1.98, 1.56, 1.24][idx] + Math.sin(t * 4.5 + idx) * 0.015;
      } else {
        bg.visible = false;
      }
    });

    // "EGO PROBLEM" floating card pops with squash-and-stretch at "rotten with ego" (t >= 14.92s)
    if (applyPopSquash(S1.egoCard, t, 14.92, wide ? 1.0 : 0.84, 0.18)) {
      S1.egoCard.position.set(wide ? 0.68 : 0.24, wide ? 1.44 : 1.50, -0.22);
      S1.egoCard.position.y += Math.sin(t * 2.5) * 0.012;
    }

    // Seated Boss at left-center (seatX = -0.26, seatZ = -0.28): 3-phase slamMotion coupled with body lean & hip dip!
    const hipDy = spIdleHip(t);
    const stampWorldX = ox + 0.10 + stX;
    const stampKnobTopY = 0.723 + stY + 0.205;
    const fistRaise = sm(8.20, 8.85, t) * (1 - sm(13.8, 14.5, t));

    const restHandR = V(ox - 0.04, 0.76, -0.10).lerp(V(ox + 0.10, 0.96 + hipDy, -0.14), fistRaise);
    const slamKin = slamMotion(restHandR, V(ox + 0.10, 0.94, 0.07), t, 4.54, {
      anticDur: 0.56, slamDur: 0.14, holdDur: 0.45, returnDur: 0.55, liftY: 0.24
    });
    const followStamp = sm(3.80, 4.20, t) * (1 - sm(5.05, 5.55, t));
    const handR = slamKin.hand.clone().lerp(V(stampWorldX, stampKnobTopY, 0.07), followStamp * 0.65);
    const handL = V(ox - 0.56, 0.76 + (t > 14.92 ? 0.02 * Math.sin(t * 14) * Math.exp(-(t - 14.92) * 5) : 0), -0.04);

    // Blink-hidden expression chain: grit -> surprise (6.82s "wake up") -> serious -> irritated frown (10.55s) -> intense frown (14.92s)
    let face;
    if (t < 6.82) {
      face = { mouth: 'grit', brow: -0.14, ang: 0.36, lookX: t > 5.2 ? 0.28 : 0.18, lookY: -0.16 };
    } else if (t < 7.68) {
      face = { mouth: 'surprise', wide: true, brow: 0.58, ang: -0.15, lookX: -0.22, lookY: 0.04 };
    } else if (t < 10.55) {
      face = { mouth: 'line', curve: -0.10, brow: 0.06, ang: 0.28, lookX: -0.18, lookY: 0.0 };
    } else if (t < 14.92) {
      face = { mouth: 'frown', curve: -0.28, brow: -0.12, ang: 0.34, lookX: -0.24, lookY: 0.02 };
    } else {
      face = { mouth: 'frown', curve: -0.46, brow: -0.20, ang: 0.42, lookX: 0.28, lookY: -0.04 };
    }
    face.blink = periodicBlink(t, 3.3, 0.5, [4.36, 6.82, 7.68, 10.55, 14.92]);

    // Real environmental character lighting: warm Carrington morning window key + crimson #18 monitor bounce!
    const monBounceInt = surgeLight(t, 4.54, 0.14 + 0.06 * sm(0.1, 0.5, t), 0.32, 0.08, 0.55);
    const s1Env = ENV_LIGHTS.WARM_OFFICE(ox, [
      { pos: V(ox + 0.58, 1.05, -0.10), col: '#ff4d5e', int: monBounceInt }
    ]);

    const J = buildSeatedPuppet({
      cfg: ROSTER.UNITED_BOSS,
      seatX: ox - 0.26, seatY: 0.50, seatZ: -0.28,
      yaw: 0.08, hyaw: s1BossHyaw(t), hipDy: hipDy + slamKin.hipDip,
      lean: 0.06 + slamKin.leanAdd,
      handL, handR,
      poleR: V(0.75, 0.35, -0.35),
      poleL: V(-0.92, -0.15, 0.20),
      face,
      lightPos: V(ox - 2.2, 3.2, 1.2),
      envLight: s1Env
    });
    J.deskClipBox = { x0: ox - 0.92, x1: ox + 0.92, y0: -0.05, y1: 0.725, z0: -0.38, z1: 0.39 };
    updateShadowRig(THREE, S1.shadowRig, J);
    activePuppets.push(J);

    // Dynamic FOV punch-ins on "fire!" (4.54s) & "rotten with ego" (14.92s)
    const fireZoom = sm(4.20, 4.54, t) * (1 - sm(5.10, 5.65, t));
    const egoZoom = sm(14.65, 14.98, t);
    const s1Fov = 43 - (wide ? 8.0 : 4.5) * fireZoom - (wide ? 6.0 : 4.0) * egoZoom;

    const s1Keys = wide
      ? [
          [0.00, [ 0.14, 1.44, 2.30,  0.02, 0.96, -0.14]],
          [0.26, [ 0.00, 1.32, 1.98, -0.02, 0.92, -0.04]],
          [0.32, [-0.02, 1.33, 2.02, -0.02, 0.92, -0.04]],
          [0.48, [-0.26, 1.44, 2.68, -0.12, 1.08, -0.35]],
          [0.72, [ 0.24, 1.46, 2.86, -0.18, 1.14, -0.48]],
          [0.92, [ 0.06, 1.38, 2.48,  0.02, 1.12, -0.36]],
          [1.00, [ 0.04, 1.37, 2.42,  0.04, 1.12, -0.36]]
        ]
      : [
          [0.00, [ 0.06, 1.48, 3.05,  0.04, 0.98, -0.14]],
          [0.26, [ 0.02, 1.36, 2.75,  0.00, 0.94, -0.04]],
          [0.32, [ 0.00, 1.37, 2.78,  0.00, 0.94, -0.04]],
          [0.48, [-0.14, 1.48, 3.42, -0.04, 1.10, -0.35]],
          [0.72, [ 0.16, 1.48, 3.54, -0.06, 1.14, -0.45]],
          [0.92, [ 0.04, 1.42, 3.16,  0.02, 1.12, -0.38]],
          [1.00, [ 0.02, 1.41, 3.10,  0.04, 1.12, -0.38]]
        ];
    viewPath('s1', s1Keys, k, s1Fov, 5);
  }

  // ==================== SCENE 2 (16.32 - 27.08s): CARRINGTON DRESSING ROOM ====================
  else if (i === 1) {
    const ox = SET.s2;
    S2.ceilingBars.forEach((b, idx) => {
      b.material.opacity = 0.84 + 0.10 * Math.sin(t * 2.2 + idx * 1.1);
    });

    // Payroll ledger dropBounce with impact squash-and-stretch at t = 16.72s!
    const lDrop = dropBounce(t, 16.44, 16.72, 1.18, 0.72, 0.036);
    if (S2.ledgerBody) {
      S2.ledgerBody.position.set(1.10, lDrop.y, 0.15);
      S2.ledgerBody.scale.set(lDrop.sx, lDrop.sy, lDrop.sz);
      S2.ledgerBody.rotation.z = lDrop.hit ? 0 : (1 - sm(16.44, 16.72, t)) * -0.18;
    }
    if (S2.clipPivot) {
      const clipBounce = t >= 16.72 && t < 17.35 ? -0.32 * Math.exp(-(t - 16.72) * 7.5) * Math.abs(Math.sin((t - 16.72) * 24)) : 0;
      S2.clipPivot.rotation.x = clipBounce;
    }
    updateContactRing(S2.ledgerRing, S2.boardRootX + 1.10, 0.725, S2.boardRootZ + 0.15, t, 16.72, 0.45);
    if (Math.abs(t - 16.73) < 0.05) shake(0.022);

    // Paper dust burst rising right after 16.72s slam
    const dustDt = t - 16.72;
    S2.dustSheets.forEach((sh, idx) => {
      if (dustDt < 0 || dustDt > 0.95) { sh.material.opacity = 0; return; }
      const u = dustDt / 0.95;
      const ang = idx * 1.05 + 0.3;
      sh.position.set(
        S2.boardRootX + 1.10 + Math.cos(ang) * (0.14 + u * 0.38),
        0.75 + Math.sin(u * Math.PI) * (0.20 + (idx % 2) * 0.09),
        S2.boardRootZ + 0.15 + Math.sin(ang) * (0.10 + u * 0.24)
      );
      sh.rotation.set(u * 2.4 + idx, u * 1.9, u * 2.7);
      sh.material.opacity = (1 - u) * 0.80;
    });

    // Floating rule badge "NO RUN = BENCH" with squash-and-stretch pop at t = 19.64s
    if (t >= 19.64 && t < 22.05) {
      applyPopSquash(S2.ruleBadge, t, 19.64, 1.0, 0.18);
      S2.ruleBadge.position.set(0.15, 1.82 + Math.sin(t * 2.8) * 0.012, -0.92);
    } else {
      S2.ruleBadge.visible = false;
    }

    // Red marker slash ("You banish him" 24.95..25.32s) + "RESERVES" slam (25.72..25.92s) + crimson impact ring!
    const slashU = sm(24.95, 25.32, t);
    const resU = sm(25.72, 25.90, t);
    S2.updateTacticsBoardTex(slashU, resU);
    updateContactRing(S2.reservesRing, S2.boardRootX, 1.18, S2.boardRootZ + 0.08, t, 25.75, 0.50);
    if (Math.abs(t - 25.78) < 0.05) shake(0.018);

    // Real environmental lighting for Scene 2: crisp bright studio + red RESERVES board bounce surge!
    const s2Env = ENV_LIGHTS.MODERN_BRIGHT(ox, [
      { pos: V(ox + S2.boardRootX, 1.25, S2.boardRootZ + 0.15), col: '#ff4d5e', int: surgeLight(t, 25.75, 0.03, 0.28, 0.08, 0.65) }
    ]);

    // 1) BOSS ("You") standing behind money_desk: 3-phase slam + raised #1 index finger + curved arcReach red slash!
    const bHip = spIdleHip(t);
    const shiftToBoard = sm(24.65, 24.92, t);
    const bossPosX = ox + mix(0.14, -0.04, shiftToBoard);
    const bossPosZ = -1.16;

    const slamL = slamMotion(V(ox - 0.08, 0.77 + bHip, -0.92), V(ox - 0.04, 0.765, -0.90), t, 16.72, {
      anticDur: 0.22, slamDur: 0.14, holdDur: 0.42, returnDur: 0.45, liftY: 0.24
    });
    const slamR = slamMotion(V(ox + 0.36, 0.77 + bHip, -0.92), V(ox + 0.34, 0.765, -0.90), t, 16.72, {
      anticDur: 0.22, slamDur: 0.14, holdDur: 0.42, returnDur: 0.45, liftY: 0.24
    });
    const pointU = sm(19.46, 19.76, t) * (1 - sm(24.40, 24.75, t));
    const slashArmU = sm(24.78, 24.96, t) * (1 - sm(25.60, 26.05, t));

    let bHandL = slamL.hand.clone();
    if (slashArmU > 0.01) {
      const slashTarget = V(ox + mix(-0.66, -0.40, slashU), 1.22 + bHip, -1.00);
      bHandL = arcReach(V(ox - 0.12, 0.80 + bHip, -0.94), slashTarget, slashArmU, 0.12);
    }

    let bHandR = slamR.hand.clone();
    if (pointU > 0.01) {
      bHandR = arcReach(V(ox + 0.36, 0.77 + bHip, -0.92), V(ox + 0.56, 1.24 + bHip, -0.98), pointU, 0.08);
    }

    const bYaw = mix(0.0, -0.18, shiftToBoard);
    const bHyaw = t >= 22.0 && t < 24.75 ? 0.32 : (t >= 24.75 ? -0.28 : 0.04);
    const bFace = {
      mouth: t >= 19.64 ? 'grit' : 'frown',
      curve: -0.35, brow: -0.15, ang: 0.40,
      lookX: t >= 22.0 && t < 24.75 ? 0.32 : (t >= 24.75 ? -0.26 : 0.06),
      lookY: -0.04,
      blink: periodicBlink(t, 3.2, 0.3, [16.72, 19.64, 24.85])
    };
    const bossJ = buildStandingPuppet({
      cfg: ROSTER.UNITED_BOSS,
      posX: bossPosX, posZ: bossPosZ,
      yaw: bYaw, hyaw: bHyaw,
      hipDy: bHip + slamL.hipDip, lean: 0.05 + slamL.leanAdd,
      handL: bHandL, handR: bHandR,
      poleL: slashArmU > 0.1 ? V(-0.90, -0.35, 0.25) : V(-0.92, -0.20, 0.18),
      poleR: pointU > 0.3 ? V(0.85, -0.55, 0.25) : V(0.92, -0.20, 0.18),
      pointHandR: pointU > 0.45,
      face: bFace,
      lightPos: V(ox, 3.2, 1.2),
      envLight: s2Env
    });
    bossJ.deskClipBox = {
      x0: ox + S2.boardRootX + 0.62, x1: ox + S2.boardRootX + 1.58,
      y0: -0.05, y1: 0.725, z0: S2.boardRootZ - 0.14, z1: S2.boardRootZ + 0.44
    };
    updateShadowRig(THREE, S2.bossRig, bossJ);
    activePuppets.push(bossJ);

    // 2) ARROGANT CLUB CAPTAIN standing right: crossed arms + smirk -> stunned recoil step on "RESERVES"!
    const cHip = spIdleHip(t, 1.4);
    const cShock = t >= 25.10;
    const recoilStep = sm(25.10, 25.45, t) * 0.12 + sm(25.75, 25.98, t) * 0.06;
    const capX = ox + 1.18 - sm(23.35, 23.85, t) * 0.10 + recoilStep;
    const capZ = -0.58;
    const dropArms = sm(25.10, 25.38, t);
    const cHandL = arcReach(V(capX + 0.13, 0.89 + cHip, capZ + 0.15), V(capX - 0.24, 0.74 + cHip, capZ + 0.10), dropArms, 0.06);
    const cHandR = arcReach(V(capX - 0.14, 0.92 + cHip, capZ + 0.17), V(capX + 0.22, 0.76 + cHip, capZ + 0.08), dropArms, 0.06);

    let cFace;
    if (!cShock) {
      cFace = { mouth: 'smirk', browL: -0.14, browR: 0.48, angL: 0.15, angR: -0.18, lookX: -0.32, lookY: -0.04 };
    } else if (t < 26.05) {
      cFace = { mouth: 'surprise', wide: true, brow: 0.64, ang: -0.22, lookX: -0.38, lookY: 0.02 };
    } else {
      cFace = { mouth: 'frown', curve: -0.48, brow: -0.20, ang: 0.36, lookX: -0.34, lookY: -0.08 };
    }
    cFace.blink = periodicBlink(t, 3.5, 1.1, [22.10, 25.10, 26.05]);

    const capJ = buildStandingPuppet({
      cfg: ROSTER.CLUB_CAPTAIN_UTD,
      posX: capX, posZ: capZ,
      yaw: -0.46, hyaw: -0.54,
      hipDy: cHip, lean: s2CapLean(t),
      handL: cHandL, handR: cHandR,
      face: cFace,
      lightPos: V(ox, 3.2, 1.2),
      envLight: s2Env
    });
    updateShadowRig(THREE, S2.capRig, capJ);
    activePuppets.push(capJ);

    // 3) Supporting squad players seated on wing benches
    const subA = buildSeatedPuppet({
      cfg: SQUAD_BENCH_A,
      seatX: ox - 2.65, seatY: 0.45, seatZ: -1.32,
      yaw: 0.42, hyaw: 0.52 + Math.sin(t * 1.3) * 0.06,
      hipDy: spIdleHip(t, 0.7), lean: 0.09,
      face: { mouth: t >= 25.1 ? 'surprise' : 'line', wide: t >= 25.1, brow: t >= 25.1 ? 0.45 : 0, lookX: 0.3, blink: periodicBlink(t, 3.8, 0.2, [25.15]) },
      lightPos: V(ox, 3.2, 1.2), envLight: s2Env
    });
    const subB = buildSeatedPuppet({
      cfg: SQUAD_BENCH_B,
      seatX: ox + 2.72, seatY: 0.45, seatZ: -1.32,
      yaw: -0.44, hyaw: -0.52 + Math.cos(t * 1.1) * 0.06,
      hipDy: spIdleHip(t, 2.1), lean: 0.08,
      face: { mouth: t >= 25.1 ? 'surprise' : 'line', wide: t >= 25.1, brow: t >= 25.1 ? 0.45 : 0, lookX: -0.3, blink: periodicBlink(t, 4.0, 1.6, [25.18]) },
      lightPos: V(ox, 3.2, 1.2), envLight: s2Env
    });
    updateShadowRig(THREE, S2.subRigA, subA);
    updateShadowRig(THREE, S2.subRigB, subB);
    activePuppets.push(subA, subB);

    // Dynamic FOV punch: low-angle Boss rule push (19.64-21.56s: 44->36 deg) + tight arrogant Captain close-up (22.10-24.25s: 44->34 deg)!
    const ruleZoom = sm(19.55, 19.88, t) * (1 - sm(21.45, 21.85, t));
    const capZoom = sm(22.00, 22.35, t) * (1 - sm(24.20, 24.65, t));
    const s2Fov = 44 - 7.5 * ruleZoom - 9.5 * capZoom;

    const s2Keys = wide
      ? [
          [0.00, [0.18, 1.38, 2.26, 0.15, 1.02, -1.00]],
          [0.30, [0.14, 1.30, 2.38, 0.14, 1.20, -1.00]],
          [0.54, [0.85, 1.40, 2.08, 1.04, 1.18, -0.64]],
          [0.74, [0.78, 1.40, 2.16, 0.90, 1.18, -0.68]],
          [0.86, [0.04, 1.44, 2.85, 0.02, 1.15, -0.92]],
          [1.00, [0.12, 1.42, 2.75, 0.08, 1.15, -0.90]]
        ]
      : [
          [0.00, [0.18, 1.40, 2.70, 0.15, 1.02, -1.00]],
          [0.30, [0.16, 1.34, 2.84, 0.14, 1.22, -1.00]],
          [0.54, [1.26, 1.42, 2.34, 1.24, 1.18, -0.60]],
          [0.74, [1.20, 1.42, 2.40, 1.20, 1.18, -0.62]],
          [0.86, [-0.18, 1.46, 4.75, -0.14, 1.16, -0.92]],
          [1.00, [-0.12, 1.44, 4.65, -0.08, 1.16, -0.90]]
        ];
    viewPath('s2', s2Keys, k, s2Fov, 5);
  }

  // ==================== SCENE 3 (27.08 - 39.06s): CARRINGTON GLASS ATRIUM & TRAINING PITCH ====================
  else if (i === 2) {
    const ox = SET.s3;
    S3.clouds.forEach((clObj, idx) => {
      clObj.grp.position.x = clObj.x0 + ((t - 27.0) * (0.14 + idx * 0.03));
    });

    // MICRO-BEAT: "INSANE?!" press backlash card pops at "The press calls you insane." (29.38 - 31.12s)
    if (t >= 29.38 && t < 31.16) {
      const fadeP = 1 - sm(30.92, 31.16, t);
      applyPopSquash(S3.pressCard, t, 29.38, 1.0 * fadeP, 0.20);
      S3.pressCard.position.set(wide ? -0.02 : -0.18, 1.56 + Math.sin(t * 3.8) * 0.012, -0.32);
    } else {
      S3.pressCard.visible = false;
    }

    // Newspaper glass frame slides in at t = 31.22s & shatters explosively at t = 35.48s!
    const slideU = clamp(s3NewsSlide(t), 0, 1.12);
    const broken = t >= 35.48;
    const preTremble = (t >= 33.10 && !broken) ? Math.sin(t * 48) * 0.009 * sm(33.10, 35.20, t) : 0;
    const crackU = sm(33.10, 35.40, t);
    S3.updateNewspaperTex(crackU);

    S3.newsFrame.visible = t >= 31.18;
    if (S3.newsFrame.visible) {
      const dropFrame = broken ? sm(35.48, 35.95, t) : 0;
      S3.newsFrame.position.set(mix(1.65, 0.14, slideU) + preTremble, -dropFrame * 2.1, 0.32);
      if (S3.frameBody) S3.frameBody.visible = dropFrame < 0.98;

      const dtBrk = Math.max(0, t - 35.48);
      S3.shards.forEach(sh => {
        if (!broken) {
          sh.node.position.copy(sh.p0);
          sh.node.rotation.set(0, 0, 0);
          sh.node.material.opacity = 0.06;
          sh.node.visible = true;
        } else if (dtBrk < 1.35) {
          sh.node.position.set(
            sh.p0.x + sh.vx * dtBrk,
            sh.p0.y + sh.vy * dtBrk - 4.4 * dtBrk * dtBrk + dropFrame * 2.1,
            sh.p0.z + sh.vz * dtBrk
          );
          sh.node.rotation.set(sh.rx * dtBrk, sh.ry * dtBrk, sh.rz * dtBrk);
          sh.node.material.opacity = mix(0.65, 0.0, cl(dtBrk / 1.25));
          sh.node.visible = true;
        } else {
          sh.node.visible = false;
        }
      });
    }
    updateContactRing(S3.shatterRing, 0.14, 1.12, 0.42, t, 35.48, 0.34);
    if (S3.shatterRing.visible) S3.shatterRing.material.opacity *= 0.52;
    if (Math.abs(t - 35.49) < 0.05) shake(0.024);

    // Golden "U18 • STARTING XI" badge pops with squash-and-stretch at t = 35.58s
    if (applyPopSquash(S3.u18Badge, t, 35.58, 1.0, 0.20)) {
      S3.u18Badge.position.y = 1.98 + Math.sin(t * 2.6) * 0.014;
    }

    // Real environmental lighting for Scene 3: sunny pitch + green grass under-bounce + golden breakthrough surge @ 35.48s!
    const s3Env = ENV_LIGHTS.SUNNY_PITCH(ox, [
      { pos: V(ox + 0.20, 1.5, 0.35), col: '#ffe078', int: surgeLight(t, 35.48, 0.0, 0.36, 0.10, 1.10) }
    ]);

    // 1) BOSS on left atrium terrace (hidden behind newspaper close-up in 9:16 during 31.35-35.48s)
    const hideBossBehindNews = !wide && t >= 31.35 && t < 35.48;
    if (!hideBossBehindNews) {
      const bHip = spIdleHip(t);
      const proudPhase = t >= 34.22;
      const nod = proudPhase && t < 35.3 ? Math.sin((t - 34.22) * 8.5) * 0.04 : 0;
      const crossU = sm(34.15, 34.55, t);
      const bHandL = arcReach(V(ox - 1.14, 0.66 + bHip, -0.26), V(ox - 0.80, 0.90 + bHip, -0.12), crossU, 0.06);
      const bHandR = arcReach(V(ox - 0.74, 0.66 + bHip, -0.26), V(ox - 1.06, 0.93 + bHip, -0.10), crossU, 0.06);

      const bossJ = buildStandingPuppet({
        cfg: ROSTER.UNITED_BOSS,
        posX: ox - 0.94, posZ: -0.32,
        yaw: 0.26, hyaw: mix(0.10, 0.44, sm(28.5, 30.2, t)),
        hipDy: bHip + nod * 0.25, lean: 0.04 + nod,
        handL: bHandL, handR: bHandR,
        face: proudPhase
          ? { mouth: 'smile', brow: 0.35, ang: 0.14, lookX: 0.24, lookY: 0.02, blink: periodicBlink(t, 3.4, 0.4, [34.22, 35.50]) }
          : { mouth: 'line', curve: -0.16, brow: -0.08, ang: 0.28, lookX: 0.16, lookY: -0.02, blink: periodicBlink(t, 3.4, 0.4, [27.4, 31.22]) },
        lightPos: V(ox + 2.0, 4.2, 1.5),
        envLight: s3Env
      });
      updateShadowRig(THREE, S3.bossRig, bossJ);
      activePuppets.push(bossJ);
    }

    // 2) THREE 18-YEAR-OLD ACADEMY PLAYERS revealed right as the newspaper glass shatters (t >= 35.48s)!
    if (t >= 35.48) {
      const kidsCfg = [ROSTER.ACADEMY_U18_A, ROSTER.ACADEMY_U18_B, ROSTER.ACADEMY_U18_C];
      const kidSlots = [
        { x0: -0.36, x1: -0.40, z0: -2.85, z1: -1.32, ph: 0.0 },
        { x0:  0.36, x1:  0.34, z0: -2.55, z1: -1.06, ph: 0.33 },
        { x0:  1.10, x1:  1.08, z0: -2.95, z1: -1.38, ph: 0.66 }
      ];
      const strideProg = sm(35.48, 38.68, t);
      const isWalking = t >= 35.48 && t < 38.70;
      const revealAlpha = sm(35.48, 35.66, t);
      const cheerU = sm(37.45, 37.78, t);
      kidSlots.forEach((sl, idx) => {
        const kx = ox + mix(sl.x0, sl.x1, strideProg);
        const kz = mix(sl.z0, sl.z1, strideProg);
        const cheerEnd = t >= 37.55;
        let cHandR;
        if (cheerU > 0.01 && idx === 1) {
          cHandR = arcReach(V(kx + 0.18, 0.68, kz + 0.06), V(kx + 0.28, 1.02, kz + 0.22), cheerU, 0.08);
        } else if (cheerU > 0.01 && idx === 2) {
          cHandR = arcReach(V(kx + 0.18, 0.68, kz + 0.06), V(kx + 0.46, 1.24, kz + 0.16), cheerU, 0.10);
        }
        const kidJ = buildStandingPuppet({
          cfg: kidsCfg[idx],
          posX: kx, posZ: kz,
          yaw: -0.10, hyaw: -0.08,
          hipDy: spIdleHip(t, idx * 1.1),
          lean: isWalking ? 0.09 : 0.04,
          walkPhase: (t - 35.48) * 2.05 + sl.ph,
          walkAmp: isWalking ? 0.86 : 0,
          handR: cHandR,
          poleR: cheerEnd && idx === 2 ? V(0.85, -0.55, 0.25) : undefined,
          alpha: revealAlpha,
          face: {
            mouth: cheerEnd ? 'cheer' : 'grit',
            brow: cheerEnd ? 0.45 : -0.08, ang: 0.30,
            lookX: -0.08, lookY: 0.04,
            blink: periodicBlink(t, 3.3 + idx * 0.2, idx * 0.6, [35.55, 37.55])
          },
          lightPos: V(ox + 2.0, 4.2, 1.5),
          envLight: s3Env
        });
        updateShadowRig(THREE, S3.kidRigs[idx], kidJ);
        activePuppets.push(kidJ);
      });
    }

    // Dynamic FOV: tight intimate whisper close-up on "The whole room freezes." (27.34-29.10s: 44->35 deg) -> wide heroic U18 low-angle stride!
    const freezeZoom = sm(27.20, 27.55, t) * (1 - sm(28.95, 29.40, t));
    const s3Fov = 44 - 8.5 * freezeZoom;

    const s3Keys = wide
      ? [
          [0.00, [-0.62, 1.40, 2.38, -0.66, 1.20, -0.45]],
          [0.18, [-0.46, 1.40, 2.32, -0.48, 1.18, -0.48]],
          [0.34, [ 0.06, 1.34, 2.38,  0.10, 1.08,  0.10]],
          [0.64, [ 0.08, 1.32, 2.18,  0.12, 1.08,  0.16]],
          [0.82, [ 0.28, 1.28, 2.95,  0.22, 1.18, -1.35]],
          [1.00, [ 0.36, 1.26, 2.75,  0.26, 1.20, -1.28]]
        ]
      : [
          [0.00, [-0.66, 1.42, 2.75, -0.68, 1.20, -0.45]],
          [0.18, [-0.52, 1.42, 2.68, -0.52, 1.18, -0.48]],
          [0.34, [ 0.10, 1.28, 3.68,  0.12, 1.04,  0.16]],
          [0.64, [ 0.12, 1.26, 3.52,  0.12, 1.04,  0.20]],
          [0.82, [ 0.24, 1.32, 3.45,  0.22, 1.20, -1.35]],
          [1.00, [ 0.32, 1.30, 3.25,  0.26, 1.22, -1.28]]
        ];
    viewPath('s3', s3Keys, k, s3Fov, 5);
  }

  // ==================== SCENE 4 (39.06 - 49.86s): OPENING DAY CHAMPIONSHIP STADIUM ====================
  else if (i === 3) {
    const ox = SET.s4;
    S4.updateJumbotronTex(t);

    // Floodlight sweep + red LED alert pulse ("Then on the big screen..." t >= 44.54s)
    S4.floodBeams.forEach((bm, idx) => {
      bm.rotation.z = (idx === 0 ? -0.22 : 0.22) + Math.sin(t * 0.7 + idx) * 0.04;
    });
    const alertOn = t >= 44.54;
    const pulse = alertOn ? pulseLight(t, 44.54, 14, 0.25, 1.6) : 0.18;
    for (const bar of [S4.alertTop, S4.alertBot]) {
      if (!bar) continue;
      bar.traverse(m => {
        if (m.isMesh && m.material) {
          m.material.color.set(alertOn ? '#ff3b4e' : '#52202a');
          if (m.material.emissive) {
            m.material.emissive.set(alertOn ? '#ff2a3c' : '#240c12');
            m.material.emissiveIntensity = pulse;
          }
        }
      });
    }
    if (Math.abs(t - 42.60) < 0.05) shake(0.016);
    if (Math.abs(t - 46.22) < 0.05) shake(0.020);

    // Real environmental lighting for Scene 4: cold stadium floodlight rim + pulsing Jumbotron red/gold bounce!
    const s4Env = ENV_LIGHTS.DARK_CLIMAX(ox, [
      {
        pos: V(ox, 3.2, -3.2),
        col: t >= 46.20 ? '#ffd93b' : '#ff3b4e',
        int: alertOn ? pulseLight(t, 44.54, 14, 0.14, 0.34) : 0.10
      }
    ]);

    // 1) 3 Exhausted U18 Players on pitch leaning hands-on-knees panting ("two-nil down by halftime")
    const kidsCfg = [ROSTER.ACADEMY_U18_A, ROSTER.ACADEMY_U18_B, ROSTER.ACADEMY_U18_C];
    const pCoords = [[-0.95, -1.45], [-0.28, -1.68], [0.36, -1.48]];
    const droop = sm(42.45, 43.10, t);
    pCoords.forEach(([px, pz], idx) => {
      const pant = Math.sin(t * 5.6 + idx * 1.3) * 0.016;
      const kx = ox + px;
      const lookScreen = sm(45.2, 46.0, t);
      const leanVal = mix(0.24, 0.34, droop) * (1 - lookScreen * 0.65);
      const kidJ = buildStandingPuppet({
        cfg: kidsCfg[idx],
        posX: kx, posZ: pz,
        yaw: mix(0.18, 0.04, lookScreen),
        hyaw: mix(0.12, -0.05, lookScreen),
        hipDy: -0.035 * (1 - lookScreen * 0.5) + pant,
        lean: leanVal,
        handL: lookScreen > 0.5 ? undefined : V(kx - 0.13, 0.48 + pant, pz + 0.18),
        handR: lookScreen > 0.5 ? undefined : V(kx + 0.13, 0.48 + pant, pz + 0.18),
        face: {
          mouth: lookScreen > 0.5 ? 'surprise' : 'frown',
          wide: lookScreen > 0.5, curve: -0.45,
          brow: lookScreen > 0.5 ? 0.45 : -0.22, ang: -0.28,
          sweat: true,
          lookY: lookScreen > 0.5 ? 0.38 : -0.28,
          blink: periodicBlink(t, 3.4, idx * 0.7, [42.60, 45.50])
        },
        lightPos: V(ox, 5.5, 2.0),
        envLight: s4Env
      });
      updateShadowRig(THREE, S4.kidRigs[idx], kidJ);
      activePuppets.push(kidJ);
    });

    // 2) BOSS on touchline: sweat -> snaps head up in stunned shock at big screen (44.54s)
    const lookUp = t >= 44.54;
    const bHip = spIdleHip(t);
    const bossJ = buildStandingPuppet({
      cfg: ROSTER.UNITED_BOSS,
      posX: ox + 0.92, posZ: -0.55,
      yaw: -0.38, hyaw: s4BossHyaw(t),
      hipDy: bHip, lean: lookUp ? -0.03 : 0.06,
      face: lookUp
        ? { mouth: 'surprise', wide: true, brow: 0.58, ang: -0.20, sweat: true, lookX: -0.18, lookY: 0.40, blink: periodicBlink(t, 3.5, 0.6, [44.56, 46.24]) }
        : { mouth: 'frown', curve: -0.42, brow: -0.18, ang: 0.32, sweat: true, lookX: -0.25, lookY: -0.14, blink: periodicBlink(t, 3.5, 0.6, [42.60]) },
      lightPos: V(ox, 5.5, 2.0),
      envLight: s4Env
    });
    updateShadowRig(THREE, S4.bossRig, bossJ);
    activePuppets.push(bossJ);

    // Dramatic FOV snap-lock onto giant Jumbotron right at Leeds reveal (46.22s: 45 -> 38 deg)!
    const revealZoom = sm(46.05, 46.42, t);
    const s4Fov = 45 - (wide ? 7.0 : 4.0) * revealZoom;

    const s4Keys = wide
      ? [
          [0.00, [-0.25, 1.38, 3.15, -0.10, 1.50, -2.10]],
          [0.34, [ 0.18, 1.44, 3.25,  0.02, 1.60, -2.20]],
          [0.54, [ 0.45, 2.05, 2.55,  0.02, 2.85, -3.15]],
          [0.68, [ 0.04, 3.24, 1.65,  0.00, 3.34, -3.20]],
          [1.00, [ 0.00, 3.28, 1.42,  0.00, 3.35, -3.20]]
        ]
      : [
          [0.00, [-0.15, 1.48, 4.45, -0.05, 1.48, -2.20]],
          [0.34, [ 0.15, 1.54, 4.55,  0.02, 1.58, -2.30]],
          [0.54, [ 0.42, 2.45, 4.45,  0.02, 3.20, -3.15]],
          [0.68, [ 0.04, 3.55, 5.20,  0.00, 3.62, -3.20]],
          [1.00, [ 0.00, 3.56, 5.05,  0.00, 3.64, -3.20]]
        ];
    viewPath('s4', s4Keys, k, s4Fov, 5);
  }

  // ==================== SCENE 5 & LIVE DIMMED SCENE 6 (49.86 - 58.00s): CARRINGTON TACTICS ROOM ====================
  else {
    const ox = SET.s5;
    const isEnd = i === 5;
    const preGlow = sm(49.95, 50.60, t) * 0.32;
    const lPop = clamp(s5LeftPop(t), 0, 1.14);
    const rPop = clamp(s5RightPop(t), 0, 1.14);
    const breathGlow = Math.sin(t * 3.2) * 0.08;

    const lLit = cl(preGlow + lPop * 0.75);
    const rLit = cl(preGlow + rPop * 0.75);
    S5.boardLeft.drawCard(lLit);
    S5.boardRight.drawCard(rLit);
    S5.boardLeft.grp.position.z = mix(-1.42, -1.16, lPop);
    S5.boardRight.grp.position.z = mix(-1.42, -1.16, rPop);
    // Squash-and-stretch elastic pulse on choice board activation!
    const lWave = t >= 51.96 ? Math.exp(-(t - 51.96) * 9.0) * Math.sin((t - 51.96) * 20) * 0.09 : 0;
    const rWave = t >= 53.42 ? Math.exp(-(t - 53.42) * 9.0) * Math.sin((t - 53.42) * 20) * 0.09 : 0;
    const lSc = mix(0.95, 1.04, lPop), rSc = mix(0.95, 1.04, rPop);
    S5.boardLeft.grp.scale.set(lSc + lWave, lSc - lWave * 1.1, lSc);
    S5.boardRight.grp.scale.set(rSc + rWave, rSc - rWave * 1.1, rSc);

    S5.boardLeft.rimMat.opacity = 0.18 + lLit * 0.68 + breathGlow;
    S5.boardRight.rimMat.opacity = 0.18 + rLit * 0.68 - breathGlow;
    S5.leftLight.intensity = 0.35 + lLit * 1.15;
    S5.rightLight.intensity = 0.35 + rLit * 1.15;
    S5.sunS5.position.x = -1.95 + (t - 50.0) * 0.03;

    // Subtle secondary recoil on coach whistle when Boss plants hands firmly at "He vows to destroy you." (50.10s)
    if (S5.whistle) secondaryRecoil(S5.whistle, 0.755, 0, t, 50.10, 0.015, 0.07);

    // Split environmental character lighting: sapphire blue from LEFT board + golden amber from RIGHT board!
    const s5Env = ENV_LIGHTS.WARM_OFFICE(ox, [
      { pos: V(ox - 1.15, 1.55, -1.10), col: '#66c2ff', int: 0.10 + lLit * 0.24 },
      { pos: V(ox + 1.15, 1.55, -1.10), col: '#ffd93b', int: 0.10 + rLit * 0.24 }
    ]);

    // BOSS standing dead center behind tactical table, both hands planted firmly & symmetrically
    const bHip = spIdleHip(t);
    const plantDip = t >= 50.02 && t < 50.55 ? -0.022 * Math.exp(-(t - 50.10) * 8) * Math.max(0, Math.cos((t - 50.10) * 14)) : 0;
    const bossJ = buildStandingPuppet({
      cfg: ROSTER.UNITED_BOSS,
      posX: ox + 0.0, posZ: -0.46,
      yaw: 0.0, hyaw: isEnd ? 0.0 : s5BossHyaw(t),
      hipDy: bHip + plantDip, lean: 0.08 - plantDip * 1.4,
      handL: V(ox - 0.36, 0.77, -0.16),
      handR: V(ox + 0.36, 0.77, -0.16),
      poleL: V(-0.92, -0.15, 0.20),
      poleR: V(0.92, -0.15, 0.20),
      face: {
        mouth: t >= 50.15 ? 'grit' : 'line',
        curve: -0.22, brow: -0.14, ang: 0.42,
        lookX: isEnd ? 0 : s5BossHyaw(t) * 0.9,
        lookY: -0.02,
        blink: periodicBlink(t, 3.4, 0.5, [50.15, 52.00, 53.46])
      },
      lightPos: V(ox - 1.2, 3.0, 1.5),
      envLight: s5Env
    });
    bossJ.deskClipBox = { x0: ox - 0.74, x1: ox + 0.74, y0: -0.05, y1: 0.745, z0: -0.49, z1: 0.21 };
    updateShadowRig(THREE, S5.bossRig, bossJ);
    activePuppets.push(bossJ);

    // Continuous smooth slow camera push-in drift through Scene 5 AND dimmed Scene 6 (ZERO freeze!)
    const totalK = cl((t - 49.86) / (58.00 - 49.86));
    const s5Keys = wide
      ? [
          [0.00, [0.00, 1.44, 3.05, 0.00, 1.26, -0.95]],
          [0.50, [0.02, 1.42, 2.84, 0.00, 1.26, -0.95]],
          [1.00, [0.00, 1.39, 2.58, 0.00, 1.25, -0.95]]
        ]
      : [
          [0.00, [0.00, 1.46, 4.75, 0.00, 1.28, -0.95]],
          [0.50, [0.02, 1.44, 4.54, 0.00, 1.28, -0.95]],
          [1.00, [0.00, 1.41, 4.28, 0.00, 1.27, -0.95]]
        ];
    viewPath('s5', s5Keys, totalK, 45 - 2.0 * totalK, 5);
  }
}

// ============================================================================
// 2D CONVEX HULL HELPER FOR EXACT 3D DESK OCCLUSION OF LOWER LEGS/WAIST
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

// Subtle out-of-focus foreground corner DoF details (per scene prompt specs, never covering center or subtitles!)
function drawForegroundDoF(g, scIdx, t, W, H) {
  const wide = W > H;
  const s = wide ? 0.82 : 1.0;
  g.save();
  g.filter = 'blur(5px)';
  g.globalAlpha = 0.52;
  if (scIdx === 0) {
    // Scene 1: Corner of tactical folder (bottom-left) & ceramic coffee mug rim (bottom-right)
    g.fillStyle = '#c9a673';
    g.beginPath(); g.moveTo(0, H); g.lineTo(195 * s, H); g.lineTo(145 * s, H - 95 * s); g.lineTo(0, H - 120 * s); g.closePath(); g.fill();
    g.fillStyle = '#efe6d6';
    g.beginPath(); g.roundRect(W - 135 * s, H - 110 * s, 120 * s, 125 * s, 18 * s); g.fill();
  } else if (scIdx === 1) {
    // Scene 2: Corner of oak bench & sports water bottle at outer bottom corners
    g.fillStyle = '#b08354';
    g.fillRect(0, H - 56 * s, 210 * s, 60 * s);
    g.fillStyle = '#c81d2e';
    g.beginPath(); g.roundRect(W - 110 * s, H - 135 * s, 82 * s, 145 * s, 20 * s); g.fill();
  } else if (scIdx === 2) {
    // Scene 3: Atrium door frame edge on far left + fast-passing blurred glass shard right after 35.48s
    g.fillStyle = '#cfd8e6';
    g.fillRect(0, 0, 26 * s, H);
    const dtB = t - 35.48;
    if (dtB > 0 && dtB < 0.55) {
      const u = dtB / 0.55;
      g.fillStyle = 'rgba(215, 240, 255, 0.75)';
      g.beginPath();
      const gx = W * (0.76 + u * 0.28), gy = H * (0.34 + u * 0.25);
      g.moveTo(gx, gy); g.lineTo(gx + 75 * s, gy + 28 * s); g.lineTo(gx + 22 * s, gy + 88 * s);
      g.closePath(); g.fill();
    }
  } else if (scIdx === 3) {
    // Scene 4: Technical dugout canopy edge at top-right corner
    g.fillStyle = '#1f2b3d';
    g.beginPath(); g.moveTo(W - 260 * s, 0); g.lineTo(W, 0); g.lineTo(W, 92 * s); g.closePath(); g.fill();
  } else if (scIdx === 4) {
    // Scene 5: Warm oak tactical table corner at bottom-left
    g.fillStyle = '#a87d50';
    g.beginPath(); g.moveTo(0, H); g.lineTo(180 * s, H); g.lineTo(110 * s, H - 68 * s); g.lineTo(0, H - 82 * s); g.closePath(); g.fill();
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

    // 1. Legs & Pelvis (clipped cleanly behind any 3D desk/table in front of character!)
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

    // 2. Depth-aware 3-layer arm & torso & head sorting:
    //    - backArms: only arms whose shoulder AND hand stay behind chest -> drawn BEFORE torso
    //    - midArms : arms in front of chest (e.g. resting on / slamming desk) -> drawn AFTER torso & neck
    //    - fgArms  : raised foreground gestures closer to camera than head -> drawn AFTER head (never hidden by head!)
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
    backArms.sort(byDepth);
    midArms.sort(byDepth);
    fgArms.sort(byDepth);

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

    // 3. 360-deg spherical head + any raised foreground hands closer to camera than head
    drawHead(g, proj, camera, J.lightPos, J, J.face, DEFAULT_INK);
    for (const idx of fgArms) drawArm(g, proj, J.arms[idx], J, idx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    g.restore();
  }

  if (activeFgOverlay !== null && activeFgOverlay < 5) {
    drawForegroundDoF(g, activeFgOverlay, t, W, H);
  }
};

boot(FR, state, { smoothHalfWin: 2, flashScenes: [] });
