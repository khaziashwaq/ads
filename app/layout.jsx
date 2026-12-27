import localFont from 'next/font/local';
import Link from 'next/link';
import './globals.css';
import { CONTACT_EMAIL, OWNER, SITE_NAME } from '../lib/config.js';
import { mode } from '../lib/dodo.js';
import { siteUrl } from '../lib/site.js';

const figtree = localFont({ src: './fonts/figtree.woff2', weight: '300 900', display: 'swap', variable: '--font' });
const title = `${SITE_NAME} for Google Ads`;
const description = 'See which Google searches waste your ad money, and check how often your ads agency really works on your account.';

export const metadata = {
  metadataBase: new URL(siteUrl || 'http://localhost:3000'),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { type: 'website', siteName: SITE_NAME, title, description, url: '/' },
  twitter: { card: 'summary_large_image' },
};
export const viewport = {
  width: 'device-width', initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0e1116' }],
};

export default function Layout({ children }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        {mode === 'test' && process.env.NODE_ENV === 'production' && <aside className="strip noprint">Test mode: payments on this site aren’t real yet.</aside>}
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
