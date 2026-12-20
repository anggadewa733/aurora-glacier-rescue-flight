// AURORA RESCUE sound: every noise is synthesised with WebAudio.
// No audio files, no network — engine hum, ring chime, medkit thump,
// stall warning and the landing gear rumble are all oscillators + noise.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function audioMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (engineGain) engineGain.gain.value = muted ? 0 : 0.035;
  return muted;
}

// Browsers only allow audio after a gesture; call this from key/click.
export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 72;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = muted ? 0 : 0.035;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
}

// Engine pitch follows throttle and airspeed, like a real twin prop.
export function engineSound(throttle, speedKt, flying) {
  if (!ctx || !engineOsc) return;
  const target = flying ? 52 + throttle * 58 + speedKt * 0.12 : 40;
  engineOsc.frequency.setTargetAtTime(target, ctx.currentTime, 0.08);
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur + 0.02);
}

function noiseBurst(dur, vol, lowpassHz) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lowpassHz;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

export const sfx = {
  ring(combo) { tone(660 + combo * 60, 0.22, "sine", 0.16); tone(990 + combo * 60, 0.3, "sine", 0.1); },
  miss() { tone(220, 0.25, "triangle", 0.1, 160); },
  drop() { tone(520, 0.45, "sine", 0.1, 180); },
  padHit() { tone(784, 0.18, "square", 0.07); tone(1175, 0.32, "sine", 0.14); },
  winch() { tone(440, 0.15, "sine", 0.1); setTimeout(() => tone(880, 0.3, "sine", 0.12), 130); },
  fuel() { tone(523, 0.14, "triangle", 0.12); setTimeout(() => tone(1046, 0.24, "triangle", 0.12), 110); },
  damage() { noiseBurst(0.28, 0.3, 700); tone(90, 0.3, "sawtooth", 0.14, 55); },
  stall() { tone(1180, 0.16, "square", 0.05); },
  touchdown() { noiseBurst(0.5, 0.22, 300); tone(130, 0.5, "triangle", 0.12, 70); },
  grade() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, "sine", 0.13), i * 140)); },
};
