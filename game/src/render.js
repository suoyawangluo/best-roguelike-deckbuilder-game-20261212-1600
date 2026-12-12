// render.js — draws every screen and reports clickable regions ("hits").
// The cover screenshot is the combat screen, so it carries the whole game
// at a glance: hand, energy orb, deck piles, enemy intents, relics, potions.

import { resolveCard, relicDef, potionDef } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_META, availableNodes } from './run.js';
import { previewDamage, aliveEnemies, HERO_ANCHOR } from './combat.js';
import { rr, drawTowerBackdrop, drawHero, drawEnemy, drawGlyph, drawBellShape } from './art.js';

export const W = 1280;
export const H = 720;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';
const RARITY_COLOR = { starter: '#8d99b5', common: '#c8d2e0', uncommon: '#4fc7c0', rare: '#e8b64c' };
const TYPE_COLOR = { attack: '#c7503f', skill: '#3f6fc7', power: '#8a4fc7' };

function text(ctx, str, x, y, size, color = '#f2ead8', align = 'center', font = SANS, weight = 'bold') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, lineH, size, color, align = 'center') {
  ctx.font = `${size}px ${SANS}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, SANS, 'normal'));
  return lines.length;
}
function panel(ctx, x, y, w, h, fill = 'rgba(16,13,26,0.88)', stroke = 'rgba(232,182,76,0.55)') {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
function button(ctx, hits, x, y, w, h, label, action, data, opts = {}) {
  const hover = opts.hover;
  rr(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#3a3a44'); grad.addColorStop(1, '#26262e'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#e06c4f' : '#c7503f'); grad.addColorStop(1, hover ? '#b23a2a' : '#93301f'); }
  else { grad.addColorStop(0, hover ? '#3d4a7a' : '#2c3763'); grad.addColorStop(1, hover ? '#2c3763' : '#1c2340'); }
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#555' : '#e8b64c'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#999' : '#fff3cf');
  if (!opts.disabled) hits.push({ x, y, w, h, action, data });
}
const inside = (m, x, y, w, h) => m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;

export function drawCard(ctx, entry, x, y, w, h, opts = {}) {
  const card = resolveCard(entry);
  const lift = opts.hover ? -26 : 0;
  const scale = opts.hover ? 1.07 : 1;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + lift);
  ctx.rotate(opts.angle || 0);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
  // shadow + body
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 4, 8, w, h, 14); ctx.fill();
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
  bodyGrad.addColorStop(0, '#2e2742');
  bodyGrad.addColorStop(0.45, '#211b33');
  bodyGrad.addColorStop(1, '#171226');
  rr(ctx, 0, 0, w, h, 14);
  ctx.fillStyle = bodyGrad; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd166' : RARITY_COLOR[card.rarity];
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.stroke();
  if (opts.selected) {
    ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 11;
    rr(ctx, -4, -4, w + 8, h + 8, 17); ctx.stroke();
  }
  // name banner
  ctx.fillStyle = TYPE_COLOR[card.type];
  rr(ctx, 7, 7, w - 14, 30, 8); ctx.fill();
  text(ctx, card.name, 42, 23, card.name.length > 15 ? 13 : card.name.length > 12 ? 14.5 : 16, '#fff8e6', 'left');
  // cost orb
  const orb = ctx.createRadialGradient(14, 14, 2, 20, 20, 22);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(1, '#c9862b');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(20, 20, 17, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5a3c10'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `${card.cost}`, 20, 21, 20, '#3a2606');
  // art window
  const artGrad = ctx.createLinearGradient(0, 44, 0, 44 + h * 0.36);
  artGrad.addColorStop(0, '#3a2c50'); artGrad.addColorStop(1, '#1d1630');
  rr(ctx, 10, 44, w - 20, h * 0.36, 9);
  ctx.fillStyle = artGrad; ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  // little tower scene inside the art
  ctx.save();
  rr(ctx, 10, 44, w - 20, h * 0.36, 9); ctx.clip();
  ctx.fillStyle = 'rgba(245,227,184,0.8)';
  ctx.beginPath(); ctx.arc(w - 34, 62, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(10,8,18,0.75)';
  for (let i = 0; i < 3; i++) {
    const ax = 16 + i * (w / 3);
    ctx.beginPath();
    ctx.moveTo(ax, 44 + h * 0.36); ctx.lineTo(ax, 78);
    ctx.quadraticCurveTo(ax + 17, 58, ax + 34, 78);
    ctx.lineTo(ax + 34, 44 + h * 0.36); ctx.closePath(); ctx.fill();
  }
  drawGlyph(ctx, card.art, w / 2, 44 + h * 0.18, Math.min(54, w * 0.36),
    card.type === 'attack' ? '#ffb347' : card.type === 'power' ? '#d8b4ff' : '#9ad1ff');
  ctx.restore();
  // type + rarity line
  text(ctx, `${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}`, w / 2, 52 + h * 0.36, 11.5, RARITY_COLOR[card.rarity]);
  // rules text, with live damage preview when it differs
  let body = card.text;
  if (opts.preview != null) body = body.replace(/Deal \d+/, `Deal ${opts.preview}`);
  wrap(ctx, body, w / 2, 74 + h * 0.36, w - 22, 17.5, 14.5, '#f2ead8');
  if (card.retain) text(ctx, 'RETAIN', w / 2, h - 14, 11, '#9ad1ff');
  if (card.ethereal) text(ctx, 'ETHEREAL', w / 2, h - 14, 11, '#d8b4ff');
  if (opts.unaffordable) {
    rr(ctx, 0, 0, w, h, 14);
    ctx.fillStyle = 'rgba(8,6,14,0.55)'; ctx.fill();
  }
  ctx.restore();
}

function statusChips(ctx, x, y, items, align = 'center') {
  const shown = items.filter(([, v]) => v > 0);
  if (!shown.length) return;
  const widths = shown.map(([label, v]) => 34 + `${label} ${v}`.length * 7.5);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let cx = align === 'center' ? x - total / 2 : x;
  shown.forEach(([label, v, color], i) => {
    rr(ctx, cx, y, widths[i], 24, 12);
    ctx.fillStyle = 'rgba(10,8,18,0.85)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${label} ${v}`, cx + widths[i] / 2, y + 13, 13, color);
    cx += widths[i] + 6;
  });
}

function hpBar(ctx, x, y, w, hp, maxHp, block = 0) {
  rr(ctx, x, y, w, 20, 9);
  ctx.fillStyle = 'rgba(8,6,14,0.85)'; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 16, 7);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, frac > 0.35 ? '#c7503f' : '#e02f2f');
    g.addColorStop(1, frac > 0.35 ? '#e8834f' : '#ff5252');
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(242,234,216,0.7)'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, 20, 9); ctx.stroke();
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 11, 14, '#fff8e6');
  if (block > 0) {
    ctx.fillStyle = '#3f6fc7';
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 17, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#cfe4ff'; ctx.lineWidth = 2; ctx.stroke();
    drawGlyph(ctx, 'shield', x - 4, y + 10, 19, '#eaf4ff');
    text(ctx, `${block}`, x + 24, y + 11, 15, '#cfe4ff', 'left');
  }
}

function topBar(ctx, run, hits, ui) {
  ctx.fillStyle = 'rgba(10,8,18,0.82)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(232,182,76,0.5)';
  ctx.fillRect(0, 54, W, 2);
  drawGlyph(ctx, 'heart', 34, 27, 30, '#ff7a7a');
  text(ctx, `${run.hp} / ${run.maxHp}`, 56, 28, 20, '#fff3cf', 'left');
  drawGlyph(ctx, 'coin', 176, 27, 28, '#ffd166');
  text(ctx, `${run.gold}`, 196, 28, 20, '#ffd166', 'left');
  text(ctx, run.floor < 0 ? 'THE DROWNED STAIR' : `FLOOR ${run.floor + 1} OF 9`, 300, 28, 16, '#b8c7ff', 'left');
  // relics
  run.relics.forEach((id, i) => {
    const x = 520 + i * 46;
    const hover = inside(ui.mouse, x - 20, 6, 40, 42);
    ctx.fillStyle = hover ? 'rgba(232,182,76,0.3)' : 'rgba(46,39,66,0.9)';
    ctx.beginPath(); ctx.arc(x, 27, 20, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 1.8; ctx.stroke();
    drawGlyph(ctx, relicDef(id).art, x, 27, 26, '#ffd98a');
    if (hover) ui.tooltip = `${relicDef(id).name} — ${relicDef(id).text}`;
  });
  // potions
  for (let i = 0; i < 3; i++) {
    const x = 880 + i * 50;
    const id = run.potions[i];
    const targeting = run.combat && run.combat.potionTargeting === i;
    rr(ctx, x - 21, 6, 42, 42, 10);
    ctx.fillStyle = targeting ? 'rgba(255,209,102,0.4)' : 'rgba(46,39,66,0.9)'; ctx.fill();
    ctx.strokeStyle = id ? '#9be15d' : 'rgba(120,120,140,0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    if (id) {
      drawGlyph(ctx, potionDef(id).art, x, 27, 28, '#c9f2a8');
      const hover = inside(ui.mouse, x - 21, 6, 42, 42);
      if (hover) ui.tooltip = `${potionDef(id).name} — ${potionDef(id).text}${run.screen === 'combat' ? ' (click to use)' : ''}`;
      if (run.screen === 'combat') hits.push({ x: x - 21, y: 6, w: 42, h: 42, action: 'potion', data: i });
    }
  }
  const deckHover = inside(ui.mouse, 1032, 8, 96, 38);
  button(ctx, hits, 1032, 8, 96, 38, `DECK ${run.deck.length}`, 'deck', null, { hover: deckHover, size: 15 });
  const soundHover = inside(ui.mouse, 1136, 8, 66, 38);
  button(ctx, hits, 1136, 8, 66, 38, ui.muted ? 'MUTED' : 'SOUND', 'sound', null, { hover: soundHover, size: 12.5 });
  const helpHover = inside(ui.mouse, 1210, 8, 54, 38);
  button(ctx, hits, 1210, 8, 54, 38, '?', 'help', null, { hover: helpHover, size: 18 });
}

function drawTitle(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'combat');
  drawHero(ctx, 330, 400, 1.25, ui.time, 0, 0);
  const mother = { shape: 'mother', hue: 38, scale: 1.65, flash: 0, lunge: 0, shake: 0, bobSeed: 2, dead: false, deathT: 0 };
  drawEnemy(ctx, mother, 960, 380, ui.time);
  text(ctx, 'ASHBOUND', W / 2, 128, 92, '#ffe9a8', 'center', SERIF);
  text(ctx, 'R E L I Q U A R Y', W / 2, 196, 52, '#f2ead8', 'center', SERIF);
  drawBellShape(ctx, W / 2, 252, 26, '#c9a24d', '#7a5c1e');
  wrap(ctx, 'Climb the drowned bell tower. Build a deck from ember and iron, read what the dark intends to do, and silence the Mother of Bells.',
    W / 2, 306, 720, 26, 19, '#d8d2c4');
  const beginHover = inside(ui.mouse, W / 2 - 170, 420, 340, 68);
  button(ctx, hits, W / 2 - 170, 420, 340, 68, 'BEGIN THE CLIMB', 'begin', null, { hover: beginHover, primary: true, size: 25 });
  const helpHover = inside(ui.mouse, W / 2 - 120, 504, 240, 50);
  button(ctx, hits, W / 2 - 120, 504, 240, 50, 'HOW TO PLAY', 'help', null, { hover: helpHover, size: 18 });
  text(ctx, '38 cards · 12 relics · branching map of 9 floors · elites, shops, rests and strange bargains', W / 2, 606, 16, '#9ad1ff');
  text(ctx, 'Mouse or keys 1-9 to play cards · Enter ends the turn · every run is a new road', W / 2, 638, 15, '#b8b2a4');
  text(ctx, `seed ${run.seed}`, W / 2, 688, 13, '#6f6a7d');
}

function drawMap(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'map');
  topBar(ctx, run, hits, ui);
  text(ctx, 'THE ROAD UP', W / 2, 92, 40, '#ffe9a8', 'center', SERIF);
  text(ctx, run.floor < 0 ? 'Choose where your climb begins.' : 'The bells toll above. Choose the next room.',
    W / 2, 126, 17, '#d8d2c4');
  const pos = (node) => ({
    x: 250 + node.x * 780,
    y: node.floor === 8 ? 182 : 604 - node.floor * 52,
  });
  const available = new Set(availableNodes(run));
  // roads
  for (const row of run.map) for (const node of row) {
    const a = pos(node);
    for (const nextIndex of node.next) {
      const above = run.map[node.floor + 1][nextIndex];
      const b = pos(above);
      const traveled = node.visited && above.visited;
      const open = available.has(above) && (run.node === node || run.floor < 0);
      ctx.strokeStyle = traveled ? 'rgba(255,209,102,0.95)' : open ? 'rgba(154,209,255,0.8)' : 'rgba(150,150,180,0.32)';
      ctx.lineWidth = traveled || open ? 4 : 2.4;
      ctx.setLineDash(open ? [8, 7] : []);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of run.map) for (const node of row) {
    const p = pos(node);
    const meta = NODE_META[node.type];
    const isAvailable = available.has(node);
    const isCurrent = run.node === node;
    const r = node.type === 'boss' ? 40 : 27;
    if (isAvailable) {
      const pulse = 1 + Math.sin(ui.time * 4) * 0.14;
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse + 7, 0, 6.29); ctx.stroke();
    }
    const grad = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, r);
    grad.addColorStop(0, node.visited ? '#5a4a2c' : '#2e2742');
    grad.addColorStop(1, '#14101f');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffd166' : meta.color;
    ctx.lineWidth = isCurrent ? 5 : 3;
    ctx.stroke();
    drawGlyph(ctx, meta.icon, p.x, p.y, node.type === 'boss' ? 52 : 34, node.visited && !isCurrent ? '#8d8574' : meta.color);
    if (node.type === 'boss') text(ctx, 'MOTHER OF BELLS', p.x + 150, p.y + 2, 16, '#ff9a9a', 'left');
    if (isAvailable) {
      const hover = Math.hypot(ui.mouse.x - p.x, ui.mouse.y - p.y) < r + 10;
      if (hover) ui.tooltip = `${meta.label} — floor ${node.floor + 1}`;
      hits.push({ x: p.x - r - 6, y: p.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', data: node });
    }
  }
  if (run.node) {
    const p = pos(run.node);
    drawGlyph(ctx, 'lantern', p.x + 40, p.y - 34, 34, '#ffd98a');
    text(ctx, 'YOU', p.x + 40, p.y - 58, 13, '#ffd98a');
  }
  // legend
  panel(ctx, 44, 176, 168, 300);
  text(ctx, 'ROOMS', 128, 204, 17, '#ffe9a8');
  Object.values(NODE_META).forEach((meta, i) => {
    const y = 240 + i * 34;
    drawGlyph(ctx, meta.icon, 76, y, 26, meta.color);
    text(ctx, meta.label, 98, y + 1, 15, '#f2ead8', 'left');
  });
  panel(ctx, 1068, 176, 168, 300);
  text(ctx, 'YOUR DECK', 1152, 204, 17, '#ffe9a8');
  const counts = { attack: 0, skill: 0, power: 0 };
  for (const entry of run.deck) counts[resolveCard(entry).type]++;
  text(ctx, `${run.deck.length} cards`, 1152, 244, 20, '#fff3cf');
  text(ctx, `${counts.attack} attacks`, 1152, 282, 15, '#ff9a8a');
  text(ctx, `${counts.skill} skills`, 1152, 310, 15, '#9ad1ff');
  text(ctx, `${counts.power} powers`, 1152, 338, 15, '#d8b4ff');
  text(ctx, `${run.relics.length} relics`, 1152, 378, 15, '#ffd98a');
  text(ctx, `${run.potions.length} potions`, 1152, 406, 15, '#c9f2a8');
  wrap(ctx, 'Elites guard relics. Rests heal or upgrade. The road you skip is gone.', 1152, 444, 150, 19, 13, '#b8b2a4');
}

function intentBubble(ctx, enemy, x, y, time) {
  const intent = enemy.intent;
  if (!intent) return;
  const label = intentLabel(intent);
  const w = 58 + label.length * 11;
  const bob = Math.sin(time * 3 + enemy.bobSeed) * 3;
  const dangerous = (intent.kind === 'attack' && intent.shown * (intent.hits || 1) >= 14) || intent.kind === 'toll';
  rr(ctx, x - w / 2, y + bob, w, 44, 14);
  ctx.fillStyle = dangerous ? 'rgba(120,22,22,0.92)' : 'rgba(16,13,26,0.92)';
  ctx.fill();
  ctx.strokeStyle = dangerous ? '#ff5252' : '#e8b64c'; ctx.lineWidth = 2.4; ctx.stroke();
  const glyph = intent.kind === 'attack' || intent.kind === 'toll' ? 'sword'
    : intent.kind === 'block' ? 'shield' : intent.kind === 'buff' ? 'buff'
    : intent.kind === 'summon' ? 'summon' : 'skull';
  drawGlyph(ctx, glyph, x - w / 2 + 24, y + 22 + bob, 30, dangerous ? '#ffb3b3' : '#ffd98a');
  text(ctx, label, x + 14, y + 23 + bob, 19, '#fff8e6');
  text(ctx, 'INTENT', x, y - 12 + bob, 10.5, dangerous ? '#ff9a9a' : '#b8b2a4');
}

function drawCombat(ctx, run, hits, ui) {
  const c = run.combat;
  drawTowerBackdrop(ctx, W, H, ui.time, c.kind === 'boss' ? 'boss' : 'combat');
  topBar(ctx, run, hits, ui);
  text(ctx, c.kind === 'boss' ? 'THE MOTHER OF BELLS' : c.kind === 'elite' ? 'ELITE — A RELIC GUARDS THIS ROOM' : `FLOOR ${run.floor + 1} · TURN ${c.turn}`,
    W / 2, 82, 19, c.kind === 'boss' ? '#ff9a9a' : '#b8c7ff', 'center', SERIF);

  // hero
  drawHero(ctx, HERO_ANCHOR.x, HERO_ANCHOR.y, 1.12, ui.time, c.heroFlash, c.heroLunge);
  statusChips(ctx, HERO_ANCHOR.x, HERO_ANCHOR.y + 118, [
    ['STR', c.str, '#ffb347'], ['DEX', c.dex, '#9ad1ff'], ['THORNS', c.thorns, '#9be15d'],
    ['VULN', c.vuln, '#ff9ad5'], ['WEAK', c.weak, '#b8c7ff'], ['POISON', c.poison, '#9be15d'],
  ]);
  text(ctx, 'LANTERN KEEPER', HERO_ANCHOR.x, HERO_ANCHOR.y + 156, 15, '#ffe9a8');
  hpBar(ctx, HERO_ANCHOR.x - 88, HERO_ANCHOR.y + 166, 176, run.hp, run.maxHp, c.block);

  // enemies
  const alive = c.enemies;
  const spread = alive.length === 1 ? [880] : alive.length === 2 ? [725, 985] : [620, 845, 1070];
  alive.forEach((enemy, i) => {
    const x = spread[Math.min(i, spread.length - 1)] + (i >= 3 ? (i - 2) * 60 : 0);
    const y = 306;
    enemy._x = x; enemy._y = y;
    const targeting = (c.selected >= 0 || c.potionTargeting >= 0) && !enemy.dead && c.phase === 'player';
    if (targeting) {
      ctx.strokeStyle = `rgba(255,82,82,${0.65 + Math.sin(ui.time * 6) * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, y + 118, 86 * enemy.scale, 20, 0, 0, 6.29); ctx.stroke();
    }
    drawEnemy(ctx, enemy, x, y, ui.time);
    if (!enemy.dead) {
      intentBubble(ctx, enemy, x, Math.max(68, y - 168 * enemy.scale - 34), ui.time);
      statusChips(ctx, x, y + 116, [
        ['STR', enemy.str, '#ffb347'], ['VULN', enemy.vuln, '#ff9ad5'],
        ['WEAK', enemy.weak, '#b8c7ff'], ['POISON', enemy.poison, '#9be15d'],
      ]);
      text(ctx, enemy.name.toUpperCase(), x, y + 154, enemy.boss ? 19 : 15.5, enemy.elite || enemy.boss ? '#ff9a9a' : '#f2ead8');
      hpBar(ctx, x - 84, y + 164, 168, enemy.hp, enemy.maxHp, enemy.block);
      hits.push({ x: x - 95, y: y - 150, w: 190, h: 300, action: 'enemy', data: i });
    }
  });

  // powers in play
  if (c.powers.length) {
    text(ctx, 'POWERS', 452, 128, 13, '#d8b4ff');
    c.powers.forEach((entry, i) => {
      const card = resolveCard(entry);
      const x = 452, y = 158 + i * 40;
      rr(ctx, x - 86, y - 16, 172, 32, 9);
      ctx.fillStyle = 'rgba(58,36,86,0.9)'; ctx.fill();
      ctx.strokeStyle = '#8a4fc7'; ctx.lineWidth = 1.8; ctx.stroke();
      drawGlyph(ctx, card.art, x - 62, y, 22, '#d8b4ff');
      text(ctx, card.name, x + 8, y + 1, 14, '#f2ead8');
    });
  }

  if (c.phase === 'enemy') text(ctx, 'THE DARK MOVES…', W / 2, 118, 24, '#ff9a9a', 'center', SERIF);
  if (c.selected >= 0) text(ctx, 'CHOOSE A TARGET', W / 2, 118, 24, '#ffd166', 'center', SERIF);
  if (c.potionTargeting >= 0) text(ctx, 'CHOOSE A TARGET FOR THE POTION', W / 2, 118, 24, '#c9f2a8', 'center', SERIF);
  if (c.phase === 'won') text(ctx, 'SILENCED.', W / 2, 150, 44, '#ffe9a8', 'center', SERIF);
  if (c.phase === 'lost') text(ctx, 'THE LANTERN GOES OUT…', W / 2, 150, 40, '#ff8a8a', 'center', SERIF);

  // energy orb
  const ex = 80, ey = 592;
  const orbGrad = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 48);
  orbGrad.addColorStop(0, '#fff3cf'); orbGrad.addColorStop(0.55, '#ffb347'); orbGrad.addColorStop(1, '#c7503f');
  ctx.fillStyle = orbGrad;
  ctx.beginPath(); ctx.arc(ex, ey, 46, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5a3c10'; ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i < c.maxEnergy + c.startEnergy; i++) {
    const a = -Math.PI / 2 + (i / Math.max(1, c.maxEnergy + c.startEnergy)) * Math.PI * 2;
    ctx.fillStyle = i < c.energy ? '#fff8e6' : 'rgba(90,60,16,0.55)';
    ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 37, ey + Math.sin(a) * 37, 5, 0, 6.29); ctx.fill();
  }
  text(ctx, `${c.energy}/${c.maxEnergy + c.startEnergy}`, ex, ey + 2, 28, '#3a2606');
  text(ctx, 'ENERGY', ex, ey + 62, 13.5, '#ffd98a');

  // piles
  const pile = (x, y, count, label, color) => {
    rr(ctx, x, y, 64, 88, 9);
    ctx.fillStyle = '#241c38'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    drawBellShape(ctx, x + 32, y + 38, 17, color, color);
    text(ctx, `${count}`, x + 32, y + 68, 19, '#fff3cf');
    text(ctx, label, x + 32, y + 102, 12.5, color);
  };
  pile(150, 592, c.drawPile.length, 'DRAW', '#9ad1ff');
  pile(1064, 592, c.discard.length, 'DISCARD', '#b8b2a4');
  if (c.exhaustPile.length) pile(1144, 592, c.exhaustPile.length, 'EXHAUST', '#d8b4ff');

  // end turn
  const endHover = inside(ui.mouse, 1096, 452, 156, 62);
  button(ctx, hits, 1096, 452, 156, 62, c.phase === 'player' ? 'END TURN ▸' : '…', 'endTurn', null,
    { hover: endHover, primary: c.phase === 'player', disabled: c.phase !== 'player', size: 20 });
  text(ctx, 'Enter', 1174, 532, 13, '#8d8574');

  // hand
  const hand = c.hand;
  const cardW = 144, cardH = 202;
  const spacing = hand.length <= 5 ? 152 : Math.min(152, 700 / Math.max(1, hand.length - 1));
  const startX = 684 - ((hand.length - 1) * spacing) / 2 - cardW / 2;
  let hoverIndex = -1;
  hand.forEach((entry, i) => {
    const x = startX + i * spacing;
    const y = 492 + Math.abs(i - (hand.length - 1) / 2) * 7;
    if (inside(ui.mouse, x, y - 20, cardW, cardH)) hoverIndex = i;
  });
  hand.forEach((entry, i) => {
    if (i === hoverIndex) return;
    const card = resolveCard(entry);
    const x = startX + i * spacing;
    const y = 492 + Math.abs(i - (hand.length - 1) / 2) * 7;
    const angle = (i - (hand.length - 1) / 2) * 0.028;
    const target = c.selected === i ? null : aliveEnemies(c)[0];
    drawCard(ctx, entry, x, y, cardW, cardH, {
      angle, selected: c.selected === i,
      unaffordable: card.cost > c.energy || c.phase !== 'player',
      preview: c.phase === 'player' ? previewDamage(run, card, target) : null,
    });
    text(ctx, `${i + 1}`, x + cardW - 16, y + cardH - 2, 13, '#8d8574');
    hits.push({ x, y: y - 14, w: cardW, h: cardH, action: 'card', data: i });
  });
  if (hoverIndex >= 0 && hand[hoverIndex]) {
    const entry = hand[hoverIndex];
    const card = resolveCard(entry);
    const x = startX + hoverIndex * spacing;
    const y = 492 + Math.abs(hoverIndex - (hand.length - 1) / 2) * 7;
    drawCard(ctx, entry, x, y, cardW, cardH, {
      hover: true, selected: c.selected === hoverIndex,
      unaffordable: card.cost > c.energy || c.phase !== 'player',
      preview: previewDamage(run, card, aliveEnemies(c)[0]),
    });
  }

  // particles + floaters on top
  for (const p of c.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of c.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - (f.t / f.life) ** 2);
    ctx.font = `bold ${f.size}px ${SANS}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,6,14,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawReward(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'combat');
  topBar(ctx, run, hits, ui);
  const r = run.reward;
  text(ctx, 'THE ROOM FALLS SILENT', W / 2, 104, 42, '#ffe9a8', 'center', SERIF);
  const lines = [];
  if (r.gold) lines.push(`+${r.gold} Gold`);
  if (r.potion) lines.push(`Potion: ${r.potion.name}`);
  if (r.relic) lines.push(`Relic: ${r.relic.name} — ${r.relic.text}`);
  lines.forEach((line, i) => text(ctx, line, W / 2, 150 + i * 30, 20, '#ffd98a'));
  text(ctx, 'Choose a card to add to your deck', W / 2, 150 + lines.length * 30 + 26, 21, '#f2ead8');
  const cardW = 196, cardH = 276;
  const startY = 150 + lines.length * 30 + 56;
  r.cards.forEach((entry, i) => {
    const x = W / 2 + (i - 1) * 240 - cardW / 2;
    const hover = inside(ui.mouse, x, startY, cardW, cardH);
    drawCard(ctx, entry, x, startY, cardW, cardH, { hover });
    hits.push({ x, y: startY - 20, w: cardW, h: cardH + 20, action: 'rewardCard', data: i });
  });
  const skipHover = inside(ui.mouse, W / 2 - 110, startY + cardH + 26, 220, 52);
  button(ctx, hits, W / 2 - 110, startY + cardH + 26, 220, 52, 'SKIP CARD', 'skipReward', null, { hover: skipHover, size: 18 });
}

function drawShop(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'map');
  topBar(ctx, run, hits, ui);
  const shop = run.shop;
  text(ctx, 'THE MOTH MARKET', W / 2, 100, 42, '#ffe9a8', 'center', SERIF);
  text(ctx, `"Shine for shine, keeper."  You carry ${run.gold} gold.`, W / 2, 140, 18, '#d8d2c4');
  const cardW = 176, cardH = 248;
  shop.cards.forEach((item, i) => {
    const x = 150 + i * 252;
    const hover = inside(ui.mouse, x, 176, cardW, cardH) && !item.sold;
    drawCard(ctx, item.entry, x, 176, cardW, cardH, { hover, unaffordable: item.sold || run.gold < item.price });
    if (item.sold) text(ctx, 'SOLD', x + cardW / 2, 300, 30, '#ff9a9a');
    else {
      drawGlyph(ctx, 'coin', x + cardW / 2 - 34, 452, 26, '#ffd166');
      text(ctx, `${item.price}`, x + cardW / 2 + 8, 453, 22, run.gold >= item.price ? '#ffd166' : '#ff8a8a', 'left');
      hits.push({ x, y: 156, w: cardW, h: cardH + 44, action: 'shopCard', data: i });
    }
  });
  let bx = 150;
  const offer = (label, sub, price, action, sold, art) => {
    const hover = inside(ui.mouse, bx, 510, 300, 92);
    panel(ctx, bx, 510, 300, 92, hover && !sold ? 'rgba(44,55,99,0.92)' : 'rgba(16,13,26,0.9)');
    drawGlyph(ctx, art, bx + 42, 556, 44, '#ffd98a');
    text(ctx, label, bx + 76, 538, 18, '#f2ead8', 'left');
    text(ctx, sub, bx + 76, 564, 13.5, '#b8b2a4', 'left', SANS, 'normal');
    text(ctx, sold ? 'SOLD' : `${price} gold`, bx + 76, 588, 15, sold ? '#ff9a9a' : '#ffd166', 'left');
    if (!sold) hits.push({ x: bx, y: 510, w: 300, h: 92, action, data: null });
    bx += 330;
  };
  if (shop.relic) offer(relicDef(shop.relic.id).name, relicDef(shop.relic.id).text.slice(0, 34), shop.relic.price, 'shopRelic', shop.relic.sold, relicDef(shop.relic.id).art);
  offer(potionDef(shop.potion.id).name, potionDef(shop.potion.id).text.slice(0, 34), shop.potion.price, 'shopPotion', shop.potion.sold, potionDef(shop.potion.id).art);
  offer('Forget a card', 'Remove one card from your deck', shop.removePrice, 'shopRemove', shop.removed, 'eye');
  const leaveHover = inside(ui.mouse, W / 2 - 130, 632, 260, 56);
  button(ctx, hits, W / 2 - 130, 632, 260, 56, 'LEAVE THE MARKET', 'leaveRoom', null, { hover: leaveHover, primary: true, size: 18 });
}

function drawRest(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'map');
  topBar(ctx, run, hits, ui);
  text(ctx, 'A DRY LANDING', W / 2, 110, 44, '#ffe9a8', 'center', SERIF);
  wrap(ctx, 'For once the stair is dry and the bells are far away. Your lantern burns low and steady.',
    W / 2, 162, 760, 26, 19, '#d8d2c4');
  drawHero(ctx, W / 2, 360, 1.15, ui.time, 0, 0);
  const heal = Math.floor(run.maxHp * 0.35);
  const healHover = inside(ui.mouse, 250, 540, 360, 84);
  panel(ctx, 250, 540, 360, 84, healHover ? 'rgba(44,80,52,0.92)' : 'rgba(16,13,26,0.9)');
  drawGlyph(ctx, 'heart', 306, 582, 44, '#9be15d');
  text(ctx, 'REST', 346, 566, 24, '#f2ead8', 'left');
  text(ctx, `Heal ${heal} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + heal)})`, 346, 598, 16, '#c9f2a8', 'left');
  hits.push({ x: 250, y: 540, w: 360, h: 84, action: 'restHeal', data: null });
  const upHover = inside(ui.mouse, 670, 540, 360, 84);
  panel(ctx, 670, 540, 360, 84, upHover ? 'rgba(72,52,110,0.92)' : 'rgba(16,13,26,0.9)');
  drawGlyph(ctx, 'blade', 726, 582, 44, '#d8b4ff');
  text(ctx, 'SMITH', 766, 566, 24, '#f2ead8', 'left');
  text(ctx, 'Upgrade one card in your deck', 766, 598, 16, '#d8b4ff', 'left');
  hits.push({ x: 670, y: 540, w: 360, h: 84, action: 'restUpgrade', data: null });
}

function drawEvent(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'combat');
  topBar(ctx, run, hits, ui);
  const ev = run.event;
  panel(ctx, 290, 110, 700, 500);
  drawGlyph(ctx, 'eye', W / 2, 176, 54, '#d8b4ff');
  text(ctx, ev.def.title, W / 2, 232, 38, '#ffe9a8', 'center', SERIF);
  wrap(ctx, ev.def.body, W / 2, 288, 600, 27, 19, '#e6dfd0');
  if (ev.done) {
    wrap(ctx, ev.result, W / 2, 392, 600, 27, 20, '#ffd98a');
    const hover = inside(ui.mouse, W / 2 - 120, 500, 240, 56);
    button(ctx, hits, W / 2 - 120, 500, 240, 56, 'CLIMB ON', 'leaveRoom', null, { hover, primary: true, size: 19 });
  } else {
    ev.def.choices.forEach((choice, i) => {
      const y = 392 + i * 68;
      const hover = inside(ui.mouse, 370, y, 540, 56);
      button(ctx, hits, 370, y, 540, 56, choice.label, 'eventChoice', i, { hover, size: 16.5 });
    });
  }
}

function drawTreasure(ctx, run, hits, ui) {
  drawTowerBackdrop(ctx, W, H, ui.time, 'map');
  topBar(ctx, run, hits, ui);
  text(ctx, 'A RELIQUARY CACHE', W / 2, 130, 44, '#ffe9a8', 'center', SERIF);
  drawBellShape(ctx, W / 2, 300, 90, '#8a6420', '#ffd166');
  const r = run.reward;
  if (r && r.relic) {
    text(ctx, r.relic.name, W / 2, 442, 32, '#ffd98a', 'center', SERIF);
    wrap(ctx, r.relic.text, W / 2, 486, 620, 26, 20, '#e6dfd0');
  } else if (r) {
    text(ctx, `+${r.gold} Gold`, W / 2, 452, 32, '#ffd166');
  }
  const hover = inside(ui.mouse, W / 2 - 120, 548, 240, 58);
  button(ctx, hits, W / 2 - 120, 548, 240, 58, 'TAKE IT & CLIMB', 'leaveRoom', null, { hover, primary: true, size: 18 });
}

function drawEnd(ctx, run, hits, ui, victory) {
  drawTowerBackdrop(ctx, W, H, ui.time, victory ? 'map' : 'boss');
  if (victory) drawHero(ctx, W / 2, 330, 1.3, ui.time, 0, 0);
  else {
    const mother = { shape: 'mother', hue: 38, scale: 1.65, flash: 0, lunge: 0, shake: 0, bobSeed: 2, dead: false, deathT: 0 };
    drawEnemy(ctx, mother, W / 2, 320, ui.time);
  }
  text(ctx, victory ? 'THE TOWER IS SILENT' : 'THE LANTERN GOES OUT', W / 2, 112, 54, victory ? '#ffe9a8' : '#ff9a9a', 'center', SERIF);
  wrap(ctx, victory
    ? 'The Mother of Bells folds into the flood like a closing eye. Dawn comes up the stair behind you, and every bell in the tower rings once — for you.'
    : `The water closes over the stair on floor ${run.floor + 1}. Somewhere above, the bells keep their own counsel.`,
    W / 2, 168, 780, 27, 19, '#e6dfd0');
  const mins = Math.max(1, Math.round((Date.now() - run.stats.startedAt) / 60000));
  const score = run.stats.combats * 100 + run.stats.elites * 250 + (victory ? 1000 : 0) + run.hp * 4 + run.deck.length * 6;
  panel(ctx, W / 2 - 300, 478, 600, 128);
  const rows = [
    [`Floors climbed: ${victory ? 9 : run.floor + 1} / 9`, `Combats won: ${run.stats.combats}`],
    [`Elites silenced: ${run.stats.elites}`, `Cards played: ${run.stats.cardsPlayed}`],
    [`Deck: ${run.deck.length} cards · ${run.relics.length} relics`, `Score: ${score} · ${mins} min`],
  ];
  rows.forEach((row, i) => {
    text(ctx, row[0], W / 2 - 270, 508 + i * 36, 17, '#f2ead8', 'left');
    text(ctx, row[1], W / 2 + 30, 508 + i * 36, 17, '#ffd98a', 'left');
  });
  const hover = inside(ui.mouse, W / 2 - 150, 630, 300, 58);
  button(ctx, hits, W / 2 - 150, 630, 300, 58, 'CLIMB AGAIN', 'again', null, { hover, primary: true, size: 20 });
}

function drawDeckOverlay(ctx, run, hits, ui) {
  ctx.fillStyle = 'rgba(6,5,12,0.86)';
  ctx.fillRect(0, 0, W, H);
  const mode = run.deckMode || 'view';
  const title = mode === 'upgrade' ? 'CHOOSE A CARD TO UPGRADE' : mode === 'remove' ? 'CHOOSE A CARD TO FORGET' : `YOUR DECK — ${run.deck.length} CARDS`;
  text(ctx, title, W / 2, 52, 32, '#ffe9a8', 'center', SERIF);
  const cols = 8, cardW = 138, cardH = 196;
  const startX = W / 2 - (cols * (cardW + 10) - 10) / 2;
  run.deck.forEach((entry, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = startX + col * (cardW + 10);
    const y = 88 + row * (cardH + 12);
    if (y + cardH > H - 70) return;
    const selectable = mode === 'view' || (mode === 'upgrade' ? !entry.up : true);
    const hover = inside(ui.mouse, x, y, cardW, cardH) && selectable;
    drawCard(ctx, entry, x, y, cardW, cardH, { hover, unaffordable: !selectable && mode !== 'view' });
    if (mode !== 'view' && selectable) hits.push({ x, y: y - 16, w: cardW, h: cardH + 16, action: mode === 'upgrade' ? 'upgradeCard' : 'removeCard', data: i });
  });
  const hover = inside(ui.mouse, W / 2 - 90, H - 62, 180, 46);
  button(ctx, hits, W / 2 - 90, H - 62, 180, 46, mode === 'view' ? 'CLOSE' : 'BACK', 'closeOverlay', null, { hover, size: 17 });
}

function drawHelpOverlay(ctx, run, hits, ui) {
  ctx.fillStyle = 'rgba(6,5,12,0.88)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 60, 800, 600);
  text(ctx, 'HOW TO CLIMB', W / 2, 112, 38, '#ffe9a8', 'center', SERIF);
  const lines = [
    ['THE ROAD', 'Pick a glowing room on the map. Battles pay gold and a card; elites guard relics; rests heal or upgrade; the Mother waits on floor 9.'],
    ['COMBAT', 'You have 3 Energy each turn. Click a card, then click its target — or press 1-9. Cards that need no target play at once. Enter ends your turn.'],
    ['INTENTS', 'The bubble over each enemy is exactly what it will do next: sword damage, shield block, a buff, or a curse. Plan around it.'],
    ['KEYWORDS', 'Vulnerable: takes +50% damage. Weak: deals -25%. Poison: loses that much HP each turn, then fades. Block absorbs damage and expires. Thorns bite attackers. Exhaust leaves the fight. Retain stays in hand.'],
    ['BUILDING', 'After each fight, add one of three cards — or skip. A lean deck draws its best cards more often. Relics and potions bend the rules; click a potion to drink it.'],
    ['DEATH', 'If your HP reaches 0 the lantern goes out and the climb ends. Every run deals a new road.'],
  ];
  let y = 162;
  for (const [head, body] of lines) {
    text(ctx, head, 300, y, 17, '#ffd98a', 'left');
    const n = wrap(ctx, body, 300, y + 26, 680, 22, 16, '#e6dfd0', 'left');
    y += 34 + n * 22 + 14;
  }
  const hover = inside(ui.mouse, W / 2 - 90, 596, 180, 46);
  button(ctx, hits, W / 2 - 90, 596, 180, 46, 'CLOSE', 'closeOverlay', null, { hover, size: 17 });
}

export function render(ctx, run, ui) {
  const hits = [];
  ui.tooltip = null;
  ctx.save();
  if (run.shake > 0.2) ctx.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
  switch (run.screen) {
    case 'title': drawTitle(ctx, run, hits, ui); break;
    case 'map': drawMap(ctx, run, hits, ui); break;
    case 'combat': drawCombat(ctx, run, hits, ui); break;
    case 'reward': drawReward(ctx, run, hits, ui); break;
    case 'shop': drawShop(ctx, run, hits, ui); break;
    case 'rest': drawRest(ctx, run, hits, ui); break;
    case 'event': drawEvent(ctx, run, hits, ui); break;
    case 'treasure': drawTreasure(ctx, run, hits, ui); break;
    case 'victory': drawEnd(ctx, run, hits, ui, true); break;
    case 'gameover': drawEnd(ctx, run, hits, ui, false); break;
    default: drawTitle(ctx, run, hits, ui);
  }
  if (run.overlay === 'deck') drawDeckOverlay(ctx, run, hits, ui);
  if (run.overlay === 'help') drawHelpOverlay(ctx, run, hits, ui);
  ctx.restore();
  if (run.message && run.messageT > 0) {
    ctx.globalAlpha = Math.min(1, run.messageT);
    panel(ctx, W / 2 - 340, 620, 680, 52, 'rgba(16,13,26,0.94)');
    text(ctx, run.message, W / 2, 647, 18, '#ffe9a8');
    ctx.globalAlpha = 1;
  }
  if (ui.tooltip) {
    ctx.font = `15px ${SANS}`;
    const w = Math.min(560, ctx.measureText(ui.tooltip).width + 28);
    const x = Math.max(10, Math.min(W - w - 10, ui.mouse.x - w / 2));
    const y = ui.mouse.y > 400 ? ui.mouse.y - 64 : ui.mouse.y + 30;
    panel(ctx, x, y, w, 44, 'rgba(10,8,18,0.96)');
    wrap(ctx, ui.tooltip, x + w / 2, y + 15, w - 20, 19, 14.5, '#f2ead8');
  }
  return hits;
}
