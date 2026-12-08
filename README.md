# SmartDeck

Design decks and porches for US projects, right in the browser.

Open `index.html` in any browser (no build step). The app lets you:

- Choose an open deck or a covered porch, attached to the house or freestanding.
- Set width, depth, deck height and footing (frost) depth in feet and inches.
- Pick decking: pressure-treated pine, western red cedar, standard or premium capped composite, cellular PVC, or ipe, with board direction and joist spacing.
- Add railing (wood, composite, aluminum, cable) and front stairs.
- See a 2D framing plan (joists, beams, posts, footings) and a rotatable 3D model (three.js r128 from cdnjs).
- Get a materials list with editable unit prices, sales tax, optional labor, and a copy-to-spreadsheet button.
- Read code notes based on the 2021 IRC (guards, stairs, ledger, permits, frost line).

Inputs and price overrides are saved in the browser's localStorage.

## Disclaimer

Spans, beam sizes and footing sizes are approximate (No. 2 Southern Yellow Pine, 40 psf live load, 1,500 psf soil) and prices are rough 2026 US averages. Local codes, snow and wind loads, and permit rules vary by city and county. Confirm with your building department or an engineer before building.

## Install as an app

SmartDeck is a Progressive Web App. When served over HTTPS (for example GitHub Pages), the **Install app** button in the header installs it on Chrome, Edge and Android. On iPhone or iPad, use Safari's Share button and choose **Add to Home Screen**. After the first visit it also works offline.
