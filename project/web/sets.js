// ============================================================================
// REUSABLE 3D SETS & CAST LIBRARY (SHARED ACROSS EPISODES 1-5)
// Read ONLY lines 1-25 to see available cast & set builders (saves tokens!):
//   CAST          : { KID, SCOUT, BOSS, OLD, MESSI, MESSI_BARE, MESSI_GALA, CR, CR_RM7, CR_BARCA7,
//                     CR_GALA, RAMOS, RMA_RED4, IKER, BARCA_GK, KAKA, MOU, MOU_SUIT, XAVI, INIESTA, BARCA_DEF, MEDIC, MATES, FOE }
//   DEFAULT_LIGHT : { hook, lock, lockDark, camp, campNight, dark, darkSign, off, cafe,
//                     trophies, gala, bracket, tunnel, wembleyEnd }
//   Set Builders  :
//     buildHookRoom(x), buildLockerRoom(x), buildStadium(x, opts), buildDarkBoardroom(x), buildOffice(x)
//     buildCampFortressProps(camp,s), buildTrophyStage(x), buildGalaStage(x)
//     buildEp4LockerProps(lock)     -> { shirt7Grp, newsGrp }
//     buildEp4ContractProps(dark,ch)-> { contractGrp, stampGrp, stampedMark, setBarcaLights }
//     buildEp4PitchProps(camp,score)-> { setSuperCupScore, warTableGrp, warArrows, fireBallGrp,
//                                        fireCore, fireGlow, fireCoreGeo, fireGlowGeo, fireTotalIdx,
//                                        bowedNetGrp, achCards }
//     buildWembleyBracket(x)        -> { group, realShield, barcaShield, apexSpot, setBracketGlow }
//     buildTunnel(x)                -> { group, redEyeL, setTunnelRed }
//     buildEp5LockerProps(lock)     -> { ep5DarkGrp, phoneGrp, phoneLight, faceBlueLight, setPhoneGlow }
//     buildWembleyEnd(x)            -> { group, heldShirt10Grp, shirtRimGlow, updateConfetti, setWembleyLights }
//     buildEp5Scoreboard(parent,x,y,z) -> { boardGrp, setMatchScore }
//     buildEp5Scene3Props(wem)      -> { s3Grp, boardGrp, setMatchScore, redCardGrp, chantGrp }
//     buildEp5TacticalOverlay(wem)  -> { tacGrp, tacBall, tacBallShad, setTacticalMode }
//     buildEp5Goal(wem, x, z)       -> { goalGrp, fkTrail, fkCurve, tbTrail, tbCurve, bulgeNet }
//     buildEp5Scene5Props(wem,x,z)  -> { s5Grp, redRocketTrail, redRocketCurve, barSparksGrp,
//                                        farShotTrail, farShotCurve, updateTurfDust }
// ============================================================================
import { THREE, P, G, C, cv, TM, BASIC, add, bx, rbx, cy, sign, cshad, sunBeam, warmPool, wallClock, makeFootball, LT } from './engine.js';

export const gold = '#d6ae54';

export const CAST = {
  KID: { style: 'kid', shirt: '#c8102e', shorts: '#18181c', kit: 'newells' },
  SCOUT: { style: 'buzz', hair: '#2b2430', shirt: '#434d6b', suit: 1, glasses: 1, skin: '#f5c9a0' },
  BOSS: { style: 'grey', hair: '#d5d8de', shirt: '#2b3a63', suit: 1, glasses: 1, wide: 1.1, skin: '#ffd9c0' },
  OLD: { style: 'buzz', beard: 1, shirt: '#a50044', kit: 'barca', shorts: '#162c63', num: '10', hair: '#7a4420' },
  MESSI: { style: 'long', hair: '#5a3418', kit: 'madrid', shirt: '#f4f5fa', shorts: '#f4f5fa', num: '10', boots: '#dcb23c' },
  MESSI_BARE: { style: 'long', hair: '#5a3418', kit: 'madrid', bare: 1, shirt: '#f4f5fa', shorts: '#f0f2f8', boots: '#dcb23c' },
  MESSI_GALA: { style: 'long', hair: '#5a3418', shirt: '#1d2130', shorts: '#181b28', tux: 1, boots: '#181a22' },
  CR: { style: 'slick', hair: '#1c1512', skin: '#d9a270', kit: 'madrid', shirt: '#f4f5fa', shorts: '#f4f5fa', num: '9', wide: 1.05 },
  CR_RM7: { style: 'slick', hair: '#1c1512', skin: '#d9a270', kit: 'madrid', shirt: '#f4f5fa', shorts: '#f4f5fa', num: '7', wide: 1.05 },
  CR_BARCA7: { style: 'slick', hair: '#1c1512', skin: '#d9a270', kit: 'barca', shirt: '#a50044', shorts: '#162c63', num: '7', wide: 1.05 },
  CR_GALA: { style: 'slick', hair: '#1c1512', skin: '#d9a270', shirt: '#202536', shorts: '#191d2b', tux: 1, wide: 1.05, boots: '#181a22' },
  MOU_SUIT: { style: 'saltpepper', hair: '#3b3f4a', skin: '#e8bea0', shirt: '#202534', shorts: '#191d2a', suit: 1, wide: 1.06 },
  XAVI: { style: 'kid', hair: '#241a14', skin: '#f2c7a2', kit: 'barca', shirt: '#a50044', shorts: '#162c63', num: '6', wide: 0.98 },
  INIESTA: { style: 'buzz', hair: '#2a221c', skin: '#ffd9c0', kit: 'barca', shirt: '#a50044', shorts: '#162c63', num: '8', wide: 0.96 },
  BARCA_DEF: { style: 'buzz', hair: '#261c16', skin: '#f5cfa8', kit: 'barca', shirt: '#004d98', shorts: '#162c63', num: '16', boots: '#1c1f2b' },
  MEDIC: { style: 'buzz', hair: '#2a221c', skin: '#f2c7a2', shirt: '#276885', shorts: '#1d2d44', boots: '#f0f2f7' },
  RAMOS: { style: 'long', hair: '#4a301a', skin: '#ebbda0', kit: 'madrid', shirt: '#f7f7fb', shorts: '#f7f7fb', num: '4' },
  RMA_RED4: { style: 'buzz', hair: '#1d1614', skin: '#e6b48e', kit: 'madrid', shirt: '#f7f7fb', shorts: '#f7f7fb', num: '4' },
  IKER:  { style: 'buzz', hair: '#241a14', skin: '#f2c7a2', kit: 'madrid_gk', shirt: '#245c73', shorts: '#1d495c', num: '1' },
  BARCA_GK: { style: 'buzz', hair: '#1d1613', skin: '#f0c39e', kit: 'barca_gk', shirt: '#237a56', shorts: '#182430', num: '1' },
  KAKA:  { style: 'kid', hair: '#261812', skin: '#f4cba8', kit: 'madrid', shirt: '#f7f7fb', shorts: '#f7f7fb', num: '8' },
  MOU:   { style: 'saltpepper', hair: '#3b3f4a', skin: '#e8bea0', shirt: '#1e222c', shorts: '#181b24', coat: 1, wide: 1.06 },
  MATES: [{ style: 'bald', hair: '#3a2a20', skin: '#e8b88a', num: '5' }, { style: 'buzz', hair: '#1c120c', skin: '#a8714c', num: '9', wide: 1.1 }, { style: 'blond', hair: '#ebd678', num: '23' }].map(m => ({ ...m, kit: 'madrid', shirt: '#f7f7fb', shorts: '#f7f7fb' })),
  FOE: [0, 1, 2, 3].map(i => ({
    style: ['buzz', 'kid', 'blond', 'slick'][i],
    hair: ['#1c120c', '#8a5a2a', '#d8b465', '#2b211c'][i],
    shirt: '#a50044', kit: 'barca', num: ['4', '5', '3', '2'][i], shorts: '#162c63',
    skin: ['#f5c9a0', '#c99067', '#ffd9b3', '#e8b88a'][i]
  }))
};

export const DEFAULT_LIGHT = {
  hook: LT({ az: 88, el: 58, sun: '#b8d8ff', sunI: 1.15, sky: '#7d97c4', ground: '#26304a', hemi: 1.05, fog: '#141b2e', fogNear: 8, fogFar: 42, skyTop: '#0d1324', skyHor: '#1a243d', sat: .94, vig: .34 }),
  lock: LT({ az: 82, el: 44, sun: '#f2f5ff', sunI: 1.52, sky: '#e6ecf7', ground: '#7f8a9e', hemi: 1.48, fog: '#bcc6d8', skyTop: '#586b91', skyHor: '#c6d0e0', vig: .20, sat: 0.95, ext: 11 }),
  lockDark: LT({ az: 82, el: 50, sun: '#9fc0ff', sunI: 1.18, sky: '#7f9bc9', ground: '#344260', hemi: 1.12, fog: '#1f2942', fogNear: 8, fogFar: 42, skyTop: '#18223a', skyHor: '#283759', vig: .22, lift: .045, sat: 0.94, ext: 11 }),
  camp: LT({ az: 72, el: 54, sun: '#ffffff', sunI: 2.05, sky: '#e2ebff', ground: '#6a8762', hemi: 1.48, fog: '#6e80a3', fogNear: 42, fogFar: 195, skyTop: '#243763', skyHor: '#6f82a6', sat: 0.97, ext: 15 }),
  campNight: LT({ az: 76, el: 50, sun: '#e4eeff', sunI: 1.72, sky: '#b8c8e8', ground: '#556e58', hemi: 1.38, fog: '#324166', fogNear: 36, fogFar: 185, skyTop: '#1e2b4d', skyHor: '#3b4e78', sat: 0.95, vig: .22, lift: .04, ext: 16 }),
  trophies: LT({ az: 64, el: 48, sun: '#e8f0ff', sunI: 1.72, sky: '#bccae8', ground: '#3e4a6e', hemi: 1.34, fog: '#222a45', fogNear: 12, fogFar: 56, skyTop: '#1a223b', skyHor: '#2c3759', sat: 0.95, vig: .22, lift: .045, ext: 11 }),
  gala: LT({ az: 78, el: 46, sun: '#ffefd2', sunI: 1.58, sky: '#b0bad8', ground: '#47405c', hemi: 1.28, fog: '#24273e', fogNear: 10, fogFar: 52, skyTop: '#1c1f35', skyHor: '#2e3352', sat: 0.95, vig: .22, lift: .045, ext: 10 }),
  dark: LT({ az: 92, el: 48, sun: '#9cb8ff', sunI: 0.85, sky: '#6f7ca6', ground: '#2a2234', hemi: 1.02, fog: '#121524', fogNear: 7, fogFar: 38, skyTop: '#0b0e1a', skyHor: '#171b2e', sat: .95, vig: .36 }),
  darkSign: LT({ az: 86, el: 48, sun: '#d4e2ff', sunI: 1.32, sky: '#9aa8cc', ground: '#403a52', hemi: 1.22, fog: '#20243a', fogNear: 9, fogFar: 44, skyTop: '#1a1e33', skyHor: '#2a3050', sat: .95, vig: .22, lift: .045, ext: 10 }),
  bracket: LT({ az: 74, el: 50, sun: '#eef3ff', sunI: 1.62, sky: '#b8c8e8', ground: '#3d486b', hemi: 1.32, fog: '#222b47', fogNear: 14, fogFar: 64, skyTop: '#1a2340', skyHor: '#2e3c66', sat: .95, vig: .22, lift: .045, ext: 14 }),
  tunnel: LT({ az: 88, el: 56, sun: '#dce6ff', sunI: 1.35, sky: '#9aa8c8', ground: '#3a4159', hemi: 1.18, fog: '#1f253b', fogNear: 8, fogFar: 40, skyTop: '#181e33', skyHor: '#27304d', sat: .95, vig: .23, lift: .045, ext: 10 }),
  off: LT({ az: 52, el: 36, sun: '#ffe0b8', sunI: 1.65, sky: '#f2ece4', ground: '#9c836e', hemi: 1.50, fog: '#d8cfc2', skyTop: '#7b8fb5', skyHor: '#dfd3c3', sat: 0.95 }),
  cafe: LT({ az: 42, el: 38, sun: '#ffe1b5', sunI: 1.65, sky: '#f5eadc', ground: '#9c836c', hemi: 1.48, fog: '#cfc2b2', skyTop: '#6e7594', skyHor: '#cbbba8', sat: 0.95 }),
  wembleyEnd: LT({ az: 78, el: 46, sun: '#c4d6ff', sunI: 1.24, sky: '#8598c4', ground: '#2c3d38', hemi: 1.10, fog: '#1b223a', fogNear: 9, fogFar: 42, skyTop: '#151b30', skyHor: '#232c4c', sat: 0.95, vig: .24, lift: .045, ext: 12 }),
};

export function buildHookRoom(x) {
  const hook = G(x);
  bx(hook, 14, .2, 10, TM(P.marble(10), 6, 5, { color: '#2b344a' }), 0, -.1, 0);
  bx(hook, 14, 5.2, .3, TM(P.plaster(8, 225), 4, 2, { color: '#1b2338' }), 0, 2.6, -2.9);
  for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) < 1) continue;
    rbx(hook, .82, 2.65, .42, '#28324a', i * .92, 1.33, -2.55, 0.025);
    rbx(hook, .68, 1.62, .08, '#1a2236', i * .92, 1.62, -2.33, 0.015);
  }
  rbx(hook, 1.85, .10, .24, '#363f54', 0, 3.65, -.3, 0.02);
  add(new THREE.CylinderGeometry(.035, .035, 1.72, 12), new THREE.MeshBasicMaterial({ color: '#dff2ff', fog: false }), 0, 3.58, -.3, hook, { cast: false }).rotation.z = Math.PI / 2;
  const hookFlickerL = new THREE.PointLight('#cfe8ff', 1.8, 9, 1.5); hookFlickerL.position.set(0, 3.3, .2); hook.add(hookFlickerL);
  const hookBeam = sunBeam(hook, 0, 2.1, -.2, 2.2, 3.4, 0, 0, 0, '#9ad0ff', 0.12);
  for (const sx of [-1.7, 1.7]) { cshad(hook, sx, 0, -.4, 1.3, .65, .45); rbx(hook, 1.15, .07, .42, '#4a3d34', sx, .42, -.4, .02); }

  const boltGrp = new THREE.Group(); hook.add(boltGrp);
  const boltLight = new THREE.PointLight('#6ce6ff', 2.6, 5.5, 1.6); boltLight.position.set(0, 1.55, .45); hook.add(boltLight);
  const boltCoreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const boltGlowMat = new THREE.MeshBasicMaterial({ color: '#45d9ff', transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const boltGoldMat = new THREE.MeshBasicMaterial({ color: '#ffd94a', transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  let lastBoltSeed = -1;
  function updateLightning(seed, pA, pB) {
    if (seed === lastBoltSeed) return; lastBoltSeed = seed;
    while (boltGrp.children.length) { const m = boltGrp.children.pop(); m.geometry.dispose(); }
    const r = P.rng(seed * 97 + 13);
    const mkStrand = (a, b, segs, amp, rad, mat) => {
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, sp = Math.sin(u * Math.PI);
        pts.push(new THREE.Vector3(
          a[0] + (b[0] - a[0]) * u + (r() - .5) * amp * 0.4 * sp,
          a[1] + (b[1] - a[1]) * u + (r() - .5) * amp * sp,
          a[2] + (b[2] - a[2]) * u + (r() - .5) * amp * 0.6 * sp
        ));
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs * 3, rad, 6, false);
      const m = new THREE.Mesh(g, mat); m.userData.ndSkip = true; m.renderOrder = 5; m.castShadow = false;
      boltGrp.add(m);
    };
    mkStrand(pA, pB, 9, 0.16, 0.014, boltCoreMat);
    mkStrand(pA, pB, 9, 0.17, 0.036, boltGlowMat);
    mkStrand(pA, pB, 7, 0.24, 0.011, boltGoldMat);
    const mid = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2 + (r() - .5) * .08, pA[2] + .04];
    mkStrand(mid, [mid[0] + (r() - .5) * .28, mid[1] + (r() - .5) * .28, mid[2] + .06], 4, 0.09, 0.008, boltCoreMat);
  }
  return { group: hook, boltGrp, boltLight, hookFlickerL, hookBeam, updateLightning };
}

export function buildLockerRoom(x) {
  const lock = G(x);
  bx(lock, 18, .2, 12, TM(P.marble(10), 8, 5, { color: '#b6c0d1' }), 1.2, -.1, 0);
  bx(lock, 6.2, 4.9, .3, TM(P.plaster(8, 220), 2, 2, { color: '#d6dde8' }), -3.86, 2.45, -2.85);
  bx(lock, 8.6, 4.9, .3, TM(P.plaster(8, 220), 3, 2, { color: '#d6dde8' }), 5.06, 2.45, -2.85);
  bx(lock, 1.6, 2.1, .3, TM(P.plaster(8, 220), 1, 1, { color: '#d6dde8' }), 0, 3.85, -2.85);
  bx(lock, .3, 4.9, 12, TM(P.plaster(8, 220), 3, 2, { color: '#cfd7e4' }), -5.6, 2.45, 0);
  bx(lock, .3, 4.9, 12, TM(P.plaster(8, 220), 3, 2, { color: '#cfd7e4' }), 7.8, 2.45, 0);

  const lockNums = [[10, -3.82], [5, -2.96], [2, -2.10], [14, -1.24], [9, 1.24], [7, 2.10], [4, 2.96], [1, 3.82], [8, 4.68], [23, 5.54]];
  cshad(lock, -2.5, 0, -2.3, 4.0, 1.0, .38); cshad(lock, 3.4, 0, -2.3, 5.4, 1.0, .38);
  lockNums.forEach(([num, lx]) => {
    rbx(lock, .80, 2.72, .44, '#eae4d7', lx, 1.36, -2.55, 0.025);
    rbx(lock, .68, 1.66, .08, '#344770', lx, 1.66, -2.33, 0.015);
    add(new THREE.PlaneGeometry(.48, .58), BASIC(cv(128, 160, (x_) => {
      x_.fillStyle = '#faf9f6'; x_.fillRect(0, 0, 128, 160); x_.strokeStyle = '#2c2430'; x_.lineWidth = 5; x_.strokeRect(4, 4, 120, 152);
      x_.fillStyle = '#273e73'; x_.font = '900 70px DejaVu Sans'; x_.textAlign = 'center'; x_.fillText(String(num), 64, 106);
    })), lx, 1.74, -2.275, lock, { cast: false });
    rbx(lock, .82, .10, .58, '#a67f58', lx, .52, -2.18, 0.02);
  });
  for (const sx of [-.81, .81]) rbx(lock, .12, 2.82, .16, '#8b6a4c', sx, 1.41, -2.62, 0.02);
  rbx(lock, 1.76, .12, .16, '#8b6a4c', 0, 2.78, -2.62, 0.02);
  add(new THREE.PlaneGeometry(1.52, 2.72), new THREE.MeshBasicMaterial({ color: '#fbf0d4', fog: false }), 0, 1.36, -2.82, lock, { cast: false });
  wallClock(lock, 0, 3.38, -2.68, 0.24, '#b89658');
  sunBeam(lock, -0.35, 2.35, -1.0, 1.6, 3.9, 0.28, 0.14, -0.32, '#eef3ff', 0.11);
  sunBeam(lock, 3.85, 2.45, -1.0, 1.8, 3.8, 0.26, -0.10, 0.24, '#fff5e4', 0.10);

  const leaf = [-1, 1].map(k => {
    const q = new THREE.Group(); q.position.set(k * .75, 0, -2.55); lock.add(q);
    rbx(q, .75, 2.7, .09, TM(P.planks(3), 1, 1, { color: '#b58d67' }), -k * .375, 1.35, 0, 0.02);
    add(new THREE.SphereGeometry(.048, 10, 10), C(gold), -k * .64, 1.3, .07, q);
    return q;
  });
  cshad(lock, -1.45, 0, -.22, 1.35, .68, .38);
  rbx(lock, 1.18, .07, .44, '#a67f58', -1.45, .42, -.22, .02);
  for (const lx of [-1.90, -1.00]) rbx(lock, .07, .40, .38, '#4a5366', lx, .20, -.22, .014);

  cshad(lock, 3.85, 0, -.22, 2.55, .72, .42);
  rbx(lock, 2.32, .075, .46, '#a67f58', 3.85, .42, -.22, .022);
  for (const lx of [2.82, 3.85, 4.88]) rbx(lock, .075, .40, .38, '#4a5366', lx, .20, -.22, .014);

  for (const [bx_, bz_, col] of [[-1.95, .08, '#4c7cb0'], [2.62, .08, '#4c7cb0'], [5.08, .12, '#d6ae54']]) {
    cy(lock, .038, .038, .19, col, bx_, .095, bz_, 12); cy(lock, .022, .026, .04, '#f5f5f5', bx_, .20, bz_, 10);
  }
  const wb = new THREE.Group(); wb.position.set(-2.55, 0, -1.35); wb.rotation.y = 0.42; lock.add(wb);
  cshad(wb, 0, 0, 0, .85, .75, .34);
  for (const sx of [-.34, .34]) cy(wb, .022, .022, 1.75, '#596275', sx, .87, 0, 10);
  rbx(wb, .88, .66, .05, '#8c6d4e', 0, 1.32, .03, .015);
  const tac = cv(256, 192, (c) => {
    c.fillStyle = '#f6f8fa'; c.fillRect(0, 0, 256, 192); c.strokeStyle = '#8fa3b8'; c.lineWidth = 3; c.strokeRect(14, 14, 228, 164);
    c.beginPath(); c.moveTo(128, 14); c.lineTo(128, 178); c.stroke(); c.beginPath(); c.arc(128, 96, 26, 0, 7); c.stroke();
    c.fillStyle = '#2b4578'; for (const [px, py] of [[42, 96], [82, 42], [82, 150], [136, 56], [136, 136], [194, 48], [204, 96], [194, 144]]) { c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill(); }
    c.fillStyle = '#b8483c'; c.font = '900 22px DejaVu Sans'; c.fillText('4-3-3', 24, 38);
  });
  add(new THREE.PlaneGeometry(.78, .56), BASIC(tac), 0, 1.32, .058, wb, { cast: false });

  cshad(lock, -1.05, 0, 2.85, .85, .62, .36);
  rbx(lock, .56, .30, .34, '#344770', -1.05, .15, 2.85, .07);
  rbx(lock, .40, .04, .12, '#d6ae54', -1.05, .31, 2.85, .015);

  const lball = makeFootball(lock), lballShad = cshad(lock, 0, 0, 0, .46, .46, .36);
  const allianceGrp = new THREE.Group(); lock.add(allianceGrp);
  const allianceL = new THREE.PointLight('#fff0b8', 0, 4.5, 1.6); allianceGrp.add(allianceL);
  for (let r = 0; r < 6; r++) {
    const ray = add(new THREE.PlaneGeometry(0.026, 0.54), new THREE.MeshBasicMaterial({
      color: r % 2 ? '#ffffff' : '#ffe27a', transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    }), 0, 0, 0, allianceGrp, { cast: false });
    ray.rotation.z = r * Math.PI / 6; ray.userData.ndSkip = true; ray.renderOrder = 1;
  }
  const allianceHalo = add(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('255,235,165', 0.62)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }), 0, 0, -0.02, allianceGrp, { cast: false });
  allianceHalo.userData.ndSkip = true; allianceHalo.renderOrder = 1;

  return { group: lock, leaf, lball, lballShad, allianceGrp, allianceL };
}

export function buildStadium(x, opts = {}) {
  const { banner = 'EL CLÁSICO  •  CAMP NOU', scoreHeader = 'CAMP NOU  •  90:00  •  FULL TIME', home = 'BAR', away = 'RMA', hScore = '0', aScore = '6', alertTxt = 'SYSTEM OVERLOAD' } = opts;
  const R = P.rng(19), camp = G(x);
  for (let i = -14; i < 14; i++)
    bx(camp, 44, .2, 2, TM(P.grass(6), 20, 1, { color: i % 2 ? '#d4e4c8' : '#eaf2e4' }), 0, -.11, i * 2);
  const W_ = new THREE.MeshBasicMaterial({ color: '#f2f4f8' });
  bx(camp, 22, .02, .08, W_, 0, .005, 0, { cast: false });
  bx(camp, 12.5, .02, .08, W_, 0, .005, -6.5, { cast: false });
  const ring = add(new THREE.TorusGeometry(2.6, .04, 6, 64), W_, 0, .01, 0, camp, { cast: false }); ring.rotation.x = Math.PI / 2;

  for (const gx of [-2.35, 2.35]) { cshad(camp, gx, 0, -12, .45, .45, .36); cy(camp, .075, .075, 2.52, '#f6f7fa', gx, 1.26, -12, 18); cy(camp, .04, .04, 2.56, '#c2cad6', gx, 1.26, -12.9, 12); }
  cy(camp, .075, .075, 4.84, '#f6f7fa', 0, 2.52, -12, 18).rotation.z = Math.PI / 2;
  for (let i = -11; i <= 11; i++) bx(camp, .018, 2.5, .018, '#dce2ec', i * .2, 1.25, -12.9, { cast: false });
  for (let j = 1; j < 10; j++) bx(camp, 4.65, .018, .018, '#dce2ec', 0, j * .26, -12.9, { cast: false });

  const campCrowdC = cv(1024, 512, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#5f7094'); gr.addColorStop(0.55, '#6e7ea0'); gr.addColorStop(1, '#546488');
    c.fillStyle = gr; c.fillRect(0, 0, 1024, 512);
    for (let r = 0; r < 12; r++) {
      c.fillStyle = r % 3 === 0 ? 'rgba(138,48,74,0.20)' : r % 3 === 1 ? 'rgba(42,68,125,0.20)' : 'rgba(230,236,248,0.12)';
      c.fillRect(0, r * 42, 1024, 24);
      for (let i = 0; i < 64; i++) {
        c.fillStyle = ['rgba(155,62,85,0.22)', 'rgba(65,92,148,0.24)', 'rgba(232,216,158,0.18)'][(i + r) % 3];
        c.beginPath(); c.roundRect(i * 16 + (r % 2) * 8, r * 42 + 10, 11, 20, 4); c.fill();
      }
    }
    c.fillStyle = 'rgba(210,220,236,0.24)';
    for (const ax of [170, 512, 854]) c.fillRect(ax - 14, 0, 28, 512);
  });
  for (const [sx, sz, ry] of [[0, -15.2, 0], [-13, -2, Math.PI / 2], [13, -2, -Math.PI / 2], [0, 16, Math.PI]]) {
    const q = new THREE.Group(); q.position.set(sx, 0, sz); q.rotation.y = ry; camp.add(q);
    const p = add(new THREE.PlaneGeometry(34, 9.5), BASIC(campCrowdC, 2, 1), 0, 5.4, -2.5, q, { cast: false }); p.rotation.x = -.44;
    rbx(q, 34, 1.02, .44, '#263861', 0, .51, 0, 0.05);
    add(new THREE.PlaneGeometry(13.5, .76), BASIC(sign(banner, '#2f3f69', '#f5f2ea', 1400, 90, 54)), 0, .54, .23, q, { cast: false });
    rbx(q, 34, .7, .65, '#3d4c6e', 0, 10.2, -5.1, 0.05);
  }
  for (const fx of [-11.5, 11.5]) {
    cy(camp, .22, .32, 14.5, '#727f96', fx, 7.2, -17.2);
    rbx(camp, 3.8, 2.1, .46, '#3b4559', fx, 14.7, -17.2, 0.06);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++)
      add(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), fx - 1.3 + i * .65, 14.1 + j * .58, -16.9, camp, { cast: false });
    sunBeam(camp, fx * 0.42, 7.6, -8.2, 3.6, 13.5, 0.34, 0, fx < 0 ? -0.36 : 0.36, '#ffffff', 0.11);
  }
  for (const sx of [-10.2, 10.2]) {
    cy(camp, .02, .02, 1.35, '#f5f5f5', sx, .68, -11.8, 8);
    add(new THREE.PlaneGeometry(.34, .24), C('#c93b4b'), sx + .17, 1.22, -11.8, camp);
  }

  const scoreGrp = new THREE.Group(); scoreGrp.position.set(0, 5.15, -14.2); camp.add(scoreGrp);
  for (const sx of [-1.55, 1.55]) cy(scoreGrp, .11, .13, 3.2, '#323a4c', sx, -1.9, -.08, 12);
  rbx(scoreGrp, 4.24, 1.98, .34, '#222836', 0, 0, 0, 0.07);
  rbx(scoreGrp, 4.04, 1.78, .37, '#131722', 0, 0, .01, 0.04);
  const scoreTexC = cv(1024, 450, (c) => {
    c.fillStyle = '#10141f'; c.fillRect(0, 0, 1024, 450);
    c.fillStyle = 'rgba(255,255,255,0.03)'; for (let y = 0; y < 450; y += 10) c.fillRect(0, y, 1024, 2);
    c.fillStyle = '#1d2538'; c.fillRect(24, 22, 976, 68);
    c.fillStyle = '#9fb0cc'; c.font = '900 34px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(scoreHeader, 512, 57);
    c.fillStyle = '#004d98'; c.fillRect(46, 152, 22, 176); c.fillStyle = '#a50044'; c.fillRect(68, 152, 22, 176);
    c.fillStyle = '#f7f7fb'; c.fillRect(934, 152, 22, 176); c.fillStyle = '#d6ae54'; c.fillRect(956, 152, 22, 176);
    c.fillStyle = '#eef2fa'; c.font = '900 94px DejaVu Sans';
    c.textAlign = 'left'; c.fillText(home, 104, 246);
    c.textAlign = 'right'; c.fillText(away, 920, 246);
    c.textAlign = 'center'; c.font = '900 148px DejaVu Sans';
    c.fillStyle = '#8d99ae'; c.fillText(hScore, 408, 250);
    c.fillStyle = '#ffd93b'; c.fillText('-', 512, 244);
    c.shadowColor = '#ff7b29'; c.shadowBlur = 24;
    c.fillStyle = '#ffd93b'; c.fillText(aScore, 616, 250); c.shadowBlur = 0;
    if (alertTxt) {
      c.fillStyle = '#c9382b'; c.fillRect(310, 368, 404, 46);
      c.fillStyle = '#fff5e6'; c.font = '900 28px DejaVu Sans'; c.fillText(alertTxt, 512, 392);
    }
  });
  add(new THREE.PlaneGeometry(3.86, 1.68), BASIC(scoreTexC), 0, 0, .205, scoreGrp, { cast: false });

  const smokePuffs = [];
  for (let i = 0; i < 38; i++) {
    const m = add(new THREE.SphereGeometry(0.18 + (i % 5) * 0.07, 10, 8), new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? '#1b1d24' : i % 3 === 1 ? '#2b2e38' : '#3d414d', transparent: true, opacity: 0.72, depthWrite: false
    }), 0, 0, 0, scoreGrp, { cast: false });
    m.userData.ndSkip = true; m.renderOrder = 4; m.ph = R(); m.ox = (R() - .5) * 3.5; m.oz = (R() - .5) * .35;
    smokePuffs.push(m);
  }
  const sparks = [];
  for (let i = 0; i < 20; i++) {
    const sp = add(new THREE.PlaneGeometry(0.09, 0.04), new THREE.MeshBasicMaterial({
      color: i % 2 ? '#ffd93b' : '#ff6a2b', side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }), 0, 0, 0, scoreGrp, { cast: false });
    sp.userData.ndSkip = true; sp.renderOrder = 5; sp.v = [(R() - .5) * 2.4, (R() - .2) * 1.8, .25 + R() * .6]; sp.ph = R();
    sparks.push(sp);
  }

  const passCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.75, 0.24, 3.8), new THREE.Vector3(0.95, 0.45, 0.8),
    new THREE.Vector3(1.68, 0.92, -3.4), new THREE.Vector3(1.05, 1.75, -7.2), new THREE.Vector3(0.12, 2.32, -9.85),
  ]);
  const passCoreGeo = new THREE.TubeGeometry(passCurve, 96, 0.045, 10, false);
  const passGlowGeo = new THREE.TubeGeometry(passCurve, 96, 0.125, 10, false);
  const passTotalIdx = passCoreGeo.index.count;
  const passCore = add(passCoreGeo, new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false }), 0, 0, 0, camp, { cast: false });
  const passGlow = add(passGlowGeo, new THREE.MeshBasicMaterial({ color: '#4ee2ff', transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0, 0, camp, { cast: false });
  passCore.userData.ndSkip = passGlow.userData.ndSkip = true; passCore.renderOrder = 4; passGlow.renderOrder = 3;

  const cball = makeFootball(camp), cballShad = cshad(camp, 0, 0, 0, .48, .48, .38);
  return { group: camp, cball, cballShad, scoreGrp, smokePuffs, sparks, passCurve, passCore, passGlow, passCoreGeo, passGlowGeo, passTotalIdx };
}

export function buildDarkBoardroom(x) {
  const dark = G(x);
  bx(dark, 13, .2, 11, TM(P.planks(3), 4, 4, { color: '#242232' }), 0, -.1, 0);
  bx(dark, 13, 5.4, .3, TM(P.plaster(8, 230), 4, 2, { color: '#171a2b' }), 0, 2.7, -3.2);
  rbx(dark, 13, 1.2, .36, '#1f1c2b', 0, .6, -3.05, 0.03);
  bx(dark, .3, 5.4, 11, '#141726', -4.2, 2.7, 0);
  bx(dark, .3, 5.4, 11, '#141726', 4.2, 2.7, 0);
  const bcnWin = cv(512, 512, (c) => {
    const gr = c.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, '#1e3366'); gr.addColorStop(0.5, '#191d30'); gr.addColorStop(1, '#541b2e');
    c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(12,14,24,0.55)'; for (let y = 24; y < 500; y += 34) c.fillRect(0, y, 512, 13);
  });
  add(new THREE.PlaneGeometry(3.2, 2.7), BASIC(bcnWin), 0, 2.55, -3.0, dark, { cast: false });
  for (const sx of [-1.62, 0, 1.62]) rbx(dark, .09, 2.78, .13, '#2d3246', sx, 2.55, -2.97, 0.018);

  const blueRimL = new THREE.PointLight('#3b78ff', 2.4, 8, 1.5); blueRimL.position.set(-2.4, 2.8, .6); dark.add(blueRimL);
  const redRimL = new THREE.PointLight('#ff3355', 2.3, 8, 1.5); redRimL.position.set(2.4, 2.6, .6); dark.add(redRimL);
  const darkBlueBeam = sunBeam(dark, -1.25, 2.35, -.8, 1.65, 4.2, 0.22, 0.18, -0.45, '#3b78ff', 0.16);
  const darkRedBeam = sunBeam(dark, 1.25, 2.35, -.8, 1.65, 4.2, 0.22, -0.18, 0.45, '#e82c4c', 0.15);

  cshad(dark, 0, 0, -1.35, 2.8, 1.3, 0.50);
  rbx(dark, 2.5, .10, .92, '#2d242c', 0, .82, -1.35, 0.03);
  rbx(dark, 2.25, .78, .76, '#1f1922', 0, .39, -1.35, 0.025);
  rbx(dark, .24, .09, .18, '#1a1c24', -.78, .91, -1.22, 0.025);
  rbx(dark, .26, .045, .06, '#282c38', -.78, .97, -1.22, 0.016);
  rbx(dark, .44, .022, .32, '#7a2032', .68, .88, -1.20, 0.008);
  wallClock(dark, 2.25, 3.45, -3.0, 0.24, '#454d66');
  rbx(dark, .65, .08, .65, '#231e29', -1.15, .62, 2.35, .025);

  const chairBaseGrp = new THREE.Group(); dark.add(chairBaseGrp);
  cshad(chairBaseGrp, 0, 0, 0, 1.25, 1.25, 0.55);
  cy(chairBaseGrp, .045, .055, .44, '#5a6275', 0, .22, 0, 16);
  for (let leg = 0; leg < 5; leg++) {
    const a = leg * Math.PI * 2 / 5;
    rbx(chairBaseGrp, .06, .045, .42, '#4a5264', Math.sin(a) * .20, .045, Math.cos(a) * .20, .012).rotation.y = a;
  }
  const chairTurn = new THREE.Group(); chairTurn.position.set(0, 0, 0); dark.add(chairTurn);
  chairTurn.userData.baseGrp = chairBaseGrp;
  rbx(chairTurn, .76, .11, .68, '#202430', 0, .46, 0, .038);
  rbx(chairTurn, .78, 1.34, .15, '#1b1f2b', 0, 1.14, -.30, .05);
  rbx(chairTurn, .66, 1.16, .17, '#252a38', 0, 1.12, -.29, .04);
  for (const sx of [-.38, .38]) {
    rbx(chairTurn, .11, .34, .22, '#202430', sx, 1.54, -.22, .03);
    rbx(chairTurn, .09, .24, .54, '#262b3a', sx, .64, -.02, .025);
  }
  return { group: dark, chairTurn, blueRimL, redRimL, darkBlueBeam, darkRedBeam };
}

export function buildOffice(x) {
  const R = P.rng(7), off = G(x);
  bx(off, 13, .2, 11, TM(P.planks(3), 4, 4, { color: '#cbb497' }), 0, -.1, 0);
  bx(off, 13, 5.6, .3, TM(P.plaster(8, 36), 4, 2, { color: '#e4ddd0' }), 0, 2.8, -3.1);
  rbx(off, 13, 1.25, .36, TM(P.planks(2), 5, 1, { color: '#9e8067' }), 0, .62, -2.98, 0.03);
  rbx(off, 13, .08, .42, '#7d624c', 0, 1.26, -2.96, 0.02);
  bx(off, .3, 5.6, 11, TM(P.plaster(8, 35), 3, 2, { color: '#dcd4c6' }), -4.3, 2.8, 0);
  bx(off, .3, 5.6, 11, TM(P.plaster(8, 35), 3, 2, { color: '#dcd4c6' }), 4.3, 2.8, 0);
  const sky2 = cv(768, 512, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#9cb2d1'); gr.addColorStop(0.55, '#d5d8e2'); gr.addColorStop(1, '#f0d2b0');
    c.fillStyle = gr; c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 32; i++) { const h = 45 + R() * 95; c.fillStyle = i % 2 ? '#7c7891' : '#8d88a1'; c.fillRect(i * 24, 512 - h, 22, h); }
  });
  add(new THREE.PlaneGeometry(3.9, 2.75), BASIC(sky2), 0, 2.6, -2.92, off, { cast: false });
  for (const wx of [-1.96, -.65, .65, 1.96]) rbx(off, .09, 2.82, .13, '#b89658', wx, 2.6, -2.89, 0.018);
  for (const wy of [1.22, 3.98]) rbx(off, 4.02, .11, .15, '#b89658', 0, wy, -2.89, 0.02);
  sunBeam(off, -0.35, 2.35, -1.25, 1.7, 4.2, 0.30, 0.16, -0.38, '#fff0d4', 0.15);
  wallClock(off, 2.32, 3.72, -2.88, 0.25, '#b89658');
  cshad(off, 0, 0, .35, 3.0, 1.55, 0.46);
  rbx(off, 2.62, .11, 1.08, TM(P.planks(2), 2, 1, { color: '#9c7150' }), 0, .90, .35, 0.032);
  rbx(off, 2.40, .85, .90, '#785339', 0, .425, .35, 0.028);
  rbx(off, 1.15, .018, .66, '#3d4f44', .18, .958, .38, 0.008);
  rbx(off, .84, 1.28, .18, '#6e3438', .12, 1.12, -.82, .055);
  rbx(off, .78, .12, .68, '#6e3438', .12, .48, -.56, .04);
  cy(off, .11, .14, .05, gold, -1.02, .98, .24, 20);
  cy(off, .016, .016, .34, gold, -1.02, 1.16, .24, 10);
  rbx(off, .28, .12, .18, '#4d7858', -1.02, 1.34, .24, .035);
  warmPool(off, -0.82, 1.26, .30, 0.96, 0.95, '#ffd088', 1.35, 0.34);
  rbx(off, .22, .09, .18, '#302e36', -.66, 1.00, .56, .025);
  const paper = add(new THREE.PlaneGeometry(.44, .58), new THREE.MeshBasicMaterial({ color: '#fdfaf2' }), .48, .970, .38, off, { cast: false });
  paper.rotation.x = -Math.PI / 2;
  const pen = new THREE.Group(); off.add(pen);
  cy(pen, .018, .014, .28, '#233b78', .04, .13, .02, 12).rotation.z = -.42;
  return { group: off, paper, pen };
}

// ============================================================================
// EPISODE 3 EXTENSIONS: CAMP NOU FORTRESS PROPS, 3-TROPHY MONTAGE & GALA STAGE
// ============================================================================
export function buildCampFortressProps(camp, scoreGrp) {
  // Blaugrana blue & garnet stadium floodlight beams for Camp Nou night mood
  const blueBeam = sunBeam(camp, -4.6, 7.2, -5.5, 4.2, 13.5, 0.28, 0, -0.32, '#3d78ff', 0.13);
  const redBeam = sunBeam(camp, 4.6, 7.2, -5.5, 4.2, 13.5, 0.28, 0, 0.32, '#e03c5a', 0.13);

  // Switchable 3D Scoreboard overlays ('0-0', '0-6', '0-1') placed just in front of existing scoreboard plane
  const mkScoreFace = (hdr, hs, as_, tag, tagCol) => BASIC(cv(1024, 450, (c) => {
    c.fillStyle = '#141928'; c.fillRect(0, 0, 1024, 450);
    c.fillStyle = '#212a40'; c.fillRect(24, 22, 976, 68);
    c.fillStyle = '#adc0de'; c.font = '900 34px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(hdr, 512, 57);
    c.fillStyle = '#004d98'; c.fillRect(46, 152, 22, 176); c.fillStyle = '#a50044'; c.fillRect(68, 152, 22, 176);
    c.fillStyle = '#f2f3f8'; c.fillRect(934, 152, 22, 176); c.fillStyle = '#d6ae54'; c.fillRect(956, 152, 22, 176);
    c.fillStyle = '#eef2fa'; c.font = '900 94px DejaVu Sans';
    c.textAlign = 'left'; c.fillText('BAR', 104, 246);
    c.textAlign = 'right'; c.fillText('RMA', 920, 246);
    c.textAlign = 'center'; c.font = '900 148px DejaVu Sans';
    c.fillStyle = '#9aa8bf'; c.fillText(hs, 408, 250);
    c.fillStyle = '#ffd93b'; c.fillText('-', 512, 244);
    c.fillStyle = as_ === '0' ? '#9aa8bf' : '#ffd93b'; c.fillText(as_, 616, 250);
    if (tag) {
      c.fillStyle = tagCol; c.fillRect(270, 366, 484, 48);
      c.fillStyle = '#fff8eb'; c.font = '900 28px DejaVu Sans'; c.fillText(tag, 512, 391);
    }
  }));
  const scoreFaces = {
    '0-0': add(new THREE.PlaneGeometry(3.86, 1.68), mkScoreFace('LA LIGA  •  MATCHDAY 37', '0', '0', 'FORTRESS  •  60:00', '#2b4578'), 0, 0, .212, scoreGrp, { cast: false }),
    '0-6': add(new THREE.PlaneGeometry(3.86, 1.68), mkScoreFace('FLASHBACK  •  CAMP NOU', '0', '6', 'HUMILIATION', '#c4342d'), 0, 0, .214, scoreGrp, { cast: false }),
    '0-1': add(new THREE.PlaneGeometry(3.86, 1.68), mkScoreFace('MATCHDAY 37  •  85:00', '0', '1', 'GOAL!  •  TITLE DECIDER', '#b88828'), 0, 0, .216, scoreGrp, { cast: false }),
  };
  function setScoreMode(mode) {
    Object.entries(scoreFaces).forEach(([k, m]) => { m.visible = (k === mode); });
  }
  setScoreMode('0-0');

  // Scene 1: 3D Red Stat Board "REAL MADRID: 0 SHOTS"
  const zeroBoard = new THREE.Group(); camp.add(zeroBoard);
  rbx(zeroBoard, 1.72, 0.96, 0.12, '#241c2c', 0, 0, 0, 0.045);
  rbx(zeroBoard, 1.60, 0.84, 0.135, '#a82236', 0, 0, 0.005, 0.035);
  const zbTex = cv(768, 400, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 400);
    gr.addColorStop(0, '#9c1c30'); gr.addColorStop(1, '#681424');
    c.fillStyle = gr; c.fillRect(0, 0, 768, 400);
    c.strokeStyle = '#f2c46d'; c.lineWidth = 10; c.strokeRect(14, 14, 740, 372);
    c.fillStyle = '#221826'; c.fillRect(24, 24, 720, 68);
    c.fillStyle = '#ffd93b'; c.font = '900 32px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('60:00  •  MATCH STATS', 384, 58);
    c.fillStyle = '#f4f6fb'; c.font = '900 54px DejaVu Sans';
    c.fillText('REAL MADRID:', 384, 162);
    c.fillStyle = '#ffd93b'; c.font = '900 112px DejaVu Sans';
    c.fillText('0 SHOTS', 384, 292);
  });
  add(new THREE.PlaneGeometry(1.50, 0.78), BASIC(zbTex), 0, 0, 0.076, zeroBoard, { cast: false });

  // Scene 2: Metal Trash Can + Hardcover Book "TIKI-TAKA"
  const trashGrp = new THREE.Group(); camp.add(trashGrp);
  cshad(trashGrp, 0, 0, 0, 0.65, 0.65, 0.42);
  cy(trashGrp, 0.25, 0.20, 0.62, '#626d82', 0, 0.31, 0, 16);
  cy(trashGrp, 0.27, 0.27, 0.055, '#7c889e', 0, 0.61, 0, 16);
  cy(trashGrp, 0.23, 0.19, 0.05, '#252a36', 0, 0.615, 0, 14);
  for (let r = 0; r < 8; r++) {
    const a = r * Math.PI / 4;
    rbx(trashGrp, 0.028, 0.52, 0.03, '#4c5568', Math.sin(a) * 0.225, 0.30, Math.cos(a) * 0.225, 0.008).rotation.y = a;
  }

  const bookGrp = new THREE.Group(); camp.add(bookGrp);
  rbx(bookGrp, 0.34, 0.44, 0.085, '#8c1d38', 0, 0, 0, 0.02);
  rbx(bookGrp, 0.31, 0.41, 0.068, '#f0e7d5', 0.015, 0, 0, 0.01);
  const bkTex = cv(256, 340, (c) => {
    c.fillStyle = '#1b3b75'; c.fillRect(0, 0, 256, 340);
    c.fillStyle = '#9e1c3a'; c.fillRect(0, 0, 68, 340); c.fillRect(188, 0, 68, 340);
    c.strokeStyle = '#e8c468'; c.lineWidth = 10; c.strokeRect(14, 14, 228, 312);
    c.fillStyle = '#201a28'; c.fillRect(24, 108, 208, 118);
    c.fillStyle = '#ffd93b'; c.font = '900 36px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('TIKI-', 128, 146); c.fillText('TAKA', 128, 192);
  });
  add(new THREE.PlaneGeometry(0.30, 0.40), BASIC(bkTex), 0, 0, 0.045, bookGrp, { cast: false });

  // Scenes 2 & 5: Thick Rounded 3D Double-Decker Fortress Bus + Dust + "15 CLEAN SHEETS" 3D Card
  const busGrp = new THREE.Group(); camp.add(busGrp);
  cshad(busGrp, 0, 0, 0, 4.9, 2.2, 0.52);
  // Lower & upper thick rounded steel/garnet/navy decks
  rbx(busGrp, 4.46, 1.32, 1.58, '#96223a', 0, 0.84, 0, 0.13);
  rbx(busGrp, 4.38, 1.24, 1.54, '#243a6b', 0, 2.02, 0, 0.14);
  rbx(busGrp, 4.52, 0.18, 1.62, '#c8cedb', 0, 1.44, 0, 0.05); // armored steel belt
  rbx(busGrp, 4.54, 0.22, 1.66, '#3a4254', 0, 0.26, 0, 0.06); // heavy bumper skirt
  rbx(busGrp, 3.60, 0.14, 1.18, '#4a5368', 0, 2.68, 0, 0.05); // roof armor pod
  // Tinted rounded windows on both decks (front & back sides of sideways bus)
  for (const sideZ of [-0.79, 0.79]) {
    const wz = sideZ, sgn = Math.sign(sideZ);
    for (let wi = -3; wi <= 3; wi++) {
      rbx(busGrp, 0.50, 0.46, 0.05, '#92b6d9', wi * 0.58, 2.08, wz, 0.03);
      if (wi >= -2 && wi <= 2) rbx(busGrp, 0.56, 0.48, 0.05, wi === 2 ? '#343c4f' : '#89adc f'.replace(' ', ''), wi * 0.68, 0.92, wz, 0.03);
    }
    // Steel shield emblem stripe along bus flank
    rbx(busGrp, 3.95, 0.10, 0.04, '#e2ba5a', 0, 1.44, wz + sgn * 0.015, 0.02);
  }
  // Front & rear windshields + headlights on X ends
  for (const endX of [-2.22, 2.22]) {
    rbx(busGrp, 0.06, 0.52, 1.28, '#92b6d9', endX, 2.06, 0, 0.03);
    rbx(busGrp, 0.06, 0.50, 1.28, '#8ab0d4', endX, 0.96, 0, 0.03);
    for (const hz of [-0.52, 0.52]) {
      add(new THREE.SphereGeometry(0.10, 10, 8), new THREE.MeshBasicMaterial({ color: endX > 0 ? '#fff3b8' : '#ff4d4d', fog: false }), endX, 0.48, hz, busGrp, { cast: false });
    }
  }
  // 6 Chunky wheels
  for (const wx of [-1.48, -0.78, 1.42]) {
    for (const wz of [-0.74, 0.74]) {
      const wh = cy(busGrp, 0.30, 0.30, 0.24, '#232630', wx, 0.30, wz, 18); wh.rotation.x = Math.PI / 2;
      const hb = cy(busGrp, 0.15, 0.15, 0.26, '#aeb7c7', wx, 0.30, wz, 14); hb.rotation.x = Math.PI / 2;
    }
  }
  // 3D Card attached above/front of bus: "15 CLEAN SHEETS"
  const cleanCard = new THREE.Group(); cleanCard.position.set(0, 3.22, 0.55); busGrp.add(cleanCard);
  rbx(cleanCard, 2.55, 0.66, 0.10, '#22293d', 0, 0, 0, 0.04);
  rbx(cleanCard, 2.45, 0.56, 0.115, '#d6ae54', 0, 0, 0.004, 0.03);
  add(new THREE.PlaneGeometry(2.34, 0.48), BASIC(sign('15 CLEAN SHEETS', '#1b2644', '#ffd93b', 900, 180, 76)), 0, 0, 0.066, cleanCard, { cast: false });

  const busDust = [];
  for (let i = 0; i < 12; i++) {
    const dm = add(new THREE.SphereGeometry(0.28 + (i % 3) * 0.10, 10, 8), new THREE.MeshBasicMaterial({
      color: '#cfd6e3', transparent: true, opacity: 0.55, depthWrite: false
    }), 0, 0, 0, camp, { cast: false });
    dm.userData.ndSkip = true; dm.renderOrder = 4; dm.visible = false;
    busDust.push(dm);
  }

  // Scene 3: Top-Down Red Tactical Grid locking Messi (#10) & 3 Crossed-Out Pass Lanes to Ronaldo (#9)
  const tacGrp = new THREE.Group(); camp.add(tacGrp);
  const redGridMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.88, side: THREE.DoubleSide, fog: false });
  const redSoftMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false });
  // 3 concentric hexagonal pressure layers centered around Messi at (0.98, 0.04, -2.0)
  const tacRings = [];
  [0.72, 1.32, 1.92].forEach((rad, idx) => {
    const rg = add(new THREE.RingGeometry(rad - 0.07, rad, 6), redGridMat, 0.98, 0.035 + idx * 0.005, -2.0, tacGrp, { cast: false });
    rg.rotation.x = -Math.PI / 2; rg.userData.ndSkip = true;
    tacRings.push(rg);
  });
  const hexFill = add(new THREE.CircleGeometry(1.90, 6), redSoftMat, 0.98, 0.025, -2.0, tacGrp, { cast: false });
  hexFill.rotation.x = -Math.PI / 2; hexFill.userData.ndSkip = true;
  for (let a = 0; a < 6; a++) {
    const ang = a * Math.PI / 3;
    const spoke = add(new THREE.PlaneGeometry(0.05, 1.92), redGridMat, 0.98 + Math.sin(ang) * 0.96, 0.04, -2.0 + Math.cos(ang) * 0.96, tacGrp, { cast: false });
    spoke.rotation.x = -Math.PI / 2; spoke.rotation.z = -ang; spoke.userData.ndSkip = true;
  }
  // Blue tactical ring under Ronaldo at (-1.08, 0.035, -3.25)
  const crRing = add(new THREE.RingGeometry(0.58, 0.67, 32), new THREE.MeshBasicMaterial({ color: '#6be4ff', side: THREE.DoubleSide, fog: false }), -1.08, 0.035, -3.25, tacGrp, { cast: false });
  crRing.rotation.x = -Math.PI / 2; crRing.userData.ndSkip = true;

  // 3 dashed pass lanes from Messi (0.98, -2.0) -> Ronaldo (-1.08, -3.25) + 3 bold red X crosses
  const tacCrosses = [];
  [[-0.12, -2.20, -0.45], [-0.04, -2.62, -0.45], [0.06, -3.05, -0.45]].forEach(([mx, mz, rot], idx) => {
    const zOff = (idx - 1) * 0.56;
    for (let s = 0; s < 6; s++) {
      const u = (s + 0.5) / 6;
      const lx = 0.98 + (-1.08 - 0.98) * u, lz = (-2.0 + zOff * 0.45) + (-3.25 + zOff * 0.55 - (-2.0 + zOff * 0.45)) * u;
      const dash = add(new THREE.PlaneGeometry(0.26, 0.07), new THREE.MeshBasicMaterial({ color: '#ffe57a', side: THREE.DoubleSide, fog: false }), lx, 0.042, lz, tacGrp, { cast: false });
      dash.rotation.x = -Math.PI / 2; dash.rotation.z = 0.52; dash.userData.ndSkip = true;
    }
    const xGrp = new THREE.Group(); xGrp.position.set(mx, 0.06, mz); tacGrp.add(xGrp);
    for (const sgn of [-1, 1]) {
      const bar = rbx(xGrp, 0.74, 0.06, 0.14, '#ff2e44', 0, 0.03, 0, 0.02);
      bar.rotation.y = sgn * 0.72 + rot * 0.2; bar.userData.ndSkip = true;
    }
    tacCrosses.push(xGrp);
  });

  // Scene 4: 3D Medical Stretcher
  const stretcherGrp = new THREE.Group(); camp.add(stretcherGrp);
  for (const sz of [-0.30, 0.30]) {
    const pole = cy(stretcherGrp, 0.028, 0.028, 2.28, '#cfd6e3', 0, 0.04, sz, 10); pole.rotation.z = Math.PI / 2;
    for (const hx of [-1.08, 1.08]) {
      const hd = cy(stretcherGrp, 0.034, 0.034, 0.22, '#c93434', hx, 0.04, sz, 10); hd.rotation.z = Math.PI / 2;
    }
  }
  rbx(stretcherGrp, 1.76, 0.075, 0.58, '#d95b2b', 0, 0.055, 0, 0.025);
  rbx(stretcherGrp, 0.32, 0.09, 0.46, '#f2f4f8', 0.64, 0.10, 0, 0.03); // headrest pillow
  for (const sx of [-0.25, 0.25]) rbx(stretcherGrp, 0.09, 0.09, 0.61, '#f2f4f8', sx, 0.062, 0, 0.015);

  // Scene 5: Blue-White Aura around Messi + Free-Kick Curve over the Double-Decker Bus into Top Corner
  const auraGrp = new THREE.Group(); camp.add(auraGrp);
  const auraL = new THREE.PointLight('#6ce6ff', 2.4, 5.0, 1.5); auraL.position.set(0, 1.2, 0.3); auraGrp.add(auraL);
  const auraRing = add(new THREE.RingGeometry(0.52, 0.66, 32), new THREE.MeshBasicMaterial({
    color: '#7be8ff', transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0.04, 0, auraGrp, { cast: false });
  auraRing.rotation.x = -Math.PI / 2; auraRing.userData.ndSkip = true;
  const auraHalo = add(new THREE.PlaneGeometry(1.65, 2.25), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('110,230,255', 0.62)), transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 1.15, -0.08, auraGrp, { cast: false });
  auraHalo.userData.ndSkip = true;

  // Free kick from (0.25, 0.22, -2.6) curling high (y=3.26 > bus roof 2.75 at z=-7.6) into top-left corner (-1.86, 2.18, -12.45)
  const fkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.22, -2.65),
    new THREE.Vector3(0.92, 1.85, -5.20),
    new THREE.Vector3(0.45, 3.28, -7.65),
    new THREE.Vector3(-0.78, 2.86, -10.15),
    new THREE.Vector3(-1.86, 2.18, -12.48),
  ]);
  const fkCoreGeo = new THREE.TubeGeometry(fkCurve, 96, 0.048, 10, false);
  const fkGlowGeo = new THREE.TubeGeometry(fkCurve, 96, 0.125, 10, false);
  const fkTotalIdx = fkCoreGeo.index.count;
  const fkCore = add(fkCoreGeo, new THREE.MeshBasicMaterial({ color: '#c8f2ff', fog: false }), 0, 0, 0, camp, { cast: false });
  const fkGlow = add(fkGlowGeo, new THREE.MeshBasicMaterial({ color: '#38c8ff', transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0, 0, camp, { cast: false });
  fkCore.userData.ndSkip = fkGlow.userData.ndSkip = true; fkCore.renderOrder = 5; fkGlow.renderOrder = 4;
  const fkBall = makeFootball(camp);

  return {
    blueBeam, redBeam, zeroBoard, trashGrp, bookGrp, busGrp, busDust, cleanCard,
    tacGrp, tacRings, tacCrosses, stretcherGrp, auraGrp, fkBall, fkCurve,
    fkCore, fkGlow, fkCoreGeo, fkGlowGeo, fkTotalIdx, setScoreMode
  };
}

export function buildTrophyStage(x) {
  const R = P.rng(33), grp = G(x);
  bx(grp, 22, .2, 14, TM(P.marble(10), 8, 5, { color: '#242e4c' }), 0, -.1, 0);
  bx(grp, 22, 7.5, .3, TM(P.plaster(8, 220), 6, 2, { color: '#1e2640' }), 0, 3.75, -3.6);
  for (let px = -7.5; px <= 7.5; px += 3.0) {
    rbx(grp, 0.34, 6.8, 0.24, '#293457', px, 3.4, -3.4, 0.04);
    rbx(grp, 0.10, 6.4, 0.28, '#4a5f94', px, 3.4, -3.36, 0.02);
  }

  const xs = [-4.2, 0, 4.2];
  const trophies = xs.map((tx, idx) => {
    cshad(grp, tx, 0, 0, 1.55, 1.55, 0.50);
    cy(grp, 0.68, 0.76, 0.18, '#1e2745', tx, 0.09, 0, 24);
    cy(grp, 0.54, 0.58, 0.82, '#232f54', tx, 0.58, 0, 24);
    cy(grp, 0.60, 0.60, 0.08, '#efc838', tx, 1.01, 0, 24);

    sunBeam(grp, tx - 0.55, 3.3, -0.35, 1.45, 4.6, 0.16, 0, -0.22, '#fff9e2', 0.14);
    sunBeam(grp, tx + 0.55, 3.3, -0.35, 1.35, 4.6, 0.16, 0, 0.22, '#e8f0ff', 0.12);
    warmPool(grp, tx, 2.65, 0.35, 1.06, 1.15, '#dce8ff', 1.15, 0.24);

    const tGrp = new THREE.Group(); tGrp.position.set(tx, 1.05, 0); grp.add(tGrp);
    if (idx === 0) {
      // 1. LA LIGA TROPHY: Sleek golden ribbed chalice cup on dark plinth (vivid gold chroma distinct from skin!)
      cy(tGrp, 0.26, 0.30, 0.14, '#24293d', 0, 0.07, 0, 20);
      cy(tGrp, 0.22, 0.24, 0.06, '#e0b428', 0, 0.17, 0, 20);
      cy(tGrp, 0.13, 0.20, 0.42, '#e8bc2c', 0, 0.40, 0, 20);
      cy(tGrp, 0.33, 0.14, 0.58, '#f0c636', 0, 0.88, 0, 24);
      cy(tGrp, 0.35, 0.32, 0.07, '#f5d248', 0, 1.19, 0, 24);
      add(new THREE.SphereGeometry(0.16, 18, 14), C('#ecc032'), 0, 1.14, 0, tGrp);
    } else if (idx === 1) {
      // 2. COPA DEL REY TROPHY: Tall royal silver-platinum cup with jewel band & symmetrical wide handles
      cy(tGrp, 0.25, 0.29, 0.16, '#262b3d', 0, 0.08, 0, 20);
      cy(tGrp, 0.12, 0.21, 0.34, '#b8c4d8', 0, 0.32, 0, 20);
      cy(tGrp, 0.17, 0.17, 0.09, '#c93448', 0, 0.52, 0, 20);
      cy(tGrp, 0.30, 0.15, 0.64, '#c5d0e3', 0, 0.87, 0, 24);
      cy(tGrp, 0.33, 0.29, 0.08, '#d0daec', 0, 1.21, 0, 24);
      cy(tGrp, 0.16, 0.27, 0.16, '#bdc9de', 0, 1.31, 0, 20);
      add(new THREE.SphereGeometry(0.065, 12, 10), C('#ecc032'), 0, 1.43, 0, tGrp);
      for (const sgn of [-1, 1]) {
        const ear = add(new THREE.TorusGeometry(0.21, 0.032, 10, 24, Math.PI * 1.12), C('#bcc8dc'), sgn * 0.22, 0.94, 0, tGrp);
        ear.rotation.set(0, sgn > 0 ? Math.PI : 0, Math.PI * 0.44);
      }
    } else {
      // 3. CHAMPIONS LEAGUE TROPHY ("BIG EARS"): Iconic tall silver amphora + symmetrical sweeping oversized handles
      cy(tGrp, 0.27, 0.30, 0.12, '#adb9cf', 0, 0.06, 0, 22);
      cy(tGrp, 0.15, 0.24, 0.28, '#b8c4da', 0, 0.26, 0, 22);
      cy(tGrp, 0.28, 0.16, 0.56, '#c6d1e6', 0, 0.68, 0, 26);
      cy(tGrp, 0.22, 0.28, 0.22, '#bcc8de', 0, 1.06, 0, 24);
      cy(tGrp, 0.35, 0.22, 0.24, '#ccd6ea', 0, 1.28, 0, 26);
      cy(tGrp, 0.36, 0.35, 0.05, '#e2b62c', 0, 1.41, 0, 26);
      for (const sgn of [-1, 1]) {
        const bigEar = add(new THREE.TorusGeometry(0.28, 0.036, 10, 28, Math.PI * 1.24), C('#c4cfe4'), sgn * 0.23, 1.15, 0, tGrp);
        bigEar.rotation.set(0, sgn > 0 ? Math.PI : 0, Math.PI * 0.38);
      }
    }
    return tGrp;
  });

  const sparks = [];
  for (let i = 0; i < 36; i++) {
    const sp = add(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({
      color: i % 2 ? '#ffe27a' : '#ffffff', side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }), (R() - .5) * 11, 0.6 + R() * 3.0, (R() - .5) * 2.2, grp, { cast: false });
    sp.userData.ndSkip = true; sp.renderOrder = 5; sp.oy = sp.position.y; sp.ph = R() * 6.28;
    sparks.push(sp);
  }
  return { group: grp, trophies, sparks };
}

export function buildGalaStage(x) {
  const R = P.rng(77), gala = G(x);
  // Rich indigo-velvet auditorium floor & pleated stage backdrop (never crushed black)
  bx(gala, 18, .2, 16, TM(P.marble(10), 6, 6, { color: '#282b42' }), 0, -.1, 0);
  bx(gala, 18, 8.0, .3, TM(P.plaster(8, 225), 5, 2, { color: '#21253c' }), 0, 4.0, -5.4);
  for (let i = -6; i <= 6; i++) {
    rbx(gala, 0.55, 7.4, 0.22, i % 2 ? '#262b46' : '#2d3352', i * 1.15, 3.7, -5.15, 0.06);
  }
  for (const gx of [-3.6, -1.8, 1.8, 3.6]) rbx(gala, 0.09, 6.8, 0.26, '#b89242', gx, 3.5, -5.05, 0.02);

  // Elevated Ballon d'Or Stage Podium at z = -2.6
  cshad(gala, 0, 0, -2.6, 5.8, 3.2, 0.52);
  cy(gala, 2.65, 2.85, 0.62, '#2d2640', 0, 0.31, -2.6, 36);
  cy(gala, 2.70, 2.70, 0.07, '#d6ae54', 0, 0.63, -2.6, 36);
  sunBeam(gala, -0.85, 4.2, -2.6, 2.2, 5.8, 0.14, 0, -0.22, '#fff0c4', 0.18);
  sunBeam(gala, 0.85, 4.2, -2.6, 2.2, 5.8, 0.14, 0, 0.22, '#ffffff', 0.14);
  warmPool(gala, 0, 3.2, -2.2, 0.67, 1.85, '#ffdf92', 1.85, 0.35);

  // 3D Ballon d'Or Trophy (Golden Football on sculpted pyrite base)
  const ballonGrp = new THREE.Group(); gala.add(ballonGrp);
  cy(ballonGrp, 0.15, 0.21, 0.14, '#8f6d2c', 0, 0.07, 0, 9);
  cy(ballonGrp, 0.11, 0.17, 0.12, '#b88d38', 0, 0.18, 0, 7);
  add(new THREE.SphereGeometry(0.21, 22, 18), C('#ffd24c'), 0, 0.40, 0, ballonGrp);
  const seamRing = add(new THREE.TorusGeometry(0.212, 0.012, 8, 24), C('#c9972c'), 0, 0.40, 0, ballonGrp);
  seamRing.rotation.x = 0.7;

  // 24 Camera Flashbulb Starbursts in auditorium background & mid-ground
  const flashes = [];
  for (let i = 0; i < 24; i++) {
    const fg = new THREE.Group();
    fg.position.set((R() - .5) * 9.5, 1.1 + R() * 3.8, -4.7 + R() * 1.4);
    gala.add(fg);
    const halo = add(new THREE.PlaneGeometry(0.65, 0.65), new THREE.MeshBasicMaterial({
      map: P.tex(P.radial('255,248,220', 0.72)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }), 0, 0, 0, fg, { cast: false });
    halo.userData.ndSkip = true; halo.renderOrder = 5;
    for (let r = 0; r < 2; r++) {
      const ray = add(new THREE.PlaneGeometry(0.035, 0.56), new THREE.MeshBasicMaterial({
        color: '#ffffff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      }), 0, 0, 0.01, fg, { cast: false });
      ray.rotation.z = r * Math.PI / 2; ray.userData.ndSkip = true; ray.renderOrder = 5;
    }
    fg.ph = i * 2.37;
    flashes.push(fg);
  }

  // Front-Row Velvet Gala Seats at z = +1.10 (center chair for Ronaldo + flanking chairs)
  for (const cx_ of [-1.28, 0, 1.28]) {
    cshad(gala, cx_, 0, 1.10, 1.05, 0.95, 0.48);
    rbx(gala, 0.76, 0.14, 0.68, '#54263b', cx_, 0.43, 1.10, 0.04); // seat cushion
    rbx(gala, 0.76, 0.86, 0.15, '#472033', cx_, 0.88, 0.80, 0.05); // seat backrest
    for (const sx of [-0.39, 0.39]) {
      rbx(gala, 0.10, 0.48, 0.66, '#2d324a', cx_ + sx, 0.44, 1.10, 0.03); // side panel
      rbx(gala, 0.11, 0.07, 0.68, '#8c6848', cx_ + sx, 0.67, 1.12, 0.025); // wood armrest
    }
  }

  // Dedicated warm fill/key light on Ronaldo & his hand so the hand + plastic bottle close-up is bright & clear!
  const handKeyL = new THREE.PointLight('#fff2dc', 1.95, 4.2, 1.4);
  handKeyL.position.set(0.65, 1.28, 2.25);
  gala.add(handKeyL);
  sunBeam(gala, 0.32, 1.95, 1.35, 0.95, 2.6, 0.12, 0, 0.14, '#ffe9c4', 0.11);

  // Sculpted 3D Right Hand + Connected Clear-Blue Plastic Water Bottle on Ronaldo's right armrest
  const handBottleGrp = new THREE.Group();
  handBottleGrp.position.set(0.35, 0.76, 1.34);
  gala.add(handBottleGrp);

  // Tuxedo sleeve + white shirt cuff extending from Ronaldo's right shoulder/armrest
  const sleeve = rbx(handBottleGrp, 0.15, 0.14, 0.44, '#202536', 0.045, 0.03, -0.24, 0.045);
  sleeve.rotation.x = 0.22; sleeve.rotation.y = -0.14;
  rbx(handBottleGrp, 0.13, 0.12, 0.07, '#f2f1ec', 0.02, 0.005, -0.03, 0.03);
  // Sculpted palm on right side of bottle
  rbx(handBottleGrp, 0.095, 0.14, 0.13, '#d9a270', 0.048, -0.005, 0.055, 0.038);

  // Connected segmented plastic water bottle (waist crushes inward cleanly while top & bottom remain connected!)
  const bottleGrp = new THREE.Group(); bottleGrp.position.set(-0.012, 0.015, 0.08); handBottleGrp.add(bottleGrp);
  const bBot = cy(bottleGrp, 0.056, 0.056, 0.095, '#6bb8e6', 0, -0.108, 0, 18);
  const bLow = cy(bottleGrp, 0.052, 0.056, 0.078, '#8ad0f5', 0, -0.028, 0, 16);
  const bMid = cy(bottleGrp, 0.052, 0.052, 0.078, '#2362ba', 0, 0.042, 0, 16); // royal-blue label band
  const bUpper = new THREE.Group(); bUpper.position.set(0, 0.078, 0); bottleGrp.add(bUpper);
  const bTop = cy(bUpper, 0.045, 0.052, 0.070, '#98d7f7', 0, 0.032, 0, 16);
  const bNeck = cy(bUpper, 0.023, 0.044, 0.046, '#b4e3fc', 0, 0.088, 0, 16);
  const bCap = cy(bUpper, 0.026, 0.026, 0.030, '#f0f4fa', 0, 0.124, 0, 16);
  // Subtle diagonal white stress-crease lines right on the crushed waist (no sticking-out spikes!)
  const creases = [-1, 1].map((s, idx) => {
    const cr = rbx(bottleGrp, 0.008, 0.088, 0.072, '#d8f2ff', s * 0.022, 0.008 + idx * 0.012, 0.012, 0.003);
    cr.rotation.z = s * 0.28; cr.visible = false;
    return cr;
  });

  // 4 Articulated 3D fingers wrapping cleanly across the front of the bottle + 1 thumb on top-right
  const fingers = [0.054, 0.018, -0.018, -0.054].map((fy) => {
    const fg = new THREE.Group(); fg.position.set(-0.054, fy, 0.08); handBottleGrp.add(fg);
    rbx(fg, 0.088, 0.029, 0.034, '#d9a270', 0.030, 0, 0.040, 0.013);
    rbx(fg, 0.052, 0.027, 0.030, '#c78c59', -0.012, 0, 0.020, 0.011).rotation.y = 0.58;
    return fg;
  });
  const thumb = new THREE.Group(); thumb.position.set(0.052, 0.052, 0.08); handBottleGrp.add(thumb);
  rbx(thumb, 0.034, 0.032, 0.085, '#d9a270', -0.012, 0.008, 0.022, 0.013).rotation.y = -0.45;

  function updateBottleCrush(u) {
    const sq = Math.min(1, Math.max(0, u));
    bMid.scale.set(1 - sq * 0.52, 1 - sq * 0.05, 1 + sq * 0.26);
    bLow.scale.set(1 - sq * 0.42, 1 - sq * 0.04, 1 + sq * 0.20);
    bTop.scale.set(1 - sq * 0.24, 1, 1 + sq * 0.12);
    bUpper.position.y = 0.078 - sq * 0.012;
    bUpper.rotation.z = sq * 0.11;
    bUpper.rotation.x = sq * 0.06;
    bottleGrp.rotation.z = sq * 0.05;
    creases.forEach((cr, idx) => {
      cr.visible = sq > 0.22;
      cr.position.x = (idx ? 1 : -1) * (0.030 - sq * 0.012);
    });
    fingers.forEach((fg, idx) => {
      fg.position.x = -0.056 + sq * 0.024;
      fg.rotation.y = 0.08 + sq * (0.26 + idx * 0.02);
    });
    thumb.position.x = 0.054 - sq * 0.022;
    thumb.rotation.y = -0.14 - sq * 0.28;
  }
  updateBottleCrush(0);

  return { group: gala, ballonGrp, flashes, handBottleGrp, updateBottleCrush };
}

// ============================================================================
// EPISODE 4 EXTENSIONS: DARK LOCKER SHIRT/NEWSPAPER, CONTRACT STAMP, WAR-TABLE,
//                       4 ACHIEVEMENT SLABS, WEMBLEY BRACKET & PLAYERS' TUNNEL
// ============================================================================
export function buildEp4LockerProps(lock) {
  // Cool moody blue-steel overhead spotlight beam in darkened locker room
  sunBeam(lock, 0, 2.55, 0.5, 1.85, 4.2, 0.10, 0, 0, '#9ec0ff', 0.14);
  add(new THREE.PlaneGeometry(1.56, 2.74), new THREE.MeshBasicMaterial({ color: '#171f36', fog: false }), 0, 1.36, -2.80, lock, { cast: false });

  // 3D Real Madrid White #7 Jersey (sculpted torso + sleeves + gold shoulder stripes + navy "7")
  const shirt7Grp = new THREE.Group(); lock.add(shirt7Grp);
  rbx(shirt7Grp, 0.56, 0.055, 0.68, '#eceef6', 0, 0, 0, 0.022);
  for (const sgn of [-1, 1]) {
    const sl = rbx(shirt7Grp, 0.26, 0.048, 0.24, '#e6e9f2', sgn * 0.36, -0.004, -0.18, 0.018);
    sl.rotation.y = sgn * -0.36;
    rbx(shirt7Grp, 0.22, 0.058, 0.035, '#d4ac3a', sgn * 0.32, 0.004, -0.27, 0.01);
  }
  const shTex = cv(256, 300, (c) => {
    c.fillStyle = '#eef0f7'; c.fillRect(0, 0, 256, 300);
    c.strokeStyle = '#d4ac3a'; c.lineWidth = 10;
    c.beginPath(); c.arc(128, 16, 44, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = '#1d2b5c'; c.font = '900 164px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('7', 128, 168);
  });
  const numPl = add(new THREE.PlaneGeometry(0.46, 0.54), BASIC(shTex), 0, 0.031, 0.02, shirt7Grp, { cast: false });
  numPl.rotation.x = -Math.PI / 2;

  // 3D Broadsheet Newspaper: "THE ULTIMATE BETRAYAL"
  const newsGrp = new THREE.Group(); lock.add(newsGrp);
  rbx(newsGrp, 1.04, 1.32, 0.042, '#ded7c5', 0, 0, 0, 0.014);
  rbx(newsGrp, 1.00, 1.28, 0.048, '#ede7d8', 0, 0, 0.003, 0.012);
  const nwTex = cv(720, 920, (c) => {
    c.fillStyle = '#efe9da'; c.fillRect(0, 0, 720, 920);
    c.strokeStyle = '#26212c'; c.lineWidth = 8; c.strokeRect(18, 18, 684, 884);
    c.fillStyle = '#1e2233'; c.fillRect(34, 36, 652, 74);
    c.fillStyle = '#f2ede0'; c.font = '900 38px DejaVu Serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('FOOTBALL  CHRONICLE  •  SPECIAL', 360, 73);
    c.fillStyle = '#a81e32'; c.fillRect(34, 124, 652, 46);
    c.fillStyle = '#fff6e5'; c.font = '900 28px DejaVu Sans';
    c.fillText('BREAKING  TRANSFER  SHOCKWAVE', 360, 148);
    c.fillStyle = '#181422'; c.font = '900 74px DejaVu Sans';
    c.fillText('THE ULTIMATE', 360, 242);
    c.fillStyle = '#a81e32'; c.font = '900 92px DejaVu Sans';
    c.fillText('BETRAYAL', 360, 336);
    c.fillStyle = '#262b3f'; c.fillRect(54, 392, 612, 300);
    // Pure dark silhouette figure & #7? graphic inside newspaper photo box (strictly NO Barca colors revealed yet in Scene 1!)
    c.fillStyle = '#323a54'; c.fillRect(360, 392, 306, 300);
    c.fillStyle = '#12131c';
    c.beginPath(); c.arc(360, 495, 58, 0, 7); c.fill();
    c.beginPath(); c.roundRect(268, 558, 184, 134, 34); c.fill();
    c.fillStyle = '#ffd93b'; c.font = '900 96px DejaVu Sans'; c.fillText('7 ?', 360, 632);
    // Mock columns of newsprint lines
    c.fillStyle = '#5c5863';
    for (let col = 0; col < 2; col++) {
      for (let r = 0; r < 6; r++) c.fillRect(56 + col * 316, 720 + r * 24, r === 5 ? 210 : 288, 11);
    }
  });
  add(new THREE.PlaneGeometry(0.95, 1.22), BASIC(nwTex), 0, 0, 0.027, newsGrp, { cast: false });

  return { shirt7Grp, newsGrp };
}

export function buildEp4ContractProps(dark, blueRimL, redRimL, darkBlueBeam, darkRedBeam) {
  // Neutral cool desk pool so close-up contract & handshake faces are always >= 0.50 luma
  warmPool(dark, 0, 2.25, -1.10, 0.88, 1.55, '#dce6f7', 1.45, 0.22);

  // Thick rounded-edge 3D Contract Dossier on the boardroom desk (y = 0.875, z = -1.24)
  const contractGrp = new THREE.Group(); contractGrp.position.set(0, 0.875, -1.24); dark.add(contractGrp);
  rbx(contractGrp, 0.62, 0.032, 0.74, '#242940', 0, 0.016, 0, 0.014);
  rbx(contractGrp, 0.54, 0.068, 0.66, '#d4dce8', 0, 0.052, 0, 0.018);
  const ctTex = cv(512, 640, (c) => {
    c.fillStyle = '#d6deeb'; c.fillRect(0, 0, 512, 640);
    c.strokeStyle = '#8b97b0'; c.lineWidth = 6; c.strokeRect(18, 18, 476, 604);
    c.fillStyle = '#1e2640'; c.font = '900 36px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('PLAYER  CONTRACT', 256, 76);
    c.fillStyle = '#6f798f';
    for (let r = 0; r < 11; r++) c.fillRect(56, 118 + r * 34, r % 3 === 2 ? 290 : 400, 12);
    c.strokeStyle = '#3a4052'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(64, 556); c.lineTo(230, 556); c.moveTo(282, 556); c.lineTo(448, 556); c.stroke();
  });
  const ctPlane = add(new THREE.PlaneGeometry(0.50, 0.62), BASIC(ctTex), 0, 0.088, 0, contractGrp, { cast: false });
  ctPlane.rotation.x = -Math.PI / 2;

  // Red "NO RENEWAL" ink imprint on the contract page
  const stTex = cv(512, 200, (c) => {
    c.fillStyle = '#d6deeb'; c.fillRect(0, 0, 512, 200);
    c.strokeStyle = '#c81e32'; c.lineWidth = 12; c.strokeRect(14, 14, 484, 172);
    c.fillStyle = '#c81e32'; c.font = '900 60px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('NO RENEWAL', 256, 102);
  });
  const stampedMark = add(new THREE.PlaneGeometry(0.42, 0.165), BASIC(stTex), 0, 0.090, 0.08, contractGrp, { cast: false });
  stampedMark.rotation.x = -Math.PI / 2; stampedMark.rotation.z = -0.10; stampedMark.visible = false;

  // Heavy 3D Red-and-Steel Hand Stamp
  const stampGrp = new THREE.Group(); contractGrp.add(stampGrp);
  rbx(stampGrp, 0.34, 0.065, 0.16, '#8d99b0', 0, 0.035, 0, 0.016);
  rbx(stampGrp, 0.32, 0.025, 0.14, '#a81c30', 0, 0.008, 0, 0.008);
  cy(stampGrp, 0.042, 0.055, 0.13, '#8f1b2e', 0, 0.12, 0, 16);
  add(new THREE.SphereGeometry(0.062, 16, 14), C('#a81e34'), 0, 0.20, 0, stampGrp);

  function setBarcaLights(on, boost = 1) {
    blueRimL.intensity = on ? 2.8 * boost : 0;
    redRimL.intensity = on ? 2.7 * boost : 0;
    darkBlueBeam.visible = !!on;
    darkRedBeam.visible = !!on;
  }
  return { contractGrp, stampGrp, stampedMark, setBarcaLights };
}

export function buildEp4PitchProps(camp, scoreGrp) {
  // 1. UEFA Super Cup Defeat Scoreboard Face
  const scTex = cv(1024, 450, (c) => {
    c.fillStyle = '#141928'; c.fillRect(0, 0, 1024, 450);
    c.fillStyle = '#232c44'; c.fillRect(24, 22, 976, 68);
    c.fillStyle = '#b4c6e4'; c.font = '900 34px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('UEFA  SUPER  CUP  •  FULL  TIME', 512, 57);
    c.fillStyle = '#f2f4fa'; c.fillRect(46, 152, 22, 176); c.fillStyle = '#d6ae54'; c.fillRect(68, 152, 22, 176);
    c.fillStyle = '#2d4b82'; c.fillRect(934, 152, 22, 176); c.fillStyle = '#1a2438'; c.fillRect(956, 152, 22, 176);
    c.fillStyle = '#eef2fa'; c.font = '900 92px DejaVu Sans';
    c.textAlign = 'left'; c.fillText('RMA', 108, 246);
    c.textAlign = 'right'; c.fillText('OPP', 916, 246);
    c.textAlign = 'center'; c.font = '900 146px DejaVu Sans';
    c.fillStyle = '#9aa8bf'; c.fillText('0', 408, 250);
    c.fillStyle = '#ffd93b'; c.fillText('-', 512, 244);
    c.fillStyle = '#ff4f5e'; c.fillText('1', 616, 250);
    c.fillStyle = '#b82838'; c.fillRect(260, 366, 504, 48);
    c.fillStyle = '#fff6ea'; c.font = '900 28px DejaVu Sans'; c.fillText('SUPER  CUP  DEFEAT', 512, 391);
  });
  const superFace = add(new THREE.PlaneGeometry(3.86, 1.68), BASIC(scTex), 0, 0, 0.222, scoreGrp, { cast: false });
  superFace.visible = false;
  const setSuperCupScore = (on) => { superFace.visible = !!on; };

  // 2. Scene 4: 3D Tactical War-Table ("sa bàn 3D") suspended cleanly at y = 5.4 for top-down dive transition!
  const warTableGrp = new THREE.Group(); warTableGrp.position.set(0, 5.4, -2.5); camp.add(warTableGrp);
  rbx(warTableGrp, 3.30, 0.22, 4.60, '#232a40', 0, -0.11, 0, 0.08);
  rbx(warTableGrp, 2.96, 0.06, 4.24, '#3e7d52', 0, 0.02, 0, 0.03);
  const wtPitch = cv(512, 768, (c) => {
    c.fillStyle = '#3b784e'; c.fillRect(0, 0, 512, 768);
    for (let s = 0; s < 12; s++) { if (s % 2) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, s * 64, 512, 64); } }
    c.strokeStyle = 'rgba(235,242,250,0.75)'; c.lineWidth = 6;
    c.strokeRect(28, 28, 456, 712);
    c.beginPath(); c.moveTo(28, 384); c.lineTo(484, 384); c.stroke();
    c.beginPath(); c.arc(256, 384, 72, 0, 7); c.stroke();
    c.strokeRect(136, 28, 240, 110); c.strokeRect(136, 630, 240, 110);
  });
  const wtPl = add(new THREE.PlaneGeometry(2.86, 4.14), BASIC(wtPitch), 0, 0.055, 0, warTableGrp, { cast: false });
  wtPl.rotation.x = -Math.PI / 2;
  // Miniature parked-bus steel block + 3 Barca counter tokens (#6, #8, #7) + 3 3D Red Arrows!
  rbx(warTableGrp, 1.35, 0.18, 0.34, '#243a6b', 0, 0.14, 1.48, 0.04);
  rbx(warTableGrp, 1.37, 0.07, 0.36, '#a50044', 0, 0.22, 1.48, 0.02);
  for (const [tx, tz, num] of [[-0.45, 0.95, '6'], [0.48, 0.05, '8'], [-0.15, -1.05, '7']]) {
    cy(warTableGrp, 0.16, 0.18, 0.10, num === '7' ? '#d4a638' : '#a50044', tx, 0.10, tz, 18);
    const tk = add(new THREE.PlaneGeometry(0.24, 0.24), BASIC(sign(num, '#1a2442', '#ffd93b', 128, 128, 76)), tx, 0.155, tz, warTableGrp, { cast: false });
    tk.rotation.x = -Math.PI / 2;
  }
  // 3 3D Red Tactical Arrows (Xavi -> Iniesta -> CR7 -> Goal)
  const mkArrow = (x0, z0, x1, z1) => {
    const ag = new THREE.Group(); warTableGrp.add(ag);
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    ag.position.set(x0, 0.09, z0); ag.rotation.y = ang;
    rbx(ag, 0.11, 0.045, Math.max(0.1, len - 0.26), '#ff3248', 0, 0, (len - 0.26) / 2, 0.015);
    const tip = add(new THREE.ConeGeometry(0.16, 0.28, 3), new THREE.MeshBasicMaterial({ color: '#ff3248', fog: false }), 0, 0, len - 0.12, ag, { cast: false });
    tip.rotation.x = Math.PI / 2;
    return ag;
  };
  const warArrows = [
    mkArrow(-0.45, 0.85, 0.44, 0.15),
    mkArrow(0.44, 0.00, -0.14, -0.95),
    mkArrow(-0.14, -1.10, -0.05, -1.88),
  ];

  // 3. Scene 4: Blazing 3D Fireball + Fiery Missile Trail + Bowed Goal Net
  const fireBallGrp = new THREE.Group(); camp.add(fireBallGrp);
  makeFootball(fireBallGrp);
  add(new THREE.SphereGeometry(0.26, 16, 12), new THREE.MeshBasicMaterial({
    color: '#ff6a1a', transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0, 0, fireBallGrp, { cast: false }).userData.ndSkip = true;
  const fireHalo = add(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('255,140,40', 0.72)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0, 0, fireBallGrp, { cast: false });
  fireHalo.userData.ndSkip = true;

  const fireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.34, -4.60),
    new THREE.Vector3(-0.18, 0.88, -7.20),
    new THREE.Vector3(0.15, 1.48, -9.85),
    new THREE.Vector3(0.42, 1.72, -13.35),
  ]);
  const fireCoreGeo = new THREE.TubeGeometry(fireCurve, 72, 0.075, 10, false);
  const fireGlowGeo = new THREE.TubeGeometry(fireCurve, 72, 0.20, 10, false);
  const fireTotalIdx = fireCoreGeo.index.count;
  const fireCore = add(fireCoreGeo, new THREE.MeshBasicMaterial({ color: '#ffe082', fog: false }), 0, 0, 0, camp, { cast: false });
  const fireGlow = add(fireGlowGeo, new THREE.MeshBasicMaterial({ color: '#ff521c', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0, 0, camp, { cast: false });
  fireCore.userData.ndSkip = fireGlow.userData.ndSkip = true; fireCore.renderOrder = 5; fireGlow.renderOrder = 4;

  // Bulging/Stretched Goal Net pocket when fireball rips into net at (0.42, 1.72, -12.9 -> -13.75)
  const bowedNetGrp = new THREE.Group(); bowedNetGrp.position.set(0.42, 1.65, -12.9); camp.add(bowedNetGrp);
  for (let r = 1; r <= 5; r++) {
    const u = r / 5;
    const rg = add(new THREE.TorusGeometry(1.15 * (1 - u * 0.65), 0.015, 6, 20), new THREE.MeshBasicMaterial({ color: '#e6ecf5' }), 0, 0, -u * 0.92, bowedNetGrp, { cast: false });
    rg.userData.ndSkip = true;
  }

  // 4. Scene 5: 4 Thick Rounded-Edge 3D Achievement Monolith Slabs ("45 GOALS", "LA LIGA", "BAR 4-0 BAY", "BAR 3-0 CHE")
  const cardSpecs = [
    ['45 GOALS', 'SEASON  TOTAL', '#9c1e38', '#223666', -4.5],
    ['LA LIGA', 'CHAMPIONS  RECLAIMED', '#8f6c1e', '#1e2c54', -1.5],
    ['BAR 4-0 BAY', 'EUROPE  CRUSHED', '#9c1e38', '#1d243b', 1.5],
    ['BAR 3-0 CHE', 'TOTAL  DESTRUCTION', '#1f3d7a', '#7a1c34', 4.5],
  ];
  const achCards = cardSpecs.map(([big, sub, cTop, cBot, cx_]) => {
    const cg = new THREE.Group(); cg.position.set(cx_, 0, -4.2); camp.add(cg);
    cshad(cg, 0, 0, 0, 1.85, 0.95, 0.48);
    rbx(cg, 1.66, 2.18, 0.24, '#23293d', 0, 1.15, 0, 0.08);
    rbx(cg, 1.54, 2.06, 0.26, '#d6ae54', 0, 1.15, 0.006, 0.065);
    const tex = cv(640, 860, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 860);
      gr.addColorStop(0, cTop); gr.addColorStop(1, cBot);
      c.fillStyle = gr; c.fillRect(0, 0, 640, 860);
      c.strokeStyle = '#f0ca62'; c.lineWidth = 12; c.strokeRect(18, 18, 604, 824);
      c.fillStyle = 'rgba(16,20,34,0.68)'; c.fillRect(34, 48, 572, 82);
      c.fillStyle = '#ffd93b'; c.font = '900 32px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(sub, 320, 90);
      // Barca stripe accent bar (no logo)
      c.fillStyle = '#004d98'; c.fillRect(170, 210, 150, 22);
      c.fillStyle = '#a50044'; c.fillRect(320, 210, 150, 22);
      c.fillStyle = '#f5f7fc'; c.font = big.length > 9 ? '900 80px DejaVu Sans' : '900 96px DejaVu Sans';
      c.fillText(big, 320, 445);
      c.fillStyle = '#ffd93b'; c.fillRect(140, 620, 360, 10);
    });
    add(new THREE.PlaneGeometry(1.42, 1.92), BASIC(tex), 0, 1.15, 0.142, cg, { cast: false });
    return cg;
  });

  return {
    setSuperCupScore, warTableGrp, warArrows, fireBallGrp, fireCurve,
    fireCore, fireGlow, fireCoreGeo, fireGlowGeo, fireTotalIdx, bowedNetGrp, achCards
  };
}

export function buildWembleyBracket(x) {
  const grp = G(x);
  bx(grp, 22, .2, 18, TM(P.marble(10), 8, 6, { color: '#212a46' }), 0, -.1, 0);
  bx(grp, 22, 9.0, .3, TM(P.plaster(8, 220), 6, 2, { color: '#1b233d' }), 0, 4.5, -6.2);

  // Iconic Wembley Stadium Arch glowing across upper backdrop!
  const arch = add(new THREE.TorusGeometry(4.8, 0.11, 12, 48, Math.PI * 0.82), new THREE.MeshBasicMaterial({ color: '#e6c86e', fog: false }), 0, 2.1, -5.6, grp, { cast: false });
  arch.rotation.z = Math.PI * 0.09;
  rbx(grp, 8.6, 0.95, 0.45, '#263152', 0, 0.48, -5.6, 0.05);

  // Illuminated 3D Tournament Bracket Pathways on the floor & upright bracket tree wall
  const mkPathMat = (col) => new THREE.MeshBasicMaterial({ color: col, fog: false });
  const mReal = mkPathMat('#e8ecf7'), mGold = mkPathMat('#f0c84b'), mBarca = mkPathMat('#c92a48');
  // Left Real Madrid bracket branch on floor (z = +3.6 -> -2.6, stepping inward from x = -2.2 to -0.85)
  rbx(grp, 0.22, 0.04, 2.8, mReal, -1.95, 0.02, 2.2, 0.01);
  rbx(grp, 1.32, 0.04, 0.22, mGold, -1.40, 0.02, 0.8, 0.01);
  rbx(grp, 0.22, 0.04, 2.8, mReal, -0.85, 0.02, -0.5, 0.01);
  // Right Barcelona bracket branch on floor
  rbx(grp, 0.22, 0.04, 2.8, mBarca, 1.95, 0.02, 2.2, 0.01);
  rbx(grp, 1.32, 0.04, 0.22, '#3b78ff', 1.40, 0.02, 0.8, 0.01);
  rbx(grp, 0.22, 0.04, 2.8, mBarca, 0.85, 0.02, -0.5, 0.01);

  // Upright 3D Bracket Tree Board behind the Wembley Final Pedestal (z = -4.2)
  for (const sgn of [-1, 1]) {
    const col = sgn < 0 ? '#dfe6f6' : '#d6324c';
    for (const [bx_, by_, bw, bh] of [[sgn * 2.55, 1.45, 0.95, 0.10], [sgn * 2.55, 2.35, 0.95, 0.10], [sgn * 2.08, 1.90, 0.10, 1.00], [sgn * 1.55, 1.90, 1.05, 0.10], [sgn * 1.05, 2.45, 0.10, 1.20], [sgn * 0.58, 3.00, 0.95, 0.11]]) {
      rbx(grp, bw, bh, 0.08, col, bx_, by_, -4.35, 0.015);
    }
  }

  // Central Golden Wembley Final Pedestal + 3D Champions League Trophy ("Big Ears")
  cshad(grp, 0, 0, -3.1, 2.1, 2.1, 0.50);
  cy(grp, 0.82, 0.92, 0.22, '#222c4a', 0, 0.11, -3.1, 28);
  cy(grp, 0.62, 0.68, 1.02, '#293559', 0, 0.72, -3.1, 28);
  cy(grp, 0.68, 0.68, 0.09, '#efc838', 0, 1.26, -3.1, 28);
  const ucl = new THREE.Group(); ucl.position.set(0, 1.31, -3.1); grp.add(ucl);
  cy(ucl, 0.24, 0.28, 0.11, '#adb9cf', 0, 0.055, 0, 22);
  cy(ucl, 0.14, 0.22, 0.26, '#b8c4da', 0, 0.24, 0, 22);
  cy(ucl, 0.26, 0.15, 0.52, '#c6d1e6', 0, 0.63, 0, 26);
  cy(ucl, 0.33, 0.21, 0.24, '#ccd6ea', 0, 1.15, 0, 26);
  cy(ucl, 0.34, 0.33, 0.05, '#e2b62c', 0, 1.28, 0, 26);
  for (const sgn of [-1, 1]) {
    const ear = add(new THREE.TorusGeometry(0.26, 0.034, 10, 26, Math.PI * 1.24), C('#c4cfe4'), sgn * 0.21, 1.04, 0, ucl);
    ear.rotation.set(0, sgn > 0 ? Math.PI : 0, Math.PI * 0.38);
  }

  // Two 3D Club-Color Shields WITHOUT real logos (Left: White/Gold Real colors, Right: Blue/Garnet Barca colors)
  const mkShield = (sx, isBarca) => {
    const sg = new THREE.Group(); sg.position.set(sx, 2.05, -3.45); grp.add(sg);
    rbx(sg, 0.92, 1.12, 0.12, '#d8b03c', 0, 0, 0, 0.08);
    const st = cv(256, 320, (c) => {
      if (isBarca) {
        c.fillStyle = '#004d98'; c.fillRect(0, 0, 256, 320);
        c.fillStyle = '#a50044'; for (let x0 = 0; x0 < 256; x0 += 64) c.fillRect(x0, 0, 32, 320);
        c.fillStyle = '#e8c458'; c.fillRect(0, 136, 256, 26);
      } else {
        c.fillStyle = '#f0f2f8'; c.fillRect(0, 0, 256, 320);
        c.strokeStyle = '#3c4f8a'; c.lineWidth = 36;
        c.beginPath(); c.moveTo(-20, 50); c.lineTo(276, 270); c.stroke();
        c.strokeStyle = '#d8ae3a'; c.lineWidth = 18;
        c.beginPath(); c.moveTo(-20, 22); c.lineTo(276, 242); c.stroke();
      }
      c.strokeStyle = '#241c2c'; c.lineWidth = 14; c.strokeRect(8, 8, 240, 304);
    });
    add(new THREE.PlaneGeometry(0.80, 0.98), BASIC(st), 0, 0, 0.068, sg, { cast: false });
    return sg;
  };
  const realShield = mkShield(-0.94, false);
  const barcaShield = mkShield(0.94, true);

  const apexBeam1 = sunBeam(grp, -0.7, 4.4, -3.1, 2.0, 5.6, 0.12, 0, -0.2, '#e8f0ff', 0.16);
  const apexBeam2 = sunBeam(grp, 0.7, 4.4, -3.1, 2.0, 5.6, 0.12, 0, 0.2, '#ffffff', 0.13);
  const apexSpot = new THREE.PointLight('#e4eeff', 2.4, 8.5, 1.3); apexSpot.position.set(0, 3.2, -2.0); grp.add(apexSpot);

  function setBracketGlow(apexOn, realOn, barcaOn) {
    apexBeam1.visible = apexBeam2.visible = apexOn;
    apexSpot.intensity = apexOn ? 2.4 : 0.6;
    realShield.scale.setScalar(realOn ? 1.06 : 0.86);
    barcaShield.scale.setScalar(barcaOn ? 1.06 : 0.86);
  }
  return { group: grp, realShield, barcaShield, apexSpot, setBracketGlow };
}

export function buildTunnel(x) {
  const tun = G(x);
  // Concrete tunnel floor, ceiling & ribbed walls (slate-navy #222940 so shadows stay >= 18/255)
  bx(tun, 4.4, .2, 16, TM(P.marble(10), 3, 8, { color: '#262d42' }), 0, -.1, -2);
  bx(tun, 4.4, .25, 16, '#1e2438', 0, 3.65, -2);
  for (const sgn of [-1, 1]) {
    bx(tun, .3, 3.8, 16, TM(P.plaster(8, 225), 2, 5, { color: '#232a40' }), sgn * 2.15, 1.8, -2);
    for (let z = -8.5; z <= 3.5; z += 1.5) {
      rbx(tun, 0.14, 3.65, 0.24, '#2c3550', sgn * 1.98, 1.8, z, 0.03);
    }
    // Subtle safety line along lower tunnel wall
    rbx(tun, 0.04, 0.10, 15.5, sgn < 0 ? '#3a5fa8' : '#9c2640', sgn * 1.97, 0.95, -2, 0.01);
  }
  // Distant Wembley pitch tunnel exit light far in background (z = -9.6)
  add(new THREE.PlaneGeometry(3.8, 3.4), new THREE.MeshBasicMaterial({ color: '#38466e', fog: false }), 0, 1.75, -9.6, tun, { cast: false });

  // Industrial overhead ceiling strip lights casting angled pools (half-lit chiaroscuro on Ronaldo!)
  for (const lz of [-5.2, -2.2, 0.8]) {
    rbx(tun, 1.35, 0.10, 0.28, '#384159', 0, 3.48, lz, 0.02);
    add(new THREE.PlaneGeometry(1.18, 0.18), new THREE.MeshBasicMaterial({ color: '#e6f0ff', fog: false }), 0, 3.42, lz, tun, { cast: false }).rotation.x = Math.PI / 2;
  }
  // Offset overhead light beam hitting ONLY the left/lit half of the tunnel where Ronaldo steps half into the light!
  sunBeam(tun, -0.52, 2.35, 0.55, 1.35, 3.6, 0.06, 0, -0.14, '#dce8ff', 0.15);
  const halfKeyL = new THREE.PointLight('#e4eeff', 1.75, 5.2, 1.5); halfKeyL.position.set(-0.95, 2.45, 1.65); tun.add(halfKeyL);

  // Blood-Red Eye PointLight + 3D Crimson Eye-Flare Halos
  const redEyeL = new THREE.PointLight('#ff182c', 0, 3.5, 1.6); redEyeL.position.set(0, 1.48, 1.15); tun.add(redEyeL);
  const eyeFlares = [-0.085, 0.085].map((ex) => {
    const ef = add(new THREE.PlaneGeometry(0.42, 0.24), new THREE.MeshBasicMaterial({
      map: P.tex(P.radial('255,28,48', 0.78)), transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }), ex, 1.50, 0.82, tun, { cast: false });
    ef.userData.ndSkip = true; ef.renderOrder = 6; ef.visible = false;
    return ef;
  });
  function setTunnelRed(on, eyeX = 0, eyeY = 1.50, eyeZ = 0.78, pulse = 1) {
    redEyeL.intensity = on ? 2.4 * pulse : 0;
    eyeFlares.forEach((ef, idx) => {
      ef.visible = !!on;
      if (on) {
        ef.position.set(eyeX + (idx ? 0.088 : -0.088), eyeY, eyeZ + 0.04);
        ef.scale.setScalar(0.85 + 0.30 * pulse);
      }
    });
  }
  return { group: tun, redEyeL, setTunnelRed };
}

// ============================================================================
// EPISODE 5: DARK LOCKER ROOM PROPS — 3D ROUNDED PHONE ("WORLD CUP 2014") + DARK LOCKERS
// ============================================================================
export function buildEp5LockerProps(lock) {
  const ep5DarkGrp = new THREE.Group(); lock.add(ep5DarkGrp);

  // Darken the doorway and right-side locker wall behind Bench 2 (x = 3.85, z = -0.22)
  add(new THREE.PlaneGeometry(1.60, 2.78), new THREE.MeshBasicMaterial({ color: '#171f36', fog: false }), 0, 1.38, -2.78, ep5DarkGrp, { cast: false });
  bx(ep5DarkGrp, 7.6, 4.9, 0.14, '#1d243b', 3.9, 2.45, -2.68);
  // Dark-colored lockers behind Messi's bench (tủ đồ phòng thay đồ tối màu)
  [1.24, 2.10, 2.96, 3.82, 4.68, 5.54].forEach((lx) => {
    rbx(ep5DarkGrp, 0.80, 2.74, 0.46, '#232c45', lx, 1.37, -2.44, 0.025);
    rbx(ep5DarkGrp, 0.68, 2.26, 0.06, '#2b3654', lx, 1.44, -2.19, 0.015);
    // Subtle dark metallic vent slits + handle
    for (let v = 0; v < 3; v++) rbx(ep5DarkGrp, 0.42, 0.028, 0.02, '#181f33', lx, 2.26 - v * 0.07, -2.15, 0.005);
    rbx(ep5DarkGrp, 0.032, 0.16, 0.04, '#5a6b8f', lx + 0.24, 1.36, -2.14, 0.008);
  });

  // Smooth matte dark-slate floor rug & soft matte bench tabletop around Bench 2 (eliminates harsh vertical marble stripes at 1:22-1:26)
  bx(ep5DarkGrp, 5.2, 0.012, 4.4, '#1d2438', 3.65, 0.004, 0.25);
  const softWoodCv = cv(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, '#786152'); g.addColorStop(0.5, '#826a5a'); g.addColorStop(1, '#755e4f');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(52,38,28,0.06)';
    for (let y = 8; y < 256; y += 22) c.fillRect(0, y, 256, 4);
  });
  // Smooth matte wooden bench top shifted slightly back (z = -0.26, depth 0.44 -> front edge z = -0.04) so seated Messi at z = +0.08 sits ON it without any bar cutting across him!
  rbx(ep5DarkGrp, 2.38, 0.032, 0.44, TM(softWoodCv, 1, 1, { color: '#9c8474' }), 3.85, 0.446, -0.26, 0.016);

  // 3D Rounded Smartphone on smooth matte wooden Bench 2 (surface y = 0.464)
  const phoneGrp = new THREE.Group();
  phoneGrp.position.set(3.26, 0.464, -0.18);
  phoneGrp.rotation.y = 0.24;
  ep5DarkGrp.add(phoneGrp);

  // Contact shadow on wooden bench
  cshad(phoneGrp, 0, 0.001, 0, 0.22, 0.36, 0.52);
  // Rounded 3D phone chassis with real thickness & chamfered metallic rim
  rbx(phoneGrp, 0.146, 0.017, 0.278, '#1a2133', 0, 0.0085, 0, 0.016);
  rbx(phoneGrp, 0.150, 0.007, 0.282, '#4a628c', 0, 0.0085, 0, 0.016);
  // Side hardware buttons
  rbx(phoneGrp, 0.008, 0.006, 0.034, '#627aa6', 0.075, 0.009, -0.045, 0.002);
  rbx(phoneGrp, 0.008, 0.006, 0.024, '#627aa6', -0.075, 0.009, -0.055, 0.002);
  rbx(phoneGrp, 0.008, 0.006, 0.024, '#627aa6', -0.075, 0.009, -0.022, 0.002);

  // Glowing Phone Screen displaying "WORLD CUP 2014"
  const screenTex = cv(320, 640, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 640);
    gr.addColorStop(0, '#0a234a'); gr.addColorStop(0.5, '#154d91'); gr.addColorStop(1, '#0b2752');
    c.fillStyle = gr; c.fillRect(0, 0, 320, 640);

    // Subtle radial cyan backlight
    const rg = c.createRadialGradient(160, 300, 18, 160, 300, 230);
    rg.addColorStop(0, 'rgba(130, 215, 255, 0.48)'); rg.addColorStop(1, 'rgba(20, 70, 140, 0)');
    c.fillStyle = rg; c.fillRect(0, 0, 320, 640);

    // Top status bar
    c.fillStyle = '#c8eaff'; c.font = '700 22px DejaVu Sans'; c.textAlign = 'left'; c.fillText('23:47', 22, 40);
    c.fillRect(256, 24, 38, 16); c.fillStyle = '#0e3062'; c.fillRect(260, 28, 22, 8);

    // Glowing notification card
    c.fillStyle = 'rgba(10, 28, 60, 0.84)';
    c.strokeStyle = '#7ad4ff'; c.lineWidth = 5;
    c.beginPath(); c.roundRect(18, 146, 284, 322, 26); c.fill(); c.stroke();

    // Small pill header
    c.fillStyle = '#2a85e0';
    c.beginPath(); c.roundRect(82, 178, 156, 40, 20); c.fill();
    c.fillStyle = '#ffffff'; c.font = '900 20px DejaVu Sans'; c.textAlign = 'center';
    c.fillText('NEW MESSAGE', 160, 205);

    // Main bold text: "WORLD CUP 2014"
    c.fillStyle = '#ffffff'; c.font = '900 48px DejaVu Sans';
    c.fillText('WORLD', 160, 292);
    c.fillText('CUP', 160, 350);
    c.fillStyle = '#80e0ff'; c.font = '900 72px DejaVu Sans';
    c.fillText('2014', 160, 434);

    // Bottom lock indicator bar
    c.fillStyle = 'rgba(195, 235, 255, 0.72)';
    c.beginPath(); c.roundRect(102, 598, 116, 10, 5); c.fill();
  });
  const screenMesh = add(new THREE.PlaneGeometry(0.126, 0.252), BASIC(screenTex), 0, 0.018, 0, phoneGrp, { cast: false });
  screenMesh.rotation.x = -Math.PI / 2;

  // Soft cold-blue additive glow hovering just over the screen
  const screenGlow = add(new THREE.PlaneGeometry(0.46, 0.62), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('96,195,255', 0.72)), transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0.024, 0, phoneGrp, { cast: false });
  screenGlow.rotation.x = -Math.PI / 2;
  screenGlow.userData.ndSkip = true;

  // Cold blue PointLights: one above phone lighting the bench, one casting upward cold blue glow on Messi's chin, cheeks & eyes
  const phoneLight = new THREE.PointLight('#4aa8ff', 0, 2.4, 1.6);
  phoneLight.position.set(3.26, 0.64, -0.06);
  ep5DarkGrp.add(phoneLight);

  const faceBlueLight = new THREE.PointLight('#52bcff', 0, 3.0, 1.3);
  faceBlueLight.position.set(3.92, 0.72, 0.58);
  ep5DarkGrp.add(faceBlueLight);

  function setPhoneGlow(on, intensity = 1.0) {
    ep5DarkGrp.visible = !!on;
    screenGlow.visible = !!on;
    phoneLight.intensity = on ? 1.05 * intensity : 0;
    faceBlueLight.intensity = on ? 1.65 * intensity : 0;
  }

  ep5DarkGrp.visible = false;
  return { ep5DarkGrp, phoneGrp, phoneLight, faceBlueLight, setPhoneGlow };
}

// ============================================================================
// EPISODE 5 SHARED SET (SCENES 1 & 6): WEMBLEY BARCELONA END + HELD WHITE #10 JERSEY + CONFETTI
// ============================================================================
export function buildWembleyEnd(x) {
  const wem = G(x);

  // Night Wembley grass pitch + crisp white touchline (no club logos / sponsors)
  bx(wem, 24, 0.2, 20, TM(P.grass(), 7, 6, { color: '#3b6b45' }), 0, -0.1, 1.5);
  bx(wem, 22, 0.014, 0.11, '#dce2ec', 0, 0.008, -1.65);

  // Dark rounded perimeter wall (zero logos/ads)
  rbx(wem, 22, 0.92, 0.26, '#1f263d', 0, 0.46, -2.15, 0.03);
  rbx(wem, 22, 0.07, 0.30, '#333f63', 0, 0.94, -2.15, 0.015);

  // Darkened Barcelona-End tiered stadium stands (dãy ghế khán đài phủ bóng tối)
  for (let row = 0; row < 10; row++) {
    const ry = 0.85 + row * 0.56;
    const rz = -2.85 - row * 0.82;
    rbx(wem, 22, 0.58, 0.84, row % 2 === 0 ? '#1c2238' : '#212842', 0, ry, rz, 0.02);
    const seatCol = (row % 3 === 1) ? '#3c2036' : '#223154';
    for (let sx = -7.5; sx <= 7.5; sx += 0.62) {
      rbx(wem, 0.44, 0.36, 0.10, seatCol, sx, ry + 0.38, rz - 0.18, 0.016);
    }
  }

  // Wembley dark overhead floodlight gantry + harsh dark blue-red floodlight beams
  rbx(wem, 22, 0.45, 0.65, '#191f33', 0, 7.6, -9.8, 0.03);
  for (const [fx, col] of [[-4.8, '#5588ff'], [-2.2, '#4a7dff'], [2.2, '#e04258'], [4.8, '#ff4d66']]) {
    rbx(wem, 1.15, 0.38, 0.22, '#222a44', fx, 7.25, -9.45, 0.02);
    add(new THREE.PlaneGeometry(0.95, 0.24), new THREE.MeshBasicMaterial({ color: col, fog: false }), fx, 7.25, -9.32, wem, { cast: false });
  }
  const blueBeam = sunBeam(wem, -2.2, 4.2, -5.2, 2.8, 8.2, 0.28, 0.22, -0.35, '#4680ff', 0.18);
  const redBeam = sunBeam(wem, 2.4, 4.2, -5.2, 2.8, 8.2, 0.28, -0.22, 0.35, '#e63e58', 0.17);
  // 2 Diagonal overhead Wembley hero spotlight beams (clearly visible in upper-left & upper-right of Scenes 1 & 6)
  const spotBeamL = sunBeam(wem, -1.65, 3.05, -0.85, 2.25, 5.4, 0.16, 0.12, -0.44, '#a8ceff', 0.34);
  const spotBeamR = sunBeam(wem, 1.55, 3.05, -0.85, 2.25, 5.4, 0.16, -0.12, 0.44, '#c0dcff', 0.30);
  if (spotBeamL) spotBeamL.visible = false;
  if (spotBeamR) spotBeamR.visible = false;

  // Moody blue-red Wembley rim point lights + radiant warm white-gold comeback floodlights (Scene 4-5)
  const blueRim = new THREE.PointLight('#427eff', 2.2, 14, 1.4); blueRim.position.set(-2.6, 2.8, -1.2); wem.add(blueRim);
  const redRim = new THREE.PointLight('#e63c58', 2.0, 14, 1.4); redRim.position.set(2.8, 2.6, -1.4); wem.add(redRim);
  const heroKey = new THREE.PointLight('#eef4ff', 1.15, 8, 1.5); heroKey.position.set(0.0, 2.3, 2.2); wem.add(heroKey);

  const goldKey = new THREE.PointLight('#fff9e6', 0, 26, 1.0); goldKey.position.set(3.5, 3.6, 2.2); wem.add(goldKey);
  const goldFill = new THREE.PointLight('#fff2cc', 0, 22, 1.1); goldFill.position.set(1.5, 3.2, 0.8); wem.add(goldFill);
  const goldBeam1 = sunBeam(wem, 3.2, 5.6, -2.6, 6.8, 9.5, 0.12, 0.04, -0.08, '#fffdf2', 0.14);
  const goldBeam2 = sunBeam(wem, 1.4, 5.6, -2.6, 5.5, 9.5, 0.12, -0.04, 0.06, '#fff8dc', 0.11);
  if (goldBeam1) goldBeam1.visible = false;
  if (goldBeam2) goldBeam2.visible = false;

  // ==================== 3D HELD WHITE REAL MADRID #10 JERSEY ("MESSI") ====================
  const heldShirt10Grp = new THREE.Group();
  wem.add(heldShirt10Grp);

  // Soft white-gold backlit rim halo behind jersey (phát viền sáng nhẹ)
  const shirtRimGlow = add(new THREE.PlaneGeometry(1.18, 1.12), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('215,232,255', 0.72)), transparent: true, opacity: 0.42,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0.02, -0.042, heldShirt10Grp, { cast: false });
  shirtRimGlow.userData.ndSkip = true;

  // Rounded 3D torso body (off-white #eceef6 so it stays crisp without blowing out colorqa)
  rbx(heldShirt10Grp, 0.56, 0.62, 0.048, '#eceef6', 0, 0, 0, 0.022);
  // Subtle dark plum edge backing for crisp cartoon outline silhouette
  rbx(heldShirt10Grp, 0.585, 0.642, 0.032, '#241726', 0, 0, -0.012, 0.024);
  // Rounded 3D sleeves angled cleanly outward + gold Real Madrid trim (NO logos, NO sponsors)
  for (const s of [-1, 1]) {
    const slv = new THREE.Group();
    slv.position.set(s * 0.34, 0.16, 0);
    slv.rotation.z = s * -0.34;
    heldShirt10Grp.add(slv);
    rbx(slv, 0.24, 0.20, 0.044, '#eceef6', 0, 0, 0, 0.020);
    rbx(slv, 0.258, 0.218, 0.028, '#241726', 0, 0, -0.012, 0.022);
    rbx(slv, 0.036, 0.205, 0.047, '#cfa83e', s * 0.10, 0, 0.002, 0.008);
  }
  // Gold neckline collar trim at top center
  rbx(heldShirt10Grp, 0.20, 0.042, 0.052, '#cfa83e', 0, 0.295, 0.002, 0.014);

  // Back-of-jersey crisp print: "MESSI" + "10" facing the camera / Barcelona end
  const jerseyBackTex = cv(512, 560, (c) => {
    c.fillStyle = '#eceef6'; c.fillRect(0, 0, 512, 560);
    const gL = c.createLinearGradient(0, 0, 512, 0);
    gL.addColorStop(0, 'rgba(30,42,74,0.10)'); gL.addColorStop(0.18, 'rgba(255,255,255,0)');
    gL.addColorStop(0.50, 'rgba(30,42,74,0.04)'); gL.addColorStop(0.82, 'rgba(255,255,255,0)');
    gL.addColorStop(1, 'rgba(30,42,74,0.12)');
    c.fillStyle = gL; c.fillRect(0, 0, 512, 560);

    // Subtle gold side piping
    c.fillStyle = '#cfa83e'; c.fillRect(10, 0, 14, 560); c.fillRect(488, 0, 14, 560);

    // Bold navy "MESSI" across upper back
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 88px DejaVu Sans';
    c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.fillStyle = '#1b295c';
    c.strokeText('MESSI', 256, 138); c.fillText('MESSI', 256, 138);

    // Huge bold navy "10" centered below
    c.font = '900 264px DejaVu Sans';
    c.lineWidth = 10; c.strokeStyle = '#ffffff'; c.fillStyle = '#1b295c';
    c.strokeText('10', 256, 368); c.fillText('10', 256, 368);
  });
  add(new THREE.PlaneGeometry(0.51, 0.56), BASIC(jerseyBackTex), 0, -0.01, 0.026, heldShirt10Grp, { cast: false });

  // Sculpted 3D cartoon wrists & balanced hands gripping TOP-LEFT & TOP-RIGHT shoulder seams symmetrically (ZERO clipping!)
  for (const s of [-1, 1]) {
    const handG = new THREE.Group();
    handG.position.set(s * 0.242, 0.292, 0.024);
    handG.rotation.z = s * 0.14;
    heldShirt10Grp.add(handG);
    // Wrist/forearm cuff coming cleanly from behind shoulder seam
    rbx(handG, 0.072, 0.088, 0.050, '#241726', s * 0.018, -0.020, -0.044, 0.022);
    rbx(handG, 0.056, 0.074, 0.046, '#ffd9b3', s * 0.018, -0.020, -0.040, 0.018);
    // Balanced palm & curled knuckles gripping top edge of jersey
    rbx(handG, 0.106, 0.086, 0.056, '#241726', 0, 0.004, -0.004, 0.024);
    rbx(handG, 0.088, 0.068, 0.058, '#ffd9b3', 0, 0.004, 0.002, 0.020);
    // Symmetrical inner thumb pad
    rbx(handG, 0.042, 0.036, 0.032, '#f2c399', -s * 0.024, -0.010, 0.024, 0.012);
  }

  // ==================== WHITE CONFETTI SYSTEM (SCENE 6: ~50% SMALLER, HIGHER COUNT, 3D ROTATION) ====================
  const confettiGrp = new THREE.Group(); wem.add(confettiGrp);
  const confetti = [];
  const confGeo = new THREE.PlaneGeometry(0.034, 0.017);
  const confMats = [
    new THREE.MeshBasicMaterial({ color: '#f2f5ff', side: THREE.DoubleSide, fog: false }),
    new THREE.MeshBasicMaterial({ color: '#d8e4ff', side: THREE.DoubleSide, fog: false }),
    new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false })
  ];
  let seed = 4242;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed >>> 8) / 16777216; };
  for (let i = 0; i < 260; i++) {
    const m = new THREE.Mesh(confGeo, confMats[i % 3]);
    m.userData.ndSkip = true;
    confettiGrp.add(m);
    const front = i < 135;
    confetti.push({
      m,
      x0: (rnd() - 0.5) * (front ? 3.2 : 5.4),
      y0: rnd() * 4.4,
      z0: front ? (0.35 + rnd() * 2.4) : (-1.8 + rnd() * 2.5),
      vy: 0.36 + rnd() * 0.38,
      swayA: 0.12 + rnd() * 0.18,
      swayF: 1.5 + rnd() * 2.2,
      ph: rnd() * 6.28,
      rx: 2.2 + rnd() * 4.5,
      ry: 1.8 + rnd() * 3.8,
      rz: 1.4 + rnd() * 3.0
    });
  }
  confettiGrp.visible = false;

  function updateConfetti(on, t) {
    confettiGrp.visible = !!on;
    if (!on) return;
    for (const c of confetti) {
      const y = ((c.y0 - t * c.vy) % 4.4 + 4.4) % 4.4 + 0.15;
      c.m.position.set(c.x0 + Math.sin(t * c.swayF + c.ph) * c.swayA, y, c.z0);
      c.m.rotation.set(t * c.rx + c.ph, t * c.ry + c.ph * 0.7, t * c.rz);
    }
  }

  function setWembleyLights(blueI = 2.2, redI = 2.0, keyI = 1.15, goldI = 0, spotOn = false) {
    blueRim.intensity = blueI;
    redRim.intensity = redI;
    heroKey.intensity = keyI;
    goldKey.intensity = goldI * 3.2;
    goldFill.intensity = goldI * 2.2;
    if (blueBeam) blueBeam.visible = blueI > 0.1 && goldI < 0.35;
    if (redBeam) redBeam.visible = redI > 0.1 && goldI < 0.35;
    if (goldBeam1) goldBeam1.visible = goldI > 0.15;
    if (goldBeam2) goldBeam2.visible = goldI > 0.15;
    if (spotBeamL) spotBeamL.visible = !!spotOn;
    if (spotBeamR) spotBeamR.visible = !!spotOn;
  }

  return { group: wem, heldShirt10Grp, shirtRimGlow, updateConfetti, setWembleyLights };
}

// ============================================================================
// EPISODE 5 REUSABLE 3D ROUNDED SCOREBOARD & MATCH CLOCK (FOR SCENES 2, 3, 4, 5)
// Usage: setMatchScore({ clock: '70:00', text: 'RMA (10 MEN) • 0 - 2', alert: true })
// ============================================================================
export function buildEp5Scoreboard(parent, x = 0, y = 2.0, z = -1.6) {
  const boardGrp = new THREE.Group();
  boardGrp.position.set(x, y, z);
  parent.add(boardGrp);

  // Rounded 3D main LED housing with real thickness & metallic bevel (proportioned cleanly for 9:16 portrait!)
  rbx(boardGrp, 2.24, 0.58, 0.14, '#181f33', 0, 0, 0, 0.032);
  rbx(boardGrp, 2.30, 0.64, 0.10, '#3d4d73', 0, 0, -0.014, 0.034);
  // Rounded 3D top match-clock pod
  rbx(boardGrp, 0.78, 0.30, 0.15, '#151b2e', 0, 0.42, 0.006, 0.025);
  rbx(boardGrp, 0.83, 0.35, 0.11, '#4a5c87', 0, 0.42, -0.011, 0.027);
  // Sleek rear stand-mount bracket ONLY (NO downward legs that could ever cross a goal or net!)
  rbx(boardGrp, 1.36, 0.22, 0.32, '#1e263d', 0, 0.02, -0.20, 0.02);

  // Dynamic CanvasTextures (only redraw when text changes)
  const clkCv = document.createElement('canvas'); clkCv.width = 256; clkCv.height = 112;
  const clkCtx = clkCv.getContext('2d');
  const clkTex = new THREE.CanvasTexture(clkCv); clkTex.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(0.68, 0.24), new THREE.MeshBasicMaterial({ map: clkTex, fog: false }), 0, 0.42, 0.084, boardGrp, { cast: false });

  const scrCv = document.createElement('canvas'); scrCv.width = 896; scrCv.height = 240;
  const scrCtx = scrCv.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(2.10, 0.48), new THREE.MeshBasicMaterial({ map: scrTex, fog: false }), 0, 0, 0.076, boardGrp, { cast: false });

  let lastKey = '';
  function setMatchScore({ clock = '70:00', text = 'RMA (10 MEN) • 0 - 2', alert = false, accent = '#ffd93b' } = {}) {
    const key = `${clock}|${text}|${alert}|${accent}`;
    if (key === lastKey) return;
    lastKey = key;

    // Draw clock pod
    clkCtx.fillStyle = '#0f1526'; clkCtx.fillRect(0, 0, 256, 112);
    clkCtx.strokeStyle = alert ? '#e8485a' : '#5872a8'; clkCtx.lineWidth = 6;
    clkCtx.strokeRect(6, 6, 244, 100);
    clkCtx.textAlign = 'center'; clkCtx.textBaseline = 'middle';
    clkCtx.font = '900 62px DejaVu Sans';
    clkCtx.fillStyle = alert ? '#ff6b7a' : '#f4f7ff';
    clkCtx.fillText(clock, 128, 58);
    clkTex.needsUpdate = true;

    // Draw main scoreboard
    const g = scrCtx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, '#131b30'); g.addColorStop(1, '#0d1324');
    scrCtx.fillStyle = g; scrCtx.fillRect(0, 0, 896, 240);
    scrCtx.strokeStyle = alert ? '#e8485a' : '#4a6296'; scrCtx.lineWidth = 8;
    scrCtx.strokeRect(8, 8, 880, 224);

    // Highlight "(10 MEN)" in bold crimson pill if present
    scrCtx.textAlign = 'center'; scrCtx.textBaseline = 'middle';
    if (text.includes('(10 MEN)')) {
      const [leftPart, rightPart] = text.split('(10 MEN)');
      scrCtx.font = '900 66px DejaVu Sans';
      scrCtx.fillStyle = '#f4f7ff';
      scrCtx.fillText(leftPart.trim(), 138, 122);

      // Crimson pill for "10 MEN"
      scrCtx.fillStyle = '#c9263a';
      scrCtx.beginPath(); scrCtx.roundRect(240, 62, 266, 118, 22); scrCtx.fill();
      scrCtx.strokeStyle = '#ff8a96'; scrCtx.lineWidth = 5; scrCtx.stroke();
      scrCtx.font = '900 54px DejaVu Sans'; scrCtx.fillStyle = '#ffffff';
      scrCtx.fillText('10 MEN', 373, 122);

      scrCtx.font = '900 72px DejaVu Sans'; scrCtx.fillStyle = accent;
      scrCtx.fillText(rightPart.trim(), 704, 122);
    } else {
      scrCtx.font = '900 74px DejaVu Sans';
      scrCtx.fillStyle = '#f4f7ff';
      scrCtx.fillText(text, 448, 122);
    }
    scrTex.needsUpdate = true;
  }

  setMatchScore({ clock: '70:00', text: 'RMA (10 MEN) • 0 - 2', alert: true });
  return { boardGrp, setMatchScore };
}

// ============================================================================
// EPISODE 5 SCENE 3 PROPS: REUSABLE SCOREBOARD + 3D ROUNDED RED CARD + DRIFTING "RONALDO!" STANDS TEXT
// ============================================================================
export function buildEp5Scene3Props(wem) {
  const s3Grp = new THREE.Group();
  wem.add(s3Grp);

  const { boardGrp, setMatchScore } = buildEp5Scoreboard(s3Grp, 2.55, 2.42, -1.72);

  // 3D Rounded Red Card with real thickness & glossy specular rim
  const redCardGrp = new THREE.Group();
  s3Grp.add(redCardGrp);
  rbx(redCardGrp, 0.25, 0.36, 0.018, '#dc2638', 0, 0, 0, 0.016);
  rbx(redCardGrp, 0.268, 0.378, 0.012, '#241726', 0, 0, -0.005, 0.018);
  add(new THREE.PlaneGeometry(0.18, 0.28), new THREE.MeshBasicMaterial({
    color: '#ff6b78', transparent: true, opacity: 0.22, fog: false
  }), -0.015, 0.015, 0.011, redCardGrp, { cast: false });
  redCardGrp.visible = false;

  // Faded drifting "RONALDO!" visual-only chant typography floating across the darkened Barcelona stands
  const chantGrp = new THREE.Group();
  s3Grp.add(chantGrp);
  const chantTex = cv(512, 128, (c) => {
    c.clearRect(0, 0, 512, 128);
    c.font = '900 74px DejaVu Sans'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 8; c.strokeStyle = 'rgba(20, 26, 48, 0.72)'; c.strokeText('RONALDO!', 256, 64);
    c.fillStyle = 'rgba(182, 204, 245, 0.44)'; c.fillText('RONALDO!', 256, 64);
  });
  const chantMat = new THREE.MeshBasicMaterial({ map: P.tex(chantTex), transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const chantItems = [
    [-2.4, 3.25, -4.4, 2.5, 0.62],
    [0.6, 2.55, -3.9, 2.2, 0.54],
    [-0.9, 3.95, -5.0, 2.8, 0.70],
    [2.2, 3.45, -4.6, 2.4, 0.60],
  ].map(([cx_, cy_, cz_, w_, h_]) => {
    const m = add(new THREE.PlaneGeometry(w_, h_), chantMat, cx_, cy_, cz_, chantGrp, { cast: false });
    m.userData.baseX = cx_;
    m.userData.ndSkip = true;
    return m;
  });

  s3Grp.visible = false;
  return { s3Grp, boardGrp, setMatchScore, redCardGrp, chantGrp, chantItems };
}

// ============================================================================
// EPISODE 5 REUSABLE PITCH TACTICAL GRID OVERLAY (SCENE 2: 3-MAN RED CAGE; SCENE 4: FALSE 9)
// Mounted cleanly at y = 0.024 with polygonOffset so it hugs grass with ZERO z-fighting!
// ============================================================================
export function buildEp5TacticalOverlay(wem) {
  const tacGrp = new THREE.Group();
  wem.add(tacGrp);

  const tacCv = document.createElement('canvas'); tacCv.width = 1024; tacCv.height = 1024;
  const ctx = tacCv.getContext('2d');
  const tacTex = new THREE.CanvasTexture(tacCv); tacTex.colorSpace = THREE.SRGBColorSpace;
  const tacMat = new THREE.MeshBasicMaterial({
    map: tacTex, transparent: true, opacity: 0.94, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false
  });
  const tacMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), tacMat);
  tacMesh.rotation.x = -Math.PI / 2;
  tacMesh.position.set(0, 0.024, 1.2);
  tacMesh.userData.ndSkip = true;
  tacGrp.add(tacMesh);

  // High-contrast classic black-pentagon & white-panel match football + contact shadow
  const ballTex = P.tex(cv(512, 256, (c) => {
    c.fillStyle = '#f2f4fa'; c.fillRect(0, 0, 512, 256);
    // Crisp seam lines connecting panels
    c.strokeStyle = '#262c3d'; c.lineWidth = 5;
    const patches = [
      [86, 68, 28], [256, 58, 30], [426, 68, 28],
      [170, 128, 32], [342, 128, 32], [20, 132, 26], [492, 132, 26],
      [96, 194, 28], [256, 198, 30], [416, 194, 28]
    ];
    for (let i = 0; i < patches.length; i++) {
      for (let j = i + 1; j < patches.length; j++) {
        const dx = patches[i][0] - patches[j][0], dy = patches[i][1] - patches[j][1];
        if (dx * dx + dy * dy < 155 * 155) {
          c.beginPath(); c.moveTo(patches[i][0], patches[i][1]); c.lineTo(patches[j][0], patches[j][1]); c.stroke();
        }
      }
    }
    // Bold classic black pentagon patches
    c.fillStyle = '#1d2230';
    for (const [px, py, pr] of patches) {
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + k * (Math.PI * 2 / 5);
        const vx = px + Math.cos(a) * pr, vy = py + Math.sin(a) * (pr * 0.88);
        if (k === 0) c.moveTo(vx, vy); else c.lineTo(vx, vy);
      }
      c.closePath(); c.fill(); c.stroke();
    }
  }));
  const tacBall = add(new THREE.SphereGeometry(0.165, 24, 18), new THREE.MeshToonMaterial({
    map: ballTex, emissive: '#cfd6e6', emissiveMap: ballTex, emissiveIntensity: 0.42
  }), 0, 0.165, 0, tacGrp);
  const tacBallShad = cshad(tacGrp, 0, 0.006, 0, 0.44, 0.44, 0.42);

  const toPx = (wx, wz) => [512 + (wx / 7.2) * 1024, 512 + ((wz - 1.2) / 7.2) * 1024];

  let lastMode = '';
  function setTacticalMode(mode = 'cage') {
    if (mode === lastMode) return;
    lastMode = mode;
    ctx.clearRect(0, 0, 1024, 1024);

    // Subtle crisp tactical coordinate grid on pitch
    ctx.strokeStyle = 'rgba(155, 205, 255, 0.28)';
    ctx.lineWidth = 3;
    for (let i = 64; i < 1024; i += 96) {
      ctx.beginPath(); ctx.moveTo(i, 32); ctx.lineTo(i, 992); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(32, i); ctx.lineTo(992, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(175, 215, 255, 0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(512, 512, 340, 0, Math.PI * 2); ctx.stroke();

    if (mode === 'cage') {
      // 3-man crimson red triangle locking Messi at (0, 1.2) — proportioned cleanly for 9:16 portrait!
      const pts = [toPx(-0.98, 2.18), toPx(0.98, 2.18), toPx(0.0, -0.22)];

      ctx.fillStyle = 'rgba(225, 42, 68, 0.16)';
      ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath(); ctx.fill();

      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 58, 86, 0.45)'; ctx.lineWidth = 26;
      ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#ff3b56'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath(); ctx.stroke();

      for (const [px, py] of pts) {
        ctx.strokeStyle = '#ff5268'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(px, py, 44, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 58, 86, 0.25)'; ctx.fill();
      }

      ctx.save();
      ctx.setLineDash([18, 14]);
      ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(512, 512, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (mode === 'false9') {
      // Scene 4: Shattered red cage + illuminated open corridor behind Barca CBs + False 9 drop & through-ball arrows!
      const pts = [toPx(-1.25, 2.25), toPx(1.25, 2.25), toPx(0.0, -0.35)];
      ctx.save(); ctx.setLineDash([22, 22]);
      ctx.strokeStyle = 'rgba(255, 72, 96, 0.42)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath(); ctx.stroke();
      ctx.restore();

      // Illuminated open corridor behind the drawn-out Barca defense (làm sáng hành lang trống)
      const [c1x, c1y] = toPx(0.55, 1.35), [c2x, c2y] = toPx(2.45, -0.85);
      const cg = ctx.createLinearGradient(c1x, c1y, c2x, c2y);
      cg.addColorStop(0, 'rgba(255, 222, 96, 0.14)');
      cg.addColorStop(0.5, 'rgba(130, 225, 255, 0.34)');
      cg.addColorStop(1, 'rgba(255, 228, 120, 0.24)');
      ctx.save();
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(...toPx(0.15, 1.55)); ctx.lineTo(...toPx(1.25, 1.85));
      ctx.lineTo(...toPx(2.85, -0.65)); ctx.lineTo(...toPx(1.35, -1.05));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(145, 232, 255, 0.72)'; ctx.lineWidth = 6; ctx.stroke();
      ctx.restore();

      // Bold gold arrow showing Messi dropping deep into False 9
      const [m0x, m0y] = toPx(0.0, 1.05), [m1x, m1y] = toPx(0.0, 2.45);
      ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m0x, m0y); ctx.lineTo(m1x, m1y); ctx.stroke();
      ctx.fillStyle = '#ffd93b';
      ctx.beginPath(); ctx.moveTo(m1x, m1y + 26); ctx.lineTo(m1x - 24, m1y - 16); ctx.lineTo(m1x + 24, m1y - 16); ctx.closePath(); ctx.fill();

      // Glowing cyan-gold through-ball arrow slicing through the open corridor
      const [t0x, t0y] = toPx(0.15, 2.35), [t1x, t1y] = toPx(1.95, 0.25);
      ctx.strokeStyle = '#7ce4ff'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.quadraticCurveTo(t0x + 110, (t0y + t1y) / 2 + 40, t1x, t1y); ctx.stroke();
      ctx.fillStyle = '#7ce4ff';
      ctx.beginPath(); ctx.moveTo(t1x + 18, t1y - 18); ctx.lineTo(t1x - 24, t1y - 8); ctx.lineTo(t1x + 4, t1y + 26); ctx.closePath(); ctx.fill();
    }
    tacTex.needsUpdate = true;
  }

  setTacticalMode('cage');
  tacGrp.visible = false;
  return { tacGrp, tacBall, tacBallShad, setTacticalMode };
}

// ============================================================================
// HELPER: TAPERED GLOWING ENERGY BALL TRAIL (NON-BLUNT, TRANSLUCENT WITH BLOOM)
// ============================================================================
function buildTaperedTrail(parent, curve, segments = 32, headR = 0.088, coreHex = '#fff6c8', glowHex = '#ffd040') {
  const radial = 8;
  const group = new THREE.Group();
  parent.add(group);

  const mkLayer = (hex, opacity) => {
    const geo = new THREE.BufferGeometry();
    const vCount = (segments + 1) * radial;
    const pos = new Float32Array(vCount * 3);
    const col = new Float32Array(vCount * 3);
    const idx = [];
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < radial; j++) {
        const jn = (j + 1) % radial;
        const a = i * radial + j, b = (i + 1) * radial + j;
        const c = (i + 1) * radial + jn, d = i * radial + jn;
        idx.push(a, b, d, b, c, d);
      }
    }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.userData.ndSkip = true;
    group.add(mesh);
    return { geo, pos, col, baseCol: new THREE.Color(hex) };
  };

  const core = mkLayer(coreHex, 0.92);
  const glow = mkLayer(glowHex, 0.68);
  const upVec = new THREE.Vector3(0, 1, 0);
  const altUp = new THREE.Vector3(0, 0, 1);
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();

  function update(uHead, tailLen = 0.42, activeCurve = curve) {
    if (uHead <= 0.015) { group.visible = false; return; }
    group.visible = true;
    const uStart = Math.max(0, uHead - tailLen);
    for (let i = 0; i <= segments; i++) {
      const f = i / segments;
      const u = Math.max(0, Math.min(1, uStart + (uHead - uStart) * f));
      const p = activeCurve.getPoint(u);
      const t = activeCurve.getTangent(u).normalize();
      const refUp = Math.abs(t.y) > 0.92 ? altUp : upVec;
      side.crossVectors(t, refUp).normalize();
      norm.crossVectors(side, t).normalize();

      const rCore = headR * 0.46 * Math.pow(f, 1.55);
      const rGlow = headR * 1.15 * Math.pow(f, 1.30);
      const bCore = Math.pow(f, 1.45);
      const bGlow = Math.pow(f, 1.65);

      for (let j = 0; j < radial; j++) {
        const ang = (j / radial) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = side.x * ca + norm.x * sa;
        const ny = side.y * ca + norm.y * sa;
        const nz = side.z * ca + norm.z * sa;
        const k = (i * radial + j) * 3;

        core.pos[k] = p.x + nx * rCore;
        core.pos[k + 1] = p.y + ny * rCore;
        core.pos[k + 2] = p.z + nz * rCore;
        core.col[k] = core.baseCol.r * bCore;
        core.col[k + 1] = core.baseCol.g * bCore;
        core.col[k + 2] = core.baseCol.b * bCore;

        glow.pos[k] = p.x + nx * rGlow;
        glow.pos[k + 1] = p.y + ny * rGlow;
        glow.pos[k + 2] = p.z + nz * rGlow;
        glow.col[k] = glow.baseCol.r * bGlow;
        glow.col[k + 1] = glow.baseCol.g * bGlow;
        glow.col[k + 2] = glow.baseCol.b * bGlow;
      }
    }
    core.geo.attributes.position.needsUpdate = true;
    core.geo.attributes.color.needsUpdate = true;
    glow.geo.attributes.position.needsUpdate = true;
    glow.geo.attributes.color.needsUpdate = true;
  }

  group.visible = false;
  return { group, update };
}

// ============================================================================
// EPISODE 5 REUSABLE 3D WEMBLEY GOAL FRAME (FOR SCENES 4 & 5) + TAPERED SHOT TRAILS
// Rounded thick posts/crossbar + white mesh net + top-corner free-kick, through-ball & 2-2 equalizer curves
// ============================================================================
export function buildEp5Goal(wem, gx = 2.55, gz = -1.15) {
  const goalGrp = new THREE.Group();
  goalGrp.position.set(gx, 0, gz);
  wem.add(goalGrp);

  const gw = 3.20, gh = 1.62, gd = 0.92, r = 0.052;
  // Rounded thick vertical goalposts & horizontal crossbar (off-white #edf0f7 so never blown out)
  cy(goalGrp, r, r, gh, '#edf0f7', -gw / 2, gh / 2, 0, 14);
  cy(goalGrp, r, r, gh, '#edf0f7', gw / 2, gh / 2, 0, 14);
  const bar = cy(goalGrp, r, r, gw + r * 2, '#edf0f7', 0, gh, 0, 14);
  bar.rotation.z = Math.PI / 2;
  for (const sx of [-gw / 2, gw / 2]) {
    add(new THREE.SphereGeometry(r * 1.06, 12, 12), C('#edf0f7'), sx, gh, 0, goalGrp);
    const backPost = cy(goalGrp, 0.028, 0.028, gh, '#9aa8c4', sx, gh / 2, -gd, 10);
    backPost.castShadow = false;
    rbx(goalGrp, 0.045, 0.045, gd, '#9aa8c4', sx, 0.025, -gd / 2, 0.01);
    rbx(goalGrp, 0.045, 0.045, gd, '#9aa8c4', sx, gh, -gd / 2, 0.01);
  }
  rbx(goalGrp, gw, 0.045, 0.045, '#9aa8c4', 0, 0.025, -gd, 0.01);
  rbx(goalGrp, gw, 0.045, 0.045, '#9aa8c4', 0, gh, -gd, 0.01);

  const netTex = P.tex(cv(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.strokeStyle = 'rgba(235, 242, 255, 0.74)'; c.lineWidth = 4;
    for (let i = 0; i <= 256; i += 24) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke();
    }
  }));
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  netTex.repeat.set(3, 2);
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, fog: false });

  const backNet = add(new THREE.PlaneGeometry(gw, gh), netMat, 0, gh / 2, -gd, goalGrp, { cast: false });
  const topNet = add(new THREE.PlaneGeometry(gw, gd), netMat, 0, gh, -gd / 2, goalGrp, { cast: false }); topNet.rotation.x = Math.PI / 2;
  const leftNet = add(new THREE.PlaneGeometry(gd, gh), netMat, -gw / 2, gh / 2, -gd / 2, goalGrp, { cast: false }); leftNet.rotation.y = Math.PI / 2;
  const rightNet = add(new THREE.PlaneGeometry(gd, gh), netMat, gw / 2, gh / 2, -gd / 2, goalGrp, { cast: false }); rightNet.rotation.y = Math.PI / 2;
  [backNet, topNet, leftNet, rightNet].forEach((m) => m.userData.ndSkip = true);

  // Curved glowing 78' top-corner free-kick trajectory (inside top-right corner of net)
  const fkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.55, 0.36, 1.35),
    new THREE.Vector3(2.60, 1.48, 0.10),
    new THREE.Vector3(3.46, 1.50, gz + 0.02),
    new THREE.Vector3(gx + 1.40, 1.43, gz - 0.72)
  ]);
  const fkTrail = buildTaperedTrail(wem, fkCurve, 32, 0.085, '#fff7cf', '#ffd242');

  // Glowing ground through-ball assist curve (starts cleanly from Messi #10's foot -> arrives at Real #8's stride!)
  const tbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.10, 0.14, 0.98),
    new THREE.Vector3(2.44, 0.14, 0.52),
    new THREE.Vector3(2.74, 0.14, 0.14)
  ]);
  const tbTrail = buildTaperedTrail(wem, tbCurve, 28, 0.072, '#d8f8ff', '#5cd6ff');

  // 86' 2-2 equalizer strike curve from Real #8's foot into far-right net (clear of diving BARCA_GK at x=2.28!)
  const eqCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.86, 0.22, 0.08),
    new THREE.Vector3(3.36, 0.56, -0.66),
    new THREE.Vector3(gx + 1.26, 0.82, gz - 0.70)
  ]);
  const eqTrail = buildTaperedTrail(wem, eqCurve, 28, 0.080, '#fff7cf', '#ffd242');

  function bulgeNet(amt = 0) {
    backNet.position.z = -gd - amt * 0.32;
    backNet.scale.set(1 + amt * 0.04, 1 + amt * 0.03, 1);
  }

  goalGrp.visible = false;
  return { goalGrp, fkTrail, fkCurve, tbTrail, tbCurve, eqTrail, eqCurve, bulgeNet };
}

// ============================================================================
// EPISODE 5 SCENE 5 PROPS: TAPERED RED CROSSBAR ROCKET + SHARP IMPACT SPARKS + TURF DUST + FAR-CORNER TRAIL
// ============================================================================
export function buildEp5Scene5Props(wem, gx = 2.55, gz = -1.15) {
  const s5Grp = new THREE.Group();
  wem.add(s5Grp);

  // 1) Tapered glowing red rocket shot from Ronaldo #7's foot slamming the crossbar at (gx + 0.62) right beside leaping IKER (x = 2.50)!
  const redRocketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.22, 0.26, 0.58),
    new THREE.Vector3(2.58, 0.96, -0.10),
    new THREE.Vector3(2.90, 1.38, gz + 0.54),
    new THREE.Vector3(gx + 0.62, 1.48, gz + 0.16)
  ]);
  const redRocketTrail = buildTaperedTrail(s5Grp, redRocketCurve, 32, 0.090, '#ffd4dc', '#ff3352');

  // 2) Crisp razor-sharp crossbar metallic impact spark burst at (gx + 0.62, 1.57, gz + 0.07)
  const barSparksGrp = new THREE.Group();
  barSparksGrp.position.set(gx + 0.62, 1.57, gz + 0.07);
  s5Grp.add(barSparksGrp);
  const sparkCore = add(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({
    map: P.tex(P.radial('255,244,195', 0.96)), transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, 0, 0.04, barSparksGrp, { cast: false });
  sparkCore.userData.ndSkip = true;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.14;
    const len = 0.24 + (i % 3) * 0.16;
    const sp = add(new THREE.PlaneGeometry(len, 0.016), new THREE.MeshBasicMaterial({
      color: i % 2 ? '#ffffff' : '#ffcf5c', transparent: true, opacity: 0.96,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }), Math.cos(a) * (len * 0.62), Math.sin(a) * (len * 0.62), 0.05, barSparksGrp, { cast: false });
    sp.rotation.z = a;
    sp.userData.ndSkip = true;
  }

  // 3) Low curling far-corner placed shot from Messi #10's shooting foot past diving BARCA_GK into bottom-right net pocket!
  const farShotCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.36, 0.20, 0.48),
    new THREE.Vector3(2.96, 0.22, -0.32),
    new THREE.Vector3(3.48, 0.26, gz + 0.04),
    new THREE.Vector3(gx + 1.34, 0.34, gz - 0.72)
  ]);
  const farShotTrail = buildTaperedTrail(s5Grp, farShotCurve, 34, 0.086, '#fff8d4', '#ffd242');

  // 4) White-green turf dust & grass flecks kicked up during Scene 5 slide tackles (1:00 - 1:05)
  const turfDustGrp = new THREE.Group();
  s5Grp.add(turfDustGrp);
  const dustGeo = new THREE.PlaneGeometry(0.065, 0.042);
  const dustMats = [
    new THREE.MeshBasicMaterial({ color: '#eef5ea', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    new THREE.MeshBasicMaterial({ color: '#c4e6b8', transparent: true, opacity: 0.80, depthWrite: false, side: THREE.DoubleSide, fog: false })
  ];
  const dustFlecks = [];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(dustGeo, dustMats[i % 2]);
    m.userData.ndSkip = true;
    turfDustGrp.add(m);
    const a = ((i * 73) % 360) * Math.PI / 180;
    dustFlecks.push({ m, ang: a, spd: 0.25 + (i % 5) * 0.12, h: 0.12 + (i % 4) * 0.08, slot: i % 3 });
  }
  turfDustGrp.visible = false;

  function updateTurfDust(on, t, emitters = []) {
    turfDustGrp.visible = !!on && emitters.length > 0;
    if (!turfDustGrp.visible) return;
    for (const d of dustFlecks) {
      const em = emitters[d.slot % emitters.length];
      const u = ((t * 1.45 + d.ang * 0.2) % 1);
      d.m.position.set(
        em[0] + Math.cos(d.ang) * d.spd * u,
        0.04 + Math.sin(u * Math.PI) * d.h,
        em[1] + Math.sin(d.ang) * d.spd * u
      );
      d.m.rotation.set(u * 4, d.ang, u * 3);
      d.m.scale.setScalar(0.55 + (1 - u) * 0.75);
    }
  }

  s5Grp.visible = barSparksGrp.visible = false;
  return { s5Grp, redRocketTrail, redRocketCurve, barSparksGrp, farShotTrail, farShotCurve, updateTurfDust };
}
