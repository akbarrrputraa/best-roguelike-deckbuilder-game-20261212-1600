// Tiny synthesized sound: no audio files, just WebAudio oscillators shaped
// into card snaps, harpoon thunks, splashes and a low sea-hum. Starts only
// after the player's first click, as browsers require.

let ctx = null;
let muted = false;
let humNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted) stopHum();
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.1, delay = 0, lowpass = 900 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(660, 0.07, { type: 'triangle', gain: 0.06 }),
  card: () => { noiseBurst(0.09, { gain: 0.07, lowpass: 2400 }); tone(520, 0.08, { type: 'triangle', gain: 0.05, slideTo: 780 }); },
  hit: () => { noiseBurst(0.16, { gain: 0.16, lowpass: 700 }); tone(150, 0.18, { type: 'square', gain: 0.07, slideTo: 60 }); },
  block: () => tone(300, 0.14, { type: 'triangle', gain: 0.1, slideTo: 210 }),
  hurt: () => tone(220, 0.24, { type: 'sawtooth', gain: 0.08, slideTo: 110 }),
  poison: () => tone(880, 0.2, { type: 'sine', gain: 0.06, slideTo: 440 }),
  heal: () => { tone(523, 0.22, { gain: 0.07 }); tone(784, 0.3, { gain: 0.07, delay: 0.1 }); },
  gold: () => { tone(1320, 0.1, { type: 'triangle', gain: 0.06 }); tone(1760, 0.16, { type: 'triangle', gain: 0.06, delay: 0.07 }); },
  power: () => { tone(392, 0.3, { gain: 0.08 }); tone(587, 0.34, { gain: 0.08, delay: 0.09 }); tone(880, 0.4, { gain: 0.07, delay: 0.18 }); },
  death: () => tone(330, 0.55, { type: 'triangle', gain: 0.1, slideTo: 55 }),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, { type: 'triangle', gain: 0.09, delay: i * 0.13 })),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.09, delay: i * 0.17 })),
};

export function startHum() {
  if (muted || humNodes) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = 58;
  amp.gain.value = 0.018;
  lfo.frequency.value = 0.09;
  lfoGain.gain.value = 0.01;
  lfo.connect(lfoGain).connect(amp.gain);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  lfo.start();
  humNodes = { osc, lfo, amp };
}

function stopHum() {
  if (!humNodes) return;
  try { humNodes.osc.stop(); humNodes.lfo.stop(); } catch { /* already stopped */ }
  humNodes = null;
}
