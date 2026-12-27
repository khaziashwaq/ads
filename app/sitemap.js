import { siteUrl } from '../lib/site.js';
export default function sitemap() {
  return ['/', '/privacy', '/terms'].map(p => ({ url: (siteUrl || 'http://localhost:3000') + p }));
}
