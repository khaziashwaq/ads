# Ad waste finder

A website with a free Google Ads waste finder and a paid agency report ($19, one payment per change log).

## Launch, step by step

### 1. Say who you are
Fill in `OWNER` and `CONTACT_EMAIL` in `lib/config.js`. Then read `app/terms` and `app/privacy`, and change anything that isn't true for you, such as the 14-day refund.

### 2. Test it with your own files
Open a real search terms report and a real change history file from Google Ads, and check the numbers against what Google shows. Do this **before your first sale** (see "One rule" below).

### 3. Put it online
1. On vercel.com, choose Add New, then Project, and pick this repository. Keep the settings it suggests.
2. Every push to the main branch now updates the site.

Vercel's free plan is for non-commercial use. You need its Pro plan once you charge customers.

### 4. Turn on test payments (Dodo Payments)
1. Sign up at dodopayments.com and stay in test mode.
2. Create a one-time product priced at $19. If you change the price, change `PRICE` in `lib/config.js` too.
3. Create an API key.
4. In Vercel, open the project's Settings, then Environment Variables, and add:

| Name | Value |
| --- | --- |
| `DODO_PAYMENTS_API_KEY` | your API key |
| `DODO_PRODUCT_ID` | the product's ID, `pdt_...` |
| `DODO_MODE` | `test` |
| `SITE_URL` | your address, such as `https://your-site.com` |

5. Redeploy. New values only count after a new deploy. A yellow strip shows that you're in test mode.
6. Buy a report with one of Dodo's test cards and check that it opens.

### 5. Go live
1. Finish Dodo's verification.
2. Create the product and key again in live mode, replace both values, set `DODO_MODE` to `live`, and redeploy. The yellow strip goes away.
3. Copy `.env.example` to `.env.local`, put the live values in, and run `npm run launch-check`. It checks your details and that Dodo charges the price shown on the site.
4. Buy one report yourself with a real card, then refund it in Dodo.

Never paste your API key into a chat or commit it to GitHub.

## Run it on your computer
Install Node.js 22 from nodejs.org, then run `npm install` and `npm run dev`, and open http://localhost:3000. With no payment keys set, the Pay button unlocks the report for free so you can test. A live site with no keys shows "not on sale yet" instead.

## Checks
- `npm test`: reading files, judging searches, building reports, payment rules
- `npm run test:site`: a real browser on desktop and phone sizes, including buying a report from a stand-in for Dodo. Run `npx playwright install chromium` once first.
- GitHub runs both on every push.

## One rule
There is no database. Each payment carries a fingerprint of the change log it was bought for, so one payment unlocks one log.

This means that **after your first sale, changing how `lib/ads.js` reads change logs can lock customers out of reports they paid for**. The "payment fingerprints never change" test guards the example log. If it fails, undo the change.

## Where things are
- `lib/config.js`: name, price, contact
- `app/tool.jsx`: the page people use
- `lib/ads.js`: reads the files and spots waste
- `lib/report.js`: builds the paid report (server only)
- `lib/dodo.js`: payments
- `next.config.mjs`: security settings. If you add a tool such as analytics, allow its address there, and update the privacy page.
