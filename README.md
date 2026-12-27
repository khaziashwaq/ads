# Ad waste finder

A website with a free Google Ads waste finder and a paid agency report ($19, one payment per change log).

## Try it on your computer
1. Install Node.js 20.9 or newer from nodejs.org.
2. Open a terminal in this folder and run `npm install`, then `npm run dev`.
3. Open http://localhost:3000. With no payment keys set, the Pay button unlocks the report for free so you can test.

## Before you put it online
Open `lib/config.js` and fill in your name and contact email. Read the pages in `app/terms` and `app/privacy`, and change anything that isn't true for you, such as the 14-day refund.

## Put it online
1. Run `npx vercel` in this folder and follow the questions.
2. In Vercel, open the project's Settings, then Environment Variables. Add the four values from `.env.example`.
3. Run `npx vercel --prod`.

Vercel's free plan is for non-commercial use. You need its Pro plan once you charge customers.

## Turn on payments (Dodo Payments)
1. Sign up at dodopayments.com and stay in test mode.
2. Create a one-time product priced at $19. Copy its ID (`pdt_...`) into `DODO_PRODUCT_ID`.
3. Create an API key and put it in `DODO_PAYMENTS_API_KEY`. Keep `DODO_MODE=test`.
4. Make a test purchase on your site and check that the report opens.
5. Finish Dodo's verification. Then create the product and key again in live mode, replace both values, set `DODO_MODE=live`, and run `npx vercel --prod` again.

Never paste your API key into a chat or commit it to GitHub.

## Where things are
- `app/tool.jsx`: the page people use
- `lib/ads.js`: reads the files and spots waste
- `lib/report.js`: builds the paid report (server only)
- `lib/dodo.js`: payments
- `npm test`: runs the checks

There is no database. Each payment carries a fingerprint of the change log it was bought for, so one payment unlocks one log.
