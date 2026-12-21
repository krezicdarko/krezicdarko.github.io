// Sjene: gore su sjene (siluete), dolje slicice u boji. Povuci slicicu na njenu sjenu. Dodir na slicicu izgovori rijec.
import { emojiItems } from '../words.js';
import { shuffle, sample, pick, clamp, draggable } from '../ui.js';

const CATS = ['animals', 'fruit', 'vehicles', 'toys', 'food', 'clothes'];
// noviji emojiji koji na starijim uredjajima nemaju sliku (silueta bi bila kvadratic)
const SKIP = new Set(['bubbles', 'slide', 'yoyo', 'kite']);
const BOARDS = 2;

export default {
  id: 'shadows', icon: '👤', color: '#D9D2FF',
  name: { hr: 'Sjene', en: 'Shadows', de: 'Schatten' },
  kinds: ['learner'],
  css: `
  .g-shadows .sh { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; --s: 100px; --rw: 100%; }
  .g-shadows .row { display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 12px; max-width: var(--rw); }
  .g-shadows .row.top { padding: 10px; border-radius: 30px; background: rgba(255,255,255,.4); box-sizing: content-box; }
  .g-shadows .slot, .g-shadows .pic { width: var(--s); height: var(--s); border-radius: 26%; display: flex; align-items: center; justify-content: center; flex: none; }
  .g-shadows .slot { border: 4px dashed rgba(43,43,82,.25); background: rgba(255,255,255,.55); transition: background .3s, border-color .3s; }
  .g-shadows .slot .art { filter: brightness(0) opacity(.3); transition: filter .45s; }
  .g-shadows .slot.filled { background: #d9f7c2; border: 4px solid #6fd04a; }
  .g-shadows .slot.filled .art { filter: brightness(1) opacity(1); }
  .g-shadows .pic { position: relative; background: var(--card); box-shadow: var(--shadow); cursor: grab; touch-action: none; }
  .g-shadows .pic.gone { visibility: hidden; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const level = clamp(ctx.level || 1, 1, 3);
    const n = [3, 4, 5][level - 1];
    const total = n * BOARDS;
    const used = new Set();
    const pool = (c) => emojiItems([c]).filter((i) => !SKIP.has(i.id) && !used.has(i.id));

    const top = h('div', { class: 'row top' });
    const bottom = h('div', { class: 'row bot' });
    const root = h('div', { class: 'sh' }, top, bottom);
    let offs = [];
    let board = 0;
    let done = 0;

    const pickItems = () => {
      let items;
      if (level >= 3) {
        // slicni oblici: sve iz iste kategorije
        const ok = CATS.filter((c) => pool(c).length >= n);
        items = sample(pool(pick(ok.length ? ok : CATS)), n);
      } else {
        // razliciti oblici: po jedna stavka iz razlicitih kategorija
        items = sample(CATS.filter((c) => pool(c).length), n).map((c) => pick(pool(c)));
      }
      items.forEach((i) => used.add(i.id));
      return items;
    };

    const bounce = (el, cls = 'boing', ms = 520) => {
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), ms);
    };

    const build = () => {
      offs.forEach((off) => off());
      offs = [];
      const items = pickItems();
      let left = items.length;
      const slotOrder = shuffle(items);
      let picOrder = shuffle(items);
      if (items.length > 1 && picOrder.every((it, i) => it.id === slotOrder[i].id)) picOrder = [...picOrder.slice(1), picOrder[0]];

      const slots = slotOrder.map((it, i) => {
        const el = h('div', { class: 'slot pop-in' }, art(it, 'calc(var(--s) * 0.8)', { photo: false }));
        el.style.animationDelay = `${i * 60}ms`;
        el.addEventListener('animationend', () => { el.classList.remove('pop-in'); el.style.animationDelay = ''; }, { once: true });
        return { id: it.id, el, filled: false };
      });
      const pics = picOrder.map((it, i) => {
        const el = h('div', { class: 'pic pop-in' }, art(it, 'calc(var(--s) * 0.8)', { photo: false }));
        el.style.animationDelay = `${250 + i * 60}ms`;
        el.addEventListener('animationend', () => { el.classList.remove('pop-in'); el.style.animationDelay = ''; }, { once: true });
        let moved = false;
        offs.push(draggable(el, {
          start: () => { moved = false; ctx.sfx.tap(); },
          move: (e, dx, dy) => { if (Math.abs(dx) + Math.abs(dy) > 12) moved = true; },
          end: () => {
            if (!moved) { bounce(el); ctx.sayWord(it.id); return false; } // samo dodir: izgovori rijec
            const r = el.getBoundingClientRect();
            const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
            let best = null; let bd = Infinity; let size = r.width;
            slots.forEach((s) => {
              const q = s.el.getBoundingClientRect();
              const d = Math.hypot(q.left + q.width / 2 - cx, q.top + q.height / 2 - cy);
              if (d < bd) { bd = d; best = s; size = q.width; }
            });
            if (!best || bd > size * 0.75) { ctx.sfx.whoosh(); return false; } // pusteno u prazno
            if (best.id !== it.id) {
              if (!best.filled) { ctx.miss(it.id); bounce(best.el, 'shake', 450); } else ctx.sfx.whoosh();
              return false;
            }
            // tocno: slicica sjeda, sjena se napuni bojom
            best.filled = true;
            best.el.classList.add('filled');
            bounce(best.el);
            el.classList.add('locked', 'gone');
            el.style.transform = '';
            ctx.good(it.id);
            const q = best.el.getBoundingClientRect();
            ctx.sparkle(q.left + q.width / 2, q.top + q.height / 2, '⭐');
            done++; left--;
            ctx.progress(done, total);
            const spoken = ctx.sayWord(it.id);
            if (left === 0) boardDone(spoken);
            return true;
          },
        }));
        return el;
      });
      top.replaceChildren(...slots.map((s) => s.el));
      bottom.replaceChildren(...pics);
    };

    async function boardDone(spoken) {
      await spoken;
      if (!ctx.alive()) return;
      ctx.confetti(stage, 40);
      await ctx.wait(1000);
      if (!ctx.alive()) return;
      board++;
      if (board >= BOARDS) { ctx.finish(); return; }
      ctx.sfx.whoosh();
      build();
    }

    const layout = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      if (!W || !H) return;
      const gap = 12;
      let best = 0; let per = n;
      [1, 2].forEach((rows) => {
        const p = Math.ceil(n / rows);
        const s = Math.floor(Math.min((W - (p + 1) * gap - 20) / p, (H - 60 - 2 * rows * gap) / (2 * rows)));
        if (s > best) { best = s; per = p; }
      });
      const s = clamp(best, 48, 200);
      root.style.setProperty('--s', `${s}px`);
      root.style.setProperty('--rw', `${per * (s + gap)}px`);
    };

    stage.append(root);
    layout();
    build();
    ctx.progress(0, total);
    window.addEventListener('resize', layout);
    ctx.after(60, layout);
    return () => {
      window.removeEventListener('resize', layout);
      offs.forEach((off) => off());
    };
  },
};
