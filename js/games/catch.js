// Uhvati: kosara prati prst, s neba padaju slicice. Hvataj ono sto glas trazi ("Gdje je ...?"); 3 ulova po cilju, 4 cilja.
import { emojiItems, cats } from '../words.js';
import { pick, sample, rnd, clamp } from '../ui.js';

const ANIM = ['pop-in', 'boing', 'shake'];
function bump(el, cls) {
  el.classList.remove(...ANIM);
  void el.offsetWidth;
  el.classList.add(cls);
}

export default {
  id: 'catch', icon: '🧺', color: '#BFE3FF',
  name: { hr: 'Uhvati', en: 'Catch', de: 'Fangen' },
  kinds: ['learner'],
  css: `
  .g-catch { background: linear-gradient(180deg, #bfe6ff, #e9f7ff 80%, #c9efaa 80%, #a9e27f); touch-action: none; cursor: pointer; }
  .g-catch .csky { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  .g-catch .citem { position: absolute; left: 0; top: 0; display: flex; align-items: center; justify-content: center; will-change: transform; transition: opacity .3s; }
  .g-catch .citem.cfade { opacity: 0; }
  .g-catch .cbasket { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; will-change: transform; display: flex; align-items: center; justify-content: center; }
  .g-catch .cbasket-in { display: block; line-height: 1; filter: drop-shadow(0 6px 4px rgba(43, 43, 82, .25)); }
  .g-catch .cbadge { position: absolute; top: 8px; left: 0; right: 0; margin: 0 auto; width: fit-content; z-index: 5; border: 0; font: inherit; color: inherit; background: var(--card); border-radius: 28px; padding: 6px 16px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 10px; cursor: pointer; touch-action: none; }
  .g-catch .cb-art { display: flex; }
  .g-catch .cb-pips { display: flex; gap: 2px; font-size: clamp(20px, 4.2vmin, 30px); line-height: 1; }
  .g-catch .cb-pips span { filter: grayscale(1) opacity(.3); transition: filter .2s; }
  .g-catch .cb-pips span.on { filter: none; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const GOALS = 4;
    const PER = 3;
    const L = clamp(ctx.level, 1, 3) - 1;
    const speed = [0.2, 0.27, 0.34][L]; // dio visine u sekundi
    const wrongShare = [0.3, 0.45, 0.58][L];
    const gapT = [1.15, 0.95, 0.8][L]; // sekunde izmedju slicica
    const group = pick(cats.filter((c) => c.items.filter((i) => i.emoji).length >= 6 && !['feelings', 'actions'].includes(c.id)));
    const pool = emojiItems([group.id]);
    const goals = sample(pool, Math.min(GOALS, pool.length));
    const TOTAL = goals.length * PER;

    const sky = h('div', { class: 'csky' });
    const badgeArt = h('span', { class: 'cb-art' });
    const pips = h('span', { class: 'cb-pips' });
    const basketIn = h('span', { class: 'cbasket-in' }, '🧺');
    const basket = h('div', { class: 'cbasket' }, basketIn);

    let W = 0; let H = 0; let bs = 0; let s = 0;
    let bx = 0; let tx = 0;
    let items = [];
    let target = null;
    let goalIdx = 0; let got = 0; let total = 0; let wrong = 0;
    let locked = true; let flush = false; let stopped = false;
    let spawnIn = 0; let sinceTarget = 0; let lastX = -999; let lastAsk = 0;
    let last = performance.now();
    let raf = 0;

    const badge = h('button', { class: 'cbadge', type: 'button', onclick: () => { if (target && !locked) { lastAsk = performance.now(); ctx.ask(target.id); } } }, badgeArt, pips);
    stage.append(sky, basket, badge);

    const dims = () => {
      const w = stage.clientWidth; const hh = stage.clientHeight;
      if (w === W && hh === H) return;
      W = w; H = hh;
      const m = Math.min(W, H);
      bs = Math.round(clamp(m * 0.24, 88, 170));
      s = Math.round(clamp(m * 0.16, 72, 120));
      basket.style.width = `${bs}px`; basket.style.height = `${bs}px`;
      basketIn.style.fontSize = `${Math.round(bs * 0.9)}px`;
    };
    const basketY = () => H - bs - 6;

    const drawPips = () => pips.replaceChildren(...Array.from({ length: PER }, (_, i) => h('span', { class: i < got ? 'on' : '' }, '⭐')));

    const onPtr = (e) => { tx = e.clientX - stage.getBoundingClientRect().left; };
    stage.addEventListener('pointerdown', onPtr);
    stage.addEventListener('pointermove', onPtr);

    const place = (it) => { it.el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.rot}deg)`; };

    const spawn = () => {
      const onScreen = items.some((i) => i.it.id === target.id);
      const others = pool.filter((p) => p.id !== target.id);
      let it = target;
      if ((onScreen || sinceTarget <= 1.6) && others.length && Math.random() < wrongShare) it = pick(others);
      if (it.id === target.id) sinceTarget = 0;
      let x = 4;
      for (let k = 0; k < 6; k++) {
        x = rnd(4, Math.max(4, W - s - 4));
        if (Math.abs(x - lastX) > s * 1.1) break;
      }
      lastX = x;
      const el = h('div', { class: 'citem', style: { width: `${s}px`, height: `${s}px` } }, art(it, Math.round(s * 0.92), { photo: false }));
      const o = { it, el, x, y: -s, v: rnd(0.9, 1.12), rot: rnd(-15, 15), spin: rnd(-40, 40) };
      place(o);
      sky.append(el);
      items.push(o);
    };

    const setGoal = () => {
      target = goals[goalIdx];
      got = 0; sinceTarget = 99; spawnIn = 0.6;
      badgeArt.replaceChildren(art(target, Math.round(clamp(Math.min(W, H) * 0.12, 56, 84)), { photo: false }));
      drawPips();
      bump(badge, 'pop-in');
      locked = false;
      lastAsk = performance.now();
      ctx.ask(target.id);
    };

    const goalDone = async () => {
      locked = true; flush = true;
      ctx.confetti(stage, 24);
      await Promise.all([ctx.praise(), ctx.wait(800)]);
      if (!ctx.alive()) return;
      goalIdx++;
      if (goalIdx >= goals.length) {
        stopped = true; cancelAnimationFrame(raf);
        // krivi ulovi su cesto slucajni (stvar padne u kosaru), zato blaze zvjezdice nego po broju pogresaka
        return ctx.finish({ stars: wrong <= 3 ? 3 : wrong <= 8 ? 2 : 1 });
      }
      setGoal();
    };

    const caught = (o) => {
      const r = stage.getBoundingClientRect();
      if (o.it.id === target.id) {
        ctx.good(target.id);
        ctx.sparkle(r.left + bx, r.top + basketY() + bs * 0.3, '✨');
        bump(basketIn, 'boing');
        got++; total++;
        ctx.progress(total, TOTAL);
        drawPips();
        if (got >= PER) goalDone(); else ctx.sayWord(target.id);
      } else {
        wrong++;
        ctx.miss(target.id);
        bump(basketIn, 'shake');
        const now = performance.now();
        if (now - lastAsk > 3000) { lastAsk = now; ctx.ask(target.id); }
      }
    };

    const loop = (now) => {
      if (stopped) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      dims();
      tx = clamp(tx, bs / 2, Math.max(bs / 2, W - bs / 2));
      bx += (tx - bx) * Math.min(1, dt * 18);
      const by = basketY();
      basket.style.transform = `translate(${bx - bs / 2}px, ${by}px)`;

      if (!locked && target) {
        spawnIn -= dt; sinceTarget += dt;
        if (spawnIn <= 0) { spawn(); spawnIn = gapT * rnd(0.8, 1.25); }
      }
      items = items.filter((o) => {
        o.y += H * speed * o.v * dt;
        o.rot += o.spin * dt;
        place(o);
        if (!locked) {
          const cx = o.x + s / 2; const cy = o.y + s / 2;
          if (cy >= by + bs * 0.15 && cy <= by + bs * 0.7 && Math.abs(cx - bx) <= bs * 0.5 + s * 0.12) {
            caught(o);
            o.el.remove();
            return false;
          }
        }
        if (o.y > H + 10) { o.el.remove(); return false; }
        return true;
      });
      if (flush) { // cilj gotov: makni sve sto jos pada
        flush = false;
        items.forEach((o) => { o.el.classList.add('cfade'); setTimeout(() => o.el.remove(), 320); });
        items = [];
      }
      raf = requestAnimationFrame(loop);
    };

    dims();
    bx = tx = W / 2;
    basket.style.transform = `translate(${bx - bs / 2}px, ${basketY()}px)`;
    ctx.progress(0, TOTAL);
    ctx.onRepeat(() => { if (target && !locked) { lastAsk = performance.now(); ctx.ask(target.id); } });
    setGoal();
    raf = requestAnimationFrame((t) => { last = t; loop(t); });

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointerdown', onPtr);
      stage.removeEventListener('pointermove', onPtr);
    };
  },
};
