// Boot, plus deterministic screenshot scenes (?shot=combat|map|reward|boss)
// that stage real game states — same engine, same renderer, fixed seed — so
// the entry's screenshots are honest renders of the game as played.

import { UI } from './ui.js';
import { Game, makeCard } from './engine.js';

const ui = new UI(document.getElementById('app'));
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') || 'tide-ember-4213';

function stageCombat() {
  const g = new Game('maren', seed);
  g.floor = 6;
  g.hp = 54; g.gold = 137;
  g.relics = ['ember-lantern', 'tide-pearl', 'gull-feather', 'lucky-doubloon'];
  g.potions = ['healing-draught', 'brine-bomb', 'storm-elixir'];
  g.deck.push(makeCard('crack-shell'), makeCard('tidal-guard', true), makeCard('venom-bloom'), makeCard('twin-hooks'));
  g.startCombat('battle');
  const c = g.combat;
  c.turn = 3;
  c.enemies = [
    { defId: 'hermit', name: 'Hermit Knight', epithet: 'a crab in borrowed armor', shape: 'hermit', hue: 36,
      hp: 31, maxHp: 46, block: 0, status: { vuln: 2, brine: 4 }, intent: { kind: 'attack', dmg: 13, label: 'Charge' }, lastMoves: [], dmgBonus: 0 },
    { defId: 'squid', name: 'Ink Squid', epithet: 'cartographer of darkness', shape: 'squid', hue: 262,
      hp: 42, maxHp: 42, block: 6, status: { weak: 1 }, intent: { kind: 'debuff', status: 'weak', n: 2, label: 'Ink Cloud' }, lastMoves: [], dmgBonus: 0 },
  ];
  c.hand = [makeCard('crack-shell'), makeCard('tidal-guard', true), makeCard('twin-hooks'), makeCard('venom-bloom'), makeCard('lantern-flare')];
  c.drawPile = g.deck.slice(0, 6);
  c.discardPile = g.deck.slice(6, 9);
  c.exhaustPile = [makeCard('slipstream')];
  c.energy = 3; c.block = 9;
  c.status = { might: 1 };
  g.log = ['Hermit Knight: Lance Jab', 'You block 9', 'Brine burns Hermit Knight for 4', 'You play Crack the Shell'];
  return g;
}

function stageMap() {
  const g = new Game('sella', seed);
  g.hp = 47; g.gold = 186;
  g.relics = ['salt-pouch', 'brass-compass', 'tide-pearl', 'cracked-bell'];
  g.potions = ['healing-draught', 'expose-oil'];
  g.deck.push(makeCard('concentrate-brine'), makeCard('brine-dart', true), makeCard('weakening-mist'), makeCard('deep-breath'));
  // Walk a plausible path up the first five landings.
  let node = g.map[0][0];
  for (let step = 0; step < 5; step++) {
    node.done = true;
    g.currentNodeId = node.id;
    g.floor = node.floor + 1;
    const nextId = node.next[Math.min(1, node.next.length - 1)];
    node = g.nodeById(nextId);
  }
  g.stats.kills = 11; g.stats.elites = 1;
  g.screen = 'map';
  return g;
}

function stageReward() {
  const g = new Game('rho', seed);
  g.floor = 8; g.hp = 58; g.gold = 214;
  g.relics = ['whalebone', 'ember-lantern', 'storm-bottle'];
  g.potions = ['might-brew'];
  g.deck.push(makeCard('flex'), makeCard('shield-bash'), makeCard('bulwark', true));
  g.reward = {
    gold: 47, from: 'elite',
    cards: ['leviathan-call', 'entrench', 'storm-of-hooks', 'perfect-storm'],
    relic: 'coral-crown', potion: 'brine-bomb',
  };
  g.screen = 'reward';
  return g;
}

function stageBoss() {
  const g = new Game('maren', seed);
  g.floor = 15; g.hp = 41; g.gold = 63;
  g.relics = ['ember-lantern', 'tide-pearl', 'gull-feather', 'anchor-charm', 'captains-coat', 'message-bottle'];
  g.potions = ['healing-draught', 'storm-elixir'];
  g.deck.push(makeCard('leviathan-call'), makeCard('storm-lantern'), makeCard('crack-shell', true), makeCard('heart-of-reef'));
  g.startCombat('boss');
  const c = g.combat;
  c.turn = 6;
  c.enemies[0].hp = 118;
  c.enemies[0].status = { vuln: 2, brine: 7, weak: 1 };
  c.enemies[0].intent = { kind: 'attack', dmg: 26, label: 'Swallow the Spire' };
  c.hand = [makeCard('leviathan-call'), makeCard('crack-shell', true), makeCard('tidal-guard'), makeCard('expose'), makeCard('twin-hooks')];
  c.drawPile = g.deck.slice(0, 8);
  c.discardPile = g.deck.slice(8, 12);
  c.energy = 4; c.maxEnergy = 3; c.block = 12;
  c.status = { might: 2, dex: 1 };
  c.powers = [
    { id: 'storm-lantern', name: 'Storm Lantern', icon: '🔦', values: { energy: 1 } },
    { id: 'rising-tide', name: 'Rising Tide', icon: '🌅', values: { might: 1 } },
  ];
  g.log = ['The Lantern Leviathan rises!', 'Brine burns The Lantern Leviathan for 7', 'You play Storm Lantern'];
  return g;
}

if (shot === 'combat') ui.game = stageCombat();
else if (shot === 'map') ui.game = stageMap();
else if (shot === 'reward') ui.game = stageReward();
else if (shot === 'boss') ui.game = stageBoss();

ui.render();
window.__tidecall = ui;
