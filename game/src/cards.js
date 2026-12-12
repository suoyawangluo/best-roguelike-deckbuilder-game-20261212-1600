// cards.js — the card library, relics and potions of the Reliquary.
// A card is pure data: an ordered list of effect ops the combat engine runs.
// Ops: dmg/hits, all (damage every enemy), block, draw, energy, vuln, weak,
// poison, str, dex, thorns, heal, loseHp, gold, randomDmg, exec (bonus vs
// Vulnerable), blockPerDiscard, retainBlock, power flags (startEnergy,
// startDraw, firstAttack), exhaust, ethereal, retain.

export const CARD_LIBRARY = [
  // ---- starter deck ----
  { id: 'ember-strike', name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: 'flame',
    text: 'Deal 6 damage.', ops: [{ dmg: 6 }], up: { text: 'Deal 9 damage.', ops: [{ dmg: 9 }] } },
  { id: 'ward', name: 'Ward', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'shield',
    text: 'Gain 5 Block.', ops: [{ block: 5 }], up: { text: 'Gain 8 Block.', ops: [{ block: 8 }] } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', target: 'self', art: 'spark',
    text: 'Draw 1 card.', ops: [{ draw: 1 }], up: { text: 'Draw 2 cards. Exhaust.', ops: [{ draw: 2 }, { exhaust: true }] } },

  // ---- common ----
  { id: 'twin-fangs', name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'fangs',
    text: 'Deal 4 damage twice.', ops: [{ dmg: 4, hits: 2 }], up: { text: 'Deal 5 damage twice.', ops: [{ dmg: 5, hits: 2 }] } },
  { id: 'sweeping-ash', name: 'Sweeping Ash', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'wave',
    text: 'Deal 5 damage to ALL enemies.', ops: [{ all: 5 }], up: { text: 'Deal 8 damage to ALL enemies.', ops: [{ all: 8 }] } },
  { id: 'iron-psalm', name: 'Iron Psalm', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'bell',
    text: 'Gain 8 Block.', ops: [{ block: 8 }], up: { text: 'Gain 11 Block.', ops: [{ block: 11 }] } },
  { id: 'spark-jab', name: 'Spark Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', art: 'spark',
    text: 'Deal 4 damage.', ops: [{ dmg: 4 }], up: { text: 'Deal 6 damage.', ops: [{ dmg: 6 }] } },
  { id: 'cinder-veil', name: 'Cinder Veil', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'veil',
    text: 'Gain 4 Block. Draw 1 card.', ops: [{ block: 4 }, { draw: 1 }], up: { text: 'Gain 6 Block. Draw 1 card.', ops: [{ block: 6 }, { draw: 1 }] } },
  { id: 'heavy-toll', name: 'Heavy Toll', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: 'bell',
    text: 'Deal 14 damage.', ops: [{ dmg: 14 }], up: { text: 'Deal 18 damage.', ops: [{ dmg: 18 }] } },
  { id: 'leech-brand', name: 'Leech Brand', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'drop',
    text: 'Deal 5 damage. Heal 2 HP.', ops: [{ dmg: 5 }, { heal: 2 }], up: { text: 'Deal 7 damage. Heal 3 HP.', ops: [{ dmg: 7 }, { heal: 3 }] } },
  { id: 'mark-of-soot', name: 'Mark of Soot', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'mark',
    text: 'Apply 2 Vulnerable. Draw 1 card.', ops: [{ vuln: 2 }, { draw: 1 }], up: { text: 'Apply 3 Vulnerable. Draw 1 card.', ops: [{ vuln: 3 }, { draw: 1 }] } },
  { id: 'numbing-mist', name: 'Numbing Mist', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'mist',
    text: 'Apply 2 Weak. Gain 4 Block.', ops: [{ weak: 2 }, { block: 4 }], up: { text: 'Apply 3 Weak. Gain 6 Block.', ops: [{ weak: 3 }, { block: 6 }] } },
  { id: 'venom-wick', name: 'Venom Wick', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'venom',
    text: 'Apply 5 Poison.', ops: [{ poison: 5 }], up: { text: 'Apply 8 Poison.', ops: [{ poison: 8 }] } },
  { id: 'stoke', name: 'Stoke the Wick', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'flame',
    text: 'Gain 2 Energy. Exhaust.', ops: [{ energy: 2 }, { exhaust: true }], up: { text: 'Gain 2 Energy. Draw 1. Exhaust.', ops: [{ energy: 2 }, { draw: 1 }, { exhaust: true }] } },
  { id: 'shoulder-check', name: 'Shoulder Check', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'fist',
    text: 'Deal 7 damage. Gain 3 Block.', ops: [{ dmg: 7 }, { block: 3 }], up: { text: 'Deal 9 damage. Gain 5 Block.', ops: [{ dmg: 9 }, { block: 5 }] } },
  { id: 'grave-coin', name: 'Grave Coin', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'coin',
    text: 'Deal 8 damage. Gain 6 Gold if it kills.', ops: [{ dmg: 8 }, { goldOnKill: 6 }], up: { text: 'Deal 11 damage. Gain 10 Gold if it kills.', ops: [{ dmg: 11 }, { goldOnKill: 10 }] } },

  // ---- uncommon ----
  { id: 'bell-ringer', name: 'Bell Ringer', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'bell',
    text: 'Deal 9 damage. Apply 2 Vulnerable.', ops: [{ dmg: 9 }, { vuln: 2 }], up: { text: 'Deal 12 damage. Apply 3 Vulnerable.', ops: [{ dmg: 12 }, { vuln: 3 }] } },
  { id: 'glass-aegis', name: 'Glass Aegis', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', art: 'shield',
    text: 'Gain 14 Block.', ops: [{ block: 14 }], up: { text: 'Gain 18 Block.', ops: [{ block: 18 }] } },
  { id: 'fever-dream', name: 'Fever Dream', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'eye',
    text: 'Draw 3 cards. Exhaust.', ops: [{ draw: 3 }, { exhaust: true }], up: { cost: 0, text: 'Draw 3 cards. Exhaust.', ops: [{ draw: 3 }, { exhaust: true }] } },
  { id: 'blood-tithe', name: 'Blood Tithe', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', art: 'drop',
    text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', ops: [{ loseHp: 3 }, { energy: 2 }, { exhaust: true }],
    up: { text: 'Lose 3 HP. Gain 2 Energy. Draw 1. Exhaust.', ops: [{ loseHp: 3 }, { energy: 2 }, { draw: 1 }, { exhaust: true }] } },
  { id: 'pyre-waltz', name: 'Pyre Waltz', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'wave',
    text: 'Deal 7 damage to ALL. Draw 1 card.', ops: [{ all: 7 }, { draw: 1 }], up: { text: 'Deal 10 damage to ALL. Draw 1 card.', ops: [{ all: 10 }, { draw: 1 }] } },
  { id: 'thorn-mantle', name: 'Thorn Mantle', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'thorn',
    text: 'Gain 3 Thorns.', ops: [{ thorns: 3 }], up: { text: 'Gain 5 Thorns.', ops: [{ thorns: 5 }] } },
  { id: 'ember-heart', name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'heart',
    text: 'Gain 2 Strength.', ops: [{ str: 2 }], up: { text: 'Gain 3 Strength.', ops: [{ str: 3 }] } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'wave',
    text: 'Gain 2 Block for each card in your discard pile.', ops: [{ blockPerDiscard: 2 }],
    up: { text: 'Gain 3 Block for each card in your discard pile.', ops: [{ blockPerDiscard: 3 }] } },
  { id: 'execution', name: 'Execution', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'blade',
    text: 'Deal 10 damage. +12 if the enemy is Vulnerable.', ops: [{ dmg: 10 }, { exec: 12 }],
    up: { text: 'Deal 13 damage. +16 if the enemy is Vulnerable.', ops: [{ dmg: 13 }, { exec: 16 }] } },
  { id: 'siphon-soul', name: 'Siphon Soul', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', art: 'venom',
    text: 'Apply 4 Poison. Heal 3 HP.', ops: [{ poison: 4 }, { heal: 3 }], up: { text: 'Apply 6 Poison. Heal 5 HP.', ops: [{ poison: 6 }, { heal: 5 }] } },
  { id: 'mirror-guard', name: 'Mirror Guard', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'mirror',
    text: 'Gain 6 Block. Your Block does not expire this turn.', ops: [{ block: 6 }, { retainBlock: true }],
    up: { text: 'Gain 9 Block. Your Block does not expire this turn.', ops: [{ block: 9 }, { retainBlock: true }] } },
  { id: 'arc-of-cinders', name: 'Arc of Cinders', cost: 1, type: 'attack', rarity: 'uncommon', target: 'random', art: 'spark',
    text: 'Deal 6 damage to a random enemy, twice.', ops: [{ randomDmg: 6, hits: 2 }],
    up: { text: 'Deal 8 damage to a random enemy, twice.', ops: [{ randomDmg: 8, hits: 2 }] } },
  { id: 'patient-knife', name: 'Patient Knife', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'blade',
    text: 'Retain. Deal 11 damage.', ops: [{ dmg: 11 }], retain: true,
    up: { text: 'Retain. Deal 15 damage.', ops: [{ dmg: 15 }] } },
  { id: 'choir-of-ash', name: 'Choir of Ash', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'eye',
    text: 'At the start of your turn, draw 1 extra card.', ops: [{ startDraw: 1 }],
    up: { cost: 1, text: 'At the start of your turn, draw 1 extra card.', ops: [{ startDraw: 1 }] } },
  { id: 'iron-skin', name: 'Iron Skin', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'shield',
    text: 'Gain 2 Dexterity (Block cards give +2).', ops: [{ dex: 2 }], up: { text: 'Gain 3 Dexterity.', ops: [{ dex: 3 }] } },

  // ---- rare ----
  { id: 'cataclysm-bell', name: 'Cataclysm Bell', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'bell',
    text: 'Deal 16 damage to ALL. Apply 2 Vulnerable to ALL. Exhaust.', ops: [{ all: 16 }, { vulnAll: 2 }, { exhaust: true }],
    up: { text: 'Deal 21 damage to ALL. Apply 3 Vulnerable to ALL. Exhaust.', ops: [{ all: 21 }, { vulnAll: 3 }, { exhaust: true }] } },
  { id: 'phoenix-verse', name: 'Phoenix Verse', cost: 2, type: 'skill', rarity: 'rare', target: 'self', art: 'heart',
    text: 'Heal 12 HP. Exhaust.', ops: [{ heal: 12 }, { exhaust: true }], up: { text: 'Heal 18 HP. Exhaust.', ops: [{ heal: 18 }, { exhaust: true }] } },
  { id: 'titans-toll', name: "Titan's Toll", cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', art: 'fist',
    text: 'Deal 26 damage.', ops: [{ dmg: 26 }], up: { text: 'Deal 34 damage.', ops: [{ dmg: 34 }] } },
  { id: 'infinite-wick', name: 'Infinite Wick', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'flame',
    text: 'At the start of your turn, gain 1 Energy.', ops: [{ startEnergy: 1 }],
    up: { cost: 1, text: 'At the start of your turn, gain 1 Energy.', ops: [{ startEnergy: 1 }] } },
  { id: 'ashen-crown', name: 'Ashen Crown', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'crown',
    text: 'Gain 3 Strength and 2 Thorns.', ops: [{ str: 3 }, { thorns: 2 }], up: { text: 'Gain 4 Strength and 3 Thorns.', ops: [{ str: 4 }, { thorns: 3 }] } },
  { id: 'last-lantern', name: 'Last Lantern', cost: 0, type: 'skill', rarity: 'rare', target: 'self', art: 'lantern',
    text: 'Draw 2 cards. Gain 1 Energy. Exhaust. Ethereal.', ops: [{ draw: 2 }, { energy: 1 }, { exhaust: true }], ethereal: true,
    up: { text: 'Draw 3 cards. Gain 1 Energy. Exhaust. Ethereal.', ops: [{ draw: 3 }, { energy: 1 }, { exhaust: true }] } },
  { id: 'grand-finale', name: 'Grand Finale', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', art: 'blade',
    text: 'Deal 8 damage 3 times.', ops: [{ dmg: 8, hits: 3 }], up: { text: 'Deal 10 damage 3 times.', ops: [{ dmg: 10, hits: 3 }] } },
];

const byId = new Map(CARD_LIBRARY.map((c) => [c.id, c]));
export function cardDef(id) { return byId.get(id); }

// A deck entry is {id, up}. Resolve it to the effective card face.
export function resolveCard(entry) {
  const base = byId.get(entry.id);
  if (!entry.up || !base.up) return { ...base, up: false };
  return { ...base, ...base.up, name: base.name + '+', up: true, retain: base.retain, ethereal: base.ethereal, art: base.art };
}

export const STARTER_DECK = [
  'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike',
  'ward', 'ward', 'ward', 'ward', 'kindle',
].map((id) => ({ id, up: false }));

export function rollCardRewards(rng, count = 3) {
  const pool = CARD_LIBRARY.filter((c) => c.rarity !== 'starter');
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
    const options = pool.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!options.length) continue;
    const card = rng.pick(options);
    seen.add(card.id);
    out.push({ id: card.id, up: false });
  }
  return out;
}

export const RELICS = [
  { id: 'ember-idol', name: 'Ember Idol', art: 'flame', text: 'Start each combat with 1 Strength.' },
  { id: 'paper-crane', name: 'Paper Crane', art: 'eye', text: 'Draw 2 extra cards on your first turn.' },
  { id: 'iron-bell', name: 'Iron Bell', art: 'bell', text: 'Start each combat with 8 Block.' },
  { id: 'blood-vial', name: 'Blood Vial', art: 'drop', text: 'Heal 3 HP after each combat.' },
  { id: 'lucky-coin', name: 'Lucky Coin', art: 'coin', text: 'Gain 30% more Gold from combats.' },
  { id: 'whetstone', name: 'Whetstone', art: 'blade', text: 'Your first Attack each combat deals +5 damage.' },
  { id: 'thorn-ring', name: 'Thorn Ring', art: 'thorn', text: 'Start each combat with 2 Thorns.' },
  { id: 'candlewick', name: 'Candlewick', art: 'lantern', text: 'Gain 1 extra Energy every turn.' },
  { id: 'hourglass', name: 'Drowned Hourglass', art: 'mirror', text: 'Half your Block carries to the next turn.' },
  { id: 'glass-heart', name: 'Glass Heart', art: 'heart', text: '+12 Max HP. Heal 12 HP now.' },
  { id: 'scribe-quill', name: "Scribe's Quill", art: 'mark', text: 'Cards you add are upgraded.' },
  { id: 'moth-jar', name: 'Moth Jar', art: 'mist', text: 'Enemies drop potions far more often.' },
];
export const relicDef = (id) => RELICS.find((r) => r.id === id);

export const POTIONS = [
  { id: 'fire', name: 'Bottled Toll', art: 'bell', text: 'Deal 20 damage to an enemy.', target: 'enemy' },
  { id: 'block', name: 'Stone Draught', art: 'shield', text: 'Gain 12 Block.', target: 'self' },
  { id: 'energy', name: 'Lantern Oil', art: 'lantern', text: 'Gain 2 Energy.', target: 'self' },
  { id: 'heal', name: 'Phoenix Tears', art: 'heart', text: 'Heal 15 HP.', target: 'self' },
  { id: 'poison', name: 'Widow Venom', art: 'venom', text: 'Apply 8 Poison to ALL enemies.', target: 'all' },
  { id: 'strength', name: 'Giant Marrow', art: 'fist', text: 'Gain 3 Strength.', target: 'self' },
];
export const potionDef = (id) => POTIONS.find((p) => p.id === id);
