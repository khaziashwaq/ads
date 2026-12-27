import { ImageResponse } from 'next/og';
import { SITE_NAME } from '../lib/config.js';
export const alt = 'Find the wasted money in your Google Ads';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
const bars = [['#d91c16', 25], ['#ffb400', 8], ['#007a45', 63], ['#b9c0ca', 4]]; // the same split as the sample on the page
export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#fff', color: '#111418', padding: 72 }}>
      <div style={{ display: 'flex', fontSize: 34 }}>{SITE_NAME}</div>
      <div style={{ display: 'flex', fontSize: 84, lineHeight: 1.05, letterSpacing: -3, maxWidth: 940 }}>{alt}</div>
      <div style={{ display: 'flex', height: 130, gap: 8 }}>{bars.map(([c, w]) => <div key={c} style={{ display: 'flex', width: `${w}%`, background: c, borderRadius: 8 }} />)}</div>
    </div>, size);
}
