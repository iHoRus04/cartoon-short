import { drawRoundHair, drawHenryBeard, drawCaptainTrim } from './characters/hair_and_faces.js';
// Reusable 2.5D IK + 240Hz Spring Puppet Module (upgraded from cafe_moi / mau-5s)
// Supports 360-deg spherical head, 360-deg cylinder torso, Rhubarb A-H lip-sync,
// seamless seated/standing IK legs & arms, and 2-pass table/prop occlusion.

export const DEFAULT_INK = '#241726';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, u) => a + (b - a) * u;

export function normAng(a) {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

// 2-bone analytical IK
export function ik(a, c, l1, l2, pole) {
  const d = c.clone().sub(a);
  let n = Math.max(0.001, d.length());
  const u = d.clone().normalize();
  n = Math.min(n, l1 + l2 - 0.001);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return [a.clone().addScaledVector(u, x).addScaledVector(p, h), a.clone().addScaledVector(u, n)];
}

// Time-based 240Hz spring solver (render-rate independent: 30fps or 60fps produces identical physics)
export function springSim(vals, f, z, hz = 240) {
  const w = 2 * Math.PI * f, dt = 1 / hz;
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

export function makeShadowRig(THREE, parent) {
  const hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const cyls = [...Array(7)].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), hid);
    m.castShadow = true;
    m.userData.ndSkip = true;
    parent.add(m);
    return m;
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hid);
  ball.castShadow = true;
  ball.userData.ndSkip = true;
  parent.add(ball);
  return { cyls, ball, parent };
}

export function updateShadowRig(THREE, sr, J) {
  const up = new THREE.Vector3(0, 1, 0);
  const pOff = sr.parent ? sr.parent.position : new THREE.Vector3(0, 0, 0);
  const toLoc = (v) => v.clone().sub(pOff);
  const bone = (m, aW, bW, r) => {
    const a = toLoc(aW), b = toLoc(bW);
    const d = b.clone().sub(a);
    if (d.lengthSq() < 1e-6) return;
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(r, d.length(), r);
    m.quaternion.setFromUnitVectors(up, d.normalize());
  };
  let i = 0;
  for (const l of J.legs) { bone(sr.cyls[i++], l[0], l[1], 0.05); bone(sr.cyls[i++], l[1], l[2], 0.045); }
  for (const a of J.arms) { bone(sr.cyls[i++], a[0], a[2], 0.04); }
  bone(sr.cyls[i++], J.hip, J.chest, 0.14);
  sr.ball.position.copy(toLoc(J.head));
}

function el(g, x, y, rx, ry, f, w = 7, r = 0, ink = DEFAULT_INK) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, Math.PI * 2);
  g.fillStyle = f;
  g.fill();
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = ink;
    g.stroke();
  }
}

export function tube(g, pts, w, col, ink = DEFAULT_INK) {
  g.lineCap = g.lineJoin = 'round';
  for (const [c, ww] of [[ink, w + 12], [col, w]]) {
    g.strokeStyle = c;
    g.lineWidth = ww;
    const [a, m, b] = pts;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo(m.x * 1.8 - (a.x + b.x) * 0.4, m.y * 1.8 - (a.y + b.y) * 0.4, b.x, b.y);
    g.stroke();
  }
}

function splitQuadBezier(a, ctrl, b, t) {
  const p01 = { x: mix(a.x, ctrl.x, t), y: mix(a.y, ctrl.y, t) };
  const p12 = { x: mix(ctrl.x, b.x, t), y: mix(ctrl.y, b.y, t) };
  const mid = { x: mix(p01.x, p12.x, t), y: mix(p01.y, p12.y, t) };
  return { first: [a, p01, mid], second: [mid, p12, b], mid };
}

function strokeQuad(g, pts3, width, color, cap = 'round') {
  g.lineCap = cap;
  g.lineJoin = 'round';
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(pts3[0].x, pts3[0].y);
  g.quadraticCurveTo(pts3[1].x, pts3[1].y, pts3[2].x, pts3[2].y);
  g.stroke();
}

export function torsoSilhouettePath(g, proj, J) {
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

export function drawLegsAndPelvis(g, proj, J, ink = DEFAULT_INK) {
  const C = J.cfg;
  const h = proj(J.hip);
  const hs = h.s * C.scale;
  const legsProj = J.legs.map(l => l.map(proj));

  const drawBoot = (idx) => {
    const l = J.legs[idx], p = legsProj[idx], s = p[2].s;
    const toe = proj(l[2].clone().addScaledVector(J.fw, 0.075 * C.scale));
    el(
      g,
      (p[2].x + toe.x) / 2,
      (p[2].y + toe.y) / 2 + 0.008 * s,
      Math.hypot(toe.x - p[2].x, toe.y - p[2].y) / 2 + 0.062 * C.scale * s,
      0.044 * C.scale * s,
      C.shoes, 7,
      Math.atan2(toe.y - p[2].y, Math.abs(toe.x - p[2].x) + 1) * 0.4,
      ink
    );
  };

  // Helper to sample & stroke any sub-segment [t0, t1] of a leg quadratic curve
  const legSeg = (p, t0, t1, color, width, cap = 'butt') => {
    const [a, m, b] = p;
    const cx = m.x * 1.8 - (a.x + b.x) * 0.4;
    const cy = m.y * 1.8 - (a.y + b.y) * 0.4;
    const at = (t) => {
      const q = 1 - t;
      return {
        x: q * q * a.x + 2 * q * t * cx + t * t * b.x,
        y: q * q * a.y + 2 * q * t * cy + t * t * b.y,
        dx: 2 * (1 - t) * (cx - a.x) + 2 * t * (b.x - cx),
        dy: 2 * (1 - t) * (cy - a.y) + 2 * t * (b.y - cy)
      };
    };
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = cap;
    g.lineJoin = 'round';
    g.beginPath();
    const STEPS = 14;
    for (let n = 0; n <= STEPS; n++) {
      const q = at(t0 + (t1 - t0) * (n / STEPS));
      if (n === 0) g.moveTo(q.x, q.y);
      else g.lineTo(q.x, q.y);
    }
    g.stroke();
    return at;
  };

  // 1) Outer #241726 ink silhouette for pelvis + both full legs FIRST
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.ellipse(h.x, h.y + 0.01 * hs, 0.105 * hs, 0.065 * hs, 0, 0, Math.PI * 2);
  g.fillStyle = ink;
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = ink;
  g.stroke();

  legsProj.forEach((p) => {
    const w = 0.080 * C.scale * p[2].s;
    legSeg(p, 0.0, 1.0, ink, w + 12, 'round');
  });

  // 2) Seamless pelvis interior fill (shorts or pants) so leg ink caps never poke into the groin
  g.beginPath();
  g.ellipse(h.x, h.y + 0.01 * hs, 0.105 * hs, 0.065 * hs, 0, 0, Math.PI * 2);
  g.fillStyle = C.kit ? C.shorts : C.pants;
  g.fill();

  // 3) Back-to-front leg fills strictly at width w inside the w+12 ink border
  const order = [0, 1].sort((i, j) => legsProj[j][1].d - legsProj[i][1].d);
  order.forEach((idx, rank) => {
    const p = legsProj[idx];
    const w = 0.080 * C.scale * p[2].s;

    // Front leg overlap separator ink (from lower thigh down so pelvis stays seamless)
    if (rank === 1) {
      legSeg(p, 0.24, 1.0, ink, w + 11.5, 'round');
    }

    if (C.kit) {
      // Base skin underlay across knee zone, then butt-joined shorts & socks of exact width w
      legSeg(p, 0.36, 0.68, C.skin, w, 'butt');
      // Round cap at hip (inside shorts pelvis), flat butt cap at shorts hem (t = 0.43)
      const hipPt = p[0];
      g.beginPath();
      g.arc(hipPt.x, hipPt.y, w * 0.5, 0, Math.PI * 2);
      g.fillStyle = C.shorts;
      g.fill();
      const at = legSeg(p, 0.0, 0.43, C.shorts, w, 'butt');
      // Flat butt cap at sock collar (t = 0.63), round cap at ankle (covered by boot)
      legSeg(p, 0.63, 1.0, C.socks, w, 'butt');
      const ankPt = p[2];
      g.beginPath();
      g.arc(ankPt.x, ankPt.y, w * 0.5, 0, Math.PI * 2);
      g.fillStyle = C.socks;
      g.fill();

      // Fine perpendicular #241726 ink seams at shorts hem (0.43) and sock collar (0.63)
      for (const tSeam of [0.43, 0.63]) {
        const q = at(tSeam);
        const len = Math.hypot(q.dx, q.dy) || 1;
        const nx = -q.dy / len, ny = q.dx / len;
        const hw = w * 0.50;
        g.strokeStyle = ink;
        g.lineWidth = Math.max(1.8, w * 0.085);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(q.x - nx * hw, q.y - ny * hw);
        g.lineTo(q.x + nx * hw, q.y + ny * hw);
        g.stroke();
      }
    } else {
      legSeg(p, 0.0, 1.0, C.pants, w, 'round');
    }

    drawBoot(idx);
  });
}

function drawHandClean(g, x, y, s, skinCol, forearmAngle, inwardSign, withThumb, ink = DEFAULT_INK, pointUp = false) {
  const rx = 0.046 * s, ry = 0.033 * s;
  if (pointUp) {
    // Crisp cartoon #1 index-finger gesture: index finger on inner (thumb) side + tucked thumb + folded knuckles!
    const side = -1; // index finger on viewer-left edge of right hand so it never looks like a middle finger!
    const fx = x + side * rx * 0.36, fy = y - 0.050 * s;
    const fw = 0.0165 * s, fh = 0.048 * s;
    const tx = x + side * rx * 0.56, ty = y - 0.004 * s;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = ink; g.lineWidth = 11.5;
    // Outer ink pass: index finger + palm/knuckles + tucked side thumb
    g.beginPath(); g.roundRect(fx - fw, fy - fh, fw * 2, fh * 1.55, fw); g.stroke();
    g.beginPath(); g.ellipse(x + rx * 0.06, y + ry * 0.08, rx * 0.92, ry * 0.98, 0.08, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(tx, ty, 0.022 * s, 0.015 * s, -0.35, 0, Math.PI * 2); g.stroke();
    // Skin fill pass
    g.fillStyle = skinCol;
    g.beginPath(); g.roundRect(fx - fw, fy - fh, fw * 2, fh * 1.55, fw); g.fill();
    g.beginPath(); g.ellipse(x + rx * 0.06, y + ry * 0.08, rx * 0.92, ry * 0.98, 0.08, 0, Math.PI * 2); g.fill();
    // Subtle thumb crease ink so thumb & folded fingers read clearly
    g.strokeStyle = ink; g.lineWidth = Math.max(2.5, 0.008 * s);
    g.beginPath(); g.ellipse(tx, ty, 0.022 * s, 0.015 * s, -0.35, 0, Math.PI * 2); g.fill(); g.stroke();
    return;
  }
  const thAngle = forearmAngle + inwardSign * 0.65;
  const tx = x - Math.cos(forearmAngle) * rx * 0.18 + Math.cos(thAngle) * ry * 0.78;
  const ty = y - Math.sin(forearmAngle) * rx * 0.18 + Math.sin(thAngle) * ry * 0.78;
  const trx = 0.022 * s, try_ = 0.014 * s;

  g.strokeStyle = ink; g.lineWidth = 11.5;
  if (withThumb) { g.beginPath(); g.ellipse(tx, ty, trx, try_, thAngle, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.ellipse(x, y, rx, ry, forearmAngle, 0, Math.PI * 2); g.stroke();

  g.fillStyle = skinCol;
  if (withThumb) { g.beginPath(); g.ellipse(tx, ty, trx, try_, thAngle, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(x, y, rx, ry, forearmAngle, 0, Math.PI * 2); g.fill();
}

// 2-bone piecewise linear arm segment drawer [p0 (shoulder) -> pm (elbow) -> p2 (wrist)]
// Eliminates Bezier overshoot twisting at sharp elbow bends while keeping round cartoon elbow joints!
function drawArmSeg(g, p0, pm, p2, t0, t1, col, width, cap = 'round') {
  if (t1 <= t0 + 1e-4) return;
  const ptAt = (t) => {
    if (t <= 0.5) {
      const u = t * 2;
      return { x: p0.x + (pm.x - p0.x) * u, y: p0.y + (pm.y - p0.y) * u, dx: pm.x - p0.x, dy: pm.y - p0.y };
    }
    const u = (t - 0.5) * 2;
    return { x: pm.x + (p2.x - pm.x) * u, y: pm.y + (p2.y - pm.y) * u, dx: p2.x - pm.x, dy: p2.y - pm.y };
  };
  const a = ptAt(t0), b = ptAt(t1);
  g.save();
  g.strokeStyle = col;
  g.lineWidth = width;
  g.lineCap = cap;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(a.x, a.y);
  if (t0 < 0.5 && t1 > 0.5) g.lineTo(pm.x, pm.y);
  g.lineTo(b.x, b.y);
  g.stroke();
  g.restore();
  return ptAt;
}

export function drawArm(g, proj, a, J, sideIdx, withThumb = true, W = 1080, H = 1920, ink = DEFAULT_INK) {
  const p = a.map(proj);
  const s = p[2].s;
  const C = J.cfg;
  const wArm = 0.064 * C.scale * s;
  const [p0, pm, p2] = p;

  const chestD = proj(J.chest).d;
  // An arm is ONLY behind the torso if both its shoulder AND its elbow/hand stay behind the chest plane!
  const reachesForward = Math.min(pm.d, p2.d) < chestD - 0.035;
  const isFarArm = !reachesForward && (p0.d > chestD + 0.03);
  g.save();
  if (isFarArm) {
    torsoSilhouettePath(g, proj, J);
    g.rect(0, 0, W, H);
    g.clip('evenodd');
  }

  if (C.shortSleeve) {
    // 1) Bare lower upper-arm -> crisp round elbow joint (pm) -> forearm -> wrist
    drawArmSeg(g, p0, pm, p2, 0.34, 1.0, ink, wArm * 0.84 + 11.2, 'round');
    const at = drawArmSeg(g, p0, pm, p2, 0.34, 1.0, C.skin, wArm * 0.84, 'round');

    // 2) Short sleeve strictly on upper-arm bone [0.0 -> 0.38] (above elbow pm=0.50 -> NEVER twists or kinks!)
    const wSl = wArm * 1.06;
    const slMain = C.sleeveCol || C.shirtA;
    g.beginPath(); g.arc(p0.x, p0.y, (wSl + 11.5) / 2, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
    drawArmSeg(g, p0, pm, p2, 0.0, 0.38, ink, wSl + 11.5, 'butt');
    g.beginPath(); g.arc(p0.x, p0.y, wSl / 2, 0, Math.PI * 2); g.fillStyle = slMain; g.fill();
    drawArmSeg(g, p0, pm, p2, 0.0, 0.31, slMain, wSl, 'butt');

    const cuffCol = C.cuffCol || C.shirtB || slMain;
    drawArmSeg(g, p0, pm, p2, 0.31, 0.38, cuffCol, wSl, 'butt');

    // Crisp perpendicular sleeve-hem ink line at t=0.38
    if (at) {
      const q = at(0.38);
      const len = Math.hypot(q.dx, q.dy) || 1;
      const nx = -q.dy / len, ny = q.dx / len;
      g.strokeStyle = ink;
      g.lineWidth = Math.max(2.2, wSl * 0.11);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(q.x - nx * wSl * 0.52, q.y - ny * wSl * 0.52);
      g.lineTo(q.x + nx * wSl * 0.52, q.y + ny * wSl * 0.52);
      g.stroke();
    }
  } else {
    const sleeveCol = C.shirt === 'newells' ? (sideIdx === 0 ? C.shirtA : C.shirtB) : C.shirtA;
    drawArmSeg(g, p0, pm, p2, 0.0, 1.0, ink, wArm + 11.5, 'round');
    drawArmSeg(g, p0, pm, p2, 0.0, 1.0, sleeveCol, wArm, 'round');
    if (C.shirt === 'suit') {
      drawArmSeg(g, p0, pm, p2, 0.88, 1.0, ink, wArm * 0.88 + 8, 'butt');
      drawArmSeg(g, p0, pm, p2, 0.88, 1.0, '#f4f1ea', wArm * 0.88, 'butt');
    } else if (C.shirt === 'tracksuit_utd' || C.kit === 'tracksuit_utd') {
      drawArmSeg(g, p0, pm, p2, 0.04, 0.40, '#c81d2e', wArm * 0.30, 'round');
      drawArmSeg(g, p0, pm, p2, 0.90, 1.0, ink, wArm * 0.92 + 6, 'butt');
      drawArmSeg(g, p0, pm, p2, 0.90, 1.0, '#f0ede6', wArm * 0.92, 'butt');
    }
  }

  // Optional Captain's Armband cleanly on upper-arm bone (0.14 -> 0.25)
  if (C.armband && sideIdx === 0) {
    const wBand = wArm * (C.shortSleeve ? 1.10 : 1.06);
    drawArmSeg(g, p0, pm, p2, 0.14, 0.25, ink, wBand + 8, 'butt');
    drawArmSeg(g, p0, pm, p2, 0.14, 0.25, C.armbandCol || '#f5c438', wBand, 'butt');
  }

  const wristAngle = Math.atan2(p2.y - pm.y, p2.x - pm.x);
  const chestScreen = proj(J.chest);
  const inwardSign = (chestScreen.y - p2.y) >= 0 ? -1 : 1;
  const pointUp = (sideIdx === 0 && J.pointHandL) || (sideIdx === 1 && J.pointHandR);
  drawHandClean(g, p2.x, p2.y, C.scale * s, C.skin, wristAngle, inwardSign, withThumb, ink, pointUp);
  g.restore();
}

export function drawTorso(g, proj, cam, J, ink = DEFAULT_INK) {
  const C = J.cfg;
  const { P, s } = torsoSilhouettePath(g, proj, J);

  torsoSilhouettePath(g, proj, J);
  g.fillStyle = C.shirtA;
  g.fill();

  g.save();
  torsoSilhouettePath(g, proj, J);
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
    g.fillStyle = col; g.fill();
  };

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
    g.fillStyle = col; g.fill();
  };

  const drawCylNumber = (aCenter, uPos, numStr, fontScale) => {
    const th = normAng(aCenter + relYaw);
    const z = Math.cos(th);
    if (z <= 0.16) return;
    const v = Math.sin(th) * 0.155;
    const [nx, ny] = P(uPos, v);
    const [topX, topY] = P(uPos + 0.1, v);
    const torsoAng = Math.atan2(topX - nx, ny - topY);
    g.save();
    g.translate(nx, ny); g.rotate(torsoAng); g.scale(z, 1);
    g.font = `900 ${Math.round(fontScale * s)}px "DejaVu Sans", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, 0.018 * s);
    g.strokeStyle = C.numStroke || '#ffffff'; g.strokeText(numStr, 0, 0);
    g.fillStyle = C.numCol || '#18243d'; g.fillText(numStr, 0, 0);
    g.restore();
  };

  if (C.kit === 'portugal16') {
    // Portugal Euro 2016: crimson red body, darker shoulder yoke and forest-green trim.
    wrapBand360(0, 1.50, 0.82, 1.12, '#a81e2d');
    wrapBand360(0, 1.45, 0.99, 1.10, '#628558');
    wrapBand360(Math.PI, 1.45, 0.99, 1.10, '#628558');
    wrapBand360(1.12, 0.15, 0.04, 0.98, '#628558');
    wrapBand360(-1.12, 0.15, 0.04, 0.98, '#628558');
  } else if (C.kit === 'brazil02') {
    // Brazil 2002: canary yellow shirt, green collar and side panels.
    wrapBand360(0, 1.42, 0.99, 1.11, '#267957');
    wrapBand360(Math.PI, 1.42, 0.99, 1.11, '#267957');
    wrapBand360(1.16, 0.13, -0.02, 1.00, '#267957');
    wrapBand360(-1.16, 0.13, -0.02, 1.00, '#267957');
  } else if (C.kit === 'arsenal03') {
    // Arsenal 2003/04: white crew collar on red body with white sleeves.
    wrapBand360(0, 1.30, 0.99, 1.12, '#eeeae0');
    wrapBand360(Math.PI, 1.30, 0.99, 1.12, '#eeeae0');
    wrapBand360(0, 1.42, 0.96, 0.985, '#b51e33');
    wrapBand360(Math.PI, 1.42, 0.96, 0.985, '#b51e33');
  } else if (C.kit === 'france98') {
    // France 1998: royal blue shirt with white collar, red chest band & white stripe.
    wrapBand360(0, 1.33, 0.99, 1.12, '#eeeae0');
    wrapBand360(Math.PI, 1.33, 0.99, 1.12, '#eeeae0');
    wrapBand360(0, 1.48, 0.72, 0.80, '#c43d4a');
    wrapBand360(0, 1.48, 0.81, 0.85, '#eeeae0');
  } else if (C.kit === 'psg23') {
    // PSG: midnight navy with white centre stripe and red borders.
    wrapBand360(0, 0.39, -0.08, 1.18, '#eeeae0');
    wrapBand360(0.50, 0.075, -0.08, 1.18, '#d13445');
    wrapBand360(-0.50, 0.075, -0.08, 1.18, '#d13445');
    wrapBand360(0, 1.38, 0.99, 1.10, '#bd3042');
    wrapBand360(Math.PI, 1.38, 0.99, 1.10, '#bd3042');
  } else if (C.kit === 'city23') {
    // Manchester City: sky blue with burgundy collar and white edge.
    wrapBand360(0, 1.34, 0.99, 1.11, '#762d42');
    wrapBand360(Math.PI, 1.34, 0.99, 1.11, '#762d42');
    wrapBand360(0, 1.42, 0.965, 0.983, '#f0eee5');
    wrapBand360(Math.PI, 1.42, 0.965, 0.983, '#f0eee5');
  } else if (C.shirt === 'tracksuit_utd' || C.kit === 'tracksuit_utd') {
    // Manager tracksuit: charcoal-black torso, crimson chest yoke, white trim & front zipper
    wrapBand360(0, 1.50, 0.68, 1.12, '#c81d2e');
    wrapBand360(0, 1.50, 0.64, 0.68, '#f0ede6');
    wrapBand360(0, 1.36, 0.98, 1.12, '#1d202b');
    wrapBand360(Math.PI, 1.36, 0.98, 1.12, '#1d202b');
    wrap(0, -0.05, 1.12, 0.016, '#f0ede6');
    wrap(0, -0.05, 1.12, 0.007, '#241726');
  } else if (C.kit === 'utd_training') {
    // United training top: crimson body, dark charcoal shoulder panel & crisp white piping (no logo/sponsor)
    wrapBand360(0, 1.48, 0.82, 1.12, '#222634');
    wrapBand360(0, 1.48, 0.785, 0.82, '#f0ede6');
    wrapBand360(0, 1.36, 0.99, 1.12, '#1d202b');
    wrapBand360(Math.PI, 1.36, 0.99, 1.12, '#1d202b');
  } else if (C.kit === 'utd_clean') {
    // Clean red match jersey with white crew collar & side trim (no logo/sponsor)
    wrapBand360(0, 1.34, 0.98, 1.12, '#f2efe8');
    wrapBand360(Math.PI, 1.34, 0.98, 1.12, '#f2efe8');
    wrapBand360(1.16, 0.11, -0.02, 0.98, '#f2efe8');
    wrapBand360(-1.16, 0.11, -0.02, 0.98, '#f2efe8');
  } else if (C.kit === 'leeds_white') {
    // Rival Leeds-style off-white shirt (#eceae2 to avoid >0.98 white clip) with royal blue & gold trim
    wrapBand360(0, 1.36, 0.98, 1.12, '#1d4ea8');
    wrapBand360(Math.PI, 1.36, 0.98, 1.12, '#1d4ea8');
    wrapBand360(0, 1.42, 0.945, 0.98, '#f2c230');
    wrapBand360(Math.PI, 1.42, 0.945, 0.98, '#f2c230');
    wrapBand360(1.14, 0.14, -0.02, 0.98, '#1d4ea8');
    wrapBand360(-1.14, 0.14, -0.02, 0.98, '#1d4ea8');
    wrapBand360(1.02, 0.06, -0.02, 0.98, '#f2c230');
    wrapBand360(-1.02, 0.06, -0.02, 0.98, '#f2c230');
  } else if (C.kit === 'argentina22') {
    // Argentina 2022: sky-blue & off-white stripes with dark navy collar.
    for (let k = -4; k <= 3; k++) wrapBand360(k * (Math.PI / 3.0), 0.21, -0.1, 1.2, C.shirtB);
    wrapBand360(0, 1.40, 0.99, 1.12, '#202b3b');
    wrapBand360(Math.PI, 1.40, 0.99, 1.12, '#202b3b');
  } else if (C.shirt === 'argentina') {
    for (let k = -4; k <= 3; k++) wrapBand360(k * (Math.PI / 3.0), 0.21, -0.1, 1.2, C.shirtB);
    wrapBand360(0, 0.42, 0.92, 1.15, '#18243d');
    wrapBand360(Math.PI, 0.55, 0.94, 1.15, '#18243d');
  } else if (C.shirt === 'newells') {
    wrap(1.25, -0.1, 1.2, 0.16, C.shirtB);
    wrap(0.75, -0.1, 1.2, 0.10, C.shirtB);
    wrap(0, 0.92, 1.15, 0.048, '#ffffff');
  } else if (C.shirt === 'suit') {
    wrap(0, 0.22, 1.15, 0.070, '#f4f1ea');
    wrap(0, 0.18, 1.05, 0.024, C.tieCol || '#b83b2e');
    wrap(-0.09, 0.50, 1.15, 0.022, '#2d354d');
    wrap(0.09, 0.50, 1.15, 0.022, '#2d354d');
  } else if (C.shirt === 'raincoat') {
    // Open waterproof parka front showing plain red United jersey collar underneath + zipper line
    wrap(0, 0.58, 1.15, 0.068, C.innerShirt || '#c8102e');
    wrap(0, 0.88, 1.15, 0.045, '#f4f5fa');
    wrap(0, -0.05, 0.62, 0.016, '#241726');
    wrap(-0.10, 0.45, 1.12, 0.024, C.lapelCol || '#b57d18');
    wrap(0.10, 0.45, 1.12, 0.024, C.lapelCol || '#b57d18');
  } else {
    wrap(0, 0.92, 1.15, 0.044, C.shirtB || '#ffffff');
  }

  if (C.num) {
    if (C.frontNum !== false) drawCylNumber(0, 0.64, String(C.num), 0.095);
    drawCylNumber(Math.PI, 0.56, String(C.num), 0.155);
  }

  // Directional environmental lighting on 360-deg cylinder torso (Key Wrap + Cel Shadow + Rim + Bounce)
  const ev = J.envLight;
  const kPos = (ev && ev.keyPos) || J.lightPos;
  let litSide = 1; // +1 right, -1 left
  if (kPos) {
    const kP = proj(kPos), chP = proj(J.chest);
    litSide = (kP.x - chP.x) >= 0 ? 1 : -1;
  }
  const shCol = (ev && ev.shadCol) || '#1a102a';
  const shInt = (ev && ev.shadInt != null) ? ev.shadInt : 0.20;
  g.save();
  g.globalAlpha = shInt;
  g.fillStyle = shCol;
  g.beginPath();
  g.moveTo(...P(-0.3, -litSide * 0.03)); g.lineTo(...P(1.3, -litSide * 0.06));
  g.lineTo(...P(1.3, -litSide * 0.34)); g.lineTo(...P(-0.3, -litSide * 0.34));
  g.closePath();
  g.fill();
  g.restore();

  if (ev && ev.keyCol && ev.keyInt) {
    const [kx0, ky0] = P(0.55, litSide * 0.17);
    const [kx1, ky1] = P(0.55, -litSide * 0.12);
    const kGrd = g.createLinearGradient(kx0, ky0, kx1, ky1);
    kGrd.addColorStop(0, ev.keyCol);
    kGrd.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = ev.keyInt * 0.65;
    g.fillStyle = kGrd;
    g.fillRect(Math.min(kx0, kx1) - 0.3 * s, Math.min(ky0, ky1) - 0.5 * s, Math.abs(kx1 - kx0) + 0.6 * s, 1.0 * s);
    g.restore();
  }

  if (ev && Array.isArray(ev.bounceLights)) {
    const chP = proj(J.chest);
    for (const bl of ev.bounceLights) {
      if (!bl || !bl.pos || !bl.int) continue;
      const bP = proj(bl.pos);
      const bSide = (bP.x - chP.x) >= 0 ? 1 : -1;
      const [bx0, by0] = P(0.55, bSide * 0.17);
      const [bx1, by1] = P(0.55, 0);
      const bGrd = g.createLinearGradient(bx0, by0, bx1, by1);
      bGrd.addColorStop(0, bl.col || '#ffd93b');
      bGrd.addColorStop(1, 'rgba(255,255,255,0)');
      g.save();
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = cl(bl.int, 0, 0.8) * 0.72;
      g.fillStyle = bGrd;
      g.fillRect(chP.x - 0.45 * s, chP.y - 0.45 * s, 0.90 * s, 0.95 * s);
      g.restore();
    }
  }
  g.restore();

  g.save();
  g.lineCap = 'round';
  g.strokeStyle = (ev && ev.rimCol) || 'rgba(255,250,235,0.68)';
  g.globalAlpha = (ev && ev.rimInt != null) ? ev.rimInt * 0.85 : 0.72;
  g.lineWidth = 0.020 * s;
  g.beginPath();
  g.moveTo(...P(0.42, litSide * 0.135));
  g.quadraticCurveTo(...P(0.7, litSide * 0.145), ...P(0.88, litSide * 0.115));
  g.stroke();
  g.restore();

  torsoSilhouettePath(g, proj, J);
  g.lineWidth = 8; g.strokeStyle = ink; g.stroke();
}

export function drawHead(g, proj, cam, lightPos, J, face, ink = DEFAULT_INK) {
  const C = J.cfg;
  const c = proj(J.head), s = c.s, r = C.headR * s;
  const camYaw = Math.atan2(cam.position.x - J.head.x, cam.position.z - J.head.z);
  const relYaw = normAng(J.hyaw - camYaw);
  const tilt = (proj(J.head).x - proj(J.chest).x) / r * 0.35 + (face.tiltExtra || 0);
  const pop = face.pop || 1;
  const stretch = J.stretch || 0;

  const sph = (a, rad = r * 0.90) => {
    const th = normAng(a + relYaw);
    return [Math.sin(th) * rad, Math.cos(th), th];
  };

  g.save();
  g.translate(c.x, c.y);
  g.rotate(tilt);
  g.scale((1 - stretch * 0.65) / pop, (1 + stretch * 0.9) * pop);

  const earAngles = [-1.48, 1.48];
  for (const ea of earAngles) {
    const [ex, ez] = sph(ea, r * 0.98);
    if (ez <= 0.22) el(g, ex, r * 0.06, r * 0.16, r * 0.22, C.skin, 6.5, 0, ink);
  }

  el(g, 0, 0, r, r * 1.02, C.skin, 0, 0, ink);
  g.save(); g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 0.95, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = 'rgba(255, 240, 218, 0.12)'; g.fillRect(-r, -r, r * 2, r * 2); g.restore();

  g.save();
  g.beginPath();
  g.ellipse(0, 0, r, r * 1.02, 0, 0, Math.PI * 2);
  g.clip();

  if (C.beard) {
    const thLo = Math.max(-Math.PI * 0.5, relYaw - 1.32);
    const thHi = Math.min(Math.PI * 0.5, relYaw + 1.32);
    if (thHi > thLo + 0.01) {
      const N = 24;
      const beardTopY = (a) => {
        const aa = Math.abs(a);
        if (aa < 0.34) return r * (0.28 + 0.08 * (aa / 0.34));
        if (aa < 1.12) { const u = (aa - 0.34) / (1.12 - 0.34); return r * (0.36 - 0.26 * u * u); }
        return r * 0.08;
      };
      g.beginPath();
      for (let i = 0; i <= N; i++) {
        const th = mix(thLo, thHi, i / N);
        const x = Math.sin(th) * r * 1.01, y = beardTopY(th - relYaw);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      const xR = Math.sin(thHi) * r * 1.01, xL = Math.sin(thLo) * r * 1.01;
      const xMid = Math.sin(cl(relYaw, thLo, thHi)) * r * 0.6;
      g.lineTo(xR, r * 0.62);
      g.quadraticCurveTo(xR, r * 1.08, xMid, r * 1.08);
      g.quadraticCurveTo(xL, r * 1.08, xL, r * 0.62);
      g.closePath();

      const [mx0, mz0] = sph(0, r * 0.88);
      if (mz0 > 0.05) {
        const mOpen = (face.mouth === 'cheer' || face.mouth === 'surprise' || face.mouth === 'D') ? 1.25 : 1.0;
        const mw = r * 0.22 * Math.max(0.28, mz0), mh = r * 0.135 * mOpen, my = r * 0.50;
        g.moveTo(mx0 - mw, my - mh * 0.65);
        g.quadraticCurveTo(mx0, my - mh * 0.95, mx0 + mw, my - mh * 0.65);
        g.quadraticCurveTo(mx0 + mw * 1.05, my + mh * 1.05, mx0 + mw * 0.32, my + mh * 1.15);
        g.quadraticCurveTo(mx0, my + mh * 0.48, mx0 - mw * 0.32, my + mh * 1.15);
        g.quadraticCurveTo(mx0 - mw * 1.05, my + mh * 1.05, mx0 - mw, my - mh * 0.65);
      }
      g.fillStyle = C.beard; g.fill('evenodd');
      g.lineWidth = 5.5; g.strokeStyle = ink; g.stroke();
    }
  }

  if (C.detail === 'henry') drawHenryBeard(g, r, relYaw, C, face, sph, ink);
  if (C.detail === 'captain_trim') drawCaptainTrim(g, r, relYaw, C, sph, ink);

  // Continuous 360-deg spherical base hairline wrap (smooth front -> 3/4 -> profile -> back-of-head with ZERO seam!)
  if (!C.silhouette && C.hairStyle !== 'bald' && C.hairStyle !== 'shaved') {
    const isShort = C.hairStyle === 'cropped' || C.hairStyle === 'buzz';
    const napeDepth = C.hairStyle === 'messi_current' ? 0.34 : (isShort ? 0.52 : 0.62);
    const frontLine = C.hairStyle === 'messi_current' ? -0.54 : -0.74;
    const hairLineY = (a) => {
      const aa = Math.abs(a);
      if (aa < 1.05) return r * (frontLine + (C.hairStyle === 'messi_current' ? 0.05 * Math.sin(a * 2.4 + 0.5) : 0));
      if (aa < 1.56) {
        const u = (aa - 1.05) / 0.51;
        const s = u * u * (3 - 2 * u);
        return r * mix(frontLine, -0.04, s);
      }
      const u = cl((aa - 1.56) / (Math.PI - 1.56));
      return r * mix(-0.04, napeDepth, Math.sin(u * Math.PI * 0.5));
    };
    g.beginPath();
    g.moveTo(-r * 1.05, -r * 1.12);
    for (let i = 0; i <= 36; i++) {
      const th = mix(-Math.PI * 0.5, Math.PI * 0.5, i / 36);
      g.lineTo(Math.sin(th) * r * 1.05, hairLineY(normAng(th - relYaw)));
    }
    g.lineTo(r * 1.05, -r * 1.12);
    g.closePath();
    g.fillStyle = C.hair || '#261b16'; g.fill();
    // Only stroke hairline when facing back/side or messi_current so front crown never creates a double-seam!
    if (C.hairStyle === 'messi_current' || Math.cos(relYaw) < 0.25) {
      g.beginPath();
      for (let i = 0; i <= 36; i++) {
        const th = mix(-Math.PI * 0.5, Math.PI * 0.5, i / 36);
        const xh = Math.sin(th) * r * 1.05;
        const yh = hairLineY(normAng(th - relYaw));
        if (i === 0) g.moveTo(xh, yh); else g.lineTo(xh, yh);
      }
      g.lineWidth = 5.4; g.strokeStyle = ink; g.stroke();
    }

    // Back-of-head subtle hair contour streaks rotating continuously with relYaw
    const backVis = cl((-Math.cos(relYaw) + 0.15) / 0.75);
    if (backVis > 0.05) {
      g.save();
      g.clip();
      g.globalAlpha = backVis * (C.hairStyle === 'slick_back' ? 0.38 : 0.20);
      g.strokeStyle = C.hairStyle === 'slick_back' ? '#9aa8c4' : '#ffffff';
      g.lineWidth = Math.max(2.4, r * 0.030);
      for (const da of [-0.42, 0.0, 0.42]) {
        const ax = Math.sin(normAng(Math.PI + da - relYaw)) * r * 0.85;
        g.beginPath();
        g.moveTo(ax * 0.85, -r * 0.85);
        g.quadraticCurveTo(ax * 0.95, -r * 0.10, ax * 0.72, r * (napeDepth - 0.10));
        g.stroke();
      }
      g.restore();
    }
  }

  // Real environmental 2.5D head lighting: Directional Key Wrap + Cel Shadow + Rotating Rim + Multi-Bounce
  const ev = J.envLight;
  const L = proj((ev && ev.keyPos) || lightPos);
  const dx = L.x - c.x, dy = L.y - c.y, n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n;
  const lAng = Math.atan2(uy, ux) - tilt;

  // 1) Soft directional key-light sheen on the lit hemisphere facing the 3D light
  if (ev && ev.keyCol && ev.keyInt) {
    const kGrd = g.createRadialGradient(ux * r * 0.65, uy * r * 0.65, r * 0.08, ux * r * 0.35, uy * r * 0.35, r * 1.18);
    kGrd.addColorStop(0, ev.keyCol);
    kGrd.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = ev.keyInt * 0.72;
    g.fillStyle = kGrd;
    g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
    g.restore();
  }

  // 2) Cel-shaded shadow crescent on the hemisphere opposite the 3D light
  g.save();
  g.beginPath();
  g.rect(-2 * r, -2 * r, 4 * r, 4 * r);
  g.ellipse(ux * r * 0.25, uy * r * 0.25, r * 1.00, r * 1.02, 0, 0, Math.PI * 2);
  g.fillStyle = (ev && ev.shadCol) || '#4b2030';
  g.globalAlpha = (ev && ev.shadInt != null) ? ev.shadInt : 0.10;
  g.fill('evenodd');
  g.restore();

  // 3) Multi-source colored environmental bounce lights (e.g. monitor glow, split choice boards, grass bounce)
  if (ev && Array.isArray(ev.bounceLights)) {
    for (const bl of ev.bounceLights) {
      if (!bl || !bl.pos || !bl.int) continue;
      const bP = proj(bl.pos);
      const bdx = bP.x - c.x, bdy = bP.y - c.y, bn = Math.hypot(bdx, bdy) || 1;
      const bux = bdx / bn, buy = bdy / bn;
      const bAng = Math.atan2(buy, bux) - tilt;
      const bGrd = g.createRadialGradient(bux * r * 0.92, buy * r * 0.92, r * 0.05, bux * r * 0.65, buy * r * 0.65, r * 0.92);
      bGrd.addColorStop(0, bl.col || '#ffd93b');
      bGrd.addColorStop(1, 'rgba(255,255,255,0)');
      g.save();
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = cl(bl.int, 0, 0.85) * 0.82;
      g.fillStyle = bGrd;
      g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      g.beginPath();
      g.ellipse(0, 0, r * 0.93, r * 0.95, 0, bAng - 0.65, bAng + 0.65);
      g.strokeStyle = bl.col || '#ffd93b';
      g.lineWidth = Math.max(4, r * 0.075);
      g.lineCap = 'round';
      g.stroke();
      g.restore();
    }
  }

  // 4) Dynamic directional rim light rotating cleanly toward the 3D key light!
  g.save();
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = (ev && ev.rimInt != null) ? ev.rimInt : 0.72;
  g.beginPath();
  g.ellipse(0, 0, r * 0.93, r * 0.95, 0, lAng - 0.78, lAng + 0.78);
  g.strokeStyle = C.rimCol || (ev && ev.rimCol) || '#fffdf2';
  g.lineWidth = C.silhouette ? 7.0 : Math.max(5, r * 0.072);
  g.lineCap = 'round';
  g.stroke();
  g.restore();
  g.restore();

  el(g, 0, 0, r, r * 1.02, 'transparent', 8, 0, ink);

  if (C.silhouette) {
    // Anonymous shadow-styled player head: dark cap hair + rim light, zero facial likeness
    g.beginPath();
    g.moveTo(-r * 0.96, -r * 0.20);
    g.bezierCurveTo(-r * 0.94, -r * 1.20, r * 0.94, -r * 1.20, r * 0.96, -r * 0.20);
    g.quadraticCurveTo(0, Math.cos(relYaw) < 0 ? r * 0.32 : -r * 0.68, -r * 0.96, -r * 0.20);
    g.closePath();
    g.fillStyle = C.hair || '#131a29'; g.fill();
    g.lineWidth = 7; g.strokeStyle = ink; g.stroke();
    g.restore();
    return;
  }

  const fx = (a) => { const [x, z] = sph(a, r * 0.88); return [x, z]; };

  for (const k of [-1, 1]) {
    const [x, z] = fx(k * 0.36);
    if (z < 0.10) continue;
    const sx = Math.max(0.26, z), y = r * 0.05;
    const blink = face.blink || 0;
    const eyeOpen = (face.eye ?? 1) * (1 - blink);

    if (face.happyArc && blink < 0.5) {
      g.lineWidth = 6.5; g.lineCap = 'round'; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(x - r * 0.11 * sx, y + r * 0.03); g.quadraticCurveTo(x, y - r * 0.11, x + r * 0.11 * sx, y + r * 0.03); g.stroke();
    } else if (eyeOpen < 0.22) {
      g.lineWidth = 6.5; g.lineCap = 'round'; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(x - r * 0.115 * sx, y + r * 0.01); g.quadraticCurveTo(x, y + r * 0.06, x + r * 0.115 * sx, y + r * 0.01); g.stroke();
    } else if (face.wide) {
      el(g, x, y, r * 0.135 * sx, r * 0.165 * Math.min(1.2, eyeOpen), '#ffffff', 5.5, 0, ink);
      el(g, x + (face.lookX || 0) * r * 0.04, y + (face.lookY || 0) * r * 0.03, r * 0.068 * sx, r * 0.088, ink, 0, 0, ink);
      el(g, x + (face.lookX || 0) * r * 0.04 + r * 0.022 * sx, y + (face.lookY || 0) * r * 0.03 - r * 0.028, r * 0.024 * sx, r * 0.028, '#ffffff', 0, 0, ink);
    } else {
      el(g, x + (face.lookX || 0) * r * 0.045, y + (face.lookY || 0) * r * 0.03, r * 0.095 * sx, r * 0.135 * eyeOpen, ink, 0, 0, ink);
      el(g, x + (face.lookX || 0) * r * 0.045 + r * 0.03 * sx, y + (face.lookY || 0) * r * 0.03 - r * 0.04 * eyeOpen, r * 0.032 * sx, r * 0.038 * eyeOpen, '#f2f4fa', 0, 0, ink);
    }

    if (C.glasses) {
      g.beginPath(); g.ellipse(x, y, r * 0.21 * sx, r * 0.21, 0, 0, Math.PI * 2);
      g.lineWidth = 5.5; g.strokeStyle = ink; g.stroke();
    }

    const bLift = (k < 0 ? (face.browL ?? face.brow ?? 0) : (face.browR ?? face.brow ?? 0));
    const bAng = (k < 0 ? (face.angL ?? face.ang ?? 0) : (face.angR ?? face.ang ?? 0));
    const by = y - r * 0.28 - bLift * r * 0.095;
    g.lineWidth = r * 0.068; g.lineCap = 'round'; g.strokeStyle = ink;
    g.beginPath();
    g.moveTo(x - r * 0.13 * sx, by + k * bAng * r * 0.065);
    g.quadraticCurveTo(x, by - r * 0.03, x + r * 0.13 * sx, by - k * bAng * r * 0.065);
    g.stroke();
  }

  if (C.glasses) {
    const [bx, bz] = fx(0);
    if (bz > 0.15) {
      g.lineWidth = 5; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(bx - r * 0.14 * bz, r * 0.04); g.lineTo(bx + r * 0.14 * bz, r * 0.04); g.stroke();
    }
  }

  const [nx, nz] = sph(0, r * 0.92);
  if (nz > 0.05) {
    g.lineWidth = 5; g.strokeStyle = ink;
    g.beginPath(); g.arc(nx + Math.sin(relYaw) * r * 0.05, r * 0.21, r * 0.045, 0.2, Math.PI - 0.2); g.stroke();
  }

  // Mouth & Rhubarb Lip-Sync A-H
  const [mx, mz] = fx(0);
  if (mz > 0.05) {
    const scX = Math.max(0.28, mz), w = r * 0.165 * scX, y = C.beard ? r * 0.49 : r * 0.44;
    const mType = face.viseme && face.viseme !== 'X' ? face.viseme : (face.mouth || 'line');
    g.lineCap = g.lineJoin = 'round';

    if (face.shout && (mType === 'C' || mType === 'D' || mType === 'E' || mType === 'F' || mType === 'H')) {
      // Dramatic shouting Rhubarb mouth (wide open downward, upper/lower teeth & tongue — never looks like a smile!)
      const isRound = mType === 'E' || mType === 'F';
      const mw = w * (isRound ? 0.78 : (mType === 'D' ? 1.18 : 1.04));
      const mh = r * (mType === 'D' ? 0.155 : (isRound ? 0.132 : 0.118));
      const sPath = () => {
        g.beginPath();
        g.moveTo(mx - mw, y + mh * 0.18);
        g.quadraticCurveTo(mx, y - mh * 0.82, mx + mw, y + mh * 0.18);
        g.quadraticCurveTo(mx + mw * 0.85, y + mh * 1.12, mx, y + mh * 1.05);
        g.quadraticCurveTo(mx - mw * 0.85, y + mh * 1.12, mx - mw, y + mh * 0.18);
        g.closePath();
      };
      sPath(); g.fillStyle = '#5a1b2d'; g.fill();
      g.save(); sPath(); g.clip();
      g.fillStyle = '#ffffff';
      g.fillRect(mx - mw, y - mh * 0.75, mw * 2, mh * 0.44);
      g.fillStyle = '#e0586c';
      g.beginPath(); g.ellipse(mx, y + mh * 0.88, mw * 0.62, mh * 0.36, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      sPath(); g.lineWidth = 5.6; g.strokeStyle = ink; g.stroke();
    } else if (mType === 'A') {
      g.beginPath(); g.moveTo(mx - w * 0.9, y); g.quadraticCurveTo(mx, y + r * 0.015, mx + w * 0.9, y);
      g.lineWidth = 6.2; g.strokeStyle = ink; g.stroke();
    } else if (mType === 'smirk') {
      g.beginPath(); g.moveTo(mx - w * 0.85, y + r * 0.015); g.quadraticCurveTo(mx + w * 0.1, y + r * 0.045, mx + w * 0.98, y - r * 0.045);
      g.lineWidth = 6.2; g.strokeStyle = ink; g.stroke();
      g.beginPath(); g.moveTo(mx + w * 0.88, y - r * 0.075); g.quadraticCurveTo(mx + w * 1.12, y - r * 0.045, mx + w * 1.02, y - r * 0.005);
      g.lineWidth = 4.2; g.stroke();
    } else if (mType === 'smile' || mType === 'cheer' || mType === 'C' || mType === 'D' || mType === 'H') {
      const openH = (mType === 'cheer' || mType === 'D') ? r * 0.135 : r * 0.095;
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
      mPath(); g.lineWidth = 5.5; g.strokeStyle = ink; g.stroke();
    } else if (mType === 'grit' || mType === 'B' || mType === 'G') {
      const mw = w * 0.96, mh = r * 0.046;
      const gPath = () => {
        g.beginPath();
        g.moveTo(mx - mw, y - mh * 0.6); g.quadraticCurveTo(mx, y - mh * 0.9, mx + mw, y - mh * 0.6);
        g.lineTo(mx + mw * 0.92, y + mh * 0.85); g.quadraticCurveTo(mx, y + mh * 1.1, mx - mw * 0.92, y + mh * 0.85);
        g.closePath();
      };
      gPath(); g.fillStyle = '#ffffff'; g.fill();
      if (mType === 'grit') {
        g.save(); gPath(); g.clip();
        g.strokeStyle = ink; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(mx - mw, y + mh * 0.12); g.lineTo(mx + mw, y + mh * 0.12); g.stroke();
        for (const tx of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(mx + mw * tx, y - mh); g.lineTo(mx + mw * tx, y + mh * 1.2); g.stroke(); }
        g.restore();
      }
      gPath(); g.lineWidth = 5.5; g.strokeStyle = ink; g.stroke();
    } else if (mType === 'surprise' || mType === 'E' || mType === 'F') {
      const rxM = mType === 'F' ? w * 0.48 : w * 0.64;
      const ryM = mType === 'F' ? r * 0.052 : r * 0.088;
      g.beginPath(); g.ellipse(mx, y + r * 0.015, rxM, ryM, 0, 0, Math.PI * 2);
      g.fillStyle = '#5a1b2d'; g.fill();
      if (mType !== 'F') {
        g.save(); g.clip();
        g.fillStyle = '#d95b6d'; g.beginPath(); g.ellipse(mx, y + ryM * 0.85, rxM * 0.7, ryM * 0.45, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        g.beginPath(); g.ellipse(mx, y + r * 0.015, rxM, ryM, 0, 0, Math.PI * 2);
      }
      g.lineWidth = 5.8; g.strokeStyle = ink; g.stroke();
    } else if (mType === 'frown') {
      // Clear downward tense/worried mouth curve (never falls through to default smile!)
      g.beginPath();
      g.moveTo(mx - w * 0.88, y + r * 0.055);
      g.quadraticCurveTo(mx, y - r * 0.045, mx + w * 0.88, y + r * 0.055);
      g.lineWidth = 6.2; g.strokeStyle = ink; g.stroke();
    } else {
      const cu = (face.curve ?? 0.35) * r * 0.11;
      g.beginPath(); g.moveTo(mx - w, y - cu * 0.4); g.quadraticCurveTo(mx, y + cu, mx + w, y - cu * 0.4);
      g.lineWidth = 6.2; g.strokeStyle = ink; g.stroke();
    }
  }

  // Secondary hair motion driven by 240Hz spring stretch & head tilt (natural hair bounce & inertia!)
  const hairMotion = {
    bounceY: -cl(J.stretch || 0, -0.05, 0.06) * r * 1.35,
    swayX: -cl(tilt, -0.25, 0.25) * r * 0.22,
    rot: -cl(tilt, -0.25, 0.25) * 0.26
  };

  if (C.hairStyle === 'messi_current') {
    const qx = Math.sin(relYaw) * r * 0.35 + hairMotion.swayX * 0.6;
    const by = hairMotion.bounceY;
    g.save();
    g.translate(0, by);
    g.beginPath();
    g.moveTo(-r * 0.74, -r * 0.74);
    g.bezierCurveTo(-r * 0.52, -r * 1.18, qx + r * 0.34, -r * 1.24, r * 0.76, -r * 0.72);
    g.quadraticCurveTo(qx, -r * 0.62, -r * 0.74, -r * 0.74);
    g.closePath();
    g.fillStyle = C.hair; g.fill();
    g.beginPath();
    g.moveTo(-r * 0.74, -r * 0.74);
    g.bezierCurveTo(-r * 0.52, -r * 1.18, qx + r * 0.34, -r * 1.24, r * 0.76, -r * 0.72);
    g.lineWidth = 7.5; g.strokeStyle = ink; g.stroke();
    g.restore();
  } else { drawRoundHair(g, r, relYaw, C, ink, hairMotion); }
  for (const ea of earAngles) {
    const [ex, ez] = sph(ea, r * 0.88);
    if (ez > 0.22) {
      el(g, ex, r * 0.06, r * 0.13, r * 0.20, C.skin, 6, 0, ink);
      g.beginPath(); g.arc(ex, r * 0.06, r * 0.06, -0.8, 1.4);
      g.lineWidth = 4; g.strokeStyle = ink; g.stroke();
    }
  }

  if (face.sweat) {
    const sx = r * 0.68, sy = -r * 0.18;
    g.beginPath();
    g.moveTo(sx, sy - r * 0.15);
    g.bezierCurveTo(sx + r * 0.11, sy, sx + r * 0.10, sy + r * 0.14, sx, sy + r * 0.14);
    g.bezierCurveTo(sx - r * 0.10, sy + r * 0.14, sx - r * 0.11, sy, sx, sy - r * 0.15);
    g.closePath();
    g.fillStyle = '#7ed4ff'; g.fill();
    g.lineWidth = 4.5; g.strokeStyle = ink; g.stroke();
  }

  g.restore();
}
