# Mala igraonica 2

Igraonica za Izi (uci i igra) i Niku (malisan). Vanilla JS, bez builda, radi offline (PWA).

- Pokretanje lokalno: `python -m http.server 8766` pa http://localhost:8766
- Nova igra: datoteka u `js/games/` (ugovor u `tools/BRIEF.md`) + upis u `js/games/index.js`
- Prije objave: `node tools/build-sw.cjs` (osvjezi popis datoteka za offline)
- Glas: snimke u `audio/` (mapa tekst -> datoteka u `js/data.gen.js`, pravi je `tools/gen-data.cjs`)
- Obiteljske slike: `photos/manifest.json` (`people`: izi, niko, mom, dad, grandma, grandpa; `extra`: ostale) ili
  roditeljski kutak (lokot 3 sekunde) — tada ostaju samo na uredjaju
