// npm run launch-check: tells you what is still missing before you take real money.
import { existsSync } from 'node:fs';
import { CONTACT_EMAIL, OWNER, PRICE } from '../lib/config.js';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const { getProduct, mode } = await import('../lib/dodo.js');

let bad = 0;
const say = (ok, yes, no) => { if (!ok) bad++; console.log(ok ? `  ok    ${yes}` : `  TO DO ${no}`); };
say(OWNER, `Your name on the site: ${OWNER}`, 'Fill in OWNER in lib/config.js. Customers must see who they buy from.');
say(/^\S+@\S+\.\S+$/.test(CONTACT_EMAIL), `Contact email: ${CONTACT_EMAIL}`, 'Fill in CONTACT_EMAIL in lib/config.js. It’s how people ask for refunds.');
say(/^https:\/\/[^/]+\/?$/.test(process.env.SITE_URL || ''), `Site address: ${process.env.SITE_URL}`, 'Set SITE_URL to your https:// address, with nothing after the name.');
say(mode === 'live', 'Payments are in live mode', mode === 'test' ? 'Payments are in test mode. Set DODO_MODE=live with a live key and product.' : 'Set DODO_PAYMENTS_API_KEY and DODO_PRODUCT_ID in .env.local.');
if (mode === 'live' || mode === 'test') {
  try {
    const p = (await getProduct()).price, cost = new Intl.NumberFormat('en-US', { style: 'currency', currency: p.currency, minimumFractionDigits: p.price % 100 ? 2 : 0 }).format(p.price / 100);
    say(p.type === 'one_time_price', 'The product is a one-time payment', 'The Dodo product must be a one-time payment, not a subscription.');
    say(cost === PRICE && !p.discount, `Dodo charges the price on the site: ${PRICE}`, `Dodo charges ${cost}${p.discount ? ' before a discount' : ''}, but the site says ${PRICE}. Make them match.`);
  } catch (e) { say(false, '', `Dodo didn’t accept the key or product (${e.message}). Check that both come from ${mode} mode.`); }
}
console.log(bad ? `\n${bad} left to do.` : '\nReady. Now buy one report yourself on the real site, then refund it.');
process.exitCode = bad ? 1 : 0;
