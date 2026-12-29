// Lantern Ice Curling Club — all drawing. One canvas, painted fresh each frame:
// arena crowd, sponsor boards, pebbled ice, granite stones, sweepers, HUD.
window.LIC = window.LIC || {};
LIC.Render = (function () {
  const W = LIC.W, H = LIC.H, S = LIC.SHEET, HOUSE = LIC.HOUSE;
  const FONT = '"Avenir Next","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';
  const decorRng = LIC.makeRng(20261229);
  const pebbles = [], skateMarks = [], crowd = [], frost = [];
  for (let i = 0; i < 1500; i++) pebbles.push({ x: S.x + decorRng() * S.w, y: S.y + decorRng() * S.h, r: 0.7 + decorRng() * 1.7, a: 0.05 + decorRng() * 0.16 });
  for (let i = 0; i < 46; i++) skateMarks.push({ x: S.x + decorRng() * S.w, y: S.y + decorRng() * S.h, r: 40 + decorRng() * 150, a0: decorRng() * 6.28, a1: 0.4 + decorRng() * 0.9 });
  for (let i = 0; i < 26; i++) frost.push({ x: S.x + decorRng() * S.w, y: S.y + decorRng() * S.h, r: 36 + decorRng() * 110 });
  const coatColors = ['#274b73', '#7c3f58', '#2f6f6a', '#8a6d3b', '#4a4e8f', '#94502e', '#31597f', '#6b3a6e', '#3d7a4a', '#a34a4a'];
  for (let row = 0; row < 3; row++) {
    for (let x = 18; x < W - 10; x += 26) {
      crowd.push({ x: x + decorRng() * 10, y: 16 + row * 24 + decorRng() * 6, r: 7 + decorRng() * 3,
        coat: coatColors[(decorRng() * coatColors.length) | 0], skin: ['#f2c9a0', '#d9a06b', '#a9713f', '#f7dcc0'][(decorRng() * 4) | 0], phase: decorRng() * 6.28 });
      // side stands: heads peeking in at both ends of the sheet
      crowd.push({ x: 14 + row * 4, y: 210 + (x % 380) + decorRng() * 6, r: 6 + decorRng() * 2.5,
        coat: coatColors[(decorRng() * coatColors.length) | 0], skin: ['#f2c9a0', '#d9a06b', '#a9713f', '#f7dcc0'][(decorRng() * 4) | 0], phase: decorRng() * 6.28 });
      crowd.push({ x: W - 14 - row * 4, y: 210 + ((x + 190) % 380) + decorRng() * 6, r: 6 + decorRng() * 2.5,
        coat: coatColors[(decorRng() * coatColors.length) | 0], skin: ['#f2c9a0', '#d9a06b', '#a9713f', '#f7dcc0'][(decorRng() * 4) | 0], phase: decorRng() * 6.28 });
    }
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function panel(ctx, x, y, w, h, fill) {
    ctx.save();
    ctx.shadowColor = 'rgba(2,10,24,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
    rr(ctx, x, y, w, h, 16); ctx.fillStyle = fill || 'rgba(8,28,52,0.88)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(165,216,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.fillStyle = color; ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
  }
  function button(ctx, g, id, x, y, w, h, label, opts) {
    opts = opts || {};
    const hover = g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
    ctx.save();
    ctx.shadowColor = 'rgba(2,10,24,0.5)'; ctx.shadowBlur = hover ? 16 : 8; ctx.shadowOffsetY = 3;
    rr(ctx, x, y, w, h, h / 2);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (opts.primary) { grad.addColorStop(0, '#2dd4bf'); grad.addColorStop(1, '#0d9488'); }
    else if (opts.active) { grad.addColorStop(0, '#fbbf24'); grad.addColorStop(1, '#d97706'); }
    else { grad.addColorStop(0, hover ? '#2b537d' : '#1d3f63'); grad.addColorStop(1, '#122c49'); }
    ctx.fillStyle = grad; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.active ? '#3a2403' : '#ffffff', 'center', 800);
    ctx.restore();
    g.buttons.push({ id, x, y, w, h });
  }

  function drawArena(ctx, g) {
    const bg = ctx.createRadialGradient(W / 2, 330, 120, W / 2, 420, 950);
    bg.addColorStop(0, '#26507e'); bg.addColorStop(0.55, '#122f52'); bg.addColorStop(1, '#07182e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // arena light glow
    for (const lx of [210, 640, 1070]) {
      const glow = ctx.createRadialGradient(lx, 96, 8, lx, 96, 330);
      glow.addColorStop(0, 'rgba(255,236,180,0.34)'); glow.addColorStop(1, 'rgba(255,236,180,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, 96, 330, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(lx, 92, 7, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,176,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 60); ctx.lineTo(lx, 86); ctx.stroke();
    }
    // crowd silhouettes with bobbing heads, top and bottom stands
    for (const p of crowd) {
      const bob = Math.sin(g.time * 2.1 + p.phase) * 1.6;
      ctx.fillStyle = p.coat; rr(ctx, p.x - p.r, p.y + p.r * 0.55 + bob, p.r * 2, p.r * 1.5, p.r * 0.7); ctx.fill();
      ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(p.x, p.y + bob, p.r * 0.72, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(10,20,38,0.55)'; ctx.beginPath(); ctx.arc(p.x, p.y - p.r * 0.28 + bob, p.r * 0.72, Math.PI, 6.29); ctx.fill();
    }
  }

  // Hanging lanterns — the club's namesake, strung over the sponsor boards.
  function drawLanterns(ctx) {
    for (let i = 0; i < 9; i++) {
      const x = 96 + i * 136, y = 129 + Math.sin(i * 1.7) * 4;
      ctx.strokeStyle = 'rgba(220,235,255,0.4)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, 104); ctx.lineTo(x, y - 12); ctx.stroke();
      const lg = ctx.createRadialGradient(x, y, 2, x, y, 36);
      lg.addColorStop(0, 'rgba(255,196,86,0.8)'); lg.addColorStop(0.35, 'rgba(255,170,60,0.32)'); lg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, 36, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffb347'; rr(ctx, x - 8, y - 12, 16, 24, 7); ctx.fill();
      ctx.fillStyle = '#ffe3ae'; rr(ctx, x - 4.5, y - 8, 9, 16, 5); ctx.fill();
      ctx.fillStyle = '#8a5a1d'; ctx.fillRect(x - 6, y - 15, 12, 4); ctx.fillRect(x - 6, y + 11, 12, 4);
    }
  }

  function drawBoards(ctx) {
    const bw = S.w / 3;
    for (let side = 0; side < 2; side++) {
      const y = side === 0 ? S.y - 34 : S.y + S.h + 4;
      for (let i = 0; i < 3; i++) {
        const x = S.x + i * bw, label = LIC.BANNERS[(i + side * 3) % LIC.BANNERS.length];
        const grad = ctx.createLinearGradient(x, y, x, y + 30);
        const hues = [['#0e7490', '#155e75'], ['#9a3412', '#7c2d12'], ['#365314', '#3f6212'], ['#6d28d9', '#5b21b6'], ['#be185d', '#9d174d'], ['#a16207', '#854d0e']];
        const pair = hues[(i + side * 3) % hues.length];
        grad.addColorStop(0, pair[0]); grad.addColorStop(1, pair[1]);
        ctx.fillStyle = grad; rr(ctx, x + 3, y, bw - 6, 30, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
        text(ctx, '✦ ' + label + ' ✦', x + bw / 2, y + 16, 17, 'rgba(255,255,255,0.94)', 'center', 800);
      }
    }
    // end boards
    ctx.fillStyle = '#123a63'; rr(ctx, S.x - 26, S.y, 20, S.h, 8); ctx.fill();
    rr(ctx, S.x + S.w + 6, S.y, 20, S.h, 8); ctx.fill();
    ctx.save(); ctx.translate(S.x - 16, S.y + S.h / 2); ctx.rotate(-Math.PI / 2);
    text(ctx, 'LANTERN ICE', 0, 0, 15, '#bfe3ff', 'center', 800); ctx.restore();
    ctx.save(); ctx.translate(S.x + S.w + 16, S.y + S.h / 2); ctx.rotate(Math.PI / 2);
    text(ctx, 'EST. 1962 · SHEET 4', 0, 0, 15, '#bfe3ff', 'center', 800); ctx.restore();
  }

  function ring(ctx, x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,90,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function drawHouse(ctx, hx, hy, r, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip();
    ring(ctx, hx, hy, r, '#2563eb');
    ring(ctx, hx, hy, r * 0.72, '#f4f9ff');
    ring(ctx, hx, hy, r * 0.46, '#dc2626');
    ring(ctx, hx, hy, r * 0.20, '#ffffff');
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(hx, hy, Math.max(5, r * 0.055), 0, 6.29); ctx.fill();
    // painted sheen across the rings
    const sheen = ctx.createLinearGradient(hx - r, hy - r, hx + r, hy + r);
    sheen.addColorStop(0, 'rgba(255,255,255,0.20)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(20,50,90,0.13)');
    ctx.fillStyle = sheen; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  function drawIce(ctx) {
    ctx.save();
    ctx.shadowColor = 'rgba(2,10,24,0.6)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    rr(ctx, S.x, S.y, S.w, S.h, 18);
    const ice = ctx.createLinearGradient(S.x, S.y, S.x + S.w, S.y + S.h);
    ice.addColorStop(0, '#dceefb'); ice.addColorStop(0.35, '#cfe7f8');
    ice.addColorStop(0.65, '#e6f3fd'); ice.addColorStop(1, '#c9e2f5');
    ctx.fillStyle = ice; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, S.x, S.y, S.w, S.h, 18); ctx.clip();
    // frost patches + sheen bands
    for (const f of frost) {
      const fg = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.r);
      fg.addColorStop(0, 'rgba(255,255,255,0.20)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = -2; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(S.x + i * 230, S.y + S.h); ctx.lineTo(S.x + i * 230 + 340, S.y);
      ctx.lineTo(S.x + i * 230 + 450, S.y); ctx.lineTo(S.x + i * 230 + 110, S.y + S.h);
      ctx.closePath(); ctx.fill();
    }
    // centre-ice club emblem, frozen under the pebble
    ctx.save(); ctx.translate(568, HOUSE.y);
    ctx.strokeStyle = 'rgba(37,99,235,0.20)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 104, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(13,148,136,0.20)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(245,158,11,0.30)'; rr(ctx, -17, -34, 34, 52, 15); ctx.fill();
    ctx.fillStyle = 'rgba(255,227,174,0.45)'; rr(ctx, -9, -25, 18, 34, 9); ctx.fill();
    ctx.fillStyle = 'rgba(138,90,29,0.4)'; ctx.fillRect(-13, -41, 26, 8); ctx.fillRect(-13, 17, 26, 8);
    text(ctx, 'LANTERN ICE', 0, 52, 21, 'rgba(30,64,175,0.30)', 'center', 900);
    text(ctx, '· EST. 1962 ·', 0, 76, 14, 'rgba(30,64,175,0.28)', 'center', 800);
    ctx.restore();
    // skate marks
    ctx.strokeStyle = 'rgba(110,150,190,0.36)'; ctx.lineWidth = 1.4;
    for (const m of skateMarks) { ctx.beginPath(); ctx.arc(m.x, m.y, m.r, m.a0, m.a0 + m.a1); ctx.stroke(); }
    // pebble
    for (const p of pebbles) {
      ctx.fillStyle = 'rgba(255,255,255,' + p.a + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
    drawHouse(ctx, LIC.NEAR_HOUSE.x, LIC.NEAR_HOUSE.y, LIC.NEAR_HOUSE.r, 0.55);
    drawHouse(ctx, HOUSE.x, HOUSE.y, HOUSE.r, 1);
    // centre line, tee line, hog lines, back line
    ctx.strokeStyle = 'rgba(37,99,235,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(S.x, HOUSE.y); ctx.lineTo(S.x + S.w, HOUSE.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,38,38,0.75)'; ctx.lineWidth = 5;
    for (const hx of [LIC.HOG_NEAR, LIC.HOG_FAR]) {
      ctx.beginPath(); ctx.moveTo(hx, S.y + 4); ctx.lineTo(hx, S.y + S.h - 4); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(30,64,175,0.65)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(HOUSE.x, S.y + 4); ctx.lineTo(HOUSE.x, S.y + S.h - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(LIC.BACK_LINE, S.y + 4); ctx.lineTo(LIC.BACK_LINE, S.y + S.h - 4); ctx.stroke();
    text(ctx, 'HOG LINE', LIC.HOG_FAR, S.y + 20, 13, 'rgba(153,27,27,0.8)', 'center', 800);
    text(ctx, 'TEE LINE', HOUSE.x, S.y + S.h - 18, 13, 'rgba(30,64,175,0.75)', 'center', 800);
    text(ctx, 'BACK LINE', LIC.BACK_LINE - 26, S.y + 20, 12, 'rgba(30,64,175,0.7)', 'center', 800);
    // hacks
    for (const dy of [-26, 26]) {
      ctx.fillStyle = '#334155'; rr(ctx, LIC.HACK.x - 34, HOUSE.y + dy - 7, 52, 14, 6); ctx.fill();
      ctx.fillStyle = '#94a3b8'; rr(ctx, LIC.HACK.x - 30, HOUSE.y + dy - 4, 44, 4, 2); ctx.fill();
    }
    // distance markers along the sheet edge
    ctx.fillStyle = 'rgba(30,64,175,0.55)';
    for (let i = 1; i <= 10; i++) ctx.fillRect(S.x + i * (S.w / 11) - 1.5, S.y + S.h - 12, 3, 8);
    ctx.restore();
    rr(ctx, S.x, S.y, S.w, S.h, 18);
    ctx.strokeStyle = 'rgba(190,225,255,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
  }

  function drawStone(ctx, st, opts) {
    opts = opts || {};
    const team = LIC.TEAMS[st.team], r = LIC.STONE_R;
    ctx.save(); ctx.translate(st.x, st.y);
    ctx.fillStyle = 'rgba(15,40,70,0.32)';
    ctx.beginPath(); ctx.ellipse(4, 7, r * 1.02, r * 0.86, 0, 0, 6.29); ctx.fill();
    if (opts.glow) {
      const gl = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
      gl.addColorStop(0, team.glow); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, 6.29); ctx.fill();
    }
    const granite = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
    granite.addColorStop(0, '#e8edf2'); granite.addColorStop(0.55, '#aeb9c4'); granite.addColorStop(1, '#6e7c8c');
    ctx.fillStyle = granite; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4b5a6a'; ctx.lineWidth = 1.6; ctx.stroke();
    // granite speckle, rotating with the stone
    ctx.save(); ctx.rotate(st.rot || 0);
    const sr = LIC.makeRng(7000 + (st.id || 0) * 131);
    ctx.fillStyle = 'rgba(60,75,92,0.5)';
    for (let i = 0; i < 26; i++) {
      const a = sr() * 6.29, d = sr() * r * 0.82;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1 + sr() * 1.6, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 12; i++) {
      const a = sr() * 6.29, d = sr() * r * 0.8;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 0.9 + sr() * 1.2, 0, 6.29); ctx.fill();
    }
    // running band
    ctx.strokeStyle = 'rgba(70,85,102,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 6.29); ctx.stroke();
    ctx.restore();
    // coloured top + handle
    const top = ctx.createRadialGradient(-4, -5, 2, 0, 0, r * 0.62);
    top.addColorStop(0, team.handle); top.addColorStop(1, team.handleDark);
    ctx.fillStyle = top; ctx.beginPath(); ctx.arc(0, 0, r * 0.60, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save(); ctx.rotate(st.rot || 0);
    ctx.strokeStyle = team.handleDark; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.42, 0); ctx.quadraticCurveTo(0, -r * 0.52, r * 0.42, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-r * 0.38, -1.5); ctx.quadraticCurveTo(0, -r * 0.52, r * 0.38, -1.5); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.5, r * 0.26, r * 0.13, -0.7, 0, 6.29); ctx.fill();
    if (opts.shotRock) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, '★ SHOT', 0, -r - 18, 13, '#b45309', 'center', 900);
    }
    ctx.restore();
  }

  function drawSweeper(ctx, x, y, teamIdx, phase, flip) {
    const team = LIC.TEAMS[teamIdx];
    const bob = Math.sin(phase) * 3;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(flip || 1, 1);
    ctx.fillStyle = 'rgba(15,40,70,0.28)';
    ctx.beginPath(); ctx.ellipse(2, 30, 20, 7, 0, 0, 6.29); ctx.fill();
    // legs in a sweeping stride
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-13, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(14, 27); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    rr(ctx, -21, 26, 15, 6, 3); ctx.fill(); rr(ctx, 8, 25, 15, 6, 3); ctx.fill();
    // jacket
    const jacket = ctx.createLinearGradient(0, -22, 0, 12);
    jacket.addColorStop(0, team.handle); jacket.addColorStop(1, team.handleDark);
    ctx.fillStyle = jacket; rr(ctx, -13, -20, 26, 32, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-13, -2, 26, 4);
    // arms reaching to the broom
    ctx.strokeStyle = team.handleDark; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(30, 6 + Math.sin(phase * 1.4) * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(20, 12 + Math.cos(phase * 1.4) * 4); ctx.stroke();
    // head + cap
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(2, -29, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = team.handleDark; ctx.beginPath(); ctx.arc(2, -32, 10.5, Math.PI, 6.29); ctx.fill();
    rr(ctx, 4, -34, 15, 4.5, 2); ctx.fill();
    // broom down to the ice ahead
    const bx = 44, by = 30;
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(22, 2); ctx.lineTo(bx, by); ctx.stroke();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(0.5 + Math.sin(phase * 1.4) * 0.22);
    ctx.fillStyle = '#f59e0b'; rr(ctx, -4, -16, 9, 32, 4); ctx.fill();
    ctx.fillStyle = '#b45309';
    for (let i = -14; i <= 14; i += 5) ctx.fillRect(4, i, 6, 2.4);
    ctx.restore();
    ctx.restore();
  }

  function drawTrailAndParticles(ctx, g) {
    for (const t of g.trail) {
      ctx.fillStyle = 'rgba(45,212,191,' + (0.30 * t.life) + ')';
      ctx.beginPath(); ctx.ellipse(t.x, t.y, 34 * t.life + 8, 15 * t.life + 4, t.ang, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * t.life) + ')';
      ctx.beginPath(); ctx.ellipse(t.x, t.y, 22 * t.life + 5, 8 * t.life + 2.5, t.ang, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(13,148,136,' + (0.35 * t.life) + ')'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t.x - 26 * t.life, t.y - 9); ctx.lineTo(t.x + 10, t.y - 9);
      ctx.moveTo(t.x - 30 * t.life, t.y + 9); ctx.lineTo(t.x + 6, t.y + 9);
      ctx.stroke();
    }
    for (const p of g.particles) {
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTrajectory(ctx, g) {
    if (g.phase !== 'aim' && g.phase !== 'charge' && g.phase !== 'ai-aim') return;
    const start = g.phase === 'ai-aim' && g.aiPlan ? g.aiPlan.from : LIC.HACK;
    const ang = g.phase === 'ai-aim' && g.aiPlan ? g.aiPlan.angle : g.aimAngle;
    const spin = g.phase === 'ai-aim' && g.aiPlan ? g.aiPlan.spin : g.spinSel;
    const power = g.phase === 'ai-aim' && g.aiPlan ? g.aiPlan.power : Math.max(g.power, 34);
    let x = start.x, y = start.y;
    let vx = Math.cos(ang) * LIC.powerToSpeed(power), vy = Math.sin(ang) * LIC.powerToSpeed(power);
    const dt = 0.055;
    for (let i = 0; i < 90; i++) {
      const sp = Math.hypot(vx, vy);
      if (sp < 14) break;
      const curl = spin * 15 * (1 - Math.min(1, sp / 560));
      vx += (-vy / sp) * curl * dt; vy += (vx / sp) * curl * dt;
      const dec = LIC.FRICTION * dt, ns = Math.max(0, sp - dec);
      vx *= ns / sp; vy *= ns / sp; x += vx * dt; y += vy * dt;
      if (i % 2 === 0) {
        const fade = 1 - i / 95;
        ctx.fillStyle = 'rgba(13,84,140,' + (0.25 + 0.6 * fade) + ')';
        ctx.beginPath(); ctx.arc(x, y, 3 + 3.4 * fade, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * fade) + ')';
        ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.6, 0, 6.29); ctx.fill();
      }
      let hit = false;
      for (const st of g.stones) if (!st.dead && LIC.dist(x, y, st.x, st.y) < LIC.STONE_R * 2) { hit = true; break; }
      if (hit) {
        ctx.strokeStyle = 'rgba(220,38,38,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, LIC.STONE_R + 3, 0, 6.29); ctx.stroke();
        text(ctx, 'CONTACT', x, y - LIC.STONE_R - 14, 12, '#b91c1c', 'center', 900);
        break;
      }
      if (x > S.x + S.w || y < S.y || y > S.y + S.h) break;
    }
    // aim arrow from the hack
    ctx.save();
    ctx.strokeStyle = 'rgba(13,148,136,0.9)'; ctx.fillStyle = 'rgba(13,148,136,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const ax = start.x + Math.cos(ang) * 74, ay = start.y + Math.sin(ang) * 74;
    ctx.beginPath(); ctx.moveTo(start.x + Math.cos(ang) * 30, start.y + Math.sin(ang) * 30); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawScoreboard(ctx, g) {
    const x = 806, y = 16, w = 448, h = 96;
    panel(ctx, x, y, w, h);
    text(ctx, 'SCOREBOARD', x + 18, y + 20, 14, '#93c5fd', 'left', 900);
    const colX = [x + 168, x + 218, x + 268, x + 318, x + 386];
    for (let e = 0; e < LIC.ENDS; e++) text(ctx, String(e + 1), colX[e], y + 20, 14, e + 1 === g.end ? '#fde68a' : '#7ea6cf', 'center', 900);
    text(ctx, 'TOT', colX[4], y + 20, 14, '#fde68a', 'center', 900);
    for (let t = 0; t < 2; t++) {
      const ry = y + 50 + t * 30, team = LIC.TEAMS[t];
      ctx.fillStyle = team.handle; ctx.beginPath(); ctx.arc(x + 24, ry, 9, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
      text(ctx, team.short, x + 42, ry, 17, '#ffffff', 'left', 900);
      if (g.hammer === t) text(ctx, '🔨', x + 118, ry, 16, '#fde68a', 'left', 700);
      for (let e = 0; e < LIC.ENDS; e++) {
        const v = g.scores[t][e];
        text(ctx, v === null || v === undefined ? '·' : String(v), colX[e], ry, 18,
          e + 1 === g.end ? '#fde68a' : '#dbeafe', 'center', 800);
      }
      rr(ctx, colX[4] - 26, ry - 14, 52, 28, 8);
      ctx.fillStyle = t === 0 ? 'rgba(13,148,136,0.55)' : 'rgba(234,88,12,0.55)'; ctx.fill();
      text(ctx, String(g.totals[t]), colX[4], ry + 1, 20, '#ffffff', 'center', 900);
    }
  }

  function drawTopHud(ctx, g) {
    panel(ctx, 26, 16, 430, 96);
    // little lantern logo
    const lg = ctx.createRadialGradient(66, 52, 3, 66, 52, 34);
    lg.addColorStop(0, 'rgba(255,196,86,0.9)'); lg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(66, 52, 34, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb347'; rr(ctx, 55, 34, 22, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; rr(ctx, 60, 40, 12, 22, 6); ctx.fill();
    ctx.fillStyle = '#8a5a1d'; ctx.fillRect(57, 29, 18, 6); ctx.fillRect(57, 67, 18, 6);
    text(ctx, 'LANTERN ICE', 96, 42, 27, '#ffffff', 'left', 900);
    text(ctx, 'CURLING CLUB · SHEET 4', 97, 70, 14, '#93c5fd', 'left', 800);
    const hammerTeam = LIC.TEAMS[g.hammer];
    text(ctx, '🔨 Hammer: ' + hammerTeam.short, 97, 92, 15, '#fde68a', 'left', 800);
    // centre status pill
    panel(ctx, 478, 16, 306, 96);
    const turnTeam = LIC.TEAMS[g.turn];
    text(ctx, 'END ' + Math.min(g.end, LIC.ENDS) + ' OF ' + LIC.ENDS, 631, 38, 16, '#93c5fd', 'center', 900);
    ctx.fillStyle = turnTeam.handle; ctx.beginPath(); ctx.arc(540, 68, 11, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, g.screen === 'win' ? 'MATCH COMPLETE' : turnTeam.short + ' TO THROW', 631, 69, 21, '#ffffff', 'center', 900);
    const clock = Math.max(0, Math.ceil(g.clock));
    text(ctx, '⏱ ' + clock + 's', 631, 95, 14, clock <= 10 ? '#fca5a5' : '#bfdbfe', 'center', 800);
    drawScoreboard(ctx, g);
  }

  function drawBottomHud(ctx, g) {
    panel(ctx, 26, 664, 1228, 118);
    // stones remaining pips
    text(ctx, 'STONES LEFT THIS END', 52, 688, 13, '#93c5fd', 'left', 900);
    for (let t = 0; t < 2; t++) {
      const y = 716 + t * 34, team = LIC.TEAMS[t];
      text(ctx, team.short, 52, y, 15, '#ffffff', 'left', 900);
      for (let i = 0; i < LIC.STONES_PER_END; i++) {
        const x = 128 + i * 34, left = i >= g.thrown[t];
        ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.29);
        ctx.fillStyle = left ? team.handle : 'rgba(100,116,139,0.35)'; ctx.fill();
        ctx.strokeStyle = left ? 'rgba(255,255,255,0.8)' : 'rgba(148,163,184,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
        if (left) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 3.4, 0, 6.29); ctx.fill(); }
      }
    }
    // power meter
    const px = 372, pw = 330;
    text(ctx, g.phase === 'slide' ? 'STONE SPEED' : 'DELIVERY POWER', px, 688, 13, '#93c5fd', 'left', 900);
    const speedPct = g.phase === 'slide' && g.movingStone ? LIC.clamp(Math.hypot(g.movingStone.vx, g.movingStone.vy) / 5.4, 0, 100) : g.power;
    rr(ctx, px, 702, pw, 26, 13); ctx.fillStyle = 'rgba(15,35,60,0.95)'; ctx.fill();
    ctx.strokeStyle = 'rgba(165,216,255,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (speedPct > 0.5) {
      const grad = ctx.createLinearGradient(px, 0, px + pw, 0);
      grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.55, '#2dd4bf'); grad.addColorStop(0.82, '#fbbf24'); grad.addColorStop(1, '#ef4444');
      rr(ctx, px + 3, 705, (pw - 6) * speedPct / 100, 20, 10); ctx.fillStyle = grad; ctx.fill();
    }
    for (const mark of [25, 50, 75]) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(px + pw * mark / 100, 702, 2, 26); }
    text(ctx, Math.round(speedPct) + '%', px + pw + 14, 716, 19, '#ffffff', 'left', 900);
    text(ctx, 'draw ≈ 58% · guard ≈ 46% · takeout ≈ 82%', px, 746, 13.5, '#a9c8e8', 'left', 600);
    // spin selector
    text(ctx, 'CURL / SPIN', px, 768, 13, '#93c5fd', 'left', 900);
    const spinLabels = [['↺ in-turn', -1], ['straight', 0], ['out-turn ↻', 1]];
    spinLabels.forEach((s, i) => {
      button(ctx, g, 'spin' + s[1], px + 96 + i * 104, 754, 96, 28, s[0],
        { size: 13.5, active: g.spinSel === s[1] });
    });
    // sweep meter + message ticker
    const mx = 792;
    text(ctx, 'SWEEP!', mx, 688, 13, g.sweepIntensity > 0.15 ? '#fde68a' : '#93c5fd', 'left', 900);
    rr(ctx, mx + 74, 678, 180, 18, 9); ctx.fillStyle = 'rgba(15,35,60,0.95)'; ctx.fill();
    if (g.sweepIntensity > 0.02) {
      rr(ctx, mx + 77, 681, 174 * LIC.clamp(g.sweepIntensity, 0, 1), 12, 6);
      ctx.fillStyle = '#fbbf24'; ctx.fill();
    }
    text(ctx, g.message, mx, 722, g.message.length > 44 ? 15 : 17.5, '#ffffff', 'left', 800);
    text(ctx, g.ticker, mx, 748, 13.5, '#a9c8e8', 'left', 600);
    button(ctx, g, 'pause', 1096, 678, 66, 30, g.paused ? '▶' : '❚❚', { size: 15 });
    button(ctx, g, 'mute', 1172, 678, 66, 30, LIC.Audio.isMuted() ? '🔇' : '🔊', { size: 15 });
    text(ctx, 'Mouse aim · hold & release to throw · SPACE sweep', mx, 770, 12.5, '#7ea6cf', 'left', 600);
  }

  function drawTitle(ctx, g) {
    ctx.fillStyle = 'rgba(4,16,34,0.34)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 58, 168, 548, 472, 'rgba(7,26,50,0.92)');
    text(ctx, '✦ EST. 1962 ✦', 332, 208, 15, '#fbbf24', 'center', 900);
    text(ctx, 'LANTERN ICE', 332, 252, 56, '#ffffff', 'center', 900);
    text(ctx, 'CURLING CLUB', 332, 302, 40, '#5eead4', 'center', 900);
    text(ctx, 'Four ends under the lanterns. Out-draw, out-guard', 332, 342, 17, '#dbeafe', 'center', 600);
    text(ctx, 'and out-sweep the Ember Coral skip.', 332, 366, 17, '#dbeafe', 'center', 600);
    button(ctx, g, 'play', 172, 392, 320, 58, '▶  PLAY THE MATCH', { primary: true, size: 23 });
    button(ctx, g, 'how', 172, 462, 320, 46, 'HOW TO PLAY', { size: 18 });
    text(ctx, 'CHOOSE YOUR OPPONENT SKIP', 332, 540, 13, '#93c5fd', 'center', 900);
    LIC.DIFFICULTY.forEach((d, i) => {
      button(ctx, g, 'diff' + i, 92 + i * 164, 558, 152, 40, d.label, { size: 15, active: g.difficulty === i });
    });
    const diff = LIC.DIFFICULTY[g.difficulty];
    text(ctx, diff.skip + ' — ' + diff.title, 332, 618, 15.5, '#fde68a', 'center', 700);
  }

  function drawHow(ctx, g) {
    ctx.fillStyle = 'rgba(4,16,34,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 290, 150, 700, 500, 'rgba(7,26,50,0.95)');
    text(ctx, 'HOW TO PLAY', 640, 196, 36, '#ffffff', 'center', 900);
    const lines = [
      ['🎯  AIM', 'Move the mouse (or ← →) to set your line. The dotted path previews the curl.'],
      ['🌀  SPIN', 'Q / E or the spin buttons pick in-turn, straight, or out-turn.'],
      ['💪  THROW', 'Hold mouse or SPACE to charge power, release to deliver from the hack.'],
      ['🧹  SWEEP', 'While your stone slides, hold SPACE / mouse and scrub to sweep:'],
      ['', 'the stone runs farther and straighter. Your sweepers do the shouting.'],
      ['🏠  SCORE', '6 stones each per end, 4 ends. Closest to the button scores;'],
      ['', 'every stone nearer than the rival’s best counts. Hammer throws last.'],
      ['⌨️  KEYS', 'P pause · R restart · M mute · 1–3 difficulty on the title screen.']
    ];
    lines.forEach((l, i) => {
      text(ctx, l[0], 352, 248 + i * 40, 17, '#5eead4', 'left', 900);
      text(ctx, l[1], 500, 248 + i * 40, 16.5, '#e2e8f0', 'left', 600);
    });
    button(ctx, g, 'back', 490, 580, 300, 50, 'BACK TO THE RINK', { primary: true, size: 19 });
  }

  function drawTrophy(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const gold = ctx.createLinearGradient(-50, -70, 50, 70);
    gold.addColorStop(0, '#fde68a'); gold.addColorStop(0.5, '#f59e0b'); gold.addColorStop(1, '#b45309');
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-46, -66); ctx.lineTo(46, -66);
    ctx.quadraticCurveTo(44, -6, 14, 16); ctx.lineTo(10, 38); ctx.lineTo(-10, 38); ctx.lineTo(-14, 16);
    ctx.quadraticCurveTo(-44, -6, -46, -66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = gold; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(-52, -42, 20, Math.PI * 0.55, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(52, -42, 20, Math.PI * -0.55, Math.PI * 0.45); ctx.stroke();
    ctx.fillStyle = gold; rr(ctx, -30, 38, 60, 12, 4); ctx.fill();
    ctx.fillStyle = '#78350f'; rr(ctx, -38, 50, 76, 16, 4); ctx.fill();
    text(ctx, '★', 0, -34, 40, '#fff7d6', 'center', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-22, -42, 8, 20, 0.25, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  function drawWin(ctx, g) {
    ctx.fillStyle = 'rgba(4,16,34,0.42)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 356, 150, 568, 500, 'rgba(7,26,50,0.93)');
    drawTrophy(ctx, 640, 268, 1.05);
    const won = g.totals[0] > g.totals[1], tied = g.totals[0] === g.totals[1];
    text(ctx, tied ? 'A DRAWN MATCH' : (won ? '🏆 CLUB CHAMPIONS!' : 'CORAL TAKES THE CUP'), 640, 382, 38, '#ffffff', 'center', 900);
    text(ctx, tied ? 'Honours even under the lanterns — shake hands and re-rack.'
      : won ? 'You out-curled ' + LIC.DIFFICULTY[g.difficulty].skip + '. The lanterns are yours tonight.'
      : LIC.DIFFICULTY[g.difficulty].skip + ' keeps the cup. The ice remembers — run it back.',
      640, 420, 16.5, '#dbeafe', 'center', 600);
    // final score chips
    for (let t = 0; t < 2; t++) {
      const x = 470 + t * 210, team = LIC.TEAMS[t];
      rr(ctx, x - 88, 448, 176, 76, 14);
      ctx.fillStyle = t === 0 ? 'rgba(13,148,136,0.5)' : 'rgba(234,88,12,0.5)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, team.short, x, 470, 16, '#ffffff', 'center', 900);
      text(ctx, String(g.totals[t]), x, 500, 34, '#ffffff', 'center', 900);
    }
    button(ctx, g, 'again', 470, 552, 340, 56, '↻  PLAY AGAIN', { primary: true, size: 22 });
    // confetti
    for (const c of g.confetti) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.globalAlpha = 0.92; ctx.fillRect(-5, -3, 10, 6); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(ctx, g) {
    if (!g.banner || g.time > g.banner.until) return;
    const remain = g.banner.until - g.time;
    const alpha = LIC.clamp(Math.min(remain, 0.35) / 0.35, 0, 1);
    ctx.save(); ctx.globalAlpha = alpha;
    panel(ctx, 390, 300, 500, 118, 'rgba(7,26,50,0.92)');
    text(ctx, g.banner.title, 640, 342, 36, '#ffffff', 'center', 900);
    text(ctx, g.banner.sub, 640, 384, 18, '#fde68a', 'center', 700);
    ctx.restore();
  }

  function shotRockId(g) {
    let best = null, bestD = 1e9;
    for (const st of g.stones) {
      if (st.dead) continue;
      const d = LIC.dist(st.x, st.y, HOUSE.x, HOUSE.y);
      if (d < HOUSE.r + LIC.STONE_R && d < bestD) { bestD = d; best = st.id; }
    }
    return best;
  }

  return {
    draw(ctx, g) {
      g.buttons = [];
      drawArena(ctx, g);
      drawBoards(ctx);
      drawIce(ctx);
      drawLanterns(ctx);
      drawTrailAndParticles(ctx, g);
      drawTrajectory(ctx, g);
      const shotId = shotRockId(g);
      const sorted = g.stones.filter(s => !s.dead).slice().sort((a, b) => a.y - b.y);
      for (const st of sorted) drawStone(ctx, st, { shotRock: st.id === shotId && g.screen === 'play', glow: st === g.movingStone });
      // sweepers flank a sliding stone
      if (g.movingStone && !g.movingStone.dead && (g.phase === 'slide' || g.shotMode === 'sweep')) {
        const st = g.movingStone, sp = Math.hypot(st.vx, st.vy) || 1;
        const ux = st.vx / sp, uy = st.vy / sp, px = -uy, py = ux;
        const hustle = 6 + g.sweepIntensity * 10;
        drawSweeper(ctx, st.x + ux * 34 + px * 52, st.y + uy * 34 + py * 52, st.team, g.time * hustle, 1);
        drawSweeper(ctx, st.x + ux * 10 - px * 56, st.y + uy * 10 - py * 56, st.team, g.time * hustle + 2.4, 1);
        if (g.shotMode === 'sweep' || g.sweepIntensity > 0.15) {
          panel(ctx, st.x - 108, st.y - 118, 216, 44, 'rgba(7,26,50,0.9)');
          text(ctx, '🧹 SWEEPING · ' + (sp / 28).toFixed(1) + ' m/s', st.x, st.y - 95, 17, '#fde68a', 'center', 900);
        }
      }
      // stone waiting in the hack while aiming
      if (g.screen === 'play' && (g.phase === 'aim' || g.phase === 'charge')) {
        drawStone(ctx, { x: LIC.HACK.x, y: LIC.HACK.y, team: 0, rot: g.spinSel * 0.5, id: 99 }, { glow: true });
        // skip standing at the far house calling the line
        drawSweeper(ctx, HOUSE.x + 128, HOUSE.y - 132, 0, g.time * 2, -1);
        text(ctx, 'skip calls the line', HOUSE.x + 118, HOUSE.y - 186, 12.5, 'rgba(30,64,175,0.85)', 'center', 800);
      }
      if (g.phase === 'ai-aim') {
        drawStone(ctx, { x: LIC.HACK.x, y: LIC.HACK.y, team: 1, rot: -0.4, id: 98 }, { glow: true });
      }
      drawTopHud(ctx, g);
      drawBottomHud(ctx, g);
      if (g.screen === 'title') drawTitle(ctx, g);
      if (g.screen === 'how') drawHow(ctx, g);
      if (g.screen === 'win') drawWin(ctx, g);
      drawBanner(ctx, g);
      if (g.paused && g.screen === 'play') {
        ctx.fillStyle = 'rgba(4,16,34,0.55)'; ctx.fillRect(0, 0, W, H);
        panel(ctx, 440, 300, 400, 200, 'rgba(7,26,50,0.95)');
        text(ctx, '❚❚ PAUSED', 640, 362, 38, '#ffffff', 'center', 900);
        text(ctx, 'The ice waits. P to resume · R to restart', 640, 406, 16, '#dbeafe', 'center', 600);
        button(ctx, g, 'resume', 520, 432, 240, 48, 'RESUME', { primary: true, size: 19 });
      }
    }
  };
})();
