// Brojimo: na livadi je N istih slicica. Dodir na svaku broji naglas (jedan, dva, ...), pa se bira brojka medju tri ponudjene.
import { emojiItems } from '../words.js';
import { shuffle, sample, pick, rnd, clamp } from '../ui.js';

const ANIM = ['pop-in', 'boing', 'shake'];
function bump(el, cls) {
  el.classList.remove(...ANIM);
  el.style.animationDelay = '';
  void el.offsetWidth;
  el.classList.add(cls);
}

/** Nasumican raspored n kvadrata bez preklapanja u polju mw x mh. Vraca { s, pts: [{x, y}] } (gornji lijevi kut). */
function scatter(n, mw, mh) {
  const pad = 6;
  const hi = Math.max(72, Math.min(150, mw * 0.45, mh * 0.6));
  let s = clamp(Math.sqrt((mw * mh) / (n * 2.6)), 72, hi);
  for (let a = 0; a < 40; a++) {
    const maxX = mw - s - pad; const maxY = mh - s - pad;
    if (maxX >= pad && maxY >= pad) {
      const pts = [];
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        ok = false;
        for (let t = 0; t < 150; t++) {
          const x = rnd(pad, maxX); const y = rnd(pad, maxY);
          if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= s * 1.04)) { pts.push({ x, y }); ok = true; break; }
        }
      }
      if (ok) return { s: Math.floor(s), pts };
    }
    s *= 0.94;
  }
  // rezerva: mreza
  const cols = Math.ceil(Math.sqrt(n * (mw / Math.max(1, mh)))) || 1;
  const rows = Math.ceil(n / cols);
  const g = Math.max(24, Math.floor(Math.min(mw / cols, mh / rows)));
  return { s: g, pts: Array.from({ length: n }, (_, i) => ({ x: (i % cols) * g, y: Math.floor(i / cols) * g })) };
}

export default {
  id: 'counting', icon: '🔢', color: '#CFF3FF',
  name: { hr: 'Brojimo', en: 'Counting', de: 'Zählen' },
  kinds: ['learner'],
  css: `
  .g-counting .meadow { flex: 1; min-height: 0; width: 100%; position: relative; overflow: hidden; border-radius: 28px; background: linear-gradient(180deg, #d9f5c0, #a9e27f); box-shadow: inset 0 0 0 4px rgba(255, 255, 255, .55); }
  .g-counting .cthing { position: absolute; border: 0; background: none; padding: 0; margin: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; font: inherit; color: inherit; transition: background .2s; }
  .g-counting .cthing.counted { background: rgba(255, 255, 255, .6); }
  .g-counting .ctag { position: absolute; right: 0; top: 0; min-width: 34px; height: 34px; padding: 0 6px; border-radius: 17px; background: #1e7bff; color: #fff; font-weight: 900; font-size: 20px; line-height: 1; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 3px #fff; pointer-events: none; animation: pop-in .3s cubic-bezier(.3, 1.5, .5, 1) both; }
  .g-counting .nrow { flex: none; max-width: 100%; display: flex; gap: 14px; justify-content: center; padding-bottom: 6px; }
  .g-counting .nrow .choice { flex: none; }
  .g-counting .nrow .choice:disabled { pointer-events: none; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const rounds = 6;
    const maxN = [4, 7, 10][clamp(ctx.level, 1, 3) - 1];
    let pool = emojiItems(['animals', 'fruit', 'toys', 'vehicles']);
    if (!pool.length) pool = emojiItems();
    if (!pool.length) pool = [{ id: 'apple', emoji: '🍎' }];

    // brojevi po rundama: bez ponavljanja dok ima neiskoristenih, nikad isti dvaput zaredom
    const all = Array.from({ length: maxN }, (_, i) => i + 1);
    const seq = [];
    let unused = shuffle(all);
    while (seq.length < rounds) {
      if (!unused.length) unused = shuffle(all.filter((v) => v !== seq[seq.length - 1]));
      seq.push(unused.pop());
    }

    const W = stage.clientWidth || window.innerWidth;
    const H = stage.clientHeight || window.innerHeight * 0.85;
    const cs = Math.round(clamp(Math.min((W - 40) / 3 - 24, H * 0.17), 64, 140)); // velicina brojke u gumbu

    const meadow = h('div', { class: 'meadow' });
    const row = h('div', { class: 'nrow' });
    stage.append(meadow, row);

    let round = 0;
    let n = 0;
    let counted = 0;
    let done = true;
    let thing = null;

    const tapThing = (b) => {
      if (done) return;
      if (!b.dataset.n) {
        counted++;
        b.dataset.n = String(counted);
        b.classList.add('counted');
        b.append(h('span', { class: 'ctag' }, String(counted)));
        ctx.sfx.pop();
        const r = b.getBoundingClientRect();
        ctx.sparkle(r.left + r.width / 2, r.top + r.height / 2, '⭐');
        if (counted === n) row.querySelectorAll('.choice:not(:disabled)').forEach((c) => bump(c, 'boing')); // sve izbrojano: pogledaj brojke
      } else {
        ctx.sfx.tap();
      }
      bump(b, 'boing');
      ctx.sayWord(`n${b.dataset.n}`);
    };

    const choose = async (c, v) => {
      if (done) return;
      const id = `n${n}`;
      if (v === n) {
        done = true;
        c.classList.add('right');
        bump(c, 'boing');
        ctx.good(id);
        ctx.confetti(stage, 24);
        meadow.querySelectorAll('.cthing').forEach((t) => bump(t, 'boing'));
        await Promise.all([ctx.sayWord(id), ctx.wait(1000)]);
        if (!ctx.alive()) return;
        round++;
        ctx.progress(round, rounds);
        if (round >= rounds) return ctx.finish();
        startRound();
      } else {
        c.classList.add('wrong');
        c.disabled = true;
        bump(c, 'shake');
        ctx.miss(id);
        meadow.querySelectorAll('.cthing:not(.counted)').forEach((t) => bump(t, 'boing')); // pomoc: ove jos nisu izbrojane
        ctx.tryAgain();
      }
    };

    const startRound = () => {
      n = seq[round];
      counted = 0;
      const prev = thing;
      thing = pick(pool.length > 1 && prev ? pool.filter((p) => p.id !== prev.id) : pool);
      ctx.progress(round, rounds);

      // tri brojke: tocna + dvije najblize
      const near = shuffle(Array.from({ length: Math.max(maxN, 3) }, (_, i) => i + 1).filter((v) => v !== n))
        .sort((a, b) => Math.abs(a - n) - Math.abs(b - n)).slice(0, 3);
      const opts = shuffle([n, ...sample(near, 2)]);
      row.replaceChildren(...opts.map((v, i) => {
        const c = h('button', { class: 'choice pop-in', type: 'button', 'aria-label': ctx.label(`n${v}`), style: { animationDelay: `${i * 80}ms` } }, art({ id: `n${v}`, count: v }, cs));
        c.addEventListener('click', () => choose(c, v));
        return c;
      }));

      const mw = meadow.clientWidth || W;
      const mh = meadow.clientHeight || H * 0.6;
      const { s, pts } = scatter(n, mw, mh);
      meadow.replaceChildren(...pts.map((p, i) => {
        const b = h('button', { class: 'cthing pop-in', type: 'button', style: { left: `${Math.round(p.x)}px`, top: `${Math.round(p.y)}px`, width: `${s}px`, height: `${s}px`, animationDelay: `${i * 60}ms` } },
          art(thing, Math.round(s * 0.86), { photo: false }));
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); tapThing(b); });
        return b;
      }));
      done = false;
      ctx.sayWord(thing.id);
    };

    ctx.onRepeat(() => { if (thing && !done) ctx.sayWord(thing.id); });
    startRound();
  },
};
