// Mjehurici: plove prema gore, dodir ih pukne; u svakom trecem je slicica koju glas imenuje. Dodir u prazno = novi mjehuric.
import { emojiItems } from '../words.js';
import { pick, rnd, rndInt, clamp, shuffle } from '../ui.js';

const MIN = 6; // nikad manje na ekranu
const KEEP = 8; // do ovoliko se sami nadopunjuju
const MAX = 10; // nikad vise

export default {
  id: 'bubbles', icon: '🫧', color: '#CFE6FF',
  name: { hr: 'Mjehurići', en: 'Bubbles', de: 'Seifenblasen' },
  kinds: ['toddler'],
  free: true,
  css: `
  .g-bubbles { background: linear-gradient(180deg, #7cc8ff 0%, #a9defF 45%, #d6f3ff 100%); touch-action: none; user-select: none; -webkit-user-select: none; }
  .g-bubbles .sea { position: absolute; inset: 0; overflow: hidden; }
  .g-bubbles .bub { position: absolute; left: 0; top: 0; will-change: transform; pointer-events: none; }
  .g-bubbles .skin { width: 100%; height: 100%; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-sizing: border-box;
    background: radial-gradient(circle at 30% 26%, rgba(255,255,255,.95) 0, rgba(255,255,255,.95) 6%, rgba(255,255,255,.3) 9%, rgba(255,255,255,0) 26%),
      radial-gradient(circle at 50% 50%, rgba(255,255,255,.08) 52%, rgba(255,255,255,.5) 100%);
    border: 2px solid rgba(255,255,255,.9);
    box-shadow: inset -8px -12px 20px rgba(130,90,255,.22), inset 8px 8px 18px rgba(255,140,220,.2), 0 4px 14px rgba(40,90,160,.16);
    animation: bb-wob 3.2s ease-in-out infinite; }
  .g-bubbles .bub:nth-child(2n) .skin { animation-duration: 3.9s; }
  .g-bubbles .bub:nth-child(3n) .skin { animation-duration: 2.7s; }
  @keyframes bb-wob { 0%, 100% { transform: scale(1.035, .965); } 50% { transform: scale(.965, 1.035); } }
  .g-bubbles .bub.fresh .skin { animation: bb-in .32s cubic-bezier(.3,1.6,.5,1) both, bb-wob 3.2s ease-in-out .32s infinite; }
  @keyframes bb-in { from { transform: scale(0); opacity: 0; } }
  .g-bubbles .bub.popped .skin { animation: bb-pop .26s ease-out forwards; }
  @keyframes bb-pop { 40% { transform: scale(1.25); opacity: .9; } 100% { transform: scale(1.5); opacity: 0; } }
  .g-bubbles .prize { position: absolute; z-index: 2; pointer-events: none; animation: bb-prize .5s cubic-bezier(.3,1.6,.5,1) both; }
  @keyframes bb-prize { from { transform: scale(.5); } 50% { transform: scale(1.35) rotate(-8deg); } }
  .g-bubbles .prize.bye { animation: bb-bye .3s ease-in forwards; }
  @keyframes bb-bye { to { transform: translateY(-30px) scale(.3); opacity: 0; } }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const pool = emojiItems(['animals', 'fruit', 'toys']);
    let bag = [];
    const nextItem = () => { if (!bag.length) bag = shuffle(pool); return bag.pop(); };

    const layer = h('div', { class: 'sea' });
    stage.append(layer);

    let bubs = []; // redom nastanka: [0] je najstariji
    let made = 0;
    let raf = 0;
    let last = performance.now();
    let spawnIn = 0;

    const dims = () => ({ W: stage.clientWidth || 320, H: stage.clientHeight || 480 });

    const place = (b, now) => {
      b.cx = b.x + Math.sin(now / 900 + b.ph) * b.amp;
      b.el.style.transform = `translate(${(b.cx - b.d / 2).toFixed(1)}px, ${(b.y - b.d / 2).toFixed(1)}px)`;
    };

    /** Novi mjehuric. Bez koordinata krece ispod donjeg ruba; s koordinatama iskoci na tom mjestu. */
    const make = (cx, cy) => {
      const { W, H } = dims();
      const d = Math.round(Math.min(W, H) * rnd(0.22, 0.29));
      const fresh = cx != null;
      made++;
      const it = made % 3 === 0 ? nextItem() : null; // u svakom trecem je slicica
      const el = h('div', { class: `bub${fresh ? ' fresh' : ''}`, style: { width: `${d}px`, height: `${d}px` } },
        h('div', { class: 'skin' }, it ? art(it, Math.round(d * 0.56), { photo: false }) : null));
      const b = {
        el, it, d,
        x: clamp(fresh ? cx : rnd(d / 2, W - d / 2), d / 2, Math.max(d / 2, W - d / 2)),
        y: fresh ? cy : H + d / 2 + 4,
        cx: 0, v: rnd(0.045, 0.075), ph: rnd(0, 6.28), amp: rnd(5, 14),
      };
      layer.append(el);
      bubs.push(b);
      place(b, performance.now());
      return b;
    };

    const drop = (b) => { bubs = bubs.filter((o) => o !== b); };

    const popBub = (b, px, py, quiet) => {
      drop(b);
      b.el.classList.remove('fresh');
      b.el.classList.add('popped');
      ctx.after(280, () => b.el.remove());
      if (quiet) return;
      ctx.sfx.pop();
      ctx.sparkle(px, py, pick(['✨', '🫧', '⭐']));
      if (b.it) {
        const s = Math.round(b.d * 0.64);
        const prize = h('div', { class: 'prize', style: { left: `${Math.round(b.cx - s / 2)}px`, top: `${Math.round(b.y - s / 2)}px` } }, art(b.it, s, { photo: false }));
        layer.append(prize);
        ctx.sayWord(b.it.id);
        ctx.after(1500, () => { prize.classList.add('bye'); ctx.after(320, () => prize.remove()); });
      }
    };

    // Jedan listener na cijeloj pozornici; svaki prst (pointerdown) se obradjuje zasebno -> multitouch radi.
    const down = (e) => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left; const py = e.clientY - r.top;
      for (let i = bubs.length - 1; i >= 0; i--) {
        const b = bubs[i];
        if (Math.hypot(px - b.cx, py - b.y) <= b.d * 0.56) { popBub(b, e.clientX, e.clientY); return; }
      }
      if (bubs.length >= MAX) popBub(bubs[0], 0, 0, true); // najstariji tiho nestane
      make(px, py);
      ctx.sfx.note(rndInt(0, 9));
      ctx.sparkle(e.clientX, e.clientY, '🫧');
    };
    stage.addEventListener('pointerdown', down);

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const { W, H } = dims();
      for (const b of [...bubs]) {
        b.y -= H * b.v * dt;
        if (b.y < -b.d / 2 - 4) { drop(b); b.el.remove(); continue; }
        b.x = clamp(b.x, b.d / 2, Math.max(b.d / 2, W - b.d / 2));
        place(b, now);
      }
      spawnIn -= dt;
      if (bubs.length < MIN) {
        make(rnd(0, W), rnd(H * 0.45, H * 0.9)); // premalo ih je: odmah iskoci novi u vidnom polju
      } else if (bubs.length < KEEP && spawnIn <= 0) {
        make();
        spawnIn = rnd(0.7, 1.5);
      }
      raf = requestAnimationFrame(loop);
    };

    // pocetno stanje: 7 mjehurica rasporedjenih po ekranu
    {
      const { W, H } = dims();
      for (let i = 0; i < 7; i++) make(rnd(0, W), rnd(H * 0.15, H * 0.92));
    }
    raf = requestAnimationFrame((t) => { last = t; loop(t); });
    return () => { cancelAnimationFrame(raf); stage.removeEventListener('pointerdown', down); };
  },
};
