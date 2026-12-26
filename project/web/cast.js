// bean-head cast: flat cards with plum outlines, volumetric shading + rim light, A-H lip-sync & smooth gestures
const O = '#241726';
export function person(g, o) {
    const { skin = '#ffd9b3', hair = '#5a3418', style = 'kid', shirt = '#3b7bd9', shorts = '#2b2f3a', num, suit, tux, coat, raincoat = 0, silPlayer = 0, backTurn = 0, glasses, beard, expr = 'smirk', mouth = '', L = 'down', R = 'down', step = 0, kick = 0, sil, boots = '#2a2230', wide = 1, blink = 0, kit, sit = 0, kneel = 0, bare = 0, nod = 0, tilt = 0, ld = -1, prop = '', shush = 0, auraEyes = 0, darkEyes = 0, redEyes = 0, roar = 0, hideR = 0, noBlush = 0, blueUnderGlow = 0, rimCol = '' } = o;
    const SCOL = '#1b1d2e';
    const C = c => sil ? '#0d0b14' : c; g.lineJoin = g.lineCap = 'round';
    const paint = (f, w = 14) => { g.fillStyle = C(f); g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = C(O); g.stroke() } };
    const el = (x, y, rx, ry, f, w = 14, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); paint(f, w) };
    const limb = (pts, w, col) => { for (const [c, ww] of [[O, w + 14], [col, w]]) { g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.strokeStyle = C(c); g.lineWidth = ww; g.stroke() } };
    const cx = 300, W = wide;
    // legs (standing, seated, or kneeling)
    [-1, 1].forEach(s => {
        if (kneel) {
            // unmistakable low kneeling pose: wide resting knees clearly above feet, shins & boots tucked behind
            limb([[cx + s * 46, 748], [cx + s * 112, 796], [cx + s * 86, 844]], 28, num ? skin : shorts);
            el(cx + s * 90, 852, 28, 20, num ? skin : shorts, 11);
            limb([[cx + s * 92, 854], [cx + s * 138, 856], [cx + s * 168, 832]], 22, num ? shirt : shorts);
            el(cx + s * 176, 832, 36, 20, boots, 12, s * -0.24);
        } else if (sit) {
            limb([[cx + s * 46, 775], [cx + s * 92, 820], [cx + s * 86, 905]], 24, num ? skin : suit ? shirt : shorts);
            if (num) limb([[cx + s * 88, 855], [cx + s * 87, 882], [cx + s * 86, 905]], 28, shirt);
            el(cx + s * 102, 916, 44, 23, boots);
        } else if (kick && (kick > 0 ? s > 0 : s < 0)) {
            // dynamic kicking follow-through leg swung outward & up across the ball
            const ks = s;
            limb([[cx + ks * 46, 776], [cx + ks * 116, 818], [cx + ks * 176, 838]], 25, (num || bare) ? skin : shorts);
            if (num || bare) limb([[cx + ks * 124, 822], [cx + ks * 150, 830], [cx + ks * 176, 838]], 28, bare ? '#f4f5fa' : shirt);
            el(cx + ks * 190, 834, 44, 23, boots, 14, ks * -0.42);
        } else {
            const up = Math.max(0, Math.sin(step * 6.283 + (s > 0 ? 3.14 : 0))) * 40;
            const legCol = silPlayer ? SCOL : ((num || bare) ? skin : suit ? shirt : shorts);
            limb([[cx + s * 45, 780], [cx + s * 55, 870], [cx + s * 62, 945 - up]], 24, legCol);
            if (num || bare) limb([[cx + s * 57, 885], [cx + s * 59, 915], [cx + s * 62, 945 - up]], 28, bare ? '#f4f5fa' : shirt);
            el(cx + s * 78, 955 - up, 44, 24, silPlayer ? '#151624' : boots);
        }
    });
    // back hair layer for long hair (sleek 2010-11 nape silhouette, no wide wings)
    if (style == 'long') { g.save(); g.translate(cx, 475 + nod * 14); g.rotate(tilt * .7); g.translate(-cx, -475); g.beginPath(); g.moveTo(146, 315); g.bezierCurveTo(132, 445, 148, 530, 204, 528); g.lineTo(396, 528); g.bezierCurveTo(452, 530, 468, 445, 454, 315); g.closePath(); paint(hair, 11); g.restore() }
    // torso (or long trench coat when coat=1)
    const botY = coat ? 868 : 790;
    const torsoPath = () => { const w = 118 * W, bw = coat ? 1.06 : .95; g.beginPath(); g.moveTo(cx - w * .62, 490); g.quadraticCurveTo(cx, 462, cx + w * .62, 490); g.bezierCurveTo(cx + w, 560, cx + w * 1.02, 700, cx + w * bw, botY); g.quadraticCurveTo(cx, botY + 22, cx - w * bw, botY); g.bezierCurveTo(cx - w * 1.02, 700, cx - w, 560, cx - w * .62, 490); g.closePath() };
    const w = 118 * W; torsoPath(); g.fillStyle = C(bare ? skin : shirt); g.fill();
    if (!sil && kit && !bare) {
        g.save(); torsoPath(); g.clip();
        if (kit == 'barca') { g.fillStyle = '#004d98'; g.fillRect(100, 440, 400, 400); g.fillStyle = '#a50044'; for (let x = cx - 27 - 108 * 2; x < 520; x += 108)g.fillRect(x, 440, 54, 400) }
        if (kit == 'newells') { g.fillStyle = '#c8102e'; g.fillRect(100, 440, 200, 400); g.fillStyle = '#18181c'; g.fillRect(300, 440, 200, 400) }
        if (kit == 'madrid' || kit == 'madrid_gk') { g.fillStyle = '#c9a227'; g.fillRect(cx - w * .93, 470, 13, 300); g.fillRect(cx + w * .93 - 13, 470, 13, 300) }
        g.restore()
    }
    // volumetric torso shading + thin rim light
    if (!sil) {
        g.save(); torsoPath(); g.clip();
        // shadow crescent on -ld side
        g.beginPath(); g.ellipse(cx + ld * w * .52, 630, w * .95, 210, 0, 0, 7); g.rect(600, 430, -600, 420); g.fillStyle = 'rgba(26,16,42,0.21)'; g.fill('evenodd');
        // warm lit crescent on +ld side
        g.beginPath(); g.ellipse(cx + ld * w * .82, 590, w * .48, 155, 0, 0, 7); g.fillStyle = 'rgba(255,250,235,0.14)'; g.fill();
        // subtle neck cast shadow
        g.beginPath(); g.ellipse(cx - ld * 10, 492, 88 * W, 32, 0, 0, 7); g.fillStyle = 'rgba(24,14,36,0.18)'; g.fill();
        // thin rim light along shoulders & torso sides (crisp separation on dark backgrounds)
        const rc = rimCol || (blueUnderGlow ? 'rgba(128,212,255,0.82)' : 'rgba(235,244,255,0.72)');
        g.beginPath();
        if (ld < 0) { g.moveTo(cx - w * .56, 494); g.bezierCurveTo(cx - w * .94, 562, cx - w * .94, 695, cx - w * .88, 780); g.moveTo(cx + w * .50, 492); g.bezierCurveTo(cx + w * .88, 548, cx + w * .92, 620, cx + w * .86, 675) }
        else { g.moveTo(cx + w * .56, 494); g.bezierCurveTo(cx + w * .94, 562, cx + w * .94, 695, cx + w * .88, 780); g.moveTo(cx - w * .50, 492); g.bezierCurveTo(cx - w * .88, 548, cx - w * .92, 620, cx - w * .86, 675) }
        g.strokeStyle = rc; g.lineWidth = 7; g.stroke();
        g.restore();
    }
    torsoPath(); g.lineWidth = 14; g.strokeStyle = C(O); g.stroke();
    if (coat) {
        // dark trench coat lapels, inner charcoal shirt, tie & double-breasted buttons
        g.beginPath(); g.moveTo(cx - 44, 484); g.lineTo(cx, 620); g.lineTo(cx + 44, 484); g.closePath(); paint('#cfd5e0', 10);
        g.beginPath(); g.moveTo(cx - 13, 504); g.lineTo(cx + 13, 504); g.lineTo(cx + 18, 596); g.lineTo(cx, 630); g.lineTo(cx - 18, 596); g.closePath(); paint('#3a4254', 8);
        g.beginPath(); g.moveTo(cx - 78, 492); g.lineTo(cx - 42, 482); g.lineTo(cx - 14, 615); g.lineTo(cx - 58, 575); g.closePath(); paint('#282d3a', 10);
        g.beginPath(); g.moveTo(cx + 78, 492); g.lineTo(cx + 42, 482); g.lineTo(cx + 14, 615); g.lineTo(cx + 58, 575); g.closePath(); paint('#282d3a', 10);
        if (!sil) { g.beginPath(); g.moveTo(cx, 625); g.lineTo(cx, 878); g.lineWidth = 8; g.strokeStyle = O; g.stroke(); for (const by of [665, 735, 805]) for (const bx_ of [-28, 28]) el(cx + bx_, by, 8, 8, '#3d4352', 5) }
    } else if (tux) {
        g.beginPath(); g.moveTo(cx - 52, 484); g.lineTo(cx, 635); g.lineTo(cx + 52, 484); g.closePath(); paint('#f5f4ef', 10);
        g.beginPath(); g.moveTo(cx - 82, 490); g.lineTo(cx - 46, 482); g.lineTo(cx - 10, 632); g.lineTo(cx - 60, 582); g.closePath(); paint('#171a26', 10);
        g.beginPath(); g.moveTo(cx + 82, 490); g.lineTo(cx + 46, 482); g.lineTo(cx + 10, 632); g.lineTo(cx + 60, 582); g.closePath(); paint('#171a26', 10);
        g.beginPath(); g.moveTo(cx - 30, 502); g.lineTo(cx, 516); g.lineTo(cx - 30, 530); g.closePath(); paint('#1e2230', 8);
        g.beginPath(); g.moveTo(cx + 30, 502); g.lineTo(cx, 516); g.lineTo(cx + 30, 530); g.closePath(); paint('#1e2230', 8);
        el(cx, 516, 9, 9, '#2a3042', 7);
    } else if (suit) { g.beginPath(); g.moveTo(cx - 48, 484); g.lineTo(cx, 610); g.lineTo(cx + 48, 484); g.closePath(); paint('#f4f1ea', 10); g.beginPath(); g.moveTo(cx - 14, 505); g.lineTo(cx + 14, 505); g.lineTo(cx + 20, 590); g.lineTo(cx, 625); g.lineTo(cx - 20, 590); g.closePath(); paint('#b83b2e', 8) }
    else if (bare) {
        // subtle stylized collarbone & chest lines for shirtless torso
        if (!sil) { g.strokeStyle = 'rgba(92,52,44,0.34)'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 46, 514); g.quadraticCurveTo(cx - 18, 524, cx - 4, 518); g.moveTo(cx + 46, 514); g.quadraticCurveTo(cx + 18, 524, cx + 4, 518); g.stroke(); g.beginPath(); g.moveTo(cx - 52, 584); g.quadraticCurveTo(cx - 24, 598, cx - 6, 584); g.moveTo(cx + 52, 584); g.quadraticCurveTo(cx + 24, 598, cx + 6, 584); g.stroke() }
    }
    else { g.beginPath(); g.moveTo(cx - 55, 490); g.quadraticCurveTo(cx, backTurn ? 508 : 540, cx + 55, 490); g.lineWidth = 18; g.strokeStyle = C(silPlayer ? '#351520' : (kit == 'madrid' || kit == 'madrid_gk') ? '#c9a227' : '#f2f4fa'); g.stroke() }
    if (raincoat && !sil && !silPlayer) {
        // Open dark matte raincoat worn over plain red jersey so the red shirt stays clearly visible in front!
        [-1, 1].forEach(s => {
            g.beginPath(); g.moveTo(cx + s * 34, 484); g.lineTo(cx + s * 98 * W, 492); g.bezierCurveTo(cx + s * 126 * W, 568, cx + s * 128 * W, 720, cx + s * 118 * W, 842);
            g.lineTo(cx + s * 44, 838); g.bezierCurveTo(cx + s * 48, 700, cx + s * 44, 572, cx + s * 34, 484); g.closePath(); paint('#2c394e', 11);
            g.beginPath(); g.moveTo(cx + s * 34, 484); g.lineTo(cx + s * 68, 518); g.lineTo(cx + s * 44, 592); g.closePath(); paint('#394963', 9);
        });
    }
    if (!suit && !tux && !coat) {
        g.beginPath(); g.moveTo(cx - w * .93, 742); g.quadraticCurveTo(cx, 766, cx + w * .93, 742); g.lineTo(cx + w * .95, 792); g.quadraticCurveTo(cx, 814, cx - w * .95, 792); g.closePath(); paint(silPlayer ? '#181a28' : shorts, 10);
    }
    if (num && !sil && !bare) { g.font = '900 110px DejaVu Sans'; g.textAlign = 'center'; if (kit == 'barca' || kit == 'madrid_gk' || kit == 'barca_gk') { g.lineWidth = 14; g.strokeStyle = O; g.strokeText(num, cx, 680); g.fillStyle = '#ffd83d' } else g.fillStyle = '#1d2a5c'; g.fillText(num, cx, 680) }
    // arms & smooth pose blending
    const AR = {
        down: s => [[cx + s * 95, 540], [cx + s * 150, 615], [cx + s * 148, 710]],
        up: s => [[cx + s * 95, 540], [cx + s * 195, 465], [cx + s * 215, 300]],
        hold: s => [[cx + s * 95, 545], [cx + s * 162, 658], [cx + s * 55, 662]],
        point: s => [[cx + s * 95, 540], [cx + s * 184, 542], [cx + s * 252, 494]],
        hip: s => [[cx + s * 95, 540], [cx + s * 205, 640], [cx + s * 108, 720]],
        cross: s => [[cx + s * 95, 545], [cx + s * 130, 688], [cx - s * 55, 640]],
        chest: s => [[cx + s * 95, 542], [cx + s * 164, 634], [cx + s * 24, 586]],
        open: s => [[cx + s * 95, 542], [cx + s * 158, 622], [cx + s * 232, 580]],
        wide: s => [[cx + s * 95, 536], [cx + s * 184, 512], [cx + s * 254, 442]],
        lean: s => [[cx + s * 95, 544], [cx + s * 146, 628], [cx + s * 118, 716]],
        write: s => [[cx + s * 95, 545], [cx + s * 145, 645], [cx + s * 38, 692]],
        shake: s => [[cx + s * 95, 542], [cx + s * 162, 608], [cx + s * 248, 592]],
        flex: s => [[cx + s * 98, 538], [cx + s * 208, 598], [cx + s * 182, 695]],
        twoFingers: s => [[cx + s * 95, 540], [cx + s * 162, 535], [cx + s * 172, 442]],
        holdShirt: s => [[cx + s * 90, 546], [cx + s * 140, 564], [cx + s * 138, 548]],
        head: s => [[cx + s * 95, 536], [cx + s * 228, 430], [cx + s * 192, 272]],
        phoneEar: s => [[cx + s * 95, 538], [cx + s * 212, 462], [cx + s * 176, 338]],
        umbrella: s => [[cx + s * 95, 540], [cx + s * 148, 548], [cx + s * 76, 472]],
        bucket: s => [[cx + s * 95, 544], [cx + s * 152, 638], [cx + s * 82, 684]],
        phoneUp: s => [[cx + s * 95, 538], [cx + s * 192, 516], [cx + s * 228, 395]],
        swing: s => [[cx + s * 95, 540], [cx + s * 155, 600], [cx + s * 175 + Math.sin(step * 6.283 + (s > 0 ? 0 : 3.14)) * 55, 690]]
    };
    const evalArm = (spec, s) => {
        if (Array.isArray(spec)) {
            const [a0, a1, t] = spec, p0 = (AR[a0] || AR.down)(s), p1 = (AR[a1] || AR.down)(s);
            return [0, 1, 2].map(i => [p0[i][0] + (p1[i][0] - p0[i][0]) * t, p0[i][1] + (p1[i][1] - p0[i][1]) * t]);
        }
        return [(AR[spec] || AR.down)(s), spec];
    };
    [[-1, L], [1, R]].forEach(([s, a]) => {
        if ((shush || hideR) && s > 0) return;
        let p, tag;
        if (Array.isArray(a)) { p = evalArm(a, s); tag = a[2] > .5 ? a[1] : a[0] } else { [p, tag] = evalArm(a, s) }
        const armSkin = silPlayer ? SCOL : skin;
        limb(p, 26, raincoat ? '#2c394e' : armSkin);
        if (!bare) {
            const slCol = raincoat ? '#2c394e' : kit == 'arsenal' ? '#f0f2f8' : kit == 'barca' ? (s < 0 ? '#a50044' : '#004d98') : kit == 'newells' ? (s < 0 ? '#c8102e' : '#18181c') : shirt;
            limb([p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], [(p[0][0] + p[1][0]) / 2 + s * 4, (p[0][1] + p[1][1]) / 2 + 6]], 44, slCol);
        }
        const hx = p[2][0], hy = p[2][1];
        if (tag == 'phoneEar') {
            g.save(); g.translate(hx - s * 10, hy - 8); g.rotate(s * -0.22);
            g.beginPath(); g.roundRect(-18, -36, 36, 72, 9); paint('#1d263b', 9);
            g.fillStyle = '#86dcff'; g.fillRect(-12, -27, 24, 52);
            g.restore();
            el(hx, hy, 26, 24, armSkin, 11);
        } else if (tag == 'holdShirt') {
            // hands are sculpted in 3D on the held jersey corners so they never clip through fabric
        } else if (tag == 'twoFingers') {
            // crisp 2-finger "V / 2" hand (index & middle raised cleanly, zero joint glitches)
            limb([[hx - s * 6, hy + 4], [hx - s * 14, hy - 26], [hx - s * 20, hy - 56]], 16, skin);
            limb([[hx + s * 8, hy + 4], [hx + s * 18, hy - 26], [hx + s * 24, hy - 54]], 16, skin);
            el(hx, hy + 10, 28, 23, skin, 11);
            // curled thumb & tucked ring/pinky bumps
            el(hx - s * 12, hy + 12, 12, 10, skin, 8, s * 0.25);
            el(hx + s * 12, hy + 15, 11, 9, skin, 8, s * -0.2);
        } else if (tag == 'open' || tag == 'wide') {
            el(hx - s * 4, hy - 16, 13, 17, skin, 10, s * -.35);
            el(hx + s * 4, hy, 33, 25, skin, 12, s * -.2);
        } else if (tag == 'point') {
            el(hx + s * 14, hy - 5, 22, 12, skin, 10, s * -.18);
            el(hx, hy, 26, 25, skin, 12);
        } else if (tag == 'chest') {
            el(hx - s * 8, hy - 12, 13, 15, skin, 10, s * .3);
            el(hx, hy, 30, 25, skin, 12, s * .12);
        } else if (kick && (kick > 0 ? s > 0 : s < 0)) {
            // dynamic kicking follow-through leg swung outward & up across the ball
            const ks = s;
            limb([[cx + ks * 46, 776], [cx + ks * 116, 818], [cx + ks * 176, 838]], 25, (num || bare) ? skin : shorts);
            if (num || bare) limb([[cx + ks * 124, 822], [cx + ks * 150, 830], [cx + ks * 176, 838]], 28, bare ? '#f4f5fa' : shirt);
            el(cx + ks * 190, 834, 44, 23, boots, 14, ks * -0.42);
        } else {
            el(hx, hy, 28, 28, armSkin, 12);
        }
    });
    // optional held popcorn bucket prop (buttered popcorn in striped tub!)
    if (prop == 'popcorn' && !sil) {
        for (const [px, py, r] of [[-42, 562, 26], [-16, 548, 30], [16, 546, 29], [42, 560, 25], [0, 564, 28], [-28, 572, 22], [28, 570, 22]]) el(cx + px, py, r, r * .88, '#ffe066', 10);
        for (const [px, py, r] of [[-20, 554, 11], [14, 552, 12], [2, 566, 10]]) el(cx + px, py, r, r, '#fff6c4', 0);
        g.beginPath(); g.moveTo(cx - 68, 572); g.lineTo(cx + 68, 572); g.lineTo(cx + 52, 728); g.lineTo(cx - 52, 728); g.closePath();
        g.fillStyle = '#f8f5ee'; g.fill();
        g.save(); g.clip(); g.fillStyle = '#d63838'; for (let sx = -66; sx <= 60; sx += 34)g.fillRect(cx + sx, 568, 17, 166);
        g.fillStyle = 'rgba(24,14,36,0.16)'; g.fillRect(cx + 18, 568, 60, 166); g.restore();
        g.lineWidth = 13; g.strokeStyle = O; g.stroke();
    }
    // head group with independent nod & tilt around neck pivot (cx, 475)
    g.save();
    g.translate(cx, 475 + nod * 20); g.rotate(tilt); g.translate(-cx, -475);
    if (silPlayer) {
        // Anonymous dark silhouette head + subtle cyan/red rim light (NO facial features, NO likeness to real players!)
        [-1, 1].forEach(s => el(cx + s * 176 * W, 330, 28, 38, SCOL, 12));
        g.beginPath(); g.ellipse(cx, 310, 178 * W, 186, 0, 0, 7); g.fillStyle = SCOL; g.fill();
        g.beginPath(); g.ellipse(cx, 288, 176 * W, 178, 0, Math.PI * 1.06, Math.PI * 1.94); g.fillStyle = '#141624'; g.fill();
        g.beginPath(); g.ellipse(cx, 310, 170 * W, 178, 0, -Math.PI * .35, Math.PI * .28);
        g.strokeStyle = rimCol || 'rgba(130,210,255,0.65)'; g.lineWidth = 8; g.stroke();
        g.beginPath(); g.ellipse(cx, 310, 178 * W, 186, 0, 0, 7); g.lineWidth = 15; g.strokeStyle = O; g.stroke();
        g.restore(); return;
    }
    [-1, 1].forEach(s => el(cx + s * 178 * W, 330, 30, 40, skin));
    // head base + volumetric light/shadow + thin rim light
    g.beginPath(); g.ellipse(cx, 310, 180 * W, 188, 0, 0, 7); g.fillStyle = C(skin); g.fill();
    if (!sil) {
        g.save(); g.beginPath(); g.ellipse(cx, 310, 174 * W, 182, 0, 0, 7); g.clip();
        // curved form shadow on -ld side
        g.beginPath(); g.ellipse(cx + ld * 62 * W, 282, 188 * W, 196, 0, 0, 7); g.rect(600, 0, -600, 700);
        g.fillStyle = 'rgba(75,32,48,0.17)'; g.fill('evenodd');
        // warm cheek/forehead lift on +ld side
        g.beginPath(); g.ellipse(cx + ld * 88 * W, 250, 95 * W, 105, ld * -.25, 0, 7);
        g.fillStyle = 'rgba(255,252,244,0.24)'; g.fill();
        // thin rim light arc on lit jaw/cheek + optional cold blue phone under-glow (Scene 7)
        g.beginPath();
        if (ld < 0) g.ellipse(cx, 310, 169 * W, 177, 0, Math.PI * .66, Math.PI * 1.22);
        else g.ellipse(cx, 310, 169 * W, 177, 0, -Math.PI * .22, Math.PI * .34);
        g.strokeStyle = blueUnderGlow ? 'rgba(130,214,255,0.88)' : 'rgba(255,253,242,0.80)'; g.lineWidth = 7.5; g.stroke();
        if (blueUnderGlow) {
            const bg = g.createLinearGradient(0, 500, 0, 210);
            bg.addColorStop(0, 'rgba(72,188,255,0.34)');
            bg.addColorStop(0.55, 'rgba(88,198,255,0.16)');
            bg.addColorStop(1, 'rgba(88,198,255,0)');
            g.fillStyle = bg; g.fillRect(100, 140, 400, 375);
            // crisp cyan under-chin & cheek rim reflection
            g.beginPath(); g.ellipse(cx, 310, 166 * W, 174, 0, Math.PI * 0.14, Math.PI * 0.86);
            g.strokeStyle = 'rgba(155,228,255,0.68)'; g.lineWidth = 7.5; g.stroke();
        }
        g.restore();
    }
    g.beginPath(); g.ellipse(cx, 310, 180 * W, 188, 0, 0, 7); g.lineWidth = 16; g.strokeStyle = C(O); g.stroke();
    if (beard) { g.beginPath(); g.moveTo(cx - 170, 330); g.bezierCurveTo(cx - 170, 470, cx - 90, 505, cx, 505); g.bezierCurveTo(cx + 90, 505, cx + 170, 470, cx + 170, 330); g.bezierCurveTo(cx + 110, 430, cx + 70, 365, cx, 372); g.bezierCurveTo(cx - 70, 365, cx - 110, 430, cx - 170, 330); paint(hair, 10) }
    // hair with subtle crown highlight + crisp rim light around hair edge (no thick/flared outline)
    const H = (fn, rim, lw = 14) => {
        g.beginPath(); fn(); g.closePath(); g.fillStyle = C(hair); g.fill();
        if (!sil) {
            g.save(); g.clip();
            g.beginPath(); g.ellipse(cx + ld * 75 * W, 155, 140 * W, 85, ld * -.15, 0, 7); g.fillStyle = 'rgba(255,248,230,0.16)'; g.fill();
            g.beginPath(); g.ellipse(cx - ld * 135 * W, 280, 120 * W, 170, 0, 0, 7); g.fillStyle = 'rgba(15,8,24,0.18)'; g.fill();
            if (rim) { g.beginPath(); rim(); g.strokeStyle = blueUnderGlow ? 'rgba(148,218,255,0.75)' : 'rgba(240,248,255,0.72)'; g.lineWidth = 7.5; g.stroke() }
            g.restore();
        }
        g.beginPath(); fn(); g.closePath(); g.lineWidth = lw; g.strokeStyle = C(O); g.stroke();
    };
    if (style == 'kid') H(() => { g.moveTo(118, 300); g.bezierCurveTo(100, 70, 500, 60, 482, 300); g.bezierCurveTo(455, 215, 420, 200, 390, 190); g.lineTo(372, 235); g.lineTo(335, 188); g.lineTo(290, 232); g.lineTo(262, 185); g.bezierCurveTo(200, 200, 140, 230, 118, 300) }, () => { if (ld < 0) { g.moveTo(126, 275); g.bezierCurveTo(122, 125, 240, 86, 320, 86) } else { g.moveTo(474, 275); g.bezierCurveTo(478, 125, 360, 86, 280, 86) } });
    if (style == 'long') H(() => { g.moveTo(122, 386); g.bezierCurveTo(112, 56, 488, 56, 478, 386); g.bezierCurveTo(452, 294, 442, 228, 390, 202); g.bezierCurveTo(330, 236, 230, 236, 178, 212); g.bezierCurveTo(148, 256, 144, 316, 122, 386) }, () => { g.moveTo(130, 350); g.bezierCurveTo(122, 102, 245, 86, 350, 86); g.moveTo(470, 350); g.bezierCurveTo(478, 102, 355, 86, 250, 86) }, 10.5);
    if (style == 'slick') H(() => { g.moveTo(122, 290); g.bezierCurveTo(105, 170, 150, 130, 185, 120); g.bezierCurveTo(200, 40, 330, 20, 455, 95); g.bezierCurveTo(420, 95, 405, 105, 395, 112); g.bezierCurveTo(470, 140, 492, 200, 478, 290); g.bezierCurveTo(455, 220, 420, 180, 390, 172); g.bezierCurveTo(310, 200, 200, 185, 165, 185); g.bezierCurveTo(140, 215, 130, 250, 122, 290) }, () => { g.moveTo(192, 116); g.bezierCurveTo(220, 52, 325, 36, 435, 92) });
    if (style == 'blond') H(() => { g.moveTo(125, 290); g.bezierCurveTo(100, 100, 260, 100, 300, 60); g.bezierCurveTo(340, 100, 500, 100, 475, 290); g.bezierCurveTo(440, 190, 370, 180, 330, 185); g.lineTo(300, 150); g.lineTo(270, 185); g.bezierCurveTo(190, 180, 150, 220, 125, 290) }, () => { g.moveTo(136, 255); g.bezierCurveTo(126, 120, 255, 106, 300, 70) });
    if (style == 'buzz') H(() => { g.moveTo(130, 250); g.bezierCurveTo(140, 80, 460, 80, 470, 250); g.bezierCurveTo(400, 160, 200, 160, 130, 250) }, () => { g.moveTo(145, 225); g.bezierCurveTo(165, 102, 320, 95, 410, 125) });
    if (style == 'bald' || style == 'grey') [-1, 1].forEach(s => H(() => { g.moveTo(cx + s * 168 * W, 240); g.bezierCurveTo(cx + s * 215 * W, 270, cx + s * 210 * W, 350, cx + s * 172 * W, 370); g.bezierCurveTo(cx + s * 150 * W, 320, cx + s * 140 * W, 270, cx + s * 168 * W, 240) }));
    if (style == 'grey') H(() => { g.moveTo(170, 185); g.bezierCurveTo(200, 95, 400, 95, 430, 185); g.bezierCurveTo(370, 135, 230, 135, 170, 185) });
    if (style == 'saltpepper') {
        // José Mourinho iconic swept salt-and-pepper hair: charcoal crown + silver-grey temples & streaks
        H(() => { g.moveTo(120, 296); g.bezierCurveTo(106, 155, 155, 95, 225, 78); g.bezierCurveTo(285, 55, 405, 62, 462, 126); g.bezierCurveTo(492, 168, 492, 235, 480, 296); g.bezierCurveTo(458, 225, 432, 186, 396, 174); g.bezierCurveTo(335, 198, 255, 186, 205, 172); g.bezierCurveTo(162, 196, 136, 236, 120, 296) }, () => { g.moveTo(185, 96); g.bezierCurveTo(255, 66, 365, 68, 438, 118) });
        if (!sil) {
            [-1, 1].forEach(s => { g.beginPath(); g.moveTo(cx + s * 152, 215); g.bezierCurveTo(cx + s * 184, 225, cx + s * 186, 278, cx + s * 172, 302); g.bezierCurveTo(cx + s * 154, 272, cx + s * 144, 242, cx + s * 152, 215); g.closePath(); paint('#d2d8e4', 10) });
            g.save(); g.lineCap = 'round'; g.strokeStyle = '#cfd6e3'; g.lineWidth = 9;
            for (const [x0, y0, x1, y1] of [[195, 126, 265, 108], [235, 148, 318, 128], [325, 112, 402, 132]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 10, x1, y1); g.stroke() }
            g.restore();
        }
    }
    if (sil) { g.restore(); return }
    // face (shifted subtly with nod for 2.5D head pitch)
    const E = expr, nd = nod * 8, ey = 325 + nd;
    g.strokeStyle = O; g.fillStyle = O;
    const ln = (a, b, c, d, wd = 13, bend = 0) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, (b + d) / 2 + bend, c, d); g.lineWidth = wd; g.strokeStyle = O; g.stroke() };
    if (redEyes) {
        g.save(); g.beginPath(); g.ellipse(cx, 310, 174 * W, 182, 0, 0, 7); g.clip();
        const dg = g.createLinearGradient(0, 185 + nd, 0, 378 + nd);
        dg.addColorStop(0, 'rgba(16,10,24,0.72)');
        dg.addColorStop(0.68, 'rgba(20,12,28,0.48)');
        dg.addColorStop(1, 'rgba(18,18,36,0)');
        g.fillStyle = dg; g.fillRect(110, 170 + nd, 380, 215);
        g.restore();
    }
    [228, 372].forEach(x => {
        if (redEyes) {
            g.save(); g.shadowColor = '#ff1428'; g.shadowBlur = 34;
            el(x, ey + 2, 32, 21, '#ff1a2e', 6);
            el(x, ey + 2, 19, 12, '#ff6b78', 0);
            el(x, ey + 2, 9, 6, '#fff0f2', 0);
            g.beginPath(); g.moveTo(x - 22, ey + 1); g.quadraticCurveTo(x + 12, ey - 38, x + 36, ey - 62); g.quadraticCurveTo(x + 6, ey - 16, x + 20, ey + 4);
            g.fillStyle = 'rgba(255,34,56,0.85)'; g.fill(); g.restore();
        } else if (auraEyes) {
            g.save(); g.shadowColor = '#38d8ff'; g.shadowBlur = 28;
            el(x, ey + 2, 30, 22, '#82ecff', 8); el(x, ey + 2, 17, 13, '#ffffff', 0);
            g.beginPath(); g.moveTo(x - 18, ey - 2); g.quadraticCurveTo(x + 14, ey - 48, x + 34, ey - 78); g.quadraticCurveTo(x + 4, ey - 22, x + 18, ey + 4);
            g.fillStyle = 'rgba(125,235,255,0.78)'; g.fill(); g.restore();
        } else if (darkEyes) {
            // crisp cold determined eyes (NO muddy black smudge on forehead!)
            el(x, ey + 4, 21, 16, '#141320', 0); el(x + 6, ey + 1, 5, 4, blueUnderGlow ? '#a8e2ff' : '#dfe8fa', 0);
        } else if (E == 'coldSmirk') {
            el(x, ey + 4, 20, 16, O, 0); el(x + 6, ey + 1, 5, 4, '#eef3ff', 0);
        } else if (E == 'happy') ln(x - 32, ey + 8, x + 32, ey + 8, 14, -36); else if (E == 'shock') { el(x, ey, 42, 46, '#f2f4fa', 10); el(x, ey, 12, 12, O, 0) } else if (blink) ln(x - 24, ey, x + 24, ey, 12); else { el(x, ey + 4, 21, E == 'angry' ? 18 : 28, O, 0); el(x + 7, ey - 6, 7, 8, '#f2f4fa', 0) }
    });
    const B = { smirk: [270, 262, 272, 248], coldSmirk: [266, 274, 254, 244], shock: [238, 232, 232, 238], sad: [285, 255, 255, 285], cry: [288, 252, 252, 288], angry: [250, 288, 288, 250], happy: [262, 255, 255, 262] }[E];
    ln(190, B[0] + nd, 262, B[1] + nd, 17); ln(338, B[2] + nd, 410, B[3] + nd, 17);
    // Omit pink blush spots in dramatic/tense scenes (noBlush or angry/sad/shock/coldSmirk)
    if (!noBlush && E != 'angry' && E != 'sad' && E != 'shock' && E != 'coldSmirk') [185, 415].forEach(x => el(x, 385 + nd, 30, 17, '#ff8d8d55', 0));
    // mouth: Rhubarb A-H during character dialogue, otherwise expression mouth
    const my = 424 + nd;
    const openMouth = (rx, ry, teethH, tgRx, tgRy, tgDy) => {
        const mp = () => { g.beginPath(); g.moveTo(cx - rx, my - ry * .35); g.quadraticCurveTo(cx, my - ry * .75, cx + rx, my - ry * .35); g.bezierCurveTo(cx + rx * 1.05, my + ry * .85, cx + rx * .45, my + ry * 1.15, cx, my + ry * 1.15); g.bezierCurveTo(cx - rx * .45, my + ry * 1.15, cx - rx * 1.05, my + ry * .85, cx - rx, my - ry * .35); g.closePath() };
        mp(); g.fillStyle = '#5a1e28'; g.fill();
        g.save(); mp(); g.clip();
        if (teethH) { g.fillStyle = '#ffffff'; g.fillRect(cx - rx - 4, my - ry, rx * 2 + 8, teethH) }
        if (tgRx) { g.beginPath(); g.ellipse(cx, my + tgDy, tgRx, tgRy, 0, 0, 7); g.fillStyle = '#e86e78'; g.fill() }
        g.restore();
        mp(); g.lineWidth = 12; g.strokeStyle = O; g.stroke();
    };
    if (roar) {
        openMouth(58, 44, 20, 38, 20, 32);
    } else if (mouth && mouth != 'X') {
        if (mouth == 'A') { ln(255, my, 345, my, 15, 5); ln(250, my - 5, 256, my + 6, 9); ln(350, my - 5, 344, my + 6, 9) }
        else if (mouth == 'B') { g.beginPath(); g.roundRect(254, my - 15, 92, 30, 14); paint('#ffffff', 12); ln(262, my, 338, my, 5) }
        else if (mouth == 'C') openMouth(48, 26, 18, 32, 14, 22);
        else if (mouth == 'D') openMouth(53, 37, 20, 38, 20, 30);
        else if (mouth == 'E') openMouth(35, 28, 13, 24, 13, 24);
        else if (mouth == 'F') { el(cx, my + 2, 21, 23, '#5a1e28', 12); el(cx, my + 12, 11, 7, '#e86e78', 0) }
        else if (mouth == 'G') { g.beginPath(); g.roundRect(256, my - 14, 88, 26, 11); paint('#5a1e28', 11); g.beginPath(); g.roundRect(262, my - 14, 76, 16, 5); paint('#ffffff', 8); ln(252, my + 9, 348, my + 9, 13, 10) }
        else if (mouth == 'H') openMouth(45, 26, 16, 24, 22, 12);
    } else {
        if (E == 'smirk') ln(262, 420 + nd, 352, 408 + nd, 14, 34);
        if (E == 'coldSmirk') { ln(264, 428 + nd, 348, 412 + nd, 13, 6); ln(336, 416 + nd, 354, 404 + nd, 11, 0) }
        if (E == 'angry') ln(258, 432 + nd, 342, 428 + nd, 15, -8);
        if (E == 'sad' || E == 'cry') ln(258, 440 + nd, 342, 440 + nd, 14, -40);
        if (E == 'shock') el(300, 432 + nd, 30, 40, '#5a1e28', 10);
        if (E == 'happy') { g.beginPath(); g.moveTo(232, 398 + nd); g.quadraticCurveTo(300, 500 + nd, 368, 398 + nd); g.closePath(); paint('#5a1e28', 12); el(300, 438 + nd, 30, 13, '#e86e78', 0) }
    }
    if (E == 'cry') [215, 385].forEach(x => { g.beginPath(); g.roundRect(x - 13, 352 + nd, 26, 140, 13); paint('#8fd4ff', 7) });
    if (E == 'shock') { g.beginPath(); g.moveTo(470, 170); g.quadraticCurveTo(520, 250, 470, 262); g.quadraticCurveTo(420, 250, 470, 170); paint('#8fd4ff', 9) }
    if (glasses) { [228, 372].forEach(x => { g.beginPath(); g.arc(x, ey + 2, 56, 0, 7); g.fillStyle = '#cfe8ff33'; g.fill(); g.lineWidth = 14; g.strokeStyle = '#1c1520'; g.stroke() }); ln(284, ey, 316, ey, 12, -12) }
    // shush pose: Mourinho's right sleeve + hand + single vertical index finger pressed directly onto his lips!
    if (shush && !sil) {
        limb([[cx + 92, 540], [cx + 128, 535], [cx + 24, 484]], 34, shirt);
        el(cx + 18, 482, 30, 25, skin, 12);
        g.beginPath(); g.roundRect(cx - 12, my - 38, 24, 78, 12); paint(skin, 11);
        for (const fy of [470, 488]) el(cx + 26, fy, 14, 10, skin, 9);
    }
    g.restore();
}
