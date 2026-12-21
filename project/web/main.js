// ============================================================================
// EPISODE CHOREOGRAPHY — Episode 5/5 (FINAL POLISH: ALL 8 SCENES)
// Timeline & Real-vs-What-If Notes (SKILL.md Section 1b):
//   - Season: May 2011 (2010–11 UEFA Champions League Final at Wembley Stadium).
//   - Real 2010–11 facts preserved:
//     * Messi (age 23 in May 2011): sleek medium-long brown hair to nape (2010–11 look), clean-shaven.
//     * Cristiano Ronaldo (age 26 in May 2011): short slick dark hair, clean-shaven.
//     * José Mourinho: short salt-and-pepper hair, dark suit & tie (2010–11 look).
//     * 2010–11 UCL Final venue: Wembley Stadium, London.
//     * Germany vs Argentina World Cup rivalry foreshadowing Brazil 2014 ("WORLD CUP 2014").
//   - Core What-Ifs of Episode 5:
//     * Messi wears Real Madrid white #10 (no logos/sponsors), defeating Ronaldo (#7 Barca) & Mourinho 3-2 at Wembley.
//     * Messi holds up his white Real Madrid #10 ("MESSI") shirt before Barcelona's darkened end while Ronaldo falls behind him.
//     * Post-match in the dark locker room, a "WORLD CUP 2014" alert buzzes on Messi's phone, teeing up Season 2.
// ============================================================================
import {
  getFX, cl, ez, mix, poseSeq, pulse,
  registerSets, act, view, viewPath, shake, boot
} from './engine.js';
import {
  CAST, DEFAULT_LIGHT,
  buildLockerRoom, buildEp5LockerProps, buildWembleyEnd, buildEp5Scene3Props,
  buildEp5TacticalOverlay, buildEp5Goal, buildEp5Scene5Props
} from './sets.js';

const FR = await (await fetch('./fr.json')).json();
const { MESSI, MESSI_BARE, CR_BARCA7, MOU_SUIT, RMA_RED4, IKER, BARCA_GK, KAKA, XAVI, INIESTA, BARCA_DEF } = CAST;

const SET = { lock: 0, wem: 180 };
registerSets(SET, {
  lock: DEFAULT_LIGHT.lockDark,
  wem: DEFAULT_LIGHT.wembleyEnd,
});

const { group: lockGrp, leaf, lball, lballShad, allianceGrp } = buildLockerRoom(SET.lock);
const { phoneGrp, setPhoneGlow } = buildEp5LockerProps(lockGrp);

const { group: wemGrp, heldShirt10Grp, shirtRimGlow, updateConfetti, setWembleyLights } = buildWembleyEnd(SET.wem);
const { s3Grp, boardGrp, setMatchScore, redCardGrp, chantGrp, chantItems } = buildEp5Scene3Props(wemGrp);
const { tacGrp, tacBall, tacBallShad, setTacticalMode } = buildEp5TacticalOverlay(wemGrp);
const tacMesh = tacGrp.children[0];
const tacMeshReset = () => { if (tacMesh) tacMesh.visible = true; };
const { goalGrp, fkTrail, fkCurve, tbTrail, tbCurve, eqTrail, eqCurve, bulgeNet } = buildEp5Goal(wemGrp, 2.55, -1.15);
const { s5Grp, redRocketTrail, redRocketCurve, barSparksGrp, farShotTrail, farShotCurve, updateTurfDust } = buildEp5Scene5Props(wemGrp, 2.55, -1.15);

function state(i, k) {
  const FX = getFX(), absT = FX / 30, walkS = (absT * 1.9) % 1;

  // Reset dynamic props
  allianceGrp.visible = lball.visible = lballShad.visible = false;
  leaf.forEach((g) => g.rotation.y = 0);
  setPhoneGlow(false);
  heldShirt10Grp.visible = false;
  updateConfetti(false, absT);
  s3Grp.visible = false;
  boardGrp.position.set(2.55, 2.42, -1.72);
  boardGrp.scale.setScalar(1.0);
  redCardGrp.visible = false;
  chantGrp.visible = false;
  tacGrp.visible = false;
  tacMeshReset();
  tacBall.visible = tacBallShad.visible = false;
  goalGrp.visible = false;
  fkTrail.group.visible = tbTrail.group.visible = eqTrail.group.visible = false;
  bulgeNet(0);
  s5Grp.visible = barSparksGrp.visible = false;
  redRocketTrail.group.visible = farShotTrail.group.visible = false;
  updateTurfDust(false, absT);

  // ==================== SCENE 1 (i === 0, 0.00 - 6.15s): WEMBLEY BARCA END FLASH-FORWARD ====================
  if (i === 0) {
    setWembleyLights(2.35, 2.15, 1.24, 0, true);

    // Shirtless Messi lifted slightly higher so the bottom of "10" and jersey hem stay comfortably ABOVE subtitles!
    act('wem', MESSI_BARE, {
      expr: 'angry',
      darkEyes: 1,
      noBlush: 1,
      L: 'holdShirt',
      R: 'holdShirt',
      nod: 0.02,
      ld: -1
    }, -0.14, 0.65, 1.04, {}, 0.14);

    heldShirt10Grp.visible = true;
    heldShirt10Grp.position.set(-0.14, 0.99 + Math.sin(absT * 2.2) * 0.005, 0.88);
    heldShirt10Grp.rotation.set(-0.04, 0.02, 0);
    heldShirt10Grp.scale.setScalar(0.92);
    shirtRimGlow.material.opacity = 0.44 + 0.08 * Math.sin(absT * 4.0);

    // Ronaldo (Barca #7) standing motionless behind Messi in dark shadow (no blush, crisp cold eyes)
    act('wem', CR_BARCA7, {
      expr: 'angry',
      darkEyes: 1,
      noBlush: 1,
      L: 'down',
      R: 'down',
      nod: 0.06,
      ld: 1
    }, 0.78, -0.78, 0.98, { alpha: 0.92 }, 0.06);

    // Low-angle push-in framed so Messi's head clears "WEMBLEY FINAL" AND jersey #10 clears bottom subtitles!
    viewPath('wem', [
      [0.00, [0.08, 0.96, 4.65, 0.10, 1.28, 0.25]],
      [0.26, [0.02, 0.94, 4.18, 0.04, 1.22, 0.42]],
      [0.62, [-0.08, 0.92, 3.65, -0.08, 1.12, 0.68]],
      [1.00, [-0.14, 0.90, 3.28, -0.14, 1.08, 0.84]]
    ], k, 41, 5.2);

    if (Math.abs(absT - 0.08) < 0.22 || Math.abs(absT - 2.02) < 0.22) shake(0.028);
  }

  // ==================== SCENE 2 (i === 1, 6.15 - 20.32s): FIRST HALF — 3-MAN CAGE -> RONALDO BRACE -> "BAR 2 - 0 RMA" ====================
  else if (i === 1) {
    setWembleyLights(2.1, 1.9, 1.25);

    tacGrp.visible = true;
    setTacticalMode('cage');

    s3Grp.visible = true;
    boardGrp.visible = true;
    setMatchScore({ clock: '45:00', text: 'BAR 2 - 0 RMA', alert: false, accent: '#ffd93b' });

    // Messi (Real Madrid white #10) trapped in the center of the 3-man red triangle (no blush, crisp face)
    act('wem', MESSI, {
      expr: 'angry',
      darkEyes: 1,
      noBlush: 1,
      L: 'hip',
      R: 'down',
      nod: 0.10,
      ld: -1
    }, 0.0, 1.20, 0.96);

    tacBall.visible = tacBallShad.visible = true;
    tacBall.position.set(0.32, 0.17, 1.48);
    tacBallShad.position.set(0.32, 0.008, 1.48);

    const closeU = ez(cl((absT - 6.80) / 5.20));
    act('wem', BARCA_DEF, {
      expr: 'angry', noBlush: 1, L: 'wide', R: 'open',
      step: closeU < 0.96 ? walkS : 0, ld: 1
    }, mix(-1.26, -0.98, closeU), mix(2.45, 2.18, closeU), 0.92);

    act('wem', XAVI, {
      expr: 'angry', noBlush: 1, L: 'open', R: 'wide',
      step: closeU < 0.96 ? walkS : 0, ld: -1
    }, mix(1.26, 0.98, closeU), mix(2.45, 2.18, closeU), 0.92);

    act('wem', INIESTA, {
      expr: 'angry', noBlush: 1, L: 'wide', R: 'wide',
      step: closeU < 0.96 ? walkS : 0, ld: 1
    }, 0.0, mix(-0.52, -0.22, closeU), 0.92);

    // Ronaldo celebrates his brace cleanly BEFORE 17.75s, then exits out of frame so 0:18 scoreboard zoom has ZERO cut head!
    if (absT < 17.78) {
      const runU = ez(cl((absT - 14.80) / 1.45));
      const jumpPhase = cl((absT - 16.05) / 1.25);
      const jumpY = (absT >= 16.05 && absT <= 17.30) ? Math.sin(jumpPhase * Math.PI) * 0.24 : 0;
      const exitX = absT >= 17.25 ? ez(cl((absT - 17.25) / 0.50)) * 2.4 : 0;
      act('wem', CR_BARCA7, {
        expr: 'happy',
        L: jumpY > 0.04 ? 'up' : 'swing',
        R: jumpY > 0.04 ? 'up' : 'swing',
        step: jumpY > 0.04 ? 0 : walkS,
        nod: -0.05,
        ld: -1
      }, mix(1.95, 2.55, runU) + exitX, mix(0.85, 0.45, runU), 0.94, {}, jumpY);
    }

    // Smooth camera: tactical triangle -> Ronaldo celebration -> clean push onto "45:00 | BAR 2 - 0 RMA" by 0:18!
    viewPath('wem', [
      [0.00, [0.00, 6.05, 6.45, 0.00, 0.45, 1.18]],
      [0.18, [0.00, 5.75, 6.15, 0.00, 0.45, 1.18]],
      [0.54, [0.00, 5.45, 5.85, 0.00, 0.48, 1.18]],
      [0.70, [2.46, 1.98, 4.75, 2.54, 1.74, -0.65]],
      [0.82, [2.52, 2.38, 2.85, 2.55, 2.42, -1.72]],
      [1.00, [2.54, 2.44, 2.35, 2.55, 2.46, -1.72]]
    ], k, 42, 5.2);

    if (Math.abs(absT - 16.05) < 0.16 || Math.abs(absT - 16.90) < 0.16) shake(0.026);
  }

  // ==================== SCENE 3 (i === 2, 20.32 - 34.00s): SIDELINE & MIN 70 RED CARD ====================
  else if (i === 2) {
    s3Grp.visible = true;
    const redT = 30.02;
    const isRed = absT >= redT;

    if (isRed) {
      const dimU = ez(cl((absT - redT) / 0.85));
      setWembleyLights(mix(2.2, 1.9, dimU), mix(1.9, 0.35, dimU), mix(1.15, 0.88, dimU));
    } else {
      setWembleyLights(2.2, 1.9, 1.15);
    }

    chantGrp.visible = absT < 29.20;
    if (chantGrp.visible) {
      chantItems.forEach((m, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        m.position.x = m.userData.baseX + Math.sin((absT - 20.32) * 0.45 + idx) * 0.42 * dir;
      });
    }

    setMatchScore({
      clock: '70:00',
      text: isRed ? 'RMA (10 MEN) • 0 - 2' : 'RMA 0 - 2 BAR',
      alert: isRed,
      accent: '#ffd93b'
    });

    // Mourinho (cold arrogant smirk, NO pink blush!)
    const mouR = poseSeq(absT, [[20.32, 'down'], [25.45, 'twoFingers']], 0.26);
    act('wem', MOU_SUIT, {
      expr: 'coldSmirk',
      noBlush: 1,
      L: 'hip',
      R: mouR,
      nod: 0.04 + pulse(absT, 27.95, 0.28) * 0.14,
      tilt: -0.03,
      ld: 1
    }, -1.15, 0.22, 1.04);

    // Distinct Real Madrid #4 (short dark buzz hair RMA_RED4!) walks off cleanly BEFORE 31.85s so 0:32-0:33 scoreboard zoom has ZERO cut head!
    if (absT >= 28.60 && absT < 31.88) {
      const walkOffU = cl((absT - 28.60) / 3.20);
      act('wem', RMA_RED4, {
        expr: 'sad',
        darkEyes: 1,
        noBlush: 1,
        L: 'swing',
        R: 'swing',
        step: walkS,
        nod: 0.34,
        ld: -1
      }, mix(2.92, 2.52, walkOffU), mix(-0.15, -0.05, walkOffU), 0.94, { alpha: mix(0.96, 0.45, cl((absT - 31.25) / 0.60)) });
    }

    // 3D Rounded Red Card floating cleanly above subtitle & left of #4 (ZERO clipping/touch at 0:31!), exits before scoreboard push-in
    if (absT >= redT && absT < 31.78) {
      redCardGrp.visible = true;
      const flyIn = ez(cl((absT - redT) / 0.65));
      const exitU = ez(cl((absT - 31.22) / 0.55));
      redCardGrp.position.set(
        mix(2.38, 2.22, flyIn) - exitU * 1.15,
        mix(1.42, 1.69, flyIn) - exitU * 0.18,
        mix(0.35, 1.15, flyIn) + exitU * 0.35
      );
      redCardGrp.rotation.set(mix(-0.42, -0.05, flyIn), mix(0.55, 0.14, flyIn), mix(-0.24, -0.06, flyIn));
      redCardGrp.scale.setScalar(mix(0.62, 0.80, flyIn));
    }

    // Smooth camera: dark stands -> Mourinho cold smirk 2 fingers -> red card + #4 at 0:31 -> clean zoom onto "70:00 | RMA 10 MEN • 0 - 2" at 0:32-0:33!
    viewPath('wem', [
      [0.00, [-1.45, 2.02, 2.85, -1.25, 2.25, -3.50]],
      [0.36, [-1.18, 1.42, 3.55, -1.14, 1.30, 0.15]],
      [0.44, [-1.12, 1.34, 3.42, -1.12, 1.24, 0.22]],
      [0.62, [-1.12, 1.34, 3.38, -1.12, 1.24, 0.22]],
      [0.74, [2.48, 1.56, 4.35, 2.52, 1.66, -1.45]],
      [0.82, [2.52, 2.15, 3.15, 2.55, 2.32, -1.72]],
      [1.00, [2.54, 2.42, 2.38, 2.55, 2.45, -1.72]]
    ], k, 41, k >= 0.80 ? 4.8 : 5.2);

    if (Math.abs(absT - redT) < 0.24) shake(0.038 * (1 - Math.abs(absT - redT) / 0.24));
  }

  // ==================== SCENE 4 (i === 3, 34.00 - 52.50s): FALSE 9 BREAKS CAGE -> 78' FK (2-1) -> 86' ASSIST & EQUALIZER (2-2) -> MOURINHO ====================
  else if (i === 3) {
    const shatterT = 35.10;
    const fkStart  = 41.80, fkGoal = 43.65; // 78' Top corner free kick (2-1)
    const tbStart  = 46.15, eqShot = 48.25, eqGoal = 49.05; // 86' Messi visible through-ball assist (46.15-48.25s, incl. 0:48!) -> #8 strike -> 2-2!

    const warmU = ez(cl((absT - shatterT) / 0.65));
    setWembleyLights(mix(1.9, 0.45, warmU), mix(0.35, 0.30, warmU), mix(0.85, 1.95, warmU), warmU);

    tacGrp.visible = true;
    setTacticalMode('false9');
    if (tacMesh) tacMesh.visible = (absT < 40.40);

    goalGrp.visible = true;
    s3Grp.visible = true;
    boardGrp.visible = true;
    const is86Frame = absT >= 45.10 && absT < 49.45;
    boardGrp.position.set(is86Frame ? 2.82 : 3.45, 2.66, -2.95);
    boardGrp.scale.setScalar(is86Frame ? 1.04 : 1.12);

    // Clock ALREADY shows "78:00" on 78' FK, then "86:00" during 86' assist & equalizer!
    if (absT >= eqGoal) {
      setMatchScore({ clock: '86:00', text: 'BAR 2 - 2 RMA', alert: false, accent: '#ffd93b' });
    } else if (absT >= 45.05) {
      setMatchScore({ clock: '86:00', text: 'BAR 2 - 1 RMA', alert: false, accent: '#ffd93b' });
    } else if (absT >= 42.95) {
      setMatchScore({ clock: '78:00', text: 'BAR 2 - 1 RMA', alert: false, accent: '#ffd93b' });
    } else {
      setMatchScore({ clock: '78:00', text: 'BAR 2 - 0 RMA', alert: false, accent: '#ffd93b' });
    }

    // BARCELONA GOALKEEPER (#1 Valdés, scale 0.72 so he fits cleanly under the 1.62m crossbar & NEVER covers the ball!)
    if (absT < 49.48) {
      if (absT >= 40.45 && absT < 45.05) {
        // 78' Free Kick: BARCA_GK dives rightward from center toward top-right corner, leaving ball (x=3.95) 100% clear!
        const gkDive = ez(cl((absT - 42.15) / 1.15));
        act('wem', BARCA_GK, {
          expr: 'shock', noBlush: 1,
          L: gkDive > 0.15 ? 'up' : 'wide',
          R: gkDive > 0.15 ? 'wide' : 'wide',
          ld: -1
        }, mix(2.58, 2.98, gkDive), -1.22, 0.72, { roll: -gkDive * 0.44 }, -gkDive * 0.04);
      } else if (absT >= 45.05) {
        // 86' Assist & Equalizer: BARCA_GK stands & dives in open goal mouth to the right of #8 (x=3.14->3.34), leaving ball at x=3.82 100% clear!
        const gkDive2 = ez(cl((absT - eqShot) / 0.65));
        act('wem', BARCA_GK, {
          expr: gkDive2 > 0.1 ? 'shock' : 'angry', noBlush: 1,
          L: gkDive2 > 0.1 ? 'up' : 'wide',
          R: 'wide',
          ld: -1
        }, mix(3.14, 3.34, gkDive2), -1.22, 0.72, { roll: -gkDive2 * 0.48 }, -gkDive2 * 0.12);
      } else {
        act('wem', BARCA_GK, {
          expr: 'angry', noBlush: 1, L: 'wide', R: 'wide', ld: -1
        }, 2.55, -1.24, 0.72);
      }
    }

    // Phase A (34.00 - 40.45s): High False-9 tactical diagram (Messi drops deep pulling 2 Barca defenders, #8 ready on right)
    const dropU = ez(cl((absT - 36.78) / 3.40));
    if (absT < 40.45) {
      act('wem', MESSI, {
        expr: 'angry', noBlush: 1,
        L: 'open', R: 'swing',
        step: dropU < 0.96 ? walkS : 0,
        ld: 1
      }, 0.0, mix(1.05, 2.38, dropU), 0.94);

      const pullU = ez(cl((absT - 37.40) / 3.20));
      act('wem', BARCA_DEF, {
        expr: 'shock', noBlush: 1, L: 'wide', R: 'open',
        step: pullU < 0.96 ? walkS : 0, ld: 1
      }, mix(-0.75, -0.82, pullU), mix(0.15, 1.32, pullU), 0.92);

      act('wem', XAVI, {
        expr: 'shock', noBlush: 1, L: 'open', R: 'wide',
        step: pullU < 0.96 ? walkS : 0, ld: -1
      }, mix(0.75, 0.84, pullU), mix(0.15, 1.32, pullU), 0.92);

      act('wem', KAKA, {
        expr: 'angry', noBlush: 1, L: 'swing', R: 'swing', step: walkS, ld: -1
      }, 1.38, 0.65, 0.90);
    }
    // Phase C (45.10 - 49.45s, covering 0:48!): 100% FULL-FRAME MESSI ASSIST + TEAMMATE #8 STRIKE + GOALKEEPER IN GOAL!
    else if (absT >= 45.10 && absT < 49.45) {
      const didPass = absT >= tbStart;
      // Messi (#10) 100% inside left-foreground (zero ear clipping!) kicking the glowing cyan through-ball assist forward to #8!
      act('wem', MESSI, {
        expr: 'angry', noBlush: 1,
        kick: (absT >= tbStart && absT < eqShot + 0.25) ? 1 : 0,
        L: didPass ? 'chest' : 'swing',
        R: didPass ? 'point' : 'swing',
        step: didPass ? 0 : walkS,
        tilt: didPass ? -0.09 : 0.03,
        nod: pulse(absT, tbStart + 0.06, 0.25) * 0.24,
        ld: 1
      }, 1.98, 1.04, 0.78);

      // Real Madrid teammate #8 (Kaká) sprinting onto Messi's through-ball & firing past BARCA_GK into the right net!
      const runEq = ez(cl((absT - 45.15) / 2.65));
      const didKick = absT >= eqShot - 0.08;
      act('wem', KAKA, {
        expr: 'angry', noBlush: 1,
        kick: didKick ? 1 : 0,
        L: didKick ? 'open' : 'swing',
        R: didKick ? 'wide' : 'swing',
        step: didKick ? 0 : walkS,
        tilt: didKick ? -0.12 : 0.04,
        nod: pulse(absT, eqShot, 0.25) * 0.28,
        ld: 1
      }, mix(2.44, 2.66, runEq), mix(0.55, 0.14, runEq), 0.80);
    }

    // Mourinho on far-left touchline (50.20 - 52.50s) — frozen cold anger, NO blush!
    act('wem', MOU_SUIT, {
      expr: 'angry',
      darkEyes: 1,
      noBlush: 1,
      L: 'down',
      R: 'down',
      nod: absT >= 50.50 ? 0.14 : 0.02,
      ld: 1
    }, -2.25, 0.22, 1.04);

    // Ball & tapered glowing ribbon physics:
    if (absT >= fkStart && absT < 45.05) {
      tacBall.visible = true;
      tacBallShad.visible = false;
      const fu = cl((absT - fkStart) / (fkGoal - fkStart));
      fkTrail.update(Math.max(0, fu - 0.048), 0.42);
      const p = fkCurve.getPoint(fu);
      tacBall.position.copy(p);
      tacBall.rotation.set(0.35 + fu * 2.1, -0.45 + fu * 1.4, 0.20);
      if (absT >= fkGoal) bulgeNet(0.45 + 0.55 * Math.max(0, 1 - (absT - fkGoal) / 0.85));
    } else if (absT >= 45.10 && absT < 49.45) {
      tacBall.visible = tacBallShad.visible = true;
      if (absT < tbStart) {
        tacBall.position.set(2.12, 0.165, 0.98);
        tacBallShad.position.set(2.12, 0.008, 0.98);
      } else if (absT < eqShot) {
        const tu = cl((absT - tbStart) / (eqShot - tbStart));
        tbTrail.update(Math.max(0, tu - 0.042), 0.55);
        const p = tbCurve.getPoint(tu);
        tacBall.position.set(p.x, 0.165, p.z);
        tacBall.rotation.set(absT * 8, 0.4, 0);
        tacBallShad.position.set(p.x, 0.008, p.z);
      } else {
        tbTrail.update(0.95, Math.max(0, 0.45 * (1 - (absT - eqShot) / 0.45)));
        const su = cl((absT - eqShot) / (eqGoal - eqShot));
        eqTrail.update(Math.max(0, su - 0.045), 0.52);
        const p = eqCurve.getPoint(su);
        tacBall.position.copy(p);
        tacBall.rotation.set(absT * 14, 0.5, 0);
        tacBallShad.visible = false;
        if (absT >= eqGoal) bulgeNet(0.45 + 0.55 * Math.max(0, 1 - (absT - eqGoal) / 0.85));
      }
    } else if (absT < 40.45) {
      tacBall.visible = tacBallShad.visible = true;
      tacBall.position.set(0.28, 0.165, mix(1.25, 2.55, dropU));
      tacBall.rotation.set(0.4, 0.3, 0);
      tacBallShad.position.set(0.28, 0.008, mix(1.25, 2.55, dropU));
    }

    // Smooth camera: False-9 diagram -> 78' FK + diving GK -> 86' Messi assist + #8 strike + GK in goal (0:48) -> clean empty-pitch pan (0:50) -> Mourinho (0:51)
    viewPath('wem', [
      [0.00, [ 0.25, 5.95, 6.45,  0.30, 0.45,  1.15]],
      [0.33, [ 0.28, 5.55, 6.05,  0.34, 0.48,  1.20]],
      [0.41, [ 3.05, 1.66, 3.65,  3.32, 1.56, -1.45]],
      [0.57, [ 3.28, 1.68, 3.18,  3.48, 1.58, -1.45]],
      [0.63, [ 2.18, 1.80, 5.65,  2.66, 1.28, -1.15]],
      [0.76, [ 2.22, 1.76, 5.55,  2.70, 1.30, -1.15]],
      [0.83, [ 2.32, 1.74, 5.35,  2.80, 1.34, -1.25]],
      [0.89, [-2.22, 1.36, 3.45, -2.25, 1.24,  0.22]],
      [1.00, [-2.24, 1.36, 3.28, -2.25, 1.24,  0.22]]
    ], k, 42, 5.2);

    if (Math.abs(absT - shatterT) < 0.22) shake(0.042 * (1 - Math.abs(absT - shatterT) / 0.22));
    if (Math.abs(absT - fkGoal) < 0.22 || Math.abs(absT - eqGoal) < 0.22) shake(0.036);
  }

  // ==================== SCENE 5 (i === 4, 52.50 - 68.98s): 90+3 RONALDO LONG SHOT OFF CROSSBAR -> 1v1 SHOULDER DROP -> MESSI FAR-CORNER SHOT ====================
  else if (i === 4) {
    const barHitT   = 55.00; // Ronaldo's long shot slams crossbar right at 0:55 beside leaping Iker!
    const rebEndT   = 56.85; // Rebound lands cleanly at Messi's feet
    const tackT     = 59.85; // 2 Barcelona defenders slide-tackle cleanly separated from Messi + turf dust
    const dropT     = 63.65; // "One shoulder drop sends him sliding."
    const shotT     = 65.95; // Messi visible curling the low far-corner shot!
    const goalT     = 66.92; // "Three-two!" ball buries inside far corner past diving BARCA_GK by 1:07 (67.00s)!

    setWembleyLights(0.45, 0.35, 1.95, 0.95);

    goalGrp.visible = true;
    s3Grp.visible = true;
    boardGrp.visible = true;
    s5Grp.visible = true;
    tacGrp.visible = true;
    if (tacMesh) tacMesh.visible = false;

    const isFarShot = absT >= 65.85;
    boardGrp.position.set(isFarShot ? 2.96 : 2.75, 2.66, -2.95);
    boardGrp.scale.setScalar(isFarShot ? 1.08 : 1.10);
    setMatchScore({
      clock: '92:50',
      text: absT >= goalT ? 'BAR 2 - 3 RMA' : 'BAR 2 - 2 RMA',
      alert: false,
      accent: '#ffd93b'
    });

    // Phase 1 (52.50 - 56.15s, covering 0:55!): 100% FULL-FRAME RONALDO LONG-RANGE ROCKET + REAL MADRID GK IKER (#1) IN GOAL!
    let dustEmitters = [];
    if (absT < 56.15) {
      const didRocket = absT >= 53.55;
      act('wem', CR_BARCA7, {
        expr: 'angry',
        noBlush: 1,
        kick: didRocket ? 1 : 0,
        L: didRocket ? 'chest' : 'swing',
        R: didRocket ? 'open' : 'swing',
        step: didRocket ? 0 : walkS,
        tilt: didRocket ? 0.12 : -0.04,
        nod: pulse(absT, 53.65, 0.28) * 0.26,
        ld: 1
      }, 2.12, 0.68, 0.78);

      // Real Madrid Goalkeeper Iker Casillas (#1, scale 0.72 under crossbar) leaping at x=2.52 while ball hits crossbar at x=3.17 (ZERO overlap!)
      const ikerLeap = ez(cl((absT - 54.15) / 0.85)) * (1 - 0.55 * ez(cl((absT - 55.25) / 0.85)));
      act('wem', IKER, {
        expr: 'shock',
        noBlush: 1,
        L: ikerLeap > 0.1 ? 'up' : 'wide',
        R: ikerLeap > 0.1 ? 'up' : 'wide',
        ld: -1
      }, mix(2.44, 2.58, ikerLeap), -1.22, 0.72, { roll: -ikerLeap * 0.22 }, ikerLeap * 0.08);
    }
    // Phase 2 (56.20 - 65.85s, covering 0:59 & 1:04): Midfield Counter & 1v1 Shoulder Drop (+ BARCA_GK standing in background goal!)
    else if (absT < 65.85) {
      act('wem', BARCA_GK, {
        expr: 'angry', noBlush: 1, L: 'wide', R: 'wide', ld: -1
      }, 2.55, -1.24, 0.72);

      const sprintU = cl((absT - rebEndT) / (dropT - rebEndT));
      const dropU = ez(cl((absT - dropT) / 2.15));
      const mx = absT < dropT ? mix(-1.45, 0.55, sprintU) : mix(0.55, 1.35, dropU);
      const mz = absT < dropT ? mix(1.92, 1.84, sprintU) : mix(1.84, 1.48, dropU);
      const isDrop = absT >= dropT && absT < shotT;

      act('wem', MESSI, {
        expr: 'angry',
        darkEyes: isDrop ? 1 : 0,
        noBlush: 1,
        L: isDrop ? 'wide' : 'swing',
        R: isDrop ? 'chest' : 'swing',
        step: isDrop ? (absT * 0.55) % 1 : walkS,
        tilt: isDrop ? -0.26 * Math.sin(dropU * Math.PI) : 0.05,
        nod: isDrop ? 0.08 : 0.02,
        ld: 1
      }, mx, mz, 0.98);

      if (absT >= 59.65 && absT < 62.95) {
        const t1 = ez(cl((absT - tackT) / 1.15));
        const d1x = mix(-1.45, -2.35, t1), d1z = mix(2.55, 2.85, t1);
        act('wem', BARCA_DEF, {
          expr: 'shock', noBlush: 1, L: 'wide', R: 'up', ld: 1
        }, d1x, d1z, 0.86, { roll: t1 * 1.10 }, -t1 * 0.28);
        if (absT >= tackT && absT < 62.55) dustEmitters.push([d1x + 0.15, d1z]);

        const t2 = ez(cl((absT - (tackT + 0.30)) / 1.25));
        const d2x = mix(0.62, -0.35, t2), d2z = mix(0.85, 0.52, t2);
        act('wem', XAVI, {
          expr: 'shock', noBlush: 1, L: 'up', R: 'wide', ld: -1
        }, d2x, d2z, 0.88, { roll: -t2 * 1.08 }, -t2 * 0.28);
        if (absT >= tackT + 0.30 && absT < 62.85) dustEmitters.push([d2x + 0.15, d2z]);
      }

      if (absT >= 61.10) {
        const crSlide = ez(cl((absT - (dropT - 0.16)) / 1.55));
        const isSlide = absT >= dropT - 0.16;
        const rx = mix(-0.18, -0.78, crSlide), rz = mix(1.92, 2.22, crSlide);
        act('wem', CR_BARCA7, {
          expr: isSlide ? 'shock' : 'angry',
          noBlush: 1,
          L: isSlide ? 'wide' : 'swing',
          R: isSlide ? 'up' : 'swing',
          step: isSlide ? 0 : walkS,
          nod: isSlide ? 0.14 : 0.04,
          ld: -1
        }, rx, rz, 0.92, { roll: crSlide * 0.96 }, -crSlide * 0.24);
        if (isSlide && absT < 65.80) dustEmitters.push([rx + 0.18, rz]);
      }
    }
    // Phase 3 (65.85 - 68.98s, covering 1:07!): 100% FULL-FRAME MESSI SHOOTING FAR CORNER + DIVING BARCA_GK + CLEAR BALL IN NET!
    else {
      const didShoot = absT >= shotT;
      act('wem', MESSI, {
        expr: 'angry',
        darkEyes: 1,
        noBlush: 1,
        kick: didShoot ? 1 : 0,
        L: didShoot ? 'chest' : 'swing',
        R: didShoot ? 'open' : 'swing',
        step: didShoot ? 0 : walkS,
        tilt: didShoot ? -0.12 : 0.04,
        nod: pulse(absT, shotT + 0.06, 0.25) * 0.22,
        ld: 1
      }, 2.18, 0.56, 0.80);

      // Barcelona Goalkeeper (#1, scale 0.72) diving across center (x: 2.48 -> 2.74), leaving ball in far corner (x=3.89) 100% unobstructed!
      const gkDive = ez(cl((absT - (shotT + 0.08)) / 0.78));
      act('wem', BARCA_GK, {
        expr: 'shock',
        noBlush: 1,
        L: gkDive > 0.1 ? 'up' : 'wide',
        R: 'wide',
        ld: -1
      }, mix(2.48, 2.74, gkDive), -1.22, 0.72, { roll: -gkDive * 0.52 }, -gkDive * 0.14);
    }
    updateTurfDust(dustEmitters.length > 0, absT, dustEmitters);

    // Ball & tapered trail physics:
    if (absT < barHitT) {
      tacBall.visible = true;
      tacBallShad.visible = false;
      if (absT < 53.55) {
        tacBall.position.set(2.20, 0.165, 0.60);
        tacBallShad.visible = true;
        tacBallShad.position.set(2.20, 0.008, 0.60);
      } else {
        const ru = cl((absT - 53.55) / (barHitT - 53.55));
        redRocketTrail.update(Math.max(0, ru - 0.046), 0.55);
        const p = redRocketCurve.getPoint(ru);
        tacBall.position.copy(p);
        tacBall.rotation.set(0.3 + ru * 3.0, -0.4 + ru * 2.0, 0.2);
      }
    } else if (absT < rebEndT) {
      const rebU = cl((absT - barHitT) / (rebEndT - barHitT));
      const spkU = cl((absT - barHitT) / 0.44);
      barSparksGrp.visible = spkU < 1.0;
      if (barSparksGrp.visible) barSparksGrp.scale.setScalar(0.75 + spkU * 0.65);
      if (rebU < 0.34) redRocketTrail.update(0.955, 0.55 * (1 - rebU / 0.34));
      tacBall.visible = true;
      tacBall.position.set(
        mix(3.17, -1.25, rebU),
        mix(1.48, 0.17, rebU * rebU) + Math.sin(rebU * Math.PI) * 0.35,
        mix(-0.99, 2.05, rebU)
      );
      tacBall.rotation.set(absT * 14, 0.4, 0);
    } else if (absT < 65.85) {
      const sprintU = cl((absT - rebEndT) / (dropT - rebEndT));
      const dropU = ez(cl((absT - dropT) / 2.15));
      const bx = absT < dropT ? mix(-1.25, 0.72, sprintU) : mix(0.72, 1.54, dropU);
      const bz = absT < dropT ? mix(2.05, 1.96, sprintU) : mix(1.96, 1.44, dropU);
      tacBall.visible = tacBallShad.visible = true;
      tacBall.position.set(bx, 0.165, bz);
      tacBall.rotation.set(absT * (absT >= dropT ? 2.5 : 10), 0.3, 0);
      tacBallShad.position.set(bx, 0.008, bz);
    } else if (absT < shotT) {
      tacBall.visible = tacBallShad.visible = true;
      tacBall.position.set(2.36, 0.165, 0.48);
      tacBallShad.position.set(2.36, 0.008, 0.48);
    } else {
      tacBall.visible = true;
      tacBallShad.visible = false;
      const fu = cl((absT - shotT) / (goalT - shotT));
      farShotTrail.update(Math.max(0, fu - 0.045), 0.56);
      const p = farShotCurve.getPoint(fu);
      tacBall.position.copy(p);
      tacBall.rotation.set(0.35 + fu * 2.5, -0.45 + fu * 1.6, 0.15);
      if (absT >= goalT) bulgeNet(0.45 + 0.55 * Math.max(0, 1 - (absT - goalT) / 0.85));
    }

    // Smooth camera: Ronaldo long shot + leaping Iker + crossbar sparks (0:55) -> Messi clear face (0:59) -> 1v1 drop (1:04) -> Messi far-corner shot + diving GK + 3-2 (1:07)
    viewPath('wem', [
      [0.00, [ 2.34, 1.72, 5.52,  2.70, 1.36, -1.15]],
      [0.20, [ 2.38, 1.70, 5.38,  2.72, 1.38, -1.15]],
      [0.32, [-0.95, 1.68, 5.25, -0.85, 1.05,  2.00]],
      [0.44, [-0.30, 1.68, 5.15, -0.32, 1.06,  1.88]],
      [0.70, [ 0.04, 1.82, 7.05,  0.04, 1.00,  1.95]],
      [0.81, [ 0.18, 1.78, 6.85,  0.18, 0.98,  1.88]],
      [0.87, [ 2.50, 1.70, 5.45,  2.90, 1.32, -1.25]],
      [1.00, [ 2.54, 1.68, 5.28,  2.92, 1.34, -1.25]]
    ], k, 42, 5.2);

    if (Math.abs(absT - barHitT) < 0.24) shake(0.056 * (1 - Math.abs(absT - barHitT) / 0.24));
    if (Math.abs(absT - goalT) < 0.24) shake(0.042 * (1 - Math.abs(absT - goalT) / 0.24));
  }

  // ==================== SCENE 6 (i === 5, 68.98 - 82.74s): WEMBLEY ERUPTS — WHITE #10 HELD HIGH -> RONALDO KNEELS ====================
  else if (i === 5) {
    const shirtOffT = 73.85;  // Right after "No screaming." -> ready at 1:14 (74.00s)!
    const raiseT = 77.08;
    const kneelT = 78.75;  // Drops early onto his knees so at 1:20 (80.00s) kneeling pose is clearly visible!

    // Diagonal overhead Wembley floodlights ON during shirt hold, dimming smoothly as Ronaldo sinks into dark
    const darkDrop = ez(cl((absT - 79.50) / 3.00));
    setWembleyLights(mix(2.3, 0.85, darkDrop), mix(2.1, 0.65, darkDrop), mix(1.22, 0.55, darkDrop), 0, absT < 79.50);
    updateConfetti(true, absT);

    const walkU = ez(cl((absT - 68.98) / 4.45));
    const mz = mix(-0.55, 0.65, walkU);
    const isBare = absT >= shirtOffT;
    const raiseU = ez(cl((absT - shirtOffT) / 0.55));

    if (!isBare) {
      act('wem', MESSI, {
        expr: 'angry',
        darkEyes: 1,
        noBlush: 1,
        L: walkU < 0.96 ? 'swing' : 'down',
        R: walkU < 0.96 ? 'swing' : 'down',
        step: walkU < 0.96 ? walkS : 0,
        nod: 0.02,
        ld: -1
      }, -0.14, mz, 1.04, {}, 0.08);
    } else {
      act('wem', MESSI_BARE, {
        expr: 'angry',
        darkEyes: 1,
        noBlush: 1,
        L: 'holdShirt',
        R: 'holdShirt',
        nod: 0.02,
        ld: -1
      }, -0.14, 0.65, 1.04, {}, 0.14);

      heldShirt10Grp.visible = true;
      heldShirt10Grp.position.set(
        -0.14,
        mix(0.92, 0.99, raiseU) + Math.sin(absT * 2.2) * 0.005,
        0.88
      );
      heldShirt10Grp.rotation.set(mix(-0.10, -0.04, raiseU), 0.02, 0);
      heldShirt10Grp.scale.setScalar(0.92);
      shirtRimGlow.material.opacity = mix(0.32, 0.52, raiseU) + pulse(absT, raiseT, 0.35) * 0.16;
    }

    // Ronaldo (#7 Barca) shifted cleanly right (x = 1.78) -> drops clearly onto his knees above subtitles & fades into dark!
    const kneelOn = absT >= kneelT;
    const dropU = ez(cl((absT - kneelT) / 1.05));
    const fadeU = ez(cl((absT - 79.85) / 2.60));
    act('wem', CR_BARCA7, {
      expr: kneelOn ? 'sad' : 'angry',
      darkEyes: 1,
      noBlush: 1,
      kneel: kneelOn ? 1 : 0,
      L: 'down',
      R: 'down',
      nod: kneelOn ? mix(0.14, 0.46, dropU) : 0.06,
      tilt: kneelOn ? 0.04 : 0,
      ld: 1
    }, 1.78, -0.95, 0.98, { alpha: mix(0.94, 0.24, fadeU) }, kneelOn ? mix(0, -0.26, dropU) : 0);

    // Smooth camera: low-angle Messi & #10 -> pans far right at 1:18-1:21 framed slightly wider & lower so bent kneeling knees sit clearly ABOVE subtitles!
    viewPath('wem', [
      [0.00, [-0.14, 0.96, 4.05, -0.14, 1.15, -0.25]],
      [0.36, [-0.12, 0.92, 3.65, -0.12, 1.10, 0.55]],
      [0.64, [-0.14, 0.90, 3.28, -0.14, 1.08, 0.84]],
      [0.74, [1.68, 1.04, 2.85, 1.76, 0.78, -0.85]],
      [1.00, [1.78, 1.02, 2.68, 1.78, 0.68, -0.95]]
    ], k, 41, k >= 0.74 ? 4.4 : 5.2);

    if (Math.abs(absT - raiseT) < 0.18) shake(0.018);
  }

  // ==================== SCENE 7 (i === 6, 82.74 - 95.333s): DARK LOCKER ROOM — PHONE BUZZ -> COLD MESSI EYES ====================
  else if (i === 6) {
    const buzzOn = absT >= 84.24 && absT <= 85.45;
    const screenOn = absT >= 84.20;
    const glowAmt = screenOn ? (0.95 + 0.08 * Math.sin(absT * 5.0)) : 0.38;
    setPhoneGlow(true, glowAmt);

    const vibX = buzzOn ? Math.sin(absT * 82) * 0.0055 : 0;
    const vibZ = buzzOn ? Math.cos(absT * 96) * 0.0038 : 0;
    const vibR = buzzOn ? Math.sin(absT * 68) * 0.032 : 0;
    phoneGrp.position.set(3.26 + vibX, 0.464, -0.18 + vibZ);
    phoneGrp.rotation.y = 0.24 + vibR;

    // Messi sits ON the front edge of Bench 2 (z = +0.08 > bench front -0.02) so the bench is 100% BEHIND/UNDER him (ZERO bar cutting across Messi!)
    act('lock', MESSI, {
      sit: 1,
      expr: 'angry',
      darkEyes: 1,
      noBlush: 1,
      blueUnderGlow: 1,
      L: 'lean',
      R: 'down',
      nod: 0.14,
      tilt: -0.02,
      ld: -1
    }, 3.92, 0.08, 1.04, { freeze: true }, 0.02);

    // Phone closeup finishes by k=0.33 (t=86.9s), then centers squarely on Messi's blue-lit face (z = +0.08) with ZERO bench overlap!
    viewPath('lock', [
      [0.00, [3.18, 0.98, 0.40, 3.26, 0.45, -0.18]],
      [0.24, [3.20, 0.92, 0.32, 3.26, 0.45, -0.18]],
      [0.33, [3.20, 0.90, 0.29, 3.26, 0.45, -0.18]],
      [0.39, [3.84, 1.24, 2.78, 3.92, 1.12,  0.08]],
      [0.74, [3.88, 1.24, 2.34, 3.92, 1.16,  0.08]],
      [1.00, [3.90, 1.23, 2.12, 3.92, 1.18,  0.08]]
    ], k, 40, k < 0.36 ? 4.2 : 5.4);

    if (buzzOn) shake(0.006);
  }

  // ==================== SCENE 8 (i === 7, 95.333 - 97.833s): SILENT BLACK END CARD (DRAWN IN SHOT.MJS) ====================
  else {
    view('lock', [3.9, 1.2, 1.5, 3.9, 1.2, -0.2], [3.9, 1.2, 1.5, 3.9, 1.2, -0.2], 0, 40, 0, undefined, '_end_black');
  }
}

boot(FR, state, { smoothHalfWin: 4, flashScenes: [] });
