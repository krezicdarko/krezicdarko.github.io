// Mali UI alati: DOM, crtanje stavki (emoji / boja / oblik / broj / slika), maskota Panko, konfeti, povlacenje.
import { familyPhoto } from './words.js';

export function h(tag, attrs, ...kids) {
  const el = tag === 'svg' || (attrs && attrs.svg) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false || k === 'svg') continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style' && typeof v === 'object') {
        // CSS varijable (--x) ne prolaze kroz Object.assign, moraju kroz setProperty
        for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
      }
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'data') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const rnd = (a, b) => a + Math.random() * (b - a);
export const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = (arr, n) => shuffle(arr).slice(0, n);

// ---------- crtanje stavke ----------
const SHAPES = {
  circle: '<circle cx="50" cy="50" r="42"/>',
  square: '<rect x="10" y="10" width="80" height="80" rx="10"/>',
  triangle: '<path d="M50 8 L94 88 L6 88 Z" stroke-linejoin="round"/>',
  star: '<path d="M50 6 L62 36 L94 38 L69 59 L78 91 L50 73 L22 91 L31 59 L6 38 L38 36 Z" stroke-linejoin="round"/>',
  heart: '<path d="M50 88 C10 60 4 38 14 24 C26 8 44 14 50 28 C56 14 74 8 86 24 C96 38 90 60 50 88 Z"/>',
  diamond: '<path d="M50 6 L90 50 L50 94 L10 50 Z" stroke-linejoin="round"/>',
};

/**
 * Nacrtaj stavku. item: { id, emoji?, color?, shape?, count?, src? }.
 * opts.photo === false iskljucuje zamjenu obiteljskom slikom.
 */
export function art(item, size = 96, opts = {}) {
  const px = typeof size === 'number' ? `${size}px` : size;
  const src = item.src || (opts.photo === false ? null : familyPhoto(item.id));
  if (src) {
    return h('span', { class: 'art art-photo', style: { width: px, height: px } }, h('img', { src, alt: '', draggable: 'false' }));
  }
  if (item.shape) {
    return h('span', { class: 'art art-shape', style: { width: px, height: px }, html: `<svg viewBox="0 0 100 100" width="100%" height="100%" fill="${item.color || '#FF9F1C'}" stroke="rgba(43,43,82,.25)" stroke-width="4">${SHAPES[item.shape] || SHAPES.circle}</svg>` });
  }
  if (item.color) {
    return h('span', { class: 'art art-color', style: { width: px, height: px }, html: `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="M50 6 C72 4 94 22 92 48 C96 72 76 96 50 93 C26 97 4 76 8 50 C4 26 26 4 50 6 Z" fill="${item.color}" stroke="rgba(43,43,82,.22)" stroke-width="4"/><ellipse cx="36" cy="30" rx="13" ry="8" fill="rgba(255,255,255,.45)" transform="rotate(-25 36 30)"/></svg>` });
  }
  if (item.count) {
    return h('span', { class: 'art art-num', style: { width: px, height: px, fontSize: `calc(${px} * 0.78)` } }, String(item.count));
  }
  return h('span', { class: 'art art-emoji', style: { width: px, height: px, fontSize: `calc(${px} * 0.82)` } }, item.emoji || '❓');
}

// ---------- maskota Panko ----------
/** mood: 'happy' | 'wow' | 'sleep' | 'cheer' */
export function panko(mood = 'happy', size = 120) {
  const eyes = mood === 'sleep'
    ? '<path d="M30 50 q7 5 14 0 M56 50 q7 5 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : `<circle cx="37" cy="49" r="5.5" fill="#fff"/><circle cx="63" cy="49" r="5.5" fill="#fff"/><circle cx="38" cy="${mood === 'wow' ? 48 : 50}" r="2.8" fill="#222"/><circle cx="62" cy="${mood === 'wow' ? 48 : 50}" r="2.8" fill="#222"/>`;
  const mouth = mood === 'wow'
    ? '<ellipse cx="50" cy="70" rx="5" ry="6" fill="#7a2e3a"/>'
    : mood === 'sleep'
      ? '<path d="M45 69 q5 3 10 0" stroke="#2b2b52" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      : '<path d="M41 67 q9 11 18 0 z" fill="#7a2e3a"/><path d="M45 71 q5 4 10 0" fill="#ff8fa3"/>';
  const arms = mood === 'cheer'
    ? '<ellipse cx="14" cy="60" rx="9" ry="13" fill="#2b2b3a" transform="rotate(35 14 60)"/><ellipse cx="86" cy="60" rx="9" ry="13" fill="#2b2b3a" transform="rotate(-35 86 60)"/>'
    : '';
  const svg = `<svg viewBox="0 0 100 100" width="100%" height="100%">
    ${arms}
    <circle cx="22" cy="24" r="14" fill="#2b2b3a"/><circle cx="78" cy="24" r="14" fill="#2b2b3a"/>
    <circle cx="22" cy="25" r="6" fill="#ff9fb5"/><circle cx="78" cy="25" r="6" fill="#ff9fb5"/>
    <ellipse cx="50" cy="55" rx="40" ry="37" fill="#fff" stroke="#2b2b3a" stroke-width="2.5"/>
    <ellipse cx="36" cy="49" rx="11" ry="13" fill="#2b2b3a" transform="rotate(18 36 49)"/>
    <ellipse cx="64" cy="49" rx="11" ry="13" fill="#2b2b3a" transform="rotate(-18 64 49)"/>
    ${eyes}
    <ellipse cx="50" cy="62" rx="5" ry="3.6" fill="#2b2b3a"/>
    ${mouth}
    <circle cx="24" cy="66" r="6" fill="#ffb3c6" opacity=".75"/><circle cx="76" cy="66" r="6" fill="#ffb3c6" opacity=".75"/>
  </svg>`;
  return h('span', { class: `panko panko-${mood}`, style: { width: `${size}px`, height: `${size}px` }, html: svg });
}

// ---------- konfeti ----------
const CONFETTI = ['#FF6FB5', '#FFD60A', '#34C759', '#1E7BFF', '#FF9500', '#AF52DE'];
export function confetti(host = document.body, n = 60) {
  const layer = h('div', { class: 'confetti' });
  for (let i = 0; i < n; i++) {
    layer.append(h('i', { style: {
      left: `${rnd(0, 100)}%`, background: pick(CONFETTI), width: `${rnd(8, 16)}px`, height: `${rnd(10, 22)}px`,
      animationDuration: `${rnd(1.6, 3.2)}s`, animationDelay: `${rnd(0, 0.6)}s`, borderRadius: Math.random() < 0.3 ? '50%' : '3px',
      '--drift': `${rnd(-120, 120)}px`, '--spin': `${rnd(360, 1080)}deg`,
    } }));
  }
  host.append(layer);
  setTimeout(() => layer.remove(), 4200);
}

/** Iskrica/zvjezdice na mjestu dodira (x, y u px prozora). */
export function sparkle(x, y, emoji = '✨') {
  for (let i = 0; i < 6; i++) {
    const s = h('span', { class: 'sparkle', style: { left: `${x}px`, top: `${y}px`, '--dx': `${rnd(-70, 70)}px`, '--dy': `${rnd(-90, 20)}px` } }, emoji);
    document.body.append(s);
    setTimeout(() => s.remove(), 800);
  }
}

// ---------- povlacenje prstom ----------
/**
 * Ucini element povlacivim. Element se pomice CSS transformom.
 * handlers: start(e), move(e, dx, dy), end(e, dropTarget) -> ako vrati true element ostaje, inace se vraca.
 * dropTarget = element ispod prsta (elementFromPoint), bez samog povucenog elementa.
 * Vraca funkciju za gasenje.
 */
export function draggable(el, handlers = {}) {
  let sx = 0; let sy = 0; let active = false; let id = null;
  el.style.touchAction = 'none';
  const down = (e) => {
    if (active || el.classList.contains('locked')) return;
    active = true; id = e.pointerId; sx = e.clientX; sy = e.clientY;
    try { el.setPointerCapture(id); } catch { /* nista */ }
    el.classList.add('dragging');
    handlers.start && handlers.start(e);
  };
  const move = (e) => {
    if (!active || e.pointerId !== id) return;
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    el.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
    handlers.move && handlers.move(e, dx, dy);
  };
  const up = (e) => {
    if (!active || e.pointerId !== id) return;
    active = false;
    el.classList.remove('dragging');
    el.style.pointerEvents = 'none';
    const target = document.elementFromPoint(e.clientX, e.clientY);
    el.style.pointerEvents = '';
    const keep = handlers.end ? handlers.end(e, target) : false;
    if (!keep) {
      el.style.transition = 'transform .25s cubic-bezier(.3,1.4,.5,1)';
      el.style.transform = '';
      setTimeout(() => { el.style.transition = ''; }, 260);
    }
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}

/** Gumb koji radi na dug pritisak (roditeljski kutak). */
export function holdButton(el, ms, fn) {
  let t = null;
  const start = () => { el.classList.add('holding'); t = setTimeout(() => { el.classList.remove('holding'); fn(); }, ms); };
  const stop = () => { el.classList.remove('holding'); clearTimeout(t); };
  el.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, stop));
  el.style.setProperty('--hold', `${ms}ms`);
}
