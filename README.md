# The Seoul Bag

A K-beauty and pharmacy shopping planner for a trip to Seoul (2027 edition).

Answer three questions — concern, budget, neighbourhood — and the page draws a
short list from 13 Olive Young products and 8 Korean pharmacy over-the-counter
items, with won and dollar prices, a Korean pharmacist showcard you can show at
the counter, store and pharmacy hours, and a tax-refund receipt calculator.

The full 27-page kit is the paid PDF:
https://sangju5.gumroad.com/l/seoul-k-beauty-kit-2027

## Files

- `index.html` — page
- `styles.css` — styling
- `app.js` — recommendation engine, tax refund, rendering, unlocking
- `data.js` — every price, hour, exit and warning

Prices and opening hours were checked in Seoul on 12 December 2026.
This page is a preview of the kit; it is not a shop and takes no orders.

## Deploying

The site is served by GitHub Pages from the `main` branch root:
https://sangju-hue.github.io/seoul-bag/

To change a price or a line, edit `data.js`, then:

    git add -A && git commit -m "…" && git push origin main

Pages rebuilds within a minute. The launch code and its end time live in
`meta.promoCode`, `meta.promoUrl`, `meta.promoPriceUsd` and `meta.promoEnds`;
after `promoEnds` passes the page drops back to `meta.kitPriceUsd` on its own.

`meta.demoKey` is empty on purpose. With no `demoKey` and no `verifyEndpoint`,
the "Already purchased? Unlock" entry stays hidden, so the page is a free
preview that points at the PDF.
