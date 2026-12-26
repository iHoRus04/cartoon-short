// Shared 2D Emotional Emphasis FX & Dimmed-Scene End Card Overlay
// Exposed on window.FX_OVERLAY (auto-loaded in project/web/index.html alongside endcard.js)
// Saves ~80 lines/episode in shot.mjs: episodes only declare short timestamp arrays.

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function smooth(a, b, t) {
  const u = clamp((t - a) / Math.max(1e-5, b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

// 1) Comic Radial Speed-Lines + 1-beat subtle Rim Flash synced to vocal punchlines
export function drawImpactBurst(x, t, t0, W, H, opts = {}) {
  const dur = opts.dur ?? 0.40;
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const u = dt / dur;
  const color = opts.color || '#ffd93b';
  const rays = opts.rays || 26;
  const cx = W * (opts.cx ?? 0.5);
  const cy = H * (opts.cy ?? 0.48);
  const rMax = Math.hypot(W, H) * 0.66;
  const alpha = Math.sin(Math.min(1, u * 5.5) * Math.PI * 0.5) * Math.pow(1 - u, 1.35);

  x.save();
  x.globalAlpha = alpha * (opts.alpha ?? 0.66);
  x.fillStyle = color;
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * Math.PI * 2 + (i % 3) * 0.04;
    const rIn = rMax * (0.48 + (i % 4) * 0.06 - u * 0.05);
    const halfW = (0.012 + (i % 3) * 0.007) * (1 - u * 0.35);
    x.beginPath();
    x.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
    x.lineTo(cx + Math.cos(ang - halfW) * rMax, cy + Math.sin(ang - halfW) * rMax);
    x.lineTo(cx + Math.cos(ang + halfW) * rMax, cy + Math.sin(ang + halfW) * rMax);
    x.closePath();
    x.fill();
  }
  if (opts.flash !== false && dt < 0.14) {
    x.globalAlpha = (1 - dt / 0.14) * (opts.flashAlpha ?? 0.16);
    x.fillStyle = opts.flashCol || '#fff5d6';
    x.fillRect(0, 0, W, H);
  }
  x.restore();
}

// 2) Focus Tension Vignette for [whispers], freeze moments, or villain threats
export function drawTensionVignette(x, t, t0, t1, W, H, opts = {}) {
  if (t < t0 || t > t1) return;
  const uIn = smooth(t0, t0 + (opts.fadeIn ?? 0.25), t);
  const uOut = 1 - smooth(t1 - (opts.fadeOut ?? 0.30), t1, t);
  const s = Math.min(uIn, uOut) * (opts.strength ?? 0.42);
  if (s <= 0.01) return;
  const tint = opts.tint || '14, 22, 42';
  x.save();
  const g = x.createRadialGradient(
    W * 0.5, H * 0.45, Math.min(W, H) * 0.28,
    W * 0.5, H * 0.48, Math.max(W, H) * 0.72
  );
  g.addColorStop(0, `rgba(${tint}, 0)`);
  g.addColorStop(1, `rgba(${tint}, ${s.toFixed(3)})`);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.restore();
}

// 3) Dimmed-Scene End Card Overlay (default SKILL.md behavior: dims final scene & keeps music bed!)
export function drawDimmedEndCard(x, dt, W, H, opts = {}) {
  const wide = W > H;
  const uiS = wide ? 0.80 : 1.0;
  const dimMax = opts.dimAlpha ?? 0.68;
  const dimA = dimMax * smooth(0.0, 0.22, dt);

  x.save();
  x.fillStyle = `rgba(10, 12, 22, ${dimA.toFixed(3)})`;
  x.fillRect(0, 0, W, H);

  const cxMid = wide ? W * 0.5 : W * 0.476;
  const lines = opts.lines || ['HOLD THE IRON DISCIPLINE', 'OR CALL THE STARS BACK?'];
  const optA = opts.optA || 'YES';
  const optB = opts.optB || 'NO';
  const tail = opts.commentTail || '? Comment below.';
  const nextText = opts.nextText || 'Episode 2 coming next';
  const showLikeSub = opts.showLikeSub !== false;

  // Sleek frosted-dark card panel behind end-card CTA (100% inside safe zone, above bottom 20% Shorts UI)
  const panelA = 0.80 * smooth(0.0, 0.20, dt);
  if (panelA > 0.01) {
    const pw = (wide ? 980 : 890) * uiS;
    const ph = (wide ? (showLikeSub ? 420 : 330) : (showLikeSub ? 560 : 440)) * uiS;
    const py = H * (showLikeSub ? 0.488 : 0.474);
    x.save();
    x.fillStyle = `rgba(14, 18, 32, ${panelA.toFixed(3)})`;
    x.strokeStyle = `rgba(255, 217, 59, ${(panelA * 0.58).toFixed(3)})`;
    x.lineWidth = 3 * uiS;
    x.beginPath();
    x.roundRect(cxMid - pw / 2, py - ph / 2, pw, ph, 26 * uiS);
    x.fill();
    x.stroke();
    x.restore();
  }

  const drawTxt = (str, yFrac, pxSz, col, alpha) => {
    if (alpha <= 0.01) return;
    x.save();
    x.globalAlpha = alpha;
    x.font = `900 ${Math.round(pxSz * uiS)}px DejaVu Sans`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(5, Math.round(pxSz * 0.15 * uiS));
    x.strokeStyle = '#191224';
    x.strokeText(str, cxMid, H * yFrac);
    x.fillStyle = col;
    x.fillText(str, cxMid, H * yFrac);
    x.restore();
  };

  const baseTop = showLikeSub ? 0.370 : 0.392;
  const a1 = smooth(0.0, 0.18, dt);
  lines.forEach((ln, idx) => drawTxt(ln, baseTop + idx * 0.043, 42, '#ffffff', a1));

  if (dt >= 0.42) {
    const a2 = smooth(0.42, 0.60, dt);
    const sz2 = Math.round(33 * uiS);
    const y2 = H * (baseTop + lines.length * 0.045 + 0.014);
    x.save();
    x.globalAlpha = a2;
    x.font = `900 ${sz2}px DejaVu Sans`;
    x.textBaseline = 'middle';
    x.textAlign = 'left';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(5, Math.round(6 * uiS));
    x.strokeStyle = '#191224';
    const segs = [[optA, '#ffd93b'], [' or ', '#ffffff'], [optB, '#ffd93b'], [tail, '#ffffff']];
    const ws = segs.map(([s]) => x.measureText(s).width);
    let px = cxMid - ws.reduce((acc, v) => acc + v, 0) / 2;
    segs.forEach(([s, col], idx) => {
      x.strokeText(s, px, y2);
      x.fillStyle = col;
      x.fillText(s, px, y2);
      px += ws[idx];
    });
    x.restore();
  }

  if (dt >= 0.85) {
    const a3 = smooth(0.85, 1.04, dt);
    const sz3 = Math.round(26 * uiS);
    const y3 = H * (showLikeSub ? 0.526 : 0.556);
    x.save();
    x.globalAlpha = a3;
    x.font = `800 ${sz3}px DejaVu Sans`;
    const pillW = x.measureText(nextText).width + 48 * uiS;
    const pillH = 44 * uiS;
    x.fillStyle = 'rgba(20, 18, 29, 0.92)';
    x.strokeStyle = '#ffd93b';
    x.lineWidth = 2.6 * uiS;
    x.beginPath();
    x.roundRect(cxMid - pillW / 2, y3 - pillH / 2, pillW, pillH, 22 * uiS);
    x.fill();
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(3, Math.round(4 * uiS));
    x.strokeStyle = '#191224';
    x.strokeText(nextText, cxMid, y3 + 1);
    x.fillStyle = '#ffffff';
    x.fillText(nextText, cxMid, y3 + 1);
    x.restore();
  }

  // Animated LIKE + SUBSCRIBE + BELL CTA row (pop-in -> click squash -> sparkle/ring!)
  if (showLikeSub && dt >= 1.12) {
    const rowY = H * (wide ? 0.618 : 0.594);
    const springPop = (tStart) => {
      const u = dt - tStart;
      if (u <= 0) return 0;
      return Math.max(0.01, 1 - Math.exp(-u * 12) * Math.cos(u * 21));
    };
    const clickBounce = (tClick) => {
      const u = dt - tClick;
      if (u <= 0 || u > 0.55) return 1.0;
      return 1 - 0.16 * Math.exp(-u * 11) * Math.sin(u * 26);
    };
    const drawRipple = (rx, ry, tClick, col, maxR) => {
      const u = (dt - tClick) / 0.42;
      if (u <= 0 || u >= 1) return;
      x.save();
      x.strokeStyle = col;
      x.globalAlpha = (1 - u) * 0.85;
      x.lineWidth = (4.5 - 3 * u) * uiS;
      x.beginPath();
      x.arc(rx, ry, (18 + maxR * (1 - Math.pow(1 - u, 2.2))) * uiS, 0, Math.PI * 2);
      x.stroke();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + 0.3;
        const rr = (26 + maxR * 0.9 * u) * uiS;
        x.fillStyle = col;
        x.beginPath();
        x.arc(rx + Math.cos(ang) * rr, ry + Math.sin(ang) * rr, (4.2 * (1 - u)) * uiS, 0, Math.PI * 2);
        x.fill();
      }
      x.restore();
    };

    const likeW = 212 * uiS, subW = 296 * uiS, bellW = 70 * uiS, gap = 16 * uiS, btnH = 66 * uiS;
    const totalW = likeW + subW + bellW + gap * 2;
    const startX = cxMid - totalW / 2;
    const likeCx = startX + likeW / 2;
    const subCx = startX + likeW + gap + subW / 2;
    const bellCx = startX + likeW + gap + subW + gap + bellW / 2;

    // 1) LIKE BUTTON (pops @ 1.12s, clicks @ 1.38s -> golden-blue glow!)
    const sLike = springPop(1.12) * clickBounce(1.38);
    const liked = dt >= 1.38;
    if (sLike > 0.01) {
      drawRipple(likeCx, rowY, 1.38, '#ffd93b', 58);
      x.save();
      x.translate(likeCx, rowY);
      x.scale(sLike, sLike);
      x.fillStyle = liked ? '#2463eb' : '#263047';
      x.strokeStyle = liked ? '#ffd93b' : '#7382a0';
      x.lineWidth = 3.2 * uiS;
      x.beginPath();
      x.roundRect(-likeW / 2, -btnH / 2, likeW, btnH, btnH / 2);
      x.fill();
      x.stroke();

      // Clean vector thumbs-up icon (well spaced from text!)
      const tx = -likeW * 0.30, ty = 2 * uiS, sc = uiS;
      x.save();
      x.translate(tx, ty);
      if (liked) x.rotate(-0.16 * Math.exp(-(dt - 1.38) * 6) * Math.cos((dt - 1.38) * 20));
      x.fillStyle = liked ? '#ffd93b' : '#ffffff';
      x.strokeStyle = '#191224';
      x.lineWidth = 2.6 * sc;
      x.lineJoin = 'round';
      // Cuff
      x.beginPath(); x.roundRect(-18 * sc, -4 * sc, 9 * sc, 18 * sc, 2.5 * sc); x.fill(); x.stroke();
      // Palm + Thumb
      x.beginPath();
      x.moveTo(-8 * sc, -3 * sc);
      x.lineTo(-2 * sc, -16 * sc);
      x.quadraticCurveTo(3 * sc, -19 * sc, 5 * sc, -13 * sc);
      x.lineTo(4 * sc, -5 * sc);
      x.lineTo(15 * sc, -5 * sc);
      x.quadraticCurveTo(19 * sc, -5 * sc, 18 * sc, 0);
      x.lineTo(16 * sc, 11 * sc);
      x.quadraticCurveTo(15 * sc, 14 * sc, 11 * sc, 14 * sc);
      x.lineTo(-8 * sc, 14 * sc);
      x.closePath();
      x.fill(); x.stroke();
      x.restore();

      x.font = `900 ${Math.round(26 * uiS)}px DejaVu Sans`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = liked ? '#ffd93b' : '#ffffff';
      x.fillText(liked ? 'LIKED!' : 'LIKE', 24 * uiS, 1);
      x.restore();
    }

    // 2) SUBSCRIBE BUTTON (pops @ 1.20s in YouTube red, clicks @ 1.66s -> SUBSCRIBED!)
    const sSub = springPop(1.20) * clickBounce(1.66);
    const subbed = dt >= 1.66;
    if (sSub > 0.01) {
      drawRipple(subCx, rowY, 1.66, '#ff4d5e', 66);
      x.save();
      x.translate(subCx, rowY);
      x.scale(sSub, sSub);
      x.fillStyle = subbed ? '#252c40' : '#e02034';
      x.strokeStyle = subbed ? '#ffd93b' : '#ff8a95';
      x.lineWidth = 3.2 * uiS;
      x.beginPath();
      x.roundRect(-subW / 2, -btnH / 2, subW, btnH, btnH / 2);
      x.fill();
      x.stroke();

      // Play triangle or checkmark icon
      const ix = -subW * 0.34;
      x.save();
      x.translate(ix, 0);
      if (!subbed) {
        x.fillStyle = '#ffffff';
        x.beginPath();
        x.moveTo(-7 * uiS, -10 * uiS);
        x.lineTo(10 * uiS, 0);
        x.lineTo(-7 * uiS, 10 * uiS);
        x.closePath();
        x.fill();
      } else {
        x.strokeStyle = '#ffd93b';
        x.lineWidth = 5 * uiS;
        x.lineCap = 'round';
        x.lineJoin = 'round';
        x.beginPath();
        x.moveTo(-9 * uiS, 1 * uiS);
        x.lineTo(-2 * uiS, 8 * uiS);
        x.lineTo(10 * uiS, -8 * uiS);
        x.stroke();
      }
      x.restore();

      x.font = `900 ${Math.round(26 * uiS)}px DejaVu Sans`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = subbed ? '#ffd93b' : '#ffffff';
      x.fillText(subbed ? 'SUBSCRIBED' : 'SUBSCRIBE', 16 * uiS, 1);
      x.restore();
    }

    // 3) NOTIFICATION BELL (pops @ 1.28s, rings with wiggle & golden sound arcs @ 1.72s!)
    const sBell = springPop(1.28) * clickBounce(1.72);
    const rung = dt >= 1.72;
    if (sBell > 0.01) {
      x.save();
      x.translate(bellCx, rowY);
      x.scale(sBell, sBell);
      x.fillStyle = rung ? '#ffd93b' : '#263047';
      x.strokeStyle = rung ? '#ffffff' : '#7382a0';
      x.lineWidth = 3.0 * uiS;
      x.beginPath();
      x.arc(0, 0, btnH / 2, 0, Math.PI * 2);
      x.fill();
      x.stroke();

      // Bell icon with lively pendulum ring animation
      const dtRing = Math.max(0, dt - 1.72);
      const wig = rung ? Math.sin(dtRing * 34) * Math.exp(-dtRing * 4.5) * 0.34 : 0;
      x.save();
      x.rotate(wig);
      x.fillStyle = rung ? '#1d2233' : '#ffffff';
      x.beginPath();
      x.moveTo(0, -15 * uiS);
      x.quadraticCurveTo(12 * uiS, -14 * uiS, 12 * uiS, 2 * uiS);
      x.lineTo(16 * uiS, 9 * uiS);
      x.lineTo(-16 * uiS, 9 * uiS);
      x.lineTo(-12 * uiS, 2 * uiS);
      x.quadraticCurveTo(-12 * uiS, -14 * uiS, 0, -15 * uiS);
      x.closePath();
      x.fill();
      x.beginPath(); x.arc(0, 13 * uiS, 4.2 * uiS, 0, Math.PI * 2); x.fill();
      x.restore();

      // Golden sound-wave arcs beside bell while ringing
      if (rung && dtRing < 0.70) {
        const aW = (1 - dtRing / 0.70) * 0.9;
        x.strokeStyle = `rgba(255, 217, 59, ${aW.toFixed(2)})`;
        x.lineWidth = 3.2 * uiS;
        x.lineCap = 'round';
        for (const side of [-1, 1]) {
          x.beginPath();
          x.arc(side * 16 * uiS, -2 * uiS, (12 + dtRing * 12) * uiS, side > 0 ? -0.7 : Math.PI - 0.7, side > 0 ? 0.7 : Math.PI + 0.7);
          x.stroke();
        }
      }
      x.restore();
    }
  }
  x.restore();
}

if (typeof window !== 'undefined') {
  window.FX_OVERLAY = { drawImpactBurst, drawTensionVignette, drawDimmedEndCard };
}
