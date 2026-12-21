// Roditeljski kutak: napredak, postavke zvuka, obiteljske slike, brisanje napretka.
import * as audio from './audio.js';
import * as store from './store.js';
import { state, save } from './store.js';
import { h } from './ui.js';
import * as W from './words.js';

const PEOPLE_LABEL = { izi: 'Izi', niko: 'Niko', mom: 'Mama', dad: 'Tata', grandma: 'Baka', grandpa: 'Djed' };
const PEOPLE_EMOJI = { izi: '👧', niko: '👦', mom: '👩', dad: '👨', grandma: '👵', grandpa: '👴' };

export function openParents({ onClose }) {
  const app = document.getElementById('app');
  audio.stopVoice();

  const render = () => {
    const kids = ['izi', 'niko'].map((id) => childCard(state.children[id], render));
    const node = h('div', { class: 'screen parents' },
      h('div', { class: 'topbar' },
        h('button', { class: 'btn round', type: 'button', onclick: onClose }, '⬅️'),
        h('div', { class: 'title' }, 'Za roditelje')),
      kids,
      h('h2', null, 'Zvuk'),
      h('div', { class: 'card' },
        toggle('Glazba u pozadini', state.settings.music, (v) => { state.settings.music = v; save(); audio.configure({ music: v }); }),
        toggle('Zvučni efekti', state.settings.sfx, (v) => { state.settings.sfx = v; save(); audio.configure({ sfx: v }); }),
        h('div', { class: 'prow' }, h('label', null, 'Brzina govora'),
          [['Sporije', 0.85], ['Normalno', 1], ['Brže', 1.15]].map(([name, r]) => h('button', {
            class: `btn text ${state.settings.rate === r ? 'go' : ''}`, type: 'button',
            onclick: () => { state.settings.rate = r; save(); audio.configure({ rate: r }); audio.say('hr', 'Bravo!'); render(); },
          }, name)))),
      h('h2', null, 'Obiteljske slike'),
      photosCard(render),
      h('p', { class: 'note' }, 'Mala igraonica 2. Napredak i slike ostaju samo na ovom uređaju.'));
    app.className = 'app';
    app.replaceChildren(node);
  };
  render();
}

function toggle(name, value, onChange) {
  const b = h('button', { class: `btn text ${value ? 'go' : ''}`, type: 'button' }, value ? 'Uključeno' : 'Isključeno');
  b.onclick = () => { value = !value; b.textContent = value ? 'Uključeno' : 'Isključeno'; b.classList.toggle('go', value); onChange(value); };
  return h('div', { class: 'prow' }, h('label', null, name), b);
}

function childCard(c, render) {
  const known = (cat) => cat.items.filter((i) => store.wordLevel(c, i.id) === 2).length;
  const learning = Object.keys(c.words).filter((id) => store.wordLevel(c, id) === 1);
  const hard = Object.entries(c.words).filter(([, w]) => w.bad >= 2 && w.bad > w.ok).map(([id]) => W.label(id, 'hr')).slice(0, 8);
  const totalKnown = Object.keys(c.words).filter((id) => store.wordLevel(c, id) === 2).length;
  const bars = c.kind === 'learner' ? W.cats.filter((k) => k.items.some((i) => c.words[i.id])).map((k) => h('div', { class: 'catbar' },
    h('span', null, `${k.icon} ${W.catName(k.id, 'hr')}`),
    h('i', null, h('u', { style: { width: `${(100 * known(k)) / k.items.length}%` } })),
    h('span', null, `${known(k)}/${k.items.length}`))) : [];
  let armed = false;
  const del = h('button', { class: 'btn text danger', type: 'button' }, `Obriši napredak (${c.name})`);
  del.onclick = () => {
    if (!armed) { armed = true; del.classList.add('armed'); del.textContent = 'Sigurno? Dodirni opet'; setTimeout(() => { armed = false; del.classList.remove('armed'); del.textContent = `Obriši napredak (${c.name})`; }, 4000); return; }
    store.resetChild(c.id); render();
  };
  return [
    h('h2', null, `${c.name} · ${c.kind === 'toddler' ? 'mališan (igre bez pogrešaka)' : 'uči i igra'}`),
    h('div', { class: 'card' },
      h('div', { class: 'pstat' },
        h('div', null, h('b', null, `⭐ ${c.stars}`), 'zvjezdica'),
        h('div', null, h('b', null, `🔥 ${store.streakDays(c)}`), 'dana zaredom'),
        h('div', null, h('b', null, `📒 ${c.stickers.length}`), 'naljepnica')),
      c.kind === 'learner' ? h('p', null, `Zna ${totalKnown} riječi, još uči ${learning.length}.`) : null,
      hard.length ? h('p', { class: 'note' }, `Gdje zapinje: ${hard.join(', ')}`) : null,
      bars,
      del),
  ];
}

function photosCard(render) {
  const loc = store.localPhotos();
  const person = (id) => {
    const src = store.photos.people[id];
    const input = h('input', { type: 'file', accept: 'image/*' });
    input.onchange = async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try {
        const data = await store.fileToSquare(f);
        if (!store.setLocalPhoto(id, data)) alert('Nema mjesta za još slika na ovom uređaju.');
        await store.initPhotos(); render();
      } catch { alert('Slika se nije mogla učitati.'); }
    };
    const ph = h('label', { class: 'ph' }, src ? h('img', { src, alt: '' }) : PEOPLE_EMOJI[id], input);
    const rm = loc.people[id] ? h('button', { class: 'btn text', type: 'button', onclick: async () => { store.setLocalPhoto(id, null); await store.initPhotos(); render(); } }, 'Makni') : null;
    return h('div', { class: 'person' }, ph, PEOPLE_LABEL[id], rm);
  };
  const addInput = h('input', { type: 'file', accept: 'image/*', multiple: true });
  addInput.onchange = async () => {
    for (const f of addInput.files || []) {
      try { if (!store.setLocalPhoto(null, await store.fileToSquare(f, 640))) { alert('Nema mjesta za još slika.'); break; } } catch { /* preskoci */ }
    }
    await store.initPhotos(); render();
  };
  const extras = (loc.extra || []).map((src, i) => h('div', { class: 'person' },
    h('div', { class: 'ph' }, h('img', { src, alt: '' })),
    h('button', { class: 'btn text', type: 'button', onclick: async () => { store.removeLocalExtra(i); await store.initPhotos(); render(); } }, 'Makni')));
  return h('div', { class: 'card' },
    h('p', { class: 'note' }, 'Dodirni krug i izaberi sliku. Lica se pojavljuju na odabiru djeteta, u Parovima, Slagalici i kod riječi mama, tata, baka, djed, brat i sestra. Slike se spremaju samo na ovaj uređaj.'),
    h('div', { class: 'people' }, store.PEOPLE.map(person)),
    h('h2', null, 'Još obiteljskih slika (za Slagalicu i Parove)'),
    h('div', { class: 'people' }, extras, h('div', { class: 'person' }, h('label', { class: 'ph' }, '➕', addInput), 'Dodaj')));
}
