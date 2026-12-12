// run.js — one climb of the tower: the branching map of rooms, the deck,
// relics, potions, gold, and the non-combat rooms (shop, rest, events).

import { STARTER_DECK, RELICS, POTIONS, rollCardRewards } from './cards.js';

export const NODE_META = {
  battle: { icon: 'blade', label: 'Battle', color: '#e06c4f' },
  elite: { icon: 'crown', label: 'Elite', color: '#e04f7a' },
  rest: { icon: 'lantern', label: 'Rest', color: '#7ac74f' },
  shop: { icon: 'coin', label: 'Shop', color: '#e8b64c' },
  event: { icon: 'eye', label: 'Mystery', color: '#9a6ce0' },
  treasure: { icon: 'heart', label: 'Treasure', color: '#4fc7c0' },
  boss: { icon: 'bell', label: 'The Mother', color: '#ff5252' },
};

// Floors 0..7 of rooms, floor 8 the boss. Each room links to 1-2 rooms on
// the next floor, so the road you pick is the run you get.
export function generateMap(rng) {
  const floors = [];
  const counts = [3, 4, 4, 3, 4, 4, 3, 3];
  for (let f = 0; f < counts.length; f++) {
    const row = [];
    for (let i = 0; i < counts[f]; i++) {
      let type;
      if (f === 0) type = 'battle';
      else if (f === 7) type = rng.weighted([['rest', 3], ['shop', 2], ['battle', 1]]);
      else if (f === 3 && i === 1) type = 'treasure';
      else type = rng.weighted([['battle', 46], ['event', 16], ['elite', 12], ['rest', 10], ['shop', 9], ['treasure', 7]]);
      if (type === 'elite' && f < 2) type = 'battle';
      row.push({ floor: f, index: i, type, x: (i + 0.5) / counts[f] + rng.range(-0.03, 0.03), next: [], visited: false });
    }
    floors.push(row);
  }
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const sorted = floors[f + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].index);
      if (rng.chance(0.55) && sorted[1]) node.next.push(sorted[1].index);
      node.next = [...new Set(node.next)];
    }
    // every room above must be reachable from somewhere below
    for (const above of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(above.index))) {
        const below = floors[f].slice().sort((a, b) => Math.abs(a.x - above.x) - Math.abs(b.x - above.x))[0];
        below.next.push(above.index);
      }
    }
  }
  const boss = { floor: 8, index: 0, type: 'boss', x: 0.5, next: [], visited: false };
  for (const node of floors[7]) node.next = [0];
  floors.push([boss]);
  return floors;
}

export function createRun(rng, seed) {
  return {
    seed, screen: 'title', overlay: null,
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((c) => ({ ...c })),
    relics: [], potions: ['fire'],
    map: generateMap(rng), floor: -1, node: null,
    combat: null, reward: null, shop: null, event: null, restMode: null,
    stats: { combats: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, startedAt: Date.now() },
    message: '', messageT: 0, shake: 0, time: 0,
  };
}

export function availableNodes(run) {
  if (run.floor < 0) return run.map[0];
  if (!run.node) return [];
  const nextFloor = run.map[run.floor + 1] || [];
  return run.node.next.map((i) => nextFloor[i]).filter(Boolean);
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainRelic(run, rng) {
  const owned = new Set(run.relics);
  const options = RELICS.filter((r) => !owned.has(r.id));
  if (!options.length) { run.gold += 60; return null; }
  const relic = rng.pick(options);
  run.relics.push(relic.id);
  if (relic.id === 'glass-heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  return relic;
}

export function gainPotion(run, rng) {
  if (run.potions.length >= 3) return null;
  const potion = rng.pick(POTIONS);
  run.potions.push(potion.id);
  return potion;
}

export function addCardToDeck(run, entry) {
  const added = { ...entry };
  if (hasRelic(run, 'scribe-quill')) added.up = true;
  run.deck.push(added);
  return added;
}

export function rollShop(rng, run) {
  const cards = rollCardRewards(rng, 4).map((entry) => ({
    entry, price: rng.int(45, 95), sold: false,
  }));
  const owned = new Set(run.relics);
  const relicOptions = RELICS.filter((r) => !owned.has(r.id));
  return {
    cards,
    relic: relicOptions.length ? { id: rng.pick(relicOptions).id, price: rng.int(140, 190), sold: false } : null,
    potion: { id: rng.pick(POTIONS).id, price: rng.int(35, 55), sold: false },
    removePrice: 75, removed: false,
  };
}

export const EVENTS = [
  { id: 'weeping-bell', title: 'The Weeping Bell',
    body: 'A bell the size of a house hangs in black water. Something inside it is crying, very quietly, in your voice.',
    choices: [
      { label: 'Ring it. (Lose 6 HP, gain a relic)', apply: (run, rng, fx) => { run.hp = Math.max(1, run.hp - 6); const r = gainRelic(run, rng); fx(`The crying stops. You take the ${r ? r.name : 'gold it guarded'}.`); } },
      { label: 'Pray beneath it. (Heal 14 HP)', apply: (run, rng, fx) => { run.hp = Math.min(run.maxHp, run.hp + 14); fx('The water is warm. You rest, and the voice rests too.'); } },
      { label: 'Walk away.', apply: (run, rng, fx) => fx('Some doors are bells. You leave this one shut.') },
    ] },
  { id: 'moth-merchant', title: 'The Moth Merchant',
    body: 'A tall figure with moth wings weighs your memories on a brass scale. "One card," it says. "Any card. I pay in shine."',
    choices: [
      { label: 'Sell a memory. (Lose a random card, gain 90 Gold)', apply: (run, rng, fx) => {
          if (run.deck.length > 5) { const i = rng.int(0, run.deck.length - 1); run.deck.splice(i, 1); }
          run.gold += 90; fx('It eats the memory like a letter. The gold is real.'); } },
      { label: 'Buy a shine. (Pay 50 Gold, gain a potion)', apply: (run, rng, fx) => {
          if (run.gold >= 50) { run.gold -= 50; const p = gainPotion(run, rng); fx(p ? `It bottles a ${p.name} for you.` : 'Your belt is full; it keeps the gold anyway.'); }
          else fx('It shakes its head at your empty purse.'); } },
      { label: 'Refuse the scale.', apply: (run, rng, fx) => fx('The moth shrugs with all four arms.') },
    ] },
  { id: 'drowned-choir', title: 'The Drowned Choir',
    body: 'Pews rise from the flood. A choir of pale singers turns toward you, mouths full of river water, waiting for a conductor.',
    choices: [
      { label: 'Conduct them. (Upgrade 2 random cards)', apply: (run, rng, fx) => {
          const plain = run.deck.filter((c) => !c.up);
          for (let i = 0; i < 2 && plain.length; i++) plain.splice(rng.int(0, plain.length - 1), 1)[0].up = true;
          fx('The hymn rewrites two of your cards in a finer hand.'); } },
      { label: 'Sing the low part. (Gain 8 Max HP)', apply: (run, rng, fx) => { run.maxHp += 8; run.hp += 8; fx('Your chest aches, then widens. You can hold more song now.'); } },
      { label: 'Leave them waiting.', apply: (run, rng, fx) => fx('Their mouths close, one by one, like doors.') },
    ] },
  { id: 'iron-seed', title: 'The Iron Seed',
    body: 'In a crack of the stair grows a seed of black iron, warm as a coal. It pulses when your lantern swings near.',
    choices: [
      { label: 'Plant it in your palm. (Lose 4 HP, gain 2 Strength cards?)', apply: (run, rng, fx) => {
          run.hp = Math.max(1, run.hp - 4); addCardToDeck(run, { id: 'ember-heart', up: false });
          fx('Roots of iron thread your arm. Ember Heart joins your deck.'); } },
      { label: 'Sell it to the dark. (Gain 70 Gold)', apply: (run, rng, fx) => { run.gold += 70; fx('Coins rain from nowhere in particular.'); } },
      { label: 'Leave it growing.', apply: (run, rng, fx) => fx('It pulses on, patient as geology.') },
    ] },
];
