// Runs on the server only. Builds the paid report from the packed change log.
import { createHash } from 'node:crypto';
import { KINDS, LOG, pack, parseLog } from './ads.js';

export function checkLog(l) {
  const int = Number.isInteger;
  if (!l || !int(l.from) || !int(l.to) || l.from < 0 || l.to > 60000 || l.to < l.from || l.to - l.from > 1100) return null;
  if (!Array.isArray(l.rows) || !l.rows.length || l.rows.length > 60000) return null;
  const n = l.to - l.from;
  for (const r of l.rows) {
    if (!Array.isArray(r) || r.length !== 3 || !r.every(int)) return null;
    if (r[0] < 0 || r[0] > n || r[1] < -1 || r[1] > 500 || r[2] < 1 || r[2] >= 1 << KINDS.length) return null;
  }
  return { from: l.from, to: l.to, range: l.range === true, rows: l.rows.map(r => [...r]) };
}

// A payment is tied to this fingerprint, so one payment unlocks one change log.
export const fingerprint = l =>
  createHash('sha256').update(JSON.stringify([l.from, l.to, l.range, l.rows])).digest('hex');

export const SAMPLE_PRINT = fingerprint(pack(parseLog(LOG)).log);

export function build(l, off = [], waste = null) {
  const mine = l.rows.filter(r => r[1] >= 0 && !off.includes(r[1]));
  const days = [...new Set(mine.map(r => r[0]))].sort((a, b) => a - b);
  const total = l.to - l.from + 1;
  let gap = { n: 0, a: 0, b: 0 }, prev = -1;
  for (const x of [...days, total]) {
    if (x - prev - 1 > gap.n) gap = { n: x - prev - 1, a: prev + 1, b: x - 1 };
    prev = x;
  }
  const tally = rows => KINDS.map((_, i) => rows.filter(r => r[2] & (1 << i)).length);
  const count = Object.fromEntries(tally(mine).map((n, i) => [KINDS[i], n]));
  const auto = l.rows.filter(r => r[1] < 0).length;
  const dt = x => new Date((l.from + x) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep');
  const nd = n => `${n} ${n === 1 ? 'day' : 'days'}`;
  // One line for each calendar month the log covers, quiet months included.
  const month = x => new Date((l.from + x) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' }).replace('Sept', 'Sep');
  const names = new Map(Array.from({ length: total }, (_, x) => [month(x), []]));
  for (const r of mine) names.get(month(r[0])).push(r);
  const months = [...names].map(([name, rows]) => ({ name, days: new Set(rows.map(r => r[0])).size, counts: tally(rows) }));
  const w = waste && typeof waste.total === 'string' && Array.isArray(waste.top) && waste.top.length
    ? { total: waste.total.slice(0, 40), top: waste.top.slice(0, 2).map(t => String(t).slice(0, 120)), tracked: waste.tracked === true } : null;

  const questions = [
    gap.n >= 14 ? `There were no changes from ${dt(gap.a)} to ${dt(gap.b)}. What were you checking in that time?`
      : 'Which change you made helped the most, and how do you know?',
    w ? `We paid ${w.total} for searches like “${w.top.join('” and “')}”. Why weren’t these blocked?`
      : 'How often do you read the list of real searches, and what did you block last time?',
    count.neg ? `You blocked searches ${count.neg === 1 ? 'once' : count.neg + ' times'} in this period. How do you decide what to block?`
      : 'The log shows no blocked searches. How do you stop our ads showing to the wrong people?',
    count.ad ? 'Which ad wording is winning now, and what will you test next?'
      : 'The log shows no work on the ads themselves. When did you last test new wording?',
    'How many of the customers counted in Google Ads became real calls, bookings or sales?',
  ];
  const facts = [
    `The agency made changes on ${days.length} of ${nd(total)}.`,
    `The longest time with no changes was ${nd(gap.n)}.`,
    `Log entries for blocking bad searches: ${count.neg}. For work on the ads: ${count.ad}. For keywords: ${count.kw}. For budgets or bids: ${count.bid}. For anything else: ${count.other}.`,
    `Google’s own system made ${auto} ${auto === 1 ? 'change' : 'changes'}.`,
    ...(w ? [`About ${w.total} went on searches that ${w.tracked ? 'look wasted and brought no customers' : 'don’t look like buyers'}.`] : []),
  ];
  return { period: `${dt(0)} to ${dt(total - 1)}`, range: l.range, quiet: nd(gap.n), neg: count.neg, ad: count.ad, auto, months, facts, questions };
}
