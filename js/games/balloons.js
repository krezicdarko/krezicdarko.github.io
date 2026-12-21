// Baloni: baloni nose slicice prema gore; pukni onaj koji glas trazi ("Gdje je ...?").
import { emojiItems, cats } from '../words.js';
import { pick, sample, rnd } from '../ui.js';

const COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'];

export default {
  id: 'balloons', icon: '🎈', color: '#BFE3FF',
  name: { hr: 'Baloni', en: 'Balloons', de: 'Ballons' },
  kinds: ['learner'],
  css: `
  .g-balloons { background: linear-gradient(180deg, #bfe6ff, #e9f7ff 70%, #d9f5c0); }
  .g-balloons .sky { position: absolute; inset: 0; overflow: hidden; }
  .g-balloons .cloud { position: absolute; font-size: 12vmin; opacity: .8; animation: drift linear infinite; }
  @keyframes drift { from { transform: translateX(-30vw); } to { transform: translateX(130vw); } }
  .g-balloons .bal { position: absolute; left: 0; top: 0; border: 0; background: none; padding: 0; cursor: pointer; will-change: transform; touch-action: none; }
  .g-balloons .body { width: var(--s); height: calc(var(--s) * 1.18); border-radius: 50% 50% 50% 50% / 45% 45% 55% 55%; display: flex; align-items: center; justify-content: center; box-shadow: inset -8px -12px 0 rgba(0,0,0,.1), inset 8px 10px 0 rgba(255,255,255,.35); position: relative; }
  .g-balloons .body::after { content: ''; position: absolute; bottom: -8px; left: 50%; margin-left: -7px; border: 7px solid transparent; border-bottom-color: inherit; border-top: 0; }
  .g-balloons .string { width: 2px; height: calc(var(--s) * .5); background: rgba(43,43,82,.35); margin: 6px auto 0; }
  .g-balloons .bal.popped .body { animation: bpop .25s ease-out forwards; } .g-balloons .bal.popped .string { opacity: 0; }
  @keyframes bpop { to { transform: scale(1.6); opacity: 0; } }
  .g-balloons .ask { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); z-index: 5; background: var(--card); border-radius: 999px; padding: 8px 22px; font-size: clamp(20px, 4.5vmin, 34px); font-weight: 800; box-shadow: var(--shadow); white-space: nowrap; }
  `,
  mount(stage, ctx) {
    const { h, art } = ctx;
    const rounds = 6;
    const speed = [0.085, 0.11, 0.14][ctx.level - 1]; // dio visine u sekundi
    const group = pick(cats.filter((c) => c.items.filter((i) => i.emoji).length >= 6 && !['feelings', 'actions'].includes(c.id)));
    const pool = emojiItems([group.id]);
    const targets = sample(pool, Math.min(rounds, pool.length));
    const sky = h('div', { class: 'sky' },
      h('span', { class: 'cloud', style: { top: '8%', animationDuration: '50s' } }, '☁️'),
      h('span', { class: 'cloud', style: { top: '34%', animationDuration: '75s', animationDelay: '-30s' } }, '☁️'));
    const askEl = h('div', { class: 'ask' });
    stage.append(sky, askEl);

    let round = 0;
    let target = null;
    let bals = [];
    let last = performance.now();
    let spawnIn = 0;
    let sinceTarget = 0;
    let raf = 0;
    let locked = false;

    const size = () => Math.round(Math.min(stage.clientWidth, stage.clientHeight) * 0.23);

    const spawn = (it) => {
      const s = size();
      const color = pick(COLORS);
      const el = h('button', { class: 'bal', type: 'button', style: { '--s': `${s}px` } },
        h('div', { class: 'body', style: { background: color, borderBottomColor: color } }, art(it, s * 0.62, { photo: false })),
        h('div', { class: 'string' }));
      const b = { it, el, x: rnd(4, stage.clientWidth - s - 4), y: stage.clientHeight + 10, sway: rnd(0, 6), v: rnd(0.9, 1.15) };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(b); });
      sky.append(el);
      bals.push(b);
    };

    const tap = async (b) => {
      if (locked || b.dead) return;
      if (b.it.id === target.id) {
        locked = true; b.dead = true;
        b.el.classList.add('popped'); ctx.sfx.pop(); ctx.good(target.id);
        const r = b.el.getBoundingClientRect();
        ctx.sparkle(r.left + r.width / 2, r.top + r.height / 3, '🎉');
        round++;
        ctx.progress(round, targets.length);
        await ctx.sayWord(target.id);
        if (!ctx.alive()) return;
        if (round >= targets.length) return ctx.finish();
        nextRound();
      } else {
        ctx.miss(target.id);
        b.el.classList.remove('shake'); void b.el.offsetWidth; b.el.firstChild.classList.add('shake');
        setTimeout(() => b.el.firstChild.classList.remove('shake'), 450);
        ctx.sayWord(b.it.id).then(() => !locked && ctx.ask(target.id));
      }
    };

    const nextRound = () => {
      target = targets[round];
      askEl.textContent = `🎯 ${ctx.label(target.id)}`;
      locked = false; sinceTarget = 99;
      ctx.ask(target.id);
    };

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const H = stage.clientHeight;
      spawnIn -= dt; sinceTarget += dt;
      if (spawnIn <= 0 && target) {
        const onScreen = bals.some((b) => !b.dead && b.it.id === target.id);
        const it = !onScreen && sinceTarget > 1.2 ? target : pick(pool.filter((p) => p.id !== target.id));
        if (it.id === target.id) sinceTarget = 0;
        spawn(it);
        spawnIn = rnd(0.7, 1.2) / (0.7 + ctx.level * 0.3);
      }
      bals = bals.filter((b) => {
        b.y -= H * speed * b.v * dt;
        const sx = Math.sin((now / 700) + b.sway) * 10;
        b.el.style.transform = `translate(${b.x + sx}px, ${b.y}px)`;
        if (b.y < -size() * 2 || (b.dead && b.y < H)) { if (b.dead) { setTimeout(() => b.el.remove(), 260); return false; } b.el.remove(); return false; }
        return true;
      });
      raf = requestAnimationFrame(loop);
    };

    ctx.onRepeat(() => target && ctx.ask(target.id));
    ctx.phrase('balloons').then(() => { if (ctx.alive()) { nextRound(); raf = requestAnimationFrame((t) => { last = t; loop(t); }); } });
    return () => cancelAnimationFrame(raf);
  },
};
