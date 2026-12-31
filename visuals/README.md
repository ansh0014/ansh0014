# Museum Marble visuals

Original Three.js scenes for Anshul's GitHub profile. The palette is `#0C0C0F`,
`#202023`, `#3F3F45`, `#C9C7C0`, and `#F5F4F0`; lighting uses interpolated shades.
The banner is an exploded server sculpture: compute layers, data channels and
satellite services. The city uses actual contribution geometry, folded into two
districts so individual buildings remain visible.

GitHub READMEs cannot execute Three.js, so the scenes are rendered into six-second,
72-frame GIFs. PNG alternatives are used for reduced-motion preferences. The
original Three.js source remains editable here.

## Render locally

```sh
python .github/scripts/style_city.py
cd visuals
npm ci
npx playwright-core install chromium
node render.mjs all
```

On Windows the renderer uses an installed Microsoft Edge automatically. Set
`BROWSER_PATH` to choose another Chromium executable. `node render.mjs all
--preview` writes single-frame previews to the ignored `.preview` directory.
The renderer serves files only on loopback and closes the browser/server afterward.

## Contribution updates

The existing upstream generator obtains the GitHub contribution calendar.
`style_city.py` exports each day's original contribution level and building height,
plus the actual contribution total and date range. No synthetic activity is added.
The language breakdown is excluded from the displayed city.

The workflow runs after profile-repository pushes, on a 15-minute schedule, on
manual runs, and on `contributions-updated` repository dispatches. Other
repositories are picked up by scheduled refreshes; instant cross-repository
updates require those repositories to send a dispatch. Scheduled execution and
GitHub contribution aggregation can be delayed.

Rendering is skipped on scheduled runs when the contribution geometry has not
changed. The banner is rendered locally when its design changes; it does not
need regeneration for contribution updates.
