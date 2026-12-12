# Label Lens

Scan a food barcode, see which ingredients to avoid, and get healthier alternatives sold in India.

## Run it on your computer
    cd label-lens
    python3 -m http.server 8000
Open http://localhost:8000. The camera only works on `localhost` or an `https://` address.

## Put it on your phone
Host the folder on any free static host with HTTPS (GitHub Pages, Netlify, Cloudflare Pages),
open the link in Chrome on your phone, then use "Add to Home screen".

## Files
- `js/rules.js`: what counts as bad, caution or good. Edit to change the flags.
- `js/swaps.js`: hand-picked healthier swaps per food type. Add your own.
- `js/analyze.js`: splits the ingredient list, finds INS/E numbers, works out the score.
- `js/api.js`: data sources (your own added products, then Open Food Facts). New sources go in the `sources` list.
- `js/app.js`: screens, scanner, label photo reader.

Product data: Open Food Facts (ODbL). Scores are an estimate, not medical advice.
