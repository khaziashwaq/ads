'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { blockable, DEF, judge, LOG, negs, pack, parse, parseLog, SAMPLE } from '../lib/ads.js';
import { PRICE, SITE_NAME } from '../lib/config.js';

const GROUPS = {
  junk: ['Looks wasted', 'var(--red)', 'These don’t sound like buyers and brought no customers. Untick any that look wrong.'],
  check: ['Worth checking', 'var(--amber)', 'These may be good searches. Think before you block them.'],
  keep: ['Brought customers', 'var(--green)', 'These are working. Leave them alone.'],
  early: ['Too early to say', 'var(--grey)', 'Not enough money spent to judge. Tick any that clearly don’t fit.'],
};
const sum = a => a.reduce((s, r) => s + r.cost, 0);
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : w.endsWith('ch') ? 'es' : 's'}`;
const store = { get: (s, k) => { try { return JSON.parse(window[s].getItem(k)); } catch { return null; } }, set: (s, k, v) => { try { window[s].setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const TOO_BIG = 60e6;
const WORK = ['Blocks', 'Budgets', 'Keywords', 'Ads', 'Other'];
async function readFile(f) {
  if (f.size > TOO_BIG) throw Error('That file is too big to open here. Choose fewer days in Google Ads and download it again.');
  const b = new Uint8Array(await f.arrayBuffer());
  return new TextDecoder(b[0] === 255 && b[1] === 254 ? 'utf-16le' : b[0] === 254 && b[1] === 255 ? 'utf-16be' : 'utf-8').decode(b);
}
const post = async (url, body) => {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return { error: 'The connection dropped. Please try again.', wait: true }; }
};

function Copy({ text, label }) {
  const [t, set] = useState(label);
  return <button className="main" onClick={async () => {
    try { await navigator.clipboard.writeText(text); set('Copied'); } catch { set('Select the text and copy it'); }
    setTimeout(() => set(label), 2000);
  }}>{t}</button>;
}
function Open({ label, onFile }) {
  const ref = useRef(null);
  return <><button className="main" onClick={() => ref.current.click()}>{label}</button>
    <input ref={ref} type="file" hidden accept=".csv,.tsv,.txt" aria-label={label} onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} /></>;
}

// The example is part of the page from the start, so nothing jumps around while it loads.
const EXAMPLE_BIZ = 'dentist, teeth cleaning, implants';
const exampleAds = () => ({ d: parse(SAMPLE), name: 'These numbers are for a made-up dentist.', sample: true });
const exampleLog = () => ({ ...pack(parseLog(LOG)), sample: true });

export default function Tool({ canPay, example }) {
  const [ads, setAds] = useState(exampleAds);     // { d, name, sample }
  const [log, setLog] = useState(exampleLog);     // { users, log, sample }
  const [locale, setLocale] = useState('en-US');  // the visitor's own number style takes over once the page runs
  const [biz, setBiz] = useState(EXAMPLE_BIZ), [junk, setJunk] = useState(DEF), [ticks, setTicks] = useState({});
  const [tab, setTab] = useState('junk'), [limit, setLimit] = useState(60), [mode, setMode] = useState('exact');
  const [adsError, setAdsError] = useState(''), [pasteError, setPasteError] = useState(''), [logError, setLogError] = useState(''), [notice, setNotice] = useState(''), [typedId, setTypedId] = useState(''), [paste, setPaste] = useState('');
  const [off, setOff] = useState([]), [payId, setPayId] = useState(''), [result, setResult] = useState({ report: example }), [busy, setBusy] = useState(false), [again, setAgain] = useState(0);
  const agency = useRef(null);

  const sampleAds = () => { setBiz(EXAMPLE_BIZ); setTicks({}); setTab('junk'); setAdsError(''); setAds(exampleAds()); };
  // A new log never shows the report of the one before it.
  const showLog = l => { setResult({}); setLog(l); };
  const sampleLog = () => { setOff([]); setLogError(''); setNotice(''); showLog(exampleLog()); };
  const openLog = text => {
    try { const p = pack(parseLog(text)); setOff([]); setLogError(''); setNotice(''); showLog({ ...p, sample: false }); } catch (e) { setLogError(e.message); }
  };
  const openAds = (text, name) => {
    let isLog = true; try { parseLog(text); } catch { isLog = false; }
    if (isLog) { setAdsError(''); openLog(text); agency.current.scrollIntoView(); return; }
    try { const d = parse(text); setAds({ d, name, sample: false }); setBiz(''); setTicks({}); setTab('junk'); setLimit(60); setAdsError(''); setLog(l => l?.sample ? null : l); window.scrollTo(0, 0); return; } catch (e) { return e.message; }
  };
  const openSearch = async f => { try { setAdsError(openAds(await readFile(f), f.name) || ''); } catch (e) { setAdsError(e.message); } };
  const openChanges = async f => {
    try {
      const text = await readFile(f);
      let isAds = true; try { parse(text); } catch { isAds = false; }
      if (isAds) openAds(text, f.name); else openLog(text);
    } catch (e) { setLogError(e.message); }
  };
  const drop = useRef(null);
  useEffect(() => { drop.current = { openSearch, openChanges }; });
  // A file dropped anywhere on the page is opened here. Without this, the browser would leave the page to show it.
  useEffect(() => {
    const over = e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const down = e => { const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); agency.current.contains(e.target) ? drop.current.openChanges(f) : drop.current.openSearch(f); };
    const back = e => { if (e.persisted) setBusy(false); }; // Back button from the payment page
    addEventListener('dragover', over); addEventListener('drop', down); addEventListener('pageshow', back);
    return () => { removeEventListener('dragover', over); removeEventListener('drop', down); removeEventListener('pageshow', back); };
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(location.search), id = q.get('payment_id') || '';
    const saved = q.size ? store.get('sessionStorage', 'open') : null;
    setJunk(store.get('localStorage', 'junk') ?? DEF);
    if (q.size) history.replaceState(null, '', id ? '?payment_id=' + encodeURIComponent(id) : '/'); // drops the email Dodo adds
    setPayId(id); setLocale(undefined);
    if (saved?.log) {
      showLog(saved.log); setOff(saved.off); setBiz(saved.biz); setTicks(saved.ticks);
      if (saved.ads) setAds(saved.ads);
      setTimeout(() => agency.current?.scrollIntoView(), 100);
    } else if (id) {
      showLog(null); setNotice(q.has('status') && !['succeeded', 'processing'].includes(q.get('status')) ? 'The payment didn’t go through. Open your change log to try again.' : 'Open the change log you paid for, and its report will appear here.'); setTimeout(() => agency.current?.scrollIntoView(), 100);
    }
  }, []);

  const d = ads?.d;
  const money = n => { const o = { maximumFractionDigits: n < 10 ? 2 : 0 }; try { return new Intl.NumberFormat(locale, { style: 'currency', currency: d?.cur || 'x', ...o }).format(n); } catch { return n.toLocaleString(locale, o); } };
  const rows = useMemo(() => d ? judge(d, junk, biz) : [], [d, junk, biz]);
  const on = r => r.k !== 'keep' && (ticks[r.t.toLowerCase()] ?? r.k === 'junk');
  const picked = rows.filter(on), all = sum(rows), wasted = sum(picked), shown = rows.filter(r => r.k === tab);
  const changeJunk = v => { setJunk(v); store.set('localStorage', 'junk', v); };
  const list = negs(rows, picked, mode);
  const refused = picked.filter(r => !blockable(r) && !(mode === 'word' && list.includes(`"${r.w}"`))).length;
  const message = picked.length ? `Hi,

I checked your Google Ads report. You spent ${money(all)}, and about ${money(wasted)} of it went on ${plural(picked.length, 'search')} that ${d.tracked ? 'brought you no customers' : 'don’t look like people wanting to buy'}.

${picked.length > 5 ? 'The five biggest' : 'Here they are'}:
${picked.slice(0, 5).map(r => `- ${r.t}: ${money(r.cost)}`).join('\n')}

I suggest blocking ${picked.length === 1 ? 'this search' : 'these searches'} so the money goes to people who want what you sell. Do any of them look like real customers to you? Nothing changes until you say yes.` : 'Tick at least one search above and the message will appear here.';

  // Waste goes into the agency report only when both files are real, or both are samples.
  const junkRows = rows.filter(r => r.k === 'junk' && on(r));
  const both = ads && log && ads.sample === log.sample;
  const waste = both && junkRows.length ? { total: money(sum(junkRows)), top: junkRows.slice(0, 2).map(r => r.t), tracked: d.tracked } : null;
  const wasteKey = JSON.stringify(waste);

  useEffect(() => {
    if (!log) { setResult({}); return; }
    if (!log.sample && !payId) { setResult({}); return; }
    let live = true; setBusy(!log.sample);
    const t = setTimeout(async () => { const r = await post('/api/report', { log: log.log, off, waste: JSON.parse(wasteKey), paymentId: payId }); if (live) { if (r.report || !log.sample) setResult(r); setBusy(false); } }, 150);
    return () => { live = false; clearTimeout(t); setBusy(false); };
  }, [log, off, wasteKey, payId, again]);

  const pay = async () => {
    setBusy(true);
    const kept = store.set('sessionStorage', 'open', { log, off, biz, ticks, ads: ads.sample ? null : ads }) || store.set('sessionStorage', 'open', { log, off, biz, ticks, ads: null });
    const r = await post('/api/checkout', { log: log.log });
    if (r.url) { location.assign(r.url); return; }
    setBusy(false); setResult({ error: r.error || (kept ? 'Please try again.' : 'Please open the file again.') });
  };

  // The page title becomes the file name when a customer saves the PDF.
  const print = () => { const t = document.title; document.title = `Agency check ${rep.period}`; window.print(); document.title = t; };
  const usePaid = e => {
    e.preventDefault(); const id = typedId.trim(); if (!id) return;
    history.replaceState(null, '', '?payment_id=' + encodeURIComponent(id)); setPayId(id); setAgain(again + 1);
  };

  const l = log?.log, total = l ? l.to - l.from + 1 : 0;
  const active = useMemo(() => l ? new Set(l.rows.filter(r => r[1] >= 0 && !off.includes(r[1])).map(r => r[0])) : new Set(), [l, off]);
  const step = total <= 100 ? 1 : total <= 700 ? 7 : 30;
  const boxes = Array.from({ length: Math.ceil(total / step) }, (_, i) => { let y = false; for (let x = i * step; x < (i + 1) * step; x++) y ||= active.has(x); return { y, label: step === 1 ? new Date((l.from + i) * 864e5).getUTCDate() : '' }; });
  const rep = result.report;
  const reportText = rep && `Google Ads agency check\n${rep.period}\n\nWhat the log shows\n${rep.facts.map(f => '- ' + f).join('\n')}\n\nMonth by month\n${rep.months.map(m => `- ${m.name}: ${m.days} ${m.days === 1 ? 'day' : 'days'} worked. ${WORK.map((k, i) => `${k}: ${m.counts[i]}`).join(', ')}`).join('\n')}\n\nQuestions to ask the agency\n${rep.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\nPlease note: few changes don’t prove poor work. Ask for the agency’s side before you decide anything.`;

  return <>
    <section className="band noprint"><div className="in">
      <b className="brand">{SITE_NAME}</b>
      <h1>Find the wasted money in your Google Ads</h1>
      <p className="lead">Open your search report to see which searches cost you money and brought nobody. It’s free, and the file stays in your browser.</p>
      <div className="acts"><Open label="Open a search report" onFile={openSearch} />{ads && !ads.sample && <button onClick={sampleAds}>Show the example</button>}<a className="btn" href="#agency">Check my ads agency</a></div>
      <p className="small"><a href="#files">Where do I get this file?</a></p>
      {adsError && <p className="note bad" role="alert">{adsError}</p>}
      {d && <>
        {ads.sample && <span className="tag">Example</span>}
        <h2 className="big" aria-live="polite">{wasted ? `${money(wasted)} looks wasted` : 'Nothing marked as wasted'}</h2>
        <p className="soft">{wasted ? `${Math.max(1, Math.round(wasted / all * 100))}% of the ` : 'Out of '}{money(all)} spent on {plural(rows.length, 'search')}. {ads.name}</p>
        <div className="bar" role="img" aria-label="How the ad money was spent">{Object.keys(GROUPS).map(k => { const c = sum(rows.filter(r => r.k === k)); return c > 0 && <i key={k} style={{ flex: `${c / all} 1 0`, background: GROUPS[k][1] }} />; })}</div>
        <div className="key">{Object.keys(GROUPS).map(k => <div key={k} style={{ '--c': GROUPS[k][1] }}><b>{money(sum(rows.filter(r => r.k === k)))}</b>{GROUPS[k][0]}</div>)}</div>
        {(!d.tracked || d.hidden > 0 || d.blocked > 0) && <p className="note">
          {!d.tracked && 'This report shows no customers (conversions) at all. The account may not be tracking them, so searches are judged by their wording only. '}
          {d.hidden > 0 && `Google hid the searches behind another ${money(d.hidden)}, so that money can’t be checked. `}
          {d.blocked > 0 && `${plural(d.blocked, 'search')} already blocked, so left out.`}</p>}
      </>}
    </div></section>

    {d && <section className="band zone noprint"><div className="in two wide">
      <div><h2>Which searches should be blocked?</h2><p className="soft">{GROUPS[tab][2]}</p>
        <div className="tabs">{Object.keys(GROUPS).map(k => <button key={k} aria-pressed={k === tab} onClick={() => { setTab(k); setLimit(60); }}>{GROUPS[k][0]} ({rows.filter(r => r.k === k).length})</button>)}</div>
        {shown.slice(0, limit).map(r => <label className="row" key={r.t.toLowerCase()}>
          {r.k === 'keep' ? <i /> : <input type="checkbox" checked={on(r)} onChange={e => setTicks({ ...ticks, [r.t.toLowerCase()]: e.target.checked })} />}
          <div><b>{r.t}</b><span>{r.why}</span></div><em>{money(r.cost)}<span>{plural(r.clicks, 'click')}</span></em></label>)}
        {!shown.length && <p className="row1">Nothing in this group.</p>}
        {shown.length > limit && <button onClick={() => setLimit(limit + 100)}>Show more</button>}
      </div>
      <div className="set"><h2>Settings</h2>
        <label htmlFor="biz">What does the business sell?</label><input type="text" id="biz" value={biz} onChange={e => setBiz(e.target.value)} /><p className="small soft">Words written here never count as junk. A driving school should write “school”.</p>
        <label htmlFor="junk">Junk words</label><textarea id="junk" rows={7} value={junk} onChange={e => changeJunk(e.target.value)} /><p className="small soft">Separate with commas. A search with one of these and no customers gets marked for blocking.</p>
        <button onClick={() => changeJunk(DEF)}>Reset junk words</button></div>
    </div></section>}

    {d && <section className="band noprint"><div className="in two">
      <div><h2>Message for the owner</h2><textarea className="out" readOnly value={message} aria-label="Message for the owner" /><Copy text={message} label="Copy message" /></div>
      <div><h2>Block list for Google Ads</h2><select value={mode} onChange={e => setMode(e.target.value)} aria-label="How much to block"><option value="exact">Block only these exact searches (safest)</option><option value="word">Block any search with the junk word</option></select><textarea className="out short" readOnly value={list} aria-label="Block list" /><Copy text={list} label="Copy block list" /><p className="small soft">Google calls these negative keywords. Nothing changes until someone adds them in Google Ads.{refused > 0 && ` ${plural(refused, 'search')} left out, because Google Ads doesn’t accept keywords over 10 words or 80 letters.`}</p></div>
    </div></section>}

    <section className="band agency" id="agency" ref={agency}><div className="in">
      <h2 className="big noprint">Is your ads agency doing its job?</h2>
      <p className="lead noprint">Google keeps a log of who changed what in your account. Open it to see how often your agency really works on your ads.</p>
      <div className="acts noprint"><Open label="Open a change log" onFile={openChanges} />{!log?.sample && <button onClick={sampleLog}>Show the example</button>}</div>
      <p className="small noprint"><a href="#files">Where do I get this file?</a></p>
      {notice && <p className="note" role="status">{notice}</p>}
      {logError && <p className="note bad noprint" role="alert">{logError}</p>}
      {log && <>
        {log.sample && <span className="tag">Example</span>}
        <p className="printonly">{SITE_NAME}: Google Ads agency check{rep && `, ${rep.period}`}</p>
        <h2 className="big">The agency made changes on {active.size} of {total} {total === 1 ? 'day' : 'days'}</h2>
        <p className="soft">{log.sample ? 'This log is for a made-up agency.' : both ? 'Make sure both files are from the same account and dates.' : 'Open this account’s search report too, and the report will include the waste your agency missed.'}{!l.range && ' The file didn’t say which dates were chosen, so this runs from the first change to the last.'}</p>
        <div className="days" role="img" aria-label={`Changes on ${active.size} of ${total} days`}>{boxes.map((b, i) => <i key={i} className={b.y ? 'y' : ''}>{b.label}</i>)}</div>
        <p className="small soft">Each box is {step === 1 ? 'a day' : step === 7 ? 'a week' : '30 days'}. Blue means the agency changed something.</p>
        <p className="printonly small">Counted as the agency: {log.users.filter((_, i) => !off.includes(i)).join(', ') || 'nobody'}</p>
        {log.users.length > 0 && <fieldset className="who noprint"><legend>Who works for the agency? Untick yourself and your own staff.</legend>{log.users.map((u, i) => <label key={u}><input type="checkbox" checked={!off.includes(i)} onChange={e => setOff(e.target.checked ? off.filter(x => x !== i) : [...off, i])} /><span>{u}</span></label>)}</fieldset>}

        {rep ? <div className="report" aria-busy={busy}>
          <div className="facts">{[[rep.quiet, 'Longest quiet spell'], [rep.neg, 'Times it blocked bad searches'], [rep.ad, 'Times it worked on the ads'], waste ? [waste.total, 'Waste still getting through'] : [rep.auto, 'Changes made by Google itself']].map(f => <div key={f[1]}><b>{f[0]}</b>{f[1]}</div>)}</div>
          <div className="two gap"><div><h2>What the log shows</h2><ul>{rep.facts.map(f => <li key={f}>{f}</li>)}</ul></div><div><h2>Five questions to ask</h2><ol>{rep.questions.map(q => <li key={q}>{q}</li>)}</ol></div></div>
          <h2>Month by month</h2>
          <div className="scroll" tabIndex={0} role="region" aria-label="Work done each month"><table>
            <thead><tr><th scope="col">Month</th><th scope="col">Days worked</th>{WORK.map(k => <th scope="col" key={k}>{k}</th>)}</tr></thead>
            <tbody>{rep.months.map(m => <tr key={m.name}><th scope="row">{m.name}</th><td>{m.days}</td>{m.counts.map((n, i) => <td key={i}>{n}</td>)}</tr>)}</tbody>
          </table></div>
          <p className="small soft">How many log entries touched each kind of work. One entry can touch several. Blocks are searches they stopped your ads showing for, and budgets include bids.</p>
          <p className="soft gap">Few changes don’t prove an agency is lazy. A healthy account can need less work, and some work never shows in the log.</p>
          <div className="acts noprint"><Copy text={reportText} label="Copy report" /><button onClick={print}>Print or save as PDF</button></div>
          {!log.sample && payId && payId !== 'demo' && <p className="small soft noprint">Payment number: {payId}. To see this report again, come back to this page’s link and open the same change log.</p>}
        </div> : !log.sample && <div className="buy noprint" aria-busy={busy}>
          <h2>Get the full report</h2>
          <ul><li>The longest time nobody touched your account</li><li>How often they blocked bad searches or worked on your ads</li><li>What they worked on, month by month</li><li>The waste they missed, if you open your search report too</li><li>Five questions to ask them, based on your account</li></ul>
          {result.error && <p className="note bad" role="alert">{result.error}</p>}
          <div className="acts">{result.wait && <button onClick={() => setAgain(again + 1)} disabled={busy}>Check again</button>}{canPay && <button className="main" onClick={pay} disabled={busy}>{busy ? 'One moment…' : `Get the report for ${PRICE}`}</button>}</div>
          {!canPay && <p className="note">The full report isn’t on sale yet. Please come back soon.</p>}
          {canPay && <details><summary>Already paid for this log?</summary><form onSubmit={usePaid}>
            <label htmlFor="payid">Payment number</label><input type="text" id="payid" value={typedId} onChange={e => setTypedId(e.target.value)} placeholder="pay_…" autoComplete="off" spellCheck={false} />
            <button disabled={busy}>Open my report</button><p className="small soft">It starts with pay_. You saw it under your report, and it’s in the link you came back on after paying.</p></form></details>}
          <p className="small soft">Pay once, no subscription. Refund within 14 days if it doesn’t help. Names and emails in your log aren’t sent to us.</p>
        </div>}
      </>}
    </div></section>

    <section className="band zone noprint" id="files"><div className="in two">
      <div><h2>Get the search report</h2><ol><li>In Google Ads, open Campaigns, then Insights and reports, then <a href="https://ads.google.com/aw/keywords/searchterms" target="_blank" rel="noreferrer">Search terms</a>.</li><li>Choose the last 90 days.</li><li>Make sure Clicks, Cost and Conversions are showing.</li><li>Press Download and choose .csv.</li></ol></div>
      <div><h2>Get the change log</h2><ol><li>In Google Ads, open Campaigns, then <a href="https://ads.google.com/aw/changehistory" target="_blank" rel="noreferrer">Change history</a>.</li><li>Choose the same 90 days.</li><li>Make sure the User and Changes columns are showing.</li><li>Press Download and choose .csv.</li></ol></div>
      <div><h2>Or paste the search report</h2><textarea className="out paste" value={paste} onChange={e => setPaste(e.target.value)} aria-label="Paste the search report" placeholder="Paste it here, including the row of column names" /><button onClick={() => setPasteError(openAds(paste, 'Pasted report.') || '')}>Check pasted report</button>{pasteError && <p className="note bad" role="alert">{pasteError}</p>}</div>
    </div></section>
  </>;
}
