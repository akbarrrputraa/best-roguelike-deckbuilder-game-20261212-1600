// Rendering and input. The whole screen re-renders from game state after
// every action; CSS handles the motion (card hover fan, bobbing creatures,
// intent bubbles) and JS spawns floating damage numbers from engine events.

import { Game, NODE_META, makeCard } from './engine.js';
import { CARD_BY_ID, cardText } from './cards.js';
import { HEROES, POTION_BY_ID, RELIC_BY_ID } from './creatures.js';
import { creatureArt, keeperArt } from './art.js';
import { randomSeedText } from './rng.js';
import { sfx, setMuted, isMuted, startHum } from './audio.js';

const STATUS_META = {
  might: ['💪', 'Might', 'good'], dex: ['🧥', 'Dexterity', 'good'],
  vuln: ['🎯', 'Vulnerable', 'bad'], weak: ['🌀', 'Weak', 'bad'],
  frail: ['🍂', 'Frail', 'bad'], brine: ['🧪', 'Brine', 'bad'],
};

export class UI {
  constructor(root) {
    this.root = root;
    this.game = null;
    this.selected = null;      // hand index awaiting a target
    this.armedPotion = null;   // potion index awaiting a target
    this.overlay = null;       // {kind: 'deck'|'draw'|'discard'|'upgrade'|'remove'|'help'}
    this.seedDraft = randomSeedText();
    root.addEventListener('click', (e) => this.onClick(e));
    document.addEventListener('keydown', (e) => this.onKey(e));
  }

  // ---------- shared bits ----------
  cardHtml(inst, { action = '', index = '', keyHint = '' } = {}) {
    const def = CARD_BY_ID[inst.id];
    const cost = def.cost === null ? '✕' : def.cost;
    return `<button class="card rarity-${def.rarity} type-${def.type} ${inst.upgraded ? 'upgraded' : ''}"
      style="--hue:${def.hue}" ${action ? `data-action="${action}" data-index="${index}"` : ''}
      aria-label="${def.name}, cost ${cost}">
      <span class="cost">${cost}</span>
      <div class="cname">${def.name}${inst.upgraded ? '+' : ''}</div>
      <div class="cart">${def.icon}</div>
      <div class="ctype">${def.type}${def.exhaust ? ' · Exhaust' : ''}${def.ethereal ? ' · Ethereal' : ''}</div>
      <div class="ctext">${cardText(def, inst.upgraded)}</div>
      ${keyHint ? `<span class="key-hint">${keyHint}</span>` : ''}
    </button>`;
  }

  statusPills(status) {
    return Object.entries(status)
      .filter(([, n]) => n > 0)
      .map(([key, n]) => {
        const [icon, label, mood] = STATUS_META[key] || ['•', key, ''];
        return `<span class="status-pill ${mood}" title="${label}">${icon} ${label} ${n}</span>`;
      }).join('');
  }

  topBar() {
    const g = this.game;
    const pct = Math.max(0, Math.round((g.hp / g.maxHp) * 100));
    return `<header class="topbar">
      <span class="brand">🏮 TIDECALL SPIRE</span>
      <span class="stat" title="Health">❤️ ${g.hp}<small>/${g.maxHp}</small>
        <span class="hpbar"><i style="width:${pct}%"></i></span></span>
      <span class="stat" title="Gold">🪙 ${g.gold}</span>
      <span class="stat" title="Landing">🗼 <small>Act ${g.act} · Landing</small> ${g.floor}<small>/15</small></span>
      <span class="spacer"></span>
      <span class="relic-row">${g.relics.map((id) => {
        const r = RELIC_BY_ID[id];
        return `<span class="relic" title="${r.name} — ${r.desc}">${r.icon}</span>`;
      }).join('')}</span>
      <span class="relic-row">${g.potions.map((id, i) => {
        const p = POTION_BY_ID[id];
        const usable = g.screen === 'combat';
        return `<button class="potion ${this.armedPotion === i ? 'armed' : ''}" data-action="potion" data-index="${i}"
          ${usable ? '' : 'disabled'} title="${p.name} — ${p.desc}${usable ? ' (click to use)' : ''}">${p.icon}</button>`;
      }).join('')}</span>
      <button class="chip-btn" data-action="deck">🃏 Deck ${g.deck.length}</button>
      <button class="chip-btn" data-action="help" title="How to play">?</button>
      <button class="chip-btn" data-action="mute" title="Sound on/off">${isMuted() ? '🔇' : '🔊'}</button>
    </header>`;
  }

  render() {
    const g = this.game;
    let html;
    if (!g) html = this.titleHtml();
    else if (g.screen === 'map') html = this.topBar() + this.mapHtml();
    else if (g.screen === 'combat') html = this.topBar() + this.combatHtml();
    else if (g.screen === 'reward') html = this.topBar() + this.rewardHtml();
    else if (g.screen === 'rest') html = this.topBar() + this.restHtml();
    else if (g.screen === 'shop') html = this.topBar() + this.shopHtml();
    else if (g.screen === 'event') html = this.topBar() + this.eventHtml();
    else if (g.screen === 'victory') html = this.topBar() + this.endHtml(true);
    else if (g.screen === 'defeat') html = this.topBar() + this.endHtml(false);
    else html = this.titleHtml();
    if (this.overlay) html += this.overlayHtml();
    this.root.innerHTML = html;
  }

  announce(text) {
    const el = document.getElementById('status');
    if (el) el.textContent = text;
  }

  // ---------- title ----------
  titleHtml() {
    return `<div class="screen"><div class="center-stage">
      <h1 class="game-title">TIDECALL <span>SPIRE</span></h1>
      <p class="tagline">The flood took the town. The light still burns at the top of the spire —
        <b>15 landings up</b>, past crabs, sirens and one very hungry Leviathan.
        Draft your deck, read every <b>enemy intent</b>, spend your <b>3 Energy</b> wisely.</p>
      <div class="hero-row">${HEROES.map((hero) => `
        <button class="hero-card" data-action="start" data-index="${hero.id}">
          <div class="portrait">${keeperArt(hero, 128)}</div>
          <h3>${hero.name}</h3><div class="role">${hero.role}</div>
          <p>${hero.blurb}</p>
          <div class="kit">❤️ ${hero.hp} HP · 🃏 ${hero.deck.length} cards<br>
          ${RELIC_BY_ID[hero.relic].icon} <b>${RELIC_BY_ID[hero.relic].name}</b> — ${RELIC_BY_ID[hero.relic].desc}</div>
        </button>`).join('')}
      </div>
      <div style="display:flex;gap:10px;align-items:center">
        <label style="color:var(--dim);font-weight:700">Seed
          <input id="seed-input" value="${this.seedDraft}" maxlength="32"
            style="background:rgba(0,0,0,.45);color:#fff;border:1px solid var(--line);border-radius:9px;padding:9px 12px;font-weight:700">
        </label>
        <button class="ghost-btn" data-action="reseed">🎲 Random seed</button>
        <button class="ghost-btn" data-action="help">How to play</button>
      </div>
      <div class="howto">
        <div><b>🗺️ Choose your climb</b>Branching landings: battles, elites, rests, shops, mysteries — and the Leviathan at the top.</div>
        <div><b>⚔️ Read the intent</b>Every enemy shows its next move. Block the slam, punish the buff, race the heal.</div>
        <div><b>🃏 Build the deck</b>Draft a card after every fight, upgrade at rests, remove the dross at shops. Relics bend the rules.</div>
      </div>
    </div></div>`;
  }

  // ---------- map ----------
  mapHtml() {
    const g = this.game;
    const W = 1000, H = 640;
    // The climb runs left to right: 15 landings across, branches stacked.
    const pos = (node) => {
      const row = g.map[node.floor];
      const x = 58 + node.floor * ((W - 116) / 14);
      const y = H / 2 + 26 + (node.col - (row.length - 1) / 2) * 118;
      return { x, y };
    };
    const reachable = new Set(g.reachableIds());
    let edges = '';
    let nodes = '';
    for (const row of g.map) for (const node of row) {
      const a = pos(node);
      for (const nextId of node.next) {
        const b = pos(g.nodeById(nextId));
        const taken = node.done && g.nodeById(nextId).done || (node.id === g.currentNodeId && reachable.has(nextId) && false);
        edges += `<line class="map-edge ${node.done && g.nodeById(nextId).done ? 'taken' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }
    }
    for (const row of g.map) for (const node of row) {
      const { x, y } = pos(node);
      const meta = NODE_META[node.type];
      const cls = ['map-node',
        node.type === 'boss' ? 'boss' : '',
        node.done ? 'done' : '',
        node.id === g.currentNodeId ? 'current' : '',
        reachable.has(node.id) ? 'reachable' : 'locked'].join(' ');
      const r = node.type === 'boss' ? 34 : 25;
      nodes += `<g class="${cls}" ${reachable.has(node.id) ? `data-action="node" data-index="${node.id}"` : ''}>
        <circle cx="${x}" cy="${y}" r="${r}"/>
        <text x="${x}" y="${y + 1}">${node.done ? '✓' : meta.icon}</text>
        <text class="node-label" x="${x}" y="${y + r + 15}">${node.type === 'boss' ? 'LEVIATHAN' : meta.label.toUpperCase()}</text>
      </g>`;
    }
    return `<div class="screen"><div class="map-wrap">
      <section class="map-panel">
        <h2>Act ${g.act} — The Drowned Stair</h2>
        <div class="map-sub">Pick a glowing landing. Elites 💀 guard relics; rests 🔥 heal or upgrade; the Leviathan 🐋 waits at the top.</div>
        <svg class="map-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${edges}${nodes}</svg>
      </section>
      <aside class="side-panel">
        <div class="panel"><h3>${g.hero.icon} ${g.hero.name}, ${g.hero.role}</h3>
          <p>❤️ ${g.hp}/${g.maxHp} HP · 🪙 ${g.gold} gold · 🃏 ${g.deck.length} cards<br>
          ⚔️ ${g.stats.kills} slain · 💀 ${g.stats.elites} elites · 🗼 landing ${g.floor}/15</p></div>
        <div class="panel"><h3>Relics</h3>
          ${g.relics.map((id) => `<p>${RELIC_BY_ID[id].icon} <b style="color:var(--ink)">${RELIC_BY_ID[id].name}</b> — ${RELIC_BY_ID[id].desc}</p>`).join('')}
        </div>
        <div class="panel"><h3>The landings</h3><div class="legend">
          <span>⚔️ <b>Battle</b></span><span>💀 <b>Elite</b> (relic)</span>
          <span>🔥 <b>Rest</b></span><span>🛒 <b>Shop</b></span>
          <span>❓ <b>Mystery</b></span><span>💎 <b>Treasure</b></span>
        </div></div>
      </aside>
    </div></div>`;
  }

  // ---------- combat ----------
  combatHtml() {
    const g = this.game;
    const c = g.combat;
    const alive = c.enemies.filter((e) => e.hp > 0);
    const targeting = this.selected !== null || this.armedPotion !== null;
    const enemyLeft = (i) => {
      const n = c.enemies.length;
      const zone = n === 1 ? [63] : n === 2 ? [52, 74] : [44, 63, 82];
      return zone[i] ?? 63;
    };
    const playerPct = Math.max(0, Math.round((g.hp / g.maxHp) * 100));
    const powerPills = c.powers.map((p) =>
      `<span class="status-pill good" title="${p.name}">${p.icon} ${p.name}</span>`).join('');
    const hand = c.hand.map((inst, i) => {
      const def = CARD_BY_ID[inst.id];
      const playable = g.canPlay(inst);
      const tilt = (i - (c.hand.length - 1) / 2) * 3.2;
      const lift = Math.abs(i - (c.hand.length - 1) / 2) * 7;
      const html = this.cardHtml(inst, { action: 'card', index: i, keyHint: i < 9 ? String(i + 1) : '' });
      return html.replace('class="card', `class="card ${this.selected === i ? 'selected' : ''}`)
        .replace('style="', `style="--tilt:${tilt}deg;--lift:${lift}px;`)
        .replace('<button', `<button ${playable ? '' : 'disabled'}`);
    }).join('');
    return `<div class="screen">
      <section class="arena">
        <div class="turn-banner">
          <div class="floor-name">${c.kind === 'boss' ? '🐋 The Lantern Leviathan' : c.kind === 'elite' ? '💀 Elite Landing' : `⚔️ Landing ${g.floor}`}</div>
          <div class="turn-no">Turn ${c.turn} · Act ${g.act}</div>
        </div>
        <div class="combat-log">${g.log.slice(-3).map((line) => `<div>${line}</div>`).join('')}</div>
        <div class="floor-line"></div>
        <div class="fighter" data-fighter="player" style="left:5%">
          <div class="art">${keeperArt(g.hero, 168)}</div>
          <div class="name">${g.hero.name}</div>
          <div class="subname">${g.hero.role}</div>
          <div class="hpwrap"><span class="hptext">❤️ ${g.hp}/${g.maxHp}</span>
            ${c.block ? `<span class="block-badge">🛡️ ${c.block}</span>` : ''}
            <div class="hpbar"><i style="width:${playerPct}%"></i></div></div>
          <div class="status-row">${this.statusPills(c.status)}${powerPills}</div>
        </div>
        ${c.enemies.map((enemy, i) => {
          const pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
          const size = enemy.defId === 'leviathan' ? 212 : 168;
          return `<div class="fighter enemy ${enemy.hp <= 0 ? 'dead' : ''} ${targeting && enemy.hp > 0 ? 'targetable' : ''}"
              data-fighter="enemy-${i}" data-action="enemy" data-index="${i}" style="left:${enemyLeft(i)}%">
            ${enemy.hp > 0 ? `<div class="intent" title="Next move: ${enemy.intent.label}">${g.intentText(enemy)} <small>${enemy.intent.label}</small></div>` : ''}
            <div class="art">${creatureArt(enemy.shape, enemy.hue, size)}</div>
            <div class="name">${enemy.name}</div>
            <div class="subname">${enemy.epithet}</div>
            <div class="hpwrap"><span class="hptext">❤️ ${enemy.hp}/${enemy.maxHp}</span>
              ${enemy.block ? `<span class="block-badge">🛡️ ${enemy.block}</span>` : ''}
              <div class="hpbar"><i style="width:${pct}%"></i></div></div>
            <div class="status-row">${this.statusPills(enemy.status)}</div>
          </div>`;
        }).join('')}
        ${targeting ? `<div class="target-hint">🎯 Choose a target — click an enemy (Esc to cancel)</div>` : ''}
      </section>
      <section class="hand-zone">
        <div class="energy-orb" title="Energy: spend it to play cards"><div><div class="num">${c.energy}/${c.maxEnergy + c.powers.filter((p) => p.id === 'storm-lantern').length}</div><div class="lbl">ENERGY</div></div></div>
        <button class="pile draw" data-action="pile" data-index="draw" title="Draw pile"><span class="count">${c.drawPile.length}</span><span class="lbl">Draw</span></button>
        <button class="pile exhaust" data-action="pile" data-index="exhaust" title="Exhausted cards"><span class="count">${c.exhaustPile.length}</span><span class="lbl">Exhaust</span></button>
        <button class="pile discard" data-action="pile" data-index="discard" title="Discard pile"><span class="count">${c.discardPile.length}</span><span class="lbl">Discard</span></button>
        <div class="hand">${hand || '<p style="color:var(--dim);font-weight:700;padding-bottom:70px">Hand empty — end your turn.</p>'}</div>
        <button class="end-turn" data-action="end-turn">End Turn<small>SPACE · ${alive.length} ${alive.length === 1 ? 'enemy acts' : 'enemies act'}</small></button>
      </section>
    </div>`;
  }

  // ---------- reward / rest / shop / event ----------
  rewardHtml() {
    const g = this.game;
    const r = g.reward;
    const title = r.from === 'treasure' ? '💎 Treasure!' : r.from === 'elite' ? '💀 Elite Slain!' : '⚔️ Victory!';
    return `<div class="screen"><div class="center-stage">
      <h2 class="screen-title">${title}</h2>
      <div class="loot-row">
        <span class="loot">🪙 +${r.gold} gold</span>
        ${r.relic ? `<span class="loot">${RELIC_BY_ID[r.relic].icon} ${RELIC_BY_ID[r.relic].name} — ${RELIC_BY_ID[r.relic].desc}</span>` : ''}
        ${r.potion ? `<span class="loot">${POTION_BY_ID[r.potion].icon} ${POTION_BY_ID[r.potion].name}</span>` : ''}
        <span class="loot">❤️ ${g.hp}/${g.maxHp}</span>
      </div>
      ${r.cards.length ? `<p class="screen-sub">Draft <b style="color:var(--ink)">one card</b> into your deck (${g.deck.length} cards) — or skip to keep it lean.</p>
      <div class="choices">${r.cards.map((id, i) => this.cardHtml(makeCard(id), { action: 'reward-card', index: id })).join('')}</div>
      <button class="ghost-btn" data-action="reward-skip">Skip — take no card</button>`
      : `<button class="big-btn" data-action="reward-skip">Climb on ↑</button>`}
    </div></div>`;
  }

  restHtml() {
    const g = this.game;
    return `<div class="screen"><div class="center-stage">
      <div style="font-size:76px">🔥</div>
      <h2 class="screen-title">A Dry Landing</h2>
      <p class="screen-sub">A brazier, a kettle, and a moment the sea cannot reach. ❤️ ${g.hp}/${g.maxHp}</p>
      <div class="choices">
        <button class="ware" data-action="rest-heal" style="width:230px">
          <span class="wic">🛌</span><h4>Rest</h4>
          <p>Heal <b style="color:var(--ink)">${g.restHealAmount()} HP</b>${g.hasRelic('sailcloth') ? ' (Sailcloth Hammock)' : ''}</p>
        </button>
        <button class="ware" data-action="rest-upgrade" style="width:230px">
          <span class="wic">🔨</span><h4>Smith</h4>
          <p>Upgrade a card in your deck — bigger numbers, same cost.</p>
        </button>
      </div>
    </div></div>`;
  }

  shopHtml() {
    const g = this.game;
    const shop = g.shop;
    return `<div class="screen"><div class="center-stage" style="justify-content:flex-start;padding-top:22px">
      <h2 class="screen-title">🛒 The Gull Market</h2>
      <p class="screen-sub">"Shiny things for the keeper! No refunds, no questions." · 🪙 <b style="color:var(--gold)">${g.gold} gold</b></p>
      <div class="shop-grid">
        ${shop.cards.map((item, i) => `<div class="shop-item">
          ${item.sold ? '<div class="ware"><span class="wic">✅</span><h4>Sold</h4></div>' : this.cardHtml(makeCard(item.cardId))}
          <button class="price" data-action="buy-card" data-index="${i}" ${item.sold || g.gold < item.price ? 'disabled' : ''}>🪙 ${item.price}</button>
        </div>`).join('')}
        ${shop.relic ? `<div class="shop-item"><div class="ware">
            <span class="wic">${RELIC_BY_ID[shop.relic.id].icon}</span>
            <h4>${shop.relic.sold ? 'Sold' : RELIC_BY_ID[shop.relic.id].name}</h4>
            <p>${RELIC_BY_ID[shop.relic.id].desc}</p></div>
          <button class="price" data-action="buy-relic" ${shop.relic.sold || g.gold < shop.relic.price ? 'disabled' : ''}>🪙 ${shop.relic.price}</button>
        </div>` : ''}
        ${shop.potions.map((item, i) => `<div class="shop-item"><div class="ware">
            <span class="wic">${POTION_BY_ID[item.id].icon}</span>
            <h4>${item.sold ? 'Sold' : POTION_BY_ID[item.id].name}</h4>
            <p>${POTION_BY_ID[item.id].desc}</p></div>
          <button class="price" data-action="buy-potion" data-index="${i}" ${item.sold || g.gold < item.price || g.potions.length >= 3 ? 'disabled' : ''}>🪙 ${item.price}</button>
        </div>`).join('')}
        <div class="shop-item"><div class="ware">
            <span class="wic">✂️</span><h4>Card Removal</h4>
            <p>${shop.removed ? 'Done — one card lighter.' : 'The gull eats one card from your deck. Forever.'}</p></div>
          <button class="price" data-action="buy-remove" ${shop.removed || g.gold < shop.removePrice ? 'disabled' : ''}>🪙 ${shop.removePrice}</button>
        </div>
      </div>
      <button class="big-btn" data-action="leave-shop">Climb on ↑</button>
    </div></div>`;
  }

  eventHtml() {
    const g = this.game;
    const ev = g.event;
    return `<div class="screen"><div class="center-stage">
      <div class="event-box">
        <div class="eicon">${ev.def.icon}</div>
        <h2 class="screen-title" style="font-size:34px">${ev.def.title}</h2>
        <p>${ev.def.text}</p>
        ${ev.resolved
          ? `<p style="color:var(--gold);font-weight:800">${ev.resolved}</p>
             <button class="big-btn" data-action="event-done">Climb on ↑</button>`
          : `<div class="event-choices">${ev.def.choices.map((choice, i) => `
              <button data-action="event-choice" data-index="${i}">${choice.label}<small>${choice.hint}</small></button>`).join('')}
            </div>`}
      </div>
    </div></div>`;
  }

  endHtml(won) {
    const g = this.game;
    return `<div class="screen"><div class="center-stage">
      <div style="font-size:84px">${won ? '🏆' : '🌊'}</div>
      <h2 class="screen-title">${won ? 'The Light Is Yours!' : 'The Light Goes Out'}</h2>
      <p class="screen-sub">${won
        ? `The Lantern Leviathan sinks beneath the flood, and ${g.hero.name} relights the spire. The town below can find its way home.`
        : `${g.hero.name} slips beneath the black water on landing ${g.floor}. The spire keeps its light — this time.`}</p>
      <div class="stats-row">
        <div class="stat-box"><div class="v">${g.act}</div><div class="k">Act reached</div></div>
        <div class="stat-box"><div class="v">${g.floor}/15</div><div class="k">Landing</div></div>
        <div class="stat-box"><div class="v">${g.stats.kills}</div><div class="k">Creatures slain</div></div>
        <div class="stat-box"><div class="v">${g.deck.length}</div><div class="k">Cards drafted</div></div>
        <div class="stat-box"><div class="v">${g.relics.length}</div><div class="k">Relics</div></div>
        <div class="stat-box"><div class="v">${g.stats.cardsPlayed}</div><div class="k">Cards played</div></div>
      </div>
      <p class="screen-sub">Seed <b style="color:var(--ink)">${g.seedText}</b> · ${g.hero.name}, ${g.hero.role}</p>
      <div style="display:flex;gap:14px">
        ${won ? `<button class="big-btn" data-action="deeper">🌊 Dive Deeper — Act ${g.act + 1} (harder, Abyss Heart)</button>` : ''}
        <button class="${won ? 'ghost-btn' : 'big-btn'}" data-action="new-run">New Run</button>
        <button class="ghost-btn" data-action="deck">View Deck</button>
      </div>
    </div></div>`;
  }

  overlayHtml() {
    const g = this.game;
    const kind = this.overlay.kind;
    if (kind === 'help') {
      return `<div class="overlay"><h2>How to play Tidecall Spire</h2>
        <p class="sub">A roguelike deckbuilder: one keeper, one deck, fifteen landings, one Leviathan.</p>
        <div class="deck-grid" style="display:block;max-width:820px;margin:0 auto;font-size:16px;line-height:1.65;color:#d6ebe7">
          <p><b>🗺️ The climb.</b> Pick glowing landings on the map. Battles draft you a card, elites 💀 drop relics, rests 🔥 heal or upgrade, shops 🛒 sell and remove cards, mysteries ❓ gamble. Beat the boss on landing 15 to win the act — then dive deeper if you dare.</p>
          <p><b>⚔️ Combat.</b> You have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card to play it; targeted cards then ask for an enemy. Keys <b>1–9</b> play cards, <b>Space</b> ends the turn, <b>Esc</b> cancels. Unplayed cards are discarded.</p>
          <p><b>👁️ Intents.</b> The bubble above each enemy is its next move, exact numbers included. Block expires at the start of your turn, so time it against the slam.</p>
          <p><b>🧪 Statuses.</b> <b>Vulnerable</b> takes +50% attack damage · <b>Weak</b> deals −25% · <b>Frail</b> gains −25% Block · <b>Brine</b> burns for its stacks each turn, ignoring Block · <b>Might</b> adds attack damage · <b>Dexterity</b> adds Block.</p>
          <p><b>🏮 Relics & potions.</b> Relics bend the rules all run; potions (top bar, max 3) are free actions in combat — click one, then a target if it needs one.</p>
          <p><b>🌱 Seeds.</b> The seed fixes the map, drafts and fights. Share it and a friend climbs the same spire.</p>
        </div>
        <div class="close-row"><button class="big-btn" data-action="close-overlay">Back to the climb</button></div></div>`;
    }
    let title = 'Your Deck';
    let cards = [...g.deck];
    let action = '';
    if (kind === 'draw') { title = 'Draw Pile (shuffled order hidden)'; cards = [...g.combat.drawPile].sort((a, b) => CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name)); }
    if (kind === 'discard') { title = 'Discard Pile'; cards = [...g.combat.discardPile]; }
    if (kind === 'exhaust') { title = 'Exhausted'; cards = [...g.combat.exhaustPile]; }
    if (kind === 'upgrade') { title = '🔨 Choose a card to upgrade'; action = 'upgrade-card'; cards = g.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.id].type !== 'curse'); }
    if (kind === 'remove') { title = '✂️ Choose a card to remove forever'; action = 'remove-card'; }
    return `<div class="overlay"><h2>${title}</h2>
      <p class="sub">${cards.length} cards${action ? ' — click one' : ''}</p>
      <div class="deck-grid">${cards.map((inst) =>
        this.cardHtml(inst, action ? { action, index: inst.uid } : {})).join('') ||
        '<p style="color:var(--dim)">Nothing here yet.</p>'}</div>
      <div class="close-row"><button class="big-btn" data-action="close-overlay">${action ? 'Cancel' : 'Close'}</button></div></div>`;
  }

  // ---------- actions ----------
  applyEvents(events) {
    const g = this.game;
    for (const ev of events) {
      if (ev.text) g.log.push(ev.text);
    }
    g.log = g.log.slice(-30);
    this.render();
    // Floaters + sound, staggered so multi-hits read as separate blows.
    const layer = document.getElementById('floaters');
    let delay = 0;
    for (const ev of events) {
      if (ev.kind === 'card') sfx.card();
      if (!ev.who || ev.amount === undefined) continue;
      const anchor = ev.who === 'player'
        ? this.root.querySelector('[data-fighter="player"]')
        : this.root.querySelector(`[data-fighter="enemy-${ev.index}"]`);
      if (!anchor || !layer) continue;
      const rect = anchor.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = `floater ${ev.kind}`;
      el.textContent = ev.kind === 'dmg' ? `−${ev.amount}` : `+${ev.amount}`;
      el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 44 - 22)}px`;
      el.style.top = `${rect.top + 66}px`;
      el.style.animationDelay = `${delay}ms`;
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1400 + delay);
      delay += 130;
      if (ev.kind === 'dmg') (ev.who === 'player' ? sfx.hurt : sfx.hit)();
      if (ev.kind === 'block') sfx.block();
      if (ev.kind === 'heal') sfx.heal();
      if (ev.kind === 'poison') sfx.poison();
      if (ev.kind === 'gold') sfx.gold();
    }
    if (g.screen === 'victory') sfx.victory();
    if (g.screen === 'defeat') sfx.defeat();
    if (g.screen === 'reward') sfx.gold();
    const last = events.filter((e) => e.text).pop();
    if (last) this.announce(last.text);
  }

  tryPlayCard(index, targetIndex = null) {
    const g = this.game;
    const inst = g.combat.hand[index];
    if (!inst) return;
    const def = CARD_BY_ID[inst.id];
    const aliveCount = g.combat.enemies.filter((e) => e.hp > 0).length;
    if (def.target === 'enemy' && targetIndex === null && aliveCount > 1) {
      this.selected = index;
      this.armedPotion = null;
      sfx.click();
      this.render();
      return;
    }
    this.selected = null;
    const events = g.playCard(index, targetIndex);
    if (def.type === 'power') sfx.power();
    this.applyEvents(events);
  }

  onClick(e) {
    const el = e.target.closest('[data-action]');
    startHum();
    if (!el) return;
    const action = el.dataset.action;
    const index = el.dataset.index;
    const g = this.game;
    switch (action) {
      case 'start': {
        const seedInput = document.getElementById('seed-input');
        const seed = (seedInput?.value || this.seedDraft).trim() || randomSeedText();
        this.game = new Game(index, seed);
        this.selected = null; this.armedPotion = null; this.overlay = null;
        sfx.power();
        this.render();
        break;
      }
      case 'reseed': this.seedDraft = randomSeedText(); this.render(); break;
      case 'help': this.overlay = { kind: 'help' }; this.render(); break;
      case 'mute': setMuted(!isMuted()); if (!isMuted()) startHum(); this.render(); break;
      case 'deck': this.overlay = { kind: 'deck' }; this.render(); break;
      case 'pile': this.overlay = { kind: index }; this.render(); break;
      case 'close-overlay': this.overlay = null; this.render(); break;
      case 'node': {
        const node = g.enterNode(index);
        if (node) {
          sfx.click();
          if (g.screen === 'combat') this.applyEvents([]);
          else this.render();
        }
        break;
      }
      case 'card': this.tryPlayCard(Number(index)); break;
      case 'enemy': {
        const target = Number(index);
        if (this.selected !== null) this.tryPlayCard(this.selected, target);
        else if (this.armedPotion !== null) {
          const events = g.usePotion(this.armedPotion, target);
          this.armedPotion = null;
          this.applyEvents(events);
        }
        break;
      }
      case 'potion': {
        const i = Number(index);
        const potion = POTION_BY_ID[g.potions[i]];
        const aliveCount = g.combat.enemies.filter((x) => x.hp > 0).length;
        if (potion.target === 'enemy' && aliveCount > 1 && this.armedPotion !== i) {
          this.armedPotion = i; this.selected = null; this.render();
        } else {
          this.armedPotion = null;
          this.applyEvents(g.usePotion(i));
        }
        break;
      }
      case 'end-turn':
        this.selected = null; this.armedPotion = null;
        this.applyEvents(g.endTurn());
        break;
      case 'reward-card': sfx.card(); g.takeRewardCard(index); this.render(); break;
      case 'reward-skip': g.takeRewardCard(null); this.render(); break;
      case 'rest-heal': sfx.heal(); g.restHeal(); this.render(); break;
      case 'rest-upgrade': this.overlay = { kind: 'upgrade' }; this.render(); break;
      case 'upgrade-card': sfx.power(); this.overlay = null; g.restUpgrade(Number(index)); this.render(); break;
      case 'buy-card': if (g.shopBuyCard(Number(index))) sfx.gold(); this.render(); break;
      case 'buy-relic': if (g.shopBuyRelic()) sfx.power(); this.render(); break;
      case 'buy-potion': if (g.shopBuyPotion(Number(index))) sfx.gold(); this.render(); break;
      case 'buy-remove': this.overlay = { kind: 'remove' }; this.render(); break;
      case 'remove-card': this.overlay = null; if (g.shopRemoveCard(Number(index))) sfx.click(); this.render(); break;
      case 'leave-shop': g.finishNode(); this.render(); break;
      case 'event-choice': g.resolveEvent(Number(index)); sfx.click(); this.render(); break;
      case 'event-done': g.finishNode(); this.render(); break;
      case 'deeper': g.continueDeeper(); sfx.power(); this.render(); break;
      case 'new-run': this.game = null; this.seedDraft = randomSeedText(); this.render(); break;
      default: break;
    }
  }

  onKey(e) {
    const g = this.game;
    if (e.key === 'Escape') {
      this.selected = null; this.armedPotion = null; this.overlay = null;
      this.render();
      return;
    }
    if (!g || g.screen !== 'combat' || this.overlay) return;
    if (e.key === ' ' || e.key.toLowerCase() === 'e') {
      e.preventDefault();
      this.selected = null; this.armedPotion = null;
      this.applyEvents(g.endTurn());
    } else if (/^[1-9]$/.test(e.key)) {
      const index = Number(e.key) - 1;
      if (g.combat.hand[index] && g.canPlay(g.combat.hand[index])) this.tryPlayCard(index);
    }
  }
}
