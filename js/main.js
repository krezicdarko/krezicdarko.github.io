// Mala igraonica 2 — ljuska aplikacije: ekrani, pokretanje igara, nagrade, roditeljski kutak.
import * as audio from './audio.js';
import { sfx } from './audio.js';
import * as store from './store.js';
import { state, me, save } from './store.js';
import { h, art, panko, confetti, pick, shuffle, wait, holdButton, sparkle } from './ui.js';
import * as W from './words.js';
import { GAMES } from './games/index.js';
import { openParents } from './parents.js';

const app = document.getElementById('app');
const TXT = {
  hr: { learn: 'Učimo', play: 'Igramo', mix: 'Miks', album: 'Naljepnice', again: 'Opet', level: 'Teže!' },
  en: { learn: 'Learn', play: 'Play', mix: 'Mix', album: 'Stickers', again: 'Again', level: 'Harder!' },
  de: { learn: 'Lernen', play: 'Spielen', mix: 'Mix', album: 'Aufkleber', again: 'Nochmal', level: 'Schwerer!' },
};
const t = (k) => (TXT[me().lang] || TXT.hr)[k];

/** Naljepnice = rijeci sa slikom; dodir na naljepnicu izgovori rijec. */
const STICKERS = ['dog', 'cat', 'lion', 'rabbit', 'elephant', 'monkey', 'bear', 'panda', 'unicorn', 'frog', 'duck', 'horse', 'fish', 'butterfly', 'ladybird', 'bird',
  'apple', 'banana', 'strawberry', 'watermelon', 'cherries', 'icecream', 'cake', 'cookie', 'pizza', 'car', 'bus', 'train', 'plane', 'rocket', 'helicopter', 'tractor', 'boat',
  'teddy', 'ball', 'robot', 'kite', 'drum', 'bubbles', 'sun', 'rainbow', 'moon', 'flower', 'tree', 'castle', 'carousel', 'star', 'heart'];

let cleanup = null;
function show(node, cls = '') {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  audio.stopVoice();
  app.className = `app ${cls}`;
  app.replaceChildren(node);
}

const say = (text, opts) => audio.say(me().lang, text, opts);
const phrase = (key) => {
  const p = (W.PHRASES[me().lang] || W.PHRASES.hr)[key];
  return say(Array.isArray(p) ? pick(p) : p);
};

function btn(cls, content, onTap, label) {
  return h('button', { class: `btn ${cls}`, type: 'button', 'aria-label': label, onclick: (e) => { audio.unlock(); sfx.tap(); onTap(e); } }, content);
}

function avatar(id, size) {
  const src = store.photos.people[id];
  if (src) return h('span', { class: 'avatar', style: { width: `${size}px`, height: `${size}px` } }, h('img', { src, alt: '' }));
  return h('span', { class: 'avatar avatar-emoji', style: { width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.7}px` } }, id === 'izi' ? '👧' : '👦');
}

function lockBtn() {
  const b = h('button', { class: 'btn round lock', type: 'button', 'aria-label': 'Za roditelje, drži 3 sekunde' }, '🔒');
  holdButton(b, 2500, () => openParents({ onClose: () => (state.guideSeen ? profiles() : guide()) }));
  return b;
}

// ---------- uvod za roditelje ----------
function guide() {
  const rows = [
    ['👆', 'Dodir na sliku djeteta uključuje zvuk. Bez tog dodira tablet pusti igru nijemo.'],
    ['👧', 'Izi i Niko imaju odvojen napredak i igre po svojoj mjeri.'],
    ['🔒', 'Lokot držite 3 sekunde: napredak, zvuk, glazba i obiteljske slike.'],
    ['📲', 'Na početni zaslon: Podijeli, pa Dodaj na početni zaslon. Android: izbornik, pa Instaliraj.'],
  ];
  show(h('div', { class: 'screen guide' },
    h('h1', null, 'Za roditelje'),
    rows.map(([e, s]) => h('div', { class: 'card row' }, h('span', { class: 'big' }, e), h('p', null, s))),
    btn('wide go', 'Razumijem', () => { state.guideSeen = true; save(); profiles(); })));
}

// ---------- odabir djeteta ----------
function profiles() {
  const tile = (id) => {
    const c = state.children[id];
    return btn(`profile p-${id}`, [avatar(id, 150), h('b', null, c.name), h('span', { class: 'pstars' }, `⭐ ${c.stars}`)], () => {
      store.setActive(id);
      audio.configure(state.settings);
      audio.unlock();
      home(true);
    }, c.name);
  };
  show(h('div', { class: 'screen profiles' },
    h('div', { class: 'topbar' }, h('span', { class: 'grow' }), lockBtn()),
    h('div', { class: 'hero' }, panko('happy', 110), h('h1', null, 'Mala igraonica')),
    h('div', { class: 'profile-row' }, tile('izi'), tile('niko'))));
}

// ---------- pocetna ----------
function topbar({ back, title, right }) {
  return h('div', { class: 'topbar' },
    back ? btn('round', '⬅️', back, 'Nazad') : null,
    title ? h('div', { class: 'title' }, title) : h('span', { class: 'grow' }),
    title ? h('span', { class: 'grow' }) : null,
    right || null);
}

function starChip() {
  return h('span', { class: 'chip' }, '⭐ ', h('b', null, String(me().stars)));
}

function home(greet = false) {
  if (me().kind === 'toddler') return toddlerHome(greet);
  const c = me();
  const langs = Object.keys(W.LANGS).map((l) => btn(`lang ${c.lang === l ? 'on' : ''}`, [h('span', null, W.LANGS[l].flag), h('small', null, W.LANGS[l].name)], () => {
    store.setLang(l); home(); phrase('hello');
  }, W.LANGS[l].name));
  show(h('div', { class: 'screen home' },
    h('div', { class: 'topbar' },
      btn('round ghost', avatar(c.id, 54), profiles, 'Promijeni dijete'),
      h('span', { class: 'grow' }), starChip(), lockBtn()),
    h('div', { class: 'langs' }, langs),
    h('div', { class: 'home-tiles' },
      btn('tile t-learn', [h('span', { class: 'ico' }, '📚'), h('b', null, t('learn'))], () => { phrase('learn'); learnMenu(); }),
      btn('tile t-play', [h('span', { class: 'ico' }, '🎮'), h('b', null, t('play'))], () => { phrase('play'); gamesMenu(); }),
      btn('tile t-mix', [h('span', { class: 'ico' }, '🎲'), h('b', null, t('mix'))], () => runMix()),
      btn('tile t-album', [h('span', { class: 'ico' }, '📒'), h('b', null, `${c.stickers.length} / ${STICKERS.length}`)], album)),
    h('div', { class: 'home-panko' }, panko('happy', 96))));
  if (greet) phrase('hello');
}

function toddlerHome(greet) {
  const list = GAMES.filter((g) => g.kinds.includes('toddler'));
  show(h('div', { class: 'screen home toddler' },
    h('div', { class: 'topbar' }, btn('round ghost', avatar(me().id, 54), profiles, 'Promijeni dijete'), h('span', { class: 'grow' }), lockBtn()),
    h('div', { class: 'game-grid big' }, list.map((g) => gameTile(g, () => runGame(g, { back: () => home() }))))));
  if (greet) phrase('hello');
}

function gameTile(g, onTap) {
  const lvl = me().games[g.id]?.level || 1;
  return btn('tile game-tile', [
    h('span', { class: 'ico' }, g.icon),
    h('b', null, g.name[me().lang] || g.name.hr),
    me().kind === 'learner' && !g.free ? h('span', { class: 'lvl' }, '●'.repeat(lvl) + '○'.repeat(3 - lvl)) : null,
  ], onTap, g.name.hr);
}

function gamesMenu() {
  const list = GAMES.filter((g) => g.kinds.includes('learner') && !g.hidden);
  const tiles = list.map((g) => {
    const el = gameTile(g, () => runGame(g, { back: gamesMenu }));
    el.style.setProperty('--tile', g.color || '#FFE3B3');
    return el;
  });
  show(h('div', { class: 'screen' },
    topbar({ back: () => home(), title: t('play'), right: starChip() }),
    h('div', { class: 'game-grid' }, tiles)));
}

function runMix() {
  const list = shuffle(GAMES.filter((g) => g.kinds.includes('learner') && !g.free && !g.hidden));
  let i = 0;
  const next = () => { const g = list[i++ % list.length]; runGame(g, { back: () => home(), next }); };
  next();
}

// ---------- ucenje ----------
function learnMenu() {
  const c = me();
  const tiles = W.cats.map((k) => {
    const stars = c.lessons[k.id] || 0;
    const el = btn('tile cat-tile', [
      h('span', { class: 'ico' }, k.icon),
      h('b', null, W.catName(k.id, c.lang)),
      h('span', { class: 'lvl stars3' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
    ], () => {
      say(W.catName(k.id, c.lang));
      const lesson = GAMES.find((g) => g.id === 'lesson');
      runGame(lesson, { back: learnMenu, params: { cat: k.id } });
    });
    el.style.setProperty('--tile', k.bg);
    return el;
  });
  show(h('div', { class: 'screen' },
    topbar({ back: () => home(), title: t('learn'), right: starChip() }),
    h('div', { class: 'game-grid' }, tiles)));
}

// ---------- pokretanje igre ----------
function loadCss(g) {
  if (!g.css || document.getElementById(`css-${g.id}`)) return;
  document.head.append(h('style', { id: `css-${g.id}` }, g.css));
}

export function runGame(g, { back, next, params } = {}) {
  loadCss(g);
  const c = me();
  const lang = c.lang;
  const info = store.gameInfo(g.id);
  let alive = true;
  let mistakes = 0;
  const timers = new Set();
  let gameCleanup = null;
  let repeatFn = null;

  const bar = h('div', { class: 'pbar' }, h('i'));
  if (g.free) bar.style.visibility = 'hidden';
  const repeatBtn = btn('round', '🔊', () => repeatFn && repeatFn(), 'Ponovi');
  repeatBtn.style.visibility = 'hidden';
  const stage = h('div', { class: `stage g-${g.id}` });
  const screen = h('div', { class: 'screen game' },
    h('div', { class: 'topbar' }, btn('round', '⬅️', () => back && back(), 'Nazad'), bar, repeatBtn),
    stage);

  const ctx = {
    lang, kind: c.kind, level: info.level, child: c, params: params || {}, stage,
    alive: () => alive,
    stopVoice: () => audio.stopVoice(),
    label: (id) => W.label(id, lang),
    item: W.item,
    say: (text, opts) => (alive ? say(text, opts) : Promise.resolve()),
    sayWord: (id, opts) => (alive ? say(W.label(id, lang), opts) : Promise.resolve()),
    ask: (id) => (alive ? say(W.askText(id, lang)) : Promise.resolve()),
    /** "Molim jabuku!" ako postoji snimka, inace "Gdje je jabuka?". */
    please: (id) => (alive ? say(W.hasPlease(id, lang) ? W.pleaseText(id, lang) : W.askText(id, lang)) : Promise.resolve()),
    yum: (id) => (alive ? say(W.yumText(id, lang)) : Promise.resolve()),
    sound: (id) => (alive && W.SOUNDS[id] ? say(W.SOUNDS[id][lang] || W.SOUNDS[id].hr) : Promise.resolve()),
    phrase: (key) => (alive ? phrase(key) : Promise.resolve()),
    praise: () => (alive ? phrase('praise') : Promise.resolve()),
    tryAgain: () => (alive ? phrase('tryAgain') : Promise.resolve()),
    sfx, art, h, panko, confetti, sparkle,
    /** Tocan odgovor: zvuk + zapis (id rijeci nije obavezan). */
    good(id) { sfx.ok(); if (id) store.mark(id, true); },
    /** Pogresan odgovor: zvuk + zapis. */
    miss(id) { sfx.bad(); mistakes++; if (id) store.mark(id, false); },
    progress(done, total) { bar.firstChild.style.width = `${Math.round((100 * done) / Math.max(1, total))}%`; },
    /** Gumb zvucnika u traci: ponovi pitanje. */
    onRepeat(fn) { repeatFn = fn; repeatBtn.style.visibility = fn ? 'visible' : 'hidden'; },
    after(ms, fn) { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; },
    every(ms, fn) { const id = setInterval(() => { if (alive) fn(); }, ms); timers.add(id); return id; },
    wait: (ms) => new Promise((r) => { const id = setTimeout(() => { timers.delete(id); r(); }, ms); timers.add(id); }),
    mistakes: () => mistakes,
    /** Kraj igre. stars 1..3; ako se ne navede, racuna se iz broja pogresaka. */
    finish(opts = {}) {
      if (!alive) return;
      const stars = opts.stars || (mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1);
      if (opts.lessonKey) store.setLessonStars(opts.lessonKey, stars);
      const res = store.finishGame(g.id, stars, STICKERS);
      winOverlay(screen, res, { again: () => runGame(g, { back, next, params }), back, next });
    },
  };

  show(screen, 'in-game');
  // u igri Glazba pozadinska glazba smeta: stisaj je dok igra traje
  if (g.id === 'music') audio.configure({ music: false });
  cleanup = () => {
    alive = false;
    if (g.id === 'music') audio.configure({ music: state.settings.music });
    timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    if (gameCleanup) { try { gameCleanup(); } catch (e) { console.error(e); } }
    save();
  };
  try {
    gameCleanup = g.mount(stage, ctx) || null;
  } catch (e) {
    console.error(e);
    stage.append(h('div', { class: 'card' }, 'Ups! Ova igra se nije učitala.'));
  }
}

async function winOverlay(screen, res, { again, back, next }) {
  const lang = me().lang;
  const stars = h('div', { class: 'win-stars' }, [1, 2, 3].map((i) => h('span', { class: i <= res.stars ? 'on' : '' }, '⭐')));
  const box = h('div', { class: 'win-box' },
    panko('cheer', 130), stars,
    res.levelUp ? h('div', { class: 'chip up' }, `🚀 ${t('level')}`) : null,
    res.sticker ? h('div', { class: 'win-sticker' }, art(W.item(res.sticker), 110, { photo: false })) : null,
    h('div', { class: 'win-btns' },
      btn('round xl', '🔁', again, t('again')),
      next ? btn('round xl go', '➡️', next, 'Dalje') : null,
      btn('round xl', '🏠', () => back && back(), 'Nazad')));
  const ov = h('div', { class: 'overlay win' }, box);
  screen.append(ov);
  confetti(ov);
  sfx.win();
  await wait(500);
  for (let i = 0; i < res.stars; i++) { sfx.star(); await wait(260); }
  if (res.sticker) {
    sfx.coin();
    await audio.say(lang, (W.PHRASES[lang] || W.PHRASES.hr).sticker);
    await audio.say(lang, W.label(res.sticker, lang));
  } else {
    phrase('praise');
  }
}

// ---------- album naljepnica ----------
function album() {
  const c = me();
  phrase('album');
  const cells = STICKERS.map((id) => {
    const has = c.stickers.includes(id);
    const el = h('button', { class: `sticker ${has ? 'has' : ''}`, type: 'button', onclick: (e) => {
      audio.unlock();
      if (!has) { sfx.bad(); return; }
      sfx.pop(); sparkle(e.clientX, e.clientY); el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing');
      say(W.label(id, c.lang));
    } }, art(W.item(id), 72, { photo: false }));
    return el;
  });
  show(h('div', { class: 'screen' },
    topbar({ back: () => home(), title: `${t('album')}  ${c.stickers.length} / ${STICKERS.length}`, right: starChip() }),
    h('div', { class: 'album' }, cells)));
}

// ---------- start ----------
async function boot() {
  audio.configure(state.settings);
  await store.initPhotos();
  document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  if (state.guideSeen) profiles(); else guide();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();
