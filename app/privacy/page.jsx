import Link from 'next/link';
import { CONTACT_EMAIL } from '../../lib/config.js';
export const metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };
export default function Privacy() {
  return <main className="band"><div className="in text">
    <Link href="/">Back to the tool</Link><h1>Privacy</h1>
    <h2>Your files stay in your browser</h2>
    <p>The free waste finder runs on your device. Your search report is not uploaded.</p>
    <h2>What the agency report sends</h2>
    <p>To build the report, your browser sends our server the date and kind of each change, and a number for each person. It doesn’t send names, emails or campaign names. If you opened a search report too, it also sends the wasted total and up to two example searches. We use this to make your report and don’t save it.</p>
    <h2>Payments</h2>
    <p>Dodo Payments takes the payment, so we never see your card number. It keeps your order and billing details. We attach a code that ties your payment to your change log. The code can’t be turned back into the log.</p>
    <h2>On your device</h2>
    <p>Your junk word list is saved in your browser. When you go to pay, your open files are kept in that browser tab until you close it. This site sets no cookies and has no ads or visitor tracking.</p>
    <p>Our hosting company may keep basic visit records, such as IP addresses, to keep the site running.</p>
    {CONTACT_EMAIL && <p>Questions? Write to {CONTACT_EMAIL}.</p>}
  </div></main>;
}
