import { siteUrl } from '../lib/site.js';
export default function robots() {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, ...(siteUrl && { sitemap: `${siteUrl}/sitemap.xml` }) };
}
