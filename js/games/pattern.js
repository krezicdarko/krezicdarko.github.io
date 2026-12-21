// Niz: slicice se ponavljaju po uzorku, jedno mjesto je prazno (❓). Dodirni ili povuci pravu slicicu na upitnik.
import { cat } from '../words.js';
import { shuffle, sample, pick, clamp, rndInt, draggable } from '../ui.js';

const ROUNDS = 7;
const NOTES = [0, 2, 4, 5]; // ista nota za isti element
const THEMES = ['fruit', 'animals', 'shapes', 'colors'];
const SHAPE_COLS = ['#E23B32', '#1E7BFF', '#FFD60A', '#34C759', '#FF9500', '#AF52DE'];
const COLOR_IDS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/** k razlicitih elemenata: { item (za crtanje), word (id rijeci) }. */
function tokens(theme, k) {
  if (theme === 'shapes') {
    const cols = sample(SHAPE_COLS, k);
    return sample(cat('shapes').items, k).map((s, i) => ({ item: { id: s.id, shape: s.shape, color: cols[i] }, word: s.id }));
  }
  if (theme === 'colors') return sample(cat('colors').items.filter((c) => COLOR_IDS.includes(c.id)), k).map((it) => ({ item: it, word: it.id }));
  return sample(cat(theme).items.filter((i) => i.emoji), k).map((it) => ({ item: it, word: it.id }));
}

/** Uzorak runde po razini: { unit, len, hole, nOpt }. */
function spec(level) {
  if (level <= 1) return { unit: [0, 1], len: 6, hole: 5, nOpt: 2 };
  if (level === 2) return { unit: pick([[0, 0, 1], [0, 1, 1]]), len: 6, hole: 5, nOpt: 3 };
  const unit = pick([[0, 1, 2], [0, 1, 2], [0, 0, 1], [0, 1, 1]]);
  return { unit, len: 9, hole: Math.random() < 0.35 ? 8 : rndInt(4, 7), nOpt: 3 };
}

export default {
  id: 'pattern', icon: '🧠', color: '#BFF0E0',
  name: { hr: 'Niz', en: 'Pattern', de: 'Muster' },
  kinds: ['learner'],
  css: `
  .g-pattern { gap: 18px; }
  .g-pattern .pt-seq { display: flex; flex-direction: column; align-items: flex-start; flex: none; background: rgba(255,255,255,.45); border-radius: 26px; padding: 6px; }
  .g-pattern .pt-row { display: flex; }
  .g-pattern .pt-slot { background: var(--card); border-radius: 22%; box-shadow: 0 4px 0 rgba(43,43,82,.12); display: flex; align-items: center; justify-content: center; flex: none; }
  .g-pattern .pt-slot.pt-hole { background: rgba(255,255,255,.55); box-shadow: none; outline: 4px dashed #ff9f1c; outline-offset: -4px; animation: pt-pulse 1.1s ease-in-out infinite; }
  .g-pattern .pt-slot.pt-hole.pt-near { background: #fff3c4; outline-style: solid; }
  .g-pattern .pt-slot.pt-hole.shake { animation: shake .4s; }
  .g-pattern .pt-slot.pt-filled { background: #d9f7c2; }
  @keyframes pt-pulse { 50% { transform: scale(1.09); } }
  .g-pattern .pt-opts { display: flex; justify-content: center; align-items: center; flex: none; }
  .g-pattern .pt-opt { padding: 0; transition: none; touch-action: none; position: relative; }
  .g-pattern .pt-opt.wrong { pointer-events: none; }
  .g-pattern .pt-arrow { flex: none; line-height: 1; opacity: .7; animation: pt-bob 1s ease-in-out infinite; }
  @keyframes pt-bob { 50% { transform: translateY(-8px); } }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const themes = [...shuffle(THEMES), ...shuffle(THEMES)].slice(0, ROUNDS);
    let seqRun = 0;
    let current = null; // { slots, seq, hole, filled }

    /** Odsviraj niz redom: svaki element svoju notu, rupa samo tiho kucne. */
    const playSeq = async () => {
      const my = ++seqRun;
      const cur = current;
      if (!cur) return;
      for (let i = 0; i < cur.slots.length; i++) {
        if (!ctx.alive() || my !== seqRun || cur !== current) return;
        if (i === cur.hole && !cur.filled) ctx.sfx.tap();
        else { ctx.sfx.note(NOTES[cur.seq[i]], 0.4); kick(cur.slots[i], 'boing'); }
        await ctx.wait(240);
      }
    };

    function play(r) {
      if (r >= ROUNDS) { ctx.progress(ROUNDS, ROUNDS); ctx.finish(); return; }
      ctx.progress(r, ROUNDS);
      const { unit, len, hole, nOpt } = spec(ctx.level);
      const used = Math.max(...unit) + 1;
      const toks = tokens(themes[r], Math.max(used, nOpt));
      const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
      const answer = seq[hole];

      // ----- velicine: niz mora stati u sirinu; po potrebi se lomi u redove (na granici uzorka) -----
      const W = stage.clientWidth || window.innerWidth;
      const H = stage.clientHeight || window.innerHeight - 100;
      const og = 16;
      const opt = Math.floor(clamp(Math.min((W - og * (nOpt + 1)) / nOpt, H * 0.24), 72, 170));
      const arrow = Math.round(clamp(H * 0.05, 22, 40));
      const availH = H - opt - arrow - 18 * 3 - 12;
      const sg = W < 500 ? 6 : 10;
      const maxRows = len > 6 ? 3 : 2;
      let best = null;
      for (let per = len; per >= unit.length; per--) {
        if (per !== len && per % unit.length !== 0) continue;
        const rowsN = Math.ceil(len / per);
        if (rowsN > maxRows) break;
        const size = Math.floor(Math.min(130, (W - 12 - 8) / per - sg, availH / rowsN - sg));
        if (!best || size > best.size * 1.15) best = { per, size };
      }
      const size = Math.max(36, best.size);
      const per = best.per;

      // ----- niz -----
      const slots = seq.map((v, i) => (i === hole
        ? h('div', { class: 'pt-slot pt-hole', style: { width: `${size}px`, height: `${size}px`, margin: `${sg / 2}px`, fontSize: `${Math.round(size * 0.5)}px` } }, '❓')
        : h('div', { class: 'pt-slot', style: { width: `${size}px`, height: `${size}px`, margin: `${sg / 2}px` } }, art(toks[v].item, Math.round(size * 0.8), { photo: false }))));
      const seqEl = h('div', { class: 'pt-seq' });
      for (let i = 0; i < len; i += per) seqEl.append(h('div', { class: 'pt-row' }, slots.slice(i, i + per)));
      const holeEl = slots[hole];
      const cur = { slots, seq, hole, filled: false };
      current = cur;

      // ----- ponudjene slicice -----
      let done = false;
      const optsEl = h('div', { class: 'pt-opts', style: { gap: `${og}px` } });
      const options = shuffle(toks.slice(0, Math.max(used, nOpt)).map((tok, idx) => ({ tok, idx })).slice(0, nOpt));
      // (ako uzorak koristi manje elemenata nego sto ima ponuda, visak je ometac)

      const holeDist = (e) => {
        const hr = holeEl.getBoundingClientRect();
        return Math.hypot(e.clientX - (hr.left + hr.width / 2), e.clientY - (hr.top + hr.height / 2));
      };

      const finishRound = async (o) => {
        await ctx.wait(380);
        if (!ctx.alive()) return;
        await playSeq();
        if (!ctx.alive() || current !== cur) return;
        ctx.confetti(stage, 20);
        await Promise.race([ctx.sayWord(o.tok.word), ctx.wait(1600)]);
        if (!ctx.alive()) return;
        await ctx.wait(350);
        if (ctx.alive() && current === cur) play(r + 1);
      };

      const tryAnswer = (o) => {
        if (o.idx === answer) {
          done = true; cur.filled = true; seqRun++;
          ctx.good(o.tok.word);
          o.el.style.visibility = 'hidden';
          holeEl.classList.remove('pt-hole', 'pt-near', 'shake');
          holeEl.classList.add('pt-filled');
          holeEl.replaceChildren(art(o.tok.item, Math.round(size * 0.8), { photo: false }));
          kick(holeEl, 'boing');
          const hr = holeEl.getBoundingClientRect();
          ctx.sparkle(hr.left + hr.width / 2, hr.top + hr.height / 2, '⭐');
          options.forEach((x) => x.el.classList.add('locked'));
          finishRound(o);
          return true;
        }
        ctx.miss(toks[answer].word);
        o.el.classList.add('wrong', 'locked');
        kick(o.el, 'shake');
        kick(holeEl, 'shake');
        ctx.after(450, () => holeEl.classList.remove('shake'));
        return false;
      };

      options.forEach((o, i) => {
        const el = h('div', { class: 'choice pt-opt pop-in', style: { width: `${opt}px`, height: `${opt}px`, animationDelay: `${i * 80}ms` } },
          art(o.tok.item, Math.round(opt * 0.76), { photo: false }));
        o.el = el;
        let moved = 0;
        draggable(el, {
          start: () => {
            moved = 0;
            el.style.animationDelay = '';
            el.classList.remove('pop-in', 'wiggle', 'shake');
            ctx.sfx.tap();
          },
          move: (e, dx, dy) => {
            moved = Math.max(moved, Math.hypot(dx, dy));
            if (!done) holeEl.classList.toggle('pt-near', holeDist(e) < Math.max(size, 90));
          },
          end: (e) => {
            holeEl.classList.remove('pt-near');
            if (done || !ctx.alive()) return false;
            const isTap = moved < 14;
            const onHole = holeDist(e) < Math.max(size, 90);
            if (!isTap && !onHole) { ctx.sfx.drop(); return false; }
            return tryAnswer(o);
          },
        });
        optsEl.append(el);
      });

      stage.replaceChildren(seqEl, h('div', { class: 'pt-arrow', style: { fontSize: `${arrow}px` } }, '👆'), optsEl);

      // nakon ulaska makni pop-in (animacija bi smetala povlacenju)
      ctx.after(500 + nOpt * 80, () => options.forEach((o) => { o.el.style.animationDelay = ''; o.el.classList.remove('pop-in'); }));
      // uvod: niz se odsvira; ako dijete dugo ceka, prava slicica se zanjise
      ctx.after(350, () => { if (current === cur && !done) playSeq(); });
      ctx.after(9000, () => {
        if (current !== cur || done) return;
        const right = options.find((o) => o.idx === answer);
        if (right && !right.el.classList.contains('dragging')) right.el.classList.add('wiggle');
      });
    }

    ctx.onRepeat(() => playSeq());
    play(0);
    return () => { seqRun++; current = null; };
  },
};
