// Loaded into the test server only. Answers in place of Dodo Payments, so tests never touch the network.
const real = globalThis.fetch, payments = new Map();
let n = 0;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, init) => {
  const u = new URL(url?.url ?? url);
  if (u.hostname !== 'test.dodopayments.com') return real(url, init);
  if (u.pathname === '/checkouts') {
    const b = JSON.parse(init.body), id = `pay_test${String(++n).padStart(6, '0')}`;
    payments.set(id, { payment_id: id, status: 'succeeded', refund_status: null, metadata: b.metadata, product_cart: b.product_cart });
    return json({ session_id: 'cks_test', checkout_url: `${b.return_url}?payment_id=${id}&status=succeeded&email=buyer%40example.com` });
  }
  const p = payments.get(u.pathname.split('/').pop());
  return p ? json(p) : json({ message: 'not found' }, 404);
};
