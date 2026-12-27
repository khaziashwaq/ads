'use client';
import { useEffect } from 'react';
export default function ErrorPage({ error }) {
  useEffect(() => { console.error(error); }, [error]);
  // A full reload, because the saved state of this tab may be what broke the page.
  const restart = () => { try { sessionStorage.removeItem('open'); } catch {} location.reload(); };
  return <main className="band"><div className="in text">
    <h1>Something broke</h1>
    <p>Your files were not sent anywhere, and a report you paid for is still yours. Reload the page and open the file again.</p>
    <div className="acts"><button className="main" onClick={restart}>Reload the page</button></div>
  </div></main>;
}
