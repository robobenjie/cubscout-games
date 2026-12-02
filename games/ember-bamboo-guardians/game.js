/* Canvas artwork, animation, sound, and controls. No downloads needed. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const game = new EmberGame();
  const W = 1440, H = 900, TAU = Math.PI * 2;
  const keys = new Set(), touch = { x: 0, y: 0, attack: false };
  let width = 0, height = 0, scale = 1, ox = 0, oy = 0, time = 0, lastTime = 0;
  let shake = 0, bannerLife = 0, soundOn = true, audio, padPrevious = [], controllerConnected = false;
  let particles = [], hudCache = '', reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ellipse = (c, x, y, rx, ry, color, rotation = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, TAU); c.fill(); };
  const line = (c, x1, y1, x2, y2, color, thickness = 2) => { c.strokeStyle = color; c.lineWidth = thickness; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  function polygon(c, points, fill, stroke) {
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  }
  function gradient(c, x, y, r, inner, outer) { const g = c.createRadialGradient(x - r * .27, y - r * .4, r * .03, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); return g; }
  function roundRect(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  const sr = seeded(42);
  const leaves = Array.from({ length: 38 }, () => ({ x: sr() * W, y: sr() * H, speed: 15 + sr() * 18, phase: sr() * TAU, size: 3 + sr() * 4 }));
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  const b = bg.getContext('2d');

  function mountain(points, color) { polygon(b, [[0, 440], ...points, [W, 440]], color); }
  function bamboo(c, x, y, height, lean, color) {
    c.save(); c.translate(x, y); c.rotate(lean);
    const g = c.createLinearGradient(-8, 0, 9, 0); g.addColorStop(0, '#193e2e'); g.addColorStop(.5, color); g.addColorStop(1, '#416d45');
    roundRect(c, -7, -height, 14, height, 5, g);
    for (let j = 1; j < height / 43; j++) { line(c, -8, -j * 43, 8, -j * 43, '#93b37866', 3); }
    for (let j = 1; j < height / 65; j++) {
      const side = j % 2 ? 1 : -1, yy = -j * 63;
      line(c, side * 3, yy, side * 58, yy - 27, color, 2);
      for (let k = 1; k < 5; k++) {
        ellipse(c, side * k * 14, yy - k * 7 - 12, 5, 20, color, side * .65);
        ellipse(c, side * k * 13, yy - k * 7 + 3, 4, 17, '#376942', side * 1.1);
      }
    }
    c.restore();
  }
  function lantern(c, x, y, size) {
    line(c, x, y - size * 1.9, x, y - size * .65, '#304c37', 2);
    ellipse(c, x, y, size * .75, size, gradient(c, x, y, size, '#ffd19a', '#c8613e'));
    c.save(); c.globalAlpha = .3;
    for (let k = -1; k <= 1; k++) { c.strokeStyle = '#7f3025'; c.lineWidth = 2; c.beginPath(); c.ellipse(x + k * size * .13, y, size * (.17 + Math.abs(k) * .19), size * .95, 0, 0, TAU); c.stroke(); }
    c.restore();
    roundRect(c, x - size * .45, y - size, size * .9, 5, 2, '#725435');
    roundRect(c, x - size * .4, y + size - 3, size * .8, 5, 2, '#725435');
    line(c, x, y + size, x, y + size * 1.55, '#e5ba71', 2);
  }
  function paintBackground() {
    const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#82aaa0'); sky.addColorStop(.36, '#bfd3ad'); sky.addColorStop(1, '#173f32'); b.fillStyle = sky; b.fillRect(0, 0, W, H);
    ellipse(b, 1120, 120, 67, 67, '#e5dfad');
    mountain([[0, 275], [130, 157], [220, 224], [355, 71], [450, 147], [570, 50], [655, 165], [760, 99], [900, 191], [1070, 82], [1170, 170], [1300, 81], [1440, 217]], '#709c91');
    mountain([[0, 300], [160, 204], [275, 284], [390, 171], [520, 269], [690, 138], [805, 269], [960, 220], [1100, 278], [1240, 166], [1440, 269]], '#5f8c7c');
    mountain([[0, 360], [160, 286], [320, 342], [440, 277], [620, 331], [800, 258], [1020, 347], [1260, 242], [1440, 324]], '#4b7c65');
    b.save(); b.globalAlpha = .13;
    for (let i = 0; i < 8; i++) ellipse(b, i * 220, 230 + i % 3 * 30, 220, 23, '#eaf1d1'); b.restore();
    // Distant temple: its own architecture and color palette.
    roundRect(b, 606, 165, 228, 148, 3, '#6b7657');
    roundRect(b, 631, 182, 178, 126, 3, '#b5b580');
    for (let x = 638; x < 810; x += 54) roundRect(b, x, 193, 25, 89, 2, '#4d684c');
    polygon(b, [[568, 176], [620, 144], [720, 121], [820, 144], [871, 176], [821, 169], [720, 150], [618, 169]], '#284d42');
    line(b, 572, 176, 720, 150, '#abc092', 3); line(b, 720, 150, 867, 176, '#abc092', 3);
    polygon(b, [[586, 130], [642, 113], [720, 89], [799, 113], [855, 130], [794, 125], [720, 109], [647, 125]], '#31584a');
    line(b, 588, 130, 720, 108, '#a7b789', 3); line(b, 720, 108, 852, 130, '#a7b789', 3);
    line(b, 720, 89, 720, 73, '#496647', 5);
    for (let i = 0; i < 4; i++) roundRect(b, 575 - i * 15, 290 + i * 14, 290 + i * 30, 14, 2, i % 2 ? '#7c8b63' : '#9da879');
    // Moss and raised stone platform.
    ellipse(b, 720, 625, 735, 326, '#2c5a3f');
    const edge = b.createLinearGradient(0, 340, 0, 880); edge.addColorStop(0, '#647c57'); edge.addColorStop(1, '#314d37');
    ellipse(b, 720, 558, 650, 290, '#344a32');
    ellipse(b, 720, 532, 650, 285, edge);
    ellipse(b, 720, 515, 642, 272, '#aab085');
    ellipse(b, 720, 510, 621, 254, '#929f73');
    b.save(); b.beginPath(); b.ellipse(720, 510, 620, 253, 0, 0, TAU); b.clip();
    const stone = b.createLinearGradient(0, 260, 0, 770); stone.addColorStop(0, '#acb68a'); stone.addColorStop(1, '#728863'); b.fillStyle = stone; b.fillRect(80, 240, 1280, 540);
    for (let yy = 270; yy < 800; yy += 63) {
      line(b, 0, yy, W, yy, '#60775055', 2);
      for (let xx = (yy / 63 % 2) * 87 - 170; xx < W; xx += 170) line(b, xx, yy, xx + 10, yy + 63, '#5e765342', 2);
    }
    for (let i = 0; i < 650; i++) { b.globalAlpha = .045 + sr() * .045; ellipse(b, sr() * W, 260 + sr() * 540, sr() * 4 + 1, sr() * 2 + .5, sr() > .5 ? '#f5ebbf' : '#244c32'); } b.globalAlpha = 1;
    b.strokeStyle = '#c7c69b66'; b.lineWidth = 3; b.beginPath(); b.ellipse(720, 510, 268, 172, 0, 0, TAU); b.stroke();
    b.strokeStyle = '#526e4860'; b.lineWidth = 2; b.beginPath(); b.ellipse(720, 510, 252, 160, 0, 0, TAU); b.stroke();
    // An original four-leaf dojo seal.
    for (let i = 0; i < 4; i++) ellipse(b, 720 + Math.cos(i * Math.PI / 2) * 40, 510 + Math.sin(i * Math.PI / 2) * 28, 42, 15, '#c5c59939', i * Math.PI / 2);
    b.restore();
    // Bamboo groves frame the arena rather than obscure the action.
    for (const side of [0, 1]) for (let i = 0; i < 11; i++) bamboo(b, side ? 1350 + sr() * 130 : sr() * 100 - 15, 320 + sr() * 330, 260 + sr() * 260, (sr() - .5) * .22, i % 2 ? '#5a8a49' : '#44743d');
    // Rocks, grasses and lantern posts.
    for (const [x, y] of [[150, 703], [1255, 720], [118, 406], [1328, 394], [220, 794], [1160, 793]]) {
      ellipse(b, x, y, 52, 25, '#274b35');
      ellipse(b, x, y - 8, 44, 27, gradient(b, x, y - 8, 50, '#93a47e', '#526c4d'));
      ellipse(b, x - 14, y - 19, 18, 9, '#658653');
      for (let i = 0; i < 9; i++) line(b, x + (sr() - .5) * 90, y + 10, x + (sr() - .5) * 100, y - sr() * 36, '#4b773e', 2);
    }
    for (const [x, y] of [[228, 312], [1212, 312]]) {
      line(b, x, y + 76, x, y - 76, '#344d33', 10); line(b, x - 18, y - 65, x + 24, y - 65, '#506946', 7); lantern(b, x + 22, y - 28, 19);
      ellipse(b, x, y + 76, 24, 8, '#5c7750');
    }
    // Foreground leaves; ambient shadow keeps HUD readable.
    const shade = b.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, '#0e2d298c'); shade.addColorStop(.26, '#102d2800'); shade.addColorStop(.75, '#102d2800'); shade.addColorStop(1, '#102f28e8'); b.fillStyle = shade; b.fillRect(0, 0, W, H);
  }
  paintBackground();

  function paintWeapon(c, tier, attack, angle, atX = 23, atY = -31) {
    c.save(); c.translate(atX, atY); c.rotate(attack > 0 ? -1.7 + (1 - attack / .26) * 3.8 : -.5);
    const weapon = EmberGame.WEAPONS[tier], len = 79 + tier * 5;
    c.shadowColor = tier >= 3 ? weapon.color : 'transparent'; c.shadowBlur = tier >= 3 ? 12 : 0;
    line(c, 0, 28, 0, -len, '#29443a', 8);
    line(c, -1, 27, -1, -len, weapon.color, 5);
    if (tier < 2) {
      for (let i = 0; i < 5; i++) line(c, -4, -i * 17, 2, -i * 17, tier ? '#ecdfbd' : '#82763d', 2);
      if (tier === 1) { roundRect(c, -5, -len - 3, 9, 16, 2, '#edf2d8'); roundRect(c, -5, 17, 9, 14, 2, '#9fc6c8'); }
    } else if (tier === 2) {
      polygon(c, [[-3, -len + 21], [-3, -len - 25], [20, -len - 21], [27, -len + 6], [13, -len - 8], [5, -len + 21]], '#d0f3d9', '#526e53');
    } else if (tier === 3) {
      polygon(c, [[-4, 22], [-12, 4], [-7, -len - 11], [0, -len - 30], [9, -len - 9], [9, 4]], '#89f6be');
      line(c, -17, 4, 16, 4, '#ead294', 5);
    } else {
      polygon(c, [[0, -len - 41], [-14, -len - 5], [0, -len + 8], [14, -len - 5]], '#ffdc86', '#a4793d');
      line(c, -10, -len + 7, 10, -len + 7, '#dd9f4d', 4);
      c.fillStyle = '#e17944'; c.beginPath(); c.moveTo(0, -len + 9); c.quadraticCurveTo(38, -len + 4, 24, -len + 34); c.quadraticCurveTo(7, -len + 17, 0, -len + 18); c.fill();
    }
    c.restore();
  }
  function drawEmber(p, t, title = false) {
    const s = title ? 2.4 : .92, bob = p.moving ? Math.sin(t * 14) * 3.5 : Math.sin(t * 2.6) * 1.7;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    ellipse(ctx, 0, 3, 38, 15, '#102f2f45');
    if (p.dash > 0) { ellipse(ctx, 0, 0, 53, 21, '#cff9d54f'); }
    if (p.invuln > .35 && Math.sin(t * 35) > .25 && !title) ctx.globalAlpha = .45;
    ctx.translate(0, bob);
    const facing = Math.cos(p.angle) < -.15 ? -1 : 1; ctx.scale(facing, 1);
    // Thick ringed tail, dark paws, and a teal wrap make Ember distinct.
    ctx.save(); ctx.translate(-23, -17); ctx.rotate(-.8 + Math.sin(t * 3) * .12);
    ellipse(ctx, -10, 17, 14, 39, gradient(ctx, -10, 17, 42, '#df8d48', '#975038'), -.2);
    for (let i = 0; i < 4; i++) ellipse(ctx, -10 + i * 2, i * 13 - 7, 13, 4, '#713f32', -.2);
    ctx.restore();
    const stride = p.moving ? Math.sin(t * 14) * 6 : 0;
    ellipse(ctx, -14, -6 + stride, 13, 12, '#2a3531'); ellipse(ctx, 16, -6 - stride, 13, 12, '#2a3531');
    ellipse(ctx, 0, -39, 30, 32, gradient(ctx, 0, -42, 39, '#599d84', '#21574c'));
    polygon(ctx, [[-19, -65], [3, -24], [25, -63], [14, -71], [1, -39], [-9, -69]], '#91bca0');
    polygon(ctx, [[-27, -31], [27, -31], [25, -20], [-24, -20]], '#d1aa64');
    polygon(ctx, [[8, -29], [24, -31], [29, -7], [16, -15]], '#dfbc77');
    ellipse(ctx, -28, -44, 10, 20, '#38473a', -.42);
    ellipse(ctx, 28, -42, 10, 20, '#455440', .5);
    // Pointed red-panda ears, cream markings, and expressive eyes.
    polygon(ctx, [[-31, -89], [-35, -121], [-8, -107]], '#aa573b', '#483b30');
    polygon(ctx, [[11, -107], [33, -122], [34, -88]], '#aa573b', '#483b30');
    polygon(ctx, [[-29, -96], [-30, -114], [-15, -104]], '#f8dab2');
    polygon(ctx, [[18, -103], [29, -115], [29, -94]], '#f8dab2');
    ellipse(ctx, 0, -87, 36, 31, gradient(ctx, 0, -87, 40, '#eaa358', '#ac5636'));
    ellipse(ctx, -24, -85, 11, 17, '#f7e0b6', -.45); ellipse(ctx, 24, -85, 11, 17, '#f7e0b6', .45);
    ellipse(ctx, -12, -86, 10, 12, '#643f31', -.16); ellipse(ctx, 12, -86, 10, 12, '#643f31', .16);
    ellipse(ctx, -11, -87, 3, 5, '#f9edcc'); ellipse(ctx, 13, -87, 3, 5, '#f9edcc');
    ellipse(ctx, -10, -86, 2, 3, '#20332d'); ellipse(ctx, 14, -86, 2, 3, '#20332d');
    line(ctx, -23, -99, -6, -96, '#f8e2b4', 5); line(ctx, 7, -96, 24, -100, '#f8e2b4', 5);
    ellipse(ctx, 0, -70, 21, 13, '#f3d9ae'); ellipse(ctx, 1, -75, 7, 5, '#4a3d30');
    ctx.strokeStyle = '#5b4635'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(1, -69, 6, .1, Math.PI - .1); ctx.stroke();
    line(ctx, -30, -83, -43, -87, '#f8e9bf', 1); line(ctx, 30, -83, 43, -87, '#f8e9bf', 1);
    paintWeapon(ctx, game.weaponIndex, p.attack, p.angle);
    if (game.weaponIndex === 3) paintWeapon(ctx, 3, p.attack, p.angle, -30, -24);
    ellipse(ctx, 25, -32, 9, 10, '#493e32');
    ctx.restore();
  }
  function drawPanda(e, t, title = false) {
    const s = title ? 1.6 : 1.08 + Math.min(game.wave, 10) * .014;
    const bob = e.windup > 0 ? -Math.sin(e.windup * 15) * 2 : Math.sin(t * 5.5 + e.phase) * 2.5;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(s, s);
    ellipse(ctx, 0, 5, 48, 20, '#153f324f');
    ctx.translate(0, bob); ctx.scale(Math.cos(e.angle) < 0 ? -1 : 1, 1);
    if (e.hit > 0) { ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 18; }
    const dark = gradient(ctx, 0, -50, 80, '#4b5652', '#202f2e');
    ellipse(ctx, -24, -5, 20, 16, dark, -.2); ellipse(ctx, 24, -5, 20, 16, dark, .2);
    ellipse(ctx, 0, -49, 48, 48, gradient(ctx, 0, -49, 60, '#f0ecd2', '#b4bda0'));
    ellipse(ctx, -42, e.windup > 0 ? -72 : -48, 17, 29, dark, e.windup > 0 ? .6 : -.3);
    ellipse(ctx, 42, e.windup > 0 ? -72 : -48, 17, 29, dark, e.windup > 0 ? -.6 : .3);
    polygon(ctx, [[-42, -29], [42, -29], [39, -15], [-38, -15]], '#667d60');
    polygon(ctx, [[-5, -27], [13, -25], [19, -1], [4, -8]], '#b5bd87');
    ellipse(ctx, -31, -111, 18, 19, dark); ellipse(ctx, 31, -111, 18, 19, dark);
    ellipse(ctx, -31, -110, 9, 10, '#65776a'); ellipse(ctx, 31, -110, 9, 10, '#65776a');
    ellipse(ctx, 0, -89, 46, 40, gradient(ctx, 0, -89, 53, '#fff5d9', '#bac5a7'));
    ellipse(ctx, -19, -89, 13, 18, dark, -.45); ellipse(ctx, 19, -89, 13, 18, dark, .45);
    ellipse(ctx, -17, -88, 4, 5, '#e9ebcc'); ellipse(ctx, 17, -88, 4, 5, '#e9ebcc');
    ellipse(ctx, -16, -88, 2.5, 3.5, '#233b32'); ellipse(ctx, 18, -88, 2.5, 3.5, '#233b32');
    line(ctx, -31, -102, -9, -98, '#384a3e', 4); line(ctx, 9, -98, 31, -102, '#384a3e', 4);
    ellipse(ctx, 0, -70, 22, 14, '#e6dfbe'); ellipse(ctx, 0, -76, 10, 7, '#39473b');
    line(ctx, 0, -70, 0, -64, '#68725a', 2); line(ctx, -7, -63, 7, -63, '#68725a', 2);
    // The guardians wear simple green head wraps with a leaf emblem.
    polygon(ctx, [[-43, -111], [42, -111], [44, -103], [-43, -102]], '#477c65');
    ellipse(ctx, 0, -108, 5, 8, '#d8d79d', .5);
    ctx.restore();
    if (!title && e.hp < e.maxHp) {
      const barY = e.y - 164;
      roundRect(ctx, e.x - 31, barY, 62, 6, 3, '#294d38b0');
      roundRect(ctx, e.x - 31, barY, 62 * Math.max(0, e.hp / e.maxHp), 6, 3, '#e2dc94');
    }
  }
  function drawTelegraph(e) {
    if (e.windup <= 0) return;
    ctx.save(); ctx.globalAlpha = .22 + (1 - e.windup / .72) * .25;
    ellipse(ctx, e.targetX, e.targetY, 88, 57, '#ffd188');
    ctx.strokeStyle = '#ffdf9f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.targetX, e.targetY, 88, 57, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function makeParticles(x, y, count, colors) {
    for (let i = 0; i < count; i++) particles.push({ x, y: y - 35, vx: rand(-150, 150), vy: rand(-175, 35), size: rand(2, 6), life: rand(.35, .75), age: 0, color: colors[i % colors.length] });
  }
  function drawEffects() {
    for (const fx of game.effects) {
      const t = fx.age / fx.life; ctx.save(); ctx.globalAlpha = 1 - t;
      if (fx.kind === 'storm') {
        const r = 60 + t * 300;
        ctx.shadowColor = '#ceffbd'; ctx.shadowBlur = 20;
        ctx.strokeStyle = '#e8ffb9'; ctx.lineWidth = 18 * (1 - t) + 2;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y - 17, r, r * .66, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#6cedbc'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(fx.x, fx.y - 20 - t * 90, r * .8, r * .5, 0, t * 12, t * 12 + Math.PI * 1.7); ctx.stroke();
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * TAU + t * 5;
          ellipse(ctx, fx.x + Math.cos(a) * r, fx.y - 25 + Math.sin(a) * r * .6, 6, 13, '#d2fbb1', a);
        }
      } else if (fx.kind === 'poof') {
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; ellipse(ctx, fx.x + Math.cos(a) * t * 60, fx.y + Math.sin(a) * t * 32 - t * 50, 15 + t * 17, 12 + t * 13, '#e4e5b7'); }
      } else if (fx.kind === 'hit') {
        ctx.fillStyle = '#fff5bf'; ctx.font = 'bold 25px Trebuchet MS'; ctx.textAlign = 'center'; ctx.fillText(fx.damage, fx.x, fx.y - 40 - t * 50);
      } else if (fx.kind === 'slam') {
        ctx.strokeStyle = '#e5d6a0'; ctx.lineWidth = 7 * (1 - t); ctx.beginPath(); ctx.ellipse(fx.x, fx.y, 30 + t * 70, 20 + t * 40, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    for (const p of particles) { ctx.save(); ctx.globalAlpha = 1 - p.age / p.life; ellipse(ctx, p.x, p.y, p.size, p.size * .6, p.color, p.age * 5); ctx.restore(); }
  }
  function drawSweep(p) {
    if (p.attack <= 0) return;
    const t = 1 - p.attack / .26, r = game.weapon.range;
    ctx.save(); ctx.translate(p.x, p.y - 28); ctx.scale(1, .7); ctx.globalAlpha = (1 - t) * .85;
    const a = p.angle - 1.25 + t * 2;
    const g = ctx.createRadialGradient(0, 0, r * .35, 0, 0, r); g.addColorStop(0, '#e4ebbf00'); g.addColorStop(.8, '#e5f7c342'); g.addColorStop(1, game.weapon.color);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, a - 1, a + .8); ctx.arc(0, 0, r * .45, a + .8, a - 1, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff3c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 2, a - 1, a + .8); ctx.stroke(); ctx.restore();
  }
  function drawHeart(x, y, size, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-25, -8, -9, -23, 0, -11); ctx.bezierCurveTo(9, -23, 25, -8, 0, 7); ctx.fill(); ctx.restore();
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#153b32'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const dpi = Math.min(devicePixelRatio || 1, 2);
    ctx.setTransform(scale * dpi, 0, 0, scale * dpi, ox * dpi, oy * dpi);
    if (shake > 0 && !reducedMotion) ctx.translate(rand(-shake, shake), rand(-shake, shake));
    ctx.drawImage(bg, 0, 0);
    if (game.mode === 'title') {
      drawPanda({ x: 1100, y: 530, angle: Math.PI, phase: 0, windup: 0, hit: 0 }, time, true);
      drawPanda({ x: 1240, y: 655, angle: Math.PI, phase: 3, windup: 0, hit: 0 }, time, false);
      drawEmber({ x: 945, y: 710, angle: 0, moving: false, invuln: 0, attack: 0, dash: 0 }, time, true);
    } else {
      for (const e of game.enemies) drawTelegraph(e);
      for (const d of game.drops) {
        const bob = Math.sin(time * 4) * 4;
        ellipse(ctx, d.x, d.y + 5, 17, 7, '#244b343b');
        ctx.save(); ctx.shadowColor = '#ffcb9a'; ctx.shadowBlur = 18; drawHeart(d.x, d.y - 16 + bob, 18, '#f9aa88'); ctx.restore();
      }
      const actors = [...game.enemies.map(e => ({ e, y: e.y })), { p: game.player, y: game.player.y }].sort((a, b) => a.y - b.y);
      for (const actor of actors) actor.p ? drawEmber(actor.p, time) : drawPanda(actor.e, time);
      drawSweep(game.player); drawEffects();
      // A small ground marker makes the smaller hero easy to find.
      ctx.save(); ctx.globalAlpha = .65; ctx.strokeStyle = '#e5f9b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(game.player.x, game.player.y + 8, 30, 11, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
    }
    // Slowly drifting bamboo leaves lend depth to the painted scene.
    for (const leaf of leaves) {
      const x = (leaf.x + time * leaf.speed) % (W + 80) - 40;
      const y = (leaf.y + time * leaf.speed * .25 + Math.sin(time + leaf.phase) * 12) % H;
      ctx.save(); ctx.globalAlpha = .38; ellipse(ctx, x, y, leaf.size, leaf.size * .35, '#d5dc9b', Math.sin(time + leaf.phase)); ctx.restore();
    }
  }
  function resize() {
    width = innerWidth; height = innerHeight;
    const dpi = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(width * dpi); canvas.height = Math.round(height * dpi);
    // Preserve the whole playable arena, including on narrow screens.
    scale = Math.min(width / W, height / H); ox = (width - W * scale) / 2; oy = (height - H * scale) / 2;
  }
  function initAudio() { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (audio?.state === 'suspended') audio.resume(); }
  function tone(frequency, duration, type = 'sine', volume = .055, end = frequency) {
    if (!soundOn || !audio) return;
    try { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(frequency, audio.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(25, end), audio.currentTime + duration); g.gain.setValueAtTime(volume, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration); o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + duration); } catch {}
  }
  function announce(title, text, seconds = 2.8) {
    $('banner').querySelector('strong').textContent = title; $('banner').querySelector('span').textContent = text;
    $('banner').classList.add('show'); bannerLife = seconds; $('live').textContent = title + '. ' + text;
  }
  function start() { initAudio(); keys.clear(); touch.attack = false; touch.x = touch.y = 0; particles = []; game.start(); syncOverlays(); canvas.focus({ preventScroll: true }); }
  function pause() { if (game.mode === 'title' || game.mode === 'defeated') return; game.pause(); keys.clear(); touch.attack = false; touch.x = touch.y = 0; syncOverlays(); if (game.mode === 'paused') $('resume').focus(); else canvas.focus({ preventScroll: true }); }
  function syncOverlays() {
    $('titleOverlay').hidden = game.mode !== 'title'; $('pauseOverlay').hidden = game.mode !== 'paused'; $('deathOverlay').hidden = game.mode !== 'defeated';
    $('pause').setAttribute('aria-label', game.mode === 'paused' ? 'Resume game' : 'Pause game');
  }
  function updateHud() {
    const p = game.player, cache = [p.hp, game.wave, game.enemies.length, game.weaponIndex, game.mode].join('|');
    if (cache !== hudCache) {
      hudCache = cache;
      $('hearts').innerHTML = Array.from({ length: 12 }, (_, i) => '<span aria-hidden="true" class="heart' + (i >= p.hp ? ' empty' : '') + '">♥</span>').join('');
      $('hearts').setAttribute('aria-label', p.hp + ' of 12 hearts'); $('heartCount').textContent = p.hp + ' / 12 hearts';
      $('wave').textContent = String(game.wave).padStart(2, '0');
      $('remaining').textContent = game.mode === 'title' ? '4 challengers' : (game.enemies.length ? game.enemies.length + ' challenger' + (game.enemies.length === 1 ? '' : 's') : 'Wave cleared!');
      $('weapon').textContent = game.weapon.name; $('weapon').style.color = game.weapon.color;
      $('weaponIcon').textContent = ['╱', '╱', '☽', '⚔', '✧'][game.weaponIndex];
      $('weaponTier').textContent = 'Tier ' + (game.weaponIndex + 1) + ' of 5 · Power ' + game.weapon.damage;
      syncOverlays();
    }
    const ready = game.chi >= .999;
    $('chiFill').style.width = game.chi * 100 + '%'; $('chiStatus').textContent = ready ? 'READY' : Math.ceil((1 - game.chi) * 10) + 's';
    $('special').classList.toggle('ready', ready); $('special').disabled = !ready || game.mode !== 'playing';
    if (game.mode === 'defeated') $('deathTimer').textContent = Math.max(1, Math.ceil(game.deathTimer));
  }
  function handleEvents() {
    for (const e of game.events.splice(0)) {
      if (e.type === 'wave') announce('Wave ' + e.wave, e.wave === 1 ? 'Move, strike, and dodge. You’ve got this!' : e.count + ' giant challengers enter the dojo.');
      if (e.type === 'clear') { announce('Beautifully done!', game.weaponIndex < 4 ? 'Next weapon: ' + e.nextWeapon : 'Your next challenge awaits.'); tone(523, .3); tone(784, .5, 'sine', .035); }
      if (e.type === 'upgrade') { announce(e.weapon + ' unlocked', '+2 hearts · Jade Storm restored'); tone(660, .5, 'triangle', .045, 1100); }
      if (e.type === 'swing') tone(170, .12, 'triangle', .03, 65);
      if (e.type === 'hit') { makeParticles(e.x, e.y, 9, ['#ffe4a4', '#e4f3bc', '#a6cca4']); tone(105, .09, 'triangle', .045, 48); }
      if (e.type === 'special') { if (!reducedMotion) shake = 6; tone(150, .7, 'sine', .1, 750); announce('JADE STORM', 'Make some room!', 1.5); }
      if (e.type === 'hurt') { if (!reducedMotion) shake = 7; tone(180, .2, 'triangle', .08, 55); }
      if (e.type === 'heal') { tone(720, .3, 'sine', .05, 1040); makeParticles(game.player.x, game.player.y, 16, ['#ffba97', '#fff0b8']); }
      if (e.type === 'dash') tone(300, .15, 'sine', .025, 110);
      if (e.type === 'gameover') { $('deathStats').textContent = 'Wave ' + e.wave + ' · ' + e.score.toLocaleString() + ' points'; $('banner').classList.remove('show'); bannerLife = 0; syncOverlays(); }
      if (e.type === 'start') syncOverlays();
    }
  }
  function keyboardMove() { return { x: +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft')), y: +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp')) }; }
  function readInput() {
    const k = keyboardMove(); let x = k.x + touch.x, y = k.y + touch.y, attack = keys.has('KeyJ') || keys.has('Space') || touch.attack;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find(Boolean);
    if (pad) {
      if (!controllerConnected) { controllerConnected = true; $('controllerNote').textContent = 'Controller connected · A attack · Y special · B dodge · Start pause'; }
      const pressed = i => !!pad.buttons[i]?.pressed, fresh = i => pressed(i) && !padPrevious[i];
      const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      x += Math.abs(ax) > .18 ? ax : 0; y += Math.abs(ay) > .18 ? ay : 0;
      x += +pressed(15) - +pressed(14); y += +pressed(13) - +pressed(12);
      if (fresh(9)) { if (game.mode === 'title') start(); else pause(); }
      if (fresh(0) && game.mode === 'title') start();
      attack ||= pressed(0) || pressed(2);
      if (fresh(3)) game.special(); if (fresh(1)) game.dash(x, y);
      padPrevious = pad.buttons.map(b => b.pressed);
    } else { controllerConnected = false; padPrevious = []; }
    return { x, y, attack };
  }
  const controlKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyQ', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyP', 'Escape'];
  window.addEventListener('keydown', e => {
    if (!controlKeys.includes(e.code) && e.code !== 'Enter') return;
    // Leave keyboard activation of focused buttons to the browser.
    if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault(); initAudio(); keys.add(e.code);
    if (e.repeat) return;
    if (game.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) { start(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { pause(); return; }
    if (e.code === 'KeyQ' || e.code === 'KeyK') game.special();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { const m = keyboardMove(); game.dash(m.x, m.y); }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); if (game.mode === 'playing') { game.pause(); syncOverlays(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'playing') { keys.clear(); game.pause(); syncOverlays(); } });
  $('start').onclick = start; $('resume').onclick = pause; $('restart').onclick = start; $('pause').onclick = pause;
  $('special').onclick = () => { initAudio(); game.special(); canvas.focus({ preventScroll: true }); };
  $('sound').onclick = () => { soundOn = !soundOn; if (soundOn) initAudio(); $('sound').textContent = soundOn ? '♫' : '♪'; $('sound').setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on'); $('sound').style.opacity = soundOn ? '1' : '.55'; };
  const touchDirections = new Map();
  function touchMove() { touch.x = 0; touch.y = 0; for (const d of touchDirections.values()) { touch.x += d === 'right' ? 1 : d === 'left' ? -1 : 0; touch.y += d === 'down' ? 1 : d === 'up' ? -1 : 0; } }
  document.querySelectorAll('[data-dir]').forEach(button => {
    button.onpointerdown = e => { e.preventDefault(); button.setPointerCapture(e.pointerId); touchDirections.set(e.pointerId, button.dataset.dir); touchMove(); };
    button.onpointerup = button.onpointercancel = e => { touchDirections.delete(e.pointerId); touchMove(); };
  });
  $('touchAttack').onpointerdown = e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); touch.attack = true; };
  $('touchAttack').onpointerup = $('touchAttack').onpointercancel = () => touch.attack = false;
  $('touchDodge').onpointerdown = e => { e.preventDefault(); game.dash(touch.x, touch.y); };
  $('touchSpecial').onpointerdown = e => { e.preventDefault(); initAudio(); game.special(); };
  function tick(now) {
    const dt = Math.min((now - (lastTime || now)) / 1000, .05); lastTime = now;
    if (game.mode !== 'paused') time += dt;
    game.update(dt, readInput()); handleEvents(); updateHud();
    if (game.mode !== 'paused') {
      for (const p of particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; }
      particles = particles.filter(p => p.age < p.life); shake = Math.max(0, shake - dt * 30);
      if (bannerLife > 0) { bannerLife -= dt; if (bannerLife <= 0) $('banner').classList.remove('show'); }
    }
    render(); requestAnimationFrame(tick);
  }
  window.addEventListener('resize', resize); resize(); updateHud(); requestAnimationFrame(tick);
  // Read-only inspection for checking a game you are building.
  window.emberSnapshot = () => ({ mode: game.mode, hearts: game.player.hp, wave: game.wave, weapon: game.weapon.name, score: game.score, challengers: game.enemies.length, specialReady: game.chi >= .999, x: Math.round(game.player.x), y: Math.round(game.player.y) });
})();
