// The card pool. A card definition is data only: cost, type, rarity, target,
// an icon and hue for its art medallion, a text template with {value} slots,
// the base values, the upgraded values, and a list of effects for the engine.
// Effect ops: dmg, dmgAll, dmgIfVuln, dmgEqBlock, block, doubleBlock, draw,
// discardHandDraw, energy, vuln, weak, brine, brineAll, doubleBrine, might,
// doubleMight, dex, heal, loseHp, gold, thorns, regen, drawPerTurn,
// energyPerTurn, mightPerTurn, retainBlock.

function card(id, name, cost, type, rarity, target, icon, hue, text, v, up, fx, flags = {}) {
  return { id, name, cost, type, rarity, target, icon, hue, text, v, up, fx, ...flags };
}

export const CARDS = [
  // ---- starters (every keeper) ----
  card('jab', 'Harpoon Jab', 1, 'attack', 'starter', 'enemy', '🪝', 16,
    'Deal <b>{dmg}</b> damage.', { dmg: 6 }, { dmg: 9 }, [['dmg', 'dmg']]),
  card('brace', 'Brace', 1, 'skill', 'starter', 'self', '🛡️', 205,
    'Gain <b>{block}</b> Block.', { block: 5 }, { block: 8 }, [['block', 'block']]),
  card('lantern-flare', 'Lantern Flare', 1, 'attack', 'starter', 'all', '🏮', 38,
    'Deal <b>{dmg}</b> damage to ALL enemies. Apply <b>{weak}</b> Weak.',
    { dmg: 4, weak: 1 }, { dmg: 6, weak: 2 }, [['dmgAll', 'dmg'], ['weakAll', 'weak']]),
  card('brine-vial', 'Brine Vial', 1, 'skill', 'starter', 'enemy', '🧪', 96,
    'Apply <b>{brine}</b> Brine.', { brine: 4 }, { brine: 6 }, [['brine', 'brine']]),
  card('captains-order', "Captain's Order", 1, 'skill', 'starter', 'self', '📣', 348,
    'Gain <b>{might}</b> Might. Draw <b>{draw}</b> card.',
    { might: 1, draw: 1 }, { might: 2, draw: 1 }, [['might', 'might'], ['draw', 'draw']]),

  // ---- common attacks ----
  card('twin-hooks', 'Twin Hooks', 1, 'attack', 'common', 'enemy', '⚓', 190,
    'Deal <b>{dmg}</b> damage <b>twice</b>.', { dmg: 4 }, { dmg: 5 }, [['dmg', 'dmg', 2]]),
  card('sweeping-oar', 'Sweeping Oar', 1, 'attack', 'common', 'all', '🚣', 172,
    'Deal <b>{dmg}</b> damage to ALL enemies.', { dmg: 6 }, { dmg: 9 }, [['dmgAll', 'dmg']]),
  card('heavy-anchor', 'Heavy Anchor', 2, 'attack', 'common', 'enemy', '⚓', 222,
    'Deal <b>{dmg}</b> damage.', { dmg: 15 }, { dmg: 20 }, [['dmg', 'dmg']]),
  card('hook-haul', 'Hook & Haul', 1, 'attack', 'common', 'enemy', '🎣', 150,
    'Deal <b>{dmg}</b> damage. Draw <b>{draw}</b> card.',
    { dmg: 7, draw: 1 }, { dmg: 10, draw: 1 }, [['dmg', 'dmg'], ['draw', 'draw']]),
  card('crack-shell', 'Crack the Shell', 1, 'attack', 'common', 'enemy', '🦀', 24,
    'Deal <b>{dmg}</b> damage. Apply <b>{vuln}</b> Vulnerable.',
    { dmg: 8, vuln: 2 }, { dmg: 11, vuln: 3 }, [['dmg', 'dmg'], ['vuln', 'vuln']]),
  card('brine-dart', 'Brine Dart', 0, 'attack', 'common', 'enemy', '🎯', 110,
    'Deal <b>{dmg}</b> damage. Apply <b>{brine}</b> Brine.',
    { dmg: 3, brine: 2 }, { dmg: 5, brine: 3 }, [['dmg', 'dmg'], ['brine', 'brine']]),
  card('riposte', 'Riposte', 1, 'attack', 'common', 'enemy', '🤺', 262,
    'Gain <b>{block}</b> Block. Deal <b>{dmg}</b> damage.',
    { block: 5, dmg: 6 }, { block: 7, dmg: 9 }, [['block', 'block'], ['dmg', 'dmg']]),
  card('salt-wounds', 'Salt in the Wounds', 1, 'attack', 'common', 'enemy', '🧂', 44,
    'Deal <b>{dmg}</b> damage. If the enemy is Vulnerable, deal <b>{bonus}</b> more.',
    { dmg: 6, bonus: 7 }, { dmg: 8, bonus: 10 }, [['dmgIfVuln', 'dmg', 'bonus']]),
  card('quick-lunge', 'Quick Lunge', 0, 'attack', 'common', 'enemy', '💨', 186,
    'Deal <b>{dmg}</b> damage.', { dmg: 4 }, { dmg: 6 }, [['dmg', 'dmg']]),

  // ---- common skills ----
  card('bulwark', 'Bulwark', 2, 'skill', 'common', 'self', '🧱', 210,
    'Gain <b>{block}</b> Block.', { block: 14 }, { block: 19 }, [['block', 'block']]),
  card('tidal-guard', 'Tidal Guard', 1, 'skill', 'common', 'self', '🌊', 198,
    'Gain <b>{block}</b> Block. Draw <b>{draw}</b> card.',
    { block: 7, draw: 1 }, { block: 10, draw: 1 }, [['block', 'block'], ['draw', 'draw']]),
  card('slipstream', 'Slipstream', 0, 'skill', 'common', 'self', '🌀', 178,
    'Draw <b>{draw}</b> cards. Exhaust.', { draw: 2 }, { draw: 3 }, [['draw', 'draw']], { exhaust: true }),
  card('lantern-oil', 'Lantern Oil', 0, 'skill', 'common', 'self', '🪔', 40,
    'Gain <b>{energy}</b> Energy. Exhaust.', { energy: 2 }, { energy: 3 }, [['energy', 'energy']], { exhaust: true }),
  card('weakening-mist', 'Weakening Mist', 1, 'skill', 'common', 'all', '🌫️', 160,
    'Apply <b>{weak}</b> Weak to ALL enemies.', { weak: 2 }, { weak: 3 }, [['weakAll', 'weak']]),
  card('expose', 'Expose the Gills', 0, 'skill', 'common', 'enemy', '👁️', 320,
    'Apply <b>{vuln}</b> Vulnerable. Exhaust.', { vuln: 2 }, { vuln: 3 }, [['vuln', 'vuln']], { exhaust: true }),
  card('mend-nets', 'Mend the Nets', 1, 'skill', 'common', 'self', '🩹', 130,
    'Heal <b>{heal}</b> HP. Exhaust.', { heal: 7 }, { heal: 11 }, [['heal', 'heal']], { exhaust: true }),
  card('fend-off', 'Fend Off', 1, 'skill', 'common', 'enemy', '✋', 230,
    'Gain <b>{block}</b> Block. Apply <b>{weak}</b> Weak.',
    { block: 8, weak: 1 }, { block: 11, weak: 2 }, [['block', 'block'], ['weak', 'weak']]),
  card('second-wind', 'Second Wind', 1, 'skill', 'common', 'self', '🍃', 140,
    'Discard your hand. Draw that many cards. Gain <b>{block}</b> Block.',
    { block: 5 }, { block: 9 }, [['discardHandDraw'], ['block', 'block']]),

  // ---- uncommon ----
  card('shield-bash', 'Shield Bash', 1, 'attack', 'uncommon', 'enemy', '💥', 28,
    'Deal damage equal to your <b>Block</b>.', {}, {}, [['dmgEqBlock']]),
  card('entrench', 'Entrench', 1, 'skill', 'uncommon', 'self', '🏰', 216,
    '<b>Double</b> your Block.', {}, {}, [['doubleBlock']]),
  card('concentrate-brine', 'Concentrate Brine', 1, 'skill', 'uncommon', 'enemy', '⚗️', 88,
    '<b>Double</b> an enemy\u2019s Brine.', {}, {}, [['doubleBrine']]),
  card('venom-bloom', 'Venom Bloom', 1, 'skill', 'uncommon', 'all', '🪼', 282,
    'Apply <b>{brine}</b> Brine to ALL enemies.', { brine: 4 }, { brine: 6 }, [['brineAll', 'brine']]),
  card('flex', 'Haul Together', 0, 'skill', 'uncommon', 'self', '💪', 8,
    'Gain <b>{might}</b> Might. Exhaust.', { might: 2 }, { might: 3 }, [['might', 'might']], { exhaust: true }),
  card('limit-break', 'Break the Tide', 1, 'skill', 'uncommon', 'self', '🔱', 356,
    '<b>Double</b> your Might. Exhaust.', {}, {}, [['doubleMight']], { exhaust: true }),
  card('glass-harpoon', 'Glass Harpoon', 1, 'attack', 'uncommon', 'enemy', '🔱', 196,
    'Deal <b>{dmg}</b> damage. Lose <b>{loseHp}</b> HP.',
    { dmg: 16, loseHp: 2 }, { dmg: 21, loseHp: 2 }, [['dmg', 'dmg'], ['loseHp', 'loseHp']]),
  card('storm-of-hooks', 'Storm of Hooks', 2, 'attack', 'uncommon', 'all', '🪝', 240,
    'Deal <b>{dmg}</b> damage to ALL enemies <b>twice</b>.',
    { dmg: 5 }, { dmg: 7 }, [['dmgAll', 'dmg', 2]]),
  card('deep-breath', 'Deep Breath', 1, 'power', 'uncommon', 'self', '🫁', 168,
    'At the start of your turn, draw <b>{draw}</b> extra card.',
    { draw: 1 }, { draw: 1 }, [['drawPerTurn', 'draw']]),
  card('iron-hull', 'Iron Hull', 1, 'power', 'uncommon', 'self', '🚢', 226,
    'Whenever you are attacked, deal <b>{thorns}</b> damage back.',
    { thorns: 3 }, { thorns: 5 }, [['thorns', 'thorns']]),
  card('rising-tide', 'Rising Tide', 1, 'power', 'uncommon', 'self', '🌅', 32,
    'At the start of your turn, gain <b>{might}</b> Might.',
    { might: 1 }, { might: 1 }, [['mightPerTurn', 'might']]),
  card('barnacle-armor', 'Barnacle Armor', 1, 'power', 'uncommon', 'self', '🐚', 120,
    'Gain <b>{dex}</b> Dexterity. Block cards give that much more.',
    { dex: 2 }, { dex: 3 }, [['dex', 'dex']]),
  card('kelp-wrap', 'Kelp Wrap', 1, 'power', 'uncommon', 'self', '🌿', 104,
    'Heal <b>{regen}</b> HP at the start of your turn.',
    { regen: 3 }, { regen: 5 }, [['regen', 'regen']]),
  card('undertow', 'Undertow', 1, 'skill', 'uncommon', 'all', '🕳️', 252,
    'Apply <b>{vuln}</b> Vulnerable and <b>{weak}</b> Weak to ALL enemies.',
    { vuln: 1, weak: 1 }, { vuln: 2, weak: 2 }, [['vulnAll', 'vuln'], ['weakAll', 'weak']]),
  card('treasure-sense', 'Treasure Sense', 0, 'skill', 'uncommon', 'self', '🗺️', 48,
    'Gain <b>{gold}</b> gold. Draw <b>{draw}</b> card. Exhaust.',
    { gold: 18, draw: 1 }, { gold: 28, draw: 1 }, [['gold', 'gold'], ['draw', 'draw']], { exhaust: true }),

  // ---- rare ----
  card('leviathan-call', 'Call the Leviathan', 3, 'attack', 'rare', 'all', '🐋', 208,
    'Deal <b>{dmg}</b> damage to ALL enemies. Apply <b>{vuln}</b> Vulnerable.',
    { dmg: 22, vuln: 2 }, { dmg: 30, vuln: 3 }, [['dmgAll', 'dmg'], ['vulnAll', 'vuln']]),
  card('tempest', 'Tempest', 'X', 'attack', 'rare', 'enemy', '⛈️', 258,
    'Deal <b>{dmg}</b> damage <b>X times</b>.', { dmg: 7 }, { dmg: 9 }, [['dmgX', 'dmg']]),
  card('storm-lantern', 'Storm Lantern', 2, 'power', 'rare', 'self', '🔦', 52,
    'Gain <b>{energy}</b> extra Energy every turn.',
    { energy: 1 }, { energy: 1 }, [['energyPerTurn', 'energy']]),
  card('unsinkable', 'Unsinkable', 2, 'power', 'rare', 'self', '🛟', 184,
    'Your Block no longer expires at the start of your turn.',
    {}, {}, [['retainBlock']]),
  card('heart-of-reef', 'Heart of the Reef', 2, 'skill', 'rare', 'self', '🪸', 340,
    'Gain <b>{block}</b> Block. Heal <b>{heal}</b> HP. Exhaust.',
    { block: 16, heal: 10 }, { block: 22, heal: 14 }, [['block', 'block'], ['heal', 'heal']], { exhaust: true }),
  card('executioners-hook', "Executioner's Hook", 2, 'attack', 'rare', 'enemy', '☠️', 0,
    'Deal <b>{dmg}</b> damage. If this kills, gain <b>{energy}</b> Energy and draw <b>{draw}</b>.',
    { dmg: 18, energy: 1, draw: 2 }, { dmg: 24, energy: 1, draw: 2 }, [['dmgKillBonus', 'dmg']]),
  card('perfect-storm', 'Perfect Storm', 2, 'skill', 'rare', 'self', '🌪️', 272,
    'Draw <b>{draw}</b> cards. Gain <b>{energy}</b> Energy. Exhaust.',
    { draw: 3, energy: 2 }, { draw: 4, energy: 2 }, [['draw', 'draw'], ['energy', 'energy']], { exhaust: true }),

  // ---- curses (events inflict these; shops can remove them) ----
  card('waterlogged', 'Waterlogged', null, 'curse', 'curse', 'none', '💧', 220,
    'Unplayable. Ethereal.', {}, {}, [], { ethereal: true }),
  card('barnacle-curse', 'Barnacle', null, 'curse', 'curse', 'none', '🦪', 90,
    'Unplayable. At the end of your turn, lose <b>2</b> HP if this is in your hand.',
    {}, {}, [], { endTurnLoseHp: 2 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardValues(def, upgraded) {
  return upgraded ? { ...def.v, ...def.up } : { ...def.v };
}

export function cardText(def, upgraded) {
  const values = cardValues(def, upgraded);
  return def.text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? '?'));
}

export function draftPool() {
  return CARDS.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
}

export function rollDraft(rng, count, { rareBoost = 0 } = {}) {
  const pool = draftPool();
  const byRarity = {
    common: pool.filter((c) => c.rarity === 'common'),
    uncommon: pool.filter((c) => c.rarity === 'uncommon'),
    rare: pool.filter((c) => c.rarity === 'rare'),
  };
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const rarity = rng.weighted([[62, 'common'], [30, 'uncommon'], [8 + rareBoost, 'rare']]);
    const def = rng.pick(byRarity[rarity]);
    if (chosen.some((c) => c.id === def.id)) continue;
    chosen.push(def);
  }
  return chosen;
}
