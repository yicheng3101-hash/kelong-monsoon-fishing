// Kelong Monsoon — all drawing. Pure canvas, no images: sky that turns with
// the day, a stilt kelong, layered sea, species-shaped fish, HUD and panels.

import { W, H, WATER_Y, ZONES, BAITS, UPGRADES, RARITY, QUOTA_RM } from './data.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export function text(c, s, x, y, size = 16, color = '#fff', align = 'left', weight = 600) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(s, x, y);
}
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}
// Sky palettes through the day: [top, horizon, seaTop, seaDeep, sun]
const SKIES = [
  { at: 0.00, top: [58, 74, 128],  hor: [252, 176, 120], sea: [38, 110, 130], deep: [10, 48, 70],  sun: [255, 196, 120] },
  { at: 0.22, top: [74, 150, 205], hor: [205, 236, 242], sea: [26, 140, 160], deep: [8, 66, 92],   sun: [255, 240, 190] },
  { at: 0.50, top: [52, 138, 214], hor: [190, 232, 245], sea: [18, 150, 168], deep: [6, 72, 100],  sun: [255, 248, 205] },
  { at: 0.78, top: [70, 110, 180], hor: [250, 205, 140], sea: [24, 122, 148], deep: [8, 58, 86],   sun: [255, 214, 130] },
  { at: 1.00, top: [44, 44, 92],   hor: [246, 128, 92],  sea: [30, 88, 118],  deep: [8, 40, 66],   sun: [255, 150, 90] },
];
function skyAt(f) {
  let a = SKIES[0], b = SKIES[SKIES.length - 1];
  for (let i = 0; i < SKIES.length - 1; i++) if (f >= SKIES[i].at && f <= SKIES[i + 1].at) { a = SKIES[i]; b = SKIES[i + 1]; break; }
  const t = (f - a.at) / Math.max(0.0001, b.at - a.at);
  const o = {};
  for (const k of ['top', 'hor', 'sea', 'deep', 'sun']) o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t), lerp(a[k][2], b[k][2], t)];
  return o;
}
// Deterministic pseudo-random from an integer seed (stable rain, stars, foam).
function prand(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawFish(c, x, y, len, sp, dir = 1, wiggle = 0, alpha = 1) {
  const hgt = len * (sp.shape === 'deep' || sp.shape === 'grouper' ? 0.46 : sp.shape === 'ray' ? 0.30 : 0.32);
  c.save(); c.translate(x, y); c.scale(dir, 1); c.globalAlpha = alpha;
  const wag = Math.sin(wiggle) * len * 0.10;
  if (sp.glow) { c.shadowColor = '#ffd94d'; c.shadowBlur = 26; }
  // tail
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-len * 0.38, 0);
  c.quadraticCurveTo(-len * 0.62, -hgt * 0.62 + wag, -len * 0.66, -hgt * 0.72 + wag);
  c.quadraticCurveTo(-len * 0.54, wag * 0.6, -len * 0.66, hgt * 0.72 + wag);
  c.quadraticCurveTo(-len * 0.60, hgt * 0.5 + wag, -len * 0.38, 0);
  c.fill();
  // body
  const g = c.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, sp.back); g.addColorStop(0.45, sp.body); g.addColorStop(1, '#f4f1e6');
  c.fillStyle = g;
  c.beginPath();
  if (sp.shape === 'ray') {
    c.moveTo(len * 0.5, 0);
    c.quadraticCurveTo(len * 0.1, -hgt * 1.15, -len * 0.42, -hgt * 0.25);
    c.quadraticCurveTo(-len * 0.2, hgt * 0.35, len * 0.1, hgt * 0.75);
    c.quadraticCurveTo(len * 0.38, hgt * 0.4, len * 0.5, 0);
  } else {
    c.moveTo(len * 0.5, 0);
    c.quadraticCurveTo(len * 0.18, -hgt * 0.58, -len * 0.22, -hgt * 0.42);
    c.quadraticCurveTo(-len * 0.46, -hgt * 0.18, -len * 0.46, 0);
    c.quadraticCurveTo(-len * 0.46, hgt * 0.2, -len * 0.2, hgt * 0.44);
    c.quadraticCurveTo(len * 0.2, hgt * 0.56, len * 0.5, 0);
  }
  c.fill();
  c.shadowBlur = 0;
  if (sp.stripes) {
    c.strokeStyle = 'rgba(20,50,70,.55)'; c.lineWidth = Math.max(2, len * 0.035);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(len * (0.22 - i * 0.16), -hgt * 0.34); c.lineTo(len * (0.12 - i * 0.16), hgt * 0.3); c.stroke(); }
  }
  if (sp.spots) {
    c.fillStyle = 'rgba(60,32,18,.5)';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(len * (0.3 - prand(i * 7 + len) * 0.65), (prand(i * 13 + 2) - 0.5) * hgt * 0.7, len * 0.035, 0, 7); c.fill(); }
  }
  // dorsal + pectoral fins
  c.fillStyle = sp.fin;
  c.beginPath(); c.moveTo(len * 0.05, -hgt * 0.42); c.quadraticCurveTo(-len * 0.12, -hgt * 0.85, -len * 0.3, -hgt * 0.4); c.closePath(); c.fill();
  c.globalAlpha = alpha * 0.9;
  c.beginPath(); c.moveTo(len * 0.16, hgt * 0.18); c.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.14, hgt * 0.3); c.closePath(); c.fill();
  c.globalAlpha = alpha;
  // gill + eye + mouth
  c.strokeStyle = 'rgba(30,50,60,.45)'; c.lineWidth = Math.max(1.5, len * 0.02);
  c.beginPath(); c.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(len * 0.36, -hgt * 0.14, len * 0.04, 0, 7); c.fill();
  c.fillStyle = '#14242e'; c.beginPath(); c.arc(len * 0.375, -hgt * 0.14, len * 0.022, 0, 7); c.fill();
  c.strokeStyle = 'rgba(30,50,60,.6)';
  c.beginPath(); c.arc(len * 0.47, hgt * 0.08, len * 0.045, 0.4, 2.2); c.stroke();
  if (sp.shape === 'catfish') { // whiskers
    c.strokeStyle = 'rgba(240,240,230,.85)'; c.lineWidth = 2;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(len * 0.48, hgt * 0.1); c.quadraticCurveTo(len * 0.68, hgt * 0.1 + s * hgt * 0.3, len * 0.8, s * hgt * 0.42); c.stroke(); }
  }
  c.restore();
}

function drawSky(c, g, sky) {
  const grad = c.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, mix(sky.top, [70, 82, 96], g.rain * 0.75));
  grad.addColorStop(1, mix(sky.hor, [150, 160, 166], g.rain * 0.7));
  c.fillStyle = grad; c.fillRect(0, 0, W, WATER_Y + 2);
  // sun on its arc
  const sx = lerp(180, 1120, g.dayFrac), sy = WATER_Y - 60 - Math.sin(g.dayFrac * Math.PI) * 300;
  const sg = c.createRadialGradient(sx, sy, 4, sx, sy, 120);
  sg.addColorStop(0, mix(sky.sun, [200, 200, 200], g.rain)); sg.addColorStop(0.25, `rgba(255,220,150,${0.55 * (1 - g.rain)})`); sg.addColorStop(1, 'rgba(255,220,150,0)');
  c.fillStyle = sg; c.fillRect(sx - 130, sy - 130, 260, 260);
  c.fillStyle = mix(sky.sun, [190, 195, 200], g.rain);
  c.beginPath(); c.arc(sx, sy, 30, 0, 7); c.fill();
  // clouds (darker and faster in a squall)
  for (let i = 0; i < 9; i++) {
    const speed = 6 + i * 2 + g.rain * 90;
    const cx = ((prand(i * 31) * 1500 + g.t * speed) % 1500) - 110;
    const cy = 36 + prand(i * 47) * 150, s = 0.7 + prand(i * 59) * 1.1;
    c.fillStyle = `rgba(${Math.round(lerp(255, 74, g.rain))},${Math.round(lerp(252, 84, g.rain))},${Math.round(lerp(246, 96, g.rain))},${0.5 + g.rain * 0.45})`;
    for (const [dx, dy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -18, 30]]) {
      c.beginPath(); c.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.52, 0, 0, 7); c.fill();
    }
  }
  // distant islands + a returning boat
  c.fillStyle = mix([70, 110, 120], [70, 84, 92], g.rain);
  c.beginPath(); c.moveTo(760, WATER_Y); c.quadraticCurveTo(900, WATER_Y - 74, 1030, WATER_Y); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(1050, WATER_Y); c.quadraticCurveTo(1160, WATER_Y - 48, 1280, WATER_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(40,70,84,.8)';
  c.beginPath(); c.moveTo(0, WATER_Y); c.quadraticCurveTo(120, WATER_Y - 30, 300, WATER_Y); c.closePath(); c.fill();
  const bx = 1130 + Math.sin(g.t * 0.05) * 44, by = WATER_Y - 4 + Math.sin(g.t * 1.3) * 2;
  c.fillStyle = '#7a4a34'; c.beginPath(); c.moveTo(bx - 34, by); c.lineTo(bx + 38, by); c.lineTo(bx + 26, by + 12); c.lineTo(bx - 24, by + 12); c.closePath(); c.fill();
  c.fillStyle = '#f3ead8'; c.beginPath(); c.moveTo(bx, by - 2); c.lineTo(bx, by - 40); c.lineTo(bx + 26, by - 2); c.closePath(); c.fill();
  // gulls
  c.strokeStyle = 'rgba(30,50,66,.75)'; c.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = ((prand(i * 71) * 1400 + g.t * (14 + i * 4)) % 1400) - 60;
    const gy = 90 + prand(i * 83) * 130 + Math.sin(g.t * 2 + i) * 6;
    const flap = Math.sin(g.t * 7 + i * 2) * 6;
    c.beginPath(); c.moveTo(gx - 13, gy + flap); c.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    c.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap); c.stroke();
  }
}

function drawSea(c, g, sky) {
  const grad = c.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, mix(sky.sea, [52, 92, 104], g.rain * 0.6));
  grad.addColorStop(0.35, mix(sky.deep, [30, 64, 78], g.rain * 0.5));
  grad.addColorStop(1, mix([4, 34, 54], [16, 44, 58], g.rain * 0.5));
  c.fillStyle = grad; c.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sx = lerp(180, 1120, g.dayFrac);
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + prand(i * 17) * 150;
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sx + (prand(i * 23 + Math.floor(g.t * 2)) - 0.5) * spread * 2;
    c.fillStyle = `rgba(255,226,160,${(0.35 - (y - WATER_Y) / 520) * (1 - g.rain)})`;
    c.fillRect(x, y, 14 + prand(i * 29) * 30, 2.4);
  }
  // light rays under water
  c.fillStyle = `rgba(190,240,240,${0.05 * (1 - g.rain)})`;
  for (let i = 0; i < 5; i++) {
    const x = 520 + i * 170 + Math.sin(g.t * 0.4 + i) * 16;
    c.beginPath(); c.moveTo(x, WATER_Y); c.lineTo(x + 54, WATER_Y); c.lineTo(x + 130, H); c.lineTo(x + 30, H); c.closePath(); c.fill();
  }
  // seabed: sand shallows, reef rocks, dark channel drop
  c.fillStyle = 'rgba(214,192,140,.5)';
  c.beginPath(); c.moveTo(400, H); c.quadraticCurveTo(560, 648, 720, 668); c.lineTo(720, H); c.closePath(); c.fill();
  c.fillStyle = 'rgba(38,66,74,.85)';
  for (let i = 0; i < 8; i++) {
    const x = 740 + i * 34 + prand(i * 37) * 18, r = 20 + prand(i * 41) * 30;
    c.beginPath(); c.ellipse(x, H - 8, r * 1.5, r, 0, Math.PI, 0); c.fill();
  }
  c.fillStyle = 'rgba(240,150,130,.8)'; // coral fans on the reef
  for (let i = 0; i < 10; i++) {
    const x = 750 + prand(i * 43) * 230, y = H - 22 - prand(i * 53) * 26;
    c.beginPath(); c.arc(x, y, 5 + prand(i * 61) * 6, Math.PI, 0); c.fill();
  }
  // kelp / seagrass sway
  c.strokeStyle = 'rgba(46,140,96,.75)'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 460 + prand(i * 67) * 760, hgt = 36 + prand(i * 73) * 70;
    const sway = Math.sin(g.t * 1.4 + i * 1.7) * 12;
    c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); c.stroke();
  }
  // zone markers on the surface
  for (const z of ZONES) {
    const active = g.hoverZone === z.id;
    c.fillStyle = active ? 'rgba(255,214,110,.20)' : 'rgba(255,255,255,.05)';
    c.fillRect(z.x0, WATER_Y, z.x1 - z.x0, 26);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([5, 7]); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(z.x1, WATER_Y - 6); c.lineTo(z.x1, WATER_Y + 44); c.stroke(); c.setLineDash([]);
    text(c, `${z.name} · ${z.depth}`, (z.x0 + z.x1) / 2, WATER_Y + 15, 14, active ? '#ffe1a0' : 'rgba(235,248,250,.88)', 'center', 700);
  }
  // fish shadows cruising under the surface
  for (const s of g.shadows) {
    drawFish(c, s.x, s.y, s.len, s.sp, s.dir, g.t * 6 + s.phase, 0.5);
  }
  // surface wave lines
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 4 + row * 17;
    c.strokeStyle = `rgba(235,250,252,${0.34 - row * 0.05})`; c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.028 + g.t * (2.2 + row * 0.4) + row * 2) * (2.4 + g.rain * 3.4);
      x === 0 ? c.moveTo(x, yy) : c.lineTo(x, yy);
    }
    c.stroke();
  }
  // ripples
  for (const r of g.ripples) {
    c.strokeStyle = `rgba(240,252,255,${0.55 * (1 - r.age / r.life)})`; c.lineWidth = 2;
    c.beginPath(); c.ellipse(r.x, r.y, 8 + r.age * 46, (8 + r.age * 46) * 0.3, 0, 0, 7); c.stroke();
  }
}

function drawKelong(c, g) {
  const deckY = 408;
  // stilts down into the sea, with foam collars
  for (const x of [70, 150, 235, 320, 395]) {
    c.strokeStyle = '#5d4230'; c.lineWidth = 13;
    c.beginPath(); c.moveTo(x, deckY); c.lineTo(x - 8, 640); c.stroke();
    c.strokeStyle = '#77563d'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x - 3, deckY); c.lineTo(x - 11, 640); c.stroke();
    c.strokeStyle = 'rgba(240,252,255,.6)'; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(x - 4, WATER_Y + 8 + Math.sin(g.t * 2.4 + x) * 2, 24, 6, 0, 0, 7); c.stroke();
  }
  c.strokeStyle = '#4e3728'; c.lineWidth = 8; // cross braces
  c.beginPath(); c.moveTo(70, 520); c.lineTo(235, 430); c.moveTo(235, 520); c.lineTo(395, 432); c.stroke();
  // hut
  c.fillStyle = '#8a6547'; c.fillRect(52, 300, 218, deckY - 300);
  c.fillStyle = 'rgba(0,0,0,.14)';
  for (let i = 0; i < 7; i++) c.fillRect(52, 312 + i * 14, 218, 3);
  c.fillStyle = '#3f5a63'; // zinc roof
  c.beginPath(); c.moveTo(34, 304); c.lineTo(162, 252); c.lineTo(292, 304); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(66 + i * 36, 292 - Math.abs(i - 2.5) * 0); c.lineTo(96 + i * 26, 262 + Math.abs(i - 2.5) * 8); c.stroke(); }
  // window glow + door
  const lampOn = g.dayFrac > 0.72 || g.rain > 0.4 || g.upgrades.lamp > 0;
  c.fillStyle = lampOn ? '#ffd98a' : '#2c4652'; c.fillRect(84, 326, 52, 44);
  c.strokeStyle = '#5d4230'; c.lineWidth = 4; c.strokeRect(84, 326, 52, 44);
  c.beginPath(); c.moveTo(110, 326); c.lineTo(110, 370); c.stroke();
  c.fillStyle = '#6d4e36'; c.fillRect(196, 322, 48, deckY - 322);
  // sign
  c.fillStyle = '#f3ead8'; rr(c, 66, 274, 190, 30, 6); c.fill();
  text(c, 'KELONG MONSOON', 161, 290, 17, '#5d3b22', 'center', 800);
  // deck planks
  c.fillStyle = '#9a7350'; c.fillRect(30, deckY, 400, 16);
  c.fillStyle = 'rgba(0,0,0,.2)';
  for (let x = 44; x < 430; x += 26) c.fillRect(x, deckY, 3, 16);
  // crates, basket with the day's catch, coiled rope, bucket
  c.fillStyle = '#b08355'; c.fillRect(286, deckY - 34, 44, 34); c.fillRect(296, deckY - 62, 38, 30);
  c.strokeStyle = '#7c5a38'; c.lineWidth = 3; c.strokeRect(286, deckY - 34, 44, 34); c.strokeRect(296, deckY - 62, 38, 30);
  c.fillStyle = '#c9a15e'; // basket
  c.beginPath(); c.moveTo(168, deckY - 30); c.lineTo(216, deckY - 30); c.lineTo(208, deckY); c.lineTo(176, deckY); c.closePath(); c.fill();
  c.strokeStyle = '#96702f'; c.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(170, deckY - 22 + i * 8); c.lineTo(214, deckY - 22 + i * 8); c.stroke(); }
  if (g.basket.length) drawFish(c, 192, deckY - 34, 52, g.basket[g.basket.length - 1].sp, 1, g.t * 3, 1);
  text(c, `${g.basket.length}/${g.basketCap}`, 192, deckY - 52, 14, '#fff', 'center', 800);
  c.strokeStyle = '#d8c49a'; c.lineWidth = 5;
  c.beginPath(); c.ellipse(252, deckY - 6, 24, 8, 0, 0, 7); c.stroke();
  c.beginPath(); c.ellipse(252, deckY - 11, 17, 6, 0, 0, 7); c.stroke();
  // hanging lamp on a post (the rain lamp upgrade lights the water)
  c.strokeStyle = '#5d4230'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(414, deckY); c.lineTo(414, 300); c.lineTo(452, 300); c.stroke();
  const glow = lampOn ? 0.85 : 0.25;
  const lg = c.createRadialGradient(452, 318, 2, 452, 318, 90);
  lg.addColorStop(0, `rgba(255,214,130,${glow})`); lg.addColorStop(1, 'rgba(255,214,130,0)');
  c.fillStyle = lg; c.fillRect(362, 228, 180, 180);
  c.fillStyle = '#33424c'; rr(c, 440, 300, 24, 30, 5); c.fill();
  c.fillStyle = lampOn ? '#ffe2a0' : '#9fb4bc'; rr(c, 445, 306, 14, 18, 3); c.fill();
  if (g.upgrades.lamp > 0 && g.rain > 0.3) { // light cone on the water
    c.fillStyle = 'rgba(255,220,150,.13)';
    c.beginPath(); c.moveTo(452, 330); c.lineTo(560, WATER_Y + 30); c.lineTo(400, WATER_Y + 30); c.closePath(); c.fill();
  }
}

export function rodTip(g) {
  const bend = g.state === 'fight' ? (g.tension / 100) * 0.55 : g.state === 'charging' ? -g.power * 0.35 : 0;
  const ang = g.aimAngle + bend * 0.6;
  return { x: 372 + Math.cos(ang) * 168, y: 318 + Math.sin(ang) * 168, bend, ang };
}

function drawFisher(c, g) {
  const x = 352, feet = 408;
  const lean = g.state === 'fight' ? -0.10 - g.tension / 900 : g.state === 'charging' ? -g.power * 0.16 : Math.sin(g.t * 1.6) * 0.02;
  c.save(); c.translate(x, feet); c.rotate(lean);
  // legs + sarong shorts
  c.strokeStyle = '#7a4f35'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4, -52); c.lineTo(-12, 0); c.moveTo(8, -52); c.lineTo(18, 0); c.stroke();
  c.fillStyle = '#2e7d74'; rr(c, -18, -84, 40, 38, 7); c.fill();
  c.fillStyle = '#f2b880'; // shirt
  c.beginPath(); c.moveTo(-16, -84); c.quadraticCurveTo(-20, -128, 0, -134); c.quadraticCurveTo(22, -130, 20, -84); c.closePath(); c.fill();
  c.fillStyle = '#e07856'; c.fillRect(-17, -96, 38, 8);
  // head + straw hat
  c.fillStyle = '#8a5a3b'; c.beginPath(); c.arc(4, -148, 15, 0, 7); c.fill();
  c.fillStyle = '#e8c97a'; c.beginPath(); c.ellipse(4, -158, 30, 8, -0.06, 0, 7); c.fill();
  c.beginPath(); c.ellipse(4, -163, 16, 9, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#14242e'; c.beginPath(); c.arc(13, -148, 2.4, 0, 7); c.fill();
  // arms to the rod grip
  c.strokeStyle = '#8a5a3b'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(10, -122); c.lineTo(38, -102); c.moveTo(6, -116); c.lineTo(28, -92); c.stroke();
  c.restore();
  // rod (curved under load)
  const tip = rodTip(g);
  const grip = { x: 388, y: 314 };
  c.strokeStyle = '#4a3423'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(grip.x - 22, grip.y + 14);
  c.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - tip.bend * 46, tip.x, tip.y);
  c.stroke();
  c.strokeStyle = '#c9a15e'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(grip.x - 22, grip.y + 14);
  c.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - tip.bend * 46, tip.x, tip.y);
  c.stroke();
  // reel
  c.fillStyle = '#33424c'; c.beginPath(); c.arc(grip.x + 4, grip.y + 12, 9, 0, 7); c.fill();
  c.fillStyle = '#cfd8dc'; c.beginPath(); c.arc(grip.x + 4, grip.y + 12, 4, 0, 7); c.fill();
  return tip;
}

function drawLineAndBobber(c, g, tip) {
  const target = g.lineTarget; // {x,y} or null
  if (!target) return;
  const sag = g.state === 'fight' ? 6 : 42;
  c.strokeStyle = g.state === 'fight' && g.tension > 78 ? 'rgba(255,120,100,.95)' : 'rgba(250,252,252,.9)';
  c.lineWidth = g.state === 'fight' ? 2.2 : 1.6;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  c.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
  c.stroke();
  if (g.state === 'waiting' || g.state === 'bite' || g.state === 'flying') {
    const b = g.bobber;
    c.fillStyle = '#e5484d'; c.beginPath(); c.arc(b.x, b.y, 8, Math.PI, 0); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 8, 0, Math.PI); c.fill();
    c.strokeStyle = '#33424c'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, 8, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(b.x, b.y - 8); c.lineTo(b.x, b.y - 17); c.stroke();
    c.fillStyle = '#ffd94d'; c.beginPath(); c.arc(b.x, b.y - 19, 3.4, 0, 7); c.fill();
  }
  if (g.state === 'bite') {
    const p = 1 + Math.sin(g.t * 18) * 0.12;
    c.save(); c.translate(g.bobber.x, g.bobber.y - 56); c.scale(p, p);
    c.fillStyle = '#ffd94d'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill();
    c.strokeStyle = '#8a5a00'; c.lineWidth = 3; c.stroke();
    text(c, '!', 0, 2, 30, '#5d3b00', 'center', 900);
    c.restore();
  }
}

function drawRain(c, g) {
  if (g.rain <= 0.02) return;
  c.fillStyle = `rgba(52,68,84,${g.rain * 0.22})`; c.fillRect(0, 0, W, H);
  c.strokeStyle = `rgba(215,235,248,${0.28 + g.rain * 0.45})`; c.lineWidth = 1.9; c.lineCap = 'round';
  const n = Math.floor(g.rain * 240);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const speed = 760 + prand(i * 3) * 320;
    const x = (prand(i * 91) * (W + 300) + g.t * -260) % (W + 300);
    const y = (prand(i * 97) * H + g.t * speed) % H;
    c.moveTo(x, y); c.lineTo(x - 7, y + 22);
  }
  c.stroke();
  // rain rings on the sea
  c.strokeStyle = `rgba(240,252,255,${g.rain * 0.35})`; c.lineWidth = 1.4;
  for (let i = 0; i < Math.floor(g.rain * 40); i++) {
    const x = prand(i * 101 + Math.floor(g.t * 3)) * W;
    const y = WATER_Y + 10 + prand(i * 103 + Math.floor(g.t * 3)) * 130;
    c.beginPath(); c.ellipse(x, y, 7, 2.2, 0, 0, 7); c.stroke();
  }
  if (g.lightning > 0) { c.fillStyle = `rgba(240,246,255,${g.lightning * 0.5})`; c.fillRect(0, 0, W, H); }
}

function drawParticles(c, g) {
  for (const p of g.particles) {
    c.globalAlpha = Math.max(0, 1 - p.age / p.life);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

export function clockLabel(g) {
  const mins = 360 + g.dayFrac * 780;
  const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawHUD(c, g) {
  c.fillStyle = 'rgba(10,32,44,.72)'; rr(c, 14, 12, W - 28, 56, 14); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.4; rr(c, 14, 12, W - 28, 56, 14); c.stroke();
  text(c, 'KELONG MONSOON', 34, 40, 21, '#ffe1a0', 'left', 900);
  text(c, `${clockLabel(g)}  ·  ${g.weatherName}`, 300, 32, 17, '#eaf6f8', 'left', 700);
  text(c, `Tide ${g.tideLabel}`, 300, 54, 13.5, '#a9cdd6', 'left', 600);
  // quota progress
  const earned = g.rm + g.basketValue;
  text(c, `Day's worth RM ${earned} / ${QUOTA_RM}`, 612, 32, 16, '#eaf6f8', 'left', 700);
  c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, 612, 46, 200, 10, 5); c.fill();
  c.fillStyle = earned >= QUOTA_RM ? '#7fd08c' : '#ffc94d';
  rr(c, 612, 46, Math.min(200, 200 * earned / QUOTA_RM), 10, 5); c.fill();
  text(c, `Caught ${g.caughtCount}`, 864, 32, 18, '#fff', 'left', 800);
  text(c, `Basket ${g.basket.length}/${g.basketCap} · RM ${g.basketValue}`, 864, 54, 13.5, '#a9cdd6', 'left', 600);
  text(c, `Cash RM ${g.rm}`, 1060, 32, 18, '#ffe1a0', 'left', 800);
  const bait = BAITS[g.baitIdx];
  text(c, `Bait: ${bait.short} ×${g.baitCounts[g.baitIdx]}  [Q/E]`, 1060, 54, 13.5, '#a9cdd6', 'left', 600);
}

function drawHint(c, g) {
  const hints = {
    title: 'Click or press Enter to start the day',
    aim: 'Move mouse / ← → to aim · HOLD Space or mouse to charge · release to cast · B shop · L log',
    charging: 'Release to cast — land in the Reef Edge or Deep Channel for heavier fish!',
    flying: '…',
    waiting: 'Watch the bobber. Small dips are nibbles — wait for the !  ·  R to reel in early',
    bite: 'NOW! Press Space / click to strike!',
    fight: 'HOLD Space / mouse to reel · RELEASE when it surges or the line snaps!',
    caught: 'Enter / click to keep fishing',
    over: 'Enter to fish another day',
  };
  const s = g.panel !== 'none' ? 'Esc / B / L to close' : (hints[g.state] || '');
  c.fillStyle = 'rgba(10,32,44,.66)'; rr(c, W / 2 - 430, H - 46, 860, 34, 10); c.fill();
  text(c, s, W / 2, H - 29, 15.5, '#eaf6f8', 'center', 650);
  if (g.message && g.t < g.messageUntil) {
    c.fillStyle = 'rgba(10,32,44,.8)'; rr(c, W / 2 - 320, 84, 640, 40, 12); c.fill();
    text(c, g.message, W / 2, 104, 18, '#ffe1a0', 'center', 750);
  }
}

function drawPowerAndTension(c, g) {
  if (g.state === 'charging') {
    const x = 470, y = 150, w = 340;
    text(c, 'CAST POWER', x + w / 2, y - 18, 15, '#fff', 'center', 800);
    c.fillStyle = 'rgba(10,32,44,.7)'; rr(c, x - 6, y - 6, w + 12, 30, 10); c.fill();
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.62, '#ffc94d'); grad.addColorStop(1, '#e5484d');
    c.fillStyle = grad; rr(c, x, y, w * g.power, 18, 8); c.fill();
    // zone ticks on the power bar
    text(c, 'Shallows', x + w * 0.18, y + 34, 13, '#dff2f5', 'center', 700);
    text(c, 'Reef', x + w * 0.58, y + 34, 13, '#dff2f5', 'center', 700);
    text(c, 'Channel', x + w * 0.9, y + 34, 13, '#dff2f5', 'center', 700);
  }
  if (g.state === 'fight' && g.fight) {
    const x = W / 2 - 260, y = 96, w = 520;
    c.fillStyle = 'rgba(10,32,44,.78)'; rr(c, x - 14, y - 34, w + 28, 104, 14); c.fill();
    text(c, `${g.fight.sp.name} on the line — ${g.fight.kg.toFixed(2)} kg`, W / 2, y - 14, 19, '#fff', 'center', 800);
    text(c, 'LINE TENSION', x, y + 16, 13, '#a9cdd6', 'left', 800);
    c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, x + 120, y + 7, w - 120, 17, 8); c.fill();
    const frac = Math.min(1, g.tension / 100);
    c.fillStyle = frac > 0.8 ? '#e5484d' : frac > 0.55 ? '#ffc94d' : '#7fd08c';
    rr(c, x + 120, y + 7, (w - 120) * frac, 17, 8); c.fill();
    text(c, 'DISTANCE', x, y + 44, 13, '#a9cdd6', 'left', 800);
    c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, x + 120, y + 35, w - 120, 13, 7); c.fill();
    c.fillStyle = '#6db7ff'; rr(c, x + 120, y + 35, (w - 120) * Math.min(1, g.fight.dist / 100), 13, 7); c.fill();
    if (g.fight.surgeWarn > 0) text(c, 'IT IS ABOUT TO SURGE — EASE OFF!', W / 2, y + 66, 17, '#ffc94d', 'center', 900);
    else if (g.fight.surge > 0) text(c, 'SURGE! LET GO OF THE REEL!', W / 2, y + 66, 17, '#ff8a7a', 'center', 900);
    else text(c, 'Hold to reel it in…', W / 2, y + 66, 15, '#dff2f5', 'center', 650);
  }
}

function panelBox(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(6,24,34,.55)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(13,40,54,.96)'; rr(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = 'rgba(255,225,160,.5)'; c.lineWidth = 2; rr(c, x, y, w, h, 18); c.stroke();
  text(c, title, x + w / 2, y + 36, 27, '#ffe1a0', 'center', 900);
}

function drawLog(c, g) {
  const x = 300, y = 92, w = 680, h = 536;
  panelBox(c, x, y, w, h, "Today's Catch Log");
  text(c, `Caught ${g.caughtCount} fish · basket worth RM ${g.basketValue} · cash RM ${g.rm} · day's worth RM ${g.rm + g.basketValue} of ${QUOTA_RM}`,
    x + w / 2, y + 72, 14.5, '#dff2f5', 'center', 650);
  const rows = g.log.slice(-11).reverse();
  if (!rows.length) text(c, 'Nothing yet — the sea is waiting.', x + w / 2, y + 200, 18, '#a9cdd6', 'center', 600);
  rows.forEach((e, i) => {
    const ry = y + 112 + i * 34;
    if (i % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.05)'; rr(c, x + 26, ry - 15, w - 52, 30, 8); c.fill(); }
    drawFish(c, x + 90, ry, 58, e.sp, 1, i * 2, 1);
    text(c, e.sp.name, x + 140, ry, 17, '#fff', 'left', 750);
    text(c, RARITY[e.sp.rarity].name, x + 292, ry, 14, RARITY[e.sp.rarity].color, 'left', 700);
    text(c, `${e.kg.toFixed(2)} kg`, x + 478, ry, 16, '#dff2f5', 'right', 650);
    text(c, e.sold ? `sold RM ${e.rm}` : `RM ${e.rm}`, x + w - 40, ry, 16, e.sold ? '#7fd08c' : '#ffe1a0', 'right', 750);
  });
  const best = g.log.reduce((m, e) => (!m || e.rm > m.rm ? e : m), null);
  if (best) text(c, `Best of the day: ${best.sp.name}, ${best.kg.toFixed(2)} kg — RM ${best.rm}`, x + w / 2, y + h - 30, 16, '#ffe1a0', 'center', 750);
}

function drawShop(c, g) {
  const x = 250, y = 84, w = 780, h = 552;
  panelBox(c, x, y, w, h, 'Jetty Shop — Mak Cik’s Stall');
  text(c, `Cash RM ${g.rm} · basket ${g.basket.length}/${g.basketCap} worth RM ${g.basketValue} · day's worth RM ${g.rm + g.basketValue} of ${QUOTA_RM}`,
    x + w / 2, y + 70, 15.5, '#dff2f5', 'center', 650);
  const items = g.shopItems();
  items.forEach((it, i) => {
    const ry = y + 104 + i * 50;
    const sel = i === g.shopSel;
    c.fillStyle = sel ? 'rgba(255,201,77,.20)' : 'rgba(255,255,255,.05)';
    rr(c, x + 30, ry - 21, w - 60, 44, 10); c.fill();
    if (sel) { c.strokeStyle = '#ffc94d'; c.lineWidth = 2; rr(c, x + 30, ry - 21, w - 60, 44, 10); c.stroke(); }
    text(c, `${i + 1}. ${it.label}`, x + 52, ry - 6, 17.5, it.disabled ? '#7d97a3' : '#fff', 'left', 800);
    text(c, it.note, x + 52, ry + 13, 13, '#a9cdd6', 'left', 600);
    text(c, it.priceLabel, x + w - 52, ry, 17, it.disabled ? '#7d97a3' : '#ffe1a0', 'right', 800);
  });
  text(c, '↑ ↓ or click to choose · Enter to buy / sell · Esc to go back to fishing', x + w / 2, y + h - 26, 14.5, '#a9cdd6', 'center', 600);
}

function drawHelp(c, g) {
  const x = 290, y = 96, w = 700, h = 528;
  panelBox(c, x, y, w, h, 'How to fish the kelong');
  const lines = [
    ['Aim & cast', 'Mouse or ← → aims. Hold Space / mouse to charge, release to cast.'],
    ['Where it lands matters', 'Shallows: quick small fish. Reef Edge: the money. Deep Channel: heavy, slow.'],
    ['Bait', 'Q / E swaps Prawn (fast), Squid Strip (bigger), Glow Jig (rare, reusable).'],
    ['The bite', 'Small dips are nibbles. Strike with Space / click when the ! shows.'],
    ['The fight', 'Hold to reel. When the fish surges, LET GO or tension snaps the line.'],
    ['Weather & tide', 'Monsoon squalls bring rare fish up — and make fights wilder.'],
    ['Sell & upgrade', 'B opens the jetty shop: sell the basket, buy bait, line, reel, lamp.'],
    ['The day', `06:00–19:00. Bring in RM ${QUOTA_RM} of fish for a full day's worth.`],
    ['Keys', 'L log · B shop · H help · P pause · M mute · R reel in early'],
  ];
  lines.forEach(([a, b], i) => {
    text(c, a, x + 44, y + 104 + i * 46, 16.5, '#ffe1a0', 'left', 800);
    text(c, b, x + 44, y + 124 + i * 46, 14.5, '#dff2f5', 'left', 600);
  });
}

function drawTitle(c, g) {
  c.fillStyle = 'rgba(6,24,34,.38)'; c.fillRect(0, 0, W, H);
  text(c, 'KELONG', W / 2, 168, 92, '#fff', 'center', 900);
  text(c, 'M O N S O O N', W / 2, 240, 64, '#ffc94d', 'center', 900);
  text(c, 'One day on a stilt platform over a Malaysian sea.', W / 2, 296, 21, '#eaf6f8', 'center', 650);
  text(c, 'Cast to the shallows, the reef or the deep channel. Read the bite,', W / 2, 328, 18, '#dff2f5', 'center', 600);
  text(c, 'ease off on the surge, and sell the basket before the squall sells you.', W / 2, 354, 18, '#dff2f5', 'center', 600);
  c.fillStyle = 'rgba(10,32,44,.78)'; rr(c, W / 2 - 300, 392, 600, 118, 16); c.fill();
  text(c, `Goal: bring in RM ${QUOTA_RM} of fish between 06:00 and 19:00`, W / 2, 424, 18, '#ffe1a0', 'center', 800);
  text(c, 'Hold & release to cast · strike on the ! · hold to reel, release on surges', W / 2, 454, 15.5, '#dff2f5', 'center', 600);
  text(c, 'B shop · L catch log · Q/E bait · H help · M mute', W / 2, 480, 15.5, '#dff2f5', 'center', 600);
  const pulse = 1 + Math.sin(g.t * 3.2) * 0.03;
  c.save(); c.translate(W / 2, 566); c.scale(pulse, pulse);
  c.fillStyle = '#e8a33d'; rr(c, -170, -30, 340, 60, 30); c.fill();
  text(c, 'START FISHING', 0, 2, 24, '#3a2408', 'center', 900);
  c.restore();
}

function drawCaught(c, g) {
  if (!g.lastCatch) return;
  const e = g.lastCatch;
  const x = W / 2 - 270, y = 150, w = 540, h = 300;
  c.fillStyle = 'rgba(13,40,54,.94)'; rr(c, x, y, w, h, 20); c.fill();
  c.strokeStyle = RARITY[e.sp.rarity].color; c.lineWidth = 3; rr(c, x, y, w, h, 20); c.stroke();
  text(c, g.perfectHook ? 'PERFECT HOOK!' : 'CAUGHT!', W / 2, y + 42, 30, '#ffe1a0', 'center', 900);
  drawFish(c, W / 2, y + 138, 300, e.sp, 1, g.t * 9, 1);
  text(c, e.sp.name, W / 2, y + 216, 30, '#fff', 'center', 900);
  text(c, `${RARITY[e.sp.rarity].name} · ${e.kg.toFixed(2)} kg · worth RM ${e.rm}`, W / 2, y + 252, 18, RARITY[e.sp.rarity].color, 'center', 750);
  text(c, `Catch #${g.caughtCount} · basket ${g.basket.length}/${g.basketCap} (RM ${g.basketValue})`, W / 2, y + 280, 15, '#a9cdd6', 'center', 650);
}

function drawOver(c, g) {
  const total = g.rm + g.basketValue;
  const grade = total >= QUOTA_RM * 1.5 ? 'LEGEND OF THE KELONG' : total >= QUOTA_RM ? 'A FULL DAY’S WORTH' : total >= QUOTA_RM * 0.6 ? 'A DECENT HAUL' : 'THE SEA KEPT ITS SECRETS';
  panelBox(c, 320, 110, 640, 500, 'The day is done');
  text(c, grade, W / 2, 196, 30, '#ffc94d', 'center', 900);
  const rows = [
    ['Fish caught', `${g.caughtCount}`],
    ['Cash from sales', `RM ${g.rm}`],
    ['Still in the basket', `RM ${g.basketValue}`],
    ['Day’s worth', `RM ${total} of ${QUOTA_RM}`],
    ['Lines snapped / fish lost', `${g.lostCount}`],
  ];
  rows.forEach(([a, b], i) => {
    text(c, a, 420, 252 + i * 42, 18, '#dff2f5', 'left', 650);
    text(c, b, 860, 252 + i * 42, 18, '#fff', 'right', 800);
  });
  const best = g.log.reduce((m, e) => (!m || e.rm > m.rm ? e : m), null);
  if (best) {
    drawFish(c, W / 2, 492, 190, best.sp, 1, g.t * 6, 1);
    text(c, `Best fish: ${best.sp.name}, ${best.kg.toFixed(2)} kg — RM ${best.rm}`, W / 2, 548, 17, '#ffe1a0', 'center', 750);
  }
  text(c, 'Enter / click to fish another day', W / 2, 584, 16, '#a9cdd6', 'center', 650);
}

export function render(c, g) {
  const sky = skyAt(g.dayFrac);
  drawSky(c, g, sky);
  drawSea(c, g, sky);
  drawKelong(c, g);
  const tip = drawFisher(c, g);
  // the hooked fish, leaping or thrashing at the surface
  if (g.state === 'fight' && g.fight) {
    const f = g.fight;
    drawFish(c, f.x, f.y, f.len, f.sp, -1, g.t * 14, 1);
    if (f.y < WATER_Y + 6) { // spray
      c.fillStyle = 'rgba(240,252,255,.85)';
      for (let i = 0; i < 12; i++) {
        const a = prand(i * 7 + Math.floor(g.t * 9)) * Math.PI;
        c.beginPath(); c.arc(f.x + Math.cos(a) * 40, WATER_Y + 2 - Math.sin(a) * 20, 3, 0, 7); c.fill();
      }
    }
  }
  drawLineAndBobber(c, g, tip);
  drawParticles(c, g);
  drawRain(c, g);
  drawHUD(c, g);
  drawPowerAndTension(c, g);
  if (g.state === 'title') drawTitle(c, g);
  if (g.state === 'caught') drawCaught(c, g);
  if (g.state === 'over') drawOver(c, g);
  if (g.panel === 'log') drawLog(c, g);
  if (g.panel === 'shop') drawShop(c, g);
  if (g.panel === 'help') drawHelp(c, g);
  if (g.paused && g.panel === 'none') {
    c.fillStyle = 'rgba(6,24,34,.5)'; c.fillRect(0, 0, W, H);
    text(c, 'PAUSED', W / 2, H / 2, 52, '#fff', 'center', 900);
    text(c, 'P to resume', W / 2, H / 2 + 48, 18, '#dff2f5', 'center', 650);
  }
  drawHint(c, g);
}
