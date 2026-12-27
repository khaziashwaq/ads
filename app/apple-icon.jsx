import { ImageResponse } from 'next/og';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, background: '#111418' }}>
      {[['#ff5a52', 34], ['#ffb400', 17], ['#3ccf8b', 46]].map(([c, w]) => <div key={c} style={{ display: 'flex', width: w, height: 80, background: c, borderRadius: 9 }} />)}
    </div>, size);
}
