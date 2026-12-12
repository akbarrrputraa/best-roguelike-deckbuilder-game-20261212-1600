// Keepers, sea-creatures, relics, potions and events: the cast of the spire.
// Enemy moves are weighted intents the player reads before committing energy:
// attack (with hits), block, buff (Might), debuff (Weak/Vulnerable/Frail),
// heal, or a heavy "slam" telegraphed a turn ahead by its intent label.

export const HEROES = [
  {
    id: 'maren', name: 'Maren', role: 'The Lanternkeeper', hp: 72, hue: 42, icon: '🏮',
    blurb: 'Keeps the light burning above the flood. Balanced, stubborn, and very hard to drown.',
    relic: 'ember-lantern',
    deck: ['jab', 'jab', 'jab', 'jab', 'brace', 'brace', 'brace', 'brace', 'lantern-flare', 'tidal-guard'],
  },
  {
    id: 'sella', name: 'Sella', role: 'The Brinewitch', hp: 64, hue: 110, icon: '🧪',
    blurb: 'Bottles the poison tide and pours it back. Fragile, patient, lethal over time.',
    relic: 'salt-pouch',
    deck: ['jab', 'jab', 'jab', 'brace', 'brace', 'brace', 'brine-vial', 'brine-vial', 'brine-dart', 'weakening-mist'],
  },
  {
    id: 'rho', name: 'Captain Rho', role: 'The Wreck-Diver', hp: 80, hue: 350, icon: '⚓',
    blurb: 'Dives the wrecks the spire swallows. Hits like a falling anchor and shrugs off the rest.',
    relic: 'whalebone',
    deck: ['jab', 'jab', 'jab', 'jab', 'jab', 'brace', 'brace', 'brace', 'captains-order', 'heavy-anchor'],
  },
];

function foe(id, name, epithet, shape, hue, hp, moves, tier = 'normal') {
  return { id, name, epithet, shape, hue, hp, moves, tier };
}

export const ENEMIES = [
  foe('snapper', 'Snapper Crab', 'tidepool bully', 'crab', 14, [30, 38], [
    { kind: 'attack', dmg: 7, weight: 3, label: 'Snap' },
    { kind: 'block', block: 8, weight: 2, label: 'Shell Up' },
    { kind: 'attack', dmg: 4, hits: 2, weight: 2, label: 'Double Pinch' },
  ]),
  foe('gull', 'Wreck Gull', 'thief of bright things', 'gull', 200, [24, 30], [
    { kind: 'attack', dmg: 6, weight: 3, label: 'Dive' },
    { kind: 'debuff', status: 'weak', n: 1, weight: 2, label: 'Screech' },
    { kind: 'attack', dmg: 9, weight: 1, label: 'Beak Lunge' },
  ]),
  foe('jelly', 'Lantern Jelly', 'it glows, it stings', 'jelly', 300, [26, 34], [
    { kind: 'attack', dmg: 5, weight: 2, label: 'Sting' },
    { kind: 'debuff', status: 'vuln', n: 2, weight: 2, label: 'Numbing Glow' },
    { kind: 'buff', might: 2, weight: 1, label: 'Charge' },
  ]),
  foe('hermit', 'Hermit Knight', 'a crab in borrowed armor', 'hermit', 36, [40, 50], [
    { kind: 'attack', dmg: 9, weight: 3, label: 'Lance Jab' },
    { kind: 'block', block: 12, weight: 2, label: 'Raise Shield' },
    { kind: 'attack', dmg: 13, weight: 1, label: 'Charge' },
  ]),
  foe('eel', 'Glass Eel', 'seen only when it bites', 'eel', 168, [32, 40], [
    { kind: 'attack', dmg: 4, hits: 3, weight: 2, label: 'Coil Strike' },
    { kind: 'attack', dmg: 11, weight: 2, label: 'Shock Bite' },
    { kind: 'debuff', status: 'frail', n: 2, weight: 1, label: 'Static Haze' },
  ]),
  foe('squid', 'Ink Squid', 'cartographer of darkness', 'squid', 262, [38, 46], [
    { kind: 'attack', dmg: 8, weight: 3, label: 'Tentacle Slap' },
    { kind: 'debuff', status: 'weak', n: 2, weight: 2, label: 'Ink Cloud' },
    { kind: 'buff', might: 3, weight: 1, label: 'Brood' },
  ]),
  foe('urchin', 'Urchin Brute', 'all spikes, no mercy', 'urchin', 282, [44, 54], [
    { kind: 'attack', dmg: 12, weight: 3, label: 'Spike Ram' },
    { kind: 'block', block: 10, weight: 2, label: 'Bristle' },
    { kind: 'attack', dmg: 6, hits: 2, weight: 2, label: 'Roll Through' },
  ]),
  foe('siren', 'Drowned Siren', 'she sings the stairs down', 'siren', 190, [42, 52], [
    { kind: 'attack', dmg: 10, weight: 2, label: 'Shatter Note' },
    { kind: 'debuff', status: 'vuln', n: 2, weight: 2, label: 'Luring Song' },
    { kind: 'heal', heal: 8, weight: 1, label: 'Drink the Tide' },
    { kind: 'buff', might: 2, weight: 1, label: 'Crescendo' },
  ]),
  foe('angler', 'Angler Warden', 'its lantern is not yours', 'angler', 48, [48, 58], [
    { kind: 'attack', dmg: 13, weight: 3, label: 'Jaw Snap' },
    { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Double Snap' },
    { kind: 'block', block: 14, weight: 1, label: 'Lurk' },
  ]),
  // Elites: bigger, meaner, guarding relics.
  foe('kraken-arm', 'Kraken Arm', 'the rest is below', 'kraken', 330, [86, 98], [
    { kind: 'attack', dmg: 9, hits: 2, weight: 3, label: 'Crush' },
    { kind: 'attack', dmg: 18, weight: 2, label: 'Slam' },
    { kind: 'debuff', status: 'frail', n: 2, weight: 1, label: 'Squeeze' },
  ], 'elite'),
  foe('bell-golem', 'Sunken Bell Golem', 'it tolls for keepers', 'golem', 44, [96, 110], [
    { kind: 'attack', dmg: 16, weight: 3, label: 'Toll' },
    { kind: 'block', block: 20, weight: 2, label: 'Resonate' },
    { kind: 'buff', might: 3, weight: 1, label: 'Deepen' },
  ], 'elite'),
  foe('pearl-wyrm', 'Pearl Wyrm', 'hoards the drowned light', 'wyrm', 150, [80, 92], [
    { kind: 'attack', dmg: 8, hits: 3, weight: 2, label: 'Pearl Barrage' },
    { kind: 'debuff', status: 'vuln', n: 3, weight: 2, label: 'Blinding Sheen' },
    { kind: 'attack', dmg: 20, weight: 1, label: 'Devour' },
  ], 'elite'),
  // The boss at the top landing.
  foe('leviathan', 'The Lantern Leviathan', 'it ate the first light', 'leviathan', 205, [190, 190], [
    { kind: 'attack', dmg: 14, weight: 3, label: 'Tidal Maw' },
    { kind: 'attack', dmg: 7, hits: 3, weight: 2, label: 'Fin Tempest' },
    { kind: 'debuff', status: 'weak', n: 2, weight: 2, label: 'Drown the Light' },
    { kind: 'buff', might: 3, weight: 1, label: 'Swell' },
    { kind: 'attack', dmg: 26, weight: 1, label: 'Swallow the Spire' },
  ], 'boss'),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by depth: [enemyIds, weight]. Later landings and deeper
// acts draw from the harder tables and scale enemy HP and damage.
export const ENCOUNTERS = {
  early: [
    [['snapper'], 3], [['gull', 'gull'], 2], [['jelly'], 2], [['snapper', 'gull'], 2], [['eel'], 1],
  ],
  mid: [
    [['hermit'], 2], [['squid', 'jelly'], 2], [['eel', 'gull'], 2], [['urchin'], 2], [['siren'], 1], [['snapper', 'snapper'], 1],
  ],
  late: [
    [['angler'], 2], [['siren', 'jelly'], 2], [['urchin', 'eel'], 2], [['hermit', 'squid'], 1], [['angler', 'gull'], 1],
  ],
  elite: [
    [['kraken-arm'], 1], [['bell-golem'], 1], [['pearl-wyrm'], 1],
  ],
};

export const RELICS = [
  { id: 'ember-lantern', name: 'Ember Lantern', icon: '🏮', desc: 'Start each combat with 6 Block.' },
  { id: 'salt-pouch', name: 'Salt Pouch', icon: '🧂', desc: 'Your Brine applies 1 extra stack.' },
  { id: 'whalebone', name: 'Whalebone Charm', icon: '🦴', desc: 'Start each combat with 1 Might.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: '🦪', desc: 'Heal 3 HP after each combat.' },
  { id: 'iron-kettle', name: 'Iron Kettle', icon: '🫖', desc: 'Gain 12 Max HP.' },
  { id: 'storm-bottle', name: 'Storm Bottle', icon: '🍾', desc: 'Gain 1 extra Energy on your first turn of combat.' },
  { id: 'gull-feather', name: 'Gull Feather', icon: '🪶', desc: 'Draw 2 extra cards on your first turn of combat.' },
  { id: 'anchor-charm', name: 'Anchor Charm', icon: '⚓', desc: 'Half your Block carries over between turns.' },
  { id: 'brass-compass', name: 'Brass Compass', icon: '🧭', desc: 'Shop prices are 25% lower.' },
  { id: 'cracked-bell', name: 'Cracked Bell', icon: '🔔', desc: 'Elites start combat Vulnerable (2) and always drop a potion.' },
  { id: 'captains-coat', name: "Captain's Coat", icon: '🧥', desc: 'Start each combat with 1 Dexterity.' },
  { id: 'lucky-doubloon', name: 'Lucky Doubloon', icon: '🪙', desc: 'Gain 40% more gold from combat.' },
  { id: 'glass-eye', name: 'Glass Eye', icon: '👁️', desc: 'Whenever you use a potion, draw 2 cards.' },
  { id: 'sailcloth', name: 'Sailcloth Hammock', icon: '⛵', desc: 'Resting heals 50% more.' },
  { id: 'thimble', name: 'Silver Thimble', icon: '🪡', desc: 'Card removal at shops is free.' },
  { id: 'abyss-heart', name: 'Abyss Heart', icon: '🖤', desc: 'Gain 1 extra Energy every turn.' },
  { id: 'coral-crown', name: 'Coral Crown', icon: '👑', desc: 'Start each combat with 8 Block and 1 Might.' },
  { id: 'message-bottle', name: 'Message Bottle', icon: '💌', desc: 'Card rewards offer 4 choices instead of 3.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'healing-draught', name: 'Healing Draught', icon: '🧪', desc: 'Heal 18 HP.', target: 'self' },
  { id: 'iron-tonic', name: 'Iron Tonic', icon: '🍶', desc: 'Gain 14 Block.', target: 'self' },
  { id: 'storm-elixir', name: 'Storm Elixir', icon: '⚡', desc: 'Gain 2 Energy.', target: 'self' },
  { id: 'might-brew', name: 'Might Brew', icon: '🍺', desc: 'Gain 2 Might.', target: 'self' },
  { id: 'brine-bomb', name: 'Brine Bomb', icon: '💣', desc: 'Apply 8 Brine to ALL enemies.', target: 'all' },
  { id: 'swift-draught', name: 'Swift Draught', icon: '🌀', desc: 'Draw 3 cards.', target: 'self' },
  { id: 'expose-oil', name: 'Expose Oil', icon: '🫙', desc: 'Apply 3 Vulnerable to an enemy.', target: 'enemy' },
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export const EVENTS = [
  {
    id: 'drowned-shrine', icon: '⛩️', title: 'The Drowned Shrine',
    text: 'A shrine to the first keeper stands knee-deep in black water. Coins glint in its bowl, and something glints back from below the surface.',
    choices: [
      { label: 'Pray at the shrine', hint: 'Heal 14 HP', fx: [['heal', 14]] },
      { label: 'Take the coins', hint: 'Gain 70 gold. Gain a curse: Waterlogged', fx: [['gold', 70], ['curse', 'waterlogged']] },
      { label: 'Leave it be', hint: 'Nothing happens', fx: [] },
    ],
  },
  {
    id: 'message-bottle-event', icon: '🍾', title: 'A Bottle, Still Sealed',
    text: 'A bottle bobs against the landing, its cork sealed with wax. Inside: a chart, a key, or a warning. The sea decides.',
    choices: [
      { label: 'Break the seal', hint: 'Gain a random relic', fx: [['relic']] },
      { label: 'Trade it to the gulls', hint: 'Gain 45 gold', fx: [['gold', 45]] },
    ],
  },
  {
    id: 'old-keeper', icon: '🧓', title: 'The Old Keeper',
    text: 'An old keeper mends a net that catches nothing. "Sit," she says. "The light can wait one story."',
    choices: [
      { label: 'Listen, then rest', hint: 'Heal 10 HP and upgrade a random card', fx: [['heal', 10], ['upgradeRandom']] },
      { label: 'Ask for her spare oil', hint: 'Gain 2 random potions', fx: [['potion'], ['potion']] },
      { label: 'Climb on', hint: 'Nothing happens', fx: [] },
    ],
  },
  {
    id: 'barnacle-door', icon: '🚪', title: 'The Barnacle Door',
    text: 'A door grown shut with barnacles. Behind it, the muffled clink of a hoard — or teeth. Prying it open will cost blood.',
    choices: [
      { label: 'Pry it open', hint: 'Lose 8 HP. Gain 90 gold and a potion', fx: [['loseHp', 8], ['gold', 90], ['potion']] },
      { label: 'Knock politely', hint: 'Gain a curse: Barnacle. Gain a relic', fx: [['curse', 'barnacle-curse'], ['relic']] },
      { label: 'Walk away', hint: 'Nothing happens', fx: [] },
    ],
  },
  {
    id: 'tide-pool', icon: '🪸', title: 'The Glowing Tide Pool',
    text: 'The pool glows with trapped starlight. Keepers swear a sip sharpens the mind — and thins the deck of everything you regret.',
    choices: [
      { label: 'Drink deep', hint: 'Remove a random card from your deck', fx: [['removeRandom']] },
      { label: 'Bottle the light', hint: 'Gain a potion and 25 gold', fx: [['potion'], ['gold', 25]] },
    ],
  },
  {
    id: 'wrecked-cart', icon: '🛒', title: 'The Wrecked Cart',
    text: 'A merchant\u2019s cart, wedged in the stairwell since the flood. Its strongbox is intact. Its owner is a skeleton in a very fine hat.',
    choices: [
      { label: 'Open the strongbox', hint: 'Gain 60 gold', fx: [['gold', 60]] },
      { label: 'Take the fine hat', hint: 'Gain 6 Max HP and heal 6', fx: [['maxHp', 6], ['heal', 6]] },
    ],
  },
];
