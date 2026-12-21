// Nahrani: zivotinja trazi hranu ("Molim X!"), dijete je povuce ili dodirne. Tocno -> zvace, krivo -> odmahne glavom.
import { ITEMS } from '../words.js';
import { shuffle, sample, pick, clamp, draggable } from '../ui.js';

// Hrana za koju postoje snimke "Molim X!".
const FOODS = ['banana', 'blueberries', 'broccoli', 'grapes', 'apple', 'strawberry', 'cookie', 'cucumber', 'lemon', 'carrot',
  'orangeFruit', 'eggplant', 'cherries', 'greenApple'];
const ANIMALS = ['bear', 'rabbit', 'monkey', 'panda', 'pig', 'dog', 'cat'];
const ANIM = ['pop-in', 'boing', 'shake', 'chew', 'fno'];

/** Ponovno pokreni animaciju na elementu (klase animacija se medjusobno gaze, pa ih prvo skini). */
function bump(el, cls) {
  el.classList.remove(...ANIM);
  el.style.animationDelay = '';
  void el.offsetWidth;
  el.classList.add(cls);
}

export default {
  id: 'feed', icon: '🐻', color: '#FFE3B3',
  name: { hr: 'Nahrani', en: 'Feed', de: 'Füttern' },
  kinds: ['learner'],
  css: `
  .g-feed { background: linear-gradient(180deg, #fff6d8, #ffe3b3 62%, #f3c98b); }
  .g-feed .fzone { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; }
  .g-feed .fwrap { position: relative; animation: bob 3s ease-in-out infinite; }
  .g-feed .fanimal { border: 0; background: none; padding: 0; margin: 0; cursor: pointer; display: block; font: inherit; color: inherit; }
  .g-feed .fa-in { display: block; transform-origin: 50% 85%; }
  .g-feed .fbubble { position: absolute; left: 76%; bottom: 66%; background: #fff; border-radius: 50%; padding: 10px; box-shadow: var(--shadow); display: flex; align-items: center; justify-content: center; pointer-events: none; }
  .g-feed .fbubble::after { content: ''; position: absolute; left: 4%; bottom: -6%; width: 22%; height: 22%; background: #fff; border-radius: 50%; box-shadow: -12px 14px 0 -5px #fff; }
  .g-feed .fq { display: flex; align-items: center; justify-content: center; line-height: 1; }
  .g-feed .ftray { flex: none; max-width: 100%; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; padding: 10px 8px 12px; margin-bottom: 6px; background: rgba(255, 255, 255, .55); border-radius: 30px; box-shadow: inset 0 -6px 0 rgba(43, 43, 82, .08); }
  .g-feed .ffood { flex: none; border: 0; padding: 0; margin: 0; background: var(--card); border-radius: 26%; box-shadow: var(--shadow); display: flex; align-items: center; justify-content: center; cursor: grab; touch-action: none; font: inherit; color: inherit; }
  .g-feed .ffood-in { display: flex; align-items: center; justify-content: center; }
  .g-feed .ffood.ffood-no { opacity: .4; }
  .g-feed .ffood.flying { z-index: 60; background: transparent; box-shadow: none; }
  .g-feed .chew { animation: feed-chew .9s ease-in-out; }
  .g-feed .fno { animation: feed-no .55s ease-in-out; }
  @keyframes feed-chew { 0%, 100% { transform: scale(1); } 17%, 50%, 83% { transform: scale(1.09, .86); } 33%, 67% { transform: scale(.96, 1.07); } }
  @keyframes feed-no { 0%, 100% { transform: rotate(0); } 20%, 60% { transform: rotate(-13deg); } 40%, 80% { transform: rotate(13deg); } }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const foods = FOODS.filter((id) => ITEMS[id]);
    const animals = ANIMALS.filter((id) => ITEMS[id] && ITEMS[id].emoji);
    const animal = animals.length ? ITEMS[pick(animals)] : { id: 'bear', emoji: '🐻' };
    const nOpt = Math.min(foods.length, [2, 3, 4][clamp(ctx.level, 1, 3) - 1]);
    const rounds = Math.min(6, foods.length);
    const targets = sample(foods, rounds).map((id) => ITEMS[id]);

    const W = stage.clientWidth || window.innerWidth;
    const H = stage.clientHeight || window.innerHeight * 0.85;
    const aSize = Math.round(clamp(Math.min(W * 0.52, H * 0.36), 110, 280));
    const bSize = Math.round(aSize * 0.42);
    const fSize = Math.round(clamp(Math.min((W - 24 - 10 * (nOpt - 1)) / nOpt, H * 0.2), 72, 150));

    let round = 0;
    let target = null;
    let busy = true;
    let offs = [];

    const animalIn = h('span', { class: 'fa-in' }, art(animal, aSize, { photo: false }));
    const animalEl = h('button', { class: 'fanimal', type: 'button', 'aria-label': ctx.label(animal.id), onclick: () => {
      if (busy || !target) return;
      ctx.sfx.tap(); bump(animalIn, 'boing'); ctx.please(target.id);
    } }, animalIn);
    const bubble = h('div', { class: 'fbubble' });
    const zone = h('div', { class: 'fzone' }, h('div', { class: 'fwrap' }, animalEl, bubble));
    const tray = h('div', { class: 'ftray' });
    stage.append(zone, tray);

    const clearDrags = () => { offs.forEach((f) => f()); offs = []; };
    const setBubble = (node) => { bubble.replaceChildren(node); bump(bubble, 'pop-in'); };
    const emojiNode = (e) => h('span', { class: 'fq', style: { width: `${bSize}px`, height: `${bSize}px`, fontSize: `${Math.round(bSize * 0.8)}px` } }, e);

    const eat = async (el, o) => {
      busy = true;
      tray.querySelectorAll('.ffood').forEach((f) => f.classList.add('locked'));
      ctx.good(o.id);
      // leti u usta: izracunaj pomak od mjesta na pladnju (bez trenutnog transforma)
      const cur = el.style.transform;
      el.style.transform = '';
      const f = el.getBoundingClientRect();
      el.style.transform = cur;
      void el.offsetWidth;
      const a = animalEl.getBoundingClientRect();
      const mx = a.left + a.width / 2;
      const my = a.top + a.height * 0.68;
      el.classList.add('flying');
      el.style.transition = 'transform .42s cubic-bezier(.5, 0, .8, .6), opacity .18s .26s';
      el.style.transform = `translate(${mx - (f.left + f.width / 2)}px, ${my - (f.top + f.height / 2)}px) scale(.15)`;
      el.style.opacity = '0';
      await ctx.wait(420);
      if (!ctx.alive()) return;
      el.style.visibility = 'hidden';
      bump(animalIn, 'chew');
      ctx.sfx.pop();
      ctx.sparkle(mx, my, '✨');
      setBubble(emojiNode('😋'));
      ctx.confetti(stage, 18);
      await Promise.all([ctx.yum(o.id), ctx.wait(950)]);
      if (!ctx.alive()) return;
      round++;
      ctx.progress(round, rounds);
      if (round >= rounds) return ctx.finish();
      startRound();
    };

    const wrong = (el, inner, o) => {
      const t = target;
      ctx.miss(t.id);
      bump(animalIn, 'fno');
      bump(inner, 'shake');
      el.classList.add('locked', 'ffood-no');
      setBubble(art(t, bSize, { photo: false })); // pomoc: pokazi sto trazi
      ctx.sayWord(o.id).then(() => { if (ctx.alive() && !busy && target === t) ctx.please(t.id); });
    };

    const makeFood = (o, i) => {
      const inner = h('span', { class: 'ffood-in pop-in', style: { animationDelay: `${i * 90}ms` } }, art(o, Math.round(fSize * 0.74), { photo: false }));
      const el = h('button', { class: 'ffood', type: 'button', 'aria-label': ctx.label(o.id), style: { width: `${fSize}px`, height: `${fSize}px` } }, inner);
      let moved = 0;
      offs.push(draggable(el, {
        start() { moved = 0; ctx.sfx.tap(); },
        move(e, dx, dy) { moved = Math.max(moved, Math.hypot(dx, dy)); },
        end(e) {
          if (busy || !ctx.alive()) return false;
          const r = zone.getBoundingClientRect();
          const inZone = e.clientY <= r.bottom && e.clientY >= r.top - 60 && e.clientX >= r.left && e.clientX <= r.right;
          if (moved >= 12 && !inZone) { ctx.sfx.whoosh(); return false; } // pusteno u prazno: samo se vrati
          if (o.id === target.id) { eat(el, o); return true; }
          wrong(el, inner, o);
          return false;
        },
      }));
      return el;
    };

    const startRound = () => {
      target = targets[round];
      ctx.progress(round, rounds);
      clearDrags();
      const others = sample(foods.filter((id) => id !== target.id), nOpt - 1).map((id) => ITEMS[id]);
      tray.replaceChildren(...shuffle([target, ...others]).map(makeFood));
      // razina 1: oblacic pokazuje sliku; teze razine: samo glas (slika tek nakon pogreske)
      setBubble(ctx.level <= 1 ? art(target, bSize, { photo: false }) : emojiNode('❓'));
      busy = false;
      ctx.please(target.id);
    };

    ctx.onRepeat(() => { if (target && !busy) ctx.please(target.id); });
    setBubble(emojiNode('❓'));
    ctx.phrase('feed').then(() => { if (ctx.alive()) startRound(); });
    return clearDrags;
  },
};
