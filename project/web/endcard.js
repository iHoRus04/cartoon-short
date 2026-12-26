// Shared Cartoon End-Card Renderer with Animated Vector LIKE + SUBSCRIBE + Ringing Bell
// Automatically exposed as window.drawEndCard(ctx, dt, W, H, opts) for shot.mjs across all episodes.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smooth(a, b, t) {
  const u = clamp((t - a) / Math.max(1e-5, b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

function clickBounce(dt, tClick) {
  const d = dt - tClick;
  if (d < -0.06 || d > 0.36) return 1.0;
  if (d < 0.04) {
    const u = (d + 0.06) / 0.10;
    return 1.0 - 0.13 * Math.sin(u * Math.PI * 0.5);
  }
  const u = (d - 0.04) / 0.32;
  return 1.0 + 0.13 * Math.exp(-u * 5.2) * Math.sin(u * Math.PI * 2.6 - 0.6);
}

function drawBurstRays(g, cx, cy, rx, ry, dt, t0, color) {
  const d = dt - t0;
  if (d <= 0 || d > 0.38) return;
  const u = d / 0.38;
  g.save();
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.globalAlpha = (1 - u) * 0.92;
  g.lineWidth = Math.max(2, (1 - u * 0.5) * 4.5);
  const N = 10;
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N + 0.2;
    const r0 = 1.04 + u * 0.22;
    const r1 = 1.16 + u * 0.44;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * rx * r0, cy + Math.sin(a) * ry * r0);
    g.lineTo(cx + Math.cos(a) * rx * r1, cy + Math.sin(a) * ry * r1);
    g.stroke();
  }
  g.restore();
}

// Custom vector cartoon thumbs-up icon (zero font/emoji dependency!)
function drawThumbIcon(g, cx, cy, s, filled, ink = '#1d1424') {
  g.save();
  g.translate(cx, cy);
  if (filled) g.rotate(-0.14);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineCap = 'round';

  // Cuff
  g.fillStyle = filled ? '#1d1424' : '#8fa2c4';
  g.strokeStyle = ink;
  g.lineWidth = 2.6;
  g.beginPath();
  g.roundRect(-14, -2, 7, 14, 2.5);
  g.fill();
  g.stroke();

  // Hand & thumb silhouette
  g.fillStyle = filled ? '#1d1424' : '#ffffff';
  g.beginPath();
  g.moveTo(-6, 0);
  g.lineTo(-1, -11);
  g.quadraticCurveTo(1, -15, 4.5, -13.5);
  g.quadraticCurveTo(6.5, -12, 5, -7);
  g.lineTo(4, -3);
  g.lineTo(12, -3);
  g.quadraticCurveTo(15, -3, 14.5, 0.5);
  g.lineTo(12.5, 9.5);
  g.quadraticCurveTo(12, 12, 8.5, 12);
  g.lineTo(-6, 12);
  g.closePath();
  g.fill();
  if (!filled) g.stroke();
  g.restore();
}

// Custom vector cartoon notification bell with ringing swing & sound waves
function drawBellIcon(g, cx, cy, s, active, swingAngle, waveAlpha) {
  g.save();
  g.translate(cx, cy - 11 * s);
  g.rotate(swingAngle);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineCap = 'round';

  const fillCol = active ? '#ffd93b' : '#9aa8c2';
  const strokeCol = '#1d1424';

  // Clapper at bottom
  g.fillStyle = fillCol;
  g.strokeStyle = strokeCol;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(Math.sin(swingAngle) * 2.5, 22.5, 3.8, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Bell dome
  g.beginPath();
  g.arc(0, 2, 2.5, Math.PI, 0);
  g.bezierCurveTo(8, 3, 10, 10, 10.5, 16);
  g.lineTo(13.5, 19.5);
  g.lineTo(-13.5, 19.5);
  g.lineTo(-10.5, 16);
  g.bezierCurveTo(-10, 10, -8, 3, -2.5, 2);
  g.closePath();
  g.fillStyle = fillCol;
  g.fill();
  g.stroke();

  // Sound ring arcs (( ))
  if (waveAlpha > 0.02) {
    g.strokeStyle = '#ffd93b';
    g.lineWidth = 2.4;
    g.globalAlpha = waveAlpha;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.arc(side * 11, 10, 6, side > 0 ? -0.65 : Math.PI - 0.65, side > 0 ? 0.65 : Math.PI + 0.65);
      g.stroke();
      g.beginPath();
      g.arc(side * 13, 10, 10, side > 0 ? -0.55 : Math.PI - 0.55, side > 0 ? 0.55 : Math.PI + 0.55);
      g.stroke();
    }
  }
  g.restore();
}

// Custom cartoon gloved pointer cursor
function drawPointerCursor(g, x, y, s, pressed, alpha) {
  if (alpha <= 0.01) return;
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.rotate(-0.28);
  const ps = s * (pressed ? 0.86 : 1.0);
  g.scale(ps, ps);
  g.lineJoin = 'round';
  g.lineCap = 'round';

  g.fillStyle = '#ffffff';
  g.strokeStyle = '#1d1424';
  g.lineWidth = 4.2;
  g.beginPath();
  // Index finger pointing up to (0, 0)
  g.moveTo(-4, 14);
  g.lineTo(-4, 3);
  g.quadraticCurveTo(-4, -2, 0, -2);
  g.quadraticCurveTo(4, -2, 4, 3);
  g.lineTo(4, 11);
  // Folded fingers
  g.quadraticCurveTo(7.5, 9.5, 10, 12.5);
  g.quadraticCurveTo(13.5, 11.5, 15.5, 14.5);
  g.quadraticCurveTo(18.5, 14, 19.5, 18);
  g.lineTo(18.5, 27);
  g.quadraticCurveTo(17.5, 33, 9, 34);
  g.lineTo(-2, 34);
  g.quadraticCurveTo(-9, 33, -10.5, 25);
  // Thumb
  g.lineTo(-14, 18);
  g.quadraticCurveTo(-15.5, 14, -11.5, 12.5);
  g.quadraticCurveTo(-8.5, 11.5, -4, 16);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export function drawEndCard(x, dt, W, H, opts = {}) {
  const wide = W > H;
  const uiS = wide ? 0.80 : 1.0;
  const lines = opts.lines || ["Can Messi crash Ronaldo's", 'one-man club?'];
  const optA = opts.optA || 'YES';
  const optB = opts.optB || 'NO';
  const commentTail = opts.commentTail || '? Comment below.';
  const nextText = opts.nextText || 'More What If episodes coming next';

  // 1) Pure #000000 black background OR dimmed scene overlay when opts.dimAlpha is provided
  x.save();
  if (typeof opts.dimAlpha === 'number') {
    const dimA = opts.dimAlpha * smooth(0.0, 0.22, dt);
    x.fillStyle = `rgba(10, 12, 22, ${dimA.toFixed(3)})`;
    x.fillRect(0, 0, W, H);
    const panelA = 0.78 * smooth(0.0, 0.20, dt);
    if (panelA > 0.01) {
      const pw = (wide ? 1020 : 920) * uiS;
      const ph = (wide ? 450 : 610) * uiS;
      const py = H * 0.494;
      x.save();
      x.fillStyle = `rgba(14, 18, 32, ${panelA.toFixed(3)})`;
      x.strokeStyle = `rgba(255, 217, 59, ${(panelA * 0.60).toFixed(3)})`;
      x.lineWidth = 3.2 * uiS;
      x.beginPath();
      x.roundRect((W - pw) / 2, py - ph / 2, pw, ph, 26 * uiS);
      x.fill();
      x.stroke();
      x.restore();
    }
  } else {
    x.fillStyle = '#000000';
    x.fillRect(0, 0, W, H);
  }

  const outlined = (str, yPos, pxSize, col, alpha = 1) => {
    if (alpha <= 0.01) return;
    x.save();
    x.globalAlpha = alpha;
    x.font = '900 ' + Math.round(pxSize * uiS) + 'px DejaVu Sans';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(4, Math.round(pxSize * 0.14 * uiS));
    x.strokeStyle = '#241726';
    x.strokeText(str, W / 2, yPos);
    x.fillStyle = col;
    x.fillText(str, W / 2, yPos);
    x.restore();
  };

  // 2) Debate Question (dt >= 0.0s, 36.8% - 41.6% height)
  const qAlpha = smooth(0.0, 0.18, dt);
  lines.forEach((ln, idx) => {
    outlined(ln, H * (0.372 + idx * 0.047), 47, '#ffffff', qAlpha);
  });

  // 3) Side-picking Comment Prompt (dt >= 0.42s, 46.8% height)
  if (dt >= 0.40) {
    const cAlpha = smooth(0.40, 0.58, dt);
    const y2 = H * (0.372 + lines.length * 0.048 + 0.006);
    const sz2 = Math.round(41 * uiS);
    x.save();
    x.globalAlpha = cAlpha;
    x.font = '900 ' + sz2 + 'px DejaVu Sans';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(4, Math.round(6 * uiS));
    x.strokeStyle = '#241726';
    const segs = [
      [optA, '#ffd93b'],
      [' or ', '#ffffff'],
      [optB, '#ffd93b'],
      [commentTail, '#ffffff']
    ];
    const widths = segs.map(([s]) => x.measureText(s).width);
    let cx = (W - widths.reduce((acc, v) => acc + v, 0)) / 2;
    x.textAlign = 'left';
    segs.forEach(([s, col], idx) => {
      x.strokeText(s, cx, y2);
      x.fillStyle = col;
      x.fillText(s, cx, y2);
      cx += widths[idx];
    });
    x.restore();
  }

  // 4) Animated Cartoon LIKE + SUBSCRIBE + BELL Row (dt >= 0.62s, ~53.8% height)
  const tLikeClick = 0.96;
  const tSubClick = 1.52;
  if (dt >= 0.60) {
    const rowAlpha = smooth(0.60, 0.78, dt);
    const rowY = H * 0.540;
    const btnH = 62 * uiS;
    const likeW = 208 * uiS;
    const subW = 336 * uiS;
    const gap = 24 * uiS;
    const totalW = likeW + gap + subW;
    const likeCX = (W - totalW) / 2 + likeW / 2;
    const subCX = likeCX + likeW / 2 + gap + subW / 2;

    const liked = dt >= tLikeClick;
    const subbed = dt >= tSubClick;
    const likeScale = clickBounce(dt, tLikeClick);
    const subScale = clickBounce(dt, tSubClick);

    // Burst sparks on click
    drawBurstRays(x, likeCX, rowY, likeW * 0.52, btnH * 0.56, dt, tLikeClick, '#ffd93b');
    drawBurstRays(x, subCX, rowY, subW * 0.50, btnH * 0.56, dt, tSubClick, '#ff5c6e');

    // ---- LIKE BUTTON ----
    x.save();
    x.globalAlpha = rowAlpha;
    x.translate(likeCX, rowY);
    x.scale(likeScale, likeScale);
    x.fillStyle = liked ? '#ffd93b' : '#1b2236';
    x.strokeStyle = liked ? '#fff2a6' : '#5e7094';
    x.lineWidth = 3.2 * uiS;
    x.beginPath();
    x.roundRect(-likeW / 2, -btnH / 2, likeW, btnH, btnH / 2);
    x.fill();
    x.stroke();

    drawThumbIcon(x, -likeW * 0.24, 1 * uiS, 1.05 * uiS, liked);

    x.font = '900 ' + Math.round(29 * uiS) + 'px DejaVu Sans';
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillStyle = liked ? '#1d1424' : '#ffffff';
    x.fillText(liked ? 'LIKED' : 'LIKE', -likeW * 0.08, 1 * uiS);
    x.restore();

    // ---- SUBSCRIBE + BELL BUTTON ----
    x.save();
    x.globalAlpha = rowAlpha;
    x.translate(subCX, rowY);
    x.scale(subScale, subScale);
    x.fillStyle = subbed ? '#222b42' : '#ff384c';
    x.strokeStyle = subbed ? '#ffd93b' : '#ff98a3';
    x.lineWidth = 3.4 * uiS;
    x.beginPath();
    x.roundRect(-subW / 2, -btnH / 2, subW, btnH, btnH / 2);
    x.fill();
    x.stroke();

    x.font = '900 ' + Math.round(27 * uiS) + 'px DejaVu Sans';
    x.textBaseline = 'middle';
    if (subbed) {
      // Checkmark + SUBSCRIBED + Ringing Bell
      x.strokeStyle = '#ffd93b';
      x.lineWidth = 4.2 * uiS;
      x.lineCap = 'round';
      x.lineJoin = 'round';
      const chkX = -subW * 0.38;
      x.beginPath();
      x.moveTo(chkX - 7 * uiS, 0);
      x.lineTo(chkX - 1 * uiS, 7 * uiS);
      x.lineTo(chkX + 10 * uiS, -7 * uiS);
      x.stroke();

      x.textAlign = 'center';
      x.fillStyle = '#ffffff';
      x.fillText('SUBSCRIBED', -2 * uiS, 1 * uiS);

      const bellDt = Math.max(0, dt - tSubClick);
      const swing = bellDt < 0.72 ? 0.38 * Math.exp(-bellDt * 4.5) * Math.sin(bellDt * 28) : 0;
      const waveA = bellDt < 0.65 ? Math.sin(Math.min(1, bellDt * 4) * Math.PI * 0.5) * (1 - bellDt / 0.65) : 0;
      drawBellIcon(x, subW * 0.375, 1 * uiS, 0.96 * uiS, true, swing, waveA);
    } else {
      x.textAlign = 'center';
      x.lineJoin = 'round';
      x.lineWidth = 4 * uiS;
      x.strokeStyle = '#6e101c';
      x.strokeText('SUBSCRIBE', -14 * uiS, 1 * uiS);
      x.fillStyle = '#ffffff';
      x.fillText('SUBSCRIBE', -14 * uiS, 1 * uiS);
      drawBellIcon(x, subW * 0.35, 1 * uiS, 0.92 * uiS, false, 0, 0);
    }
    x.restore();

    // ---- ANIMATED CARTOON POINTER HAND CURSOR ----
    if (dt >= 0.66 && dt <= 2.05) {
      let curX, curY;
      const startX = likeCX - 90 * uiS, startY = rowY + 115 * uiS;
      const target1X = likeCX + 12 * uiS, target1Y = rowY + 10 * uiS;
      const target2X = subCX + 8 * uiS, target2Y = rowY + 10 * uiS;
      const exitX = subCX + 95 * uiS, exitY = rowY + 120 * uiS;

      if (dt < tLikeClick) {
        const u = smooth(0.66, tLikeClick - 0.03, dt);
        curX = startX + (target1X - startX) * u;
        curY = startY + (target1Y - startY) * u;
      } else if (dt < 1.12) {
        curX = target1X;
        curY = target1Y;
      } else if (dt < tSubClick) {
        const u = smooth(1.12, tSubClick - 0.03, dt);
        curX = target1X + (target2X - target1X) * u;
        curY = target1Y + (target2Y - target1Y) * u - Math.sin(u * Math.PI) * 26 * uiS;
      } else if (dt < 1.70) {
        curX = target2X;
        curY = target2Y;
      } else {
        const u = smooth(1.70, 2.05, dt);
        curX = target2X + (exitX - target2X) * u;
        curY = target2Y + (exitY - target2Y) * u;
      }
      const isPressed = Math.abs(dt - tLikeClick) < 0.07 || Math.abs(dt - tSubClick) < 0.07;
      const curAlpha = Math.min(smooth(0.66, 0.78, dt), 1 - smooth(1.86, 2.05, dt));
      drawPointerCursor(x, curX, curY, 1.15 * uiS, isPressed, curAlpha);
    }
  }

  // 5) Next Episode Pill (dt >= 1.05s, 61.2% height)
  if (dt >= 1.05) {
    const pAlpha = smooth(1.05, 1.25, dt);
    const sz3 = Math.round(28 * uiS);
    x.save();
    x.globalAlpha = pAlpha;
    x.font = '800 ' + sz3 + 'px DejaVu Sans';
    const pillW = x.measureText(nextText).width + 54 * uiS;
    const pillH = 48 * uiS;
    const y3 = H * 0.614;
    x.fillStyle = '#15131f';
    x.strokeStyle = '#d6b154';
    x.lineWidth = 2.4 * uiS;
    x.beginPath();
    x.roundRect((W - pillW) / 2, y3 - pillH / 2, pillW, pillH, 24 * uiS);
    x.fill();
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(3, Math.round(4 * uiS));
    x.strokeStyle = '#241726';
    x.strokeText(nextText, W / 2, y3 + 1);
    x.fillStyle = '#ffffff';
    x.fillText(nextText, W / 2, y3 + 1);
    x.restore();
  }

  x.restore();
}

if (typeof window !== 'undefined') {
  window.drawEndCard = drawEndCard;
}
