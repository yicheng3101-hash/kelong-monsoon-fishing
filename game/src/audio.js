// Kelong Monsoon — all sound is synthesised with WebAudio, no audio files.
// Created lazily on the first user gesture; M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.18, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.15, freq = 1200, q = 0.8, delay = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.45, { gain: 0.10, freq: 700, slide: 1600, q: 1.4 }); },
  splash() { noise(0.28, { gain: 0.20, freq: 900, slide: -550 }); tone(220, 0.18, { gain: 0.06, slide: -120 }); },
  nibble() { tone(660, 0.09, { type: 'triangle', gain: 0.07 }); },
  bite()   { tone(1180, 0.16, { type: 'triangle', gain: 0.20 }); tone(1560, 0.22, { type: 'triangle', gain: 0.16, delay: 0.09 }); noise(0.2, { gain: 0.14, freq: 1000, slide: -500 }); },
  hook()   { tone(340, 0.14, { type: 'square', gain: 0.06, slide: 260 }); },
  reel()   { tone(1900 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 }); },
  surge()  { noise(0.5, { gain: 0.12, freq: 500, slide: 700 }); tone(150, 0.4, { gain: 0.07, slide: 90 }); },
  snap()   { noise(0.12, { gain: 0.30, freq: 2600, q: 2 }); tone(900, 0.3, { gain: 0.10, slide: -700 }); },
  escape() { tone(520, 0.35, { type: 'triangle', gain: 0.10, slide: -260 }); },
  coin()   { tone(1320, 0.10, { type: 'triangle', gain: 0.14 }); tone(1760, 0.18, { type: 'triangle', gain: 0.14, delay: 0.08 }); },
  buy()    { tone(880, 0.10, { type: 'triangle', gain: 0.12 }); tone(1174, 0.16, { type: 'triangle', gain: 0.12, delay: 0.07 }); },
  denied() { tone(196, 0.18, { type: 'square', gain: 0.06 }); },
  thunder(){ noise(1.4, { gain: 0.22, freq: 110, q: 0.4, slide: -50 }); },
  catchFanfare(rarity) {
    const base = [523, 587, 659, 784];
    const n = 3 + rarity;
    for (let i = 0; i < n; i++) tone(base[i % 4] * (i >= 4 ? 2 : 1), 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.11 });
    noise(0.5, { gain: 0.10, freq: 1400, slide: -800 });
  },
};

// Looping filtered noise for rain; gain follows squall intensity.
export function setRain(level) {
  if (!ctx) return;
  if (level > 0.02 && !rainNodes) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(master);
    src.start();
    rainNodes = { src, g };
  }
  if (rainNodes) rainNodes.g.gain.setTargetAtTime(level * 0.14, ctx.currentTime, 0.4);
}
