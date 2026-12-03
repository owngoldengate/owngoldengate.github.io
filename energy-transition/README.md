# The energy transition, in three charts

INFO 3402 Portfolio Project 2. Owen McMahon.

| Question | File | Technique |
|---|---|---|
| 1. How has the energy mix changed since 1965? | `js/q1-svg.js` | Stacked area chart, plain SVG DOM calls, no libraries |
| 2. Which countries are moving to renewables fastest? | `js/q2-canvas.js` | Heatmap drawn on HTML Canvas, no libraries |
| 3. Do the biggest electricity users run the cleanest grids? | `js/q3-d3.js` | Animated bubble scatter with D3.js v7 |

Data: Our World in Data `owid-energy-data.csv` (https://github.com/owid/energy-data).
`scripts/prep_data.py` turns the CSV into `data/energy.json`:

    python3 scripts/prep_data.py owid-energy-data.csv data/energy.json

The page fetches its JSON, so it has to be served over HTTP (GitHub Pages works). Opening the
file directly with file:// won't load the data. For a local preview, run
`python3 -m http.server` in this folder and open http://localhost:8000.

Theme colors and fonts live at the top of `css/style.css`; change them to match the main site.
