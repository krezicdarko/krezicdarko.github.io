// Lekcija: prvo kartice (slusaj i gledaj), zatim kviz "Gdje je ...?". Pokrece se iz izbornika Ucimo (params.cat).
import { cat } from '../words.js';
import { wordLevel } from '../store.js';
import { shuffle, sample } from '../ui.js';

export default {
  id: 'lesson', icon: '📚', color: '#C9F59C', hidden: true,
  name: { hr: 'Lekcija', en: 'Lesson', de: 'Lektion' },
  kinds: ['learner'],
  css: `
  .g-lesson .lcard { background: var(--card); border-radius: 36px; box-shadow: var(--shadow); padding: 3vmin 5vmin; display: flex; flex-direction: column; align-items: center; gap: 1.5vmin; border: 0; font: inherit; color: inherit; cursor: pointer; }
  .g-lesson .lword { font-size: clamp(30px, 8vmin, 64px); font-weight: 900; }
  .g-lesson .dots { font-size: clamp(20px, 5vmin, 38px); max-width: 80vw; text-align: center; letter-spacing: 4px; }
  .g-lesson .next { width: 100px; height: 100px; font-size: 50px; }
  .g-lesson .qrow { display: flex; flex-wrap: wrap; gap: 3vmin; justify-content: center; align-items: center; }
  .g-lesson .qhead { font-size: clamp(22px, 5vmin, 40px); font-weight: 800; min-height: 1.3em; text-align: center; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const k = cat(ctx.params.cat) || cat('animals');
    // 5 rijeci: prvo one koje jos ne zna
    const ranked = shuffle(k.items).sort((a, b) => wordLevel(ctx.child, a.id) - wordLevel(ctx.child, b.id));
    const words = ranked.slice(0, Math.min(5, k.items.length));
    const total = words.length * 2;
    let step = 0;
    const size = Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.42);

    const showCard = (i) => {
      if (i >= words.length) return quiz(0, shuffle(words));
      const w = words[i];
      ctx.progress(step, total);
      const card = h('button', { class: 'lcard pop-in', type: 'button', onclick: () => { card.classList.remove('boing'); void card.offsetWidth; card.classList.add('boing'); ctx.sayWord(w.id, { slow: true }); } },
        art(w, size),
        w.count ? h('div', { class: 'dots' }, '🍎'.repeat(w.count)) : null,
        h('div', { class: 'lword' }, ctx.label(w.id)));
      const next = h('button', { class: 'btn round go next', type: 'button', onclick: () => { ctx.sfx.whoosh(); step++; showCard(i + 1); } }, '➡️');
      stage.replaceChildren(card, next);
      ctx.onRepeat(() => ctx.sayWord(w.id));
      ctx.sayWord(w.id);
    };

    const quiz = (i, order) => {
      if (i >= order.length) { ctx.progress(total, total); return ctx.finish({ lessonKey: k.id }); }
      const w = order[i];
      ctx.progress(step, total);
      const nOpt = Math.min(k.items.length, ctx.level + 1 + (ctx.level >= 2 ? 1 : 0));
      const opts = shuffle([w, ...sample(k.items.filter((x) => x.id !== w.id), nOpt - 1)]);
      const csize = Math.round(Math.min(window.innerWidth / (opts.length > 2 ? 2.6 : 2.4), window.innerHeight * 0.3));
      let done = false;
      const row = h('div', { class: 'qrow' }, opts.map((o) => {
        const b = h('button', { class: 'choice pop-in', type: 'button', onclick: async () => {
          if (done) return;
          if (o.id === w.id) {
            done = true; b.classList.add('right', 'boing'); ctx.good(w.id);
            await ctx.sayWord(w.id);
            step++; quiz(i + 1, order);
          } else {
            b.classList.add('wrong', 'shake'); ctx.miss(w.id);
            setTimeout(() => b.classList.remove('shake'), 450);
            ctx.sayWord(o.id).then(() => !done && ctx.ask(w.id));
          }
        } }, art(o, csize));
        return b;
      }));
      stage.replaceChildren(h('div', { class: 'qhead' }, '👂 ' + ctx.label(w.id)), row);
      ctx.onRepeat(() => ctx.ask(w.id));
      ctx.ask(w.id);
    };

    ctx.phrase('listen').then(() => ctx.alive() && showCard(0));
  },
};
