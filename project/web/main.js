// ============================================================================
// STANDALONE WHAT-IF EPISODE: "If United Go Down" (30 fps, Dual 9:16 + 16:9)
// Upgraded to 2.5D IK + 240Hz Spring Puppets (web/puppet25d.js)
// Timeline & Real-vs-What-If Notes (SKILL.md Section 1b):
//   - Timeline: Hypothetical 2026/27 relegation (May 1974 -> 53 years) + Leeds 2004–2020 (16 years).
//   - Real facts preserved:
//     * Manchester United last relegated in 1973–74 (May 1974).
//     * Championship season = 46 league matches.
//     * Leeds United spent 16 years outside the Premier League (2004–2020).
//     * Plain club kit colors (zero logos/crests/sponsors/numbers):
//       - Man United: red (#c8102e), white collar (#f4f5fa), dark shorts (#1e2230).
//       - Liverpool: deep crimson (#b31529), white trim.
//       - Man City: sky blue (#6cabdd), white trim.
//       - Arsenal: red body (#d41920), white sleeves (#f0f2f8), red cuffs.
//   - Core What-Ifs: United finish 18th; rival fans party then mourn 6 easy points;
//     -£100M+ TV drop delays roof repair; 4 anonymous shadow players seek exits;
//     46 rainy games & choice between bouncing straight back vs the next Leeds.
// ============================================================================
import {
  THREE, P, G, C, cv, TM, BASIC, add, bx, rbx, cy, cshad, sunBeam, warmPool, LT,
  camera, getFX, cl, ez, mix, registerSets, view, viewPath, shake, boot
} from './engine.js';
import {
  DEFAULT_INK, ik, springSim, makeShadowRig, updateShadowRig,
  drawLegsAndPelvis, drawArm, drawTorso, drawHead
} from './puppet25d.js';

const FR = await (await fetch('./fr.json')).json();
const N_FRAMES = FR.length;
const FPS = 30;
const SIM_HZ = 240;
const SUB = SIM_HZ / FPS; // 8 substeps per frame @ 30fps -> exact 240Hz spring physics
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, t) => { const u = cl((t - a) / (b - a)); return u * u * (3 - 2 * u); };

// -------------------- 2.5D Cast Definitions (Main vs Shared Supporting Base Frame) --------------------
const BASE_RIG = {
  scale: 1.0,
  l1: 0.30, l2: 0.30, a1: 0.245, a2: 0.235,
  hipStandY: 0.585, torsoLen: 0.37, neckToHead: 0.305, headR: 0.258,
  skin: '#f5c9a0', hair: '#322116', hairStyle: 'buzz',
  shirt: 'plain', shirtA: '#c8102e', shirtB: '#f4f5fa',
  shortSleeve: true, sleeveCol: '#c8102e', cuffCol: '#f4f5fa',
  pants: '#1e2230', shoes: '#262a3a',
  glasses: false, tie: false
};

// Main Character: United Fan (plain red shirt, spiky brown hair) + Raincoat variant
const CFG_FAN_UTD = {
  ...BASE_RIG,
  scale: 0.96,
  hair: '#3b2516', hairStyle: 'kid_jagged',
  skin: '#f5c9a0',
  shirt: 'plain', shirtA: '#c8102e', shirtB: '#f4f5fa',
  shortSleeve: true, sleeveCol: '#c8102e', cuffCol: '#f4f5fa',
  pants: '#1d212e', shoes: '#272b3b'
};

const CFG_FAN_RAIN = {
  ...CFG_FAN_UTD,
  shirt: 'raincoat',
  shirtA: '#3b6e8c', // slate-blue waterproof parka over red United collar
  innerShirt: '#c8102e',
  lapelCol: '#295069',
  shortSleeve: false,
  pants: '#1e2332', shoes: '#222736'
};

// Supporting Characters: Share 1 common base frame, varying only scale, hair & plain colors
const CFG_FAN_LIV = {
  ...BASE_RIG,
  scale: 1.02,
  skin: '#f2c7a2', hair: '#2c1d14', hairStyle: 'buzz',
  shirtA: '#b31529', shirtB: '#f4f5fa',
  shortSleeve: true, sleeveCol: '#b31529', cuffCol: '#f4f5fa'
};
const CFG_FAN_MCI = {
  ...BASE_RIG,
  scale: 0.98,
  skin: '#ffd9b3', hair: '#cfa954', hairStyle: 'buzz',
  shirtA: '#6cabdd', shirtB: '#f5f8fc',
  shortSleeve: true, sleeveCol: '#6cabdd', cuffCol: '#f5f8fc'
};
const CFG_FAN_ARS = {
  ...BASE_RIG,
  scale: 1.00,
  skin: '#e8b88a', hair: '#231a16', hairStyle: 'buzz',
  shirtA: '#d41920', shirtB: '#f4f6fa',
  shortSleeve: true, sleeveCol: '#f0f2f8', cuffCol: '#d41920'
};
const CFG_ACCOUNTANT = {
  ...BASE_RIG,
  scale: 0.98,
  skin: '#f5c9a0', hair: '#cfd5e2', hairStyle: 'buzz',
  shirt: 'suit', shirtA: '#323c56', tieCol: '#b82535',
  shortSleeve: false, pants: '#273047', shoes: '#202330',
  glasses: true
};
const CFG_SIL_PLAYERS = [1.00, 1.03, 0.98, 1.01].map((sc) => ({
  ...BASE_RIG,
  scale: sc,
  silhouette: true,
  skin: '#1c263a', hair: '#131a29',
  rimCol: 'rgba(132, 212, 255, 0.76)',
  shirtA: '#b81d2c', shirtB: '#2a1a28',
  shortSleeve: true, sleeveCol: '#b81d2c', cuffCol: '#8f1522',
  pants: '#171c2b', shoes: '#121622'
}));

// -------------------- 6 Sets (Spaced 80m apart so 16:9 wide FOV never sees adjacent sets!) --------------------
const SET = { s1: 0, s2: 80, s3: 160, s4: 240, s5: 320, s6: 400 };
registerSets(SET, {
  s1: LT({
    az: 78, el: 48, sun: '#d4e2ff', sunI: 1.28, sky: '#8e9ec4', ground: '#373e59', hemi: 1.22,
    fog: '#21273f', fogNear: 11, fogFar: 46, skyTop: '#1c2238', skyHor: '#2a3352',
    sat: 0.94, vig: 0.20, lift: 0.055, ext: 14
  }),
  s2: LT({
    az: 62, el: 44, sun: '#fff1d6', sunI: 1.54, sky: '#efe7da', ground: '#947e68', hemi: 1.42,
    fog: '#cfc6b8', fogNear: 14, fogFar: 52, skyTop: '#7b87a3', skyHor: '#d4cab9',
    sat: 0.95, vig: 0.15, lift: 0.02, ext: 14
  }),
  s3: LT({
    az: 82, el: 46, sun: '#dce4f7', sunI: 1.28, sky: '#969fb8', ground: '#3d394d', hemi: 1.22,
    fog: '#23283d', fogNear: 11, fogFar: 46, skyTop: '#1e2236', skyHor: '#2d324c',
    sat: 0.94, vig: 0.20, lift: 0.055, ext: 14
  }),
  s4: LT({
    az: 84, el: 50, sun: '#bfe0ff', sunI: 1.26, sky: '#82a3c9', ground: '#30425c', hemi: 1.20,
    fog: '#1e2c42', fogNear: 10, fogFar: 44, skyTop: '#1a263b', skyHor: '#283b59',
    sat: 0.94, vig: 0.20, lift: 0.055, ext: 14
  }),
  s5: LT({
    az: 74, el: 46, sun: '#ffe4b5', sunI: 1.38, sky: '#9da5b8', ground: '#3e5242', hemi: 1.24,
    fog: '#262d3d', fogNear: 12, fogFar: 52, skyTop: '#1f2536', skyHor: '#333b4f',
    sat: 0.94, vig: 0.20, lift: 0.055, ext: 16
  }),
  s6: LT({
    az: 86, el: 48, sun: '#dce6ff', sunI: 1.28, sky: '#939ec2', ground: '#393752', hemi: 1.22,
    fog: '#20223a', fogNear: 11, fogFar: 46, skyTop: '#1b1d33', skyHor: '#2b2e4d',
    sat: 0.94, vig: 0.20, lift: 0.055, ext: 14
  })
});

// ============================================================================
// BUILD SCENE 1: DARK ROOM — THICK LEAGUE TABLE, RED SIREN, "MAN UNITED" PLATE, 1974 CALENDAR
// Wide 28m walls so 16:9 widescreen never exposes edges!
// ============================================================================
function buildScene1(x) {
  const g = G(x);
  bx(g, 28, 0.2, 16, TM(P.marble(10), 10, 6, { color: '#2e3650' }), 0, -0.1, 0);
  bx(g, 28, 6.0, 0.3, TM(P.plaster(8, 220), 8, 2, { color: '#252e48' }), 0, 3.0, -2.45);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#20283f' }), -12.5, 3.0, 0);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#20283f' }), 12.5, 3.0, 0);
  rbx(g, 25, 0.10, 0.08, '#384364', 0, 0.86, -2.28, 0.02);
  // Subtle framed wall panels out to the sides so 16:9 looks architecturally rich
  for (const wx of [-4.4, -2.6, 4.0, 6.0]) {
    rbx(g, 1.35, 1.75, 0.05, '#2b3552', wx, 1.85, -2.30, 0.02);
  }

  // 1) Thick 3D League Table Cabinet at x = 0.22, y = 1.54, z = -2.10
  const tbl = new THREE.Group();
  tbl.position.set(0.22, 1.54, -2.10);
  g.add(tbl);
  cshad(g, 0.22, 0, -2.02, 2.2, 0.65, 0.40);
  rbx(tbl, 2.02, 1.72, 0.24, '#2f3b5c', 0, 0, -0.04, 0.05);
  rbx(tbl, 1.86, 1.56, 0.08, '#1a2136', 0, 0, 0.07, 0.03);

  const tableTex = cv(1024, 860, (c) => {
    c.fillStyle = '#182036'; c.fillRect(0, 0, 1024, 860);
    c.fillStyle = '#283457'; c.fillRect(24, 22, 976, 86);
    c.fillStyle = '#ffd93b'; c.font = '900 42px DejaVu Sans'; c.textAlign = 'left';
    c.fillText('BOTTOM 5  •  WHAT IF', 48, 79);
    c.fillStyle = '#b9c6e4'; c.textAlign = 'right'; c.font = '800 34px DejaVu Sans';
    c.fillText('PL   PTS', 964, 78);

    const rows = [
      ['16', 'EVERTON', '38', '39', false],
      ['17', 'WOLVES', '38', '37', false],
      ['18', '', '38', '34', true],
      ['19', 'BURNLEY', '38', '29', true],
      ['20', 'SHEFFIELD', '38', '23', true],
    ];
    rows.forEach(([pos, club, pl, pts, rel], idx) => {
      const ry = 138 + idx * 134 + (idx >= 2 ? 22 : 0);
      if (idx === 2) {
        c.strokeStyle = '#ff4f5e'; c.lineWidth = 7; c.setLineDash([22, 14]);
        c.beginPath(); c.moveTo(34, ry - 18); c.lineTo(990, ry - 18); c.stroke();
        c.setLineDash([]);
      }
      c.fillStyle = idx === 2 ? '#2c192a' : (rel ? '#231d32' : '#212b46');
      c.beginPath(); c.roundRect(34, ry, 956, 112, 14); c.fill();
      c.strokeStyle = idx === 2 ? '#e0485a' : '#36446b'; c.lineWidth = 4; c.stroke();

      c.fillStyle = rel ? '#ff7b88' : '#dce6ff';
      c.font = '900 48px DejaVu Sans'; c.textAlign = 'left';
      c.fillText(pos, 62, ry + 74);
      if (club) {
        c.fillStyle = '#eef3ff'; c.fillText(club, 172, ry + 74);
      }
      c.fillStyle = '#b9c6e4'; c.textAlign = 'right'; c.font = '800 44px DejaVu Sans';
      c.fillText(pl, 825, ry + 73);
      c.fillStyle = rel ? '#ffd93b' : '#ffffff'; c.font = '900 48px DejaVu Sans';
      c.fillText(pts, 956, ry + 74);
    });
  });
  add(new THREE.PlaneGeometry(1.78, 1.48), BASIC(tableTex), 0, 0, 0.115, tbl, { cast: false });

  // Detachable 3D "MAN UNITED" Nameplate Block + Crack Overlay
  const muPlate = new THREE.Group();
  tbl.add(muPlate);
  rbx(muPlate, 0.96, 0.185, 0.085, '#b81d2c', 0, 0, 0, 0.024);
  const muCleanTex = cv(640, 120, (c) => {
    c.fillStyle = '#c8102e'; c.fillRect(0, 0, 640, 120);
    c.strokeStyle = '#ffd93b'; c.lineWidth = 8; c.strokeRect(6, 6, 628, 108);
    c.fillStyle = '#ffffff'; c.font = '900 66px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MAN UNITED', 320, 62);
  });
  const muCrackTex = cv(640, 120, (c) => {
    c.fillStyle = '#a51026'; c.fillRect(0, 0, 640, 120);
    c.strokeStyle = '#e6b84c'; c.lineWidth = 8; c.strokeRect(6, 6, 628, 108);
    c.fillStyle = '#f8f9fc'; c.font = '900 66px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MAN UNITED', 320, 62);
    c.strokeStyle = '#160b16'; c.lineWidth = 10;
    c.beginPath(); c.moveTo(278, 0); c.lineTo(308, 38); c.lineTo(284, 70); c.lineTo(326, 98); c.lineTo(312, 120); c.stroke();
    c.strokeStyle = '#ffd93b'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(284, 0); c.lineTo(313, 38); c.lineTo(289, 70); c.lineTo(331, 98); c.stroke();
  });
  const muCleanMesh = add(new THREE.PlaneGeometry(0.91, 0.168), BASIC(muCleanTex), 0, 0, 0.046, muPlate, { cast: false });
  const muCrackMesh = add(new THREE.PlaneGeometry(0.91, 0.168), BASIC(muCrackTex), 0, 0, 0.047, muPlate, { cast: false });

  // 2) Red Siren Light mounted above-left of table at (-0.92, 2.38, -2.14) — clearly visible in 9:16 & 16:9
  const sirenGrp = new THREE.Group();
  sirenGrp.position.set(-0.92, 2.38, -2.14);
  g.add(sirenGrp);
  rbx(sirenGrp, 0.26, 0.26, 0.16, '#39435e', 0, 0, -0.04, 0.03);
  cy(sirenGrp, 0.11, 0.13, 0.10, '#495473', 0, 0.02, 0.06, 16);
  const sirenDome = add(new THREE.CylinderGeometry(0.09, 0.105, 0.17, 16), new THREE.MeshBasicMaterial({ color: '#ff3b4e', fog: false }), 0, 0.08, 0.14, sirenGrp, { cast: false });
  sirenDome.rotation.x = Math.PI / 2;
  const sirenRot = new THREE.Group();
  sirenRot.position.set(0, 0.08, 0.15);
  sirenGrp.add(sirenRot);
  for (const s of [-1, 1]) {
    const cone = add(new THREE.ConeGeometry(0.30, 1.05, 14, 1, true), new THREE.MeshBasicMaterial({
      color: '#ff4254', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false
    }), s * 0.52, 0, 0, sirenRot, { cast: false });
    cone.rotation.z = s * Math.PI / 2;
    cone.userData.ndSkip = true;
  }
  const sirenL = new THREE.PointLight('#ff4054', 1.5, 5.5, 1.6);
  sirenL.position.set(-0.90, 2.36, -1.70);
  g.add(sirenL);

  // 3) 1974 Tear-Off Wall Calendar at (2.05, 1.52, -2.14)
  const cal = new THREE.Group();
  cal.position.set(2.05, 1.52, -2.14);
  g.add(cal);
  rbx(cal, 1.12, 1.34, 0.10, '#3d3345', 0, 0, -0.02, 0.03);
  rbx(cal, 1.00, 1.18, 0.09, '#e6decb', 0, -0.03, 0.04, 0.02);
  for (const rx of [-0.32, 0.32]) cy(cal, 0.026, 0.026, 0.14, '#c4cad8', rx, 0.59, 0.06, 10);
  const calTex = cv(560, 660, (c) => {
    c.fillStyle = '#f2ead9'; c.fillRect(0, 0, 560, 660);
    c.fillStyle = '#b82030'; c.fillRect(0, 0, 560, 152);
    c.fillStyle = '#ffffff'; c.font = '900 54px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('MAY 1974', 280, 100);
    c.fillStyle = '#241726'; c.font = '900 162px DejaVu Sans';
    c.fillText('1974', 280, 355);
    c.strokeStyle = '#c5baa6'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(56, 420); c.lineTo(504, 420); c.stroke();
    c.fillStyle = '#8f2432'; c.font = '900 40px DejaVu Sans';
    c.fillText('LAST RELEGATION', 280, 492);
    c.fillStyle = '#3c4663'; c.font = '800 36px DejaVu Sans';
    c.fillText('DIV 1  →  DIV 2', 280, 566);
  });
  add(new THREE.PlaneGeometry(0.96, 1.14), BASIC(calTex), 0, -0.03, 0.088, cal, { cast: false });

  const fanShad = cshad(g, -0.50, 0, -0.80, 0.72, 0.52, 0.44);
  const shadowRig = makeShadowRig(THREE, g);

  return { g, muPlate, muCleanMesh, muCrackMesh, sirenRot, sirenL, fanShad, shadowRig };
}

// ============================================================================
// BUILD SCENE 2: BRIGHT PARTY ROOM — 3 RIVAL FANS IN FULL 2.5D IK, BOTTLE, PHONE, EMPTY JAR, CONFETTI
// ============================================================================
function buildScene2(x) {
  const g = G(x);
  bx(g, 28, 0.2, 16, TM(P.planks(6), 10, 6, { color: '#9c8b7a' }), 0, -0.1, 0);
  bx(g, 28, 6.0, 0.3, TM(P.plaster(8, 225), 8, 2, { color: '#dbd2c3' }), 0, 3.0, -2.45);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 225), 4, 2, { color: '#cfc6b6' }), -12.5, 3.0, 0);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 225), 4, 2, { color: '#cfc6b6' }), 12.5, 3.0, 0);
  rbx(g, 25, 0.14, 0.08, '#9e7d5d', 0, 0.92, -2.28, 0.02);

  // Festive bunting across wide wall
  for (let i = -14; i <= 14; i++) {
    const col = ['#d68c45', '#5899b8', '#d45b66', '#cfa846'][(i + 16) % 4];
    const flag = add(new THREE.ConeGeometry(0.14, 0.28, 3), C(col), i * 0.46, 2.74 - Math.abs(i % 3) * 0.03, -2.22, g, { cast: false });
    flag.rotation.z = Math.PI;
  }
  warmPool(g, -1.55, 2.5, -0.55, 0.01, 2.2, '#ffe8ba', 0.55, 0.20);
  warmPool(g, 1.55, 2.5, -0.55, 0.01, 2.2, '#ffe8ba', 0.55, 0.20);

  // 3 Team Nameplates mounted cleanly on the wall behind each fan (so full 2.5D IK legs & shoes show!)
  const teams = [
    [-1.58, 'LIVERPOOL', '#9e192b'],
    [0.00, 'MAN CITY', '#4a8ec2'],
    [1.58, 'ARSENAL', '#c41e26'],
  ];
  const fanShads = [];
  const shadowRigs = [];
  teams.forEach(([px, name, bg]) => {
    rbx(g, 0.96, 0.30, 0.09, '#2b2436', px, 1.98, -2.22, 0.025);
    const tTex = cv(540, 160, (c) => {
      c.fillStyle = bg; c.fillRect(0, 0, 540, 160);
      c.strokeStyle = '#f4e7c8'; c.lineWidth = 10; c.strokeRect(7, 7, 526, 146);
      c.fillStyle = '#ffffff'; c.font = '900 62px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(name, 270, 82);
    });
    add(new THREE.PlaneGeometry(0.90, 0.25), BASIC(tTex), px, 1.98, -2.17, g, { cast: false });
    fanShads.push(cshad(g, px, 0, -0.58, 0.68, 0.50, 0.38));
    shadowRigs.push(makeShadowRig(THREE, g));
  });

  // Sleek side cocktail pedestal next to Arsenal fan (at x = 1.12, z = -0.46) where last coin lands!
  cshad(g, 1.12, 0, -0.46, 0.62, 0.60, 0.38);
  cy(g, 0.24, 0.26, 0.05, '#b58d63', 1.12, 0.76, -0.46, 22);
  cy(g, 0.045, 0.055, 0.74, '#5a4638', 1.12, 0.37, -0.46, 14);
  cy(g, 0.19, 0.21, 0.04, '#5a4638', 1.12, 0.02, -0.46, 18);

  // Prop 1: Champagne Bottle held to Liverpool fan's right-front side (clear of torso!)
  const bottleGrp = new THREE.Group();
  bottleGrp.position.set(-1.24, 1.06, -0.44);
  bottleGrp.rotation.z = -0.22;
  g.add(bottleGrp);
  cy(bottleGrp, 0.068, 0.072, 0.28, '#23593a', 0, 0, 0, 16);
  cy(bottleGrp, 0.030, 0.064, 0.15, '#23593a', 0, 0.20, 0, 16);
  cy(bottleGrp, 0.033, 0.034, 0.08, '#e0b84c', 0, 0.29, 0, 14);
  rbx(bottleGrp, 0.10, 0.11, 0.145, '#f6eed8', 0, 0.01, 0.01, 0.02);

  const cork = cy(g, 0.026, 0.030, 0.065, '#c7965c', -1.14, 1.42, -0.44, 12);
  const foamBalls = Array.from({ length: 10 }, (_, idx) =>
    add(new THREE.SphereGeometry(0.032 + (idx % 3) * 0.011, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff9eb', fog: false }), -1.16, 1.40, -0.44, g, { cast: false })
  );

  // Prop 2: Smartphone held to Man City fan's right side (x = 0.36, y = 1.16, z = -0.45)
  const memePhone = new THREE.Group();
  memePhone.position.set(0.36, 1.16, -0.45);
  memePhone.rotation.set(-0.04, -0.14, -0.06);
  g.add(memePhone);
  rbx(memePhone, 0.32, 0.56, 0.045, '#23283b', 0, 0, 0, 0.024);
  const memeTex = cv(320, 560, (c) => {
    c.fillStyle = '#f2f5fc'; c.fillRect(0, 0, 320, 560);
    c.fillStyle = '#3b66b8'; c.fillRect(0, 0, 320, 74);
    c.fillStyle = '#ffffff'; c.font = '900 32px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('MEME FEED', 160, 49);
    [
      ['#ffe066', '#241726', '18TH PLACE?!'],
      ['#ff7a7a', '#ffffff', 'HAHAHA!'],
      ['#7ce0b8', '#1d2436', 'CHAMPIONSHIP!'],
    ].forEach(([bg, fg, txt], idx) => {
      const cy0 = 96 + idx * 148;
      c.fillStyle = bg; c.beginPath(); c.roundRect(18, cy0, 284, 128, 18); c.fill();
      c.strokeStyle = '#241726'; c.lineWidth = 6; c.stroke();
      c.fillStyle = fg; c.font = '900 31px DejaVu Sans'; c.fillText(txt, 160, cy0 + 76);
    });
  });
  add(new THREE.PlaneGeometry(0.27, 0.49), BASIC(memeTex), 0, 0, 0.026, memePhone, { cast: false });

  // Prop 3: Upside-down Empty "EASY POINTS" Jar held by Arsenal fan over side pedestal (x = 1.14, y = 1.18, z = -0.46)
  const jarGrp = new THREE.Group();
  jarGrp.position.set(1.14, 1.18, -0.46);
  g.add(jarGrp);
  const glassMat = new THREE.MeshToonMaterial({ color: '#d8eefc', transparent: true, opacity: 0.50 });
  const jarBody = add(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 18), glassMat, 0, 0, 0, jarGrp);
  jarBody.userData.ol = 1;
  cy(jarGrp, 0.118, 0.118, 0.05, '#6b778f', 0, -0.185, 0, 16);
  const jarLblTex = cv(360, 140, (c) => {
    c.fillStyle = '#fff5d6'; c.fillRect(0, 0, 360, 140);
    c.strokeStyle = '#241726'; c.lineWidth = 8; c.strokeRect(5, 5, 350, 130);
    c.fillStyle = '#b81d2a'; c.font = '900 42px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('EASY', 180, 58);
    c.fillText('POINTS', 180, 112);
  });
  add(new THREE.PlaneGeometry(0.22, 0.12), BASIC(jarLblTex), 0, 0.02, 0.142, jarGrp, { cast: false });

  const lastCoin = new THREE.Group();
  g.add(lastCoin);
  const coinCyl = cy(lastCoin, 0.048, 0.048, 0.018, '#ffd43b', 0, 0, 0, 16);
  coinCyl.rotation.x = Math.PI / 2;

  // Prop 4: Confetti across party room
  const rng = P.rng(77);
  const confCols = ['#ffd93b', '#ff6e7a', '#64c7ff', '#7be096', '#f5a642'];
  const confetti = Array.from({ length: 64 }, (_, idx) => {
    const m = add(
      new THREE.PlaneGeometry(0.065, 0.038),
      new THREE.MeshBasicMaterial({ color: confCols[idx % confCols.length], side: THREE.DoubleSide, fog: false }),
      (rng() - 0.5) * 7.6, 0.5 + rng() * 2.6, -1.7 + rng() * 2.2, g, { cast: false }
    );
    return { m, x0: m.position.x, y0: m.position.y, z0: m.position.z, sp: 0.45 + rng() * 0.55, ph: rng() * 6.28 };
  });

  return { g, bottleGrp, cork, foamBalls, memePhone, jarGrp, lastCoin, confetti, fanShads, shadowRigs };
}

// ============================================================================
// BUILD SCENE 3: COLD RED VAULT ROOM — OPEN SAFE, MONEY COUNTER, PLUNGING CHART, ROOF MODEL, BUCKET, STAMP
// ============================================================================
function buildScene3(x) {
  const g = G(x);
  bx(g, 28, 0.2, 16, TM(P.marble(10), 10, 6, { color: '#2b3248' }), 0, -0.1, 0);
  bx(g, 28, 6.0, 0.3, TM(P.plaster(8, 220), 8, 2, { color: '#242b40' }), 0, 3.0, -2.45);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#20263a' }), -12.5, 3.0, 0);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#20263a' }), 12.5, 3.0, 0);
  rbx(g, 25, 0.10, 0.08, '#37405c', 0, 0.86, -2.28, 0.02);

  const redVaultL = new THREE.PointLight('#ff4a5e', 1.40, 7.5, 1.5);
  redVaultL.position.set(-0.5, 2.75, -1.2);
  g.add(redVaultL);

  // 1) Open Heavy Steel Vault Safe at (-1.78, 1.24, -2.02)
  const safe = new THREE.Group();
  safe.position.set(-1.78, 1.24, -2.02);
  g.add(safe);
  cshad(g, -1.78, 0, -1.95, 1.5, 0.85, 0.42);
  rbx(safe, 1.20, 2.12, 0.60, '#414c66', 0, 0, 0, 0.05);
  rbx(safe, 0.96, 1.84, 0.44, '#1a2032', 0, 0, 0.10, 0.03);
  for (const sy of [-0.42, 0.22]) rbx(safe, 0.92, 0.05, 0.40, '#343e57', 0, sy, 0.10, 0.01);
  const sDoor = new THREE.Group();
  sDoor.position.set(0.56, 0, 0.28);
  sDoor.rotation.y = 0.95;
  safe.add(sDoor);
  rbx(sDoor, 1.00, 1.86, 0.15, '#53607d', -0.49, 0, 0, 0.04);
  add(new THREE.TorusGeometry(0.17, 0.026, 10, 24), C('#d6ae54'), -0.50, 0.04, 0.095, sDoor);
  for (let a = 0; a < 3; a++) {
    const spk = cy(sDoor, 0.017, 0.017, 0.32, '#d6ae54', -0.50, 0.04, 0.095, 8);
    spk.rotation.z = (a * Math.PI) / 3;
  }

  // 2) Plunging Financial Line Chart Board at (-0.18, 1.48, -1.94)
  const chart = new THREE.Group();
  chart.position.set(-0.18, 1.48, -1.94);
  g.add(chart);
  rbx(chart, 1.78, 1.18, 0.10, '#2c3652', 0, 0, 0, 0.03);
  const chartTex = cv(920, 600, (c) => {
    c.fillStyle = '#182034'; c.fillRect(0, 0, 920, 600);
    c.strokeStyle = 'rgba(155,178,224,0.18)'; c.lineWidth = 3;
    for (let gx = 90; gx < 880; gx += 130) { c.beginPath(); c.moveTo(gx, 95); c.lineTo(gx, 545); c.stroke(); }
    for (let gy = 120; gy < 555; gy += 105) { c.beginPath(); c.moveTo(70, gy); c.lineTo(870, gy); c.stroke(); }
    c.fillStyle = '#dce6ff'; c.font = '900 36px DejaVu Sans'; c.textAlign = 'left';
    c.fillText('TV & SPONSOR REVENUE', 64, 64);
    c.fillStyle = '#ff6b7a'; c.textAlign = 'right';
    c.fillText('-£100M+', 864, 64);
  });
  add(new THREE.PlaneGeometry(1.66, 1.06), BASIC(chartTex), 0, 0, 0.055, chart, { cast: false });
  const chartCurve = new THREE.CatmullRomCurve3([
    V(-0.70, 0.31, 0.08), V(-0.40, 0.28, 0.08), V(-0.10, 0.03, 0.08), V(0.22, -0.22, 0.08), V(0.58, -0.40, 0.08)
  ]);
  add(new THREE.TubeGeometry(chartCurve, 32, 0.030, 10, false), new THREE.MeshBasicMaterial({ color: '#ff475a', fog: false }), 0, 0, 0, chart, { cast: false });
  const chartArrow = add(new THREE.ConeGeometry(0.08, 0.17, 12), new THREE.MeshBasicMaterial({ color: '#ffd93b', fog: false }), 0.61, -0.42, 0.08, chart, { cast: false });
  chartArrow.rotation.z = -2.05;

  // 3) Left Desk + Money Counter Machine
  cshad(g, -0.78, 0, -0.92, 1.15, 0.72, 0.38);
  rbx(g, 0.90, 0.72, 0.54, '#38425c', -0.78, 0.36, -0.92, 0.03);
  const counterGrp = new THREE.Group();
  counterGrp.position.set(-0.78, 0.83, -0.90);
  g.add(counterGrp);
  rbx(counterGrp, 0.35, 0.21, 0.26, '#cfd6e6', 0, 0, 0, 0.03);
  const cntLedTex = cv(240, 90, (c) => {
    c.fillStyle = '#131a28'; c.fillRect(0, 0, 240, 90);
    c.fillStyle = '#ff5969'; c.font = '900 52px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('£ LOW', 120, 63);
  });
  add(new THREE.PlaneGeometry(0.20, 0.072), BASIC(cntLedTex), 0, 0.03, 0.135, counterGrp, { cast: false });
  const counterRoller = cy(counterGrp, 0.036, 0.036, 0.20, '#6a9c78', 0, 0.11, -0.02, 12);
  counterRoller.rotation.z = Math.PI / 2;

  // 4) Right Side: Desk for Stamp + Roof Model positioned LOWER (y = 1.84) so it NEVER touches top HUD banner!
  cshad(g, 1.00, 0, -0.58, 0.95, 0.68, 0.38);
  rbx(g, 0.78, 0.72, 0.52, '#3b445e', 1.00, 0.36, -0.58, 0.03);

  const folderTex = cv(420, 300, (c) => {
    c.fillStyle = '#efe5ce'; c.fillRect(0, 0, 420, 300);
    c.strokeStyle = '#8c7d65'; c.lineWidth = 6; c.strokeRect(8, 8, 404, 284);
    c.fillStyle = '#241726'; c.font = '900 38px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('ROOF REPAIR', 210, 74);
  });
  const folderM = add(new THREE.PlaneGeometry(0.42, 0.30), BASIC(folderTex), 1.00, 0.726, -0.54, g, { cast: false });
  folderM.rotation.x = -Math.PI / 2;

  const stampedTex = cv(360, 130, (c) => {
    c.strokeStyle = '#c91e2e'; c.lineWidth = 12; c.strokeRect(10, 10, 340, 110);
    c.fillStyle = '#c91e2e'; c.font = '900 44px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('NEXT SEASON', 180, 82);
  });
  const stampedMark = add(new THREE.PlaneGeometry(0.35, 0.13), BASIC(stampedTex), 1.00, 0.730, -0.50, g, { cast: false });
  stampedMark.rotation.x = -Math.PI / 2;
  stampedMark.rotation.z = -0.08;

  const stampGrp = new THREE.Group();
  stampGrp.position.set(1.00, 0.90, -0.50);
  g.add(stampGrp);
  rbx(stampGrp, 0.22, 0.055, 0.11, '#30364a', 0, 0, 0, 0.015);
  cy(stampGrp, 0.030, 0.038, 0.12, '#8f2430', 0, 0.085, 0, 14);
  add(new THREE.SphereGeometry(0.048, 12, 10), C('#a82938'), 0, 0.16, 0, stampGrp);

  // Miniature Leaking Stadium Roof Model at (1.36, 1.80, -0.62) — well below top HUD banner!
  const roofMod = new THREE.Group();
  roofMod.position.set(1.36, 1.80, -0.62);
  g.add(roofMod);
  rbx(g, 0.10, 0.10, 1.85, '#47526e', 1.36, 1.88, -1.52, 0.02);
  rbx(roofMod, 0.68, 0.09, 0.50, '#c8102e', 0, -0.02, 0, 0.02);
  rbx(roofMod, 0.74, 0.045, 0.54, '#dce3f0', 0, 0.045, 0.02, 0.015);
  for (const tx of [-0.28, 0, 0.28]) rbx(roofMod, 0.035, 0.12, 0.50, '#eef2fa', tx, 0.11, 0, 0.01);
  const roofLbl = cv(380, 90, (c) => {
    c.fillStyle = '#23293d'; c.fillRect(0, 0, 380, 90);
    c.fillStyle = '#ffd93b'; c.font = '900 38px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('LEAKING ROOF', 190, 58);
  });
  add(new THREE.PlaneGeometry(0.50, 0.115), BASIC(roofLbl), 0, -0.02, 0.26, roofMod, { cast: false });

  // Blue Bucket held by Accountant's IK hands at (1.36, 0.94, -0.58)
  const bucketGrp = new THREE.Group();
  bucketGrp.position.set(1.36, 0.94, -0.58);
  g.add(bucketGrp);
  cy(bucketGrp, 0.15, 0.115, 0.26, '#4a7eb8', 0, 0, 0, 18);
  cy(bucketGrp, 0.138, 0.138, 0.02, '#8ed4ff', 0, 0.115, 0, 16);
  const handle = add(new THREE.TorusGeometry(0.145, 0.012, 8, 20, Math.PI), C('#cfd6e6'), 0, 0.12, 0, bucketGrp);
  handle.rotation.z = -0.18;

  const drops = [0, 1, 2].map(() =>
    add(new THREE.SphereGeometry(0.030, 10, 8), new THREE.MeshBasicMaterial({ color: '#9ee4ff', fog: false }), 1.36, 1.70, -0.58, g, { cast: false })
  );

  const accShad = cshad(g, 1.72, 0, -0.66, 0.68, 0.50, 0.40);
  const shadowRig = makeShadowRig(THREE, g);

  return { g, counterRoller, stampGrp, stampedMark, bucketGrp, drops, accShad, shadowRig };
}

// ============================================================================
// BUILD SCENE 4: DARK TEAL DRESSING ROOM — SHATTERING GLASS SIGN, DEBT & PAY CUT BLOCKS, 4 SHADOW PLAYERS
// ============================================================================
function buildScene4(x) {
  const g = G(x);
  bx(g, 28, 0.2, 16, TM(P.marble(10), 10, 6, { color: '#273850' }), 0, -0.1, 0);
  bx(g, 28, 6.0, 0.3, TM(P.plaster(8, 220), 8, 2, { color: '#1f2f45' }), 0, 3.0, -3.10);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#1b293d' }), -12.5, 3.0, 0);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#1b293d' }), 12.5, 3.0, 0);

  // Dark exit corridor doorway on right-back (x = 1.65, z = -2.96)
  rbx(g, 2.30, 3.40, 0.26, '#2c3e59', 1.65, 1.70, -2.96, 0.03);
  add(new THREE.PlaneGeometry(1.96, 3.15), new THREE.MeshBasicMaterial({ color: '#111826', fog: false }), 1.65, 1.58, -2.81, g, { cast: false });

  // Plain dark-teal lockers across wide back wall (ZERO squad numbers or crests)
  for (let i = -8; i <= 8; i++) {
    const lx = i * 0.90;
    if (lx > 0.35 && lx < 2.95) continue; // leave exit doorway open!
    rbx(g, 0.82, 2.62, 0.44, '#2b3e59', lx, 1.31, -2.82, 0.025);
    rbx(g, 0.70, 1.62, 0.07, '#22324a', lx, 1.55, -2.58, 0.015);
  }

  // Bench + 4 Kit Bags in foreground-right
  cshad(g, 1.35, 0, -0.30, 3.2, 0.68, 0.38);
  rbx(g, 2.95, 0.08, 0.42, '#6e5846', 1.35, 0.40, -0.30, 0.02);
  for (const bx0 of [0.05, 1.35, 2.65]) rbx(g, 0.08, 0.38, 0.36, '#374863', bx0, 0.19, -0.30, 0.015);
  [0.24, 0.96, 1.68, 2.40].forEach((kx, idx) => {
    cshad(g, kx, 0, 0.12, 0.58, 0.40, 0.34);
    rbx(g, 0.44, 0.24, 0.26, ['#2a344d', '#333d57', '#273147', '#353f59'][idx], kx, 0.12, 0.12, 0.05);
    rbx(g, 0.24, 0.04, 0.09, '#b81d2c', kx, 0.25, 0.12, 0.015);
  });

  const blueL = new THREE.PointLight('#74c2ff', 1.50, 9.0, 1.5);
  blueL.position.set(0.2, 3.3, 0.3);
  g.add(blueL);
  sunBeam(g, -1.35, 2.35, -1.05, 1.6, 3.6, 0.16, 0, 0, '#8ad0ff', 0.10);

  // 1) Glass Sign "LOVED THIS CLUB SINCE I WAS A KID" at (-1.35, 1.42, -1.10) — sized cleanly to fit 9:16!
  const signBase = new THREE.Group();
  signBase.position.set(-1.35, 1.42, -1.10);
  g.add(signBase);
  for (const sx of [-0.74, 0.74]) cy(signBase, 0.032, 0.038, 1.82, '#4c607d', sx, -0.51, 0, 12);
  rbx(signBase, 1.56, 0.075, 0.09, '#4c607d', 0, 0.39, 0, 0.02);
  rbx(signBase, 1.56, 0.075, 0.09, '#4c607d', 0, -0.39, 0, 0.02);

  const glassTex = cv(920, 420, (c) => {
    const gr = c.createLinearGradient(0, 0, 920, 420);
    gr.addColorStop(0, 'rgba(155, 220, 255, 0.36)');
    gr.addColorStop(0.5, 'rgba(215, 244, 255, 0.48)');
    gr.addColorStop(1, 'rgba(130, 198, 245, 0.34)');
    c.fillStyle = gr; c.fillRect(0, 0, 920, 420);
    c.strokeStyle = '#bce8ff'; c.lineWidth = 10; c.strokeRect(10, 10, 900, 400);
    c.lineWidth = 14; c.strokeStyle = '#1b2438'; c.textAlign = 'center';
    c.font = '900 68px DejaVu Sans';
    c.strokeText('"LOVED THIS CLUB', 460, 174);
    c.fillStyle = '#ffffff'; c.fillText('"LOVED THIS CLUB', 460, 174);
    c.strokeText('SINCE I WAS A KID"', 460, 284);
    c.fillStyle = '#ffd93b'; c.fillText('SINCE I WAS A KID"', 460, 284);
  });
  const glassIntact = add(new THREE.PlaneGeometry(1.44, 0.72), new THREE.MeshBasicMaterial({
    map: P.tex(glassTex), transparent: true, fog: false
  }), 0, 0, 0, signBase, { cast: false });

  const rng = P.rng(404);
  const shards = Array.from({ length: 20 }, (_, idx) => {
    const col = idx % 3 === 0 ? '#d8f3ff' : '#9ad8fa';
    const m = add(new THREE.ConeGeometry(0.095 + rng() * 0.07, 0.16 + rng() * 0.09, 3), new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0.86, fog: false
    }), 0, 0, 0, signBase, { cast: false });
    return {
      m,
      x0: -0.58 + (idx % 5) * 0.29,
      y0: -0.22 + Math.floor(idx / 5) * 0.16,
      vx: (rng() - 0.5) * 1.5,
      vy: 0.35 + rng() * 0.85,
      vz: 0.35 + rng() * 1.0,
      rx: (rng() - 0.5) * 8,
      rz: (rng() - 0.5) * 8
    };
  });

  // 2) Two Compact Heavy Blocks ("DEBT" & "PAY CUT") sized so BOTH stay 100% unclipped inside 9:16!
  const mkHeavyBlock = (txt, bg) => {
    const b = new THREE.Group();
    g.add(b);
    rbx(b, 0.56, 0.34, 0.30, bg, 0, 0, 0, 0.03);
    const t = cv(480, 280, (c) => {
      c.fillStyle = bg; c.fillRect(0, 0, 480, 280);
      c.strokeStyle = '#ffd93b'; c.lineWidth = 12; c.strokeRect(10, 10, 460, 260);
      c.fillStyle = '#ffffff'; c.font = '900 84px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, 240, 144);
    });
    add(new THREE.PlaneGeometry(0.51, 0.29), BASIC(t), 0, 0, 0.155, b, { cast: false });
    return b;
  };
  const debtBlock = mkHeavyBlock('DEBT', '#8f1e2c');
  const payCutBlock = mkHeavyBlock('PAY CUT', '#38435e');

  const playerShads = [0, 1, 2, 3].map((i) => cshad(g, 0.25 + i * 0.72, 0, -0.82, 0.64, 0.48, 0.36));
  const shadowRigs = [0, 1, 2, 3].map(() => makeShadowRig(THREE, g));

  return { g, glassIntact, shards, debtBlock, payCutBlock, playerShads, shadowRigs };
}

// ============================================================================
// BUILD SCENE 5: RAINY PITCH AMBER FLOODLIGHTS — TORN UMBRELLA, 46-GAME BLOCK, TACTICAL BOARD & RED STAMP
// ============================================================================
function buildScene5(x) {
  const g = G(x);
  for (let i = -9; i < 9; i++) {
    bx(g, 32, 0.2, 1.6, TM(P.grass(6), 12, 1, { color: i % 2 ? '#314f3d' : '#395c47' }), 1.5, -0.1, i * 1.6);
  }
  bx(g, 28, 0.02, 0.07, new THREE.MeshBasicMaterial({ color: '#d8e0eb' }), 1.5, 0.006, 0.65, { cast: false });
  rbx(g, 30, 1.10, 0.40, '#2a334a', 1.5, 0.55, -5.8, 0.05);
  rbx(g, 30, 3.80, 0.50, '#232a3d', 1.5, 2.70, -7.2, 0.05);

  // Murky Amber-Yellow Floodlight Towers
  for (const fx of [-3.2, 0.8, 4.6, 8.2]) {
    cy(g, 0.14, 0.20, 6.2, '#495266', fx, 3.1, -6.2, 12);
    rbx(g, 1.55, 0.86, 0.28, '#32394a', fx, 6.2, -6.0, 0.04);
    for (let lx = -0.52; lx <= 0.52; lx += 0.34) {
      for (let ly = -0.20; ly <= 0.20; ly += 0.40) {
        add(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd57a', fog: false }), fx + lx, 6.2 + ly, -5.82, g, { cast: false });
      }
    }
    sunBeam(g, fx * 0.72, 3.2, -2.5, 2.4, 6.4, 0.28, 0, 0, '#f0be62', 0.11);
  }

  // 1) Torn Umbrella held directly over Raincoat United Fan (-0.28, 1.06, -0.46) — zero overlap on 46 GAMES!
  const umbGrp = new THREE.Group();
  umbGrp.position.set(-0.28, 1.06, -0.46);
  g.add(umbGrp);
  cy(umbGrp, 0.016, 0.016, 0.90, '#cfd6e3', 0, 0.45, 0, 10);
  const uCanopy = new THREE.Group();
  uCanopy.position.set(-0.06, 0.88, -0.05);
  uCanopy.rotation.x = -0.20;
  uCanopy.rotation.z = 0.16;
  umbGrp.add(uCanopy);
  for (let s = 0; s < 8; s++) {
    if (s === 1) continue; // torn missing wedge!
    const seg = add(
      new THREE.ConeGeometry(0.49, 0.22, 1, 1, true, (s * Math.PI) / 4, Math.PI / 4 - (s === 2 ? 0.16 : 0.01)),
      new THREE.MeshToonMaterial({ color: s % 2 ? '#293247' : '#354059', side: THREE.DoubleSide }),
      0, 0, 0, uCanopy
    );
    seg.userData.ol = 1;
  }
  const bentRib = cy(uCanopy, 0.009, 0.009, 0.54, '#cfd6e4', 0.20, -0.04, 0.18, 8);
  bentRib.rotation.set(0.95, 0.2, -0.65);

  // 2) 46-Game Fixture Monolith Block on pedestal at (0.58, 0, -1.02) — fits 100% unclipped in 9:16 & above subtitles!
  const fixPed = new THREE.Group();
  fixPed.position.set(0.58, 0, -1.02);
  fixPed.rotation.y = -0.14;
  g.add(fixPed);
  cshad(g, 0.58, 0, -1.02, 1.35, 0.78, 0.42);
  rbx(fixPed, 1.12, 0.56, 0.42, '#283044', 0, 0.28, 0, 0.03);
  rbx(fixPed, 1.04, 1.56, 0.34, '#343e54', 0, 1.34, 0, 0.04);
  const fixTex = cv(640, 960, (c) => {
    c.fillStyle = '#1f2638'; c.fillRect(0, 0, 640, 960);
    c.fillStyle = '#c8102e'; c.fillRect(20, 20, 600, 152);
    c.fillStyle = '#ffffff'; c.font = '900 78px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('46 GAMES', 320, 108);
    c.fillStyle = '#ffd93b'; c.font = '800 29px DejaVu Sans';
    c.fillText('RAIN • TUE NIGHTS • GRIND', 320, 154);
    let n = 1;
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 6; col++) {
        if (n > 46) break;
        const bx0 = 28 + col * 98, by0 = 196 + r * 92;
        c.fillStyle = n % 5 === 0 ? '#3a2434' : '#2a344d';
        c.beginPath(); c.roundRect(bx0, by0, 86, 78, 9); c.fill();
        c.strokeStyle = '#4e5d80'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#dce6ff'; c.font = '900 32px DejaVu Sans';
        c.fillText(String(n), bx0 + 43, by0 + 50);
        n++;
      }
    }
  });
  add(new THREE.PlaneGeometry(0.95, 1.44), BASIC(fixTex), 0, 1.34, 0.175, fixPed, { cast: false });

  // 3) Touchline Tactical Board & High-Contrast Red Stamp at (4.40, 0, -0.85) for Scene 5B ("Leeds needed...")
  const tacArea = new THREE.Group();
  tacArea.position.set(4.40, 0, -0.85);
  g.add(tacArea);
  cshad(tacArea, 0, 0, 0, 1.55, 1.05, 0.42);
  for (const lx of [-0.56, 0.56]) {
    for (const lz of [-0.32, 0.32]) cy(tacArea, 0.035, 0.035, 0.96, '#444e63', lx, 0.48, lz, 10);
  }
  const boardTilt = new THREE.Group();
  boardTilt.position.set(0, 1.04, 0);
  boardTilt.rotation.x = 0.55; // tilted cleanly toward camera
  tacArea.add(boardTilt);
  rbx(boardTilt, 1.36, 0.08, 0.98, '#3a4359', 0, 0, 0, 0.03);
  const tacTex = cv(880, 620, (c) => {
    c.fillStyle = '#ddd7c8'; c.fillRect(0, 0, 880, 620);
    c.strokeStyle = '#2c364d'; c.lineWidth = 10; c.strokeRect(16, 16, 848, 588);
    c.strokeStyle = '#8b97ad'; c.lineWidth = 4;
    c.strokeRect(52, 110, 776, 456);
    c.beginPath(); c.moveTo(440, 110); c.lineTo(440, 566); c.stroke();
    c.beginPath(); c.arc(440, 338, 76, 0, 7); c.stroke();
    c.fillStyle = '#241726'; c.font = '900 40px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('BOUNCE STRAIGHT BACK?', 440, 76);
    c.fillStyle = '#4e5b75'; c.font = '800 30px DejaVu Sans';
    for (let y = 0; y < 4; y++) {
      for (let k = 0; k < 4; k++) {
        const yr = y * 4 + k + 1;
        c.fillText(`Y${yr}`, 145 + k * 195, 185 + y * 104);
      }
    }
  });
  const tacPlane = add(new THREE.PlaneGeometry(1.26, 0.88), BASIC(tacTex), 0, 0.045, 0, boardTilt, { cast: false });
  tacPlane.rotation.x = -Math.PI / 2;

  // High-Contrast Compact Red Stamp Seal (0.64m wide, soft warm cream paper so 0% white clip!)
  const redSealTex = cv(560, 250, (c) => {
    c.fillStyle = '#e8dfd6'; c.fillRect(8, 8, 544, 234);
    c.strokeStyle = '#b81530'; c.lineWidth = 16; c.strokeRect(14, 14, 532, 222);
    c.strokeStyle = '#b81530'; c.lineWidth = 5; c.strokeRect(28, 28, 504, 194);
    c.fillStyle = '#a81028'; c.font = '900 72px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('16 YEARS', 280, 118);
    c.fillStyle = '#241726'; c.font = '900 38px DejaVu Sans';
    c.fillText('LEEDS  (2004–2020)', 280, 184);
  });
  const redSeal = add(new THREE.PlaneGeometry(0.64, 0.285), BASIC(redSealTex), 0.0, 0.050, 0.02, boardTilt, { cast: false });
  redSeal.rotation.x = -Math.PI / 2;
  redSeal.rotation.z = -0.05;

  const redStamp = new THREE.Group();
  boardTilt.add(redStamp);
  rbx(redStamp, 0.40, 0.085, 0.22, '#424b63', 0, 0.045, 0, 0.02);
  cy(redStamp, 0.052, 0.066, 0.20, '#363f54', 0, 0.18, 0, 16);
  add(new THREE.SphereGeometry(0.085, 14, 12), C('#b81d30'), 0, 0.31, 0, redStamp);

  // 4) Visual-only 3D Rain Streaks (NO rain sound!)
  const rng = P.rng(505);
  const rainMat = new THREE.MeshBasicMaterial({ color: '#d8e6ff', transparent: true, opacity: 0.36, fog: false });
  const rainDrops = Array.from({ length: 150 }, () => {
    const m = add(new THREE.PlaneGeometry(0.014, 0.28), rainMat, -4.0 + rng() * 11.5, rng() * 3.8, -3.0 + rng() * 4.2, g, { cast: false });
    m.rotation.z = 0.12;
    return { m, x0: m.position.x, y0: m.position.y, sp: 4.8 + rng() * 2.2 };
  });

  const fanShad = cshad(g, -0.40, 0, -0.54, 0.68, 0.50, 0.40);
  const shadowRig = makeShadowRig(THREE, g);

  return { g, umbGrp, redStamp, redSeal, rainDrops, fanShad, shadowRig };
}

// ============================================================================
// BUILD SCENE 6: DARK ROOM SPLIT BY RED-WHITE LIGHTNING — DOORS "BACK IN 1" & "NEXT LEEDS"
// ============================================================================
function buildScene6(x) {
  const g = G(x);
  bx(g, 28, 0.2, 16, TM(P.marble(10), 10, 6, { color: '#2b2d47' }), 0, -0.1, 0);
  bx(g, 14, 6.0, 0.3, TM(P.plaster(8, 220), 4, 2, { color: '#2c2640' }), -7.0, 3.0, -2.45);
  bx(g, 14, 6.0, 0.3, TM(P.plaster(8, 220), 4, 2, { color: '#212942' }), 7.0, 3.0, -2.45);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#1e2138' }), -12.5, 3.0, 0);
  bx(g, 0.3, 6.0, 16, TM(P.plaster(8, 220), 4, 2, { color: '#1e2138' }), 12.5, 3.0, 0);

  // Doors spaced at x = ±0.72 so BOTH "BACK IN 1" and "NEXT LEEDS" fit 100% inside 9:16 AND 16:9!
  const mkDoor = (dx, title, sub, frameCol, panelCol, badgeBg, arrowUp) => {
    const d = new THREE.Group();
    d.position.set(dx, 0, -2.20);
    g.add(d);
    cshad(g, dx, 0, -2.12, 1.15, 0.58, 0.40);
    rbx(d, 0.98, 2.36, 0.15, frameCol, 0, 1.18, 0, 0.03);
    rbx(d, 0.82, 2.18, 0.10, panelCol, 0, 1.12, 0.055, 0.025);
    add(new THREE.SphereGeometry(0.048, 12, 10), C('#ffd93b'), arrowUp ? 0.28 : -0.28, 1.06, 0.12, d);

    // Overhead Door Header Sign ("BACK IN 1" / "NEXT LEEDS")
    rbx(d, 0.98, 0.32, 0.11, '#231d30', 0, 2.52, 0.05, 0.024);
    const hTex = cv(580, 170, (c) => {
      c.fillStyle = badgeBg; c.fillRect(0, 0, 580, 170);
      c.strokeStyle = '#ffd93b'; c.lineWidth = 10; c.strokeRect(8, 8, 564, 154);
      c.fillStyle = '#ffffff'; c.font = '900 66px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(title, 290, 88);
    });
    add(new THREE.PlaneGeometry(0.92, 0.27), BASIC(hTex), 0, 2.52, 0.11, d, { cast: false });

    const dTex = cv(400, 560, (c) => {
      c.fillStyle = panelCol; c.fillRect(0, 0, 400, 560);
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 8; c.strokeRect(20, 20, 360, 520);
      c.fillStyle = arrowUp ? '#ffd93b' : '#ff6b7a';
      c.beginPath();
      if (arrowUp) {
        c.moveTo(200, 90); c.lineTo(300, 215); c.lineTo(238, 215); c.lineTo(238, 345);
        c.lineTo(162, 345); c.lineTo(162, 215); c.lineTo(100, 215);
      } else {
        c.moveTo(200, 350); c.lineTo(300, 225); c.lineTo(238, 225); c.lineTo(238, 95);
        c.lineTo(162, 95); c.lineTo(162, 225); c.lineTo(100, 225);
      }
      c.closePath(); c.fill();
      c.fillStyle = '#eef3ff'; c.font = '900 42px DejaVu Sans'; c.textAlign = 'center';
      c.fillText(sub, 200, 452);
    });
    add(new THREE.PlaneGeometry(0.70, 1.02), BASIC(dTex), 0, 1.38, 0.11, d, { cast: false });
    return d;
  };

  mkDoor(-0.72, 'BACK IN 1', 'BOUNCE UP', '#705838', '#3c344d', '#b82030', true);
  mkDoor(0.72, 'NEXT LEEDS', '16 YRS DOWN', '#384663', '#273147', '#2a395c', false);

  // Red & White 3D Lightning Rift on wall (forking gracefully above the fan's head so it frames him instead of poking into his head!)
  const boltGrp = new THREE.Group();
  g.add(boltGrp);
  const boltL = new THREE.PointLight('#ff4f62', 1.65, 6.5, 1.5);
  boltL.position.set(0, 2.05, -1.45);
  g.add(boltL);

  const whiteCore = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const redGlow = new THREE.MeshBasicMaterial({
    color: '#ff2e44', transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
  let lastSeed = -1;
  function updateSplitBolt(seed) {
    if (seed === lastSeed) return;
    lastSeed = seed;
    while (boltGrp.children.length) { const m = boltGrp.children.pop(); m.geometry.dispose(); }
    const r = P.rng(seed * 73 + 19);
    const mk = (pA, pB, segs, amp, rad, mat) => {
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, sp = Math.sin(u * Math.PI);
        pts.push(V(
          pA[0] + (pB[0] - pA[0]) * u + (r() - 0.5) * amp * sp,
          pA[1] + (pB[1] - pA[1]) * u,
          pA[2] + (pB[2] - pA[2]) * u + (r() - 0.5) * amp * 0.30 * sp
        ));
      }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs * 3, rad, 7, false), mat);
      m.userData.ndSkip = true; m.renderOrder = 5; m.castShadow = false;
      boltGrp.add(m);
    };
    // Upper trunk down to y = 2.05, then forks left & right between the doors and down to floor gap
    mk([0, 3.65, -2.02], [0, 2.05, -2.02], 7, 0.18, 0.022, whiteCore);
    mk([0, 3.65, -2.02], [0, 2.05, -2.02], 7, 0.20, 0.056, redGlow);
    mk([0, 2.05, -2.02], [-0.16, 0.02, -2.02], 8, 0.14, 0.016, whiteCore);
    mk([0, 2.05, -2.02], [0.16, 0.02, -2.02], 8, 0.14, 0.042, redGlow);
    mk([0, 2.35, -2.00], [-0.55, 2.95, -2.00], 5, 0.12, 0.014, redGlow);
    mk([0, 2.35, -2.00], [0.55, 2.95, -2.00], 5, 0.12, 0.014, redGlow);
  }

  const fanShad = cshad(g, 0, 0, -0.36, 0.70, 0.52, 0.42);
  const shadowRig = makeShadowRig(THREE, g);

  return { g, boltL, updateSplitBolt, fanShad, shadowRig };
}

const S1 = buildScene1(SET.s1);
const S2 = buildScene2(SET.s2);
const S3 = buildScene3(SET.s3);
const S4 = buildScene4(SET.s4);
const S5 = buildScene5(SET.s5);
const S6 = buildScene6(SET.s6);

// ============================================================================
// PRE-BAKED 240Hz SPRING PHYSICS FOR 2.5D PUPPETS (Time-based, 30fps exact)
// ============================================================================
function bakeSpringTrack(t0, t1, fn, freq = 3.6, zeta = 0.72) {
  const nSub = Math.max(2, Math.ceil((t1 - t0) * SIM_HZ) + 1);
  const raw = [];
  for (let s = 0; s < nSub; s++) raw.push(fn(t0 + s / SIM_HZ));
  const sim = springSim(raw, freq, zeta, SIM_HZ);
  return (absT) => {
    const idx = Math.max(0, Math.min(sim.out.length - 1, Math.round((absT - t0) * SIM_HZ)));
    return sim.out[idx];
  };
}

// Scene 1 Fan springs (0.0 - 13.1s): jolt on 2.18s crack, turn toward 1974 calendar at 7.2s
const S1_SP = {
  posX: bakeSpringTrack(0, 13.2, (t) => (t >= 1.85 ? -1.02 : -0.50), 2.8, 0.76),
  hipDy: bakeSpringTrack(0, 13.2, (t) => (t >= 2.16 && t < 2.42 ? -0.055 : 0) + Math.sin(t * 2.4) * 0.006, 4.2, 0.55),
  lean: bakeSpringTrack(0, 13.2, (t) => (t >= 2.16 ? 0.11 : 0.05), 3.4, 0.65),
  yaw: bakeSpringTrack(0, 13.2, (t) => (t >= 7.25 ? 0.72 : 0.48), 2.8, 0.75),
  hyaw: bakeSpringTrack(0, 13.2, (t) => (t >= 7.10 ? 0.88 : 0.58), 3.8, 0.68),
  handLift: bakeSpringTrack(0, 13.2, (t) => 1.0, 3.5, 0.62),
};

// Scene 2 Fans springs (13.0 - 20.5s): bounce, cork pop jolt, Arsenal fan happy -> sad jar shake
const S2_SP = {
  livBounce: bakeSpringTrack(13.0, 20.5, (t) => (t >= 13.46 && t < 13.70 ? 0.045 : 0) + Math.abs(Math.sin(t * 5.2)) * 0.024, 4.6, 0.58),
  mciBounce: bakeSpringTrack(13.0, 20.5, (t) => Math.abs(Math.sin(t * 4.8 + 1.1)) * 0.022, 4.4, 0.62),
  arsSad: bakeSpringTrack(13.0, 20.5, (t) => (t >= 18.28 ? 1.0 : 0.0), 3.6, 0.68),
  arsHyaw: bakeSpringTrack(13.0, 20.5, (t) => (t >= 18.20 ? -0.46 : -0.18), 3.8, 0.68),
};

// Scene 3 Accountant springs (20.3 - 28.8s): flinch on water drips & 27.72s stamp thud
const S3_SP = {
  hipDy: bakeSpringTrack(20.3, 28.8, (t) => (t >= 27.70 && t < 27.92 ? -0.032 : 0) + Math.sin(t * 2.1) * 0.004, 4.4, 0.58),
  hyaw: bakeSpringTrack(20.3, 28.8, (t) => (t >= 27.60 ? -0.58 : -0.34), 3.6, 0.70),
};

// Scene 4 4 Shadow Players springs (28.6 - 39.1s): lift phone -> 180-deg turn -> walk into dark exit
const S4_TRIGS = [34.25, 35.05, 35.85, 36.65];
const S4_SP = S4_TRIGS.map((trig, idx) => ({
  phoneU: bakeSpringTrack(28.6, 39.1, (t) => (t >= trig ? 1.0 : 0.0), 3.8, 0.68),
  yaw: bakeSpringTrack(28.6, 39.1, (t) => (t >= trig + 0.52 ? Math.PI - (idx - 1.5) * 0.08 : 0.0), 2.4, 0.76),
  hyaw: bakeSpringTrack(28.6, 39.1, (t) => (t >= trig + 0.36 ? Math.PI - (idx - 1.5) * 0.08 : (t >= trig ? -0.22 : 0.0)), 3.2, 0.72),
}));

// Scene 5A Raincoat Fan springs (39.0 - 46.9s)
const S5_SP = {
  hipDy: bakeSpringTrack(39.0, 47.0, (t) => Math.sin(t * 2.0) * 0.005, 3.2, 0.72),
  hyaw: bakeSpringTrack(39.0, 47.0, (t) => (t >= 41.2 ? 0.52 : 0.24), 2.8, 0.74),
};

// Scene 6 Split-Door Fan springs (50.2 - 54.4s): look left ("straight back up") -> look right ("or the next Leeds?")
const S6_SP = {
  yaw: bakeSpringTrack(50.2, 54.5, (t) => (t < 51.95 ? 0.0 : t < 53.05 ? -0.22 : 0.22), 3.0, 0.72),
  hyaw: bakeSpringTrack(50.2, 54.5, (t) => (t < 51.90 ? 0.0 : t < 53.00 ? -0.54 : 0.54), 4.2, 0.66),
  leftArmU: bakeSpringTrack(50.2, 54.5, (t) => (t >= 51.95 && t < 53.05 ? 1.0 : 0.0), 3.6, 0.66),
  rightArmU: bakeSpringTrack(50.2, 54.5, (t) => (t >= 53.05 ? 1.0 : 0.0), 3.6, 0.66),
  hipDy: bakeSpringTrack(50.2, 54.5, (t) => Math.sin(t * 2.8) * 0.006, 3.6, 0.70),
};

// ============================================================================
// 2.5D IK PUPPET BUILDER (Standing / Walking / Custom Hand Targets in 3D World)
// ============================================================================
function buildStandingPuppet({
  cfg, posX, posZ, yaw, hyaw, hipDy = 0, lean = 0.04,
  handL, handR, walkPhase = 0, walkAmp = 0, face, alpha = 1, lightPos
}) {
  const S = cfg.scale;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  const strideBob = walkAmp > 0 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.026 * walkAmp : 0;
  const hip = V(posX, cfg.hipStandY * S + hipDy + strideBob, posZ);
  const up = V(0, 1, 0).multiplyScalar(Math.cos(lean)).addScaledVector(fw, Math.sin(lean));
  const chest = hip.clone().addScaledVector(up, cfg.torsoLen * S);
  const head = chest.clone().addScaledVector(up, cfg.neckToHead * S);

  const legs = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const hJoint = hip.clone().addScaledVector(sd, k * 0.088 * S);
    const ph = walkPhase * Math.PI * 2 + (s ? Math.PI : 0);
    const stepFw = walkAmp > 0 ? Math.sin(ph) * 0.16 * S * walkAmp : 0;
    const stepLift = walkAmp > 0 ? Math.max(0, -Math.cos(ph)) * 0.065 * S * walkAmp : 0;
    const foot = V(posX, 0.042 * S + stepLift, posZ)
      .addScaledVector(sd, k * 0.098 * S)
      .addScaledVector(fw, stepFw);
    const [knee, end] = ik(hJoint, foot, cfg.l1 * S, cfg.l2 * S, fw);
    legs.push([hJoint, knee, end]);
  }

  const arms = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.164 * S).add(V(0, -0.026 * S, 0));
    const defaultHand = hip.clone()
      .addScaledVector(sd, k * 0.195 * S)
      .add(V(0, 0.03 * S, 0))
      .addScaledVector(fw, walkAmp > 0 ? Math.sin(walkPhase * Math.PI * 2 + (s ? 0 : Math.PI)) * 0.10 * S * walkAmp : 0.04 * S);
    const target = (s === 0 ? handL : handR) || defaultHand;
    const pole = sd.clone().multiplyScalar(k * 0.85).add(V(0, -0.30, 0)).addScaledVector(fw, -0.22);
    const [elPt, hdPt] = ik(sh, target, cfg.a1 * S, cfg.a2 * S, pole);
    arms.push([sh, elPt, hdPt]);
  }

  return {
    cfg, hip, chest, head, yaw, hyaw, fw, sd, legs, arms,
    stretch: Math.max(-0.04, Math.min(0.05, hipDy * 0.45)),
    face: face || { mouth: 'line', eye: 1 },
    alpha,
    lightPos
  };
}

function periodicBlink(t, period = 3.4, offset = 0.7, extraTimes = []) {
  for (const et of extraTimes) {
    if (Math.abs(t - et) < 0.045) return 1; // 1-frame blink hiding expression swap!
  }
  const ph = (t + offset) % period;
  return ph < 0.11 ? Math.sin((ph / 0.11) * Math.PI) : 0;
}

// Active puppets list populated every frame inside state() and rendered in 2D over WebGL by window.drawPuppets
let activePuppets = [];

// ============================================================================
// FRAME STATE CHOREOGRAPHY
// ============================================================================
function state(i, k) {
  const FX = getFX(), absT = FX / FPS;
  activePuppets = [];

  // -------------------- SCENE 1 (0.00 - 13.06s): DARK ROOM, TABLE ROW 18 -> 1974 CALENDAR --------------------
  if (i === 0) {
    const ox = SET.s1;
    S1.sirenRot.rotation.y = absT * 6.2;
    S1.sirenL.intensity = 1.10 + 0.60 * Math.max(0, Math.sin(absT * 7.5));

    // "MAN UNITED" nameplate cracks at t = 2.16s and drops heavily into Row 18 by t = 2.36s
    const dropU = ez(cl((absT - 2.16) / 0.22, 0, 1));
    const cracked = absT >= 2.16;
    S1.muCleanMesh.visible = !cracked;
    S1.muCrackMesh.visible = cracked;
    const tremble = (!cracked && absT > 1.25) ? Math.sin(absT * 46) * 0.007 : 0;
    S1.muPlate.position.set(-0.11 + tremble, mix(0.22, -0.022, dropU), 0.13);
    S1.muPlate.rotation.z = mix(0, -0.030, dropU);

    // 2.5D United Fan standing front-left (-0.50 -> recoils to -0.84 on crack), both IK hands holding sides of his head!
    const fxPos = S1_SP.posX(absT);
    const yaw = S1_SP.yaw(absT);
    const hyaw = S1_SP.hyaw(absT);
    const lift = S1_SP.handLift(absT);
    const hipDy = S1_SP.hipDy(absT);
    const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const headApprox = V(ox + fxPos, (0.585 + 0.37 + 0.305) * 0.96 + hipDy, -0.80);
    const handL = headApprox.clone().addScaledVector(sd, -0.20).add(V(0, mix(-0.18, 0.01, lift), 0.08));
    const handR = headApprox.clone().addScaledVector(sd, 0.20).add(V(0, mix(-0.18, 0.01, lift), 0.08));
    S1.fanShad.position.set(fxPos, 0.008, -0.80);

    const J = buildStandingPuppet({
      cfg: CFG_FAN_UTD,
      posX: ox + fxPos, posZ: -0.80,
      yaw, hyaw, hipDy, lean: S1_SP.lean(absT),
      handL, handR,
      face: {
        wide: true, mouth: 'surprise', brow: 0.7, ang: -0.5,
        lookX: absT >= 7.1 ? 0.55 : 0.35, lookY: -0.15,
        sweat: true,
        blink: periodicBlink(absT, 3.3, 0.5, [2.16, 7.12])
      },
      lightPos: V(ox - 0.90, 2.36, -1.50)
    });
    updateShadowRig(THREE, S1.shadowRig, J);
    activePuppets.push(J);

    // Catmull-Rom: wide frame (fan + table 100% visible) -> sharp push into Row 18 -> smooth pan to 1974 calendar
    viewPath('s1', [
      [0.00, [-0.12, 1.38, 3.35, -0.10, 1.36, -1.55]],
      [0.24, [0.22, 1.48, 1.72, 0.22, 1.50, -2.08]],
      [0.54, [0.22, 1.50, 1.52, 0.22, 1.51, -2.08]],
      [0.76, [1.95, 1.50, 1.36, 2.04, 1.51, -2.14]],
      [1.00, [2.04, 1.50, 1.18, 2.05, 1.51, -2.14]]
    ], k, 44, 5.0);

    // Single 1-beat light shake on nameplate thud & crack (t = 2.18s)
    if (Math.abs(absT - 2.20) < 0.08) shake(0.018);
  }

  // -------------------- SCENE 2 (13.06 - 20.40s): PARTY ROOM — 3 RIVAL FANS -> EMPTY EASY POINTS JAR --------------------
  else if (i === 1) {
    const ox = SET.s2;
    S2.confetti.forEach((c) => {
      const dy = ((absT * c.sp + c.ph) % 2.7);
      c.m.position.set(c.x0 + Math.sin(absT * 2.1 + c.ph) * 0.10, 2.95 - dy, c.z0);
      c.m.rotation.set(absT * 2.4 + c.ph, absT * 1.8, c.ph);
    });

    // Cork pops at t = 13.48s
    const popT = Math.max(0, absT - 13.48);
    S2.cork.position.set(-1.14 + Math.min(0.45, popT * 0.35), 1.42 + popT * 1.35 - 1.4 * popT * popT, -0.44);
    S2.cork.visible = popT < 1.35;
    S2.foamBalls.forEach((fb, idx) => {
      const u = cl((absT - 13.48 - idx * 0.03) / 0.85, 0, 1);
      fb.visible = absT >= 13.48 && u < 1;
      const ang = (idx - 4.5) * 0.16;
      fb.position.set(-1.16 + Math.sin(ang) * u * 0.40, 1.40 + Math.sin(u * Math.PI) * 0.35, -0.44 + (idx % 3 - 1) * 0.05);
    });

    // Fan 1: Liverpool Fan (-1.58) gripping champagne bottle at (-1.24, 1.06, -0.44) & raising left fist
    const livB = S2_SP.livBounce(absT);
    S2.bottleGrp.position.y = 1.06 + livB * 0.6;
    const jLiv = buildStandingPuppet({
      cfg: CFG_FAN_LIV,
      posX: ox - 1.58, posZ: -0.58,
      yaw: 0.18, hyaw: 0.12, hipDy: livB, lean: -0.03,
      handL: V(ox - 1.86, 1.36 + livB, -0.48),
      handR: V(ox - 1.27, 1.08 + livB * 0.6, -0.44),
      face: { happyArc: true, mouth: 'cheer', brow: 0.5, blink: periodicBlink(absT, 3.5, 0.3) },
      lightPos: V(ox - 1.0, 2.5, 1.2)
    });

    // Fan 2: Man City Fan (0.00) holding meme phone at (0.36, 1.16, -0.45)
    const mciB = S2_SP.mciBounce(absT);
    S2.memePhone.position.y = 1.16 + mciB * 0.7;
    const jMci = buildStandingPuppet({
      cfg: CFG_FAN_MCI,
      posX: ox + 0.00, posZ: -0.58,
      yaw: -0.08, hyaw: -0.05, hipDy: mciB, lean: 0.02,
      handL: V(ox - 0.22, 0.78 + mciB, -0.52),
      handR: V(ox + 0.31, 1.13 + mciB * 0.7, -0.45),
      face: { happyArc: false, mouth: 'smile', brow: 0.4, lookX: 0.25, blink: periodicBlink(absT, 3.2, 1.4) },
      lightPos: V(ox + 0.2, 2.5, 1.2)
    });

    // Fan 3: Arsenal Fan (1.58) cheering -> shaking upside-down "EASY POINTS" jar over pedestal (1.14, 1.18, -0.46)
    const sadU = S2_SP.arsSad(absT);
    const sadPhase = absT >= 18.28;
    const jarShake = sadPhase ? Math.sin(absT * 24) * 0.040 : 0;
    S2.jarGrp.position.set(1.14 + jarShake * 0.4, 1.14 + Math.abs(jarShake) * 0.4, -0.46);
    S2.jarGrp.rotation.z = 0.16 + jarShake * 1.5;

    // Last gold coin drops out at t = 18.96s onto cocktail pedestal top (y = 0.80)
    if (absT < 18.96) {
      S2.lastCoin.visible = true;
      S2.lastCoin.position.set(1.14 + jarShake * 0.3, 1.02, -0.46);
    } else {
      const ct = absT - 18.96;
      const dropY = ct < 0.22 ? mix(1.00, 0.80, (ct / 0.22) ** 2)
        : ct < 0.38 ? 0.80 + Math.sin(((ct - 0.22) / 0.16) * Math.PI) * 0.07
          : 0.80;
      S2.lastCoin.visible = true;
      S2.lastCoin.position.set(1.12 + Math.min(0.05, ct * 0.09), dropY, -0.45);
      S2.lastCoin.rotation.z = ct * 8.0;
    }

    const jArs = buildStandingPuppet({
      cfg: CFG_FAN_ARS,
      posX: ox + 1.58, posZ: -0.58,
      yaw: -0.24, hyaw: S2_SP.arsHyaw(absT), hipDy: (1 - sadU) * Math.abs(Math.sin(absT * 5.0)) * 0.02,
      lean: mix(-0.02, 0.08, sadU),
      handL: V(ox + 1.22 + jarShake * 0.4, 1.14 + Math.abs(jarShake) * 0.4, -0.46),
      handR: sadPhase ? V(ox + 1.78, 0.78, -0.52) : V(ox + 1.84, 1.38, -0.48),
      face: sadPhase
        ? { mouth: 'frown', curve: -0.62, brow: 0.25, ang: -0.55, lookX: -0.38, lookY: 0.22, blink: periodicBlink(absT, 3.6, 0.9, [18.28]) }
        : { happyArc: true, mouth: 'cheer', brow: 0.45, blink: periodicBlink(absT, 3.6, 0.9, [18.28]) },
      lightPos: V(ox + 1.2, 2.5, 1.2)
    });

    const list = [jLiv, jMci, jArs];
    list.forEach((J, idx) => updateShadowRig(THREE, S2.shadowRigs[idx], J));
    activePuppets.push(...list);

    // Whip-pan across Fan 1 -> Fan 2 -> stops cleanly framing BOTH Fan 3 AND the "EASY POINTS" jar!
    viewPath('s2', [
      [0.00, [-1.48, 1.28, 2.55, -1.48, 1.14, -0.58]],
      [0.25, [-1.32, 1.28, 2.55, -1.32, 1.14, -0.58]],
      [0.48, [0.10, 1.28, 2.55, 0.10, 1.14, -0.58]],
      [0.72, [1.44, 1.24, 2.52, 1.44, 1.10, -0.55]],
      [1.00, [1.42, 1.22, 2.38, 1.42, 1.08, -0.54]]
    ], k, 44, 5.0);
  }

  // -------------------- SCENE 3 (20.40 - 28.72s): VAULT ROOM — PLUNGING CHART -> LEAKING ROOF & BUCKET --------------------
  else if (i === 2) {
    const ox = SET.s3;
    // Money counter roller slows down to a stop by t = 24.3s
    const cntSpeed = cl(1 - (absT - 20.5) / 3.7, 0, 1);
    S3.counterRoller.rotation.x += cntSpeed * 0.45;

    // Sparse water droplets dripping from roof model (y = 1.72) into bucket (y = 1.04)
    S3.drops.forEach((d, idx) => {
      const cyc = ((absT * 0.90 + idx * 0.34) % 1);
      d.position.set(1.36 + (idx - 1) * 0.02, mix(1.72, 1.04, cyc * cyc), -0.58);
      d.scale.set(0.85, 1.35, 0.85);
    });
    const hipDy = S3_SP.hipDy(absT);
    S3.bucketGrp.position.y = 0.94 + hipDy * 0.5;

    // Rubber stamp slams down at t = 27.72s ("Maybe next season.") — NO continuous shake
    const stU = absT < 27.58 ? 0 : absT < 27.74 ? ez((absT - 27.58) / 0.16) : Math.max(0.22, 1 - (absT - 27.74) * 1.4);
    S3.stampGrp.position.y = mix(0.98, 0.75, stU);
    S3.stampedMark.visible = absT >= 27.73;

    // Accountant in suit at (1.72, -0.66) holding blue bucket handle at (1.36, 1.06, -0.58) — 100% inside frame!
    const J = buildStandingPuppet({
      cfg: CFG_ACCOUNTANT,
      posX: ox + 1.72, posZ: -0.66,
      yaw: -0.32, hyaw: S3_SP.hyaw(absT), hipDy, lean: 0.06,
      handL: V(ox + 1.45, 1.06 + hipDy * 0.5, -0.58),
      handR: V(ox + 1.88, 0.76 + hipDy, -0.62),
      face: {
        mouth: 'frown', curve: -0.58, brow: 0.2, ang: -0.5,
        lookX: -0.35, lookY: absT < 27.5 ? -0.25 : 0.25,
        sweat: true,
        blink: periodicBlink(absT, 3.5, 0.6, [27.72])
      },
      lightPos: V(ox + 1.3, 2.5, 1.1)
    });
    updateShadowRig(THREE, S3.shadowRig, J);
    activePuppets.push(J);

    // Track down plunging chart -> smooth pan right framing Stamp + Roof Model + Drips + Bucket + Full Accountant!
    viewPath('s3', [
      [0.00, [-0.32, 1.44, 2.32, -0.26, 1.38, -1.94]],
      [0.46, [-0.14, 1.30, 2.22, -0.14, 1.26, -1.90]],
      [0.66, [0.12, 1.28, 2.25, 0.16, 1.22, -1.80]],
      [0.84, [1.42, 1.28, 2.62, 1.42, 1.20, -0.60]],
      [1.00, [1.42, 1.26, 2.48, 1.42, 1.18, -0.60]]
    ], k, 44, 5.0);
  }

  // -------------------- SCENE 4 (28.72 - 39.02s): DRESSING ROOM — GLASS SHATTERS -> 4 SHADOW PLAYERS LEAVE --------------------
  else if (i === 3) {
    const ox = SET.s4;
    // Glass sign is 100% readable 28.72 -> 31.42s; DEBT slams at 31.65s; PAY CUT slams & shatters glass at 32.75s!
    const dU = ez(cl((absT - 31.42) / 0.23, 0, 1));
    const pU = ez(cl((absT - 32.52) / 0.23, 0, 1));
    S4.debtBlock.visible = absT >= 31.38;
    S4.payCutBlock.visible = absT >= 32.48;
    S4.debtBlock.position.set(mix(-2.30, -1.62, dU), mix(1.82, 1.52, dU), mix(-0.35, -0.94, dU));
    S4.debtBlock.rotation.z = mix(0.24, -0.07, dU);
    S4.payCutBlock.position.set(mix(-0.40, -1.06, pU), mix(1.86, 1.32, pU), mix(-0.35, -0.94, pU));
    S4.payCutBlock.rotation.z = mix(-0.22, 0.06, pU);

    const broken = absT >= 32.75;
    S4.glassIntact.visible = !broken;
    const bt = Math.max(0, absT - 32.75);
    S4.shards.forEach((sh) => {
      sh.m.visible = broken && bt < 3.6;
      if (sh.m.visible) {
        const py = Math.max(-1.34, sh.y0 + sh.vy * bt - 1.9 * bt * bt);
        sh.m.position.set(sh.x0 + sh.vx * bt, py, sh.vz * bt * 0.55);
        sh.m.rotation.set(bt * sh.rx, bt * 2.0, bt * sh.rz);
      }
    });

    // 4 Shadow-Styled 2.5D Players (plain red shirts, no numbers, zero real likeness):
    // One by one hold glowing phone to right ear, turn 180 deg in 3D, and walk into the dark exit corridor!
    const baseXs = [0.24, 0.96, 1.68, 2.40];
    const players = [];
    CFG_SIL_PLAYERS.forEach((cfg, idx) => {
      const trig = S4_TRIGS[idx];
      const sp = S4_SP[idx];
      const phoneU = sp.phoneU(absT);
      const walkU = sm(trig + 0.65, trig + 2.85, absT);
      const isWalking = absT > trig + 0.60 && absT < trig + 2.90;
      const px = mix(baseXs[idx], 1.65 + (idx - 1.5) * 0.22, walkU);
      const pz = mix(-0.82, -2.68, walkU);
      const yaw = sp.yaw(absT);
      const hyaw = sp.hyaw(absT);
      const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
      const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

      const earPos = V(ox + px, (0.585 + 0.37 + 0.28) * cfg.scale, pz)
        .addScaledVector(sd, 0.21 * cfg.scale)
        .addScaledVector(fw, 0.04);
      const restHand = V(ox + px, 0.60 * cfg.scale, pz).addScaledVector(sd, 0.20 * cfg.scale);
      const handR = restHand.clone().lerp(earPos, phoneU);

      S4.playerShads[idx].position.set(px, 0.008, pz);
      const J = buildStandingPuppet({
        cfg,
        posX: ox + px, posZ: pz,
        yaw, hyaw,
        lean: 0.05 * walkU,
        handR,
        walkPhase: isWalking ? (absT - trig) * 1.65 : 0,
        walkAmp: isWalking ? Math.sin(cl((absT - trig - 0.60) / 2.30) * Math.PI) : 0,
        alpha: mix(1.0, 0.16, walkU),
        hasPhoneAtEar: phoneU > 0.55,
        lightPos: V(ox + 0.2, 3.2, 0.4)
      });
      updateShadowRig(THREE, S4.shadowRigs[idx], J);
      players.push(J);
    });
    // Sort far-to-near so overlapping walkers layer naturally in 3D depth!
    players.sort((a, b) => a.hip.z - b.hip.z);
    activePuppets.push(...players);

    // Sharp push into shattering glass sign (stays wide enough so DEBT & PAY CUT never clip!) -> smooth pan along 4 players
    viewPath('s4', [
      [0.00, [-1.35, 1.40, 2.75, -1.35, 1.40, -1.10]],
      [0.24, [-1.35, 1.40, 2.35, -1.35, 1.40, -1.10]],
      [0.52, [-1.34, 1.40, 1.96, -1.34, 1.40, -1.05]],
      [0.78, [1.28, 1.32, 2.92, 1.32, 1.16, -1.35]],
      [1.00, [1.46, 1.30, 2.68, 1.56, 1.16, -1.85]]
    ], k, 44, 5.0);

    // Single 1-beat light shake ONLY when the blocks shatter the glass at t = 32.75s
    if (Math.abs(absT - 32.77) < 0.08) shake(0.022);
  }

  // -------------------- SCENE 5A (39.02 - 46.86s): RAINY PITCH — RAINCOAT FAN, TORN UMBRELLA & 46-GAME BLOCK --------------------
  else if (i === 4) {
    const ox = SET.s5;
    S5.rainDrops.forEach((r) => {
      const y = 3.8 - ((absT * r.sp + r.y0) % 3.8);
      r.m.position.y = y;
      r.m.position.x = r.x0 - (3.8 - y) * 0.12;
    });
    const hipDy = S5_SP.hipDy(absT);
    const swayZ = Math.sin(absT * 1.9) * 0.022;
    S5.umbGrp.position.set(-0.28, 1.06 + hipDy, -0.46);
    S5.umbGrp.rotation.z = swayZ;

    // Raincoat United Fan standing at (-0.40, -0.54) gripping torn umbrella handle at (-0.28, 1.08, -0.46)
    const J = buildStandingPuppet({
      cfg: CFG_FAN_RAIN,
      posX: ox - 0.40, posZ: -0.54,
      yaw: 0.22, hyaw: S5_SP.hyaw(absT), hipDy, lean: 0.04,
      handL: V(ox - 0.55, 0.64 + hipDy, -0.50),
      handR: V(ox - 0.28, 1.08 + hipDy, -0.46),
      face: {
        mouth: 'frown', curve: -0.55, brow: 0.2, ang: -0.5,
        lookX: 0.32, lookY: -0.05,
        blink: periodicBlink(absT, 3.4, 0.8, [41.2])
      },
      lightPos: V(ox + 0.8, 4.5, 0.8)
    });
    updateShadowRig(THREE, S5.shadowRig, J);
    activePuppets.push(J);

    // Slow smooth pan across rainy pitch keeping BOTH the full Raincoat Fan AND the full 46-GAMES monolith inside 9:16!
    viewPath('s5', [
      [0.00, [0.06, 1.36, 3.35, 0.08, 1.24, -0.82]],
      [0.45, [0.10, 1.35, 3.18, 0.11, 1.24, -0.85]],
      [1.00, [0.16, 1.34, 3.04, 0.14, 1.24, -0.88]]
    ], k, 44, 5.2);
  }

  // -------------------- SCENE 5B (46.86 - 50.28s): CUT AT "Leeds needed" -> TACTICAL BOARD -> LOCK ON RED STAMP --------------------
  else if (i === 5) {
    S5.rainDrops.forEach((r) => {
      const y = 3.8 - ((absT * r.sp + r.y0) % 3.8);
      r.m.position.y = y;
      r.m.position.x = r.x0 - (3.8 - y) * 0.12;
    });

    // Heavy Red Stamp slams down at t = 47.42s, then lifts cleanly up-right so "16 YEARS / LEEDS (2004-2020)" is 100% readable!
    const slamU = absT < 47.26 ? 0 : absT < 47.42 ? ez((absT - 47.26) / 0.16) : 1;
    const liftAfter = absT > 47.62 ? ez(cl((absT - 47.62) / 0.36, 0, 1)) : 0;
    S5.redStamp.position.set(
      mix(0.0, 0.34, liftAfter),
      mix(0.54, 0.055, slamU) + liftAfter * 0.18,
      mix(0.02, -0.22, liftAfter)
    );
    S5.redSeal.visible = absT >= 47.41;

    // Smooth orbit around tactical board locking squarely onto the unclipped red stamp seal
    viewPath('s5', [
      [0.00, [3.95, 2.02, 1.15, 4.38, 1.04, -0.85]],
      [0.32, [4.26, 1.88, 0.96, 4.40, 1.04, -0.84]],
      [0.68, [4.40, 1.76, 0.82, 4.40, 1.04, -0.83]],
      [1.00, [4.40, 1.70, 0.74, 4.40, 1.04, -0.83]]
    ], k, 42, 4.8);

    // Single 1-beat light shake on heavy stamp slam (t = 47.42s)
    if (Math.abs(absT - 47.43) < 0.08) shake(0.020);
  }

  // -------------------- SCENE 6 (50.28 - 54.367s): SPLIT LIGHTNING ROOM — "BACK IN 1" vs "NEXT LEEDS" --------------------
  else if (i === 6) {
    const ox = SET.s6;
    S6.updateSplitBolt(Math.floor(absT * 12));
    S6.boltL.intensity = 1.50 + 0.40 * Math.sin(absT * 18);

    const yaw = S6_SP.yaw(absT);
    const hyaw = S6_SP.hyaw(absT);
    const hipDy = S6_SP.hipDy(absT);
    const lU = S6_SP.leftArmU(absT);
    const rU = S6_SP.rightArmU(absT);
    const lookLeft = absT >= 51.90 && absT < 53.02;
    const lookRight = absT >= 53.02;

    const handL = V(ox - mix(0.20, 0.42, lU), mix(0.60, 0.96, lU) + hipDy, mix(-0.32, -0.44, lU));
    const handR = V(ox + mix(0.20, 0.42, rU), mix(0.60, 0.96, rU) + hipDy, mix(-0.32, -0.44, rU));

    const J = buildStandingPuppet({
      cfg: CFG_FAN_UTD,
      posX: ox + 0.0, posZ: -0.36,
      yaw, hyaw, hipDy, lean: 0.03,
      handL, handR,
      face: {
        wide: true, mouth: 'surprise', brow: 0.65, ang: -0.35,
        lookX: lookLeft ? -0.48 : lookRight ? 0.48 : 0.0,
        lookY: -0.08,
        sweat: true,
        blink: periodicBlink(absT, 3.6, 0.4, [51.92, 53.02])
      },
      lightPos: V(ox + 0.0, 2.2, 1.2)
    });
    updateShadowRig(THREE, S6.shadowRig, J);
    activePuppets.push(J);

    // Very slow smooth push-in ("đẩy máy rất chậm") keeping BOTH "BACK IN 1" and "NEXT LEEDS" 100% unclipped!
    viewPath('s6', [
      [0.00, [0.00, 1.44, 3.55, 0.00, 1.38, -1.65]],
      [0.50, [0.00, 1.42, 3.38, 0.00, 1.37, -1.65]],
      [1.00, [0.00, 1.40, 3.22, 0.00, 1.36, -1.65]]
    ], k, 44, 5.2);
  }

  // -------------------- SCENE 7 (54.367 - 56.867s): 2.5s SILENT BLACK END CARD (DRAWN IN SHOT.MJS) --------------------
  else {
    view('s6', [0, 1.4, 3.2, 0, 1.36, -1.65], [0, 1.4, 3.2, 0, 1.36, -1.65], 0, 44, 0, undefined, '_end_black');
  }
}

// ============================================================================
// 2.5D PUPPET OVERLAY RENDERER (CALLED BY SHOT.MJS RIGHT AFTER WEBGL PASS)
// Uses engine.js live `camera` so 2.5D puppets lock with 0.0px drift in both 9:16 & 16:9!
// ============================================================================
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

  for (const J of activePuppets) {
    g.save();
    g.globalAlpha = J.alpha ?? 1;

    // 1. Legs & seamless pelvis
    drawLegsAndPelvis(g, proj, J, DEFAULT_INK);

    // 2. Far arm -> 360-deg cylinder torso -> Neck -> Near arm
    const d0 = proj(J.arms[0][0]).d, d1 = proj(J.arms[1][0]).d;
    const farIdx = d0 > d1 ? 0 : 1, nearIdx = 1 - farIdx;

    drawArm(g, proj, J.arms[farIdx], J, farIdx, !J.cfg.silhouette, W, H, DEFAULT_INK);
    drawTorso(g, proj, camera, J, DEFAULT_INK);

    // Neck connecting chest to spherical head
    const pC = proj(J.chest), pH = proj(J.head);
    const nw = 0.088 * J.cfg.scale * pC.s;
    g.lineCap = 'round';
    g.strokeStyle = DEFAULT_INK; g.lineWidth = nw + 11;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();
    g.strokeStyle = J.cfg.skin; g.lineWidth = nw;
    g.beginPath(); g.moveTo(pC.x, pC.y - 0.01 * pC.s); g.lineTo(pH.x, pH.y + 0.14 * pH.s); g.stroke();

    drawArm(g, proj, J.arms[nearIdx], J, nearIdx, !J.cfg.silhouette, W, H, DEFAULT_INK);

    // Glowing phone held at ear for Scene 4 shadow players
    if (J.hasPhoneAtEar) {
      const ph = proj(J.arms[1][2]);
      const pw = 0.055 * ph.s, phh = 0.098 * ph.s;
      g.save();
      g.translate(ph.x, ph.y - 0.02 * ph.s);
      g.rotate(-0.22);
      g.fillStyle = '#0f1726'; g.strokeStyle = '#7ed4ff'; g.lineWidth = 3.5;
      g.beginPath(); g.roundRect(-pw / 2, -phh / 2, pw, phh, 5); g.fill(); g.stroke();
      g.restore();
    }

    // 3. 360-deg spherical head with directional light shading & rim light
    drawHead(g, proj, camera, J.lightPos, J, J.face, DEFAULT_INK);

    g.restore();
  }
};

boot(FR, state, { smoothHalfWin: 2, flashScenes: [] });
