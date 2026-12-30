# Enfilade gallery

Thirty-five pictures by painters made of code, and a new one every day. Everything is drawn in the visitor's browser: no server, no build step, no image files.

- `art.js`, `art2.js`, `art3.js`: the painters, the Allhours style and the finishes
- `works.js`: rooms, labels and the daily picture (chosen by the date alone)
- `site.js`: the page, downloads and commissions
- `walk.js`: the 3D rooms, using three.js (`three.min.js`, MIT licence)
- `worker.js`: paints in the background

To run it locally: `python3 -m http.server`, then open http://localhost:8000.

In `works.js`, do not reorder or extend `DAILY` or `WEAR`: every past daily picture depends on them.
