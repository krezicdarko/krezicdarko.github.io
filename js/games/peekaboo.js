// Ku-kuc!: 4 velika skrovista (grm, kutija, vrata, oblak). Dodir otvori skroviste i iskoci lik. Nema tocnog ni krivog.
import { SOUNDS, ITEMS, familyFaces } from '../words.js';
import { pick, rndInt } from '../ui.js';

const WHO = ['dog', 'cat', 'cow', 'pig', 'lion', 'frog', 'duck', 'horse', 'fish', 'rabbit', 'elephant', 'monkey', 'bear', 'chicken', 'sheep',
  'bird', 'butterfly', 'ladybird', 'panda', 'unicorn', 'teddy'].filter((id) => ITEMS[id] && ITEMS[id].emoji);
const COVERS = ['bush', 'box', 'door', 'cloud'];

export default {
  id: 'peekaboo', icon: '🙈', color: '#D9F5C0',
  name: { hr: 'Ku-kuc!', en: 'Peekaboo', de: 'Kuckuck' },
  kinds: ['toddler'],
  free: true,
  css: `
  .g-peekaboo { background: linear-gradient(180deg, #d8f0ff, #eaf8dc); touch-action: none; user-select: none; -webkit-user-select: none; }
  .g-peekaboo .grid { position: absolute; inset: 10px; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 12px; }
  .g-peekaboo .spot { position: relative; overflow: hidden; border: 0; padding: 0; margin: 0; min-width: 0; min-height: 0; border-radius: 28px; cursor: pointer;
    font: inherit; touch-action: none; box-shadow: var(--shadow); perspective: 700px; -webkit-tap-highlight-color: transparent; }
  .g-peekaboo .s-bush { background: linear-gradient(180deg, #aee3ff 0%, #d5f1ff 72%, #a5dc78 72%); }
  .g-peekaboo .s-box { background: linear-gradient(180deg, #ffe1ee 0%, #ffeef5 80%, #f6c9a0 80%); }
  .g-peekaboo .s-door { background: radial-gradient(circle at 50% 48%, #fff8d2, #ffd66e); }
  .g-peekaboo .s-cloud { background: linear-gradient(180deg, #5fb0ff, #bfe3ff); }

  .g-peekaboo .who { position: absolute; left: 50%; top: 50%; z-index: 1; width: var(--k); height: var(--k); opacity: 0; pointer-events: none;
    transform: translate(-50%, calc(-50% + var(--hide))) scale(.85); transition: transform .34s cubic-bezier(.3,1.5,.5,1), opacity .18s; }
  .g-peekaboo .who .in { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .g-peekaboo .who .emo { font-size: calc(var(--k) * .84); line-height: 1; filter: drop-shadow(0 5px 4px rgba(43,43,82,.25)); }
  .g-peekaboo .who img { width: 94%; height: 94%; border-radius: 50%; object-fit: cover; display: block; box-shadow: 0 0 0 5px #fff, 0 8px 16px rgba(43,43,82,.3); }
  .g-peekaboo .spot.peek .who { opacity: 1; transform: translate(-50%, calc(-50% + var(--peek))) rotate(-8deg) scale(.9); }
  .g-peekaboo .spot.s-door.peek .who { transform: translate(calc(-50% + var(--dx)), -50%) scale(.9); }
  .g-peekaboo .spot.open .who { opacity: 1; transform: translate(-50%, -54%) scale(1.12); }
  .g-peekaboo .spot.open .who .in { animation: pk-pop .45s cubic-bezier(.3,1.6,.5,1) both, pk-hop .5s ease-in-out .45s infinite alternate; }
  .g-peekaboo .spot.open .who .in.again { animation: pk-again .45s cubic-bezier(.3,1.6,.5,1) both, pk-hop .5s ease-in-out .45s infinite alternate; }
  @keyframes pk-pop { from { transform: scale(.3) rotate(-20deg); } 60% { transform: scale(1.18) rotate(8deg); } }
  @keyframes pk-again { 30% { transform: scale(1.25) rotate(-10deg); } 65% { transform: scale(.92) rotate(8deg); } }
  @keyframes pk-hop { from { transform: translateY(0) rotate(-4deg); } to { transform: translateY(-9%) rotate(4deg); } }

  .g-peekaboo .cover { position: absolute; z-index: 2; pointer-events: none; transition: transform .4s cubic-bezier(.4,1.3,.5,1); }
  .g-peekaboo .cover::before, .g-peekaboo .cover::after { content: ''; position: absolute; }
  .g-peekaboo .cover .d { position: absolute; font-size: calc(var(--k) * .24); line-height: 1; }

  .g-peekaboo .c-bush { left: -6%; right: -6%; top: 22%; bottom: -6%; background: radial-gradient(circle at 35% 15%, #74d264, #3fa34d 75%); border-radius: 40% 40% 0 0 / 30% 30% 0 0; }
  .g-peekaboo .c-bush::before, .g-peekaboo .c-bush::after { width: 34%; aspect-ratio: 1; border-radius: 50%; top: -8%; }
  .g-peekaboo .c-bush::before { left: 3%; background: #4bb356; } .g-peekaboo .c-bush::after { right: 3%; background: #5cc466; }
  .g-peekaboo .c-bush .d1 { left: 20%; top: 26%; } .g-peekaboo .c-bush .d2 { right: 18%; top: 44%; } .g-peekaboo .c-bush .d3 { left: 46%; top: 62%; }
  .g-peekaboo .spot.open .c-bush { transform: translateY(58%); }

  .g-peekaboo .c-box { left: 9%; right: 9%; top: 27%; bottom: -4%; border-radius: 8px; background: linear-gradient(90deg, #ff7aa8 0%, #ff7aa8 40%, #ffd23f 40%, #ffd23f 60%, #ff7aa8 60%); box-shadow: inset 0 -14px 0 rgba(0,0,0,.07); }
  .g-peekaboo .c-box::before { left: -6%; right: -6%; top: -9%; height: 15%; border-radius: 10px; background: linear-gradient(90deg, #ff5c93 0%, #ff5c93 41%, #ffc400 41%, #ffc400 59%, #ff5c93 59%); box-shadow: 0 5px 0 rgba(0,0,0,.12); }
  .g-peekaboo .c-box .d1 { left: 50%; top: -9%; transform: translate(-50%, -70%); font-size: calc(var(--k) * .34); }
  .g-peekaboo .spot.open .c-box { transform: translateY(60%) rotate(-3deg); }

  .g-peekaboo .c-door { left: 7%; right: 7%; top: 5%; bottom: 0; border-radius: 14px 14px 0 0; transform-origin: left center; background: linear-gradient(180deg, #bd7840, #9a5a2a); box-shadow: inset 0 0 0 6px #7c4520; }
  .g-peekaboo .c-door::before { left: 16%; right: 16%; top: 10%; height: 30%; border-radius: 10px; box-shadow: inset 0 0 0 5px rgba(0,0,0,.18); background: rgba(255,255,255,.08); }
  .g-peekaboo .c-door::after { right: 9%; top: 50%; width: 13%; aspect-ratio: 1; border-radius: 50%; background: #ffd23f; box-shadow: 0 3px 0 rgba(0,0,0,.28); }
  .g-peekaboo .spot.peek .c-door { transform: rotateY(-52deg); }
  .g-peekaboo .spot.open .c-door { transform: rotateY(-82deg); }

  .g-peekaboo .c-cloud { left: -4%; right: -4%; top: 24%; bottom: -6%; background: #fff; border-radius: 45% 45% 0 0 / 28% 28% 0 0; box-shadow: inset 0 -20px 30px rgba(120,170,230,.35); }
  .g-peekaboo .c-cloud::before, .g-peekaboo .c-cloud::after { width: 34%; aspect-ratio: 1; border-radius: 50%; background: #fff; top: -8%; }
  .g-peekaboo .c-cloud::before { left: 2%; } .g-peekaboo .c-cloud::after { right: 2%; top: -5%; }
  .g-peekaboo .spot.open .c-cloud { transform: translateX(84%); }

  .g-peekaboo .spot.peek .c-bush, .g-peekaboo .spot.peek .c-box, .g-peekaboo .spot.peek .c-cloud { animation: pk-rustle .4s ease-in-out 2; }
  @keyframes pk-rustle { 25% { transform: rotate(-2deg); } 75% { transform: rotate(2deg); } }
  `,
  mount(stage, ctx) {
    const { h } = ctx;
    const faces = familyFaces();
    const grid = h('div', { class: 'grid' });
    stage.append(grid);
    let voiceTk = 0;
    let sinceFace = 0;

    const deco = {
      bush: () => [h('span', { class: 'd d1' }, '🌸'), h('span', { class: 'd d2' }, '🌼'), h('span', { class: 'd d3' }, '🌸')],
      box: () => [h('span', { class: 'd d1' }, '🎀')],
      door: () => [],
      cloud: () => [],
    };

    const spots = COVERS.map((kind) => {
      const who = h('div', { class: 'who' }, h('div', { class: 'in' }));
      const el = h('button', { class: `spot s-${kind}`, type: 'button', 'aria-label': 'Ku-kuc' },
        who, h('div', { class: `cover c-${kind}` }, deco[kind]()));
      const s = { el, who, kind, open: false, swap: false, char: null, tk: 0, timer: 0 };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); tap(s); });
      grid.append(el);
      return s;
    });

    /** Novi nasumicni lik koji trenutno nije ni u jednom skrovistu. */
    const newChar = (s) => {
      const used = new Set(spots.map((o) => o.char && o.char.key));
      let c = null;
      if (faces.length && (sinceFace >= 3 || Math.random() < 0.3)) {
        const free = faces.filter((f) => !used.has(`f:${f.id}`));
        if (free.length) { const face = pick(free); c = { key: `f:${face.id}`, face }; sinceFace = 0; }
      }
      if (!c) { const id = pick(WHO.filter((x) => !used.has(x))); c = { key: id, id }; sinceFace++; }
      s.char = c;
      s.who.firstChild.replaceChildren(c.face
        ? h('img', { src: c.face.src, alt: '', draggable: 'false' })
        : h('span', { class: 'emo' }, ITEMS[c.id].emoji));
    };

    const voice = (s) => {
      const c = s.char;
      const tk = ++voiceTk;
      if (c.face) { if (c.face.word) ctx.sayWord(c.face.word); else ctx.sfx.star(); return; }
      if (!SOUNDS[c.id]) { ctx.sayWord(c.id); return; }
      // glasanje pa rijec; osigurac ako Promise glasa nikad ne stigne (prekinuta snimka)
      let done = false;
      const word = () => { if (done || !ctx.alive() || tk !== voiceTk) return; done = true; ctx.sayWord(c.id); };
      ctx.sound(c.id).then(word);
      ctx.after(2600, word);
    };

    const hide = (s) => {
      s.open = false;
      s.el.classList.remove('open');
      const tk = ++s.tk;
      s.swap = true;
      ctx.after(440, () => { s.swap = false; if (s.tk === tk && !s.open) newChar(s); }); // zamjena tek kad se skroviste zatvori
    };

    const tap = (s) => {
      const r = s.el.getBoundingClientRect();
      ctx.sfx.pop();
      ctx.sparkle(r.left + r.width / 2, r.top + r.height * 0.4, s.char.face ? '💖' : pick(['⭐', '✨', '🎉']));
      s.tk++;
      s.el.classList.remove('peek');
      const inn = s.who.firstChild;
      if (!s.open) {
        s.open = true;
        inn.classList.remove('again');
        s.el.classList.add('open');
      } else {
        inn.classList.remove('again'); void inn.offsetWidth; inn.classList.add('again');
      }
      voice(s);
      clearTimeout(s.timer);
      s.timer = ctx.after(2500, () => hide(s));
    };

    // dodir izmedju skrovista: i on nesto napravi
    stage.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ctx.sfx.note(rndInt(0, 9));
      ctx.sparkle(e.clientX, e.clientY, '✨');
    });

    // mamac: iz zatvorenog skrovista nakratko proviri lik
    const bait = () => {
      const c = spots.filter((s) => !s.open && !s.swap && !s.el.classList.contains('peek'));
      if (!c.length) return;
      const s = pick(c);
      s.el.classList.add('peek');
      ctx.after(1200, () => s.el.classList.remove('peek'));
    };

    const layout = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      if (!W || !H) return;
      const cw = (W - 20 - 12) / 2; const ch = (H - 20 - 12) / 2;
      const k = Math.round(Math.min(cw * 0.8, ch * 0.62));
      const coverTop = ch * 0.22;
      const top0 = ch / 2 - k / 2; // gornji rub lika kad je u sredini
      const set = (n, v) => stage.style.setProperty(n, `${Math.round(v)}px`);
      set('--k', k);
      set('--hide', Math.max(0, coverTop + ch * 0.05 + 6 - top0));
      set('--peek', Math.max(4, coverTop - k * 0.5) - top0);
      set('--dx', Math.max(0, Math.min(cw * 0.3, cw / 2 - k / 2 - 4)));
    };

    layout();
    spots.forEach(newChar);
    ctx.after(900, bait);
    ctx.every(2400, bait);
    window.addEventListener('resize', layout);
    return () => window.removeEventListener('resize', layout);
  },
};
