// Uljez: nekoliko slicica iste vrste i jedna koja ne pripada. Dodirni uljeza.
import { cat, ITEMS } from '../words.js';
import { shuffle, sample, pick, clamp } from '../ui.js';

const ROUNDS = 7;

// [vecina, uljez]
const EASY = [['animals', 'vehicles'], ['vehicles', 'animals'], ['fruit', 'vehicles'], ['vehicles', 'fruit'], ['animals', 'clothes'],
  ['clothes', 'animals'], ['animals', 'home'], ['fruit', 'clothes'], ['vehicles', 'food']];
const MEDIUM = [['fruit', 'food'], ['clothes', 'toys'], ['toys', 'clothes'], ['vehicles', 'toys'], ['home', 'toys'], ['clothes', 'home'], ['animals', 'toys']];
const HARD = [['fruit', 'veg'], ['fruit', 'food'], ['clothes', 'toys'], ['toys', 'clothes'], ['vehicles', 'toys'], ['animals', 'toys'], ['home', 'clothes'], ['food', 'toys']];
// parovi boja koje se jasno razlikuju
const COLOR_PAIRS = [['red', 'blue'], ['red', 'green'], ['blue', 'yellow'], ['green', 'purple'], ['yellow', 'purple'], ['blue', 'orange'], ['pink', 'green'], ['yellow', 'blue']];
const VEG = ['broccoli', 'cucumber', 'eggplant', 'carrot'];

const pool = (catId) => {
  if (catId === 'veg') return VEG.map((id) => ITEMS[id]).filter(Boolean);
  const k = cat(catId);
  return k ? k.items.filter((i) => i.emoji) : [];
};
const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

function catRound([maj, odd], n) {
  const majors = sample(pool(maj), n - 1);
  // medo je i zivotinja i igracka: ne smije biti uljez medju zivotinjama
  const intr = pick(pool(odd).filter((i) => !(maj === 'animals' && i.id === 'teddy')));
  if (majors.length < n - 1 || !intr) return null;
  return [...majors.map((it) => ({ it, word: it.id, odd: false })), { it: intr, word: intr.id, odd: true }];
}

function colorRound(n) {
  const shape = pick(cat('shapes').items);
  const pair = shuffle(pick(COLOR_PAIRS)).map((id) => ITEMS[id]);
  const mk = (c, odd) => ({ it: { id: shape.id, shape: shape.shape, color: c.color }, word: c.id, odd });
  return [...Array.from({ length: n - 1 }, () => mk(pair[0], false)), mk(pair[1], true)];
}

function shapeRound(n) {
  let a; let b;
  do { [a, b] = sample(cat('shapes').items, 2); } while (['square', 'diamond'].includes(a.id) && ['square', 'diamond'].includes(b.id));
  const color = ITEMS[pick(['red', 'blue', 'green', 'orange', 'purple'])].color;
  const mk = (s, odd) => ({ it: { id: s.id, shape: s.shape, color }, word: s.id, odd });
  return [...Array.from({ length: n - 1 }, () => mk(a, false)), mk(b, true)];
}

function buildRounds(level) {
  const n = level >= 3 ? 6 : 4;
  let specs;
  if (level <= 1) specs = sample(EASY, ROUNDS).map((p) => () => catRound(p, n));
  else if (level === 2) specs = sample(MEDIUM, ROUNDS).map((p) => () => catRound(p, n));
  else {
    const pairs = sample(HARD, 3);
    specs = shuffle([...pairs.map((p) => () => catRound(p, n)), () => colorRound(n), () => colorRound(n), () => shapeRound(n), () => shapeRound(n)]);
  }
  return specs.map((fn) => shuffle(fn() || catRound(['animals', 'vehicles'], n)));
}

export default {
  id: 'oddone', icon: '🕵️', color: '#D7CCFF',
  name: { hr: 'Uljez', en: 'Odd one', de: 'Was passt nicht' },
  kinds: ['learner'],
  css: `
  .g-oddone { gap: 10px; }
  .g-oddone .od-head { display: flex; align-items: flex-end; justify-content: center; gap: 6px; flex: none; }
  .g-oddone .od-q { background: var(--card); border-radius: 50% 50% 50% 12%; box-shadow: var(--shadow); width: 1.7em; height: 1.7em; display: flex; align-items: center; justify-content: center; margin-bottom: .9em; }
  .g-oddone .od-grid { display: grid; gap: 12px; flex: none; }
  .g-oddone .od-tile { padding: 0; touch-action: manipulation; }
  .g-oddone .od-tile.od-sway { animation: od-sway .5s ease-in-out; }
  @keyframes od-sway { 25% { transform: rotate(-9deg) scale(1.08); } 60% { transform: rotate(8deg) scale(1.08); } }
  .g-oddone .od-tile.od-fly { animation: od-fly .9s cubic-bezier(.5,-0.3,.7,.4) forwards; z-index: 5; pointer-events: none; }
  @keyframes od-fly { 25% { transform: scale(1.25) rotate(-10deg); opacity: 1; } 100% { transform: translate(var(--fx, 40vw), -110vh) rotate(540deg) scale(.4); opacity: 0; } }
  .g-oddone .od-tile.od-stay { background: #d9f7c2; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const rounds = buildRounds(ctx.level);
    const W = stage.clientWidth || window.innerWidth;
    const H = stage.clientHeight || window.innerHeight - 100;
    const n = rounds[0].length;
    const cols = n === 4 ? 2 : W > H ? 3 : 2;
    const rows = n / cols;
    const gap = 12;
    const headH = Math.round(clamp(H * 0.13, 54, 96));
    const tile = Math.floor(clamp(Math.min((W - gap * (cols + 1)) / cols, (H - headH - gap * (rows + 2)) / rows), 72, 300));

    const bubble = h('span', { class: 'od-q', style: { fontSize: `${Math.round(headH * 0.36)}px` } }, '❓');
    const head = h('div', { class: 'od-head' }, ctx.panko('wow', headH), bubble);
    const grid = h('div', { class: 'od-grid', style: { gridTemplateColumns: `repeat(${cols}, ${tile}px)` } });
    stage.append(head, grid);

    let tiles = [];
    let done = false;
    let wrongs = 0;
    let demoRun = 0;

    // vizualna uputa: Panko pita, slicice se redom zanjisu
    const demo = async () => {
      const my = ++demoRun;
      bubble.textContent = '❓';
      kick(bubble, 'boing');
      for (const t of tiles) {
        if (!ctx.alive() || my !== demoRun || done) return;
        if (!t.el.classList.contains('wrong')) { kick(t.el, 'od-sway'); ctx.sfx.tap(); }
        await ctx.wait(300);
      }
    };

    const tap = async (t, r) => {
      if (done) return;
      const odd = tiles.find((x) => x.odd);
      if (t.odd) {
        done = true; demoRun++;
        ctx.good(t.word);
        ctx.sfx.whoosh();
        const rc = t.el.getBoundingClientRect();
        ctx.sparkle(rc.left + rc.width / 2, rc.top + rc.height / 2, '⭐');
        t.el.classList.remove('wiggle', 'shake', 'pop-in', 'od-sway');
        t.el.style.setProperty('--fx', `${rc.left + rc.width / 2 < window.innerWidth / 2 ? 40 : -40}vw`);
        t.el.classList.add('od-fly');
        tiles.forEach((x) => { if (!x.odd) { x.el.classList.remove('wrong', 'pop-in'); x.el.classList.add('od-stay'); kick(x.el, 'boing'); } });
        bubble.textContent = '⭐';
        kick(bubble, 'boing');
        ctx.confetti(stage, 24);
        ctx.progress(r + 1, ROUNDS);
        await ctx.sayWord(t.word);
        if (!ctx.alive()) return;
        await Promise.race([ctx.praise(), ctx.wait(1800)]);
        if (!ctx.alive()) return;
        await ctx.wait(250);
        if (ctx.alive()) play(r + 1);
      } else {
        demoRun++;
        if (!t.el.classList.contains('wrong')) {
          t.el.classList.add('wrong');
          ctx.miss(odd.word);
          wrongs++;
        } else {
          ctx.sfx.tap();
        }
        t.el.classList.remove('pop-in', 'od-sway');
        kick(t.el, 'shake');
        ctx.sayWord(t.word);
        if (wrongs >= 2) { odd.el.classList.remove('pop-in', 'od-sway'); odd.el.classList.add('wiggle'); }
      }
    };

    function play(r) {
      if (r >= ROUNDS) { ctx.progress(ROUNDS, ROUNDS); ctx.finish(); return; }
      ctx.progress(r, ROUNDS);
      done = false; wrongs = 0; demoRun++;
      bubble.textContent = '❓';
      tiles = rounds[r].map((t, i) => {
        const el = h('button', { class: 'choice od-tile pop-in', type: 'button', style: { width: `${tile}px`, height: `${tile}px`, animationDelay: `${i * 70}ms` } },
          art(t.it, Math.round(tile * 0.78), { photo: false }));
        const tt = { ...t, el };
        el.addEventListener('click', () => tap(tt, r));
        return tt;
      });
      grid.replaceChildren(...tiles.map((t) => t.el));
      const mine = tiles;
      // nakon ulaska makni kasnjenje animacije (inace bi kasnio i shake)
      ctx.after(450 + n * 70, () => {
        mine.forEach((t) => { t.el.style.animationDelay = ''; t.el.classList.remove('pop-in'); });
        if (r === 0 && tiles === mine && !done) demo();
      });
    }

    ctx.onRepeat(() => { if (!done) demo(); });
    play(0);
  },
};
