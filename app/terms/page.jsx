import Link from 'next/link';
import { CONTACT_EMAIL, OWNER, PRICE, SITE_NAME } from '../../lib/config.js';
export const metadata = { title: 'Terms and refunds', alternates: { canonical: '/terms' } };
export default function Terms() {
  return <main className="band"><div className="in text">
    <Link href="/">Back to the tool</Link><h1>Terms and refunds</h1>
    <p>{SITE_NAME} is run by {OWNER || 'its owner'}. It isn’t connected to Google.</p>
    <h2>What you get</h2>
    <p>{PRICE} buys one agency report for one change log. You pay once and there is no subscription. Any tax is shown before you pay.</p>
    <p>The report opens as soon as the payment goes through. Keep your payment number: with it and the same change log, you can open the report again.</p>
    <h2>Who takes the payment</h2>
    <p>Dodo Payments sells the report for us as merchant of record. It takes the payment, handles sales tax and sends your receipt.</p>
    <h2>Refunds</h2>
    <p>If the report didn’t work or didn’t help, ask within 14 days and we’ll refund you.{CONTACT_EMAIL && ` Write to ${CONTACT_EMAIL} with your payment number.`}</p>
    <h2>What the report can’t tell you</h2>
    <p>It counts what is in the files you open and applies simple rules, so it can be wrong. Few changes don’t prove that an agency did poor work. Check the results and hear the agency’s side before you block searches or end a contract.</p>
    <h2>Fair use</h2>
    <p>Only open files from accounts you own or have permission to check.</p>
  </div></main>;
}
