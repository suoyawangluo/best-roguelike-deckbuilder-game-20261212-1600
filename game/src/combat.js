// combat.js — the turn engine. Energy, hands, intents, status effects.
// Every number the player sees (intent damage, card damage) is the number
// that lands: Vulnerable x1.5, Weak x0.75, Block absorbs first, Thorns bite back.

import { resolveCard, potionDef, rollCardRewards } from './cards.js';
import { spawnEnemy, rollIntent, rollEncounter } from './enemies.js';
import { hasRelic, gainRelic, gainPotion } from './run.js';
import { sfx } from './audio.js';

export function startCombat(run, rng, kind) {
  const ids = rollEncounter(rng, Math.max(0, run.floor), kind);
  const scale = kind === 'battle' ? Math.floor(Math.max(0, run.floor) * 1.2) : 0;
  const combat = {
    kind, turn: 1, phase: 'player', timer: 0, queue: [],
    enemies: ids.map((id) => spawnEnemy(id, rng, scale)),
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [], powers: [],
    energy: 0, maxEnergy: 3 + (hasRelic(run, 'candlewick') ? 1 : 0),
    block: hasRelic(run, 'iron-bell') ? 8 : 0,
    str: hasRelic(run, 'ember-idol') ? 1 : 0, dex: 0,
    thorns: hasRelic(run, 'thorn-ring') ? 2 : 0,
    vuln: 0, weak: 0, poison: 0,
    startEnergy: 0, startDraw: 0, retainBlock: false,
    firstAttackUsed: false, selected: -1, potionTargeting: -1,
    floaters: [], particles: [], heroFlash: 0, heroLunge: 0, log: [],
  };
  run.combat = combat;
  for (const e of combat.enemies) rollIntent(e, rng, combat.enemies.length);
  beginPlayerTurn(run, rng, true);
  return combat;
}

export function aliveEnemies(combat) { return combat.enemies.filter((e) => !e.dead); }

function floater(combat, x, y, text, color = '#ffd166', size = 30) {
  combat.floaters.push({ x, y, text, color, size, t: 0, life: 1.1 });
}
function burst(combat, x, y, color, n = 16, speed = 220) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    combat.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.5 + Math.random() * 0.5, color, r: 2 + Math.random() * 3.5 });
  }
}
// Enemy screen anchors are set by the renderer each frame.
export function enemyAnchor(combat, enemy) {
  const i = combat.enemies.indexOf(enemy);
  return enemy._x !== undefined ? { x: enemy._x, y: enemy._y } : { x: 820 + i * 170, y: 330 };
}
export const HERO_ANCHOR = { x: 218, y: 332 };

export function drawCards(run, rng, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = rng.shuffle(c.discard);
      c.discard = [];
      floater(c, 120, 470, 'RESHUFFLE', '#9ad1ff', 20);
    }
    c.hand.push(c.drawPile.pop());
    sfx.draw();
  }
}

function beginPlayerTurn(run, rng, first = false) {
  const c = run.combat;
  if (!first) {
    if (c.retainBlock) c.retainBlock = false;
    else if (hasRelic(run, 'hourglass')) c.block = Math.floor(c.block / 2);
    else c.block = 0;
    if (c.poison > 0) {
      run.hp -= c.poison;
      floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 130, `-${c.poison} POISON`, '#9be15d', 24);
      sfx.poison();
      c.poison--;
      if (run.hp <= 0) return loseRun(run);
    }
    if (c.vuln > 0) c.vuln--;
    if (c.weak > 0) c.weak--;
  }
  c.energy = c.maxEnergy + c.startEnergy;
  const draw = 5 + c.startDraw + (first && hasRelic(run, 'paper-crane') ? 2 : 0);
  drawCards(run, rng, draw);
  c.phase = 'player';
  c.selected = -1;
  if (!first) sfx.turn();
}

function damageEnemy(run, rng, enemy, base, opts = {}) {
  const c = run.combat;
  if (enemy.dead) return 0;
  let amount = base;
  if (!opts.raw) {
    amount += c.str;
    if (opts.firstAttack && hasRelic(run, 'whetstone') && !c.firstAttackUsed) amount += 5;
    if (c.weak > 0) amount = Math.floor(amount * 0.75);
    if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  }
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  const a = enemyAnchor(c, enemy);
  enemy.flash = 1; enemy.shake = 1;
  burst(c, a.x, a.y - 40, dealt > 0 ? '#ffb347' : '#9ad1ff', dealt >= 14 ? 26 : 14);
  floater(c, a.x + (Math.random() * 30 - 15), a.y - 120, blocked && !dealt ? 'BLOCKED' : `-${dealt}`,
    dealt >= 16 ? '#ff5252' : '#ffd166', dealt >= 16 ? 40 : 30);
  if (dealt >= 16) { sfx.bigHit(); run.shake = Math.max(run.shake, 7); } else sfx.hit();
  if (enemy.hp <= 0 && !enemy.dead) killEnemy(run, rng, enemy);
  return dealt;
}

function killEnemy(run, rng, enemy) {
  const c = run.combat;
  enemy.dead = true; enemy.deathT = 0; enemy.hp = 0;
  const a = enemyAnchor(c, enemy);
  burst(c, a.x, a.y - 30, '#ffd166', 40, 320);
  floater(c, a.x, a.y - 160, 'SILENCED', '#ffe9a8', 26);
  sfx.death();
  if (!aliveEnemies(c).length && c.phase !== 'won') winCombat(run, rng);
}

function damagePlayer(run, rng, amount, source) {
  const c = run.combat;
  let dmg = amount;
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  c.heroFlash = 1;
  burst(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 60, dealt > 0 ? '#ff6b6b' : '#9ad1ff', 14);
  floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, blocked && !dealt ? 'BLOCKED' : `-${dealt}`, '#ff8a8a', 30);
  if (dealt > 0) { sfx.hurt(); run.shake = Math.max(run.shake, 5); } else sfx.block();
  if (source && c.thorns > 0 && !source.dead) {
    source.hp -= c.thorns;
    const a = enemyAnchor(c, source);
    floater(c, a.x, a.y - 110, `-${c.thorns} THORNS`, '#9be15d', 20);
    if (source.hp <= 0) killEnemy(run, rng, source);
  }
  if (run.hp <= 0) loseRun(run);
  return dealt;
}

function healPlayer(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (run.hp > before) floater(run.combat, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${run.hp - before} HP`, '#9be15d', 26);
}

// Play hand[handIndex] at enemies[targetIndex] (or null). Returns true if played.
export function playCard(run, rng, handIndex, targetIndex) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return false;
  const entry = c.hand[handIndex];
  if (!entry) return false;
  const card = resolveCard(entry);
  if (card.cost > c.energy) { sfx.error(); return false; }
  const target = targetIndex != null ? c.enemies[targetIndex] : null;
  if ((card.target === 'enemy') && (!target || target.dead)) return false;

  c.energy -= card.cost;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  run.stats.cardsPlayed++;
  c.heroLunge = 1;
  sfx.card();
  let exhausted = false;
  const isAttack = card.type === 'attack';

  for (const op of card.ops) {
    if (c.phase === 'won' || c.phase === 'lost') break;
    if (op.dmg) for (let h = 0; h < (op.hits || 1); h++) {
      if (target && !target.dead) damageEnemy(run, rng, target, op.dmg, { firstAttack: isAttack });
    }
    if (op.exec && target && !target.dead && target.vuln > 0) damageEnemy(run, rng, target, op.exec, {});
    if (op.all) for (const e of aliveEnemies(c)) damageEnemy(run, rng, e, op.all, { firstAttack: isAttack });
    if (op.randomDmg) for (let h = 0; h < (op.hits || 1); h++) {
      const alive = aliveEnemies(c);
      if (alive.length) damageEnemy(run, rng, rng.pick(alive), op.randomDmg, { firstAttack: isAttack });
    }
    if (op.goldOnKill && target && target.dead) { run.gold += op.goldOnKill; floater(c, HERO_ANCHOR.x, 150, `+${op.goldOnKill} GOLD`, '#ffd166', 24); sfx.gold(); }
    if (op.block) { c.block += op.block + c.dex; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${op.block + c.dex} BLOCK`, '#9ad1ff', 24); sfx.block(); }
    if (op.blockPerDiscard) { const gain = op.blockPerDiscard * c.discard.length + c.dex; c.block += gain; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${gain} BLOCK`, '#9ad1ff', 24); sfx.block(); }
    if (op.draw) drawCards(run, rng, op.draw);
    if (op.energy) { c.energy += op.energy; floater(c, 120, 520, `+${op.energy} ENERGY`, '#ffd166', 22); }
    if (op.vuln && target && !target.dead) { target.vuln += op.vuln; floater(c, enemyAnchor(c, target).x, enemyAnchor(c, target).y - 140, `VULNERABLE ${target.vuln}`, '#ff9ad5', 20); sfx.debuff(); }
    if (op.vulnAll) for (const e of aliveEnemies(c)) e.vuln += op.vulnAll;
    if (op.weak && target && !target.dead) { target.weak += op.weak; floater(c, enemyAnchor(c, target).x, enemyAnchor(c, target).y - 140, `WEAK ${target.weak}`, '#b8c7ff', 20); sfx.debuff(); }
    if (op.poison && target && !target.dead) { target.poison += op.poison; floater(c, enemyAnchor(c, target).x, enemyAnchor(c, target).y - 140, `POISON ${target.poison}`, '#9be15d', 20); sfx.poison(); }
    if (op.str) { c.str += op.str; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${op.str} STRENGTH`, '#ffb347', 24); sfx.buff(); }
    if (op.dex) { c.dex += op.dex; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${op.dex} DEXTERITY`, '#9ad1ff', 24); sfx.buff(); }
    if (op.thorns) { c.thorns += op.thorns; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `+${op.thorns} THORNS`, '#9be15d', 24); sfx.buff(); }
    if (op.heal) healPlayer(run, op.heal);
    if (op.loseHp) { run.hp -= op.loseHp; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, `-${op.loseHp} HP`, '#ff8a8a', 24); if (run.hp <= 0) loseRun(run); }
    if (op.retainBlock) c.retainBlock = true;
    if (op.startEnergy) c.startEnergy += op.startEnergy;
    if (op.startDraw) c.startDraw += op.startDraw;
    if (op.exhaust) exhausted = true;
  }
  if (isAttack) c.firstAttackUsed = true;
  if (card.type === 'power') c.powers.push(entry);
  else if (exhausted) c.exhaustPile.push(entry);
  else c.discard.push(entry);
  return true;
}

export function usePotion(run, rng, potionIndex, targetIndex) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return false;
  const id = run.potions[potionIndex];
  if (!id) return false;
  const def = potionDef(id);
  const target = targetIndex != null ? c.enemies[targetIndex] : null;
  if (def.target === 'enemy' && (!target || target.dead)) return false;
  run.potions.splice(potionIndex, 1);
  c.potionTargeting = -1;
  sfx.potion();
  if (id === 'fire') damageEnemy(run, rng, target, 20, { raw: true });
  if (id === 'block') { c.block += 12; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, '+12 BLOCK', '#9ad1ff', 24); }
  if (id === 'energy') c.energy += 2;
  if (id === 'heal') healPlayer(run, 15);
  if (id === 'poison') for (const e of aliveEnemies(c)) e.poison += 8;
  if (id === 'strength') { c.str += 3; floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150, '+3 STRENGTH', '#ffb347', 24); }
  return true;
}

export function endTurn(run, rng) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return;
  c.phase = 'enemy';
  c.selected = -1;
  const kept = [];
  for (const entry of c.hand) {
    const card = resolveCard(entry);
    if (card.retain) kept.push(entry);
    else if (card.ethereal) c.exhaustPile.push(entry);
    else c.discard.push(entry);
  }
  c.hand = kept;
  c.queue = aliveEnemies(c).map((enemy) => ({ enemy, stage: 'poison' }));
  c.timer = 0.45;
}

function enemyAct(run, rng, enemy) {
  const c = run.combat;
  const intent = enemy.intent;
  if (!intent || enemy.dead) return;
  enemy.lunge = 1;
  if (intent.kind === 'attack' || intent.kind === 'toll') {
    for (let h = 0; h < (intent.hits || 1); h++) {
      if (run.hp <= 0) break;
      damagePlayer(run, rng, intent.shown, enemy);
    }
    if (intent.kind === 'toll') run.shake = Math.max(run.shake, 9);
  } else if (intent.kind === 'block') {
    enemy.block += intent.block;
    const a = enemyAnchor(c, enemy);
    floater(c, a.x, a.y - 140, `+${intent.block} BLOCK`, '#9ad1ff', 22); sfx.block();
  } else if (intent.kind === 'buff') {
    enemy.str += intent.str;
    const a = enemyAnchor(c, enemy);
    floater(c, a.x, a.y - 140, `+${intent.str} STRENGTH`, '#ffb347', 22); sfx.buff();
  } else if (intent.kind === 'debuff') {
    if (intent.weak) c.weak += intent.weak;
    if (intent.vuln) c.vuln += intent.vuln;
    if (intent.poison) c.poison += intent.poison;
    floater(c, HERO_ANCHOR.x, HERO_ANCHOR.y - 150,
      intent.poison ? `POISON ${c.poison}` : intent.vuln ? `VULNERABLE ${c.vuln}` : `WEAK ${c.weak}`, '#ff9ad5', 22);
    sfx.debuff();
  } else if (intent.kind === 'summon') {
    enemy.summons = (enemy.summons || 0) + 1;
    const minion = spawnEnemy(rng.pick(['soot-imp', 'husk-rat']), rng, 4);
    rollIntent(minion, rng, c.enemies.length + 1);
    c.enemies.push(minion);
    floater(c, enemyAnchor(c, enemy).x, enemyAnchor(c, enemy).y - 190, 'THE BELLS ANSWER', '#ff9ad5', 24);
    sfx.debuff();
  }
}

// Advance animations and the enemy phase. Called every frame.
export function updateCombat(run, rng, dt) {
  const c = run.combat;
  if (!c) return;
  for (const f of c.floaters) { f.t += dt; f.y -= 42 * dt; }
  c.floaters = c.floaters.filter((f) => f.t < f.life);
  for (const p of c.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  c.particles = c.particles.filter((p) => p.t < p.life);
  c.heroFlash = Math.max(0, c.heroFlash - dt * 3);
  c.heroLunge = Math.max(0, c.heroLunge - dt * 2.4);
  for (const e of c.enemies) {
    e.flash = Math.max(0, e.flash - dt * 3);
    e.lunge = Math.max(0, e.lunge - dt * 2.2);
    e.shake = Math.max(0, e.shake - dt * 3);
    if (e.dead) e.deathT += dt;
  }
  if (c.phase !== 'enemy') return;
  c.timer -= dt;
  if (c.timer > 0) return;
  const step = c.queue.shift();
  if (!step) {
    // new round: statuses tick down, fresh intents, hero draws
    for (const e of aliveEnemies(c)) {
      if (e.vuln > 0) e.vuln--;
      if (e.weak > 0) e.weak--;
      rollIntent(e, rng, aliveEnemies(c).length);
    }
    c.turn++;
    beginPlayerTurn(run, rng);
    return;
  }
  const { enemy } = step;
  if (enemy.dead) { c.timer = 0.05; return; }
  if (step.stage === 'poison') {
    enemy.block = 0;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      const a = enemyAnchor(c, enemy);
      floater(c, a.x, a.y - 140, `-${enemy.poison} POISON`, '#9be15d', 24);
      sfx.poison();
      enemy.poison--;
      if (enemy.hp <= 0) { killEnemy(run, rng, enemy); c.timer = 0.4; return; }
      c.queue.unshift({ enemy, stage: 'act' });
      c.timer = 0.5;
      return;
    }
    step.stage = 'act';
    c.queue.unshift(step);
    c.timer = 0.01;
    return;
  }
  enemyAct(run, rng, enemy);
  c.timer = 0.62;
}

function winCombat(run, rng) {
  const c = run.combat;
  c.phase = 'won';
  run.stats.combats++;
  if (c.kind === 'elite') run.stats.elites++;
  run.hp = Math.min(run.maxHp, run.hp + 2 + (hasRelic(run, 'blood-vial') ? 3 : 0));
  let gold = c.kind === 'boss' ? 0 : c.kind === 'elite' ? rng.int(55, 80) : rng.int(18, 34);
  if (hasRelic(run, 'lucky-coin')) gold = Math.round(gold * 1.3);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const potionChance = hasRelic(run, 'moth-jar') ? 0.85 : 0.38;
  const potion = c.kind !== 'boss' && rng.chance(potionChance) ? gainPotion(run, rng) : null;
  const relic = c.kind === 'elite' ? gainRelic(run, rng) : null;
  run.reward = {
    gold, potion, relic,
    cards: c.kind === 'boss' ? [] : rollCardRewards(rng, 3),
    boss: c.kind === 'boss',
  };
  sfx.victory();
  setTimeout(() => { if (run.combat === c && c.phase === 'won') run.screen = c.kind === 'boss' ? 'victory' : 'reward'; }, 1100);
}

function loseRun(run) {
  if (!run.combat || run.combat.phase === 'lost') return;
  run.combat.phase = 'lost';
  run.hp = 0;
  sfx.defeat();
  setTimeout(() => { run.screen = 'gameover'; }, 1300);
}

export function previewDamage(run, card, target) {
  const c = run.combat;
  const op = card.ops.find((o) => o.dmg || o.all);
  if (!op) return null;
  let amount = (op.dmg || op.all) + c.str;
  if (card.type === 'attack' && hasRelic(run, 'whetstone') && !c.firstAttackUsed) amount += 5;
  if (c.weak > 0) amount = Math.floor(amount * 0.75);
  if (target && target.vuln > 0) amount = Math.floor(amount * 1.5);
  return amount;
}
