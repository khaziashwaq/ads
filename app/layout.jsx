import Link from 'next/link';
import './globals.css';
import { CONTACT_EMAIL, OWNER, SITE_NAME } from '../lib/config.js';

export const metadata = {
  title: `${SITE_NAME} for Google Ads`,
  description: 'See which Google searches waste your ad money, and check how often your ads agency really works on your account.',
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap" precedence="default" /></head>
      <body>
        {children}
        <footer className="band"><div className="in foot small">
          <span>{OWNER || SITE_NAME}. Not connected to Google.</span>
          <Link href="/privacy">Privacy</Link><Link href="/terms">Terms and refunds</Link>
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
        </div></footer>
      </body>
    </html>
  );
}
