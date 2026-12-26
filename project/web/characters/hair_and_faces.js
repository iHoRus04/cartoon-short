// Shared 2.5D Cartoon Hair & Facial Features Library
// Keeps all characters unified with the round 2.5D puppet head, cartoon dot eyes, and #241726 ink outline.

function normAngLocal(a) {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

// Thierry Henry's clean, trimmed chinstrap goatee & moustache on the shared 2.5D round face.
export function drawHenryBeard(g, r, relYaw, C, face, sph, ink) {
  const thLo = Math.max(-Math.PI * 0.5, relYaw - 1.24);
  const thHi = Math.min(Math.PI * 0.5, relYaw + 1.24);
  if (thHi <= thLo + 0.02) return;

  const beardCol = C.beardCol || '#2c1f1a';
  const N = 24;
  const strapTopY = (a) => {
    const aa = Math.abs(a);
    if (aa < 0.34) return r * (0.55 - 0.04 * Math.cos((aa / 0.34) * Math.PI * 0.5));
    if (aa < 1.15) {
      const u = (aa - 0.34) / (1.15 - 0.34);
      return r * (0.55 - 0.30 * u * u);
    }
    return r * 0.25;
  };

  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';

  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = thLo + (thHi - thLo) * (i / N);
    const x = Math.sin(th) * r * 1.01;
    const y = strapTopY(normAngLocal(th - relYaw));
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  const xR = Math.sin(thHi) * r * 1.01;
  const xL = Math.sin(thLo) * r * 1.01;
  const midTh = Math.max(thLo, Math.min(thHi, relYaw));
  const xMid = Math.sin(midTh) * r * 0.58;
  g.lineTo(xR, r * 0.68);
  g.quadraticCurveTo(xR, r * 1.06, xMid, r * 1.06);
  g.quadraticCurveTo(xL, r * 1.06, xL, r * 0.68);
  g.closePath();
  g.fillStyle = beardCol;
  g.fill();
  g.lineWidth = 4.6;
  g.strokeStyle = ink;
  g.stroke();

  const [mx, mz] = sph(0, r * 0.88);
  if (mz > 0.10) {
    const scX = Math.max(0.28, mz);
    const mw = r * 0.23 * scX;
    const my = r * 0.355;
    g.beginPath();
    g.moveTo(mx - mw, my + r * 0.035);
    g.quadraticCurveTo(mx - mw * 0.45, my - r * 0.042, mx, my - r * 0.022);
    g.quadraticCurveTo(mx + mw * 0.45, my - r * 0.042, mx + mw, my + r * 0.035);
    g.quadraticCurveTo(mx + mw * 0.92, my + r * 0.072, mx, my + r * 0.046);
    g.quadraticCurveTo(mx - mw * 0.92, my + r * 0.072, mx - mw, my + r * 0.035);
    g.closePath();
    g.fillStyle = beardCol;
    g.fill();
    g.lineWidth = 3.8;
    g.strokeStyle = ink;
    g.stroke();

    const sw = r * 0.055 * scX;
    g.beginPath();
    g.ellipse(mx, r * 0.56, sw, r * 0.036, 0, 0, Math.PI * 2);
    g.fillStyle = beardCol;
    g.fill();
  }

  g.restore();
}

// Sharp designer stubble / jawline trim for arrogant star captain
export function drawCaptainTrim(g, r, relYaw, C, sph, ink) {
  const thLo = Math.max(-Math.PI * 0.5, relYaw - 1.18);
  const thHi = Math.min(Math.PI * 0.5, relYaw + 1.18);
  if (thHi <= thLo + 0.02) return;
  const col = C.beardCol || '#2b1e17';
  const N = 22;
  g.save();
  g.globalAlpha = 0.58;
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = thLo + (thHi - thLo) * (i / N);
    const a = Math.abs(normAngLocal(th - relYaw));
    const topY = a < 0.38 ? r * 0.74 : r * (0.74 - 0.24 * Math.min(1, (a - 0.38) / 0.78));
    const x = Math.sin(th) * r * 1.002;
    if (i === 0) g.moveTo(x, topY);
    else g.lineTo(x, topY);
  }
  const xR = Math.sin(thHi) * r * 1.002;
  const xL = Math.sin(thLo) * r * 1.002;
  const xMid = Math.sin(Math.max(thLo, Math.min(thHi, relYaw))) * r * 0.55;
  g.lineTo(xR, r * 0.78);
  g.quadraticCurveTo(xR, r * 1.03, xMid, r * 1.03);
  g.quadraticCurveTo(xL, r * 1.03, xL, r * 0.78);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  g.restore();
}

// Stylized cartoon hair crown & secondary motion on the shared 360-deg round 2.5D head.
// Continuous 360-deg interpolation (ZERO angle threshold snaps from 0 -> 180 deg, Alt Legends smoothness!).
export function drawRoundHair(g, r, yaw, C, ink, motion = null) {
  const style = C.hairStyle;
  const front = Math.cos(yaw);
  const by = motion ? motion.bounceY : 0;
  const swX = motion ? motion.swayX : 0;
  const rotM = motion ? motion.rot : 0;
  const shift = Math.sin(yaw) * r * 0.26 + swX * 0.55;
  if (style === 'bald') return;

  // Smooth continuous blend factor: 1.0 at full front -> 0.0 as head turns past profile to back
  const uF = Math.max(0, Math.min(1, (front + 0.08) / 0.82));
  const frontW = uF * uF * (3 - 2 * uF);

  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';

  // Apply subtle secondary hair bounce & tilt inertia across all 360-deg angles
  g.translate(swX * 0.24, by * 0.55);
  g.rotate(rotM * 0.26);

  // Continuous 360-deg ponytail / bun for long_tied (slides smoothly around the head!)
  if (style === 'long_tied') {
    const side = Math.sin(yaw) >= 0 ? -1 : 1;
    const backAmt = Math.max(0, -front);
    const bunX = side * r * 0.88 * (1 - backAmt * 0.75) + shift * 0.35 * backAmt;
    const bunY = -r * 0.36 * (1 - backAmt) + r * 0.05 * backAmt;
    g.save();
    g.translate(bunX, bunY);
    g.rotate(rotM * 0.85);
    g.beginPath();
    g.ellipse(0, 0, r * 0.21, r * 0.22, 0, 0, Math.PI * 2);
    g.fillStyle = C.hair; g.fill();
    g.strokeStyle = ink; g.lineWidth = 6.0; g.stroke();

    g.beginPath();
    g.moveTo(-r * 0.14, r * 0.08);
    g.quadraticCurveTo(-r * 0.22 + side * r * 0.18 * (1 - backAmt), r * 0.48, side * r * 0.12 * (1 - backAmt), r * 0.78);
    g.quadraticCurveTo(r * 0.22 + side * r * 0.10 * (1 - backAmt), r * 0.48, r * 0.14, r * 0.08);
    g.closePath();
    g.fillStyle = C.hair; g.fill(); g.stroke();
    g.restore();
  }

  // When frontW fades toward 0 (profile -> back view), seamlessly blend crown into the 360-deg spherical cap
  if (frontW < 0.99 && style !== 'shaved') {
    const capLift = (style === 'slick_back' ? 1.24 : (style === 'quiff' ? 1.22 : (style === 'boss_part' ? 1.12 : 1.06)));
    g.save();
    g.globalAlpha = 1 - frontW * 0.85;
    g.beginPath();
    g.moveTo(-r * 0.92, -r * 0.54);
    g.bezierCurveTo(-r * 0.62, -r * capLift, r * 0.62, -r * capLift, r * 0.92, -r * 0.54);
    g.quadraticCurveTo(0, -r * 0.58, -r * 0.92, -r * 0.54);
    g.closePath();
    g.fillStyle = C.hair || '#261b16';
    g.fill();
    g.beginPath();
    g.moveTo(-r * 0.92, -r * 0.54);
    g.bezierCurveTo(-r * 0.62, -r * capLift, r * 0.62, -r * capLift, r * 0.92, -r * 0.54);
    g.strokeStyle = ink;
    g.lineWidth = 7.0;
    g.stroke();
    g.restore();
    if (frontW <= 0.02) {
      g.restore();
      return;
    }
  }
  g.globalAlpha = frontW;

  if (style === 'shaved') {
    if (C.detail === 'r9' && front > 0.08) {
      const scX = Math.max(0.28, front);
      const cx = Math.sin(yaw) * r * 0.42;
      g.save();
      g.beginPath();
      g.ellipse(0, 0, r * 0.99, r * 1.01, 0, 0, Math.PI * 2);
      g.clip();

      g.beginPath();
      g.moveTo(cx - r * 0.38 * scX, -r * 0.68);
      g.quadraticCurveTo(cx, -r * 0.98, cx + r * 0.38 * scX, -r * 0.68);
      g.quadraticCurveTo(cx, -r * 0.55, cx - r * 0.38 * scX, -r * 0.68);
      g.closePath();
      g.fillStyle = C.hair || '#261b16';
      g.fill();
      g.lineWidth = 5.2;
      g.strokeStyle = ink;
      g.stroke();
      g.restore();
    }
    g.restore();
    return;
  }

  if (style === 'long_tied') {
    const side = Math.sin(yaw) >= 0 ? -1 : 1;
    g.beginPath();
    g.ellipse(side * r * 0.88, -r * 0.38, r * 0.22, r * 0.26, 0, 0, Math.PI * 2);
    g.fillStyle = C.hair;
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 6.2;
    g.stroke();

    g.beginPath();
    g.moveTo(side * r * 0.92, -r * 0.32);
    g.bezierCurveTo(side * r * 1.26, -r * 0.04, side * r * 1.14, r * 0.28, side * r * 1.20, r * 0.46);
    g.quadraticCurveTo(side * r * 1.01, r * 0.54, side * r * 0.85, r * 0.20);
    g.closePath();
    g.fillStyle = C.hair;
    g.fill();
    g.stroke();
  }

  if (style === 'boss_part') {
    // Crisp modern manager side-part with clean temple taper
    const partX = -r * 0.44 + shift * 0.52;
    g.beginPath();
    g.moveTo(-r * 0.95, -r * 0.18);
    g.quadraticCurveTo(-r * 0.98, -r * 0.72, -r * 0.72, -r * 1.00);
    g.bezierCurveTo(-r * 0.36, -r * 1.24, r * 0.42 + shift * 0.3, -r * 1.26, r * 0.78, -r * 0.96);
    g.quadraticCurveTo(r * 0.98, -r * 0.70, r * 0.95, -r * 0.18);
    g.lineTo(r * 0.83, -r * 0.22);
    g.lineTo(r * 0.75, -r * 0.58);
    g.bezierCurveTo(r * 0.42 + shift * 0.35, -r * 0.76, partX + r * 0.24, -r * 0.78, partX, -r * 0.64);
    g.quadraticCurveTo(-r * 0.62, -r * 0.66, -r * 0.75, -r * 0.54);
    g.lineTo(-r * 0.83, -r * 0.22);
    g.closePath();
    g.fillStyle = C.hair || '#2a1e17';
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 7.0;
    g.stroke();

    if (front > -0.1) {
      g.beginPath();
      g.moveTo(partX - r * 0.08, -r * 0.78);
      g.lineTo(partX + r * 0.06, -r * 0.64);
      g.strokeStyle = '#e7c4a4';
      g.globalAlpha = 0.72;
      g.lineWidth = Math.max(2.0, r * 0.024);
      g.stroke();
      g.globalAlpha = 1;
    }
    g.restore();
    return;
  }

  if (style === 'slick_back') {
    // Glossy swept-back star hair with arrogant volume & sheen streaks
    const sweep = shift * 0.45;
    g.beginPath();
    g.moveTo(-r * 0.95, -r * 0.16);
    g.quadraticCurveTo(-r * 1.02, -r * 0.76, -r * 0.76, -r * 1.08);
    g.bezierCurveTo(-r * 0.42, -r * 1.38, r * 0.44 + sweep, -r * 1.38, r * 0.78, -r * 1.06);
    g.quadraticCurveTo(r * 1.01, -r * 0.74, r * 0.95, -r * 0.16);
    g.lineTo(r * 0.83, -r * 0.20);
    g.lineTo(r * 0.76, -r * 0.62);
    g.quadraticCurveTo(sweep * 0.7, -r * 0.82, -r * 0.76, -r * 0.62);
    g.lineTo(-r * 0.83, -r * 0.20);
    g.closePath();
    g.fillStyle = C.hair || '#1c1512';
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 7.2;
    g.stroke();

    // Glossy pomade highlights
    g.save();
    g.clip();
    g.globalAlpha = 0.46;
    g.strokeStyle = '#9aa8c4';
    g.lineWidth = r * 0.034;
    for (const dx of [-0.36, -0.04, 0.28]) {
      g.beginPath();
      g.moveTo(r * dx + sweep * 0.4, -r * 0.74);
      g.quadraticCurveTo(r * (dx + 0.08) + sweep * 0.5, -r * 1.06, r * (dx + 0.02) + sweep * 0.3, -r * 1.26);
      g.stroke();
    }
    g.restore();
    g.restore();
    return;
  }

  if (style === 'quiff') {
    const pX = -r * 0.52 + shift * 0.55;
    const crestX = r * 0.26 + shift * 0.48;
    g.beginPath();
    g.moveTo(-r * 0.95, -r * 0.20);
    g.quadraticCurveTo(-r * 0.99, -r * 0.66, -r * 0.78, -r * 0.98);
    g.bezierCurveTo(-r * 0.52, -r * 1.28, crestX - r * 0.14, -r * 1.42, crestX + r * 0.36, -r * 1.24);
    g.quadraticCurveTo(r * 0.88, -r * 1.04, r * 0.96, -r * 0.56);
    g.lineTo(r * 0.95, -r * 0.20);
    g.lineTo(r * 0.83, -r * 0.22);
    g.lineTo(r * 0.75, -r * 0.58);
    g.bezierCurveTo(r * 0.44 + shift * 0.4, -r * 0.82, pX + r * 0.22, -r * 0.86, pX, -r * 0.67);
    g.lineTo(-r * 0.74, -r * 0.56);
    g.lineTo(-r * 0.83, -r * 0.21);
    g.closePath();

    g.fillStyle = C.hair;
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 7.2;
    g.stroke();

    g.save();
    g.clip();
    g.globalAlpha = 0.52;
    g.strokeStyle = '#a97b52';
    g.lineWidth = r * 0.032;
    for (const [x0, y0, x1, y1, x2, y2] of [
      [-0.46, -0.82, -0.04, -1.24, 0.50, -1.10],
      [-0.26, -0.74, 0.14, -1.12, 0.66, -0.92],
      [-0.04, -0.68, 0.30, -0.96, 0.76, -0.74]
    ]) {
      g.beginPath();
      g.moveTo(r * x0 + shift * 0.45, r * y0);
      g.quadraticCurveTo(r * x1 + shift * 0.45, r * y1, r * x2 + shift * 0.35, r * y2);
      g.stroke();
    }
    g.restore();

    if (front > -0.15) {
      g.beginPath();
      g.moveTo(pX - r * 0.16, -r * 0.78);
      g.lineTo(pX + r * 0.05, -r * 0.66);
      g.strokeStyle = '#f3d2b3';
      g.globalAlpha = 0.78;
      g.lineWidth = Math.max(2.2, r * 0.026);
      g.stroke();
      g.globalAlpha = 1;
    }

    g.restore();
    return;
  }

  g.beginPath();
  g.moveTo(-r * 0.96, -r * 0.24);
  if (style === 'long_tied') {
    g.bezierCurveTo(-r * 0.96, -r * 1.24, r * 0.92, -r * 1.24, r * 0.97, -r * 0.24);
    g.lineTo(r * 0.82, -r * 0.30);
    g.lineTo(r * 0.71, -r * 0.61);
    g.quadraticCurveTo(shift, -r * 0.84, -r * 0.72, -r * 0.60);
  } else {
    g.bezierCurveTo(-r * 0.93, -r * 1.18, r * 0.93, -r * 1.18, r * 0.96, -r * 0.24);
    g.lineTo(r * 0.83, -r * 0.23);
    g.lineTo(r * 0.74, -r * 0.60);
    g.quadraticCurveTo(shift * 0.6, -r * 0.68, -r * 0.74, -r * 0.60);
    g.lineTo(-r * 0.83, -r * 0.23);
  }
  g.closePath();
  g.fillStyle = C.hair;
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 7.2;
  g.stroke();

  if (style === 'long_tied') {
    g.save();
    g.clip();
    g.globalAlpha = 0.36;
    g.strokeStyle = '#fff0b8';
    g.lineWidth = r * 0.028;
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.moveTo(-r * (0.62 - j * 0.12), -r * (0.78 + j * 0.07));
      g.quadraticCurveTo(-r * 0.04, -r * (1.10 + j * 0.04), r * (0.40 + j * 0.12), -r * (0.82 + j * 0.04));
      g.stroke();
    }
    g.restore();
  }

  g.restore();
}
