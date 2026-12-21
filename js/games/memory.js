// Parovi: okreni dvije iste kartice. Ponekad su na karticama lica obitelji (ako su slike dodane).
import { emojiItems, familyFaces } from '../words.js';
import { shuffle, sample } from '../ui.js';

export default {
  id: 'memory', icon: '🃏', color: '#FFC8DD',
  name: { hr: 'Parovi', en: 'Pairs', de: 'Paare' },
  kinds: ['learner'],
  css: `
  .g-memory .mgrid { display: grid; gap: 2vmin; width: min(96vw, 900px); max-height: 100%; }
  .g-memory .mcard { aspect-ratio: 1; perspective: 700px; border: 0; background: none; padding: 0; cursor: pointer; }
  .g-memory .inner { position: relative; width: 100%; height: 100%; transition: transform .38s cubic-bezier(.3,1.3,.5,1); transform-style: preserve-3d; display: block; }
  .g-memory .open .inner, .g-memory .done .inner { transform: rotateY(180deg); }
  .g-memory .face { position: absolute; inset: 0; border-radius: 22%; display: flex; align-items: center; justify-content: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: var(--shadow); }
  .g-memory .back { background: repeating-linear-gradient(45deg, #ff9fbb 0 14px, #ffc8d8 14px 28px); font-size: 8vmin; }
  .g-memory .front { background: #fff; transform: rotateY(180deg); overflow: hidden; }
  .g-memory .front .art-photo { width: 100% !important; height: 100% !important; border-radius: 0; box-shadow: none; }
  .g-memory .done { animation: boing .5s; } .g-memory .done .front { background: #d9f7c2; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const pairs = [3, 4, 6][ctx.level - 1];
    const faces = familyFaces();
    let items;
    if (faces.length >= 3 && Math.random() < 0.5) {
      // obiteljska runda: lica + po potrebi dopuna
      const f = sample(faces, Math.min(pairs, faces.length)).map((x) => ({ id: `face-${x.id}`, src: x.src, word: x.word, name: x.name }));
      items = [...f, ...sample(emojiItems(['animals']), pairs - f.length)];
    } else {
      items = sample(emojiItems(['animals', 'fruit', 'vehicles', 'toys', 'food']), pairs);
      if (faces.length && Math.random() < 0.6) { const x = sample(faces, 1)[0]; items[0] = { id: `face-${x.id}`, src: x.src, word: x.word, name: x.name }; }
    }
    const deck = shuffle([...items, ...items].map((it, i) => ({ it, key: i })));
    const cols = deck.length <= 6 ? 3 : 4;
    const landscape = window.innerWidth > window.innerHeight * 1.2;
    const gridCols = landscape ? Math.ceil(deck.length / 2) > 4 ? 6 : deck.length / 2 : cols;
    const grid = h('div', { class: 'mgrid', style: { gridTemplateColumns: `repeat(${gridCols}, 1fr)` } });
    const rows = Math.ceil(deck.length / gridCols);
    grid.style.width = `min(96vw, ${Math.floor(((window.innerHeight - 150) / rows) * gridCols)}px)`;

    let open = [];
    let busy = false;
    let found = 0;
    const speak = (it) => {
      if (it.src) return it.word ? ctx.sayWord(it.word) : it.name ? ctx.say(it.name) : Promise.resolve();
      return ctx.sayWord(it.id);
    };

    deck.forEach((card) => {
      const el = h('button', { class: 'mcard pop-in', type: 'button' },
        h('span', { class: 'inner' },
          h('span', { class: 'face back' }, '⭐'),
          h('span', { class: 'face front' }, art(card.it, '70%'))));
      card.el = el;
      el.onclick = async () => {
        if (busy || el.classList.contains('open') || el.classList.contains('done')) return;
        ctx.sfx.flip();
        el.classList.add('open');
        open.push(card);
        if (open.length < 2) { speak(card.it); return; }
        busy = true;
        const [a, b] = open;
        open = [];
        if (a.it.id === b.it.id) {
          await ctx.wait(350);
          a.el.classList.add('done'); b.el.classList.add('done');
          ctx.good(a.it.src ? null : a.it.id);
          const r = b.el.getBoundingClientRect();
          ctx.sparkle(r.left + r.width / 2, r.top + r.height / 2, '⭐');
          found++;
          ctx.progress(found, pairs);
          await speak(a.it);
          busy = false;
          if (found === pairs) { await ctx.wait(300); ctx.finish(); }
        } else {
          speak(b.it);
          await ctx.wait(900);
          ctx.miss(); // pogreske se u Parovima broje blaze (vidi dolje)
          a.el.classList.remove('open'); b.el.classList.remove('open');
          busy = false;
        }
      };
      grid.append(el);
    });
    stage.append(grid);
    ctx.phrase('memory');
    ctx.onRepeat(() => ctx.phrase('memory'));

    // U Parovima je promasaj normalan dio igre: zvjezdice po broju pokusaja, ne po "pogreskama".
    const origFinish = ctx.finish;
    ctx.finish = () => origFinish({ stars: ctx.mistakes() <= pairs ? 3 : ctx.mistakes() <= pairs * 2 ? 2 : 1 });
  },
};
