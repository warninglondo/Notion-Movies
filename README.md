# Movie collection

Open index.html locally or serve the folder with `python3 -m http.server 8000` and visit http://localhost:8000. No build or dependencies are required.

## GitHub Pages and Notion

1. Upload index.html, style.css, movies.js, script.js and the posters directory to the root of your GitHub repository on main. Keep filenames and capitalization intact.
2. In Settings → Pages, select Deploy from a branch, main and / (root). Save and wait for the deployment to finish.
3. Copy the published HTTPS address shown under Pages. In Notion, type /embed, paste that address and choose Embed link. Try 1050 × 420 px first. Pages content may be public even when the Notion page is private.

## Collection

Save a 2:3 JPEG in posters and append an object to the movies.js array, separating entries with commas.

```js
{title:"Film title", year:2026, director:"Director name", poster:"./posters/film.jpg"}
```

The first entry starts in the center. The list wraps in both directions. Keep enough entries to cover the widest embed to avoid empty edges. The sample artwork comes from [TMDB](https://www.themoviedb.org/) and belongs to its respective owners. Use artwork you have permission to publish. This product uses the TMDB API but is not endorsed or certified by TMDB.

## Controls

Drag, swipe, scroll horizontally or use Shift + wheel. Vertical gestures remain available to the parent page. Tab into the collection, use left/right arrows to browse and Enter or Space to open the center film. Click any poster to open it. Click anywhere or press Escape to return.

## Tuning

Edit config at the top of script.js. Height and widthLimit are fractions of the embed. Perspective and gap use poster widths. Larger perspective values flatten the trapezoid. Angle and edgeAngle are degrees. edgeScale controls apparent height by moving outer cases back in Z. thickness sets physical depth as a fraction of case width (default 0.115). Each case has six CSS faces that rotate together. Speed multiplies pointer and wheel input. Momentum is the drag velocity decay time in milliseconds. Fade is the percentage of each side masked to white. Duration is the expansion time in milliseconds. overlayDuration controls the white fade in milliseconds. Reduced motion skips the transition and drag inertia.
