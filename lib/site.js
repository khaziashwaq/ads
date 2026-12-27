// The site's public address, without a slash at the end. Server only.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const raw = (process.env.SITE_URL || (vercel ? `https://${vercel}` : '')).trim();
export const siteUrl = raw && (/^https?:\/\//.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, '');
