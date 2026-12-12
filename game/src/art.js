// art.js — every visual is drawn in code: the drowned tower, the Lantern
// Keeper, each enemy silhouette, and the little glyphs on cards and relics.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTowerBackdrop(ctx, W, H, time, mood = 'combat') {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'boss') { sky.addColorStop(0, '#1a0b14'); sky.addColorStop(0.55, '#2b1220'); sky.addColorStop(1, '#120a10'); }
  else if (mood === 'map') { sky.addColorStop(0, '#0d1226'); sky.addColorStop(0.6, '#182038'); sky.addColorStop(1, '#0b0e1a'); }
  else { sky.addColorStop(0, '#14101f'); sky.addColorStop(0.55, '#241a30'); sky.addColorStop(1, '#100c16'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // moon behind a rose window
  const mx = W * 0.78, my = 118;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 260);
  glow.addColorStop(0, 'rgba(255,233,184,0.5)');
  glow.addColorStop(1, 'rgba(255,233,184,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 260, my - 260, 520, 520);
  ctx.fillStyle = '#f5e3b8';
  ctx.beginPath(); ctx.arc(mx, my, 44, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,14,28,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(mx, my, 52, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(a) * 14, my + Math.sin(a) * 14);
    ctx.lineTo(mx + Math.cos(a) * 52, my + Math.sin(a) * 52);
    ctx.stroke();
  }

  // gothic arches, two depths
  for (const [depth, alpha, base] of [[0, 0.35, H * 0.86], [1, 0.6, H * 0.92]]) {
    ctx.fillStyle = `rgba(8,6,14,${alpha})`;
    const n = 7 - depth;
    for (let i = 0; i < n; i++) {
      const x = (i / n) * W + depth * 60 - 40;
      const w = W / n * 0.62;
      const top = 90 + depth * 70 + Math.sin(i * 2.3) * 24;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.lineTo(x, top + w * 0.5);
      ctx.quadraticCurveTo(x + w / 2, top - w * 0.42, x + w, top + w * 0.5);
      ctx.lineTo(x + w, base);
      ctx.lineTo(x + w * 0.78, base);
      ctx.lineTo(x + w * 0.78, top + w * 0.62);
      ctx.quadraticCurveTo(x + w / 2, top + w * 0.1, x + w * 0.22, top + w * 0.62);
      ctx.lineTo(x + w * 0.22, base);
      ctx.closePath(); ctx.fill();
    }
  }

  // hanging bells with ropes
  for (let i = 0; i < 5; i++) {
    const bx = 130 + i * 255 + Math.sin(i * 7.1) * 30;
    const by = 58 + (i % 3) * 34;
    const sway = Math.sin(time * 0.7 + i * 1.7) * 0.05;
    ctx.save();
    ctx.translate(bx, 0); ctx.rotate(sway);
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, by); ctx.stroke();
    drawBellShape(ctx, 0, by + 26, 30 + (i % 2) * 8, 'rgba(46,36,54,0.95)', 'rgba(232,182,76,0.5)');
    ctx.restore();
  }

  // flooded floor with reflections
  const floorY = H * 0.84;
  const water = ctx.createLinearGradient(0, floorY, 0, H);
  water.addColorStop(0, 'rgba(38,52,84,0.85)');
  water.addColorStop(1, 'rgba(10,12,24,0.95)');
  ctx.fillStyle = water;
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.strokeStyle = 'rgba(154,209,255,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = floorY + 8 + (i * 37) % (H - floorY - 14);
    const x = ((i * 173 + Math.sin(time * 0.6 + i) * 22) % W + W) % W;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 16, y); ctx.stroke();
  }

  // drifting embers
  for (let i = 0; i < 46; i++) {
    const speed = 12 + (i % 5) * 6;
    const x = ((i * 211 + time * speed * 0.4) % W + W) % W;
    const y = H - ((i * 97 + time * speed) % H);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + i * 2.1));
    ctx.fillStyle = `rgba(255,${150 + (i % 3) * 30},70,${0.5 * tw})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3), 0, 6.29); ctx.fill();
  }
}

export function drawBellShape(ctx, x, y, s, fill, rim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.85);
  ctx.quadraticCurveTo(0, -s * 1.05, s * 0.32, -s * 0.85);
  ctx.quadraticCurveTo(s * 0.42, -s * 0.1, s * 0.62, s * 0.55);
  ctx.lineTo(s * 0.72, s * 0.78);
  ctx.lineTo(-s * 0.72, s * 0.78);
  ctx.lineTo(-s * 0.62, s * 0.55);
  ctx.quadraticCurveTo(-s * 0.42, -s * 0.1, -s * 0.32, -s * 0.85);
  ctx.closePath(); ctx.fill();
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.fillStyle = rim || fill;
  ctx.beginPath(); ctx.arc(0, s * 0.9, Math.min(s * 0.16, 13), 0, 6.29); ctx.fill();
  ctx.restore();
}

// The Lantern Keeper: hooded cloak, brass lantern, a bell-knife.
export function drawHero(ctx, x, y, s, time, flash, lunge) {
  const bob = Math.sin(time * 2.1) * 4;
  const lean = lunge * 26;
  ctx.save();
  ctx.translate(x + lean, y + bob);
  ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 128, 62, 13, 0, 0, 6.29); ctx.fill();
  // cloak
  const cloak = ctx.createLinearGradient(0, -110, 0, 130);
  cloak.addColorStop(0, flash > 0.4 ? '#a33b3b' : '#3d4a7a');
  cloak.addColorStop(1, '#1c2340');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(52, -96, 46, -20);
  ctx.quadraticCurveTo(58, 70, 70, 126);
  ctx.quadraticCurveTo(30, 112, 8, 126);
  ctx.quadraticCurveTo(-16, 110, -38, 126);
  ctx.quadraticCurveTo(-62, 108, -72, 124);
  ctx.quadraticCurveTo(-52, 40, -44, -26);
  ctx.quadraticCurveTo(-48, -94, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.65)'; ctx.lineWidth = 3; ctx.stroke();
  // sash + bells on the belt
  ctx.fillStyle = '#8a2f3f';
  ctx.fillRect(-40, 18, 84, 15);
  for (let i = 0; i < 4; i++) drawBellShape(ctx, -30 + i * 21, 48, 8, '#e8b64c', '#8a6420');
  // hood and face shadow
  ctx.fillStyle = '#141a30';
  ctx.beginPath(); ctx.ellipse(4, -88, 30, 36, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(-6, -90, 3.4, 0, 6.29); ctx.arc(15, -90, 3.4, 0, 6.29); ctx.fill();
  // scarf
  ctx.fillStyle = '#c7503f';
  ctx.beginPath();
  ctx.moveTo(-30, -58); ctx.quadraticCurveTo(6, -44, 40, -56);
  ctx.quadraticCurveTo(52, -30, 34, -6); ctx.quadraticCurveTo(4, -26, -26, -34);
  ctx.closePath(); ctx.fill();
  // lantern arm (forward)
  const swing = Math.sin(time * 2.1) * 0.08 + lunge * 0.5;
  ctx.save();
  ctx.translate(38, -34); ctx.rotate(0.5 + swing);
  ctx.strokeStyle = '#2c3763'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(38, 26); ctx.stroke();
  const lx = 52, ly = 44;
  const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
  lg.addColorStop(0, 'rgba(255,190,80,0.85)');
  lg.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lx, ly, 66, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#0e0c14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(38, 26); ctx.lineTo(lx, ly - 20); ctx.stroke();
  ctx.fillStyle = '#2a2118';
  rr(ctx, lx - 14, ly - 20, 28, 40, 5); ctx.fill();
  ctx.fillStyle = '#ffcf7a';
  rr(ctx, lx - 9, ly - 14, 18, 28, 4); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(lx, ly, 5, 9 + Math.sin(time * 9) * 1.6, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // bell-knife in the other hand
  ctx.save();
  ctx.translate(-42, -18); ctx.rotate(-0.4 - lunge * 0.9);
  ctx.strokeStyle = '#2c3763'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, 34); ctx.stroke();
  ctx.strokeStyle = '#d8dee9'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-22, 34); ctx.lineTo(-52, 66); ctx.stroke();
  drawBellShape(ctx, -20, 30, 9, '#e8b64c', '#8a6420');
  ctx.restore();
  ctx.restore();
}

const SHAPE_DRAWERS = {
  rat(ctx, s, c) {
    body(ctx, s, c, () => { ctx.ellipse(0, 46, 58, 36, 0, 0, 6.29); });
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.ellipse(-56, 30, 26, 20, -0.4, 0, 6.29); ctx.fill(); // head
    ctx.beginPath(); ctx.arc(-48, 6, 13, 0, 6.29); ctx.arc(-66, 10, 11, 0, 6.29); ctx.fill(); // ears
    ctx.strokeStyle = c.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(54, 60); ctx.quadraticCurveTo(110, 78, 128, 34); ctx.stroke(); // tail
    eyes(ctx, -66, 26, 7); teeth(ctx, -78, 44, 3);
    drawBellShape(ctx, 6, 6, 15, '#c9a24d', '#7a5c1e');
  },
  imp(ctx, s, c) {
    body(ctx, s, c, () => { ctx.ellipse(0, 34, 40, 52, 0, 0, 6.29); });
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.arc(0, -34, 30, 0, 6.29); ctx.fill();
    for (const d of [-1, 1]) { // horns + wings
      ctx.beginPath(); ctx.moveTo(d * 22, -56); ctx.quadraticCurveTo(d * 52, -86, d * 44, -40); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.wing;
      ctx.beginPath(); ctx.moveTo(d * 34, -6); ctx.quadraticCurveTo(d * 96, -44, d * 88, 22);
      ctx.quadraticCurveTo(d * 60, 6, d * 38, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.dark;
    }
    eyes(ctx, -11, -36, 6); eyes(ctx, 11, -36, 6, true); teeth(ctx, 0, -16, 5);
  },
  hound(ctx, s, c) {
    body(ctx, s, c, () => { ctx.ellipse(6, 40, 62, 34, 0, 0, 6.29); });
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.ellipse(-58, 14, 30, 22, 0.3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-44, -4); ctx.lineTo(-34, -36); ctx.lineTo(-22, -2); ctx.closePath(); ctx.fill();
    for (const lx of [-38, -16, 36, 56]) ctx.fillRect(lx, 62, 11, 44);
    ctx.strokeStyle = c.dark; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(64, 26); ctx.quadraticCurveTo(104, 2, 98, -34); ctx.stroke();
    flameMane(ctx, -30, -6);
    eyes(ctx, -70, 8, 6); teeth(ctx, -84, 28, 4);
  },
  acolyte(ctx, s, c) { robed(ctx, s, c, '#274b5e', '#7fd4c1'); },
  cantor(ctx, s, c) { robed(ctx, s, c, '#5e4a27', '#ffe9a8'); },
  archivist(ctx, s, c) { robed(ctx, s, c, '#2c355e', '#9ad1ff', true); },
  wraith(ctx, s, c) {
    ctx.fillStyle = c.wing;
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.quadraticCurveTo(56, -70, 48, 10);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(40 - i * 20, 96 + (i % 2) * 26, 22 - i * 20, 60);
    ctx.quadraticCurveTo(-52, -10, -44, -64);
    ctx.quadraticCurveTo(-30, -92, 0, -92);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0c0a16';
    ctx.beginPath(); ctx.ellipse(0, -52, 24, 30, 0, 0, 6.29); ctx.fill();
    eyes(ctx, -9, -56, 5); eyes(ctx, 9, -56, 5, true);
    ctx.strokeStyle = c.light; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -32, 7, 12, 0, 0, 6.29); ctx.stroke();
    for (const d of [-1, 1]) { // mirror shards
      ctx.fillStyle = 'rgba(190,220,255,0.75)';
      ctx.beginPath(); ctx.moveTo(d * 58, -30); ctx.lineTo(d * 78, 6); ctx.lineTo(d * 50, 22); ctx.closePath(); ctx.fill();
    }
  },
  revenant(ctx, s, c) {
    body(ctx, s, c, () => { ctx.ellipse(0, 30, 44, 66, 0, 0, 6.29); });
    ctx.fillStyle = c.dark;
    ctx.beginPath(); ctx.arc(0, -52, 26, 0, 6.29); ctx.fill();
    ctx.strokeStyle = c.dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { // thorn branches
      const a = -2.4 + i * 0.55;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, -60 + Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 62, -60 + Math.sin(a) * 58); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 44, -60 + Math.sin(a) * 40);
      ctx.lineTo(Math.cos(a + 0.5) * 66, -60 + Math.sin(a + 0.5) * 66); ctx.stroke();
    }
    eyes(ctx, -9, -54, 5); eyes(ctx, 9, -54, 5, true);
    ctx.strokeStyle = '#9be15d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(14, -34); ctx.stroke();
  },
  knight(ctx, s, c) {
    body(ctx, s, c, () => { rr(ctx, -46, -30, 92, 118, 16); });
    ctx.fillStyle = c.dark;
    rr(ctx, -30, -96, 60, 66, 14); ctx.fill();
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(-24, -66, 48, 9);
    eyes(ctx, -11, -61, 4); eyes(ctx, 11, -61, 4, true);
    ctx.fillStyle = '#a33b3b'; // plume
    ctx.beginPath(); ctx.moveTo(0, -96); ctx.quadraticCurveTo(44, -128, 58, -84); ctx.quadraticCurveTo(26, -96, 0, -84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.light; // shield with bell sigil
    ctx.beginPath(); ctx.moveTo(-84, -34); ctx.lineTo(-38, -34); ctx.lineTo(-38, 44);
    ctx.quadraticCurveTo(-61, 76, -84, 44); ctx.closePath(); ctx.fill();
    drawBellShape(ctx, -61, 8, 17, '#3a2c1c', '#e8b64c');
    ctx.strokeStyle = '#d8dee9'; ctx.lineWidth = 7; ctx.lineCap = 'round'; // rusted sword
    ctx.beginPath(); ctx.moveTo(52, 30); ctx.lineTo(96, -44); ctx.stroke();
    ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(38, 18); ctx.lineTo(64, 40); ctx.stroke();
  },
  golem(ctx, s, c) {
    drawBellShape(ctx, 0, -6, 78, c.body, c.light);
    ctx.fillStyle = c.dark;
    ctx.fillRect(-58, 66, 30, 44); ctx.fillRect(28, 66, 30, 44);
    ctx.strokeStyle = c.dark; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(-96, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, -10); ctx.lineTo(96, 58); ctx.stroke();
    eyes(ctx, -20, -34, 8); eyes(ctx, 20, -34, 8, true);
    ctx.strokeStyle = '#0c0a12'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-30, 6); ctx.lineTo(30, 6); ctx.stroke();
    for (let i = 0; i < 5; i++) teeth(ctx, -24 + i * 12, 6, 1);
  },
  choir(ctx, s, c) {
    body(ctx, s, c, () => { ctx.ellipse(0, 26, 74, 78, 0, 0, 6.29); });
    for (let i = 0; i < 9; i++) { // many mouths
      const a = i * 2.4, r = 18 + (i % 3) * 22;
      const x = Math.cos(a) * r, y = 10 + Math.sin(a) * r * 0.9;
      ctx.fillStyle = '#160a10';
      ctx.beginPath(); ctx.ellipse(x, y, 15, 10 + (i % 2) * 5, a, 0, 6.29); ctx.fill();
      teeth(ctx, x, y - 8, 3);
    }
    eyes(ctx, -26, -62, 7); eyes(ctx, 26, -62, 7, true); eyes(ctx, 0, -84, 6, true);
  },
  mother(ctx, s, c) {
    // a vast bell for a dress, a pale face, arms like ropes of smaller bells
    drawBellShape(ctx, 0, 34, 104, c.body, c.light);
    ctx.fillStyle = '#e9dcc4';
    ctx.beginPath(); ctx.ellipse(0, -86, 30, 38, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#241a30';
    ctx.beginPath(); ctx.ellipse(0, -112, 38, 22, 0, 3.14, 6.29); ctx.fill();
    ctx.fillStyle = '#241a30';
    ctx.beginPath(); ctx.arc(-11, -88, 4.6, 0, 6.29); ctx.arc(11, -88, 4.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a2f3f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -64, 8, 13, 0, 0, 6.29); ctx.stroke();
    for (const d of [-1, 1]) {
      ctx.strokeStyle = c.dark; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(d * 44, -52); ctx.quadraticCurveTo(d * 108, -20, d * 118, 44); ctx.stroke();
      for (let i = 0; i < 3; i++) drawBellShape(ctx, d * (86 + i * 18), 6 + i * 30, 13 - i * 2, '#c9a24d', '#7a5c1e');
    }
    for (let i = 0; i < 7; i++) drawBellShape(ctx, -72 + i * 24, 108, 11, '#c9a24d', '#7a5c1e');
  },
};

function body(ctx, s, c, path) {
  ctx.fillStyle = c.body;
  ctx.beginPath(); path(); ctx.fill();
  ctx.strokeStyle = c.light; ctx.lineWidth = 3; ctx.stroke();
}
function eyes(ctx, x, y, r, single = false) {
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 6.29); ctx.fill();
  if (!single) { /* paired by caller */ }
}
function teeth(ctx, x, y, n) {
  ctx.fillStyle = '#f2ead8';
  for (let i = 0; i < n; i++) {
    const tx = x + (i - (n - 1) / 2) * 11;
    ctx.beginPath(); ctx.moveTo(tx - 4, y); ctx.lineTo(tx + 4, y); ctx.lineTo(tx, y + 11); ctx.closePath(); ctx.fill();
  }
}
function flameMane(ctx, x, y) {
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#e06c2f' : '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x + i * 13, y + 16);
    ctx.quadraticCurveTo(x + i * 13 + 12, y - 26 - (i % 3) * 10, x + i * 13 + 20, y + 18);
    ctx.closePath(); ctx.fill();
  }
}
function robed(ctx, s, c, robe, trim, book = false) {
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.quadraticCurveTo(48, -58, 42, 6);
  ctx.quadraticCurveTo(56, 74, 64, 108);
  ctx.lineTo(-64, 108);
  ctx.quadraticCurveTo(-50, 40, -42, -8);
  ctx.quadraticCurveTo(-44, -62, 0, -84);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#0e1420';
  ctx.beginPath(); ctx.ellipse(0, -56, 25, 30, 0, 0, 6.29); ctx.fill();
  eyes(ctx, -9, -58, 5); eyes(ctx, 9, -58, 5, true);
  ctx.strokeStyle = trim; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-30, 26); ctx.lineTo(30, 26); ctx.stroke();
  drawBellShape(ctx, 0, 52, 15, '#c9a24d', '#7a5c1e');
  if (book) {
    ctx.fillStyle = '#e9dcc4';
    rr(ctx, 34, -6, 52, 66, 4); ctx.fill();
    ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#5a4a30'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(42, 8 + i * 11); ctx.lineTo(78, 8 + i * 11); ctx.stroke(); }
  }
}

export function drawEnemy(ctx, enemy, x, y, time) {
  const s = enemy.scale * 0.92;
  const bob = Math.sin(time * 1.8 + enemy.bobSeed) * 5;
  const lungeX = -enemy.lunge * 44;
  const shakeX = enemy.shake > 0 ? Math.sin(time * 70) * 5 * enemy.shake : 0;
  const alpha = enemy.dead ? Math.max(0, 1 - enemy.deathT * 1.4) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + lungeX + shakeX, y + bob + (enemy.dead ? enemy.deathT * 26 : 0));
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 116, 66, 13, 0, 0, 6.29); ctx.fill();
  const h = enemy.hue;
  const colors = enemy.flash > 0.35
    ? { body: '#f2f2f2', dark: '#c9c9c9', light: '#ffffff', wing: '#e2e2e2' }
    : {
        body: `hsl(${h} 34% 30%)`, dark: `hsl(${h} 38% 19%)`,
        light: `hsl(${h} 55% 58%)`, wing: `hsla(${h} 45% 42% / 0.75)`,
      };
  (SHAPE_DRAWERS[enemy.shape] || SHAPE_DRAWERS.imp)(ctx, s, colors);
  ctx.restore();
}

// Small glyphs for cards, relics, potions, map nodes and intents.
export function drawGlyph(ctx, kind, x, y, s, color = '#ffd98a') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = (pts, close = false, fill = false) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    if (close) ctx.closePath();
    if (fill) ctx.fill(); else ctx.stroke();
  };
  switch (kind) {
    case 'flame': P([[0, -14], [8, -2], [6, 9], [0, 14], [-6, 9], [-8, -2], [-3, -7]], true, true); break;
    case 'shield': P([[0, -14], [11, -9], [11, 2], [0, 14], [-11, 2], [-11, -9]], true); P([[0, -8], [0, 9]]); break;
    case 'spark': P([[3, -14], [-6, 2], [0, 2], [-3, 14], [7, -3], [1, -3]], true, true); break;
    case 'fangs': P([[-10, -10], [-6, 12], [-2, -10]], true, true); P([[2, -10], [6, 12], [10, -10]], true, true); break;
    case 'wave': for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-8 + i * 8, 0, 7, 3.4, 6.0); ctx.stroke(); } break;
    case 'bell': drawBellShape(ctx, 0, 2, 15, color, color); break;
    case 'drop': P([[0, -14], [8, 2], [6, 10], [0, 14], [-6, 10], [-8, 2]], true, true); break;
    case 'mark': ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 6.29); ctx.fill(); break;
    case 'mist': for (let i = 0; i < 3; i++) P([[-12, -6 + i * 7], [-4, -10 + i * 7], [4, -2 + i * 7], [12, -6 + i * 7]]); break;
    case 'venom': P([[0, -14], [7, -4], [10, 6], [4, 13], [-4, 13], [-10, 6], [-7, -4]], true); ctx.beginPath(); ctx.arc(-3, 2, 2.2, 0, 6.29); ctx.arc(4, 7, 1.8, 0, 6.29); ctx.fill(); break;
    case 'fist': rr(ctx, -9, -6, 18, 16, 5); ctx.stroke(); P([[-9, -6], [-9, -12], [9, -12], [9, -6]]); break;
    case 'coin': ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 6.29); ctx.stroke(); break;
    case 'eye': P([[-13, 0], [-5, -9], [5, -9], [13, 0], [5, 9], [-5, 9]], true); ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.29); ctx.fill(); break;
    case 'thorn': P([[0, 14], [0, -14]]); P([[0, 2], [-10, -6]]); P([[0, -4], [10, -12]]); P([[0, 8], [9, 1]]); break;
    case 'heart': P([[0, 13], [-12, 1], [-9, -9], [-3, -11], [0, -5], [3, -11], [9, -9], [12, 1]], true, true); break;
    case 'blade': P([[-6, 8], [8, -10], [13, -13], [11, -6], [-2, 12]], true, true); P([[-11, 3], [-3, 11]]); P([[-9, 13], [-13, 15]]); break;
    case 'veil': P([[-12, 12], [-8, -12], [0, -6], [8, -12], [12, 12], [4, 7], [-4, 7]], true); break;
    case 'mirror': ctx.beginPath(); ctx.ellipse(0, -3, 9, 12, 0, 0, 6.29); ctx.stroke(); P([[0, 9], [0, 15]]); P([[-6, 15], [6, 15]]); break;
    case 'crown': P([[-13, 10], [-13, -6], [-6, 2], [0, -12], [6, 2], [13, -6], [13, 10]], true, true); break;
    case 'lantern': rr(ctx, -8, -10, 16, 22, 3); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 1, 3.4, 6, 0, 0, 6.29); ctx.fill(); P([[0, -10], [0, -15]]); break;
    case 'sword': P([[-9, 11], [8, -10]]); P([[4, -13], [12, -12], [11, -4]]); P([[-12, 4], [-4, 12]]); break;
    case 'buff': P([[0, 13], [0, -11]]); P([[-8, -3], [0, -12], [8, -3]]); break;
    case 'skull': ctx.beginPath(); ctx.arc(0, -3, 10, 0, 6.29); ctx.stroke(); P([[-5, 6], [-5, 13], [5, 13], [5, 6]]); ctx.beginPath(); ctx.arc(-4, -3, 2.4, 0, 6.29); ctx.arc(4, -3, 2.4, 0, 6.29); ctx.fill(); break;
    case 'summon': ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.29); ctx.stroke(); break;
    default: ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}
