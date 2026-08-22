# Lawn & Yard Care — AI Photo Estimator

This is a real mobile-first website starter for Lawn & Yard Care.

## Included

- Manual estimator that works without AI.
- Exact pricing from the supplied menu.
- Optional OpenAI photo analysis.
- Server-side API key handling.
- Yard-photo upload from Android camera/gallery.
- AI identifies visible work and size tiers.
- The server applies your prices; the AI does not invent prices.
- Example work photo included.

## Pricing configured

- Mowing & edging: $25 weekly / $52.50 bi-weekly / $80 monthly
- Bush trimming: $15 medium / $25 large per visit
- Weed removal: $15 small / $35 medium / $45 large per visit
- Leaf raking: $15 small / $35 medium / $50 large per visit
- Blowing surfaces: $15 medium / $30 large per visit
- Seasonal cleanup: $125 one time

## Run locally

1. Install Node.js 20+.
2. Open a terminal in this folder.
3. Run:
   npm install
4. Copy `.env.example` to `.env`.
5. Put your OpenAI API key in `.env` as `OPENAI_API_KEY=...`.
6. Run:
   npm start
7. Open `http://localhost:3000`.

Never put the API key in `public/index.html` or any browser-side JavaScript.

## Deployment

Deploy the Node/Express project to a server host that supports Node.js. Add `OPENAI_API_KEY` as a server environment variable in the host's secret/environment settings. Do not upload `.env`.

The AI endpoint is `/api/estimate`. The manual calculator does not depend on OpenAI.

## Important

Photo estimates are estimates, not guarantees. The site is intentionally conservative: the AI can only select services from your menu and the server calculates the dollar amount from your fixed prices.
