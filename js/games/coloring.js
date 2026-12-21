// Bojanka: odaberi boju, dodirni podrucje crteza i ono se oboji. Gumica vraca bijelo, strelica mijenja crtez.
import { cat } from '../words.js';
import { shuffle, clamp } from '../ui.js';

const INK = '#2b2b52';
const f = (n) => Math.round(n * 10) / 10;

// ---------- pomocnici za crtanje (viewBox 0 0 300 300) ----------
const P = (d, extra = '') => `<path data-region d="${d}" ${extra}/>`;
const C = (cx, cy, r, extra = '') => `<circle data-region cx="${cx}" cy="${cy}" r="${r}" ${extra}/>`;
const E = (cx, cy, rx, ry, extra = '') => `<ellipse data-region cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${extra}/>`;
const B = (x, y, w, hh, rx = 0, extra = '') => `<rect data-region x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" ${extra}/>`;
/** Ukrasne linije preko crteza (ne boje se, ne hvataju dodir). */
const D = (inner) => `<g class="det">${inner}</g>`;

/** Zvijezda / zrake: n krakova, vanjski polumjer R, unutarnji r. */
function star(cx, cy, R, r = R * 0.45, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)} `;
  }
  return `${d}Z`;
}
/** Zakrenuta elipsa kao path (bez transform atributa, da CSS animacija ne smeta). */
function ell(cx, cy, rx, ry, deg) {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * rx; const dy = Math.sin(a) * rx;
  return `M${f(cx - dx)} ${f(cy - dy)} A${rx} ${ry} ${deg} 1 0 ${f(cx + dx)} ${f(cy + dy)} A${rx} ${ry} ${deg} 1 0 ${f(cx - dx)} ${f(cy - dy)} Z`;
}
/** Oblak: lijevi gornji kut (x, y), mjerilo k (osnovna sirina oko 100). */
function cloud(x, y, k) {
  const p = (a, b) => `${f(x + a * k)} ${f(y + b * k)}`;
  return `M${p(20, 60)} C${p(-4, 60)} ${p(-4, 30)} ${p(18, 28)} C${p(22, 4)} ${p(58, 2)} ${p(66, 24)} C${p(90, 16)} ${p(106, 44)} ${p(88, 60)} Z`;
}
/** Kap (siljak gore). */
const drop = (cx, top, w, hh) => `M${cx} ${top} C${cx - w} ${f(top + hh * 0.5)} ${cx - w} ${top + hh} ${cx} ${top + hh} C${cx + w} ${top + hh} ${cx + w} ${f(top + hh * 0.5)} ${cx} ${top} Z`;
/** Plamen svjecice. */
const flame = (cx) => `M${cx} 64 C${cx - 16} 50 ${cx - 7} 34 ${cx} 22 C${cx + 7} 34 ${cx + 16} 50 ${cx} 64 Z`;
/** Kratke zrake oko kruga (ukras). */
function rays(cx, cy, r1, r2, n) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    d += `M${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)} L${f(cx + Math.cos(a) * r2)} ${f(cy + Math.sin(a) * r2)} `;
  }
  return d;
}

const ROCKET = 'M150 22 C108 62 104 130 110 236 H190 C196 130 192 62 150 22 Z';
const CONE = 'M96 158 L150 292 L204 158 Z';

// Gornji desni kut (x > 245, y < 55) ostaje prazan: tamo dolazi gumb ✅.
const DRAWINGS = [
  // leptir
  [
    P('M150 140 C120 60 40 40 30 100 C24 150 90 170 150 150 Z'),
    P('M150 140 C180 60 260 40 270 100 C276 150 210 170 150 150 Z'),
    P('M150 150 C100 160 50 190 70 240 C90 280 140 230 150 170 Z'),
    P('M150 150 C200 160 250 190 230 240 C210 280 160 230 150 170 Z'),
    C(85, 105, 22), C(215, 105, 22), C(100, 215, 15), C(200, 215, 15),
    E(150, 170, 14, 58), C(150, 95, 20),
    D('<path d="M143 78 C136 56 122 46 112 42"/><path d="M157 78 C164 56 178 46 188 42"/><circle class="f" cx="111" cy="41" r="5"/><circle class="f" cx="189" cy="41" r="5"/>'
      + '<circle class="f" cx="143" cy="92" r="3.2"/><circle class="f" cx="157" cy="92" r="3.2"/><path d="M142 101 Q150 108 158 101"/>'
      + '<path d="M138 150 H162 M138 175 H162 M139 200 H161"/>'),
  ],
  // riba
  [
    '<defs><clipPath id="mi-cl-fish"><ellipse cx="135" cy="155" rx="95" ry="65"/></clipPath></defs>',
    P('M218 155 L282 98 C270 135 270 175 282 212 Z'),
    P('M95 100 C105 52 160 48 180 100 Z'),
    P('M110 212 C120 250 160 250 168 212 Z'),
    E(135, 155, 95, 65),
    P('M118 80 C136 120 136 190 118 230 H150 C168 190 168 120 150 80 Z', 'clip-path="url(#mi-cl-fish)"'),
    P('M172 80 C190 120 190 190 172 230 H204 C218 190 218 120 204 80 Z', 'clip-path="url(#mi-cl-fish)"'),
    C(40, 72, 14), C(66, 42, 12),
    D('<ellipse cx="135" cy="155" rx="95" ry="65"/><circle class="w" cx="80" cy="140" r="12"/><circle class="f" cx="78" cy="141" r="5.5"/><path d="M46 170 Q58 179 68 169"/>'
      + '<path d="M243 140 L262 128 M243 155 H264 M243 170 L262 182"/>'),
  ],
  // kuca
  [
    B(10, 246, 280, 44, 12),
    C(52, 52, 26),
    D(`<path d="${rays(52, 52, 33, 44, 10)}"/>`),
    B(192, 72, 28, 56),
    B(70, 142, 160, 108),
    P('M46 148 L150 54 L254 148 Z'),
    C(150, 112, 15),
    P('M134 250 V204 a16 16 0 0 1 32 0 V250 Z'),
    B(86, 168, 38, 38, 5), B(176, 168, 38, 38, 5),
    C(258, 226, 26),
    D('<path d="M105 168 V206 M86 187 H124 M195 168 V206 M176 187 H214 M150 97 V127 M135 112 H165"/><circle class="f" cx="158" cy="228" r="3.5"/>'
      + '<path d="M258 252 V268"/>'),
  ],
  // cvijet
  [
    B(143, 150, 14, 100),
    P('M143 215 C110 215 85 195 80 170 C115 170 138 185 143 215 Z'),
    P('M157 235 C190 235 215 215 220 190 C185 190 162 205 157 235 Z'),
    P('M106 263 H194 L186 293 H114 Z'),
    B(98, 243, 104, 20, 6),
    C(196, 115, 30), C(173, 154.8, 30), C(127, 154.8, 30), C(104, 115, 30), C(127, 75.2, 30), C(173, 75.2, 30),
    C(150, 115, 28),
    D('<circle class="f" cx="141" cy="110" r="3.5"/><circle class="f" cx="159" cy="110" r="3.5"/><path d="M140 120 Q150 130 160 120"/>'
      + '<path d="M92 178 Q118 190 138 208 M208 198 Q182 210 162 228"/>'),
  ],
  // auto
  [
    P(cloud(30, 22, 0.9)),
    B(10, 238, 280, 34, 10),
    P('M78 152 L104 100 C107 94 112 91 118 91 H188 C195 91 199 94 203 100 L234 152 Z'),
    P('M100 146 L118 106 H146 V146 Z'),
    P('M158 146 V106 H186 L210 146 Z'),
    P('M28 200 V168 C28 158 36 150 46 150 H250 C264 150 274 160 274 172 V200 C274 206 269 210 263 210 H39 C33 210 28 206 28 200 Z'),
    E(261, 172, 8, 11),
    C(90, 212, 30), C(212, 212, 30), C(90, 212, 12), C(212, 212, 12),
    D('<path d="M152 152 V206 M162 166 H176 M30 255 H60 M90 255 H120 M150 255 H180 M210 255 H240"/>'),
  ],
  // raketa
  [
    `<defs><clipPath id="mi-cl-rocket"><path d="${ROCKET}"/></clipPath></defs>`,
    P(star(52, 62, 21)), P(star(246, 150, 19)),
    C(52, 200, 24),
    D('<path d="M22 212 Q50 184 84 190"/>'),
    P('M124 232 C116 262 138 278 150 296 C162 278 184 262 176 232 Z'),
    P('M137 234 C133 252 145 262 150 274 C155 262 167 252 163 234 Z'),
    P('M112 178 C82 194 70 224 72 252 L112 230 Z'),
    P('M188 178 C218 194 230 224 228 252 L188 230 Z'),
    P(ROCKET),
    B(96, 10, 108, 74, 0, 'clip-path="url(#mi-cl-rocket)"'),
    B(96, 200, 108, 40, 0, 'clip-path="url(#mi-cl-rocket)"'),
    C(150, 128, 26), C(150, 128, 15),
    D(`<path d="${ROCKET}"/>`),
  ],
  // panda
  [
    C(88, 78, 28), C(212, 78, 28), C(88, 78, 13), C(212, 78, 13),
    P('M150 262 L112 242 V284 Z'), P('M150 262 L188 242 V284 Z'),
    E(150, 155, 92, 82),
    P(ell(112, 146, 21, 28, 18)), P(ell(188, 146, 21, 28, -18)),
    E(150, 186, 16, 11),
    C(88, 198, 14), C(212, 198, 14),
    D('<circle class="w" cx="114" cy="146" r="9"/><circle class="w" cx="186" cy="146" r="9"/><circle class="f" cx="115" cy="147" r="4"/><circle class="f" cx="185" cy="147" r="4"/>'
      + '<path d="M150 197 V204 M136 206 Q143 215 150 204 Q157 215 164 206"/><circle class="w" cx="150" cy="262" r="8"/>'),
  ],
  // torta
  [
    E(150, 264, 128, 18),
    B(104, 66, 22, 50, 5), B(139, 66, 22, 50, 5), B(174, 66, 22, 50, 5),
    P(flame(115)), P(flame(150)), P(flame(185)),
    B(48, 182, 204, 80, 12),
    P('M48 194 C48 187 53 182 60 182 H240 C247 182 252 187 252 194 V206 C243 224 226 224 218 206 C209 224 193 224 184 206 C176 224 159 224 150 206 C141 224 124 224 116 206 C107 224 91 224 82 206 C74 224 57 224 48 206 Z'),
    B(84, 112, 132, 72, 12),
    P('M84 124 C84 117 89 112 96 112 H204 C211 112 216 117 216 124 V134 C208 150 191 150 183 134 C175 150 158 150 150 134 C142 150 125 150 117 134 C109 150 92 150 84 134 Z'),
    D('<circle class="f" cx="78" cy="242" r="3.5"/><circle class="f" cx="114" cy="248" r="3.5"/><circle class="f" cx="150" cy="240" r="3.5"/><circle class="f" cx="186" cy="248" r="3.5"/><circle class="f" cx="222" cy="242" r="3.5"/>'
      + '<circle class="f" cx="110" cy="166" r="3.5"/><circle class="f" cx="150" cy="170" r="3.5"/><circle class="f" cx="190" cy="166" r="3.5"/>'),
  ],
  // sladoled
  [
    `<defs><clipPath id="mi-cl-ice"><path d="${CONE}"/></clipPath></defs>`,
    P(star(48, 70, 21)), P(star(250, 196, 21)),
    P(CONE),
    D(`<g clip-path="url(#mi-cl-ice)"><path d="M118 172 L192 236 M98 186 L176 262 M182 172 L108 236 M202 186 L124 262"/></g><path d="${CONE}"/>`),
    C(114, 124, 42), C(186, 124, 42), C(150, 76, 42),
    C(150, 30, 15),
    B(86, 146, 128, 26, 12),
    D('<path d="M152 16 Q160 6 171 9"/><path d="M96 112 L104 104 M128 56 L137 50 M196 106 L205 112 M168 60 L176 68 M140 96 L150 92"/>'),
  ],
  // sunce s oblakom
  [
    P(cloud(168, 40, 0.75)),
    P(star(105, 105, 94, 64, 12)),
    C(105, 105, 58),
    D('<circle class="f" cx="88" cy="98" r="4.5"/><circle class="f" cx="122" cy="98" r="4.5"/><path d="M86 114 Q105 132 124 114"/>'),
    P(cloud(14, 215, 0.8)),
    P(cloud(110, 150, 1.7)),
    P(drop(150, 258, 11, 34)), P(drop(195, 258, 11, 34)), P(drop(240, 258, 11, 34)),
  ],
].map((parts) => parts.join(''));

export default {
  id: 'coloring', icon: '🖍️', color: '#FFD6A5',
  name: { hr: 'Bojanka', en: 'Colouring', de: 'Malen' },
  kinds: ['learner'],
  css: `
  .g-coloring .cw { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; --cell: 76px; --d: 300px; --cols: 4; }
  .g-coloring .cw.land { flex-direction: row; }
  .g-coloring .paper { position: relative; width: var(--d); height: var(--d); background: #fff; border-radius: 28px; box-shadow: var(--shadow); flex: none; }
  .g-coloring .cv { display: block; width: 100%; height: 100%; touch-action: none; }
  .g-coloring .cv [data-region] { fill: #fff; stroke: ${INK}; stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; cursor: pointer; transition: fill .18s; transform-box: fill-box; transform-origin: center; }
  .g-coloring .cv [data-region].pulse { animation: coloring-pulse .32s ease-out; }
  @keyframes coloring-pulse { 40% { transform: scale(1.07); } }
  .g-coloring .cv .det, .g-coloring .cv .det * { pointer-events: none; }
  .g-coloring .cv .det * { fill: none; stroke: ${INK}; stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
  .g-coloring .cv .det .f { fill: ${INK}; stroke: none; }
  .g-coloring .cv .det .w { fill: #fff; stroke-width: 4; }
  .g-coloring .pal { display: grid; grid-template-columns: repeat(var(--cols), var(--cell)); grid-auto-rows: var(--cell); gap: 12px; flex: none; }
  .g-coloring .sw { border: 4px solid #fff; border-radius: 32%; padding: 0; cursor: pointer; font: inherit; font-size: calc(var(--cell) * .5); line-height: 1; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 5px 0 rgba(43,43,82,.16), 0 8px 14px rgba(43,43,82,.14); transition: transform .12s, box-shadow .12s; touch-action: manipulation; }
  .g-coloring .sw.light { border-color: #d9d9e6; }
  .g-coloring .sw.tool { background: var(--card); }
  .g-coloring .sw.next { background: linear-gradient(180deg, #cfe9ff, #a7d3ff); }
  .g-coloring .sw:active { transform: scale(.93); }
  .g-coloring .sw.on { transform: scale(1.06); box-shadow: 0 0 0 3px #fff, 0 0 0 8px ${INK}; }
  .g-coloring .cdone { position: absolute; right: 6px; top: 6px; width: clamp(64px, calc(var(--d) * .16), 100px); height: clamp(64px, calc(var(--d) * .16), 100px); font-size: clamp(34px, calc(var(--d) * .09), 56px); z-index: 3; }
  .g-coloring .cdone[hidden] { display: none; }
  `,
  mount(stage, ctx) {
    const { h } = ctx;
    const colors = ((cat('colors') || {}).items || []).filter((c) => c.color);
    const hex = {};
    colors.forEach((c) => { hex[c.id] = c.color; });

    const order = shuffle(DRAWINGS.map((_, i) => i));
    const saved = DRAWINGS.map(() => ({})); // po crtezu: { regija: idBoje }
    let pos = 0;
    let tool = colors.length ? colors[0].id : 'eraser';
    let regs = [];
    let ended = false;
    let canFinish = false;

    const svg = h('svg', { class: 'cv', viewBox: '0 0 300 300' });
    const doneBtn = h('button', { class: 'btn round go cdone', type: 'button', 'aria-label': 'Gotovo', hidden: true }, '✅');
    const paper = h('div', { class: 'paper' }, svg, doneBtn);
    const pal = h('div', { class: 'pal' });
    const root = h('div', { class: 'cw' }, paper, pal);

    const buttons = {};
    const select = (id) => {
      tool = id;
      Object.keys(buttons).forEach((k) => buttons[k].classList.toggle('on', k === id));
    };
    const bounce = (el) => { el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing'); };

    colors.forEach((c) => {
      const b = h('button', { class: `sw${/^#f{6}$/i.test(c.color) ? ' light' : ''}`, type: 'button', 'aria-label': ctx.label(c.id), style: { background: c.color } });
      b.addEventListener('click', () => { ctx.sfx.tap(); select(c.id); ctx.sayWord(c.id); });
      buttons[c.id] = b;
      pal.append(b);
    });
    const eraser = h('button', { class: 'sw tool', type: 'button', 'aria-label': 'Gumica' }, '🧽');
    eraser.addEventListener('click', () => { ctx.sfx.whoosh(); select('eraser'); });
    buttons.eraser = eraser;
    const nextBtn = h('button', { class: 'sw tool next', type: 'button', 'aria-label': 'Drugi crtež' }, '➡️');
    nextBtn.addEventListener('click', () => {
      if (ended) return;
      ctx.sfx.whoosh();
      pos = (pos + 1) % order.length;
      draw();
    });
    pal.append(eraser, nextBtn);

    const update = () => {
      const n = Object.keys(saved[order[pos]]).length;
      const total = regs.length;
      ctx.progress(n, total);
      const ok = total > 0 && n >= Math.ceil(total * 0.6);
      if (ok && !canFinish) { doneBtn.hidden = false; doneBtn.classList.remove('pop-in'); void doneBtn.offsetWidth; doneBtn.classList.add('pop-in'); ctx.sfx.star(); }
      if (!ok) doneBtn.hidden = true;
      canFinish = ok;
    };

    const draw = () => {
      const fills = saved[order[pos]];
      svg.innerHTML = DRAWINGS[order[pos]];
      regs = [...svg.querySelectorAll('[data-region]')];
      regs.forEach((el, i) => {
        el.dataset.region = String(i);
        if (fills[i]) el.style.fill = hex[fills[i]];
      });
      svg.classList.remove('pop-in'); void svg.getBoundingClientRect(); svg.classList.add('pop-in');
      canFinish = false; doneBtn.hidden = true;
      update();
    };

    svg.addEventListener('pointerdown', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
      if (!el || ended) return;
      e.preventDefault();
      const fills = saved[order[pos]];
      const key = el.dataset.region;
      if (tool === 'eraser' || !hex[tool]) {
        if (fills[key]) { delete fills[key]; el.style.fill = ''; ctx.sfx.whoosh(); } else ctx.sfx.tap();
      } else {
        fills[key] = tool;
        el.style.fill = hex[tool];
        ctx.sfx.pop();
        ctx.sparkle(e.clientX, e.clientY, '✨');
      }
      el.classList.remove('pulse'); void el.getBoundingClientRect(); el.classList.add('pulse');
      update();
    });

    doneBtn.addEventListener('click', () => {
      if (ended || !canFinish) return;
      ended = true;
      ctx.sfx.star();
      bounce(paper);
      ctx.confetti(stage);
      ctx.after(1300, () => ctx.finish({ stars: 3 }));
    });

    const layout = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      if (!W || !H) return;
      const gap = 12;
      const land = W > H;
      let cols; let cell; let d;
      if (land) {
        cols = 2; cell = Math.floor((H - 5 * gap) / 6);
        if (cell < 60) { cols = 3; cell = Math.floor((H - 3 * gap) / 4); }
        cell = clamp(cell, 40, 104);
        d = Math.min(H - 4, W - cols * cell - (cols - 1) * gap - 14 - 12);
      } else {
        cols = 4; cell = clamp(Math.floor((W - 3 * gap - 8) / 4), 40, 96);
        d = Math.min(W - 4, H - 3 * cell - 2 * gap - 14 - 8);
      }
      root.classList.toggle('land', land);
      root.style.setProperty('--cols', String(cols));
      root.style.setProperty('--cell', `${cell}px`);
      root.style.setProperty('--d', `${Math.max(140, Math.floor(d))}px`);
    };

    stage.append(root);
    layout();
    select(tool);
    draw();
    window.addEventListener('resize', layout);
    ctx.after(60, layout);
    ctx.phrase('color');
    ctx.onRepeat(() => ctx.phrase('color'));
    return () => window.removeEventListener('resize', layout);
  },
};
