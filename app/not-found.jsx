import Link from 'next/link';
export const metadata = { title: 'Page not found' };
export default function NotFound() {
  return <main className="band"><div className="in text">
    <h1>This page doesn’t exist</h1><p>The link may be old or mistyped.</p>
    <div className="acts"><Link className="btn" href="/">Go to the tool</Link></div>
  </div></main>;
}
