# SmartDeck

Design decks and porches for US projects, right in the browser.

Open `index.html` in any browser (no build step), or use the installed app. English and Spanish.

## Features

- Shapes: rectangle, L-shape, cut corners, wraparound (around a house corner), two or three levels, and decks around above-ground or in-ground pools.
- Second-story decks: 1, 2 or 3-story house, knee braces on tall posts, and stair landings when a flight would rise more than 151".
- Open deck, covered porch (shed roof, optional screen) or pergola; attached or freestanding.
- Set width, depth, deck height and footing (frost) depth in feet and inches.
- Pick decking: pressure-treated pine, western red cedar, standard or premium capped composite, cellular PVC, or ipe, with board direction and joist spacing.
- Picture-frame border with two-tone color, railing (wood, composite, aluminum, cable), stairs on any side, LED lighting and skirting.
- State selector with typical frost depth and snow-load warnings.
- Board cut list: boards to order by length, pieces per row with seams on joists, and waste.
- Saved projects with client info, duplicate, and side-by-side comparison.
- Settings: company name, license, logo, labor rates, overhead and profit, deposit and terms.
- Printable client quote (save as PDF) with plan, 3D image, scope of work, price, and client signature.
- See a 2D framing plan (joists, beams, posts, footings) and a rotatable 3D model (three.js r128 from cdnjs).
- Elevations (front, side) and sections A-A and B-B drawn to scale from the 3D model for every style, with levels, dimensions and a section key.
- Construction details: ledger, beam and post, footing, guard post, stairs and decking.
- Get a materials list with editable unit prices, sales tax, optional labor, and a copy-to-spreadsheet button.
- Read code notes based on the 2021 IRC (guards, stairs, ledger, permits, frost line).

Projects, settings and price overrides are saved in the browser's localStorage.

## Code layout

- `js/data.js` materials, prices, spans, states, presets
- `js/engine.js` design to framing, stairs, railings, materials, cut list, notes
- `js/plan.js` 2D framing plan (SVG)
- `js/view3d.js` 3D model (three.js)
- `js/elev.js` elevations and sections
- `js/details.js` construction details
- `js/quote.js` client quote
- `js/i18n.js` English and Spanish text
- `js/app.js` UI, projects, settings, install

## Disclaimer

Spans, beam sizes and footing sizes are approximate (No. 2 Southern Yellow Pine, 40 psf live load, 1,500 psf soil) and prices are rough 2026 US averages. Local codes, snow and wind loads, and permit rules vary by city and county. Confirm with your building department or an engineer before building.

## Install as an app

SmartDeck is a Progressive Web App. When served over HTTPS (for example GitHub Pages), the **Install app** button in the header installs it on Chrome, Edge and Android. On iPhone or iPad, use Safari's Share button and choose **Add to Home Screen**. After the first visit it also works offline.
