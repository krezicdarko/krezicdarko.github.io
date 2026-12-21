// Stanje i napredak: sve ostaje na uredjaju (localStorage). Dva djeteta, odvojen napredak.
const KEY = 'mi2-state';
const PHOTO_KEY = 'mi2-photos';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function child(id, name, kind) {
  return { id, name, kind, lang: 'hr', stars: 0, stickers: [], words: {}, games: {}, lessons: {}, days: {} };
}

function fresh() {
  return {
    v: 1,
    active: 'izi',
    guideSeen: false,
    settings: { music: true, sfx: true, rate: 1 },
    children: { izi: child('izi', 'Izi', 'learner'), niko: child('niko', 'Niko', 'toddler') },
  };
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || raw.v !== 1) return fresh();
    const base = fresh();
    const out = { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) }, children: {} };
    for (const id of ['izi', 'niko']) out.children[id] = { ...base.children[id], ...((raw.children || {})[id] || {}) };
    return out;
  } catch {
    return fresh();
  }
}

export const state = load();
const listeners = new Set();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* pun spremnik */ }
  listeners.forEach((fn) => fn(state));
}
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const me = () => state.children[state.active];
export function setActive(id) { state.active = id; save(); }
export function setLang(lang) { me().lang = lang; save(); }

/** Zabiljezi tocan/netocan odgovor za rijec. */
export function mark(id, ok) {
  const w = me().words[id] || (me().words[id] = { ok: 0, bad: 0 });
  if (ok) w.ok++; else w.bad++;
  w.t = Date.now();
}

/** 0 = nije pocelo, 1 = uci, 2 = zna. */
export function wordLevel(c, id) {
  const w = c.words[id];
  if (!w || w.ok + w.bad === 0) return 0;
  return w.ok >= 3 && w.ok >= w.bad * 2 ? 2 : 1;
}

export function gameInfo(id) {
  return me().games[id] || (me().games[id] = { plays: 0, level: 1, streak: 0 });
}

/**
 * Kraj igre: upisi zvjezdice, digni/spusti tezinu, dodaj naljepnicu.
 * Vraca { stars, total, sticker, levelUp }.
 */
export function finishGame(id, stars, stickerPool) {
  const c = me();
  const g = gameInfo(id);
  g.plays++;
  let levelUp = false;
  if (stars >= 3) {
    g.streak = (g.streak || 0) + 1;
    if (g.streak >= 2 && g.level < 3) { g.level++; g.streak = 0; levelUp = true; }
  } else {
    g.streak = 0;
    if (stars <= 1 && g.level > 1) g.level--;
  }
  const before = c.stars;
  c.stars += stars;
  c.days[today()] = (c.days[today()] || 0) + 1;
  let sticker = null;
  // nova naljepnica na svake 4 zvjezdice
  if (Math.floor(c.stars / 4) > Math.floor(before / 4)) {
    const left = stickerPool.filter((s) => !c.stickers.includes(s));
    if (left.length) {
      sticker = left[Math.floor(Math.random() * left.length)];
      c.stickers.push(sticker);
    }
  }
  save();
  return { stars, total: c.stars, sticker, levelUp };
}

export function lessonStars(key) { return me().lessons[key] || 0; }
export function setLessonStars(key, n) {
  if (n > (me().lessons[key] || 0)) me().lessons[key] = n;
  save();
}

export function streakDays(c) {
  let n = 0;
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (c.days[k]) n++; else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function resetChild(id) {
  const c = state.children[id];
  state.children[id] = child(id, c.name, c.kind);
  save();
}

// ---------- obiteljske slike ----------
// people: { izi, niko, mom, dad, grandma, grandpa } -> src ; extra: [src]
// Izvor 1: photos/manifest.json uz aplikaciju. Izvor 2: slike dodane na uredjaju (roditeljski kutak).
export const photos = { people: {}, extra: [] };
export const PEOPLE = ['izi', 'niko', 'mom', 'dad', 'grandma', 'grandpa'];

function loadLocalPhotos() {
  try { return JSON.parse(localStorage.getItem(PHOTO_KEY) || 'null') || { people: {}, extra: [] }; } catch { return { people: {}, extra: [] }; }
}

export async function initPhotos() {
  photos.people = {};
  photos.extra = [];
  try {
    const r = await fetch('photos/manifest.json', { cache: 'no-cache' });
    if (r.ok) {
      const m = await r.json();
      for (const [k, v] of Object.entries(m.people || {})) if (v) photos.people[k] = `photos/${v}`;
      for (const v of m.extra || []) photos.extra.push(`photos/${v}`);
    }
  } catch { /* nema paketa slika */ }
  const loc = loadLocalPhotos();
  Object.assign(photos.people, loc.people || {});
  photos.extra.push(...(loc.extra || []));
}

/** Smanji sliku na kvadrat (izrez po sredini) i spremi na uredjaj. */
export function fileToSquare(file, size = 480) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('slika')); };
    img.src = url;
  });
}

export function setLocalPhoto(personOrNull, dataUrl) {
  const loc = loadLocalPhotos();
  if (personOrNull) {
    if (dataUrl) loc.people[personOrNull] = dataUrl; else delete loc.people[personOrNull];
  } else if (dataUrl) {
    loc.extra.push(dataUrl);
  }
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(loc)); } catch { return false; }
  return true;
}
export function removeLocalExtra(i) {
  const loc = loadLocalPhotos();
  loc.extra.splice(i, 1);
  localStorage.setItem(PHOTO_KEY, JSON.stringify(loc));
}
export const localPhotos = loadLocalPhotos;
