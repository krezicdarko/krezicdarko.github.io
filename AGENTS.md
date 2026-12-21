# Za AI agente (Grok / Cursor / Claude) — PROCITAJ PRIJE BILO KAKVE IZMJENE

Od 21.12.2026. ovaj repo sadrzi **izvorni kod** Male igraonice 2, ne vise gotov build.

- **NE radi "Redeploy" starog builda** (`assets/index-*.js`, stari `sw.js`). To bi pregazilo novu verziju.
  Stari izvor (React/Vite, izvan ovog repoa) je napusten.
- Nema build koraka: vanilla JS ES moduli. Sto je u `main` grani, to GitHub Pages posluzuje.
- Lokalno pokretanje: `node tools/serve.cjs` pa http://localhost:8767
- Nova igra: datoteka u `js/games/` po ugovoru iz `tools/BRIEF.md` + upis u `js/games/index.js`.
- Prije svakog pusha: `node tools/build-sw.cjs` (osvjezi popis datoteka za offline rad).
- Glasovne snimke su u `audio/`, mapa tekst -> datoteka u `js/data.gen.js`. Ne izmisljaj nove izgovorene
  recenice bez snimke (padaju na glas uredjaja i zvuce lose).
- Slike djece i obitelji NE idu u ovaj repo (javan je). Dodaju se na uredjaju kroz roditeljski kutak.
- Djeca: Izi (uci i igra, `learner`), Niko (malisan, `toddler`). Napredak je u localStorage (`mi2-state`).
