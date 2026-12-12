// audio.js — every sound is synthesized with WebAudio: bells, card snaps, tolls.
// No audio files, no network. A slow two-bell drone underlies the climb.

let ctx = null;
let master = null;
let muted = false;
let droneTimer = null;

export function setMuted(value) { muted = value; if (master) master.gain.value = muted ? 0 : 0.5; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startDrone();
    return true;
  } catch { return false; }
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.15, freq = 1200, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A struck bell: inharmonic partials decaying at different rates.
export function bell(base = 392, gain = 0.22, delay = 0) {
  for (const [mult, amp, dur] of [[1, 1, 2.4], [2.02, 0.55, 1.6], [2.74, 0.32, 1.1], [3.76, 0.18, 0.7], [5.4, 0.08, 0.4]]) {
    tone(base * mult, dur, 'sine', gain * amp, null, delay);
  }
}

function startDrone() {
  const notes = [110, 130.81, 98, 146.83, 87.31, 110];
  let step = 0;
  const tick = () => {
    if (!muted && ctx) bell(notes[step % notes.length] * 2, 0.045);
    step++;
    droneTimer = setTimeout(tick, 3400 + Math.random() * 1800);
  };
  droneTimer = setTimeout(tick, 600);
}

export const sfx = {
  card: () => { noise(0.09, 0.12, 2600); tone(660, 0.08, 'triangle', 0.05, 880); },
  draw: () => noise(0.06, 0.07, 3200),
  hit: () => { noise(0.14, 0.22, 700); tone(160, 0.16, 'square', 0.1, 70); },
  bigHit: () => { noise(0.3, 0.3, 420); tone(90, 0.4, 'sawtooth', 0.14, 45); bell(196, 0.16); },
  block: () => { tone(520, 0.14, 'triangle', 0.12, 390); noise(0.08, 0.08, 1800); },
  hurt: () => { tone(220, 0.22, 'sawtooth', 0.12, 110); noise(0.16, 0.14, 900); },
  poison: () => tone(880, 0.3, 'sine', 0.08, 440),
  buff: () => { tone(523, 0.16, 'triangle', 0.1); tone(784, 0.22, 'triangle', 0.1, null, 0.09); },
  debuff: () => { tone(392, 0.2, 'triangle', 0.1, 262); },
  death: () => { bell(147, 0.2); noise(0.5, 0.16, 500); },
  gold: () => { tone(1568, 0.1, 'sine', 0.09); tone(2093, 0.16, 'sine', 0.08, null, 0.07); },
  potion: () => { tone(740, 0.12, 'sine', 0.1, 1180); noise(0.12, 0.06, 2400, 0.05); },
  turn: () => bell(523, 0.1),
  victory: () => { bell(392, 0.2); bell(523, 0.2, 0.22); bell(659, 0.24, 0.44); bell(784, 0.3, 0.7); },
  defeat: () => { bell(196, 0.26); bell(147, 0.3, 0.5); },
  click: () => tone(880, 0.05, 'triangle', 0.06),
  error: () => tone(185, 0.14, 'square', 0.07),
};
