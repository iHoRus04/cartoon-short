// Shared 3D Prop Liveliness: Squash-and-Stretch, Drop Bounce, Contact Rings,
// Dynamic Contact Shadows & Secondary Desk Recoil (0 token boilerplate per episode!)
import { THREE, P, cv } from './engine.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// 1) Spring Pop-In with Squash-and-Stretch (never snap visible=true flat!)
export function applyPopSquash(obj, t, tStart, baseScale = 1.0, overshoot = 0.16) {
  const dt = t - tStart;
  if (dt < 0) {
    obj.visible = false;
    return false;
  }
  obj.visible = true;
  const s = 1 - Math.exp(-dt * 11.5) * Math.cos(dt * 20.5);
  const wave = Math.exp(-dt * 9.5) * Math.sin(dt * 22.0) * overshoot;
  const sx = baseScale * Math.max(0.01, s + wave * 0.75);
  const sy = baseScale * Math.max(0.01, s - wave * 1.05);
  const sz = baseScale * Math.max(0.01, s + wave * 0.75);
  obj.scale.set(sx, sy, sz);
  return true;
}

// 2) Gravity Drop + Damped Impact Squash-and-Stretch Bounce
export function dropBounce(t, tDropStart, tHit, yStart, yRest, bounceH = 0.045) {
  if (t < tDropStart) return { y: yStart, sx: 1, sy: 1, sz: 1, hit: false };
  if (t < tHit) {
    const u = cl((t - tDropStart) / Math.max(1e-4, tHit - tDropStart));
    const ease = u * u;
    const stretch = u * 0.10;
    return { y: yStart + (yRest - yStart) * ease, sx: 1 - stretch * 0.5, sy: 1 + stretch, sz: 1 - stretch * 0.5, hit: false };
  }
  const dt = t - tHit;
  const hop = Math.abs(Math.sin(dt * 18.0)) * Math.exp(-dt * 9.0) * bounceH;
  const sq = Math.exp(-dt * 11.0) * Math.cos(dt * 24.0) * 0.14;
  return { y: yRest + hop, sx: 1 + sq, sy: 1 - sq * 1.25, sz: 1 + sq, hit: true };
}

// 3) Secondary Recoil for nearby objects resting on the same desk/floor when a heavy slam hits!
export function secondaryRecoil(obj, baseY, baseRotZ, t, tHit, ampY = 0.016, ampRot = 0.045) {
  const dt = t - tHit;
  if (dt < 0 || dt > 0.55) {
    obj.position.y = baseY;
    obj.rotation.z = baseRotZ;
    return;
  }
  const hop = Math.abs(Math.sin(dt * 24.0)) * Math.exp(-dt * 9.5) * ampY;
  const tilt = Math.sin(dt * 28.0) * Math.exp(-dt * 8.5) * ampRot;
  obj.position.y = baseY + hop;
  obj.rotation.z = baseRotZ + tilt;
}

// 4) Dynamic Contact Shadow scaled & faded by height above surface
export function updateContactShadow(shadMesh, heightAboveSurface, baseScaleX = 1, baseScaleZ = 1, baseOp = 0.42) {
  if (!shadMesh) return;
  const h = Math.max(0, heightAboveSurface);
  const spread = 1 + h * 0.55;
  shadMesh.scale.set(baseScaleX * spread, baseScaleZ * spread, 1);
  if (shadMesh.material) shadMesh.material.opacity = baseOp * Math.exp(-h * 2.2);
}

// 5) Soft Expanding Contact Impact Ring (ndSkip=true so ink shader never outlines it)
export function makeContactRing(parent, hexCol = '#ffd93b', maxR = 0.42) {
  const tex = cv(256, 256, c => {
    const col = new THREE.Color(hexCol);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    const g = c.createRadialGradient(128, 128, 28, 128, 128, 122);
    g.addColorStop(0.0, `rgba(${rgb}, 0.0)`);
    g.addColorStop(0.62, `rgba(${rgb}, 0.55)`);
    g.addColorStop(0.82, `rgba(255, 248, 220, 0.85)`);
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
  m.renderOrder = 4;
  m.visible = false;
  parent.add(m);
  return m;
}

export function updateContactRing(ring, x, y, z, t, tHit, dur = 0.45) {
  const dt = t - tHit;
  if (dt < 0 || dt > dur) { ring.visible = false; return; }
  ring.visible = true;
  const u = dt / dur;
  const sc = 0.35 + 0.95 * (1 - Math.pow(1 - u, 2.4));
  ring.position.set(x, y + 0.012, z);
  ring.scale.set(sc, sc, 1);
  ring.material.opacity = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.pow(1 - u, 1.4) * 0.88;
}
