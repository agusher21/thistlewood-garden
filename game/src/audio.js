// Sound, made from oscillators: a wet pour, a plant thump, a bright pick, coins and the
// soft two-note chime that closes a day. Nothing loads from disk or the network.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, duration, type = 'sine', gain = 0.06, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
  amp.gain.setValueAtTime(0.0001, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration + 0.02);
}

function noise(duration, gain = 0.05, filterHz = 1200) {
  const ac = audio();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterHz;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() {
    noise(0.12, 0.05, 700);
    tone(220, 0.1, 'sine', 0.05, 180);
  },
  water() {
    noise(0.35, 0.045, 2400);
    tone(660, 0.18, 'sine', 0.03, 880);
  },
  pick() {
    tone(520, 0.1, 'triangle', 0.05);
    setTimeout(() => tone(780, 0.14, 'triangle', 0.05), 70);
  },
  coin() {
    tone(880, 0.08, 'square', 0.035);
    setTimeout(() => tone(1180, 0.12, 'square', 0.03), 60);
  },
  deny() {
    tone(180, 0.12, 'sawtooth', 0.03, 130);
  },
  day() {
    tone(392, 0.3, 'sine', 0.05);
    setTimeout(() => tone(523, 0.4, 'sine', 0.045), 220);
  },
  step() {
    noise(0.05, 0.012, 400);
  },
};
