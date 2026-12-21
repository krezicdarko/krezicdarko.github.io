// Slagalica: slika izrezana na plocice; povuci svaku plocicu na njeno mjesto u okviru. Nema pogresaka.
import { emojiItems, allPhotos } from '../words.js';
import { shuffle, pick, rnd, clamp, draggable } from '../ui.js';

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const SKIES = [['#8fd3ff', '#e6f7ff'], ['#ffc48a', '#fff0c9'], ['#b9a8ff', '#ffd9ec'], ['#7fe0d8', '#eafff3']];

/** Nacrtaj scenu (nebo, sunce, oblaci, brda, cvijece + veliki emoji) i vrati data URL. */
function scene(emoji) {
  const S = 600;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const g = cv.getContext('2d');
  const disc = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const [top, bottom] = pick(SKIES);
  const sky = g.createLinearGradient(0, 0, 0, S);
  sky.addColorStop(0, top); sky.addColorStop(0.75, bottom);
  g.fillStyle = sky; g.fillRect(0, 0, S, S);
  // sunce lijevo gore
  disc(105, 105, 96, 'rgba(255, 214, 10, 0.35)');
  disc(105, 105, 64, '#ffd60a');
  // oblaci desno gore
  [[420, 110, 1.25], [265, 62, 0.7]].forEach(([x, y, k]) => {
    disc(x - 46 * k, y + 8 * k, 34 * k, '#fff'); disc(x, y - 10 * k, 46 * k, '#fff'); disc(x + 50 * k, y + 8 * k, 36 * k, '#fff');
    g.fillRect(x - 46 * k, y + 8 * k, 96 * k, 34 * k);
  });
  // brda
  g.fillStyle = '#9be36a'; g.beginPath(); g.ellipse(170, 650, 430, 250, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#6fd04a'; g.beginPath(); g.ellipse(480, 680, 420, 250, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#000';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // mali ukrasi (svaki u drugom kutu, da se plocice razlikuju)
  g.font = `70px ${EMOJI_FONT}`;
  g.fillText(pick(['🌸', '🌷', '🌼']), 70, 535);
  g.fillText(pick(['🌻', '🍄', '🌼']), 535, 545);
  g.font = `56px ${EMOJI_FONT}`;
  g.fillText(pick(['🦋', '🐞', '🎈']), 520, 300);
  g.fillText(pick(['⭐', '🐝', '💛']), 70, 300);
  // glavni lik
  g.font = `300px ${EMOJI_FONT}`;
  g.fillText(emoji, 300, 345);
  return cv.toDataURL('image/jpeg', 0.9);
}

export default {
  id: 'puzzle', icon: '🧩', color: '#CDE7FF',
  name: { hr: 'Slagalica', en: 'Puzzle', de: 'Puzzle' },
  kinds: ['learner'],
  css: `
  .g-puzzle .pz { position: absolute; inset: 0; }
  .g-puzzle .frame { position: absolute; background: #fff; border-radius: 6px; box-shadow: 0 0 0 6px #fff, 0 10px 22px rgba(43,43,82,.22); }
  .g-puzzle .tmpl { position: absolute; inset: 0; background-size: 100% 100%; background-repeat: no-repeat; opacity: .25; border-radius: 6px; transition: opacity .6s; }
  .g-puzzle .slot { position: absolute; border: 2px dashed rgba(43,43,82,.32); transition: opacity .4s; }
  .g-puzzle .tile { position: absolute; left: 0; top: 0; z-index: 2; cursor: grab; touch-action: none; }
  .g-puzzle .tile i { display: block; width: 100%; height: 100%; background-repeat: no-repeat; border-radius: 14px; transform: rotate(var(--rot, 0deg));
    box-shadow: 0 0 0 3px #fff, 0 6px 12px rgba(43,43,82,.28); transition: transform .2s, border-radius .2s, box-shadow .2s; pointer-events: none; }
  .g-puzzle .tile.dragging i { transform: none; }
  .g-puzzle .tile.placed { z-index: 1; cursor: default; }
  .g-puzzle .tile.placed i { transform: none; border-radius: 0; box-shadow: none; }
  .g-puzzle .tile.snap i { animation: puzzle-snap .35s ease-out; }
  @keyframes puzzle-snap { 40% { filter: brightness(1.35); transform: scale(1.06); } }
  .g-puzzle .pz.done .tile { opacity: 0; transition: opacity .35s .2s; }
  .g-puzzle .pz.done .slot { opacity: 0; }
  .g-puzzle .pz.done .tmpl { opacity: 1; transition: opacity .2s; }
  .g-puzzle .pz.done .frame { animation: puzzle-glow 1.1s ease-in-out .55s 2; }
  @keyframes puzzle-glow { 50% { transform: scale(1.03); box-shadow: 0 0 0 8px #ffd60a, 0 0 50px 18px rgba(255,214,10,.85); } }
  `,
  mount(stage, ctx) {
    const { h } = ctx;
    const [cols, rows] = [[2, 2], [3, 2], [3, 3]][clamp(ctx.level || 1, 1, 3) - 1];
    const n = cols * rows;

    // izvor slike: obiteljska slika ili nacrtana scena
    const photos = allPhotos();
    let src = null;
    let word = null;
    if (photos.length && Math.random() < 0.6) src = pick(photos);
    if (!src) {
      const it = pick(emojiItems(['animals', 'vehicles']));
      word = it.id;
      src = scene(it.emoji);
    }
    const bg = `url("${src}")`;

    const root = h('div', { class: 'pz' });
    const tmpl = h('div', { class: 'tmpl' });
    tmpl.style.backgroundImage = bg;
    const frame = h('div', { class: 'frame' }, tmpl);
    const slots = [];
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const s = h('i', { class: 'slot' });
        slots.push({ el: s, r, c });
        frame.append(s);
        cells.push({ r, c });
      }
    }
    root.append(frame);

    let tw = 0; let th = 0;
    let placed = 0;
    let finished = false;
    const offs = [];

    const tiles = shuffle(cells).map((cell, k) => {
      const inner = h('i');
      inner.style.backgroundImage = bg;
      inner.style.setProperty('--rot', `${rnd(-5, 5).toFixed(1)}deg`);
      const el = h('div', { class: 'tile pop-in' }, inner);
      el.style.animationDelay = `${k * 70}ms`;
      el.addEventListener('animationend', () => { el.classList.remove('pop-in'); el.style.animationDelay = ''; }, { once: true });
      const t = { el, inner, r: cell.r, c: cell.c, k, placed: false, x: 0, y: 0, sx: 0, sy: 0 };
      let dx = 0; let dy = 0;
      offs.push(draggable(el, {
        start: () => { dx = 0; dy = 0; ctx.sfx.tap(); },
        move: (e, mx, my) => { dx = mx; dy = my; },
        end: () => {
          if (t.placed || finished) return false;
          if (Math.abs(dx) + Math.abs(dy) < 6) return false;
          const cx = t.x + dx; const cy = t.y + dy;
          if (Math.hypot(cx - t.sx, cy - t.sy) > Math.min(tw, th) * 0.6) { ctx.sfx.whoosh(); return false; }
          // sjeda na svoje mjesto
          t.placed = true;
          el.classList.add('locked', 'placed');
          el.style.transition = 'none';
          el.style.left = `${t.sx}px`; el.style.top = `${t.sy}px`;
          el.style.transform = `translate(${cx - t.sx}px, ${cy - t.sy}px)`;
          void el.offsetWidth;
          el.style.transition = 'transform .18s ease-out';
          el.style.transform = '';
          setTimeout(() => { el.style.transition = ''; el.classList.add('snap'); }, 190);
          ctx.sfx.drop();
          ctx.good();
          const fr = frame.getBoundingClientRect();
          ctx.sparkle(fr.left + (t.c + 0.5) * tw, fr.top + (t.r + 0.5) * th, '✨');
          placed++;
          ctx.progress(placed, n);
          if (placed === n) complete();
          return true;
        },
      }));
      root.append(el);
      return t;
    });

    async function complete() {
      finished = true;
      await ctx.wait(450);
      if (!ctx.alive()) return;
      root.classList.add('done');
      ctx.sfx.star();
      ctx.confetti(stage);
      if (word) await ctx.sayWord(word); else await ctx.praise();
      if (!ctx.alive()) return;
      await ctx.wait(900);
      if (ctx.alive()) ctx.finish({ stars: 3 });
    }

    const layout = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      if (!W || !H) return;
      const land = W > H * 1.15;
      const pad = 10; const gap = 16; const g = 10;
      // najveci okvir uz koji pladanj (plocice u punoj velicini) jos stane
      const fits = (S, Tw, Th) => {
        for (let tc = n; tc >= 1; tc--) {
          const tr = Math.ceil(n / tc);
          if (tc * (S / cols) + (tc - 1) * g <= Tw && tr * (S / rows) + (tr - 1) * g <= Th) return { tc, tr };
        }
        return null;
      };
      let S = Math.floor(land ? Math.min(H - 2 * pad, W * 0.62) : Math.min(W - 2 * pad, H * 0.62));
      let grid = null;
      for (; S > 90; S -= 3) {
        grid = land ? fits(S, W - S - 2 * pad - gap, H - 2 * pad) : fits(S, W - 2 * pad, H - S - 2 * pad - gap);
        if (grid) break;
      }
      if (!grid) grid = { tc: cols, tr: rows };
      tw = S / cols; th = S / rows;
      const trayW = grid.tc * tw + (grid.tc - 1) * g;
      const trayH = grid.tr * th + (grid.tr - 1) * g;
      let fx; let fy; let tx; let ty;
      if (land) {
        const free = Math.max(0, W - S - trayW);
        fx = free / 3; tx = fx + S + free / 3; fy = (H - S) / 2; ty = (H - trayH) / 2;
      } else {
        const free = Math.max(0, H - S - trayH);
        fy = free / 3; ty = fy + S + free / 3; fx = (W - S) / 2; tx = (W - trayW) / 2;
      }
      Object.assign(frame.style, { left: `${fx}px`, top: `${fy}px`, width: `${S}px`, height: `${S}px` });
      slots.forEach((s) => Object.assign(s.el.style, { left: `${s.c * tw}px`, top: `${s.r * th}px`, width: `${tw}px`, height: `${th}px` }));
      tiles.forEach((t) => {
        t.sx = fx + t.c * tw; t.sy = fy + t.r * th;
        if (t.placed) { t.x = t.sx; t.y = t.sy; } else {
          t.x = tx + (t.k % grid.tc) * (tw + g);
          t.y = ty + Math.floor(t.k / grid.tc) * (th + g);
        }
        Object.assign(t.el.style, { left: `${t.x}px`, top: `${t.y}px`, width: `${tw}px`, height: `${th}px` });
        t.inner.style.backgroundSize = `${S}px ${S}px`;
        t.inner.style.backgroundPosition = `${-t.c * tw}px ${-t.r * th}px`;
      });
    };

    stage.append(root);
    layout();
    ctx.progress(0, n);
    window.addEventListener('resize', layout);
    ctx.after(60, layout);
    return () => {
      window.removeEventListener('resize', layout);
      offs.forEach((off) => off());
    };
  },
};
