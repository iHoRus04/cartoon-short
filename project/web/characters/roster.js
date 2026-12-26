// Shared Reusable 2.5D Character Roster & Standing IK Builders
// Usage in any episode:
//   import { ROSTER, heightScale, buildStandingPuppet, periodicBlink } from './characters/roster.js';
import { THREE } from '../engine.js';
import { ik } from '../puppet25d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const heightScale = (hMeters) => hMeters / 1.80;

export const BASE_PUPPET = {
  scale: 1,
  l1: 0.30, l2: 0.30,
  a1: 0.245, a2: 0.235,
  hipStandY: 0.585,
  torsoLen: 0.37,
  neckToHead: 0.305,
  headR: 0.258,
  skin: '#e8b88a',
  hair: '#302018',
  hairStyle: 'buzz',
  shirt: 'plain',
  shirtA: '#b91632',
  shirtB: '#357950',
  shortSleeve: true,
  sleeveCol: '#b91632',
  cuffCol: '#357950',
  pants: '#253146',
  shoes: '#252438'
};

export const ROSTER = {
  CR7: {
    ...BASE_PUPPET,
    scale: heightScale(1.87), detail: 'ronaldo', skin: '#f1c39c', hair: '#2c1d15', hairStyle: 'quiff',
    kit: 'portugal16', shirtA: '#c41e30', shirtB: '#628558', sleeveCol: '#c41e30', cuffCol: '#628558',
    shorts: '#246f4a', socks: '#225840', shoes: '#232d42', num: 7,
    numCol: '#f2e8d5', numStroke: '#7d1f2b'
  },
  MESSI: {
    ...BASE_PUPPET,
    scale: heightScale(1.70), detail: 'messi', skin: '#efc092', hair: '#3d2a22', beard: '#43312a',
    hairStyle: 'messi_current', shirt: 'argentina', kit: 'argentina22', num: 10,
    shirtA: '#82bce2', shirtB: '#ecece4', sleeveCol: '#82bce2', cuffCol: '#ecece4',
    shorts: '#1c2538', socks: '#ecece4',
    numCol: '#1d283a', numStroke: '#ecece4'
  },
  R9: {
    ...BASE_PUPPET,
    scale: heightScale(1.83), detail: 'r9', hairStyle: 'shaved', skin: '#ad7954', hair: '#241a15',
    kit: 'brazil02', shirtA: '#ecc432', shirtB: '#267957', sleeveCol: '#ecc432', cuffCol: '#267957',
    shorts: '#244e8f', socks: '#ece9df', num: 9,
    numCol: '#267957', numStroke: '#e8d357'
  },
  HENRY: {
    ...BASE_PUPPET,
    scale: heightScale(1.88), detail: 'henry', hairStyle: 'shaved', skin: '#a8714c', hair: '#201b1a',
    kit: 'arsenal03', shirtA: '#b81f34', shirtB: '#ece8de', sleeveCol: '#ece8de', cuffCol: '#b81f34',
    shorts: '#ece8de', socks: '#b51e33', num: 14,
    numCol: '#ece8de', numStroke: '#851b2d'
  },
  ZIDANE: {
    ...BASE_PUPPET,
    scale: heightScale(1.85), detail: 'zidane', hairStyle: 'bald', skin: '#d9a270',
    kit: 'france98', shirtA: '#214c91', shirtB: '#ece8de', sleeveCol: '#214c91', cuffCol: '#ece8de',
    shorts: '#ece8de', socks: '#c43e48', num: 10,
    numCol: '#ece8de', numStroke: '#173664'
  },
  MBAPPE: {
    ...BASE_PUPPET,
    scale: heightScale(1.78), detail: 'mbappe', hairStyle: 'cropped', skin: '#a8714c', hair: '#201b1b',
    kit: 'psg23', shirtA: '#192d58', shirtB: '#ece8de', sleeveCol: '#192d58', cuffCol: '#bd3042',
    shorts: '#192d58', socks: '#192d58', num: 7,
    numCol: '#192d58', numStroke: '#ece8de'
  },
  HAALAND: {
    ...BASE_PUPPET,
    scale: heightScale(1.95), detail: 'haaland', skin: '#f2c7a2', hair: '#d8bc76', hairStyle: 'long_tied',
    kit: 'city23', shirtA: '#72c5e4', shirtB: '#762d42', sleeveCol: '#72c5e4', cuffCol: '#762d42',
    shorts: '#ece8de', socks: '#72c5e4', num: 9,
    numCol: '#18304a', numStroke: '#f0ede4'
  },
  UNITED_BOSS: {
    ...BASE_PUPPET,
    scale: heightScale(1.81), skin: '#f1c39c', hair: '#2a1d16', hairStyle: 'boss_part',
    kit: null, shirt: 'tracksuit_utd',
    shortSleeve: false, shirtA: '#232734', shirtB: '#c81d2e',
    pants: '#1d212e', shoes: '#2a3042'
  },
  CLUB_CAPTAIN_UTD: {
    ...BASE_PUPPET,
    scale: heightScale(1.86), detail: 'captain_trim', beardCol: '#241a15',
    skin: '#e8b88a', hair: '#1d1613', hairStyle: 'slick_back',
    kit: 'utd_training', shirtA: '#c81d2e', shirtB: '#222634',
    shortSleeve: true, sleeveCol: '#222634', cuffCol: '#f0ede6',
    armband: true, armbandCol: '#f5c438',
    shorts: '#1e2230', socks: '#202432', shoes: '#e04856',
    num: 8, numCol: '#f2efe8', numStroke: '#1d202b', frontNum: false
  },
  CLUB_CAPTAIN_LEEDS: {
    ...BASE_PUPPET,
    scale: heightScale(1.86), detail: 'captain_trim', beardCol: '#241a15',
    skin: '#e8b88a', hair: '#1d1613', hairStyle: 'slick_back',
    kit: 'leeds_white', shirtA: '#eceae2', shirtB: '#1d4ea8',
    shortSleeve: true, sleeveCol: '#eceae2', cuffCol: '#1d4ea8',
    armband: false,
    shorts: '#eceae2', socks: '#1d4ea8', shoes: '#f2c230',
    num: 10, numCol: '#1d4ea8', numStroke: '#f2efe8', frontNum: false
  },
  ACADEMY_U18_A: {
    ...BASE_PUPPET,
    scale: heightScale(1.75), skin: '#f2c7a2', hair: '#38251a', hairStyle: 'kid_jagged',
    kit: 'utd_clean', shirtA: '#c81d2e', shirtB: '#f2efe8',
    shortSleeve: true, sleeveCol: '#c81d2e', cuffCol: '#f2efe8',
    shorts: '#f2efe8', socks: '#1e2230', shoes: '#232838',
    num: 11, numCol: '#f2efe8', numStroke: '#1e2230', frontNum: false
  },
  ACADEMY_U18_B: {
    ...BASE_PUPPET,
    scale: heightScale(1.77), skin: '#ad7954', hair: '#1f1816', hairStyle: 'cropped',
    kit: 'utd_clean', shirtA: '#c81d2e', shirtB: '#f2efe8',
    shortSleeve: true, sleeveCol: '#c81d2e', cuffCol: '#f2efe8',
    shorts: '#f2efe8', socks: '#1e2230', shoes: '#232838',
    num: 7, numCol: '#f2efe8', numStroke: '#1e2230', frontNum: false
  },
  ACADEMY_U18_C: {
    ...BASE_PUPPET,
    scale: heightScale(1.74), skin: '#efc092', hair: '#5a3b24', hairStyle: 'boss_part',
    kit: 'utd_clean', shirtA: '#c81d2e', shirtB: '#f2efe8',
    shortSleeve: true, sleeveCol: '#c81d2e', cuffCol: '#f2efe8',
    shorts: '#f2efe8', socks: '#1e2230', shoes: '#232838',
    num: 18, numCol: '#f2efe8', numStroke: '#1e2230', frontNum: false
  }
};

export function buildStandingPuppet({
  cfg, posX, posZ, yaw, hyaw, yBase = 0, hipDy = 0, lean = 0.04, roll = 0,
  handL, handR, poleL, poleR, pointHandL = false, pointHandR = false,
  footL, footR, walkPhase = 0, walkAmp = 0, face, alpha = 1, lightPos, envLight = null
}) {
  const S = cfg.scale;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  // Alt-Legends dynamic running gait: forward torso lean + lively stride bounce + high knee lift!
  const effLean = lean + (walkAmp > 0.15 ? 0.11 * Math.min(1.4, walkAmp) : 0);
  const strideBob = walkAmp > 0 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.036 * walkAmp : 0;
  const hip = V(posX, yBase + cfg.hipStandY * S + hipDy + strideBob, posZ);

  // Full 3D torso orientation supporting both forward lean AND lateral bodyRoll (for GK dives, sharp cuts, slides!)
  const up = V(0, Math.cos(effLean) * Math.cos(roll), 0)
    .addScaledVector(fw, Math.sin(effLean))
    .addScaledVector(sd, Math.sin(roll))
    .normalize();
  const chest = hip.clone().addScaledVector(up, cfg.torsoLen * S);
  const head = chest.clone().addScaledVector(up, cfg.neckToHead * S);

  const legs = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const hJoint = hip.clone().addScaledVector(sd, k * 0.088 * S);
    const ph = walkPhase * Math.PI * 2 + (s ? Math.PI : 0);
    const stepFw = walkAmp > 0 ? Math.sin(ph) * 0.21 * S * walkAmp : 0;
    const stepLift = walkAmp > 0 ? Math.max(0, -Math.cos(ph)) * 0.115 * S * walkAmp : 0;
    const footDefault = V(posX, yBase + 0.042 * S + stepLift, posZ)
      .addScaledVector(sd, k * 0.098 * S).addScaledVector(fw, stepFw);
    const foot = (s === 0 ? footL : footR) || footDefault;
    const kneePole = fw.clone().add(V(0, 0.25, 0));
    const [knee, end] = ik(hJoint, foot, cfg.l1 * S, cfg.l2 * S, kneePole);
    legs.push([hJoint, knee, end]);
  }

  const arms = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.164 * S).addScaledVector(up, -0.026 * S);
    // Natural counter-phase bent-elbow arm swing when running (opposite to legs!),
    // and true anatomical relaxed hang alongside thighs when standing (never stuck akimbo on hips!)
    const armSwing = walkAmp > 0 ? Math.sin(walkPhase * Math.PI * 2 + (s ? 0 : Math.PI)) * walkAmp : 0;
    const isRunning = Math.max(0, Math.min(1, (walkAmp - 0.12) / 0.45));
    const standHandY = -0.105 * S; // ~93% arm extension -> gentle 18-deg natural elbow bend!
    const runHandY = (0.04 + Math.max(0, armSwing) * 0.09) * S * Math.min(1.3, walkAmp);
    const defaultHand = hip.clone()
      .addScaledVector(sd, k * (0.205 - 0.025 * isRunning) * S)
      .add(V(0, standHandY * (1 - isRunning) + runHandY * isRunning, 0))
      .addScaledVector(fw, (walkAmp > 0 ? armSwing * 0.19 + 0.07 * isRunning : 0.03) * S);
    const target = (s === 0 ? handL : handR) || defaultHand;
    const customPole = s === 0 ? poleL : poleR;
    // Elbows point naturally backward & slightly outward so elbow bend reads crisply without flaring sideways!
    const pole = customPole || sd.clone().multiplyScalar(k * 0.42).add(V(0, -0.45, 0)).addScaledVector(fw, -0.72);
    const [elPt, hdPt] = ik(sh, target, cfg.a1 * S, cfg.a2 * S, pole);
    arms.push([sh, elPt, hdPt]);
  }

  return {
    cfg, hip, chest, head, yaw, hyaw, fw, sd, legs, arms,
    pointHandL, pointHandR,
    stretch: Math.max(-0.04, Math.min(0.05, hipDy * 0.45)),
    face: face || { mouth: 'line', eye: 1 },
    alpha,
    lightPos,
    envLight
  };
}

export function buildSeatedPuppet({
  cfg, seatX, seatY = 0.44, seatZ, yaw, hyaw, hipDy = 0, lean = 0.08,
  handL, handR, poleL, poleR, pointHandL = false, pointHandR = false,
  footSpread = 0.11, kneeFwd = 0.27, face, alpha = 1, lightPos, envLight = null
}) {
  const S = cfg.scale;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));

  const hip = V(seatX, seatY + hipDy, seatZ);
  const up = V(0, 1, 0).multiplyScalar(Math.cos(lean)).addScaledVector(fw, Math.sin(lean));
  const chest = hip.clone().addScaledVector(up, cfg.torsoLen * S);
  const head = chest.clone().addScaledVector(up, cfg.neckToHead * S);

  const legs = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const hJoint = hip.clone().addScaledVector(sd, k * 0.092 * S);
    const foot = V(seatX, 0.042 * S, seatZ)
      .addScaledVector(sd, k * footSpread * S)
      .addScaledVector(fw, kneeFwd * S);
    const pole = fw.clone().multiplyScalar(0.95).add(V(0, 0.35, 0));
    const [knee, end] = ik(hJoint, foot, cfg.l1 * S, cfg.l2 * S, pole);
    legs.push([hJoint, knee, end]);
  }

  const arms = [];
  for (const s of [0, 1]) {
    const k = s ? 1 : -1;
    const sh = chest.clone().addScaledVector(sd, k * 0.164 * S).add(V(0, -0.026 * S, 0));
    const defaultHand = hip.clone()
      .addScaledVector(sd, k * 0.16 * S)
      .addScaledVector(fw, 0.20 * S)
      .add(V(0, 0.06 * S, 0));
    const target = (s === 0 ? handL : handR) || defaultHand;
    const customPole = s === 0 ? poleL : poleR;
    const pole = customPole || sd.clone().multiplyScalar(k * 0.90).add(V(0, -0.18, 0)).addScaledVector(fw, 0.12);
    const [elPt, hdPt] = ik(sh, target, cfg.a1 * S, cfg.a2 * S, pole);
    arms.push([sh, elPt, hdPt]);
  }

  return {
    cfg, hip, chest, head, yaw, hyaw, fw, sd, legs, arms,
    pointHandL, pointHandR,
    stretch: Math.max(-0.04, Math.min(0.05, hipDy * 0.45)),
    face: face || { mouth: 'line', eye: 1 },
    alpha,
    lightPos,
    envLight
  };
}

export function periodicBlink(t, period = 3.4, offset = 0.7, extraTimes = []) {
  for (const et of extraTimes) {
    if (Math.abs(t - et) < 0.045) return 1;
  }
  const ph = (t + offset) % period;
  return ph < 0.11 ? Math.sin((ph / 0.11) * Math.PI) : 0;
}

// ============================================================================
// NATURAL 3-PHASE LIMB & CAMERA HELPERS (Anticipation -> Curved Arc -> Overshoot)
// ============================================================================
const cl01 = (v) => Math.max(0, Math.min(1, v));
const sm01 = (a, b, t) => { const u = cl01((t - a) / Math.max(1e-5, b - a)); return u * u * (3 - 2 * u); };

// Move a hand along a natural parabolic arc (never scraping linearly through props!)
export function arcReach(fromV, toV, u, liftY = 0.14) {
  const c = cl01(u);
  const out = fromV.clone().lerp(toV, c);
  out.y += Math.sin(c * Math.PI) * liftY;
  return out;
}

// 3-phase Slam / Stamp action coupled with whole-body lean & hip dip!
export function slamMotion(restV, targetV, t, tHit, {
  anticDur = 0.45, slamDur = 0.14, holdDur = 0.45, returnDur = 0.40, liftY = 0.22
} = {}) {
  const t0 = tHit - anticDur - slamDur;
  const tApex = tHit - slamDur;
  const tRel = tHit + holdDur;
  const apexV = restV.clone().lerp(targetV, 0.55).add(V(0, liftY, -0.04));

  if (t < t0) return { hand: restV.clone(), leanAdd: 0, hipDip: 0 };
  if (t < tApex) {
    const u = sm01(t0, tApex, t);
    return { hand: arcReach(restV, apexV, u, 0.04), leanAdd: -0.05 * u, hipDip: 0.015 * u };
  }
  if (t < tHit) {
    const u = cl01((t - tApex) / Math.max(1e-4, slamDur));
    const accel = u * u;
    return { hand: apexV.clone().lerp(targetV, accel), leanAdd: -0.05 + 0.15 * accel, hipDip: 0.015 - 0.040 * accel };
  }
  if (t < tRel) {
    const dt = t - tHit;
    const bounce = Math.exp(-dt * 12) * Math.sin(dt * 28) * 0.014;
    return { hand: targetV.clone().add(V(0, Math.max(0, bounce), 0)), leanAdd: 0.10 - Math.min(0.03, dt * 0.08), hipDip: -0.025 * Math.exp(-dt * 7) };
  }
  const u = sm01(tRel, tRel + returnDur, t);
  return { hand: arcReach(targetV, restV, u, 0.07), leanAdd: 0.07 * (1 - u), hipDip: 0 };
}

// Fast cinematic camera punch-in (0.25-0.45s snap zoom + FOV tighten + decisive hold)
export function snapZoom(basePose, closePose, t, tHit, {
  inDur = 0.34, holdDur = 0.65, outDur = 0.45, baseFov = 44, closeFov = 33
} = {}) {
  const uIn = sm01(tHit - inDur, tHit, t);
  const uOut = sm01(tHit + holdDur, tHit + holdDur + outDur, t);
  const w = uIn * (1 - uOut);
  const pose = basePose.map((v, i) => v + (closePose[i] - v) * w);
  const fov = baseFov + (closeFov - baseFov) * w;
  return { pose, fov, weight: w };
}

// ============================================================================
// NATURAL ANATOMICAL ARM POSES (Prevents awkward high elbows / twisted cuffs!)
// Returns { handL, handR, poleL, poleR } ready to spread into buildStandingPuppet / buildSeatedPuppet.
// ============================================================================
export function naturalArms(cfg, posX, posZ, yaw, mode = 'relaxed', yBase = 0) {
  const S = cfg.scale;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw));
  const sd = V(Math.cos(yaw), 0, -Math.sin(yaw));
  const hipY = yBase + cfg.hipStandY * S;
  const chestY = hipY + cfg.torsoLen * S;
  const base = V(posX, 0, posZ);

  if (mode === 'crossed') {
    // Natural low-chest arms crossed: hands tuck cleanly at lower ribs, elbows drop downward (never near neck!)
    const handL = base.clone().addScaledVector(sd, 0.14 * S).addScaledVector(fw, 0.22 * S).setY(chestY - 0.17 * S);
    const handR = base.clone().addScaledVector(sd, -0.14 * S).addScaledVector(fw, 0.25 * S).setY(chestY - 0.14 * S);
    const poleL = sd.clone().multiplyScalar(-0.75).add(V(0, -0.85, 0)).addScaledVector(fw, 0.15);
    const poleR = sd.clone().multiplyScalar(0.75).add(V(0, -0.85, 0)).addScaledVector(fw, 0.15);
    return { handL, handR, poleL, poleR };
  }
  if (mode === 'hips') {
    const handL = base.clone().addScaledVector(sd, -0.22 * S).addScaledVector(fw, 0.04 * S).setY(hipY + 0.08 * S);
    const handR = base.clone().addScaledVector(sd, 0.22 * S).addScaledVector(fw, 0.04 * S).setY(hipY + 0.08 * S);
    const poleL = sd.clone().multiplyScalar(-0.95).add(V(0, -0.25, 0)).addScaledVector(fw, -0.18);
    const poleR = sd.clone().multiplyScalar(0.95).add(V(0, -0.25, 0)).addScaledVector(fw, -0.18);
    return { handL, handR, poleL, poleR };
  }
  // Default 'relaxed': true anatomical downward hang beside thighs with gentle 18-deg elbow bend
  const handL = base.clone().addScaledVector(sd, -0.205 * S).addScaledVector(fw, 0.03 * S).setY(hipY - 0.105 * S);
  const handR = base.clone().addScaledVector(sd, 0.205 * S).addScaledVector(fw, 0.03 * S).setY(hipY - 0.105 * S);
  const poleL = sd.clone().multiplyScalar(-0.42).add(V(0, -0.45, 0)).addScaledVector(fw, -0.72);
  const poleR = sd.clone().multiplyScalar(0.42).add(V(0, -0.45, 0)).addScaledVector(fw, -0.72);
  return { handL, handR, poleL, poleR };
}

// Signature Ronaldinho / Star Storytelling Pose: resting one boot casually on top of the 3D football!
export function footOnBall(ballPos, ballRadius = 0.145, side = 'R') {
  const topPt = V(ballPos.x, ballPos.y + ballRadius + 0.025, ballPos.z);
  return side === 'L' ? { footL: topPt } : { footR: topPt };
}
