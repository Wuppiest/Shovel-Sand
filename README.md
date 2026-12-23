# Shovel Sand

Eine Wüste. Ein Teelöffel. Ein Geysir. Browserspiel in einer einzigen Datei: `index.html`.

**Spielen:** https://wuppiest.github.io/Shovel-Sand/

| Taste | Aktion |
| --- | --- |
| WASD, Umschalt, Leertaste | Laufen, rennen, springen |
| Maus oder Wischen | Umsehen |
| Linksklick oder F | Schaufeln und auskippen |
| E / B | Benutzen / Laden |
| 1–9, Mausrad | Werkzeug wechseln |
| T / C / P | Teleporter / Sammlung / Pause |

Am Handy: Stick links zum Laufen (bis zum Rand rennen), wischen zum Umsehen, Knöpfe rechts für den Rest.

## Entwickeln

`index.html` wird aus `src/` gebaut, also dort ändern und nicht in der fertigen Datei.

```
npm install
npm run build   # baut index.html
npm run tune    # rechnet die Preise neu aus (src/prices.js)
npm run sim     # simuliert die Spieldauer
```

Wie lange das Spiel dauert, regelt `PACE` in `src/balance.js`: doppelt so hoch heißt halb so lang.
Werkzeuge, Upgrades und Wüstengrößen stehen in `src/balance.js`, alle Texte in `src/i18n.js`.
