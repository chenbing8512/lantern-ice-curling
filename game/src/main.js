// Lantern Ice Curling Club — match logic, stone physics, AI skip, input.
// 4 ends, 6 stones per team per end, hammer throws last, closest scores.
(function () {
  const canvas = document.getElementById('rink');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '1962', 10) || 1962;
  const rng = LIC.makeRng(seed);
  const shotMode = params.get('shot') || '';

  // Delivery power (%) -> release speed (px/s). A draw to the button is ~56%.
  LIC.powerToSpeed = function (power) { return 90 + LIC.clamp(power, 0, 100) * 4.1; };

  let stoneSeq = 0;
  const g = {
    screen: 'title', paused: false, difficulty: 1,
    end: 1, hammer: 0, turn: 0, phase: 'aim',
    stones: [], thrown: [0, 0],
    scores: [Array(LIC.ENDS).fill(null), Array(LIC.ENDS).fill(null)],
    totals: [0, 0],
    aimAngle: 0, power: 0, chargeDir: 1, spinSel: 1,
    movingStone: null, aiPlan: null, phaseTimer: 0,
    message: 'Welcome to Sheet 4 under the lanterns.',
    ticker: LIC.TIPS[0], clock: 45, sweepIntensity: 0,
    particles: [], trail: [], confetti: [], banner: null,
    mouse: { x: -99, y: -99 }, buttons: [], time: 0,
    shotMode, keys: {}, pointerDown: false, lastMouse: null, sweepSoundAt: 0
  };
  window.__LIC_GAME__ = g;

  function gauss() { return (rng() + rng() + rng() - 1.5) / 1.5; } // ~[-1,1]
  function aliveStones() { return g.stones.filter(s => !s.dead); }
  function inHouse(s) { return LIC.dist(s.x, s.y, LIC.HOUSE.x, LIC.HOUSE.y) < LIC.HOUSE.r + LIC.STONE_R; }
  function bestStone(team) {
    let best = null, bd = 1e9;
    for (const s of aliveStones()) {
      if (team !== undefined && s.team !== team) continue;
      const d = LIC.dist(s.x, s.y, LIC.HOUSE.x, LIC.HOUSE.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best && bd < LIC.HOUSE.r + LIC.STONE_R ? { stone: best, d: bd } : null;
  }
  function setMessage(msg) {
    g.message = msg;
    g.ticker = '💡 ' + LIC.TIPS[(rng() * LIC.TIPS.length) | 0];
  }
  function showBanner(title, sub, seconds) {
    g.banner = { title, sub, until: g.time + (seconds || 2.4) };
  }

  // ---------- match flow ----------
  function startMatch() {
    g.scores = [Array(LIC.ENDS).fill(null), Array(LIC.ENDS).fill(null)];
    g.totals = [0, 0]; g.end = 1; g.hammer = 0;
    g.screen = 'play'; g.paused = false;
    startEnd();
    showBanner('END 1', 'You hold the hammer 🔨 — last stone is yours', 2.4);
  }
  function startEnd() {
    g.stones = []; g.thrown = [0, 0]; g.movingStone = null; g.aiPlan = null;
    g.trail = []; g.particles = []; g.sweepIntensity = 0;
    setupThrow();
  }
  function setupThrow() {
    const delivered = g.thrown[0] + g.thrown[1];
    if (delivered >= LIC.STONES_PER_END * 2) { scoreEnd(); return; }
    g.turn = delivered % 2 === 0 ? 1 - g.hammer : g.hammer;
    g.clock = 45; g.power = 0; g.chargeDir = 1; g.sweepIntensity = 0;
    if (g.turn === 1) {
      g.phase = 'ai-aim'; g.phaseTimer = 1.5;
      g.aiPlan = planAiShot();
      setMessage(LIC.DIFFICULTY[g.difficulty].skip + ' is reading the ice…');
    } else {
      g.phase = 'aim';
      g.aimAngle = Math.atan2(LIC.HOUSE.y - LIC.HACK.y, LIC.HOUSE.x - LIC.HACK.x) - g.spinSel * 0.03;
      const left = LIC.STONES_PER_END - g.thrown[0];
      setMessage(left === 1 && g.hammer === 0 ? 'Hammer stone! Make it count.' :
        'Your throw — aim with the mouse, hold to charge.');
    }
  }
  function scoreEnd() {
    const b0 = bestStone(0), b1 = bestStone(1);
    let scored = [0, 0], note;
    if (!b0 && !b1) {
      note = 'Blank end — nobody home. Hammer stays put.';
    } else {
      const winner = b1 && (!b0 || b1.d < b0.d) ? 1 : 0;
      const rivalBest = winner === 0 ? (b1 ? b1.d : 1e9) : (b0 ? b0.d : 1e9);
      let count = 0;
      for (const s of aliveStones()) {
        if (s.team === winner && inHouse(s) &&
            LIC.dist(s.x, s.y, LIC.HOUSE.x, LIC.HOUSE.y) < rivalBest) count++;
      }
      scored[winner] = count;
      note = LIC.TEAMS[winner].short + ' scores ' + count + (count === 1 ? ' point' : ' points') + '!';
      g.hammer = 1 - winner;
    }
    g.scores[0][g.end - 1] = scored[0];
    g.scores[1][g.end - 1] = scored[1];
    g.totals[0] += scored[0]; g.totals[1] += scored[1];
    g.phase = 'banner'; g.phaseTimer = 2.8;
    showBanner('END ' + g.end + ' — ' + (scored[0] === scored[1] ? 'BLANK' : LIC.TEAMS[scored[0] > scored[1] ? 0 : 1].short + ' +' + Math.max(scored[0], scored[1])),
      note + '  ·  Score ' + g.totals[0] + '–' + g.totals[1], 2.8);
    setMessage(note);
    if (scored[0] > scored[1]) LIC.Audio.score();
  }
  function finishMatch() {
    g.screen = 'win'; g.phase = 'over';
    g.confetti = [];
    const colors = ['#2dd4bf', '#fbbf24', '#ff7a59', '#93c5fd', '#f9a8d4', '#ffffff'];
    for (let i = 0; i < 170; i++) {
      g.confetti.push({ x: rng() * LIC.W, y: rng() * LIC.H * 0.85, rot: rng() * 6.28,
        vy: 26 + rng() * 60, vx: -18 + rng() * 36, color: colors[(rng() * colors.length) | 0] });
    }
    LIC.Audio.cheer();
  }

  // ---------- throwing & physics ----------
  function throwStone(team, angle, power, spin) {
    const speed = LIC.powerToSpeed(power);
    const st = {
      id: ++stoneSeq, team, x: LIC.HACK.x, y: LIC.HACK.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      spin, rot: rng() * 6.28, dead: false, touched: false, deliveredBy: team
    };
    g.stones.push(st); g.thrown[team]++;
    g.movingStone = st; g.phase = 'slide'; g.power = 0; g.sweepIntensity = 0;
    LIC.Audio.release(); LIC.Audio.startRumble();
    setMessage(team === 0 ? 'Away she goes — sweep to stretch it!' :
      LIC.DIFFICULTY[g.difficulty].skip + ' delivers…');
    return st;
  }
  function stepPhysics(dt) {
    const sub = 4, h = dt / sub;
    for (let k = 0; k < sub; k++) {
      for (const s of g.stones) {
        if (s.dead) continue;
        const sp = Math.hypot(s.vx, s.vy);
        if (sp < 0.5) { s.vx = 0; s.vy = 0; continue; }
        const sweeping = s === g.movingStone && g.sweepIntensity > 0.12;
        const friction = sweeping
          ? LIC.FRICTION - (LIC.FRICTION - LIC.SWEPT_FRICTION) * g.sweepIntensity
          : LIC.FRICTION;
        const curl = s.spin * 15 * (1 - Math.min(1, sp / 560)) * (sweeping ? 1 - 0.72 * g.sweepIntensity : 1);
        s.vx += (-s.vy / sp) * curl * h;
        s.vy += (s.vx / sp) * curl * h;
        const ns = Math.max(0, sp - friction * h);
        s.vx *= ns / sp; s.vy *= ns / sp;
        s.x += s.vx * h; s.y += s.vy * h;
        s.rot += s.spin * h * (0.35 + sp / 260);
        // out of bounds: side boards, back line, or back through the near end
        if (s.y < LIC.SHEET.y + 6 || s.y > LIC.SHEET.y + LIC.SHEET.h - 6 ||
            s.x - LIC.STONE_R > LIC.BACK_LINE || s.x < LIC.SHEET.x - 10) {
          s.dead = true; s.vx = 0; s.vy = 0;
          spawnSpray(s.x, s.y, 14, '#bae6fd');
          if (s === g.movingStone) setMessage('Out of play — that stone is gone.');
        }
      }
      // stone-on-stone: equal-mass elastic collision with a granite clack
      const alive = aliveStones();
      for (let i = 0; i < alive.length; i++) {
        for (let j = i + 1; j < alive.length; j++) {
          const a = alive[i], b = alive[j];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = LIC.STONE_R * 2;
          if (d === 0 || d >= min) continue;
          const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rvn < 0) {
            const impulse = -rvn * 0.96; // restitution folded in
            a.vx -= impulse * nx; a.vy -= impulse * ny;
            b.vx += impulse * nx; b.vy += impulse * ny;
            a.touched = b.touched = true;
            if (a === g.movingStone || b === g.movingStone) g.movingStone.touched = true;
            LIC.Audio.clack(Math.abs(rvn) > 170);
            spawnSpray((a.x + b.x) / 2, (a.y + b.y) / 2, 10, '#e0f2fe');
            if (Math.abs(rvn) > 170) setMessage('💥 Granite on granite — big takeout energy!');
          }
        }
      }
    }
    // brush trail + ice spray while sweeping
    const st = g.movingStone;
    if (st && !st.dead && Math.hypot(st.vx, st.vy) > 30) {
      if (g.sweepIntensity > 0.12) {
        g.trail.push({ x: st.x + 26, y: st.y, ang: Math.atan2(st.vy, st.vx), life: 1 });
        if (rng() < 0.75) spawnSpray(st.x + 30, st.y + (rng() - 0.5) * 44, 2, '#ffffff');
        if (g.time - g.sweepSoundAt > 0.22) { LIC.Audio.sweep(); g.sweepSoundAt = g.time; }
      }
    }
    if (g.trail.length > 90) g.trail.splice(0, g.trail.length - 90);
  }
  function spawnSpray(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      g.particles.push({ x, y, vx: (rng() - 0.5) * 130, vy: (rng() - 0.5) * 130 - 22,
        r: 1.4 + rng() * 2.6, life: 0.55 + rng() * 0.5, color });
    }
    if (g.particles.length > 420) g.particles.splice(0, g.particles.length - 420);
  }
  function settleThrow() {
    LIC.Audio.stopRumble();
    const st = g.movingStone;
    if (st && !st.dead && !st.touched && st.x < LIC.HOG_FAR) {
      st.dead = true;
      setMessage('Hogged! Short of the hog line — stone removed.');
      spawnSpray(st.x, st.y, 16, '#fca5a5');
    } else if (st && !st.dead) {
      const shot = bestStone();
      if (shot && shot.stone === st) setMessage('🎯 Shot rock! Closest to the button.');
      else if (inHouse(st)) setMessage('In the house — counting position, for now.');
      else if (st.x > LIC.HOG_FAR && st.x < LIC.HOUSE.x - LIC.HOUSE.r) setMessage('A guard sits in front of the house.');
    }
    g.movingStone = null; g.sweepIntensity = 0;
    setupThrow();
  }

  // ---------- AI skip ----------
  function planAiShot() {
    const diff = LIC.DIFFICULTY[g.difficulty];
    const myBest = bestStone(1), foeBest = bestStone(0);
    const stonesLeft = LIC.STONES_PER_END - g.thrown[1];
    let target, arrival = 0, kind = 'draw';
    if (foeBest && (!myBest || foeBest.d < myBest.d) && rng() < diff.takeoutBias + (stonesLeft === 1 ? 0.25 : 0)) {
      target = { x: foeBest.stone.x, y: foeBest.stone.y };
      arrival = 205; kind = 'takeout';
    } else if (myBest && (!foeBest || myBest.d < foeBest.d) && rng() < diff.guardBias && stonesLeft > 1) {
      target = { x: 842, y: LIC.clamp(myBest.stone.y + gauss() * 14, 268, 532) };
      kind = 'guard';
    } else if (foeBest && rng() < 0.4) {
      // freeze onto the shot rock, nudging toward the button
      target = { x: foeBest.stone.x - 34, y: foeBest.stone.y + (LIC.HOUSE.y - foeBest.stone.y) * 0.22 };
      kind = 'freeze';
    } else {
      const spread = myBest ? 62 : 30;
      target = { x: LIC.HOUSE.x + gauss() * spread, y: LIC.HOUSE.y + gauss() * spread };
      kind = 'draw';
    }
    const spin = target.y <= LIC.HOUSE.y ? -1 : 1;
    const dist = LIC.dist(LIC.HACK.x, LIC.HACK.y, target.x, target.y);
    const speed = Math.sqrt(arrival * arrival + 2 * LIC.FRICTION * dist);
    let power = LIC.clamp((speed - 90) / 4.1, 18, 98);
    power *= 1 + gauss() * diff.powerErr;
    let angle = Math.atan2(target.y - LIC.HACK.y, target.x - LIC.HACK.x);
    angle -= spin * 0.034; // aim wide, let the curl bring it back
    angle += gauss() * diff.aimErr;
    return { from: LIC.HACK, angle, power: LIC.clamp(power, 10, 100), spin, kind, target };
  }

  // ---------- staged screenshot scenes ----------
  function placeStone(team, x, y, rot) {
    const st = { id: ++stoneSeq, team, x, y, vx: 0, vy: 0, spin: team ? -1 : 1, rot: rot || rng() * 6.28, dead: false, touched: true };
    g.stones.push(st); return st;
  }
  function houseCluster() {
    placeStone(1, 1006, 382, 0.6); placeStone(0, 1048, 424, 2.1); // coral sits shot
    placeStone(0, 1072, 352, 4.0); placeStone(1, 972, 452, 1.2);
    placeStone(0, 1108, 442, 5.3); placeStone(1, 1018, 310, 3.3);
    placeStone(0, 842, 330, 0.2);  // teal guard
    placeStone(1, 856, 500, 2.8);  // coral guard
  }
  function stage(mode) {
    g.screen = 'play'; g.end = 2; g.hammer = 0; g.turn = 0;
    g.scores = [[2, null, null, null], [0, null, null, null]];
    g.totals = [2, 0]; g.thrown = [3, 3];
    setMessage('Welcome to Sheet 4 under the lanterns.');
    if (mode === 'cover') {
      houseCluster();
      g.screen = 'title'; g.phase = 'aim'; g.power = 0;
      g.message = 'Four ends. One cup. Mind the hog line.';
    } else if (mode === 'play') {
      g.end = 3; g.scores = [[2, 0, null, null], [0, 1, null, null]]; g.totals = [2, 1];
      g.thrown = [4, 5]; g.turn = 0; g.phase = 'aim'; g.power = 62; g.spinSel = 1;
      houseCluster(); placeStone(1, 932, 292, 1.7); placeStone(0, 1096, 300, 2.4);
      g.aimAngle = Math.atan2(378 - LIC.HACK.y, 1012 - LIC.HACK.x);
      g.message = 'Take out the shot rock — hold & release!';
      g.ticker = '💡 Coral sits shot (gold ring). The dotted line finds her stone.';
      g.clock = 38;
    } else if (mode === 'sweep') {
      houseCluster();
      g.phase = 'slide'; g.thrown = [4, 4]; g.turn = 0; g.sweepIntensity = 0.94;
      const st = placeStone(0, 648, 352, 1.1);
      st.vx = 296; st.vy = 26; st.spin = 1; g.movingStone = st;
      for (let i = 0; i < 26; i++) {
        g.trail.push({ x: 648 - i * 13, y: 352 - i * 1.15 + Math.sin(i * 0.8) * 7, ang: 0.09, life: 1 - i / 30 });
      }
      for (let i = 0; i < 60; i++) {
        g.particles.push({ x: 620 + rng() * 110, y: 312 + rng() * 84, vx: 0, vy: 0,
          r: 1.4 + rng() * 2.8, life: 0.5 + rng() * 0.5, color: '#ffffff' });
      }
      g.message = 'SWEEP! Hard! Hard! Stretch it to the button!';
      g.ticker = '💡 Sweeping cuts friction and straightens the curl.';
      g.clock = 41;
    } else if (mode === 'win') {
      houseCluster();
      g.end = 4; g.scores = [[2, 0, 3, 1], [0, 2, 0, 2]]; g.totals = [6, 4];
      g.thrown = [6, 6]; g.phase = 'over'; g.screen = 'win';
      const colors = ['#2dd4bf', '#fbbf24', '#ff7a59', '#93c5fd', '#f9a8d4', '#ffffff'];
      for (let i = 0; i < 170; i++) {
        g.confetti.push({ x: rng() * LIC.W, y: rng() * LIC.H * 0.9, rot: rng() * 6.28,
          vy: 0, vx: 0, color: colors[(rng() * colors.length) | 0] });
      }
      g.message = 'Final: Lantern Teal 6 — 4 Ember Coral.';
    }
  }

  // ---------- input ----------
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    const cx = (ev.touches ? ev.touches[0].clientX : ev.clientX);
    const cy = (ev.touches ? ev.touches[0].clientY : ev.clientY);
    return { x: (cx - rect.left) * LIC.W / rect.width, y: (cy - rect.top) * LIC.H / rect.height };
  }
  function hitButton(p) {
    for (let i = g.buttons.length - 1; i >= 0; i--) {
      const b = g.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.id;
    }
    return null;
  }
  function pressButton(id) {
    LIC.Audio.unlock(); LIC.Audio.button();
    if (id === 'play' || id === 'again') startMatch();
    else if (id === 'how') g.screen = 'how';
    else if (id === 'back') g.screen = 'title';
    else if (id === 'pause') { if (g.screen === 'play') g.paused = !g.paused; }
    else if (id === 'resume') g.paused = false;
    else if (id === 'mute') LIC.Audio.toggleMute();
    else if (id.indexOf('diff') === 0) g.difficulty = parseInt(id.slice(4), 10);
    else if (id.indexOf('spin') === 0) g.spinSel = parseInt(id.slice(4), 10);
  }
  canvas.addEventListener('pointermove', (ev) => {
    const p = toGame(ev);
    if (g.lastMouse && g.phase === 'slide' && g.pointerDown) {
      const scrub = LIC.dist(p.x, p.y, g.lastMouse.x, g.lastMouse.y);
      g.sweepIntensity = LIC.clamp(g.sweepIntensity + scrub / 260, 0, 1);
    }
    g.lastMouse = p; g.mouse = p;
    if (g.screen === 'play' && (g.phase === 'aim' || g.phase === 'charge') && !g.paused) {
      const ang = Math.atan2(p.y - LIC.HACK.y, p.x - LIC.HACK.x);
      if (p.x > LIC.HACK.x + 40) g.aimAngle = LIC.clamp(ang, -0.42, 0.42);
    }
  });
  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); LIC.Audio.unlock();
    const p = toGame(ev); g.mouse = p; g.pointerDown = true;
    const id = hitButton(p);
    if (id) { pressButton(id); return; }
    if (g.screen === 'play' && !g.paused && g.phase === 'aim' && g.turn === 0) {
      g.phase = 'charge'; g.power = 0; g.chargeDir = 1;
    }
  });
  window.addEventListener('pointerup', () => {
    g.pointerDown = false;
    if (g.screen === 'play' && !g.paused && g.phase === 'charge') {
      throwStone(0, g.aimAngle, Math.max(g.power, 12), g.spinSel);
    }
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
    if (g.keys[k]) return; g.keys[k] = true;
    LIC.Audio.unlock();
    if (k === 'm') LIC.Audio.toggleMute();
    if (k === 'p' || k === 'escape') { if (g.screen === 'play') g.paused = !g.paused; }
    if (k === 'r' && g.screen !== 'title') startMatch();
    if (g.screen === 'title' && ['1', '2', '3'].includes(k)) g.difficulty = parseInt(k, 10) - 1;
    if (g.screen === 'title' && (k === 'enter' || k === ' ')) startMatch();
    if (g.screen === 'win' && (k === 'enter' || k === ' ')) startMatch();
    if (k === 'q') g.spinSel = -1;
    if (k === 'e') g.spinSel = 1;
    if (k === 'w') g.spinSel = 0;
    if (k === ' ' && g.screen === 'play' && !g.paused && g.phase === 'aim' && g.turn === 0) {
      g.phase = 'charge'; g.power = 0; g.chargeDir = 1;
    }
  });
  window.addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase(); g.keys[k] = false;
    if (k === ' ' && g.screen === 'play' && !g.paused && g.phase === 'charge') {
      throwStone(0, g.aimAngle, Math.max(g.power, 12), g.spinSel);
    }
  });

  // ---------- main loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!g.paused) {
      g.time += dt;
      // particles & trail fade (frozen in staged shots so renders are stable)
      if (!shotMode) {
        for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt * 1.4; }
        g.particles = g.particles.filter(p => p.life > 0);
        for (const t of g.trail) t.life -= dt * 0.55;
        g.trail = g.trail.filter(t => t.life > 0.03);
        for (const c of g.confetti) {
          c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 2.4;
          if (c.y > LIC.H + 12) { c.y = -12; c.x = rng() * LIC.W; }
        }
      }
      if (g.screen === 'play' && !shotMode) {
        if (g.phase === 'aim' || g.phase === 'charge' || g.phase === 'ai-aim') {
          g.clock = Math.max(0, g.clock - dt);
        }
        if (g.keys['arrowleft']) g.aimAngle = LIC.clamp(g.aimAngle - dt * 0.35, -0.42, 0.42);
        if (g.keys['arrowright']) g.aimAngle = LIC.clamp(g.aimAngle + dt * 0.35, -0.42, 0.42);
        if (g.phase === 'charge') {
          g.power += g.chargeDir * dt * 62;
          if (g.power >= 100) { g.power = 100; g.chargeDir = -1; }
          if (g.power <= 0) { g.power = 0; g.chargeDir = 1; }
        }
        if (g.phase === 'ai-aim') {
          g.phaseTimer -= dt;
          if (g.phaseTimer <= 0 && g.aiPlan) {
            const plan = g.aiPlan; g.aiPlan = null;
            throwStone(1, plan.angle, plan.power, plan.spin);
            if (plan.kind === 'takeout') setMessage('💥 ' + LIC.DIFFICULTY[g.difficulty].skip + ' calls the takeout!');
            else if (plan.kind === 'guard') setMessage('Coral lays a guard in front of the house.');
          }
        }
        if (g.phase === 'slide') {
          const playerStone = g.movingStone && g.movingStone.team === 0;
          const sweepingInput = (g.keys[' '] || g.pointerDown);
          if (playerStone && sweepingInput) {
            g.sweepIntensity = LIC.clamp(g.sweepIntensity + dt * 2.6, 0, 1);
          } else if (!playerStone && g.movingStone) {
            // coral sweepers work their own stone when it looks light
            const st = g.movingStone, sp = Math.hypot(st.vx, st.vy);
            const reach = st.x + (sp * sp) / (2 * LIC.FRICTION);
            g.sweepIntensity = LIC.clamp(g.sweepIntensity + dt * (reach < LIC.HOUSE.x && st.x > 520 ? 2.2 : -2.2), 0, 0.85);
          } else {
            g.sweepIntensity = LIC.clamp(g.sweepIntensity - dt * 1.7, 0, 1);
          }
          stepPhysics(dt);
          const anyMoving = aliveStones().some(s => Math.hypot(s.vx, s.vy) > 7);
          if (!anyMoving) {
            for (const s of g.stones) { s.vx = 0; s.vy = 0; }
            settleThrow();
          }
        }
        if (g.phase === 'banner') {
          g.phaseTimer -= dt;
          if (g.phaseTimer <= 0) {
            if (g.end >= LIC.ENDS) finishMatch();
            else {
              g.end++;
              showBanner('END ' + g.end, LIC.TEAMS[g.hammer].short + ' holds the hammer 🔨', 2.2);
              startEnd();
            }
          }
        }
      }
    }
    LIC.Render.draw(ctx, g);
    requestAnimationFrame(frame);
  }

  if (shotMode) stage(shotMode);
  else {
    // a lived-in sheet behind the title screen
    g.scores = [[2, null, null, null], [0, null, null, null]];
    g.totals = [2, 0]; g.end = 2; g.thrown = [3, 3];
    houseCluster();
  }
  LIC.Render.draw(ctx, g);
  requestAnimationFrame(frame);
})();
