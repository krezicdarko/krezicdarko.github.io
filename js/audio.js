// Zvuk: snimljeni glas (audio/*.mp3), rezervni glas uredjaja, efekti i glazba (WebAudio).
import { AUD } from './data.gen.js';

let ac = null;
let master = null;
let musicGain = null;
let sfxOn = true;
let musicOn = true;
let rate = 1;
let voiceToken = 0;

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
    musicGain = ac.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(master);
  }
  return ac;
}

/** Mora se pozvati iz dodira (iOS inace ostaje nijem). */
export function unlock() {
  const a = ctx();
  if (a && a.state === 'suspended') a.resume();
  keepAwake();
  if (musicOn) startMusic();
}

// iPhone s ukljucenim tihim nacinom inace utisa WebAudio: tiha petlja u <audio> drzi zvuk ukljucenim.
let silentEl = null;
function keepAwake() {
  if (silentEl) return;
  try {
    const n = 4000; const buf = new ArrayBuffer(44 + n); const v = new DataView(buf);
    const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    silentEl = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    silentEl.loop = true; silentEl.volume = 0.01;
    silentEl.setAttribute('playsinline', '');
    const p = silentEl.play(); if (p && p.catch) p.catch(() => { silentEl = null; });
  } catch { silentEl = null; }
}

export function configure(opts) {
  if ('sfx' in opts) sfxOn = !!opts.sfx;
  if ('rate' in opts) rate = opts.rate || 1;
  if ('music' in opts) {
    musicOn = !!opts.music;
    if (musicOn) startMusic(); else stopMusic();
  }
}

// ---------- efekti ----------
function tone(freq, t0, dur, { type = 'sine', vol = 0.25, to = null, dest = null } = {}) {
  const a = ctx();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(dest || master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(t0, dur, { vol = 0.2, freq = 1200, q = 1, type = 'bandpass' } = {}) {
  const a = ctx();
  if (!a) return;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
}

const now = () => (ctx() ? ac.currentTime : 0);
const play = (fn) => { if (sfxOn && ctx()) fn(now()); };

export const sfx = {
  tap: () => play((t) => tone(520, t, 0.07, { type: 'triangle', vol: 0.12, to: 700 })),
  pop: () => play((t) => { tone(420, t, 0.09, { type: 'sine', vol: 0.3, to: 90 }); noise(t, 0.05, { vol: 0.18, freq: 2400 }); }),
  ok: () => play((t) => { tone(660, t, 0.12, { type: 'triangle', vol: 0.22 }); tone(990, t + 0.1, 0.2, { type: 'triangle', vol: 0.22 }); }),
  bad: () => play((t) => tone(220, t, 0.22, { type: 'sine', vol: 0.2, to: 150 })),
  whoosh: () => play((t) => noise(t, 0.25, { vol: 0.12, freq: 900, q: 0.6 })),
  flip: () => play((t) => noise(t, 0.06, { vol: 0.14, freq: 3200, q: 2 })),
  coin: () => play((t) => { tone(988, t, 0.08, { type: 'square', vol: 0.1 }); tone(1319, t + 0.07, 0.25, { type: 'square', vol: 0.1 }); }),
  drop: () => play((t) => tone(300, t, 0.12, { type: 'sine', vol: 0.22, to: 520 })),
  win: () => play((t) => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.11, 0.28, { type: 'triangle', vol: 0.22 }));
    tone(1568, t + 0.6, 0.5, { type: 'sine', vol: 0.16 });
  }),
  star: () => play((t) => { tone(1175, t, 0.1, { type: 'sine', vol: 0.18 }); tone(1760, t + 0.08, 0.3, { type: 'sine', vol: 0.16 }); }),
  /** Nota ksilofona; n = 0..n na pentatonskoj ljestvici. */
  note: (n, len = 0.6) => play((t) => {
    const f = NOTE(n);
    tone(f, t, len, { type: 'sine', vol: 0.3 });
    tone(f * 4, t, 0.12, { type: 'sine', vol: 0.06 });
  }),
  /** Slobodna frekvencija (Hz). */
  freq: (f, len = 0.5, type = 'sine') => play((t) => tone(f, t, len, { type, vol: 0.28 })),
  drum: (kind = 'kick') => play((t) => {
    if (kind === 'kick') tone(150, t, 0.28, { type: 'sine', vol: 0.6, to: 45 });
    else if (kind === 'snare') { noise(t, 0.18, { vol: 0.35, freq: 1800, q: 0.7 }); tone(190, t, 0.1, { type: 'triangle', vol: 0.2 }); }
    else if (kind === 'hat') noise(t, 0.06, { vol: 0.2, freq: 7000, q: 1, type: 'highpass' });
    else if (kind === 'tom') tone(220, t, 0.25, { type: 'sine', vol: 0.45, to: 110 });
    else if (kind === 'bell') { tone(1320, t, 0.7, { type: 'sine', vol: 0.2 }); tone(1980, t, 0.4, { type: 'sine', vol: 0.08 }); }
    else noise(t, 0.3, { vol: 0.18, freq: 5000, q: 0.5, type: 'highpass' });
  }),
};

const SCALE = [0, 2, 4, 7, 9];
function NOTE(n) {
  const oct = Math.floor(n / SCALE.length);
  const semi = SCALE[((n % SCALE.length) + SCALE.length) % SCALE.length] + 12 * oct;
  return 261.63 * Math.pow(2, semi / 12);
}

// ---------- glazba u pozadini (tiha, generirana) ----------
let musicTimer = null;
let musicStep = 0;
const MELODY = [0, 2, 4, 2, 3, 4, 5, 4, 2, 3, 1, 2, 0, 2, 1, -1];
const BASS = [-5, -5, -3, -3, -4, -4, -5, -5];

function startMusic() {
  const a = ctx();
  if (!a || musicTimer || a.state !== 'running') {
    if (a && !musicTimer && a.state !== 'running') a.resume().then(() => { if (musicOn) startMusic(); }).catch(() => {});
    return;
  }
  musicGain.gain.cancelScheduledValues(a.currentTime);
  musicGain.gain.linearRampToValueAtTime(0.16, a.currentTime + 1.5);
  const beat = 0.42;
  let next = a.currentTime + 0.1;
  const tick = () => {
    while (next < a.currentTime + 0.6) {
      const i = musicStep % MELODY.length;
      if (MELODY[i] > -1 && (musicStep % 2 === 0 || Math.random() < 0.55)) {
        tone(NOTE(MELODY[i] + 5), next, beat * 1.6, { type: 'sine', vol: 0.2, dest: musicGain });
      }
      if (musicStep % 2 === 0) {
        tone(NOTE(BASS[(musicStep / 2) % BASS.length] + 5) / 2, next, beat * 2, { type: 'triangle', vol: 0.14, dest: musicGain });
      }
      musicStep++;
      next += beat;
    }
  };
  tick();
  musicTimer = setInterval(tick, 200);
}

function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (ac) musicGain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.3);
}

/** Stisaj glazbu dok traje glas. */
function duck(on) {
  if (!ac || !musicTimer) return;
  musicGain.gain.cancelScheduledValues(ac.currentTime);
  musicGain.gain.linearRampToValueAtTime(on ? 0.04 : 0.16, ac.currentTime + 0.25);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopMusic(); stopVoice(); } else if (musicOn && ac) startMusic();
});

// ---------- glas ----------
const SPEECH = { hr: 'hr-HR', en: 'en-GB', de: 'de-DE' };

export function hasRecording(lang, text) {
  return !!AUD[`${lang}|${text}`];
}

let voiceSrc = null;
const buffers = new Map();

export function stopVoice() {
  voiceToken++;
  if (voiceSrc) { try { voiceSrc.onended = null; voiceSrc.stop(); } catch { /* nista */ } voiceSrc = null; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  duck(false);
}

/** Ucitaj i dekodiraj snimku (kroz WebAudio: radi offline i na iOS-u bez novog dodira). */
function loadBuffer(file) {
  if (buffers.has(file)) return buffers.get(file);
  const p = fetch(`audio/${file}.mp3`)
    .then((r) => { if (!r.ok) throw new Error('audio'); return r.arrayBuffer(); })
    .then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)));
  buffers.set(file, p);
  p.catch(() => buffers.delete(file));
  if (buffers.size > 220) buffers.delete(buffers.keys().next().value);
  return p;
}

/** Unaprijed ucitaj snimke (npr. pitanja sljedece runde) da glas krene bez kasnjenja. */
export function preload(lang, texts) {
  if (!ctx()) return;
  for (const t of texts) { const f = AUD[`${lang}|${t}`]; if (f) loadBuffer(f).catch(() => {}); }
}

/** Izgovori tekst; vraca Promise koji se rijesi kad glas zavrsi (ili bude prekinut). */
export function say(lang, text, { slow = false } = {}) {
  if (!text) return Promise.resolve();
  stopVoice();
  const token = voiceToken;
  const file = AUD[`${lang}|${text}`];
  const a = ctx();
  duck(true);
  const done = () => { if (token === voiceToken) duck(false); };
  if (file && a) {
    return loadBuffer(file).then((buf) => new Promise((res) => {
      if (token !== voiceToken) return res();
      const src = a.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = (slow ? 0.82 : 1) * rate;
      const g = a.createGain();
      g.gain.value = 1.25;
      src.connect(g); g.connect(master);
      voiceSrc = src;
      const end = () => { if (voiceSrc === src) voiceSrc = null; done(); res(); };
      src.onended = end;
      src.start();
      setTimeout(end, (buf.duration / src.playbackRate.value) * 1000 + 400);
    }), () => (token === voiceToken ? speak(lang, text, slow).then(done) : undefined));
  }
  return speak(lang, text, slow).then(done);
}

function speak(lang, text, slow) {
  return new Promise((res) => {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return res();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH[lang] || 'hr-HR';
    const v = synth.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(u.lang.slice(0, 2).toLowerCase()));
    if (v) u.voice = v;
    u.rate = (slow ? 0.75 : 0.95) * rate;
    u.pitch = 1.15;
    let finished = false;
    const end = () => { if (!finished) { finished = true; res(); } };
    u.onend = end;
    u.onerror = end;
    setTimeout(end, 5000);
    synth.speak(u);
  });
}
