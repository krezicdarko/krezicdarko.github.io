// Glazba: slobodna igra bez kraja. Ksilofon (radi i povlacenjem prsta), bubnjevi i zivotinje koje se glasaju.
// Za ucenika (learner) postoji i gumb ⭐ "ponovi melodiju": 3 uspjesne melodije = kraj s 3 zvjezdice.
import { rndInt, clamp } from '../ui.js';

const BAR_COLS = ['#E23B32', '#FF9500', '#FFD60A', '#34C759', '#14B8A6', '#1E7BFF', '#AF52DE', '#FF6FB5'];
const PADS = [['kick', '🥁'], ['tom', '🪘'], ['snare', '👏'], ['hat', '🥢'], ['bell', '🔔'], ['shaker', '🧂']];
const ANIMALS = ['dog', 'cat', 'cow', 'duck', 'sheep'];
const PAD_COLS = ['#ffd0dc', '#cfe6ff', '#d9f5c0', '#ffe7a8', '#e3d8ff', '#ffdcc2'];
const MELODIES = 3;

const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

export default {
  id: 'music', icon: '🎵', color: '#FFE08A',
  name: { hr: 'Glazba', en: 'Music', de: 'Musik' },
  kinds: ['learner', 'toddler'],
  free: true,
  css: `
  .g-music { justify-content: stretch; align-items: stretch; gap: 0; }
  .g-music .mu-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 4px; touch-action: none; }
  .g-music .mu-xylo { flex: 1 1 0; min-height: 120px; max-height: 420px; position: relative; display: flex; align-items: flex-end; justify-content: center; background: rgba(255,255,255,.5); border-radius: 24px; padding: 8px; touch-action: none; }
  .g-music .mu-bar { flex: 1 1 0; max-width: 120px; min-width: 0; border-radius: 14px; background: var(--c); position: relative; cursor: pointer; touch-action: none; transform-origin: 50% 100%;
    box-shadow: inset 0 -10px 0 rgba(0,0,0,.14), inset 0 8px 0 rgba(255,255,255,.35), 0 5px 0 rgba(43,43,82,.18); }
  .g-music .mu-bar::before, .g-music .mu-bar::after { content: ''; position: absolute; left: 50%; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: rgba(255,255,255,.75); box-shadow: inset 0 -2px 0 rgba(0,0,0,.2); pointer-events: none; }
  .g-music .mu-bar::before { top: 16px; } .g-music .mu-bar::after { bottom: 22px; }
  .g-music .mu-bar.mu-ring { animation: mu-ring .38s ease-out; }
  @keyframes mu-ring { 0% { transform: scale(1); filter: brightness(1.6); } 25% { transform: translateY(6px) scale(.9, .97); } 55% { transform: translateY(-3px) scale(1.06, 1.01); filter: brightness(1.2); } 100% { transform: none; filter: none; } }
  .g-music .mu-bar.mu-lit { box-shadow: 0 0 0 5px #fff, 0 0 28px 12px var(--c); z-index: 2; }
  .g-music .mu-bar.shake { animation: shake .4s; }
  .g-music .mu-star { position: absolute; top: 6px; right: 6px; width: 72px; height: 72px; font-size: 38px; z-index: 3; background: linear-gradient(180deg, #fff3b0, #ffd43b); }
  .g-music .mu-star.mu-busy { background: var(--card); }
  .g-music .mu-pads { display: grid; gap: 10px; flex: none; }
  .g-music .mu-pad { border: 0; border-radius: 26px; background: var(--c); box-shadow: var(--shadow); display: flex; align-items: center; justify-content: center; line-height: 1; cursor: pointer; touch-action: none; padding: 0; font: inherit; }
  .g-music .mu-pad.mu-hit { animation: mu-hit .22s ease-out; }
  @keyframes mu-hit { 0% { transform: translateY(7px) scale(.9); box-shadow: 0 1px 0 rgba(43,43,82,.14); filter: brightness(1.15); } 100% { transform: none; } }
  .g-music .mu-zoo { display: flex; justify-content: center; gap: 10px; flex: none; }
  .g-music .mu-animal { border: 0; border-radius: 50%; background: var(--card); box-shadow: var(--shadow); display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: none; padding: 0; flex: none; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const learner = ctx.kind === 'learner';
    const W = stage.clientWidth || window.innerWidth;
    const H = stage.clientHeight || window.innerHeight - 100;
    const wide = W >= 640;
    const padCols = wide ? 6 : 3;
    const padRows = PADS.length / padCols;
    const padH = Math.round(clamp(H * (padRows === 1 ? 0.19 : 0.12), 68, 150));
    const nAnimals = W < 480 ? 4 : 5;
    const aSize = Math.round(clamp(Math.min((W - 10 * (nAnimals + 1)) / nAnimals, H * 0.15), 64, 130));

    // ---------- ksilofon ----------
    const bars = BAR_COLS.map((c, n) => h('div', { class: 'mu-bar', data: { n: String(n) }, style: { '--c': c, height: `${100 - n * 7}%` } }));
    const xylo = h('div', { class: 'mu-xylo', style: { gap: wide ? '10px' : '4px' } }, bars);

    // melodija za ponavljanje (samo learner)
    let mode = 'free'; // free | show | echo | pause | over
    let seq = [];
    let pos = 0;
    let done = 0;
    let missed = false;
    let run = 0;
    let starBtn = null;
    const setStar = (emoji, busy) => { if (starBtn) { starBtn.textContent = emoji; starBtn.classList.toggle('mu-busy', !!busy); } };

    const ring = (n) => { ctx.sfx.note(n); kick(bars[n], 'mu-ring'); };

    const showMelody = async () => {
      const my = ++run;
      mode = 'show';
      setStar('👀', true);
      await ctx.wait(500);
      for (const n of seq) {
        if (!ctx.alive() || my !== run) return;
        ring(n);
        bars[n].classList.add('mu-lit');
        ctx.after(400, () => bars[n].classList.remove('mu-lit'));
        await ctx.wait(580);
      }
      if (!ctx.alive() || my !== run) return;
      mode = 'echo';
      pos = 0;
      setStar('👆', true);
    };

    const startMelody = () => {
      const len = 3 + done;
      seq = [];
      let prev = rndInt(1, 6);
      for (let i = 0; i < len; i++) {
        let n;
        do { n = clamp(prev + rndInt(-3, 3), 0, 7); } while (n === prev);
        seq.push(n);
        prev = n;
      }
      missed = false;
      ctx.onRepeat(() => { if (mode !== 'over' && seq.length) showMelody(); });
      showMelody();
    };

    const melodyDone = () => {
      mode = 'pause';
      done++;
      setStar('⭐', false);
      ctx.after(280, () => {
        ctx.good();
        ctx.progress(done, MELODIES);
        ctx.confetti(stage, 24);
        if (starBtn) { const r = starBtn.getBoundingClientRect(); ctx.sparkle(r.left + r.width / 2, r.top + r.height / 2, '⭐'); kick(starBtn, 'boing'); }
      });
      if (done >= MELODIES) { mode = 'over'; ctx.after(1300, () => ctx.finish({ stars: 3 })); } else ctx.after(1700, () => { if (mode === 'pause') startMelody(); });
    };

    const echo = (n) => {
      if (n === seq[pos]) {
        ring(n);
        pos++;
        if (pos >= seq.length) melodyDone();
        return;
      }
      // pogreska: bez kazne vise od jednom po melodiji; melodija se ponovi
      if (!missed) { missed = true; ctx.miss(); } else ctx.sfx.bad();
      kick(bars[n], 'shake');
      ctx.after(450, () => bars[n].classList.remove('shake'));
      mode = 'pause';
      run++;
      setStar('👀', true);
      ctx.after(750, () => { if (mode === 'pause') showMelody(); });
    };

    /** pressed = novi dodir (broji se u ponavljanju melodije); klizanje prstom samo svira. */
    const hit = (n, pressed) => {
      if (mode === 'echo' && pressed) echo(n); else ring(n);
    };

    // vise prstiju odjednom: svaki pointer pamti svoju zadnju plocicu
    const active = new Map();
    const barAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      const b = el && el.closest ? el.closest('.mu-bar') : null;
      return b && xylo.contains(b) ? Number(b.dataset.n) : -1;
    };
    xylo.addEventListener('pointerdown', (e) => {
      const b = e.target.closest ? e.target.closest('.mu-bar') : null;
      if (!b) return;
      e.preventDefault();
      try { e.target.releasePointerCapture(e.pointerId); } catch { /* nista */ }
      const n = Number(b.dataset.n);
      active.set(e.pointerId, n);
      hit(n, true);
    });
    const onMove = (e) => {
      if (!active.has(e.pointerId)) return;
      const n = barAt(e.clientX, e.clientY);
      if (n === active.get(e.pointerId)) return;
      active.set(e.pointerId, n);
      if (n >= 0) hit(n, false);
    };
    const onUp = (e) => active.delete(e.pointerId);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    if (learner) {
      starBtn = h('button', { class: 'btn round mu-star', type: 'button', 'aria-label': 'Ponovi melodiju' }, '⭐');
      starBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (mode === 'over') return;
        ctx.sfx.tap();
        kick(starBtn, 'boing');
        if (mode === 'pause') return; // sljedeca melodija (ili ponavljanje) vec krece sama
        if (mode === 'free' || !seq.length) startMelody(); else showMelody();
      });
      xylo.append(starBtn);
    }

    // ---------- bubnjevi ----------
    const pads = h('div', { class: 'mu-pads', style: { gridTemplateColumns: `repeat(${padCols}, 1fr)` } }, PADS.map(([kind, emoji], i) => {
      const pad = h('button', { class: 'mu-pad', type: 'button', style: { '--c': PAD_COLS[i], height: `${padH}px`, fontSize: `${Math.round(padH * 0.6)}px` } }, emoji);
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        ctx.sfx.drum(kind);
        kick(pad, 'mu-hit');
        const r = pad.getBoundingClientRect();
        ctx.sparkle(r.left + r.width / 2, r.top + r.height * 0.3, '🎵');
      });
      return pad;
    }));

    // ---------- zivotinje ----------
    const zoo = h('div', { class: 'mu-zoo' }, ANIMALS.slice(0, nAnimals).map((id) => {
      const it = ctx.item(id);
      const el = h('button', { class: 'mu-animal', type: 'button', style: { width: `${aSize}px`, height: `${aSize}px` } },
        art(it || { id, emoji: '🐾' }, Math.round(aSize * 0.72), { photo: false }));
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        ctx.sfx.pop();
        kick(el, 'boing');
        ctx.sound(id);
      });
      return el;
    }));

    stage.append(h('div', { class: 'mu-wrap' }, xylo, pads, zoo));
    // duljine plocica u px (postotak visine u flex spremniku nije svugdje pouzdan)
    const xh = xylo.clientHeight - 16;
    if (xh > 60) bars.forEach((b, n) => { b.style.height = `${Math.round(xh * (1 - n * 0.07))}px`; });

    // mali pozdrav: ljestvica gore
    bars.forEach((b, n) => ctx.after(250 + n * 90, () => { if (mode === 'free' && active.size === 0) ring(n); }));

    return () => {
      run++;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  },
};
