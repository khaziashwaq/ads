// Talks to Dodo Payments. The key never reaches the browser.
const key = process.env.DODO_PAYMENTS_API_KEY;
export const PRODUCT = process.env.DODO_PRODUCT_ID;
export const ready = Boolean(key && PRODUCT);
// On your own computer, with no keys set, the Pay button unlocks the report for free so you can test.
export const demo = !ready && process.env.NODE_ENV !== 'production';
const base = process.env.DODO_MODE === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';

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

// 'ok', 'wait' (still processing) or 'no', with the reason in plain words.
export function judgePayment(p, print, product) {
  if (p.metadata?.log !== print) return ['no', 'This payment is for a different change log. Open the file you paid for, or buy a report for this one.'];
  if (!p.product_cart?.some(x => x.product_id === product)) return ['no', 'This payment is for something else.'];
  if (p.refund_status === 'full') return ['no', 'This payment was refunded.'];
  if (p.status === 'succeeded') return ['ok', ''];
  if (p.status === 'processing' || p.status?.startsWith('requires_')) return ['wait', 'The payment hasn’t gone through yet. Wait a minute, then check again.'];
  return ['no', 'The payment didn’t go through. You can try again.'];
}
