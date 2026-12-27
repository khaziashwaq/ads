import { build, checkLog, fingerprint, SAMPLE_PRINT } from '../../../lib/report.js';
import { demo, getPayment, judgePayment, PRODUCT, ready } from '../../../lib/dodo.js';

const no = (error, status, wait = false) => Response.json({ error, wait }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => null), log = checkLog(b?.log);
  if (!log) return no('That change log could not be read. Open the file again.', 400);
  const print = fingerprint(log), id = String(b.paymentId || '');
  if (print !== SAMPLE_PRINT && !(demo && id === 'demo')) {
    if (!/^pay_[A-Za-z0-9]{6,60}$/.test(id)) return no('This report isn’t paid for yet.', 402);
    if (!ready) return no('Payments aren’t switched on yet.', 503);
    let p;
    try { p = await getPayment(id); } catch (e) {
      console.error('payment check failed:', e.message);
      return e.status === 404 ? no('That payment wasn’t found.', 402) : no('We couldn’t check the payment just now. Try again in a minute.', 502, true);
    }
    const [state, why] = judgePayment(p, print, PRODUCT);
    if (state !== 'ok') return no(why, 402, state === 'wait');
  }
  const off = Array.isArray(b.off) ? b.off.filter(Number.isInteger).slice(0, 500) : [];
  return Response.json({ report: build(log, off, b.waste) });
}
