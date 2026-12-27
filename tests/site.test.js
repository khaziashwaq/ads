import test from 'node:test';
import assert from 'node:assert/strict';
import { DEF, judge, LOG, negs, pack, parse, parseLog, SAMPLE } from '../lib/ads.js';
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
