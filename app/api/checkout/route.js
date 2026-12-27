import { checkLog, fingerprint } from '../../../lib/report.js';
import { createCheckout, demo, ready } from '../../../lib/dodo.js';

export async function POST(req) {
  const log = checkLog((await req.json().catch(() => null))?.log);
  if (!log) return Response.json({ error: 'That change log could not be read. Open the file again.' }, { status: 400 });
  const site = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '') + '/';
  if (demo) return Response.json({ url: site + '?payment_id=demo' });
  if (!ready) return Response.json({ error: 'Payments aren’t switched on yet.' }, { status: 503 });
  try {
    const s = await createCheckout(fingerprint(log), site);
    if (!s.checkout_url) throw new Error('No checkout link came back');
    return Response.json({ url: s.checkout_url });
  } catch (e) {
    console.error('checkout failed:', e.message);
    return Response.json({ error: 'The payment page couldn’t open. You haven’t been charged. Please try again.' }, { status: 502 });
  }
}
