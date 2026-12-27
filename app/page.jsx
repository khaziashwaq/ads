import Tool from './tool.jsx';
import { DEF, judge, LOG, pack, parse, parseLog, SAMPLE } from '../lib/ads.js';
import { mode } from '../lib/dodo.js';
import { build } from '../lib/report.js';

export const metadata = { alternates: { canonical: '/' } };

// The example report, made once when the site is built.
const junk = judge(parse(SAMPLE), DEF, '').filter(r => r.k === 'junk');
const waste = { total: '$' + junk.reduce((a, r) => a + r.cost, 0), top: junk.slice(0, 2).map(r => r.t), tracked: true };
const example = build(pack(parseLog(LOG)).log, [], waste);

export default function Page() { return <main><Tool canPay={mode !== 'off'} example={example} /></main>; }
