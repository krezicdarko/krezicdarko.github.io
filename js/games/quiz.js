// Kviz: ponavljanje rijeci iz svih kategorija — prvo one koje dijete jos uci ili u njima grijesi.
import { cats, ITEMS } from '../words.js';
import { wordLevel } from '../store.js';
import { shuffle, sample } from '../ui.js';

export default {
  id: 'quiz', icon: '🎯', color: '#D9F5C0',
  name: { hr: 'Kviz', en: 'Quiz', de: 'Quiz' },
  kinds: ['learner'],
  css: `
  .g-quiz .qrow { display: grid; gap: 3vmin; justify-content: center; }
  .g-quiz .qhead { display: flex; align-items: center; gap: 12px; font-size: clamp(22px, 5vmin, 40px); font-weight: 800; min-height: 1.4em; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const rounds = 8;
    const nOpt = [2, 3, 4][ctx.level - 1];
    // kandidat = rijec koju je dijete vec vidjelo; ako ih nema dovoljno, dopuni lakim kategorijama
    const seen = Object.keys(ctx.child.words).filter((id) => ITEMS[id] && cats.some((c) => c.id === ITEMS[id].cat));
    const weak = seen.filter((id) => wordLevel(ctx.child, id) < 2);
    const easy = cats.filter((c) => ['animals', 'fruit', 'vehicles', 'colors', 'toys'].includes(c.id)).flatMap((c) => c.items.map((i) => i.id));
    const ids = [...new Set([...shuffle(weak), ...shuffle(seen), ...shuffle(easy)])].slice(0, rounds);
    const order = shuffle(ids).map((id) => ITEMS[id]);
    let i = 0;

    const next = () => {
      if (i >= order.length) { ctx.progress(1, 1); return ctx.finish(); }
      const w = order[i];
      ctx.progress(i, order.length);
      const same = cats.find((c) => c.id === w.cat).items.filter((x) => x.id !== w.id);
      const opts = shuffle([w, ...sample(same, nOpt - 1)]);
      const cols = opts.length === 4 ? 2 : opts.length;
      const size = Math.round(Math.min(stage.clientWidth / (cols + 0.6), (stage.clientHeight - 90) / (opts.length === 4 ? 2.4 : 1.4)));
      let done = false;
      const row = h('div', { class: 'qrow', style: { gridTemplateColumns: `repeat(${cols}, auto)` } }, opts.map((o) => {
        const b = h('button', { class: 'choice pop-in', type: 'button', onclick: async () => {
          if (done) return;
          if (o.id === w.id) {
            done = true; b.classList.add('right', 'boing'); ctx.good(w.id);
            const r = b.getBoundingClientRect(); ctx.sparkle(r.left + r.width / 2, r.top + r.height / 2, '⭐');
            await ctx.sayWord(w.id);
            if (!ctx.alive()) return;
            i++; next();
          } else {
            b.classList.add('wrong', 'shake'); ctx.miss(w.id);
            setTimeout(() => b.classList.remove('shake'), 450);
            ctx.sayWord(o.id).then(() => !done && ctx.ask(w.id));
          }
        } }, art(o, size));
        return b;
      }));
      stage.replaceChildren(h('div', { class: 'qhead' }, ctx.panko('happy', 54), ctx.label(w.id)), row);
      ctx.onRepeat(() => ctx.ask(w.id));
      ctx.ask(w.id);
    };
    next();
  },
};
