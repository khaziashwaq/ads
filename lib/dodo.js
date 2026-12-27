// Talks to Dodo Payments. The key never reaches the browser.
const key = process.env.DODO_PAYMENTS_API_KEY?.trim();
export const PRODUCT = process.env.DODO_PRODUCT_ID?.trim();
const live = process.env.DODO_MODE?.trim().toLowerCase() === 'live';
export const ready = Boolean(key && PRODUCT);
// On your own computer, with no keys set, the Pay button unlocks the report for free so you can test.
export const demo = !ready && process.env.NODE_ENV !== 'production';
// 'live' takes real money, 'test' takes Dodo's test cards, 'demo' is free on your computer, 'off' hides the Pay button.
export const mode = ready ? (live ? 'live' : 'test') : demo ? 'demo' : 'off';
const base = live ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';

async function call(path, init = {}) {
  const r = await fetch(base + path, {
    ...init, cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  });
  if (!r.ok) { const e = new Error(`Dodo Payments answered ${r.status}`); e.status = r.status; throw e; }
  return r.json();
}
export const createCheckout = (print, returnUrl) => call('/checkouts', {
  method: 'POST',
  body: JSON.stringify({ product_cart: [{ product_id: PRODUCT, quantity: 1 }], return_url: returnUrl, cancel_url: returnUrl + '?back=1', metadata: { log: print } }),
});
export const getPayment = id => call('/payments/' + encodeURIComponent(id));
export const getProduct = () => call('/products/' + encodeURIComponent(PRODUCT));

// 'ok', 'wait' (still processing) or 'no', with the reason in plain words.
export function judgePayment(p, print, product) {
  if (p.metadata?.log !== print) return ['no', 'This payment is for a different change log. Open the file you paid for, or buy a report for this one.'];
  if (!p.product_cart?.some(x => x.product_id === product)) return ['no', 'This payment is for something else.'];
  if (p.refund_status === 'full') return ['no', 'This payment was refunded.'];
  if (p.status === 'succeeded') return ['ok', ''];
  if (p.status === 'processing' || p.status?.startsWith('requires_')) return ['wait', 'The payment hasn’t gone through yet. Wait a minute, then check again.'];
  return ['no', 'The payment didn’t go through. You can try again.'];
}
