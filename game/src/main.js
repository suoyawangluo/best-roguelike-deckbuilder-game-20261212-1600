// main.js — boot, the frame loop, mouse/keyboard input, and room routing.
// Screens: title -> map -> combat/reward/shop/rest/event/treasure -> victory.

import { makeRng, hashSeed } from './random.js';
import { resolveCard, potionDef } from './cards.js';
import { createRun, availableNodes, rollShop, EVENTS, gainRelic, addCardToDeck, hasRelic } from './run.js';
import { startCombat, playCard, usePotion, endTurn, updateCombat, aliveEnemies } from './combat.js';
import { spawnEnemy } from './enemies.js';
import { render, W, H } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : (Math.random() * 0xffffffff) >>> 0;
let rng = makeRng(seed);
let run = createRun(rng, seed);
const ui = { mouse: { x: -99, y: -99 }, time: 0, muted: false, tooltip: null };
let hits = [];
let view = { scale: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}
canvas.addEventListener('pointermove', (e) => { ui.mouse = toGame(e); });
canvas.addEventListener('pointerdown', (e) => {
  ui.mouse = toGame(e);
  const hit = [...hits].reverse().find((h) =>
    ui.mouse.x >= h.x && ui.mouse.x <= h.x + h.w && ui.mouse.y >= h.y && ui.mouse.y <= h.y + h.h);
  if (hit) dispatch(hit.action, hit.data);
});

addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (run.screen === 'combat' && !run.overlay) { endTurn(run, rng); e.preventDefault(); }
    else if (run.screen === 'title') dispatch('begin');
  } else if (e.key === 'Escape') {
    if (run.overlay) { run.overlay = null; run.deckMode = 'view'; }
    else if (run.combat) { run.combat.selected = -1; run.combat.potionTargeting = -1; }
  } else if (e.key >= '1' && e.key <= '9' && run.screen === 'combat' && !run.overlay) {
    chooseCard(Number(e.key) - 1);
  } else if (e.key.toLowerCase() === 'd') {
    run.overlay = run.overlay === 'deck' ? null : 'deck';
    run.deckMode = 'view';
  } else if (e.key.toLowerCase() === 'm') {
    dispatch('sound');
  }
});

function say(message) {
  run.message = message;
  run.messageT = 3.2;
  status.textContent = message;
}

function chooseCard(index) {
  const c = run.combat;
  if (!c || c.phase !== 'player' || !c.hand[index]) return;
  const card = resolveCard(c.hand[index]);
  if (card.cost > c.energy) { sfx.error(); say(`Not enough Energy for ${card.name}.`); return; }
  if (card.target === 'enemy') {
    if (aliveEnemies(c).length === 1) {
      playCard(run, rng, index, c.enemies.indexOf(aliveEnemies(c)[0]));
    } else {
      c.selected = c.selected === index ? -1 : index;
      c.potionTargeting = -1;
      sfx.click();
    }
  } else {
    playCard(run, rng, index, null);
  }
}

function enterNode(node) {
  if (!availableNodes(run).includes(node)) return;
  run.node = node;
  run.floor = node.floor;
  node.visited = true;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, rng, node.type === 'battle' ? 'battle' : node.type);
    run.screen = 'combat';
    say(node.type === 'boss' ? 'The Mother of Bells turns toward you.'
      : node.type === 'elite' ? 'An elite guards a relic here.' : 'Something rings in the dark.');
  } else if (node.type === 'shop') {
    run.shop = rollShop(rng, run);
    run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = { def: rng.pick(EVENTS), done: false, result: '' };
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = gainRelic(run, rng);
    run.reward = { relic, gold: relic ? 0 : 60, cards: [] };
    if (!relic) run.gold += 60;
    run.screen = 'treasure';
    sfx.gold();
  }
}

function dispatch(action, data) {
  const c = run.combat;
  switch (action) {
    case 'begin':
      run.screen = 'map';
      sfx.click();
      say('Choose where your climb begins.');
      break;
    case 'again': {
      const newSeed = (Math.random() * 0xffffffff) >>> 0;
      rng = makeRng(newSeed);
      run = createRun(rng, newSeed);
      run.screen = 'map';
      break;
    }
    case 'help': run.overlay = run.overlay === 'help' ? null : 'help'; sfx.click(); break;
    case 'deck': run.overlay = 'deck'; run.deckMode = 'view'; sfx.click(); break;
    case 'closeOverlay': run.overlay = null; run.deckMode = 'view'; sfx.click(); break;
    case 'sound':
      ui.muted = !isMuted();
      setMuted(ui.muted);
      say(ui.muted ? 'Sound off.' : 'Sound on.');
      break;
    case 'node': enterNode(data); break;
    case 'card': chooseCard(data); break;
    case 'enemy': {
      if (!c || c.phase !== 'player') break;
      if (c.selected >= 0) playCard(run, rng, c.selected, data);
      else if (c.potionTargeting >= 0) usePotion(run, rng, c.potionTargeting, data);
      break;
    }
    case 'potion': {
      if (!c || c.phase !== 'player') break;
      const def = potionDef(run.potions[data]);
      if (def.target === 'enemy' && aliveEnemies(c).length > 1) {
        c.potionTargeting = c.potionTargeting === data ? -1 : data;
        c.selected = -1;
      } else if (def.target === 'enemy') {
        usePotion(run, rng, data, c.enemies.indexOf(aliveEnemies(c)[0]));
      } else usePotion(run, rng, data, null);
      break;
    }
    case 'endTurn': endTurn(run, rng); break;
    case 'rewardCard': {
      const added = addCardToDeck(run, run.reward.cards[data]);
      say(`${resolveCard(added).name} joins your deck.`);
      sfx.card();
      run.screen = 'map';
      break;
    }
    case 'skipReward': run.screen = 'map'; sfx.click(); break;
    case 'leaveRoom': run.screen = 'map'; sfx.click(); break;
    case 'shopCard': {
      const item = run.shop.cards[data];
      if (item.sold || run.gold < item.price) { sfx.error(); say('Not enough gold.'); break; }
      run.gold -= item.price;
      item.sold = true;
      addCardToDeck(run, item.entry);
      sfx.gold();
      say(`${resolveCard(item.entry).name} joins your deck.`);
      break;
    }
    case 'shopRelic': {
      const item = run.shop.relic;
      if (!item || item.sold || run.gold < item.price) { sfx.error(); say('Not enough gold.'); break; }
      run.gold -= item.price;
      item.sold = true;
      run.relics.push(item.id);
      if (item.id === 'glass-heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
      sfx.gold();
      break;
    }
    case 'shopPotion': {
      const item = run.shop.potion;
      if (item.sold || run.gold < item.price) { sfx.error(); say('Not enough gold.'); break; }
      if (run.potions.length >= 3) { sfx.error(); say('Your potion belt is full.'); break; }
      run.gold -= item.price;
      item.sold = true;
      run.potions.push(item.id);
      sfx.potion();
      break;
    }
    case 'shopRemove':
      if (run.shop.removed || run.gold < run.shop.removePrice) { sfx.error(); say('Not enough gold.'); break; }
      run.overlay = 'deck';
      run.deckMode = 'remove';
      break;
    case 'removeCard': {
      const [removed] = run.deck.splice(data, 1);
      run.gold -= run.shop.removePrice;
      run.shop.removed = true;
      run.overlay = null;
      run.deckMode = 'view';
      say(`The moth eats ${resolveCard(removed).name}. You feel lighter.`);
      sfx.gold();
      break;
    }
    case 'restHeal': {
      const heal = Math.floor(run.maxHp * 0.35);
      run.hp = Math.min(run.maxHp, run.hp + heal);
      say(`You rest. +${heal} HP.`);
      run.screen = 'map';
      break;
    }
    case 'restUpgrade':
      run.overlay = 'deck';
      run.deckMode = 'upgrade';
      break;
    case 'upgradeCard': {
      run.deck[data].up = true;
      run.overlay = null;
      run.deckMode = 'view';
      say(`${resolveCard(run.deck[data]).name} — reforged.`);
      sfx.buff();
      run.screen = 'map';
      break;
    }
    case 'eventChoice': {
      const ev = run.event;
      ev.def.choices[data].apply(run, rng, (result) => { ev.result = result; });
      ev.done = true;
      if (run.hp <= 0) run.hp = 1;
      sfx.click();
      break;
    }
    default: break;
  }
}

// Deterministic scenes for screenshots: ?shot=combat|map|reward|boss&seed=7
function setupShot(name) {
  rng = makeRng(hashSeed(name) ^ seed);
  run = createRun(rng, seed);
  run.hp = 54; run.gold = 187;
  run.relics = ['ember-idol', 'iron-bell', 'paper-crane', 'thorn-ring'];
  run.potions = ['fire', 'block', 'energy'];
  run.deck.push(
    { id: 'bell-ringer', up: true }, { id: 'pyre-waltz', up: false },
    { id: 'ember-heart', up: false }, { id: 'venom-wick', up: true },
    { id: 'glass-aegis', up: false }, { id: 'execution', up: false },
  );
  if (name === 'map') {
    run.screen = 'map';
    let node = run.map[0][1];
    for (let f = 0; f < 4; f++) {
      node.visited = true;
      run.node = node;
      run.floor = f;
      node = run.map[f + 1][node.next[0]];
    }
    return;
  }
  if (name === 'reward') {
    run.floor = 4;
    run.reward = {
      gold: 64, potion: { name: 'Lantern Oil' },
      relic: { name: 'Whetstone', text: 'Your first Attack each combat deals +5 damage.' },
      cards: [{ id: 'cataclysm-bell', up: false }, { id: 'infinite-wick', up: false }, { id: 'grand-finale', up: false }],
    };
    run.screen = 'reward';
    return;
  }
  run.floor = name === 'boss' ? 8 : 5;
  run.node = run.map[Math.min(8, run.floor)][0];
  startCombat(run, rng, name === 'boss' ? 'boss' : 'battle');
  run.screen = 'combat';
  const c = run.combat;
  if (name === 'boss') {
    c.enemies[0].hp = 112;
    c.enemies[0].vuln = 2;
    c.enemies[0].poison = 6;
    c.enemies[0].intent = { kind: 'toll', dmg: 21, shown: 24, hits: 1 };
    c.powers.push({ id: 'ember-heart', up: false }, { id: 'thorn-mantle', up: false });
    c.str = 3; c.thorns = 5; c.block = 14; c.energy = 2; c.turn = 6;
    c.hand = [
      { id: 'execution', up: true }, { id: 'cataclysm-bell', up: false },
      { id: 'mirror-guard', up: false }, { id: 'last-lantern', up: false },
      { id: 'twin-fangs', up: true },
    ];
  } else {
    // a mid-fight cover: two enemies, readable intents, a hand with a plan
    run.floor = 5;
    startCombat(run, rng, 'battle');
    const cc = run.combat;
    cc.turn = 3;
    cc.block = 11; cc.str = 2; cc.thorns = 2; cc.energy = 2;
    cc.hand = [
      { id: 'bell-ringer', up: true }, { id: 'sweeping-ash', up: false },
      { id: 'mark-of-soot', up: false }, { id: 'iron-psalm', up: true },
      { id: 'twin-fangs', up: false },
    ];
    cc.drawPile = cc.drawPile.slice(0, 7);
    cc.discard = cc.discard.concat([{ id: 'ward', up: false }, { id: 'ember-strike', up: false }, { id: 'kindle', up: false }]);
    const knight = spawnEnemy('rust-knight', rng, 6);
    knight.hp = 34; knight.vuln = 2;
    knight.intent = { kind: 'attack', dmg: 12, shown: 12, hits: 1 };
    const cantor = spawnEnemy('pale-cantor', rng, 6);
    cantor.hp = 27; cantor.poison = 4; cantor.block = 6;
    cantor.intent = { kind: 'debuff', weak: 2 };
    cc.enemies = [knight, cantor];
    cc.floaters.push(
      { x: 725, y: 196, text: '-18', color: '#ff5252', size: 40, t: 0.25, life: 1.4 },
      { x: 985, y: 216, text: 'POISON 4', color: '#9be15d', size: 22, t: 0.4, life: 1.4 },
    );
  }
  ui.mouse = { x: 640, y: 300 };
}
if (params.has('shot')) setupShot(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  run.time += dt;
  run.shake = Math.max(0, run.shake - dt * 26);
  if (run.messageT > 0) run.messageT -= dt;
  if (run.screen === 'combat') updateCombat(run, rng, dt);
  ctx.fillStyle = '#0b0910';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(view.ox, view.oy);
  ctx.scale(view.scale, view.scale);
  hits = render(ctx, run, ui);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
