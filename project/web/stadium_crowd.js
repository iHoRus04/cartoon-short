// Shared Lightweight Animated Stadium Crowd Background (InstancedMesh)
// Supports home vs away stand coloring & home-team-only goal celebration wave!
// Shared Lightweight Animated Stadium Crowd Background (InstancedMesh + Waving Team Flags)
// Inspired by Alt Legends stadium feel: dense 2-tier crowd, raised arms on goals, waving home flags,
// and strict home-team-only eruption (away goals silence home stands!).
// Usage in any episode:
//   import { buildStadiumCrowd, updateStadiumCrowd } from './stadium_crowd.js';
import { THREE } from './engine.js';
import { THREE, cv, P } from './engine.js';

export function buildStadiumCrowd(parent, {
  homeColors = ['#b8323e', '#d8d4ca', '#394254'],
  homeColors = ['#b8323e', '#e2ded4', '#343d4f'],
  awayColors = ['#2d5ba6', '#e6e2d6'],
  bleacherColor = '#5e708a',
  roofColor = '#c8d3e0',
  awaySectionRange = [0.78, 1.0], // Normalized X range [0..1] for away fans (default right corner)
  width = 36,
  flagStripeColors = ['#c81d2e', '#f2efe6'], // Home team waving banner stripes (no club logos!)
  awaySectionRange = [0.80, 1.0],            // Normalized X range [0..1] for away fans
  width = 42,
  zFront = -7.6,
  yFront = 0.88,
  rows = 9,
  dy = 0.42,
  dz = -0.50,
  colsPerRow = 78,
  buildBleachers = true,
  flagPositions = null
} = {}) {
  const standGrp = new THREE.Group();
  parent.add(standGrp);

  // 1) Self-contained stepped stadium bleachers + fascia + roof overhang (crowd NEVER sinks into flat wall boxes!)
  if (buildBleachers) {
    const stepMat = new THREE.MeshLambertMaterial({ color: bleacherColor });
    const riserMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(bleacherColor).multiplyScalar(0.84) });
    for (let r = 0; r < rows; r++) {
      const sy = yFront + r * dy - 0.24;
      const sz = zFront + r * dz;
      const step = new THREE.Mesh(new THREE.BoxGeometry(width + 4, dy + 0.06, Math.abs(dz) + 0.14), r % 2 ? stepMat : riserMat);
      step.position.set(0, sy * 0.5 + (sy - 0.1), sz);
      step.position.y = sy;
      step.userData.ndSkip = true;
      standGrp.add(step);
    }
    // Lower front wall & upper back wall + stadium roof canopy
    const backZ = zFront + rows * dz - 0.4;
    const topY = yFront + rows * dy + 0.65;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width + 4, topY + 1.4, 0.5), riserMat);
    backWall.position.set(0, (topY + 1.4) * 0.5, backZ);
    backWall.userData.ndSkip = true;
    standGrp.add(backWall);

    const roofMat = new THREE.MeshLambertMaterial({ color: roofColor });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 4, 0.36, Math.abs(rows * dz) * 0.72), roofMat);
    roof.position.set(0, topY + 1.25, backZ + Math.abs(rows * dz) * 0.32);
    roof.rotation.x = 0.06;
    roof.userData.ndSkip = true;
    standGrp.add(roof);
  }

  // 2) Dense shoulder-to-shoulder Alt-Legends cartoon crowd across all stepped rows
  const specs = [];
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let r = 0; r < rows; r++) {
    const rowStagger = (r % 2) * (0.5 / colsPerRow);
    for (let c = 0; c < colsPerRow; c++) {
      if (rand() < 0.05) continue;
      const u = Math.min(0.999, (c + 0.5) / colsPerRow + rowStagger);
      const x = (u - 0.5) * width + (rand() - 0.5) * 0.16;
      const y = yFront + r * dy + 0.18;
      const z = zFront + r * dz + 0.06 + (rand() - 0.5) * 0.08;
      const isAway = u >= awaySectionRange[0] && u <= awaySectionRange[1];
      const pal = isAway ? awayColors : homeColors;
      const col = new THREE.Color(pal[Math.floor(rand() * pal.length)]);
      // Soft atmospheric desaturation so foreground 2.5D characters pop cleanly (ColorQA safe!)
      col.lerp(new THREE.Color('#7f8da3'), 0.24);
      const skinPal = ['#e6be9a', '#d4a176', '#a87552', '#f0cbb0'];
      const skinCol = new THREE.Color(skinPal[Math.floor(rand() * skinPal.length)]).lerp(new THREE.Color('#8a96a8'), 0.16);
      specs.push({ x, y, z, isAway, col, skinCol, phase: rand() * Math.PI * 2, amp: 0.82 + rand() * 0.42 });
    }
  }

  const N = specs.length;
  const bodyGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.46, 6);
  const headGeo = new THREE.SphereGeometry(0.135, 6, 5);
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const headMat = new THREE.MeshLambertMaterial({ color: '#d8be9e' });
  const bodyGeo = new THREE.CylinderGeometry(0.15, 0.20, 0.46, 6);
  const headGeo = new THREE.SphereGeometry(0.13, 6, 5);
  const armGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.34, 5);
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, N);
  const heads = new THREE.InstancedMesh(headGeo, headMat, N);
  bodies.userData.ndSkip = true;
  heads.userData.ndSkip = true;
  bodies.castShadow = false;
  heads.castShadow = false;
  const bodies = new THREE.InstancedMesh(bodyGeo, whiteMat, N);
  const heads = new THREE.InstancedMesh(headGeo, whiteMat, N);
  const armsL = new THREE.InstancedMesh(armGeo, whiteMat, N);
  const armsR = new THREE.InstancedMesh(armGeo, whiteMat, N);

  for (const im of [bodies, heads, armsL, armsR]) {
    im.userData.ndSkip = true;
    im.castShadow = false;
    im.receiveShadow = false;
    parent.add(im);
  }

  const dummy = new THREE.Object3D();
  specs.forEach((s, i) => {
    bodies.setColorAt(i, s.col);
    heads.setColorAt(i, s.skinCol);
    armsL.setColorAt(i, s.col);
    armsR.setColorAt(i, s.col);

    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, s.y + 0.34, s.z);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x - 0.19, s.y + 0.05, s.z);
    dummy.rotation.set(0, 0, 0.18);
    dummy.updateMatrix();
    armsL.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x + 0.19, s.y + 0.05, s.z);
    dummy.rotation.set(0, 0, -0.18);
    dummy.updateMatrix();
    armsR.setMatrixAt(i, dummy.matrix);
  });
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  for (const im of [bodies, heads, armsL, armsR]) {
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  parent.add(bodies);
  parent.add(heads);
  return { bodies, heads, specs, dummy };
  // Waving Home Supporter Flags in the stands (like Alt Legends!)
  const flagTex = cv(256, 160, c => {
    c.fillStyle = flagStripeColors[0] || '#c81d2e';
    c.fillRect(0, 0, 256, 54);
    c.fillStyle = flagStripeColors[1] || '#f2efe6';
    c.fillRect(0, 54, 256, 52);
    c.fillStyle = flagStripeColors[2] || flagStripeColors[0] || '#232838';
    c.fillRect(0, 106, 256, 54);
  });
  const flagMat = new THREE.MeshLambertMaterial({ map: P.tex(flagTex), side: THREE.DoubleSide });
  const poleMat = new THREE.MeshLambertMaterial({ color: '#d8dde6' });
  const flags = [];
  const resolvedFlags = flagPositions || [
    [-3.6, yFront + dy * 3.0, zFront + dz * 2.8],
    [3.8, yFront + dy * 4.0, zFront + dz * 3.8]
  ];
  for (const [fx, fy, fz] of resolvedFlags) {
    const grp = new THREE.Group();
    grp.position.set(fx, fy, fz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), poleMat);
    pole.position.set(-0.85, 0.45, 0);
    pole.userData.ndSkip = true;
    grp.add(pole);

    const fGeo = new THREE.PlaneGeometry(1.65, 1.02, 12, 4);
    const orig = fGeo.attributes.position.array.slice();
    const cloth = new THREE.Mesh(fGeo, flagMat);
    cloth.position.set(0.0, 0.98, 0.04);
    cloth.userData.ndSkip = true;
    grp.add(cloth);
    parent.add(grp);
    flags.push({ grp, fGeo, orig, baseX: fx });
  }

  return { bodies, heads, armsL, armsR, flags, specs, dummy };
}

// Animates stadium crowd:
//  - homeGoalTime: when HOME team scores -> home stands erupt in bouncing wave celebration!
//  - awayGoalTime: when AWAY team scores -> home stands slump/stay quiet; only small away corner bounces!
// Animates stadium crowd & home flags:
//  - homeGoalTime: HOME team scores -> home stands throw both arms up, bounce in stadium wave & wave flags wildly!
//  - awayGoalTime: AWAY team scores -> home stands drop arms & slump quietly; only small away section celebrates!
export function updateStadiumCrowd(crowd, t, {
  homeGoalTime = null,
  awayGoalTime = null,
  celebrateDur = 5.0
  celebrateDur = 5.5
} = {}) {
  if (!crowd) return;
  const { bodies, heads, specs, dummy } = crowd;
  const { bodies, heads, armsL, armsR, flags, specs, dummy } = crowd;
  const homeBoom = homeGoalTime != null && t >= homeGoalTime && t < homeGoalTime + celebrateDur;
  const awayBoom = awayGoalTime != null && t >= awayGoalTime && t < awayGoalTime + celebrateDur;

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    let dy = Math.sin(t * 2.2 + s.phase) * 0.025;
    let scY = 1.0;
    let armUp = 0.0; // 0 = arms down at sides, 1 = both arms thrown high cheering!

    if (!s.isAway && homeBoom) {
      // Home team scored! Home stands jump joyfully in a stadium wave!
      const dt = t - homeGoalTime;
      const env = Math.min(1, dt / 0.25) * Math.max(0, 1 - Math.max(0, dt - (celebrateDur - 0.8)) / 0.8);
      dy = Math.abs(Math.sin(dt * 8.5 + s.phase + s.x * 0.22)) * 0.36 * s.amp * env;
      scY = 1.0 + 0.18 * env;
      const env = Math.min(1, dt / 0.22) * Math.max(0, 1 - Math.max(0, dt - (celebrateDur - 0.8)) / 0.8);
      dy = Math.abs(Math.sin(dt * 8.8 + s.phase + s.x * 0.20)) * 0.38 * s.amp * env;
      scY = 1.0 + 0.16 * env;
      armUp = env;
    } else if (s.isAway && awayBoom) {
      // Away team scored: only away corner celebrates
      const dt = t - awayGoalTime;
      const env = Math.min(1, dt / 0.25);
      dy = Math.abs(Math.sin(dt * 8.0 + s.phase)) * 0.32 * s.amp * env;
      scY = 1.0 + 0.15 * env;
      const env = Math.min(1, dt / 0.22);
      dy = Math.abs(Math.sin(dt * 8.2 + s.phase)) * 0.34 * s.amp * env;
      scY = 1.0 + 0.14 * env;
      armUp = env;
    } else if (!s.isAway && awayBoom) {
      // Home fans sink slightly in stunned silence when away team scores!
      const dt = t - awayGoalTime;
      dy = -0.07 * Math.min(1, dt / 0.35);
      dy = -0.08 * Math.min(1, dt / 0.35);
    }

    dummy.position.set(s.x, s.y + dy, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, scY, 1);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, s.y + 0.34 * scY + dy, s.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);

    // Arms swing high above shoulders in V-shape when cheering!
    const armY = s.y + dy + (0.06 + 0.32 * armUp) * scY;
    const armSpread = 0.19 + 0.07 * armUp;
    const waveWig = armUp > 0.1 ? Math.sin(t * 14 + s.phase) * 0.18 * armUp : 0;

    dummy.position.set(s.x - armSpread, armY, s.z + 0.03 * armUp);
    dummy.rotation.set(0, 0, 0.18 + armUp * 2.35 + waveWig);
    dummy.updateMatrix();
    armsL.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x + armSpread, armY, s.z + 0.03 * armUp);
    dummy.rotation.set(0, 0, -0.18 - armUp * 2.35 - waveWig);
    dummy.updateMatrix();
    armsR.setMatrixAt(i, dummy.matrix);
  }
  bodies.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  armsL.instanceMatrix.needsUpdate = true;
  armsR.instanceMatrix.needsUpdate = true;

  // Animate waving home flags (wave faster & sway pole when home team scores!)
  flags.forEach((fl, idx) => {
    const boost = homeBoom ? 2.1 : (awayBoom ? 0.35 : 1.0);
    fl.grp.rotation.z = Math.sin(t * (2.2 * boost) + idx * 1.7) * 0.08 * boost;
    const pos = fl.fGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x0 = fl.orig[k * 3];
      const u = (x0 + 0.825) / 1.65; // 0 at pole -> 1 at free tip
      const zWave = Math.sin(u * 4.2 - t * (5.5 * boost) + idx) * 0.16 * u * boost;
      pos.setZ(k, zWave);
    }
    pos.needsUpdate = true;
  });
}
