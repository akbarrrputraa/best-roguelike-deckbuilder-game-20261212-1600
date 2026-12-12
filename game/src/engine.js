// Run and combat engine: map generation, the card-playing rules, enemy
// intents, statuses, rewards, shops, rests and events. Pure logic — the UI
// renders state and forwards clicks; every mutation returns event objects
// ({kind, who, index, amount, text}) so the UI can float damage numbers,
// play sounds and write the combat log.

import { Rng } from './rng.js';
import { CARD_BY_ID, cardValues, rollDraft } from './cards.js';
import { ENCOUNTERS, ENEMY_BY_ID, EVENTS, HEROES, POTIONS, RELICS } from './creatures.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}

export const NODE_META = {
  battle: { icon: '⚔️', label: 'Battle' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🔥', label: 'Rest' },
  shop: { icon: '🛒', label: 'Shop' },
  event: { icon: '❓', label: 'Mystery' },
  treasure: { icon: '💎', label: 'Treasure' },
  boss: { icon: '🐋', label: 'THE LEVIATHAN' },
};

export class Game {
  constructor(heroId, seedText) {
    this.hero = HEROES.find((h) => h.id === heroId) || HEROES[0];
    this.seedText = seedText;
    this.rng = new Rng(seedText);
    this.act = 1;
    this.hp = this.hero.hp;
    this.maxHp = this.hero.hp;
    this.gold = 99;
    this.deck = this.hero.deck.map((id) => makeCard(id));
    this.relics = [this.hero.relic];
    this.potions = ['healing-draught'];
    this.screen = 'map';
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.stats = { floors: 0, kills: 0, elites: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0 };
    this.log = [];
    this.genMap();
  }

  hasRelic(id) { return this.relics.includes(id); }

  // ---------- map ----------
  genMap() {
    const rng = this.rng;
    const floors = 15;
    this.map = [];
    for (let f = 0; f < floors; f++) {
      let width;
      if (f === 0 || f === floors - 1) width = 1;
      else if (f === floors - 2) width = 2;
      else width = rng.int(2, 4);
      const row = [];
      for (let i = 0; i < width; i++) {
        row.push({ id: `${f}-${i}`, floor: f, col: i, type: 'battle', next: [], done: false });
      }
      this.map.push(row);
    }
    // Wire each node to 1-2 nodes on the next floor, preferring nearby columns.
    for (let f = 0; f < floors - 1; f++) {
      const here = this.map[f];
      const above = this.map[f + 1];
      for (const node of here) {
        const sorted = [...above].sort((a, b) =>
          Math.abs(a.col / Math.max(1, above.length - 1) - node.col / Math.max(1, here.length - 1)) -
          Math.abs(b.col / Math.max(1, above.length - 1) - node.col / Math.max(1, here.length - 1)));
        node.next.push(sorted[0].id);
        if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
      }
      // Guarantee every node above is reachable from somewhere.
      for (const target of above) {
        if (!here.some((n) => n.next.includes(target.id))) {
          rng.pick(here).next.push(target.id);
        }
      }
    }
    // Assign node types with pacing rules a player can plan around.
    for (let f = 1; f < floors - 1; f++) {
      for (const node of this.map[f]) {
        if (f === floors - 2) { node.type = 'rest'; continue; }
        if (f === 7) { node.type = 'treasure'; continue; }
        const table = [[46, 'battle'], [13, 'event'], [11, 'rest'], [11, 'shop']];
        if (f >= 4) table.push([13, 'elite']);
        node.type = rng.weighted(table);
      }
    }
    this.map[floors - 1][0].type = 'boss';
    this.currentNodeId = null;
    this.floor = 0;
  }

  nodeById(id) {
    for (const row of this.map) for (const node of row) if (node.id === id) return node;
    return null;
  }

  reachableIds() {
    if (!this.currentNodeId) return this.map[0].map((n) => n.id);
    return this.nodeById(this.currentNodeId).next;
  }

  enterNode(id) {
    const node = this.nodeById(id);
    if (!node || !this.reachableIds().includes(id)) return null;
    this.currentNodeId = id;
    this.floor = node.floor + 1;
    this.stats.floors = Math.max(this.stats.floors, this.floor);
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      this.startCombat(node.type);
    } else if (node.type === 'rest') {
      this.screen = 'rest';
    } else if (node.type === 'shop') {
      this.makeShop();
      this.screen = 'shop';
    } else if (node.type === 'event') {
      this.event = { def: this.rng.pick(EVENTS), resolved: null };
      this.screen = 'event';
    } else if (node.type === 'treasure') {
      this.reward = { gold: this.rng.int(25, 45), cards: [], relic: this.rollRelic(), potion: null, from: 'treasure' };
      this.gainGold(this.reward.gold);
      this.screen = 'reward';
    }
    return node;
  }

  finishNode() {
    const node = this.nodeById(this.currentNodeId);
    if (node) node.done = true;
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.screen = 'map';
  }

  // ---------- helpers ----------
  gainGold(n) {
    this.gold += n;
    this.stats.goldEarned += Math.max(0, n);
  }

  heal(n) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    return this.hp - before;
  }

  rollRelic() {
    const owned = new Set(this.relics);
    const pool = RELICS.filter((r) => !owned.has(r.id) && r.id !== 'abyss-heart');
    if (!pool.length) return null;
    return this.rng.pick(pool).id;
  }

  gainRelic(id) {
    if (!id || this.relics.includes(id)) return;
    this.relics.push(id);
    if (id === 'iron-kettle') { this.maxHp += 12; this.heal(12); }
  }

  gainPotion(id) {
    if (this.potions.length >= 3) return false;
    this.potions.push(id || this.rng.pick(POTIONS).id);
    return true;
  }

  // ---------- combat setup ----------
  encounterFor(kind) {
    if (kind === 'boss') return ['leviathan'];
    if (kind === 'elite') return this.rng.weighted(ENCOUNTERS.elite.map(([ids, w]) => [w, ids]));
    const table = this.floor <= 4 ? ENCOUNTERS.early : this.floor <= 9 ? ENCOUNTERS.mid : ENCOUNTERS.late;
    return this.rng.weighted(table.map(([ids, w]) => [w, ids]));
  }

  startCombat(kind) {
    const scaleHp = 1 + (this.act - 1) * 0.35
      + (kind === 'boss' ? 0 : Math.max(0, this.floor - 6) * 0.03);
    const scaleDmg = (this.act - 1) * 2;
    const enemies = this.encounterFor(kind).map((id) => {
      const def = ENEMY_BY_ID[id];
      const hp = Math.round(this.rng.int(def.hp[0], def.hp[1]) * scaleHp);
      return {
        defId: id, name: def.name, epithet: def.epithet, shape: def.shape, hue: def.hue,
        hp, maxHp: hp, block: 0, status: {}, intent: null, lastMoves: [], dmgBonus: scaleDmg,
      };
    });
    const innate = this.deck.filter((c) => CARD_BY_ID[c.id].innate);
    const rest = this.deck.filter((c) => !CARD_BY_ID[c.id].innate);
    this.combat = {
      kind, turn: 0, enemies,
      drawPile: this.rng.shuffle(rest), hand: [...innate], discardPile: [], exhaustPile: [],
      energy: 0, maxEnergy: 3 + (this.hasRelic('abyss-heart') ? 1 : 0),
      block: 0, status: {}, powers: [], over: false, won: false,
    };
    if (this.hasRelic('ember-lantern')) this.combat.block += 6;
    if (this.hasRelic('coral-crown')) { this.combat.block += 8; this.combat.status.might = 1; }
    if (this.hasRelic('whalebone')) this.combat.status.might = (this.combat.status.might || 0) + 1;
    if (this.hasRelic('captains-coat')) this.combat.status.dex = 1;
    if (kind === 'elite' && this.hasRelic('cracked-bell')) {
      for (const e of enemies) e.status.vuln = 2;
    }
    for (const e of enemies) this.rollIntent(e);
    this.log = [`${kind === 'boss' ? 'The Lantern Leviathan rises!' : kind === 'elite' ? 'An elite blocks the landing!' : 'Something stirs in the floodwater…'}`];
    this.screen = 'combat';
    return this.beginPlayerTurn(true);
  }

  rollIntent(enemy) {
    const def = ENEMY_BY_ID[enemy.defId];
    let moves = def.moves;
    // No three identical moves in a row; bosses enrage below half health.
    const lastTwo = enemy.lastMoves.slice(-2);
    if (lastTwo.length === 2 && lastTwo[0] === lastTwo[1]) {
      moves = moves.filter((m) => m.label !== lastTwo[0]);
    }
    let move = this.rng.weighted(moves.map((m) => [m.weight, m]));
    if (def.tier === 'boss' && enemy.hp <= enemy.maxHp / 2 && this.rng.chance(0.4)) {
      move = def.moves.find((m) => m.label === 'Swallow the Spire') || move;
    }
    enemy.intent = move;
    enemy.lastMoves.push(move.label);
  }

  intentText(enemy) {
    const m = enemy.intent;
    if (!m) return '';
    const might = enemy.status.might || 0;
    if (m.kind === 'attack') {
      const per = Math.max(0, m.dmg + might + enemy.dmgBonus);
      const shown = enemy.status.weak ? Math.floor(per * 0.75) : per;
      return `⚔️ ${shown}${m.hits ? ` ×${m.hits}` : ''}`;
    }
    if (m.kind === 'block') return `🛡️ ${m.block}`;
    if (m.kind === 'buff') return `💪 +${m.might} Might`;
    if (m.kind === 'debuff') return `🌀 ${m.status === 'weak' ? 'Weak' : m.status === 'vuln' ? 'Vulnerable' : 'Frail'} ${m.n}`;
    if (m.kind === 'heal') return `💚 Heal ${m.heal}`;
    return m.label;
  }

  // ---------- combat flow ----------
  drawCards(n, events) {
    const c = this.combat;
    for (let i = 0; i < n; i++) {
      if (c.hand.length >= 10) break;
      if (!c.drawPile.length) {
        if (!c.discardPile.length) break;
        c.drawPile = this.rng.shuffle(c.discardPile);
        c.discardPile = [];
        events.push({ kind: 'info', text: 'Discard shuffled into deck' });
      }
      c.hand.push(c.drawPile.pop());
    }
  }

  beginPlayerTurn(first = false) {
    const c = this.combat;
    const events = [];
    c.turn++;
    if (!first) {
      // Block expires (unless kept), then turn-start powers tick.
      if (c.powers.some((p) => p.id === 'unsinkable')) { /* keep all */ }
      else if (this.hasRelic('anchor-charm')) c.block = Math.floor(c.block / 2);
      else c.block = 0;
    }
    c.energy = c.maxEnergy
      + c.powers.filter((p) => p.id === 'storm-lantern').length
      + (first && this.hasRelic('storm-bottle') ? 1 : 0);
    const regen = c.powers.filter((p) => p.id === 'kelp-wrap')
      .reduce((s, p) => s + (p.values.regen || 0), 0);
    if (regen && !first) {
      const healed = this.heal(regen);
      if (healed) events.push({ kind: 'heal', who: 'player', amount: healed, text: `Kelp Wrap heals ${healed}` });
    }
    const mightGain = c.powers.filter((p) => p.id === 'rising-tide').length;
    if (mightGain && !first) c.status.might = (c.status.might || 0) + mightGain;
    const draw = 5
      + c.powers.filter((p) => p.id === 'deep-breath').length
      + (first && this.hasRelic('gull-feather') ? 2 : 0);
    this.drawCards(Math.max(0, draw - (first ? c.hand.length : 0)), events);
    this.tickStatuses(c.status);
    return events;
  }

  tickStatuses(status) {
    for (const key of ['vuln', 'weak', 'frail']) {
      if (status[key]) {
        status[key]--;
        if (status[key] <= 0) delete status[key];
      }
    }
  }

  damageEnemy(enemy, base, events, { ignoreBlock = false } = {}) {
    if (enemy.hp <= 0) return 0;
    let dmg = base;
    if (enemy.status.vuln) dmg = Math.floor(dmg * 1.5);
    let dealt = dmg;
    if (!ignoreBlock && enemy.block > 0) {
      const absorbed = Math.min(enemy.block, dmg);
      enemy.block -= absorbed;
      dealt = dmg - absorbed;
      if (absorbed) events.push({ kind: 'block', who: 'enemy', index: this.combat.enemies.indexOf(enemy), amount: absorbed, text: `${enemy.name} blocks ${absorbed}` });
    }
    enemy.hp = Math.max(0, enemy.hp - dealt);
    this.stats.damageDealt += dealt;
    if (dealt > 0) events.push({ kind: 'dmg', who: 'enemy', index: this.combat.enemies.indexOf(enemy), amount: dealt, text: `${enemy.name} takes ${dealt}` });
    if (enemy.hp <= 0) {
      this.stats.kills++;
      events.push({ kind: 'info', who: 'enemy', index: this.combat.enemies.indexOf(enemy), text: `${enemy.name} sinks!` });
    }
    return dealt;
  }

  damagePlayer(base, events, source = null) {
    const c = this.combat;
    let dmg = base;
    if (c.status.vuln) dmg = Math.floor(dmg * 1.5);
    let dealt = dmg;
    if (c.block > 0) {
      const absorbed = Math.min(c.block, dmg);
      c.block -= absorbed;
      dealt = dmg - absorbed;
      if (absorbed) events.push({ kind: 'block', who: 'player', amount: absorbed, text: `You block ${absorbed}` });
    }
    if (dealt > 0) {
      this.hp = Math.max(0, this.hp - dealt);
      events.push({ kind: 'dmg', who: 'player', amount: dealt, text: `You take ${dealt}` });
    }
    const thorns = c.powers.filter((p) => p.id === 'iron-hull')
      .reduce((s, p) => s + (p.values.thorns || 0), 0);
    if (thorns && source && source.hp > 0) this.damageEnemy(source, thorns, events, { ignoreBlock: true });
    return dealt;
  }

  applyStatus(target, status, n, events, who, index) {
    if (n <= 0 || target.hp !== undefined && target.hp <= 0 && who === 'enemy') return;
    const extra = status === 'brine' && who === 'enemy' && this.hasRelic('salt-pouch') ? 1 : 0;
    target.status[status] = (target.status[status] || 0) + n + extra;
    const names = { vuln: 'Vulnerable', weak: 'Weak', frail: 'Frail', brine: 'Brine', might: 'Might', dex: 'Dexterity' };
    events.push({ kind: status === 'brine' ? 'poison' : 'info', who, index, amount: n + extra, text: `${names[status] || status} +${n + extra}` });
  }

  canPlay(cardInst) {
    const def = CARD_BY_ID[cardInst.id];
    if (def.cost === null) return false;
    if (def.cost === 'X') return this.combat.energy > 0;
    return this.combat.energy >= def.cost;
  }

  playCard(handIndex, targetIndex = null) {
    const c = this.combat;
    const events = [];
    if (!c || c.over) return events;
    const inst = c.hand[handIndex];
    if (!inst || !this.canPlay(inst)) return events;
    const def = CARD_BY_ID[inst.id];
    const values = cardValues(def, inst.upgraded);
    const xValue = def.cost === 'X' ? c.energy : 0;
    c.energy -= def.cost === 'X' ? c.energy : def.cost;
    c.hand.splice(handIndex, 1);
    this.stats.cardsPlayed++;
    events.push({ kind: 'card', text: `You play ${def.name}${inst.upgraded ? '+' : ''}` });

    const target = targetIndex !== null ? c.enemies[targetIndex] : c.enemies.find((e) => e.hp > 0);
    const alive = () => c.enemies.filter((e) => e.hp > 0);
    const attackBase = (n) => {
      let dmg = n + (c.status.might || 0);
      if (c.status.weak) dmg = Math.floor(dmg * 0.75);
      return Math.max(0, dmg);
    };

    for (const [op, key, extra] of def.fx) {
      const n = typeof key === 'string' ? (values[key] ?? 0) : (key ?? 0);
      switch (op) {
        case 'dmg': for (let h = 0; h < (extra || 1); h++) if (target) this.damageEnemy(target, attackBase(n), events); break;
        case 'dmgAll': for (let h = 0; h < (extra || 1); h++) for (const e of alive()) this.damageEnemy(e, attackBase(n), events); break;
        case 'dmgX': for (let h = 0; h < xValue; h++) if (target && target.hp > 0) this.damageEnemy(target, attackBase(n), events); break;
        case 'dmgIfVuln': if (target) this.damageEnemy(target, attackBase(n + (target.status.vuln ? values[extra] : 0)), events); break;
        case 'dmgEqBlock': if (target) this.damageEnemy(target, attackBase(c.block), events); break;
        case 'dmgKillBonus': {
          if (target) {
            const wasAlive = target.hp > 0;
            this.damageEnemy(target, attackBase(n), events);
            if (wasAlive && target.hp <= 0) { c.energy += values.energy; this.drawCards(values.draw, events); }
          }
          break;
        }
        case 'block': {
          let gain = n + (c.status.dex || 0);
          if (c.status.frail) gain = Math.floor(gain * 0.75);
          c.block += gain;
          events.push({ kind: 'block', who: 'player', amount: gain, text: `Gain ${gain} Block` });
          break;
        }
        case 'doubleBlock': c.block *= 2; events.push({ kind: 'block', who: 'player', amount: c.block, text: `Block doubled to ${c.block}` }); break;
        case 'draw': this.drawCards(n, events); break;
        case 'discardHandDraw': {
          const count = c.hand.length;
          c.discardPile.push(...c.hand);
          c.hand = [];
          this.drawCards(count, events);
          break;
        }
        case 'energy': c.energy += n; events.push({ kind: 'info', who: 'player', text: `+${n} Energy` }); break;
        case 'vuln': if (target) this.applyStatus(target, 'vuln', n, events, 'enemy', c.enemies.indexOf(target)); break;
        case 'weak': if (target) this.applyStatus(target, 'weak', n, events, 'enemy', c.enemies.indexOf(target)); break;
        case 'brine': if (target) this.applyStatus(target, 'brine', n, events, 'enemy', c.enemies.indexOf(target)); break;
        case 'vulnAll': for (const e of alive()) this.applyStatus(e, 'vuln', n, events, 'enemy', c.enemies.indexOf(e)); break;
        case 'weakAll': for (const e of alive()) this.applyStatus(e, 'weak', n, events, 'enemy', c.enemies.indexOf(e)); break;
        case 'brineAll': for (const e of alive()) this.applyStatus(e, 'brine', n, events, 'enemy', c.enemies.indexOf(e)); break;
        case 'doubleBrine': if (target && target.status.brine) { target.status.brine *= 2; events.push({ kind: 'poison', who: 'enemy', index: c.enemies.indexOf(target), text: `Brine doubled to ${target.status.brine}` }); } break;
        case 'might': this.applyStatus(c, 'might', n, events, 'player'); break;
        case 'doubleMight': c.status.might = (c.status.might || 0) * 2; events.push({ kind: 'info', who: 'player', text: `Might doubled to ${c.status.might}` }); break;
        case 'dex': this.applyStatus(c, 'dex', n, events, 'player'); break;
        case 'heal': { const h = this.heal(n); if (h) events.push({ kind: 'heal', who: 'player', amount: h, text: `Heal ${h}` }); break; }
        case 'loseHp': this.hp = Math.max(1, this.hp - n); events.push({ kind: 'dmg', who: 'player', amount: n, text: `Lose ${n} HP` }); break;
        case 'gold': this.gainGold(n); events.push({ kind: 'gold', who: 'player', amount: n, text: `+${n} gold` }); break;
        case 'thorns': case 'regen': case 'drawPerTurn': case 'energyPerTurn': case 'mightPerTurn': case 'retainBlock':
          c.powers.push({ id: def.id, name: def.name, icon: def.icon, values });
          events.push({ kind: 'info', who: 'player', text: `${def.name} takes hold` });
          break;
        default: break;
      }
    }

    if (def.type === 'power') { /* powers stay in play, not discarded */ }
    else if (def.exhaust) c.exhaustPile.push(inst);
    else c.discardPile.push(inst);

    this.checkCombatEnd(events);
    return events;
  }

  usePotion(index, targetIndex = null) {
    const c = this.combat;
    const events = [];
    if (!c || c.over || !this.potions[index]) return events;
    const id = this.potions[index];
    this.potions.splice(index, 1);
    const target = targetIndex !== null ? c.enemies[targetIndex] : c.enemies.find((e) => e.hp > 0);
    switch (id) {
      case 'healing-draught': { const h = this.heal(18); events.push({ kind: 'heal', who: 'player', amount: h, text: `Heal ${h}` }); break; }
      case 'iron-tonic': c.block += 14; events.push({ kind: 'block', who: 'player', amount: 14, text: 'Gain 14 Block' }); break;
      case 'storm-elixir': c.energy += 2; events.push({ kind: 'info', who: 'player', text: '+2 Energy' }); break;
      case 'might-brew': this.applyStatus(c, 'might', 2, events, 'player'); break;
      case 'brine-bomb': for (const e of c.enemies.filter((x) => x.hp > 0)) this.applyStatus(e, 'brine', 8, events, 'enemy', c.enemies.indexOf(e)); break;
      case 'swift-draught': this.drawCards(3, events); break;
      case 'expose-oil': if (target) this.applyStatus(target, 'vuln', 3, events, 'enemy', c.enemies.indexOf(target)); break;
      default: break;
    }
    if (this.hasRelic('glass-eye')) this.drawCards(2, events);
    this.checkCombatEnd(events);
    return events;
  }

  endTurn() {
    const c = this.combat;
    const events = [];
    if (!c || c.over) return events;
    // End-of-turn hand effects, then discard (retain/ethereal handled here).
    const kept = [];
    for (const inst of c.hand) {
      const def = CARD_BY_ID[inst.id];
      if (def.endTurnLoseHp) {
        this.hp = Math.max(0, this.hp - def.endTurnLoseHp);
        events.push({ kind: 'dmg', who: 'player', amount: def.endTurnLoseHp, text: `${def.name} bites for ${def.endTurnLoseHp}` });
      }
      if (def.retain) kept.push(inst);
      else if (def.ethereal) c.exhaustPile.push(inst);
      else c.discardPile.push(inst);
    }
    c.hand = kept;
    if (this.hp <= 0) { this.checkCombatEnd(events); return events; }

    // Enemy phase: brine ticks, block expires, then each intent resolves.
    for (const enemy of c.enemies) {
      if (enemy.hp <= 0) continue;
      if (enemy.status.brine) {
        const tick = enemy.status.brine;
        enemy.status.brine--;
        if (!enemy.status.brine) delete enemy.status.brine;
        this.damageEnemy(enemy, tick, events, { ignoreBlock: true });
        events.push({ kind: 'poison', who: 'enemy', index: c.enemies.indexOf(enemy), amount: tick, text: `Brine burns ${enemy.name} for ${tick}` });
        if (enemy.hp <= 0) continue;
      }
      enemy.block = 0;
      const m = enemy.intent;
      events.push({ kind: 'info', text: `${enemy.name}: ${m.label}` });
      if (m.kind === 'attack') {
        for (let h = 0; h < (m.hits || 1); h++) {
          let dmg = m.dmg + (enemy.status.might || 0) + enemy.dmgBonus;
          if (enemy.status.weak) dmg = Math.floor(dmg * 0.75);
          this.damagePlayer(Math.max(0, dmg), events, enemy);
          if (this.hp <= 0 || enemy.hp <= 0) break;
        }
      } else if (m.kind === 'block') {
        enemy.block += m.block;
        events.push({ kind: 'block', who: 'enemy', index: c.enemies.indexOf(enemy), amount: m.block, text: `${enemy.name} gains ${m.block} Block` });
      } else if (m.kind === 'buff') {
        this.applyStatus(enemy, 'might', m.might, events, 'enemy', c.enemies.indexOf(enemy));
      } else if (m.kind === 'debuff') {
        this.applyStatus(c, m.status, m.n, events, 'player');
      } else if (m.kind === 'heal') {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + m.heal);
        events.push({ kind: 'heal', who: 'enemy', index: c.enemies.indexOf(enemy), amount: m.heal, text: `${enemy.name} heals ${m.heal}` });
      }
      this.tickStatuses(enemy.status);
      if (enemy.hp > 0) this.rollIntent(enemy);
      if (this.hp <= 0) break;
    }
    this.checkCombatEnd(events);
    if (!c.over) events.push(...this.beginPlayerTurn());
    return events;
  }

  checkCombatEnd(events) {
    const c = this.combat;
    if (!c || c.over) return;
    if (this.hp <= 0) {
      c.over = true;
      c.won = false;
      this.screen = 'defeat';
      events.push({ kind: 'info', text: 'The light goes out…' });
      return;
    }
    if (c.enemies.every((e) => e.hp <= 0)) {
      c.over = true;
      c.won = true;
      if (c.kind === 'elite') this.stats.elites++;
      if (this.hasRelic('tide-pearl')) this.heal(3);
      if (c.kind === 'boss') {
        this.screen = 'victory';
        events.push({ kind: 'info', text: 'The Leviathan sinks. The light is yours.' });
        return;
      }
      let gold = c.kind === 'elite' ? this.rng.int(35, 55) : this.rng.int(14, 28);
      if (this.hasRelic('lucky-doubloon')) gold = Math.round(gold * 1.4);
      this.gainGold(gold);
      const potion = (c.kind === 'elite' && this.hasRelic('cracked-bell')) || this.rng.chance(0.35)
        ? this.rng.pick(POTIONS).id : null;
      this.reward = {
        gold,
        cards: rollDraft(this.rng, this.hasRelic('message-bottle') ? 4 : 3,
          { rareBoost: c.kind === 'elite' ? 14 : 0 }).map((d) => d.id),
        relic: c.kind === 'elite' ? this.rollRelic() : null,
        potion,
        from: c.kind,
      };
      this.screen = 'reward';
      events.push({ kind: 'gold', who: 'player', amount: gold, text: `Victory! +${gold} gold` });
    }
  }

  // ---------- between fights ----------
  takeRewardCard(cardId) {
    if (cardId) this.deck.push(makeCard(cardId));
    if (this.reward?.relic) this.gainRelic(this.reward.relic);
    if (this.reward?.potion) this.gainPotion(this.reward.potion);
    this.finishNode();
  }

  restHealAmount() {
    return Math.round(this.maxHp * 0.35 * (this.hasRelic('sailcloth') ? 1.5 : 1));
  }

  restHeal() {
    this.heal(this.restHealAmount());
    this.finishNode();
  }

  restUpgrade(uid) {
    const inst = this.deck.find((c) => c.uid === uid);
    if (inst) inst.upgraded = true;
    this.finishNode();
  }

  makeShop() {
    const discount = this.hasRelic('brass-compass') ? 0.75 : 1;
    const price = (base) => Math.round(base * discount);
    const cards = rollDraft(this.rng, 5, { rareBoost: 6 }).map((def) => ({
      cardId: def.id,
      price: price(def.rarity === 'rare' ? 150 : def.rarity === 'uncommon' ? 85 : 50),
      sold: false,
    }));
    const relicId = this.rollRelic();
    this.shop = {
      cards,
      relic: relicId ? { id: relicId, price: price(160), sold: false } : null,
      potions: [0, 1].map(() => ({ id: this.rng.pick(POTIONS).id, price: price(50), sold: false })),
      removePrice: this.hasRelic('thimble') ? 0 : price(75),
      removed: false,
    };
  }

  shopBuyCard(index) {
    const item = this.shop.cards[index];
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.deck.push(makeCard(item.cardId));
    return true;
  }

  shopBuyRelic() {
    const item = this.shop.relic;
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.gainRelic(item.id);
    return true;
  }

  shopBuyPotion(index) {
    const item = this.shop.potions[index];
    if (!item || item.sold || this.gold < item.price || this.potions.length >= 3) return false;
    this.gold -= item.price;
    item.sold = true;
    this.potions.push(item.id);
    return true;
  }

  shopRemoveCard(uid) {
    if (this.shop.removed || this.gold < this.shop.removePrice) return false;
    const at = this.deck.findIndex((c) => c.uid === uid);
    if (at < 0) return false;
    this.gold -= this.shop.removePrice;
    this.deck.splice(at, 1);
    this.shop.removed = true;
    return true;
  }

  resolveEvent(choiceIndex) {
    const choice = this.event.def.choices[choiceIndex];
    const notes = [];
    for (const [op, n] of choice.fx) {
      if (op === 'heal') notes.push(`Healed ${this.heal(n)} HP.`);
      else if (op === 'gold') { this.gainGold(n); notes.push(`Gained ${n} gold.`); }
      else if (op === 'loseHp') { this.hp = Math.max(1, this.hp - n); notes.push(`Lost ${n} HP.`); }
      else if (op === 'maxHp') { this.maxHp += n; notes.push(`Max HP +${n}.`); }
      else if (op === 'curse') { this.deck.push(makeCard(n)); notes.push(`A curse joins your deck: ${CARD_BY_ID[n].name}.`); }
      else if (op === 'relic') {
        const id = this.rollRelic();
        if (id) { this.gainRelic(id); notes.push(`Gained a relic.`); }
        else { this.gainGold(50); notes.push('Gained 50 gold instead.'); }
      } else if (op === 'potion') {
        notes.push(this.gainPotion() ? 'Gained a potion.' : 'Your potion belt is full.');
      } else if (op === 'upgradeRandom') {
        const pool = this.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.id].type !== 'curse');
        if (pool.length) {
          const inst = this.rng.pick(pool);
          inst.upgraded = true;
          notes.push(`${CARD_BY_ID[inst.id].name} was upgraded.`);
        }
      } else if (op === 'removeRandom') {
        const pool = this.deck.filter((c) => CARD_BY_ID[c.id].rarity === 'starter' || CARD_BY_ID[c.id].type === 'curse');
        const victim = pool.length ? this.rng.pick(pool) : this.rng.pick(this.deck);
        this.deck = this.deck.filter((c) => c.uid !== victim.uid);
        notes.push(`${CARD_BY_ID[victim.id].name} left your deck.`);
      }
    }
    this.event.resolved = notes.join(' ') || 'The tide keeps its secrets.';
    return this.event.resolved;
  }

  continueDeeper() {
    // After the Leviathan: a harder act, same deck, relics and scars.
    this.act++;
    this.heal(Math.round(this.maxHp * 0.4));
    if (!this.hasRelic('abyss-heart')) this.gainRelic('abyss-heart');
    this.combat = null;
    this.genMap();
    this.screen = 'map';
  }
}
