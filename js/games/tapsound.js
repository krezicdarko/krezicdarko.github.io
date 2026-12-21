// Tko je to?: jedna ogromna slicica; dodir = poskoci + glasanje + rijec. Strelice / swipe za sljedecu. Bez kraja.
import { SOUNDS, ITEMS, familyFaces } from '../words.js';
import { shuffle, pick, clamp } from '../ui.js';

const IDS = ['dog', 'cat', 'cow', 'duck', 'horse', 'sheep', 'bird', 'fish', 'car', 'bus', 'train', 'plane', 'boat', 'bike', 'ball']
  .filter((id) => SOUNDS[id] && ITEMS[id] && ITEMS[id].emoji);
const BG = ['#FFD0DC', '#CFE6FF', '#D9F5C0', '#FFE7A8', '#E5D9FF', '#FFD9B8', '#C9F3EC', '#FFC9E6', '#D6ECFF', '#F3F0A6'];
const STARS = ['⭐', '✨', '🌟', '🎵'];
const ANIMS = ['a-jump', 'a-spin', 'a-boing', 'a-wob'];

export default {
  id: 'tapsound', icon: '🐶', color: '#FFD0DC',
  name: { hr: 'Tko je to?', en: 'Who is it?', de: 'Wer ist das?' },
  kinds: ['toddler'],
  free: true,
  css: `
  .g-tapsound { background-color: #FFD0DC; transition: background-color .5s; touch-action: none; user-select: none; -webkit-user-select: none; }
  .g-tapsound::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at 50% 45%, rgba(255,255,255,.75), rgba(255,255,255,0) 62%); }
  .g-tapsound .holder { position: relative; z-index: 1; width: var(--s); height: var(--s); flex: none; pointer-events: none; }
  .g-tapsound .pic { width: 100%; height: 100%; }
  .g-tapsound .pic.in-r { animation: ts-in-r .42s cubic-bezier(.3,1.4,.5,1) both; }
  .g-tapsound .pic.in-l { animation: ts-in-l .42s cubic-bezier(.3,1.4,.5,1) both; }
  @keyframes ts-in-r { from { transform: translateX(70%) rotate(14deg) scale(.4); opacity: 0; } }
  @keyframes ts-in-l { from { transform: translateX(-70%) rotate(-14deg) scale(.4); opacity: 0; } }
  .g-tapsound .bounce { width: 100%; height: 100%; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,.6); box-shadow: 0 0 0 calc(var(--s) * .035) rgba(255,255,255,.75), 0 10px 0 rgba(43,43,82,.12), 0 22px 34px rgba(43,43,82,.16); }
  .g-tapsound .emo { font-size: calc(var(--s) * .62); line-height: 1; filter: drop-shadow(0 8px 6px rgba(43,43,82,.22)); }
  .g-tapsound .photo { width: 94%; height: 94%; border-radius: 50%; object-fit: cover; display: block; }
  .g-tapsound .bounce.a-jump { animation: ts-jump .55s cubic-bezier(.3,1.4,.5,1); }
  .g-tapsound .bounce.a-spin { animation: ts-spin .6s cubic-bezier(.3,1.2,.5,1); }
  .g-tapsound .bounce.a-boing { animation: ts-boing .5s cubic-bezier(.3,1.6,.5,1); }
  .g-tapsound .bounce.a-wob { animation: ts-wob .55s ease-in-out; }
  @keyframes ts-jump { 25% { transform: translateY(-16%) scale(1.06, .96); } 55% { transform: translateY(0) scale(.94, 1.06); } 78% { transform: translateY(-5%); } }
  @keyframes ts-spin { 50% { transform: rotate(180deg) scale(1.16); } 100% { transform: rotate(360deg); } }
  @keyframes ts-boing { 30% { transform: scale(1.2) rotate(-7deg); } 60% { transform: scale(.9) rotate(5deg); } }
  @keyframes ts-wob { 20% { transform: rotate(-14deg) scale(1.08); } 50% { transform: rotate(12deg) scale(1.1); } 80% { transform: rotate(-6deg); } }
  .g-tapsound .arr { position: absolute; z-index: 3; top: 50%; margin-top: calc(var(--a) / -2); width: var(--a); height: var(--a); border: 0; padding: 0; border-radius: 50%;
    background: var(--card); box-shadow: var(--shadow); font-size: calc(var(--a) * .54); line-height: 1; display: flex; align-items: center; justify-content: center;
    cursor: pointer; touch-action: none; -webkit-tap-highlight-color: transparent; }
  .g-tapsound .arr.prev { left: 12px; } .g-tapsound .arr.next { right: 12px; }
  .g-tapsound.portrait .arr { top: auto; margin-top: 0; bottom: 14px; }
  .g-tapsound.portrait .arr.prev { left: 18px; } .g-tapsound.portrait .arr.next { right: 18px; }
  .g-tapsound .arr.tapd { animation: ts-boing .4s cubic-bezier(.3,1.6,.5,1); }
  .g-tapsound .arr.hint { background: #fff3b0; box-shadow: 0 0 0 8px rgba(255,214,10,.6), var(--shadow); animation: ts-swing .9s ease-in-out infinite; }
  @keyframes ts-swing { 0%, 100% { transform: translateX(-4px) rotate(-12deg) scale(1.06); } 50% { transform: translateX(8px) rotate(12deg) scale(1.2); } }
  `,
  mount(stage, ctx) {
    const { h } = ctx;
    const faces = shuffle(familyFaces());
    const cards = [];
    let fi = 0;
    shuffle(IDS).forEach((id, i) => {
      cards.push({ id });
      if (faces.length && i % 3 === 2) cards.push({ face: faces[fi++ % faces.length] }); // svaka 4. kartica = obitelj
    });

    const holder = h('div', { class: 'holder' });
    const prev = h('button', { class: 'arr prev', type: 'button', 'aria-label': 'Nazad' }, '⬅️');
    const next = h('button', { class: 'arr next', type: 'button', 'aria-label': 'Dalje' }, '➡️');
    stage.append(holder, prev, next);

    let idx = 0;
    let pic = null;
    let taps = 0;
    let bi = Math.floor(Math.random() * BG.length);
    let voiceTk = 0;
    let voiceTimer = 0;
    let track = null;
    let lastTouch = Date.now();

    const layout = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      if (!W || !H) return;
      const a = clamp(Math.round(Math.min(W, H) * 0.22), 72, 140);
      const portrait = H > W * 1.05;
      const s = portrait ? Math.min(W * 0.88, H - 2 * (a + 30)) : Math.min(H * 0.84, W - 2 * (a + 36));
      stage.classList.toggle('portrait', portrait);
      stage.style.setProperty('--a', `${a}px`);
      stage.style.setProperty('--s', `${Math.max(120, Math.round(s))}px`);
    };

    const nextBg = () => { bi = (bi + 1) % BG.length; stage.style.backgroundColor = BG[bi]; };

    const render = (dir) => {
      const c = cards[idx];
      const inner = c.face
        ? h('img', { class: 'photo', src: c.face.src, alt: '', draggable: 'false' })
        : h('span', { class: 'emo' }, ITEMS[c.id].emoji);
      pic = h('div', { class: `pic ${dir >= 0 ? 'in-r' : 'in-l'}` }, h('div', { class: 'bounce' }, inner));
      holder.replaceChildren(pic);
      nextBg();
    };

    const bump = (anim) => {
      const b = pic.firstChild;
      b.classList.remove(...ANIMS);
      void b.offsetWidth;
      b.classList.add(anim || pick(ANIMS));
    };

    const speak = () => {
      voiceTimer = 0;
      const c = cards[idx];
      const tk = ++voiceTk;
      if (c.face) {
        if (c.face.word) ctx.sayWord(c.face.word); else ctx.sfx.star();
      } else {
        // glasanje pa rijec; osigurac ako Promise glasa nikad ne stigne (prekinuta snimka)
        let done = false;
        const word = () => { if (done || !ctx.alive() || tk !== voiceTk) return; done = true; ctx.sayWord(c.id); };
        ctx.sound(c.id).then(word);
        ctx.after(2600, word);
      }
      taps++;
      if (taps >= 2) next.classList.add('hint');
    };

    const go = (dir) => {
      clearTimeout(voiceTimer); voiceTimer = 0;
      idx = (idx + dir + cards.length) % cards.length;
      taps = 0; voiceTk++;
      next.classList.remove('hint');
      ctx.sfx.whoosh();
      render(dir);
    };

    const down = (e) => {
      if (e.target.closest && e.target.closest('.arr')) return;
      e.preventDefault();
      lastTouch = Date.now();
      bump();
      ctx.sfx.pop();
      ctx.sparkle(e.clientX, e.clientY, cards[idx].face ? '💖' : pick(STARS));
      nextBg();
      if (!track) track = { id: e.pointerId, x: e.clientX, y: e.clientY, swiped: false };
      clearTimeout(voiceTimer);
      voiceTimer = ctx.after(220, speak); // kratka odgoda: ako je ovo swipe, glas se ne pali
    };
    const move = (e) => {
      if (!track || e.pointerId !== track.id || track.swiped) return;
      const dx = e.clientX - track.x; const dy = e.clientY - track.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        track.swiped = true;
        go(dx < 0 ? 1 : -1);
      }
    };
    const up = (e) => {
      if (!track || e.pointerId !== track.id) return;
      const swiped = track.swiped;
      track = null;
      if (!swiped && voiceTimer) { clearTimeout(voiceTimer); speak(); }
    };
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);

    const arrow = (el, dir) => el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lastTouch = Date.now();
      el.classList.remove('tapd'); void el.offsetWidth; el.classList.add('tapd');
      ctx.sparkle(e.clientX, e.clientY, '✨');
      go(dir);
    });
    arrow(prev, -1);
    arrow(next, 1);

    // mamac kad dijete miruje: slicica se sama zanjise
    ctx.every(4500, () => { if (pic && Date.now() - lastTouch > 4000) bump('a-wob'); });

    layout();
    render(1);
    window.addEventListener('resize', layout);
    return () => window.removeEventListener('resize', layout);
  },
};
