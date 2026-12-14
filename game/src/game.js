// Kelong Monsoon — game state and rules.
// One day (06:00-19:00) on a Malaysian stilt fishing platform: aim and charge
// a cast, land in the shallows / reef edge / deep channel, read nibbles vs the
// real bite, then fight the fish on a tension meter — hold to reel, release on
// its surges. Monsoon squalls roll in, the tide turns, the basket fills, and
// the jetty shop turns fish into bait and better gear.

import { W, H, WATER_Y, DAY_SECONDS, ZONES, SPECIES, RARITY, BAITS, UPGRADES, WEATHERS } from './data.js';
import { render, rodTip } from './art.js';
import { ensureAudio, toggleMute, sfx, setRain } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // staged screenshot states: cover|cast|log|shop

let seed = Number(params.get('seed') || 7);
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function pickWeighted(items, weightOf) {
  let total = 0; for (const it of items) total += weightOf(it);
  let r = rnd() * total;
  for (const it of items) { r -= weightOf(it); if (r <= 0) return it; }
  return items[items.length - 1];
}

const g = {
  t: 0, state: 'title', panel: 'none', paused: false,
  dayFrac: 0.04, weather: 'fair', weatherName: 'Fair', rain: 0, lightning: 0,
  aimAngle: -0.62, power: 0, powerDir: 1, holding: false,
  bobber: { x: 0, y: 0 }, bobberVel: null, lineTarget: null, hoverZone: null,
  waitTimer: 0, nibbleTimer: 0, biteTimer: 0, pendingFish: null, castZone: null,
  fight: null, tension: 0, lastCatch: null, perfectHook: false,
  rm: 40, caughtCount: 0, lostCount: 0, basket: [], basketValue: 0, log: [],
  baitIdx: 0, baitCounts: [10, 4, 2],
  upgrades: { line: 0, reel: 0, lamp: 0, basket: 0 },
  shopSel: 0, shadows: [], particles: [], ripples: [],
  message: '', messageUntil: 0, tideLabel: 'rising', squallTimer: 55, reelClick: 0,
};
Object.defineProperty(g, 'basketCap', { get() { return 10 + g.upgrades.basket * 6; } });

function say(msg, secs = 3.2) { g.message = msg; g.messageUntil = g.t + secs; }
function splash(x, y, n = 16, color = '#eaf7fa') {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.7, sp = 90 + rnd() * 230;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + rnd() * 3.4, age: 0, life: 0.55 + rnd() * 0.4, color });
  }
  g.ripples.push({ x, y: WATER_Y + 6, age: 0, life: 1.4 });
}
function zoneAt(x) { return ZONES.find(z => x >= z.x0 && x < z.x1) || ZONES[ZONES.length - 1]; }
function tideFactor() { return 0.75 + 0.45 * Math.sin(g.dayFrac * Math.PI * 3.2); } // bites breathe with the tide

function rollFish(zone) {
  const bait = BAITS[g.baitIdx];
  const pool = SPECIES.filter(s => s.zone === zone.id);
  const rareBoost = WEATHERS[g.weather].rare * bait.rare * (g.weather === 'squall' && g.upgrades.lamp ? 1.6 : 1);
  const sp = pickWeighted(pool, s => RARITY[s.rarity].weight * Math.pow(rareBoost, s.rarity));
  const kg = sp.kg[0] + Math.pow(rnd(), 1.6) * (sp.kg[1] - sp.kg[0]); // big ones are rare
  const rm = Math.max(1, Math.round(kg * sp.rmKg * (0.9 + rnd() * 0.25)));
  return { sp, kg, rm };
}

function startDay() {
  g.state = 'aim'; g.panel = 'none'; g.dayFrac = 0.02; g.weather = 'fair'; g.rain = 0;
  g.rm = 40; g.caughtCount = 0; g.lostCount = 0; g.basket = []; g.basketValue = 0; g.log = [];
  g.baitIdx = 0; g.baitCounts = [10, 4, 2];
  g.upgrades = { line: 0, reel: 0, lamp: 0, basket: 0 };
  g.fight = null; g.lineTarget = null; g.lastCatch = null; g.squallTimer = 48 + rnd() * 40;
  say('Dawn on the kelong. Cast far for the reef — B for the shop, L for the log.', 5);
}

function beginCharge() {
  if (g.basket.length >= g.basketCap) { say('Basket is full! Press B and sell at the jetty shop.'); sfx.denied(); return; }
  if (g.baitCounts[g.baitIdx] <= 0) { say(`Out of ${BAITS[g.baitIdx].name}. Q/E to swap bait, or B to buy more.`); sfx.denied(); return; }
  g.state = 'charging'; g.power = 0; g.powerDir = 1;
}
function releaseCast() {
  const tip = rodTip(g);
  const speed = 330 + g.power * 760;
  const ang = g.aimAngle;
  g.bobber = { x: tip.x, y: tip.y };
  g.bobberVel = { x: Math.cos(ang) * speed, y: Math.sin(ang) * speed };
  if (!BAITS[g.baitIdx].reusable || rnd() < 0.35) g.baitCounts[g.baitIdx]--; // glow jigs usually come back
  g.state = 'flying';
  sfx.cast();
}
function landBobber() {
  g.bobber.y = WATER_Y + 4;
  g.castZone = zoneAt(g.bobber.x);
  g.hoverZone = g.castZone.id;
  splash(g.bobber.x, WATER_Y + 4, 20);
  sfx.splash();
  g.state = 'waiting';
  const bait = BAITS[g.baitIdx];
  const base = g.castZone.id === 'shallows' ? 3.2 : g.castZone.id === 'reef' ? 4.6 : 6.4;
  g.waitTimer = base / (bait.bite * WEATHERS[g.weather].bite * tideFactor()) * (0.55 + rnd() * 0.9);
  g.nibbleTimer = 0.9 + rnd() * 1.6;
  say(`${g.castZone.name} — ${g.castZone.note}.`, 2.4);
}
function startBite() {
  g.pendingFish = rollFish(g.castZone);
  g.state = 'bite'; g.biteTimer = 0.95;
  splash(g.bobber.x, WATER_Y + 2, 12);
  sfx.bite();
}
function strike() {
  const perfect = g.biteTimer > 0.6;
  g.perfectHook = perfect;
  const f = g.pendingFish;
  const dist = Math.min(100, Math.max(26, (g.bobber.x - 400) / 8.6));
  g.fight = {
    sp: f.sp, kg: f.kg, rm: f.rm, dist, x: g.bobber.x, y: WATER_Y + 16,
    len: 74 + Math.min(150, f.kg * 26), stamina: 1, surge: 0, surgeWarn: 0,
    surgeTimer: 1.6 + rnd() * 1.8, leap: 0,
  };
  g.tension = perfect ? 8 : 24;
  g.state = 'fight';
  sfx.hook();
  say(perfect ? 'Perfect hook — it barely felt it!' : 'Hooked! Hold to reel, ease off on surges.', 2.6);
}
function loseFish(why) {
  g.lostCount++;
  splash(g.fight ? g.fight.x : g.bobber.x, WATER_Y + 4, 22);
  if (why === 'snap') { sfx.snap(); say('The line snapped! Ease off when it surges — or buy braided line (B).', 4); }
  else { sfx.escape(); say('It shook the hook and is gone.', 3); }
  g.fight = null; g.lineTarget = null; g.state = 'aim'; g.hoverZone = null;
}
function landFish() {
  const f = g.fight;
  const entry = { sp: f.sp, kg: f.kg, rm: f.rm, sold: false };
  g.basket.push(entry); g.basketValue += f.rm; g.log.push(entry);
  g.caughtCount++; g.lastCatch = entry;
  g.fight = null; g.lineTarget = null; g.state = 'caught';
  splash(452, WATER_Y - 6, 26, '#ffe9a8');
  sfx.catchFanfare(f.sp.rarity);
}
function endDay() {
  g.state = 'over'; g.panel = 'none'; g.fight = null; g.lineTarget = null;
  setRain(0);
}

// ---- shop ----
g.shopItems = function () {
  const items = [{
    label: `Sell the whole basket (${g.basket.length} fish)`,
    note: g.basket.length ? 'Mak Cik pays cash on the spot' : 'nothing to sell yet',
    priceLabel: g.basket.length ? `+ RM ${g.basketValue}` : '—',
    disabled: !g.basket.length,
    act() {
      g.rm += g.basketValue;
      for (const e of g.basket) e.sold = true;
      say(`Sold for RM ${g.basketValue}. Day's worth so far: RM ${g.rm}.`);
      g.basket = []; g.basketValue = 0; sfx.coin();
    },
  }];
  BAITS.forEach((b, i) => items.push({
    label: `${b.name} ×${b.pack}  (have ${g.baitCounts[i]})`,
    note: b.note, priceLabel: `RM ${b.price}`, disabled: g.rm < b.price,
    act() { g.rm -= b.price; g.baitCounts[i] += b.pack; sfx.buy(); say(`${b.name} topped up.`); },
  }));
  UPGRADES.forEach(u => {
    const lvl = g.upgrades[u.id];
    const price = u.price + lvl * Math.round(u.price * 0.7);
    items.push({
      label: `${u.name} ${'●'.repeat(lvl)}${'○'.repeat(u.max - lvl)}`,
      note: u.note, priceLabel: lvl >= u.max ? 'MAX' : `RM ${price}`,
      disabled: lvl >= u.max || g.rm < price,
      act() { g.rm -= price; g.upgrades[u.id]++; sfx.buy(); say(`${u.name} upgraded.`); },
    });
  });
  return items;
};
function shopActivate() {
  const it = g.shopItems()[g.shopSel];
  if (!it || it.disabled) { sfx.denied(); return; }
  it.act();
}

// ---- input ----
const keys = {};
let mouse = { x: 800, y: 200, down: false };
function pressAction() {
  ensureAudio();
  if (g.panel !== 'none') return;
  if (g.state === 'title' || g.state === 'over') startDay();
  else if (g.state === 'aim') beginCharge();
  else if (g.state === 'bite') strike();
  else if (g.state === 'caught') { g.state = 'aim'; g.hoverZone = null; }
}
function releaseAction() {
  if (g.panel !== 'none') return;
  if (g.state === 'charging') releaseCast();
}
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  ensureAudio();
  if (e.code === 'KeyM') { say(toggleMute() ? 'Sound off.' : 'Sound on.', 1.6); return; }
  if (e.code === 'KeyP' && g.panel === 'none') { g.paused = !g.paused; return; }
  if (e.code === 'Escape') { g.panel = 'none'; return; }
  if (e.code === 'KeyB') { g.panel = g.panel === 'shop' ? 'none' : 'shop'; g.shopSel = 0; return; }
  if (e.code === 'KeyL') { g.panel = g.panel === 'log' ? 'none' : 'log'; return; }
  if (e.code === 'KeyH') { g.panel = g.panel === 'help' ? 'none' : 'help'; return; }
  if (g.panel === 'shop') {
    const n = g.shopItems().length;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') g.shopSel = (g.shopSel + 1) % n;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') g.shopSel = (g.shopSel + n - 1) % n;
    if (e.code === 'Enter' || e.code === 'Space') shopActivate();
    if (/^Digit[1-9]$/.test(e.code)) { const i = Number(e.code[5]) - 1; if (i < n) { g.shopSel = i; shopActivate(); } }
    return;
  }
  if (g.panel !== 'none') return;
  if (e.code === 'KeyQ') { g.baitIdx = (g.baitIdx + BAITS.length - 1) % BAITS.length; say(`Bait: ${BAITS[g.baitIdx].name} ×${g.baitCounts[g.baitIdx]} — ${BAITS[g.baitIdx].note}.`, 2.2); }
  if (e.code === 'KeyE') { g.baitIdx = (g.baitIdx + 1) % BAITS.length; say(`Bait: ${BAITS[g.baitIdx].name} ×${g.baitCounts[g.baitIdx]} — ${BAITS[g.baitIdx].note}.`, 2.2); }
  if (e.code === 'KeyR' && g.state === 'waiting') { g.state = 'aim'; g.lineTarget = null; g.hoverZone = null; say('Reeled in. Cast again.'); }
  if (e.code === 'Space' || e.code === 'Enter') pressAction();
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'Space') releaseAction();
});
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', e => { mouse = { ...mouse, ...canvasPos(e) }; });
canvas.addEventListener('mousedown', e => {
  mouse.down = true; mouse = { ...mouse, ...canvasPos(e) };
  if (g.panel === 'shop') {
    const i = Math.floor((mouse.y - (84 + 104 - 21)) / 50);
    if (mouse.x > 280 && mouse.x < 1000 && i >= 0 && i < g.shopItems().length) { g.shopSel = i; shopActivate(); }
    return;
  }
  pressAction();
});
addEventListener('mouseup', () => { mouse.down = false; releaseAction(); });

// ---- simulation ----
function spawnShadow() {
  const zone = ZONES[Math.floor(rnd() * 3)];
  const pool = SPECIES.filter(s => s.zone === zone.id);
  const sp = pool[Math.floor(rnd() * pool.length)];
  const dir = rnd() < 0.5 ? 1 : -1;
  g.shadows.push({
    sp, dir, len: 56 + rnd() * 90, phase: rnd() * 9,
    x: dir > 0 ? zone.x0 - 60 : zone.x1 + 60,
    y: WATER_Y + 52 + rnd() * 130, speed: 22 + rnd() * 42,
  });
}

function update(dt) {
  g.t += dt;
  // weather: squalls roll through, then clear
  if (g.state !== 'title' && g.state !== 'over' && g.panel === 'none') {
    g.dayFrac += dt / DAY_SECONDS;
    if (g.dayFrac >= 1) { g.dayFrac = 1; endDay(); }
    g.squallTimer -= dt;
    if (g.squallTimer <= 0) {
      if (g.weather !== 'squall') {
        g.weather = 'squall'; g.squallTimer = 26 + rnd() * 22;
        say('MONSOON SQUALL! Rare fish rise — fights get wild.', 4);
        sfx.thunder(); g.lightning = 1;
      } else {
        g.weather = rnd() < 0.5 ? 'breeze' : 'fair'; g.squallTimer = 55 + rnd() * 55;
        say('The squall passes. The sea settles.', 3);
      }
    }
  }
  const rainTarget = g.weather === 'squall' ? 1 : 0;
  g.rain += (rainTarget - g.rain) * Math.min(1, dt * 0.7);
  g.lightning = Math.max(0, g.lightning - dt * 2.4);
  if (g.weather === 'squall' && rnd() < dt * 0.14) { g.lightning = 0.8; sfx.thunder(); }
  g.weatherName = WEATHERS[g.weather].name;
  g.tideLabel = Math.cos(g.dayFrac * Math.PI * 3.2) > 0 ? 'rising — bites quicken' : 'falling — bites slow';
  setRain(g.rain);

  // ambient life
  if (g.shadows.length < 7 && rnd() < dt * 0.7) spawnShadow();
  for (const s of g.shadows) { s.x += s.dir * s.speed * dt; s.y += Math.sin(g.t * 1.8 + s.phase) * 9 * dt; }
  g.shadows = g.shadows.filter(s => s.x > 380 && s.x < 1340);
  for (const p of g.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  g.particles = g.particles.filter(p => p.age < p.life);
  for (const r of g.ripples) r.age += dt;
  g.ripples = g.ripples.filter(r => r.age < r.life);
  if (rnd() < dt * (0.4 + g.rain * 2)) g.ripples.push({ x: 440 + rnd() * 800, y: WATER_Y + 8 + rnd() * 90, age: 0, life: 1.2 });

  if (g.panel !== 'none' || g.paused) return;

  // aim follows the mouse (or arrow keys)
  if (g.state === 'aim' || g.state === 'charging') {
    const tip0 = { x: 388, y: 314 };
    const want = Math.atan2(mouse.y - tip0.y, Math.max(60, mouse.x - tip0.x));
    g.aimAngle += (Math.max(-1.15, Math.min(-0.08, want)) - g.aimAngle) * Math.min(1, dt * 10);
    if (keys.ArrowLeft) g.aimAngle = Math.max(-1.15, g.aimAngle - dt * 1.1);
    if (keys.ArrowRight) g.aimAngle = Math.min(-0.08, g.aimAngle + dt * 1.1);
    const estX = 540 + g.power * 700;
    g.hoverZone = g.state === 'charging' ? zoneAt(estX).id : null;
  }
  g.holding = !!(keys.Space || mouse.down);

  if (g.state === 'charging') {
    g.power += g.powerDir * dt * 1.15;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.state === 'flying') {
    g.bobberVel.y += 880 * dt;
    g.bobber.x += g.bobberVel.x * dt;
    g.bobber.y += g.bobberVel.y * dt;
    g.lineTarget = { x: g.bobber.x, y: g.bobber.y };
    if (g.bobber.y >= WATER_Y + 4 && g.bobberVel.y > 0) {
      if (g.bobber.x < 430) { say('Too close — it landed by the stilts. Charge more power.'); g.state = 'aim'; g.lineTarget = null; }
      else landBobber();
    }
    if (g.bobber.x > W + 40) { say('Cast clean off the chart. A touch less power.'); g.state = 'aim'; g.lineTarget = null; }
  } else if (g.state === 'waiting') {
    g.bobber.y = WATER_Y + 4 + Math.sin(g.t * 2.6) * 3;
    g.lineTarget = { x: g.bobber.x, y: g.bobber.y - 6 };
    g.waitTimer -= dt; g.nibbleTimer -= dt;
    if (g.nibbleTimer <= 0 && g.waitTimer > 0.7) {
      g.nibbleTimer = 1.1 + rnd() * 1.8;
      g.bobber.y += 7; g.ripples.push({ x: g.bobber.x, y: WATER_Y + 6, age: 0, life: 1 });
      sfx.nibble(); say('A nibble… not yet.', 1.4);
    }
    if (g.waitTimer <= 0) startBite();
  } else if (g.state === 'bite') {
    g.bobber.y = WATER_Y + 13 + Math.sin(g.t * 16) * 3;
    g.lineTarget = { x: g.bobber.x, y: g.bobber.y - 6 };
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      g.lostCount++; g.state = 'aim'; g.lineTarget = null; g.hoverZone = null;
      sfx.escape(); say('Too slow — it spat the bait and left.', 3);
    }
  } else if (g.state === 'fight' && g.fight) {
    const f = g.fight;
    const strength = 1 + g.upgrades.line * 0.22;
    const reelRate = 14.5 + g.upgrades.reel * 3.2;
    // surge cycle: warn, then surge; tired fish surge less
    if (f.surge > 0) {
      f.surge -= dt;
      f.dist = Math.min(100, f.dist + f.sp.fight * 2.6 * dt * f.stamina);
      if (g.holding) g.tension += (18 + f.sp.fight * 6) * dt / strength;
    } else if (f.surgeWarn > 0) {
      f.surgeWarn -= dt;
      if (f.surgeWarn <= 0) { f.surge = 0.9 + rnd() * 0.7; sfx.surge(); splash(f.x, WATER_Y + 2, 14); }
    } else {
      f.surgeTimer -= dt * (1.25 - f.stamina * 0.55);
      if (f.surgeTimer <= 0) { f.surgeWarn = 0.75; f.surgeTimer = 2.0 + rnd() * 2.2; }
    }
    if (g.holding) {
      f.dist -= reelRate * dt * (f.surge > 0 ? 0.25 : 1);
      g.tension += (7.5 + f.sp.fight * 2) * dt / strength;
      f.stamina = Math.max(0.25, f.stamina - dt * 0.045);
      g.reelClick -= dt;
      if (g.reelClick <= 0) { g.reelClick = 0.09; sfx.reel(); }
    } else {
      g.tension -= 38 * dt;
      f.dist = Math.min(100, f.dist + 1.1 * dt); // it takes a little line back
    }
    g.tension = Math.max(0, g.tension);
    // fish position: distance maps to x; it leaps when close or surging
    const targetX = 452 + f.dist * 7.4;
    f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
    f.leap = Math.max(0, f.leap - dt);
    if ((f.surge > 0 || f.dist < 34) && f.leap <= 0 && rnd() < dt * 0.9) { f.leap = 0.85; splash(f.x, WATER_Y + 2, 16); }
    const leapY = f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) * 96 : 0;
    f.y = WATER_Y + 20 - leapY + Math.sin(g.t * 9) * 5;
    g.lineTarget = { x: f.x - f.len * 0.42, y: f.y };
    if (rnd() < dt * 6) g.ripples.push({ x: f.x, y: WATER_Y + 6, age: 0, life: 1.1 });
    if (g.tension >= 100) loseFish('snap');
    else if (f.dist <= 2) landFish();
  }
}

// ---- staged screenshot states (real game code, posed for the camera) ----
function stageShot(name) {
  g.t = 12.4;
  const mk = (id, kg, sold = false) => {
    const sp = SPECIES.find(s => s.id === id);
    return { sp, kg, rm: Math.round(kg * sp.rmKg), sold };
  };
  g.log = [mk('kembung', 0.32, true), mk('kerisi', 0.48, true), mk('gelama', 0.55, true), mk('siakap', 1.45), mk('jenahak', 1.6), mk('kerisi', 0.4), mk('merah', 1.15)];
  g.basket = g.log.slice(3);
  g.basketValue = g.basket.reduce((a, e) => a + e.rm, 0);
  g.caughtCount = 7; g.rm = 74; g.baitCounts = [7, 3, 2]; g.baitIdx = 1;
  g.upgrades = { line: 1, reel: 1, lamp: 1, basket: 0 };
  for (let i = 0; i < 6; i++) spawnShadow();
  if (name === 'cover') {
    // mid-fight in a squall: fish leaping on the line, tension high
    g.dayFrac = 0.66; g.weather = 'squall'; g.weatherName = 'MONSOON SQUALL'; g.rain = 0.92;
    g.state = 'fight'; g.aimAngle = -0.5; g.tension = 72;
    const sp = SPECIES.find(s => s.id === 'tenggiri');
    g.fight = { sp, kg: 4.62, rm: 185, dist: 38, x: 782, y: WATER_Y - 84, len: 196, stamina: 0.6, surge: 0, surgeWarn: 0.5, surgeTimer: 9, leap: 0.5 };
    g.lineTarget = { x: g.fight.x - g.fight.len * 0.42, y: g.fight.y };
    splash(782, WATER_Y + 2, 24); splash(452, WATER_Y + 2, 8);
  } else if (name === 'cast') {
    g.dayFrac = 0.30; g.weather = 'breeze'; g.weatherName = 'Sea Breeze'; g.rain = 0;
    g.state = 'waiting'; g.aimAngle = -0.55; g.hoverZone = 'reef';
    g.bobber = { x: 872, y: WATER_Y + 2 };
    g.lineTarget = { x: 872, y: WATER_Y - 4 };
    g.ripples.push({ x: 872, y: WATER_Y + 8, age: 0.4, life: 1.4 }, { x: 872, y: WATER_Y + 8, age: 0.9, life: 1.4 });
    say('Reef Edge — the money water.', 99);
  } else if (name === 'log') {
    g.dayFrac = 0.82; g.weather = 'fair'; g.weatherName = 'Fair'; g.rain = 0;
    g.state = 'aim'; g.panel = 'log'; g.aimAngle = -0.6;
  } else if (name === 'shop') {
    g.dayFrac = 0.46; g.weather = 'fair'; g.weatherName = 'Fair'; g.rain = 0;
    g.state = 'aim'; g.panel = 'shop'; g.shopSel = 0; g.aimAngle = -0.6;
  }
  // settle particles/ripples into a good-looking instant
  for (const p of g.particles) { p.age = 0.22; p.x += p.vx * 0.22; p.y += p.vy * 0.22; }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (SHOT) { render(c, g); requestAnimationFrame(frame); return; } // frozen pose, still the game's own render
  if (!g.paused) update(dt);
  render(c, g);
  requestAnimationFrame(frame);
}
if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);
