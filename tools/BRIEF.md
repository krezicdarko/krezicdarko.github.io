# Mala igraonica 2 — upute za pisanje igre (modul u js/games/)

Djecja PWA (vanilla ES moduli, bez builda, bez ovisnosti, radi offline). Djeca: **Izi (4 god., `kind: 'learner'`)** i
**Niko (malisan 1-2 god., `kind: 'toddler'`)**. Djeca NE CITAJU: sve ide slikom, zvukom i glasom. Uredjaji: iPad (oba
polozaja) i mobitel (375x812 uspravno). Dodir = pointer eventi.

Prvo procitaj: `js/main.js` (funkcija `runGame` — tu je cijeli `ctx`), `js/ui.js`, `js/words.js`, `css/app.css`
(zajednicke klase: `.choice`, `.pop-in`, `.boing`, `.shake`, `.wiggle`, `.glow`, `.card`, `.btn round go`),
i uzore `js/games/lesson.js`, `memory.js`, `balloons.js`.

## Ugovor modula
```js
export default {
  id: 'feed',                 // = ime datoteke; stage dobije klasu .g-<id>
  icon: '🐻', color: '#FFE3B3',
  name: { hr: 'Nahrani', en: 'Feed', de: 'Füttern' },
  kinds: ['learner'],         // i/ili 'toddler'
  free: true,                 // SAMO za slobodnu igru bez kraja (malisani, glazba): nema razina, nije u Miksu
  css: `.g-feed .x { ... }`,  // sav CSS igre, uvijek pod .g-<id>
  mount(stage, ctx) { ...; return () => { /* gasenje: cancelAnimationFrame, listeneri na window */ }; },
};
```
`stage` je flex stupac (centriran), `position: relative; overflow: hidden`, zauzima sav prostor ispod trake.

## ctx (vidi runGame)
- `ctx.lang`, `ctx.kind`, `ctx.level` (1..3, tezina; raste sama nakon dvije ciste pobjede), `ctx.child`, `ctx.stage`
- glas (vraca Promise; SNIMKE postoje samo za ovo — NE izmisljaj nove recenice kroz `ctx.say`, zvuce lose):
  `ctx.sayWord(id)` rijec · `ctx.ask(id)` "Gdje je X?" · `ctx.please(id)` "Molim X!" (sam pada na ask) ·
  `ctx.yum(id)` "X. Fino!" · `ctx.sound(id)` glasanje (kljucevi u `SOUNDS` u words.js) ·
  `ctx.phrase(key)` (kljucevi u `PHRASES`) · `ctx.praise()` · `ctx.tryAgain()`
- `ctx.label(id)` tekst rijeci, `ctx.item(id)`
- `ctx.sfx`: tap, pop, ok, bad, whoosh, flip, coin, drop, win, star, note(n), freq(hz), drum('kick'|'snare'|'hat'|'tom'|'bell'|'shaker')
- `ctx.good(id?)` tocno (zvuk + statistika) · `ctx.miss(id?)` pogresno · `ctx.progress(done, total)` traka
- `ctx.onRepeat(fn)` gumb zvucnika (ponovi pitanje)
- vrijeme: `ctx.after(ms, fn)`, `ctx.every(ms, fn)`, `await ctx.wait(ms)` — sami se gase; nakon svakog `await` provjeri `ctx.alive()`
- `ctx.finish()` kraj (zvjezdice iz broja pogresaka) ili `ctx.finish({ stars: 1..3 })`. Jedna partija = 6-8 rundi, 1-2 minute.
- crtanje: `ctx.art(item, size)` (emoji / boja / oblik / broj / slika), `ctx.h(tag, attrs, ...djeca)`, `ctx.panko(mood, size)`,
  `ctx.confetti(el)`, `ctx.sparkle(x, y, emoji)`
- iz `../ui.js`: `shuffle, sample, pick, rnd, rndInt, clamp, wait, draggable(el, {start, move, end})`
- iz `../words.js`: `cats, cat(id), emojiItems([catId...]), ITEMS, SOUNDS, familyFaces(), allPhotos()`
  - rijeci s id-jem: 20 kategorija (animals, colors, numbers n1..n10, fruit, shapes, body, family, vehicles, food, clothes,
    weather, home, toys, feelings, actions, outside, meals, places, table, schoolkit) + broccoli, cucumber, greenApple,
    eggplant, blueberries, panda, unicorn, bottle, shoe
  - `familyFaces()` -> `[{ id, src, word, name }]` (lica obitelji; MOZE BITI PRAZNO — uvijek imaj rezervu bez slika)
  - `allPhotos()` -> lista src-ova svih obiteljskih slika (moze biti prazna)

## Pravila
- Mijenjaj SAMO svoje datoteke u `js/games/`. Ne diraj `index.js`, `main.js`, css. Ako ti nesto fali u jezgri, napisi u izvjestaju.
- Velike mete (min ~72px), bez sitnog teksta, bez kazni: pogresan dodir = blagi shake + `ctx.miss`, nikad kraj igre.
- Velicine racunaj iz `stage.clientWidth/clientHeight`; mora stati na 375x812 i na iPad polozeno (1180x820).
- Svaki dodir odmah da zvuk/animaciju. Puno "soka": pop-in, boing, iskrice, konfeti na kraju runde.
- Bez mreze, bez vanjskih fontova/slika. Bez `alert`. Bez teksta na engleskom u UI-ju.
- Provjera: `node --check js/games/<id>.js` za svaku datoteku. NE koristi preglednik (dijeljen je) — pazljivo procitaj svoj kod.
- Izvjestaj: popis datoteka, kratko sto svaka igra radi po razini, i sto nisi mogao provjeriti.
