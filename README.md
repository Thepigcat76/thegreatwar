# The Great War, 1914: Israel edition

A turn-based WWI strategy game in an alternate history where the Kingdom of Israel is a great power.
It runs entirely in the browser as a single HTML page.

## Play

Open `index.html` in a browser. It needs an internet connection the first time, for the map library
(d3-delaunay from cdn.jsdelivr.net) and the fonts.

## Edit

Don't edit `index.html` directly; it is generated. Edit the files in `src/`, then run:

```
python3 build.py
```

| File | What's in it |
|---|---|
| `src/shell.html` | Page layout, CSS, overlays (start screen, help, end screen) |
| `src/mapdata.js` | Provinces (owner, industry, troops, capital), sea polygons, sea lanes, Voronoi map builder |
| `src/game.js` | Rules, nations and superpowers, difficulty, terrain and resources, AI, turn flow, rendering, UI |
