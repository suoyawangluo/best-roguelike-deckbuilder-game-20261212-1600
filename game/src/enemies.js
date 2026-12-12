// enemies.js — the things that ring in the dark. Each enemy is a small
// intent machine: a weighted pattern the player can read one turn ahead.
// Intent kinds: attack (dmg x hits), block, buff (Strength), debuff
// (weak/vuln/poison on the player), summon (boss), toll (big attack).

export const ENEMY_LIBRARY = {
  'husk-rat': { name: 'Husk Rat', hp: [14, 18], shape: 'rat', hue: 28, scale: 0.72,
    pattern: [{ kind: 'attack', dmg: 5, w: 3 }, { kind: 'attack', dmg: 3, hits: 2, w: 2 }, { kind: 'block', block: 6, w: 1 }] },
  'soot-imp': { name: 'Soot Imp', hp: [18, 24], shape: 'imp', hue: 16, scale: 0.8,
    pattern: [{ kind: 'attack', dmg: 7, w: 3 }, { kind: 'debuff', weak: 1, w: 2 }, { kind: 'buff', str: 2, w: 1 }] },
  'cinder-hound': { name: 'Cinder Hound', hp: [24, 30], shape: 'hound', hue: 8, scale: 0.9,
    pattern: [{ kind: 'attack', dmg: 6, hits: 2, w: 3 }, { kind: 'attack', dmg: 11, w: 2 }, { kind: 'buff', str: 2, w: 1 }] },
  'drowned-acolyte': { name: 'Drowned Acolyte', hp: [26, 34], shape: 'acolyte', hue: 190, scale: 1,
    pattern: [{ kind: 'attack', dmg: 7, w: 3 }, { kind: 'debuff', poison: 3, w: 2 }, { kind: 'block', block: 10, w: 2 }] },
  'mirror-wraith': { name: 'Mirror Wraith', hp: [28, 36], shape: 'wraith', hue: 265, scale: 1,
    pattern: [{ kind: 'attack', dmg: 8, w: 3 }, { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'attack', dmg: 5, hits: 3, w: 1 }] },
  'thorn-revenant': { name: 'Thorn Revenant', hp: [36, 44], shape: 'revenant', hue: 130, scale: 1.05,
    pattern: [{ kind: 'attack', dmg: 9, w: 3 }, { kind: 'buff', str: 3, w: 1 }, { kind: 'block', block: 12, w: 2 }] },
  'pale-cantor': { name: 'Pale Cantor', hp: [32, 40], shape: 'cantor', hue: 45, scale: 1,
    pattern: [{ kind: 'debuff', weak: 2, w: 2 }, { kind: 'attack', dmg: 11, w: 3 }, { kind: 'buff', str: 2, w: 2 }] },
  'rust-knight': { name: 'Rust Knight', hp: [44, 52], shape: 'knight', hue: 20, scale: 1.12,
    pattern: [{ kind: 'attack', dmg: 12, w: 3 }, { kind: 'block', block: 15, w: 2 }, { kind: 'attack', dmg: 6, hits: 2, w: 2 }] },
  'bell-golem': { name: 'Bell Golem', hp: [52, 62], shape: 'golem', hue: 42, scale: 1.25,
    pattern: [{ kind: 'attack', dmg: 14, w: 3 }, { kind: 'block', block: 16, w: 2 }, { kind: 'buff', str: 3, w: 1 }] },
  // elites
  'choir-of-teeth': { name: 'Choir of Teeth', hp: [70, 78], shape: 'choir', hue: 350, scale: 1.3, elite: true,
    pattern: [{ kind: 'attack', dmg: 6, hits: 3, w: 3 }, { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'buff', str: 2, w: 2 }, { kind: 'attack', dmg: 16, w: 2 }] },
  'the-archivist': { name: 'The Archivist', hp: [78, 86], shape: 'archivist', hue: 210, scale: 1.3, elite: true,
    pattern: [{ kind: 'attack', dmg: 13, w: 3 }, { kind: 'debuff', poison: 4, w: 2 }, { kind: 'block', block: 18, w: 2 }, { kind: 'buff', str: 3, w: 1 }] },
  // boss
  'mother-of-bells': { name: 'Mother of Bells', hp: [136, 136], shape: 'mother', hue: 38, scale: 1.65, boss: true,
    pattern: [{ kind: 'attack', dmg: 11, hits: 2, w: 3 }, { kind: 'summon', w: 1 }, { kind: 'debuff', weak: 2, vuln: 1, w: 2 },
      { kind: 'toll', dmg: 21, w: 2 }, { kind: 'buff', str: 3, w: 1 }] },
};

export function spawnEnemy(id, rng, floorScale = 0) {
  const def = ENEMY_LIBRARY[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + floorScale;
  return {
    id, name: def.name, shape: def.shape, hue: def.hue, scale: def.scale,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    intent: null, lastKind: null, phase2: false,
    flash: 0, lunge: 0, shake: 0, bobSeed: rng.range(0, 6.28), dead: false, deathT: 0,
  };
}

// Pick the next intent. Never repeats a buff twice; the boss summons at
// most twice and tolls harder below half health (phase two).
export function rollIntent(enemy, rng, alliesAlive) {
  const def = ENEMY_LIBRARY[enemy.id];
  let options = def.pattern.filter((p) => {
    if (p.kind === 'buff' && enemy.lastKind === 'buff') return false;
    if (p.kind === 'summon' && (alliesAlive >= 3 || enemy.summons >= 2)) return false;
    return true;
  });
  if (!options.length) options = def.pattern;
  const chosen = rng.weighted(options.map((p) => [p, p.w || 1]));
  const intent = { ...chosen };
  if (intent.kind === 'attack' || intent.kind === 'toll') {
    let dmg = intent.dmg + enemy.str;
    if (enemy.boss && enemy.hp <= enemy.maxHp / 2) dmg += 3;
    intent.shown = dmg;
    intent.hits = intent.hits || 1;
  }
  enemy.intent = intent;
  enemy.lastKind = intent.kind;
  return intent;
}

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return intent.hits > 1 ? `${intent.shown}x${intent.hits}` : `${intent.shown}`;
    case 'toll': return `${intent.shown}!`;
    case 'block': return `${intent.block}`;
    case 'buff': return `+${intent.str} STR`;
    case 'debuff': return intent.poison ? `PSN ${intent.poison}` : intent.vuln ? `VULN ${intent.vuln}` : `WEAK ${intent.weak}`;
    case 'summon': return 'SUMMON';
    default: return '';
  }
}

// Encounter tables by depth: early floors teach, late floors combine.
export function rollEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['mother-of-bells'];
  if (kind === 'elite') return [rng.pick(['choir-of-teeth', 'the-archivist'])];
  const early = [['husk-rat', 'husk-rat'], ['soot-imp'], ['husk-rat', 'soot-imp'], ['cinder-hound']];
  const mid = [['drowned-acolyte', 'husk-rat'], ['mirror-wraith'], ['cinder-hound', 'soot-imp'],
    ['thorn-revenant'], ['pale-cantor', 'husk-rat'], ['drowned-acolyte', 'drowned-acolyte']];
  const late = [['rust-knight'], ['bell-golem'], ['mirror-wraith', 'pale-cantor'],
    ['thorn-revenant', 'cinder-hound'], ['rust-knight', 'soot-imp'], ['bell-golem', 'husk-rat']];
  if (floor <= 1) return rng.pick(early);
  if (floor <= 4) return rng.pick(mid);
  return rng.pick(late);
}
