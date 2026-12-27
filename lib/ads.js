// Reads Google Ads files and sorts searches. Used by the page (browser) and by the tests.
const DEF='job, jobs, salary, hiring, career, careers, vacancy, internship, become, how to, what is, meaning, definition, course, courses, training, school, degree, diy, free, template, pdf, youtube, reddit, wikipedia';
const SAMPLE=`Search terms report
"September 2, 2026 - November 30, 2026"
Search term,Match type,Added/Excluded,Campaign,Clicks,Currency code,Cost,Conversions
dentist near me,Broad match,Added,Main,100,USD,800.00,12.00
emergency dentist,Broad match,Added,Main,42,USD,378.00,6.00
dental implants,Broad match,None,Main,26,USD,286.00,2.00
teeth cleaning cost,Broad match,None,Main,38,USD,285.00,5.00
invisalign dentist,Broad match,None,Main,24,USD,240.00,3.00
dentist salary,Broad match,None,Main,30,USD,240.00,0.00
cosmetic dentist,Broad match,None,Main,21,USD,231.00,0.00
free dental school clinic,Broad match,None,Main,25,USD,200.00,0.00
how to become a dentist,Broad match,None,Main,20,USD,160.00,0.00
dental assistant jobs,Broad match,None,Main,14,USD,112.00,0.00
diy tooth filling kit,Broad match,None,Main,9,USD,63.00,0.00
dental crown price,Broad match,None,Main,5,USD,45.00,0.00
dentist open sunday,Broad match,None,Main,4,USD,32.00,0.00
kids dentist,Broad match,None,Main,3,USD,24.00,0.00`;
const LOG=(()=>{const a='sam@brightclicks.example',g='Google Ads system';return'Change history report\n"September 2, 2026 - November 30, 2026"\nDate & time,User,Campaign,Ad group,Changes\n'+[
['Nov 30, 2026, 9:14:02 AM',a,'1 budget changed'],['Nov 27, 2026, 2:00:10 AM',g,'2 keywords added'],['Nov 12, 2026, 2:00:31 AM',g,'1 ad created'],['Oct 31, 2026, 4:40:55 PM',a,'1 budget changed'],['Oct 20, 2026, 2:01:12 AM',g,'Target CPA changed'],['Oct 5, 2026, 2:00:48 AM',g,'3 keywords added'],['Sep 30, 2026, 5:22:19 PM',a,'1 budget changed'],['Sep 9, 2026, 11:31:40 AM',a,'2 responsive search ads created'],['Sep 9, 2026, 11:08:03 AM',a,'6 keywords added'],['Sep 3, 2026, 10:15:27 AM',a,'4 negative keywords added']
].map(r=>`"${r[0]}",${r[1]},Main,,${r[2]}`).join('\n')})();
// Finds out which mark a file uses for decimals. A lone "1.234" is 1234 in a file that writes "0,50".
const decimal=list=>{let dot=0,comma=0;for(const x of list){const v=String(x??'').replace(/[^\d.,]/g,'');
  if(/\.(\d{1,2}|\d{4,})$|^0\.\d|,\d{3}\.\d/.test(v))dot++;else if(/,(\d{1,2}|\d{4,})$|^0,\d|\.\d{3},\d/.test(v))comma++}
  return comma>dot?',':dot?'.':''};
const num=(s,mark)=>{s=String(s??'').replace(/[^\d.,-]/g,'');
  s=mark===','?s.replace(/\./g,'').replace(',','.'):mark==='.'?s.replace(/,/g,''):s.replace(/[.,]/g,'');
  return parseFloat(s)||0};
const cells=(t,sep)=>{const out=[];let r=[],v='',q=false;for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
  else if(c==='"'&&v==='')q=true;else if(c===sep){r.push(v);v=''}
  else if(c==='\n'){r.push(v.replace(/\r$/,''));out.push(r);r=[];v=''}else v+=c}
  r.push(v.replace(/\r$/,''));out.push(r);return out};
// Looks for the row of column names near the top, then reads the whole file with the right separator.
const table=(text,isHead)=>{for(const sep of['\t',',',';']){const h=cells(text.slice(0,65536),sep).slice(0,30).findIndex(isHead);if(h>-1)return[cells(text,sep),h]}return[null,-1]};
const norm=s=>s.replace(/^\uFEFF/,'').trim().toLowerCase();
function parse(text){
  if(text.startsWith('PK'))throw Error('That is an Excel file. In Google Ads, download the report again as .csv.');
  const[g,h]=table(text,r=>r.length>1&&r.some(c=>/^search (term|query|terms)$/.test(norm(c))));
  if(h<0)throw Error('I could not find a “Search term” column. Use the Search terms report, downloaded as .csv, with Google Ads set to English.');
  const H=g[h].map(norm),at=re=>H.findIndex(c=>re.test(c));
  const T=at(/^search (term|query|terms)$/),K=at(/^cost( \([^)]*\))?$/),C=at(/^clicks$/),V=at(/^conversions$/),X=at(/^added\/excluded$/),U=at(/^currency( code)?$/);
  if(K<0)throw Error('The report has no “Cost” column. Add it in Google Ads under Columns, then download again.');
  const mark=decimal(g.slice(h+1).flatMap(r=>[r[K],V>-1?r[V]:''])),n=x=>num(x,mark);
  const m=new Map();let hidden=0,cur='',blocked=0;
  for(const r of g.slice(h+1)){if(r.length<2)continue;const t=(r[T]||'').trim(),tot=r.find(c=>/^total\b.*:/i.test(c.trim()))||(/^total$/i.test((r[0]||'').trim())?'Total':'');
    if(tot){if(/other search terms/i.test(tot))hidden+=n(r[K]);continue}
    if(!t||t==='--')continue;if(U>-1&&/^[A-Z]{3}$/.test((r[U]||'').trim()))cur=r[U].trim();
    if(X>-1&&/excluded/i.test(r[X])){blocked++;continue}
    const k=t.toLowerCase(),o=m.get(k)||{t,clicks:0,cost:0,conv:0};
    o.cost+=n(r[K]);if(C>-1)o.clicks+=n(r[C]);if(V>-1)o.conv+=n(r[V]);m.set(k,o)}
  const rows=[...m.values()].filter(r=>r.cost>0).sort((a,b)=>b.cost-a.cost);
  if(!rows.length)throw Error('I read the report, but no search in it cost any money. Try a longer date range.');
  return{rows,hidden,cur,blocked,tracked:rows.some(r=>r.conv>0)}}
const plain=s=>' '+s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()+' ';
const split=s=>s.toLowerCase().split(/[,\n]/).map(x=>x.trim()).filter(x=>plain(x).trim());
const has=(t,w)=>plain(t).includes(plain(w));
function judge(d,junk,biz){const cost=d.rows.reduce((a,r)=>a+r.cost,0),conv=d.rows.reduce((a,r)=>a+r.conv,0),cpa=conv?cost/conv:0;
  const words=split(junk).filter(w=>!has(biz,w)).map(w=>[w,plain(w)]);
  return d.rows.map(r=>{const t=plain(r.t),w=words.find(w=>t.includes(w[1]))?.[0];
    if(r.conv>0)return{...r,k:'keep',why:`${+r.conv.toFixed(1)} customers`};
    if(w)return{...r,k:'junk',w,why:`Contains “${w}”`+(d.tracked?', no customers':'')};
    if(cpa&&r.cost>=2*cpa)return{...r,k:'check',why:'Cost over twice a normal customer, but brought none'};
    return{...r,k:'early',why:d.tracked?'Too little spent to judge':'Can’t judge without customer tracking'}})}
// Google Ads refuses these characters in keywords, and keywords over 10 words or 80 letters.
const clean=t=>t.replace(/[,!@%^()={};~`<>?\\|*\[\]"]/g,' ').replace(/\s+/g,' ').trim();
const blockable=r=>{const t=clean(r.t);return/[\p{L}\p{N}]/u.test(t)&&t.length<=80&&t.split(' ').length<=10};
function negs(all,sel,mode){const o=new Set();for(const r of sel){
    if(mode==='word'&&r.w&&!all.some(x=>x.conv>0&&has(x.t,r.w)))o.add(`"${clean(r.w)}"`);
    else if(blockable(r))o.add('['+clean(r.t)+']')}return[...o].join('\n')}
const KINDS=['neg','bid','kw','ad','other'];
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const day=(y,m,d)=>{const x=new Date(Date.UTC(y<100?2000+y:y,m-1,d));return x.getUTCDate()===d&&x.getUTCMonth()===m-1?x.getTime()/864e5:null};
function when(s,dmy){s=String(s).replace(/[\u202f\u00a0]/g,' ').trim().toLowerCase();let m;
  if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return day(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(?:[a-z]+, )?([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/)){const i=MON.indexOf(m[1]);return i<0?null:day(+m[3],i+1,+m[2])}
  if(m=s.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*\.?,?[ -](\d{4})/)){const i=MON.indexOf(m[2]);return i<0?null:day(+m[3],i+1,+m[1])}
  if(m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/))return dmy?day(+m[3],+m[2],+m[1]):day(+m[3],+m[1],+m[2]);
  return null}
const mono=a=>a.every((x,i)=>!i||x<=a[i-1])||a.every((x,i)=>!i||x>=a[i-1]);
const kind=t=>/negative/i.test(t)?'neg':/budget|\bbids?\b|bidding|target cpa|target roas|max\.? cpc/i.test(t)?'bid':/keyword/i.test(t)?'kw':/\bads?\b(?! group)|headline|description|sitelink|callout|asset(?! group)/i.test(t)?'ad':'other';
// One log row can hold several changes ("2 ads created, 1 budget changed"), so it gets one bit for each kind of work in it.
const DOES=/add|creat|chang|remov|paus|enabl|edit|updat|delet|creas|resum|appl|upload|replac|\bset\b/i;
const kinds=(type,text)=>{const all=text.replace(/"[^"]*"|“[^”]*”/g,' '),parts=all.split(/[\n;]|, (?=\d)/).filter(p=>DOES.test(p));
  let m=0;for(const p of parts.length?parts:[all]){const k=kind(type+' '+p);if(k!=='other')m|=1<<KINDS.indexOf(k)}
  return m||1<<KINDS.indexOf('other')};
const robot=u=>/^(auto|automated|system|google)$|google ads (system|auto)|auto.?appl|automated (rule|change)|bulk.*system/i.test(u);
function parseLog(text){
  if(text.startsWith('PK'))throw Error('That is an Excel file. In Google Ads, download the change history again as .csv.');
  const isD=c=>/^(date( ?(&|and|\/) ?time)?|change date.*|time)$/.test(norm(c)),isU=c=>/^(user|user email|made by|changed by)$/.test(norm(c));
  const[g,h]=table(text,r=>r.some(isD)&&r.some(isU));
  if(h<0)throw Error('I could not find “Date & time” and “User” columns. Use the Change history report, show the User column, and download it as .csv.');
  const D=g[h].findIndex(isD),U=g[h].findIndex(isU),C=g[h].findIndex(c=>/^(changes?|change description|description|details?|what was changed)$/.test(norm(c))),T=g[h].findIndex(c=>/^(change type|item changed|type)$/.test(norm(c)));
  if(C<0&&T<0)throw Error('The change log has no “Changes” column, so it doesn’t say what was done. Add that column in Google Ads, then download again.');
  const raw=g.slice(h+1).filter(r=>r.length>1&&/\d/.test(r[D]||''));
  const n=raw.map(r=>String(r[D]).match(/^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.]\d/)).filter(Boolean);
  // The dates chosen in Google Ads are written above the table.
  const chosen=dmy=>{for(const r of g.slice(0,h)){const p=r.join(',').trim().split(/ [-–—] /);if(p.length===2){const a=when(p[0],dmy),b=when(p[1],dmy);if(a!=null&&b!=null)return[a,b]}}return null};
  const fits=dmy=>{const c=chosen(dmy);return Boolean(c)&&raw.every(r=>{const d=when(r[D],dmy);return d==null||d>=c[0]&&d<=c[1]})};
  let dmy=n.some(m=>+m[1]>12);
  if(!dmy&&n.length&&!n.some(m=>+m[2]>12))dmy=fits(true)!==fits(false)?fits(true):!mono(raw.map(r=>when(r[D],false)))&&mono(raw.map(r=>when(r[D],true)));
  const rows=raw.map(r=>({d:when(r[D],dmy),u:(r[U]||'').trim()||'No name shown',k:kinds(T>-1?r[T]||'':'',C>-1?r[C]||'':'')})).filter(r=>r.d!=null);
  if(!rows.length)throw Error('I found the right columns, but no dated changes under them.');
  const ds=rows.map(r=>r.d);let from=ds.reduce((a,b)=>Math.min(a,b)),to=ds.reduce((a,b)=>Math.max(a,b)),range=false;
  const c=chosen(dmy);if(c&&c[0]<=from&&c[1]>=to){[from,to]=c;range=true}
  return{rows,from,to,range}}

// The only thing sent to our server: day numbers, a number per person (-1 = Google's own system) and the kinds of change (one bit each).
// No names, emails, campaign names or search terms.
function pack(l){
  const users=[...new Set(l.rows.map(r=>r.u))].filter(u=>!robot(u)).sort();
  const rows=l.rows.map(r=>[r.d-l.from,robot(r.u)?-1:users.indexOf(r.u),r.k]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  return{users,log:{from:l.from,to:l.to,range:l.range,rows}}}
export{blockable,DEF,SAMPLE,LOG,KINDS,parse,judge,negs,parseLog,pack};
