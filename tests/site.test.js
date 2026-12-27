import test from 'node:test';
import assert from 'node:assert/strict';
import { blockable, DEF, judge, LOG, negs, pack, parse, parseLog, SAMPLE } from '../lib/ads.js';
import { build, checkLog, fingerprint, SAMPLE_PRINT } from '../lib/report.js';
import { judgePayment } from '../lib/dodo.js';

const total = (rows, k) => rows.filter(r => r.k === k).reduce((a, r) => a + r.cost, 0);
test('sample report is split into the right groups', () => {
  const r = judge(parse(SAMPLE), DEF, 'dentist');
  assert.deepEqual(['junk', 'check', 'keep', 'early'].map(k => total(r, k)), [775, 231, 1989, 101]);
});
test('European numbers, tabs, totals and blocked searches', () => {
  const d = parse('Search term\tAdded/Excluded\tCost\tConversions\nx jobs\tNone\t1.234,50\t0,00\ny\tExcluded\t5\t0\nTotal: Other search terms\t\t99,5\t1');
  assert.equal(d.rows[0].cost, 1234.5); assert.equal(d.hidden, 99.5); assert.equal(d.blocked, 1); assert.equal(d.tracked, false);
});
test('word blocking never blocks a search that brought customers', () => {
  const r = judge(parse('Search term,Cost,Conversions\nfree quote plumber,10,2\nfree plumber jobs,20,0'), 'free', '');
  assert.equal(negs(r, r.filter(x => x.k === 'junk'), 'word'), '[free plumber jobs]');
});
test('sample agency report', () => {
  const p = pack(parseLog(LOG)), r = build(checkLog(p.log), [], { total: '$775', top: ['a', 'b'], tracked: true });
  assert.equal(r.facts[0], 'The agency made changes on 5 of 90 days.'); assert.equal(r.quiet, '30 days'); assert.equal(r.auto, 4);
  assert.match(r.questions[1], /\$775/); assert.equal(fingerprint(p.log), SAMPLE_PRINT);
  assert.equal(build(p.log, [0]).facts[0], 'The agency made changes on 0 of 90 days.');
});
test('no names are sent to the server', () => assert.ok(!JSON.stringify(pack(parseLog(LOG)).log).includes('sam')));
test('bad logs are refused', () => { for (const l of [null, {}, { from: 1, to: 0, rows: [] }, { from: 1, to: 9, rows: [[99, 0, 0]] }, { from: 1, to: 9, rows: [['x', 0, 0]] }]) assert.equal(checkLog(l), null); });
test('only a finished payment for this log unlocks the report', () => {
  const p = { status: 'succeeded', metadata: { log: 'A' }, product_cart: [{ product_id: 'p' }], refund_status: null };
  const s = x => judgePayment({ ...p, ...x }, 'A', 'p')[0];
  assert.equal(s({}), 'ok'); assert.equal(s({ metadata: { log: 'B' } }), 'no'); assert.equal(s({ status: 'processing' }), 'wait');
  assert.equal(s({ status: 'failed' }), 'no'); assert.equal(s({ refund_status: 'full' }), 'no'); assert.equal(s({ product_cart: null }), 'no');
});

const log = (rows, head = 'Date & time,User,Campaign,Ad group,Changes', range = '"September 2, 2026 - November 30, 2026"') => `Change history report\n${range}\n${head}\n${rows.join('\n')}`;
const counts = text => { const r = build(checkLog(pack(parseLog(text)).log)); return { neg: r.neg, ad: r.ad, facts: r.facts.join(' '), months: r.months }; };

test('one log row with several changes counts for each kind of work', () => {
  const r = counts(log(['"Nov 3, 2026, 9:00:00 AM",a@b.c,Main,,"2 negative keywords added\n1 responsive search ad created\n1 budget changed"', '"Nov 4, 2026, 9:00:00 AM",a@b.c,Main,,"3 keywords added, 1 ad paused"']));
  assert.equal(r.neg, 1); assert.equal(r.ad, 2); assert.match(r.facts, /For keywords: 1\. For budgets or bids: 1\./);
});
test('words inside a change are not mistaken for other kinds of work', () => {
  const r = counts(log(['"Nov 3, 2026, 9:00:00 AM",a@b.c,Main,,"Negative keywords added: free ads, budget, jobs"', '"Nov 4, 2026, 9:00:00 AM",a@b.c,Main,,"2 keywords added\ncheap ads\nlow budget dentist"']));
  assert.equal(r.neg, 1); assert.equal(r.ad, 0); assert.match(r.facts, /For keywords: 1\. For budgets or bids: 0\./);
});
test('a log that does not say what changed is refused, not sold as “no work done”', () => {
  assert.throws(() => parseLog(log(['"Nov 3, 2026, 9:00:00 AM",a@b.c,Main'], 'Date & time,User,Campaign')), /Changes/);
});
test('day/month order follows the dates chosen in the report', () => {
  const l = pack(parseLog(log(['03/11/2026 14:00,a@b.c,M,,1 ad created']))).log;
  assert.equal(l.range, true); assert.equal(new Date((l.from + l.rows[0][0]) * 864e5).toISOString().slice(0, 10), '2026-11-03');
});
test('the report has a month by month table', () => {
  const m = build(pack(parseLog(LOG)).log).months;
  assert.deepEqual(m.map(x => [x.name, x.days]), [['Sep 2026', 3], ['Oct 2026', 1], ['Nov 2026', 1]]);
  assert.deepEqual(m[0].counts, [1, 1, 1, 1, 0]);
});
test('thousands and decimals are read the same way through a whole file', () => {
  const r = parse('Search term;Clicks;Cost;Conversions\nx;1.234;1.234,50;1.000,00\ny;5;1.234;0,00').rows;
  assert.deepEqual(r.map(x => [x.clicks, x.cost, x.conv]), [[1234, 1234.5, 1000], [5, 1234, 0]]);
  const us = parse('Search term,Clicks,Cost,Conversions\nx,"1,234","1,234",0.00\ny,5,12.345,0.333').rows;
  assert.deepEqual(us.map(x => [x.clicks, x.cost, x.conv]), [[1234, 1234, 0], [5, 12.345, 0.333]]);
});
test('junk words with punctuation still match', () => {
  assert.deepEqual(judge(parse('Search term,Cost,Conversions\nhow to fix tap,10,0\ndo-it-yourself tap,9,0'), 'how-to, Do it yourself', '').map(r => r.k), ['junk', 'junk']);
});
test('the block list only holds keywords Google Ads accepts', () => {
  const long = 'what is the best way to fix a leaking tap at home';
  const r = [{ t: 'tap & sink, 50% off! (cheap)' }, { t: long }, { t: '???' }];
  assert.equal(negs(r, r, 'exact'), '[tap & sink 50 off cheap]');
  assert.deepEqual(r.map(blockable), [true, false, false]);
});
test('payment fingerprints never change, or old customers lose their report', () => {
  // If this fails, you changed how change logs are read. Reports already paid for would stop opening.
  assert.equal(SAMPLE_PRINT, '76b842547fdc1059ff061982552a73bf822f328fda23e424549de6e0d08204ee');
});
