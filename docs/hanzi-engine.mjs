// Candidate lookup only: never changes the ASR transcript or invents missing syllables.
const syllablePattern=/[a-zA-Z\u00c0-\u024f\u1e00-\u1eff\u0300-\u036fⁿ]+/gu;
export function key(s,loose=false){let v=s.toLowerCase().replaceAll('ⁿ','nn').normalize('NFD');if(loose)v=v.replace(/[\u0300-\u036f]/g,'');return (v.match(syllablePattern)||[]).join(' ').normalize('NFC');}
export function csvRows(text){const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if(c==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}if(cell||row.length){row.push(cell);rows.push(row);}return rows;}
export function buildDictionary(csv){const rows=csvRows(csv);const head=rows.shift();const ti=head.indexOf('詞目'),ri=head.indexOf('音讀');if(ti<0||ri<0)throw Error('詞典格式不符');const exact=new Map(),loose=new Map();let count=0;for(const row of rows){const title=row[ti];if(!title||!row[ri])continue;for(const reading of row[ri].split('/')){const k=key(reading);if(!k||!/^[-\s\p{L}\p{M}]+$/u.test(reading))continue;const entry={title,reading:reading.trim()};for(const [map,index]of [[exact,k],[loose,key(reading,true)]]){const list=map.get(index)||[];if(!list.some(e=>e.title===title&&e.reading===entry.reading))list.push(entry);map.set(index,list);}count++;}}return {exact,loose,count};}
// Small, explicit everyday-word preference, not corpus frequency or semantic confidence.
const everyday=new Set(['你','我','伊','咱','阮','恁','好','食','飽','未','欲','啥','是','有','無','來','去','今仔日','明仔載','昨昏','多謝','歹勢']);
function lookup(dict,raw){const matches=[];const titles=new Set();for(const [list,type]of [[dict.exact.get(key(raw))||[],'exact'],[dict.loose.get(key(raw,true))||[],'tone']])for(const e of list){if(titles.has(e.title))continue;titles.add(e.title);matches.push({...e,type});}return matches.sort((a,b)=>((everyday.has(a.title)?0:10)+(a.type==='tone'?2:0))-((everyday.has(b.title)?0:10)+(b.type==='tone'?2:0)));}
export function segment(dict,text){
 if(text.length>600)throw Error('請先縮短至 600 個字元以內。');
 const tokens=[...text.matchAll(syllablePattern)].map(m=>({raw:m[0],start:m.index,end:m.index+m[0].length}));const parts=[];let cursor=0;
 for(let a=0;a<tokens.length;){let b=a+1;while(b<tokens.length&&/^[-\s]*$/.test(text.slice(tokens[b-1].end,tokens[b].start)))b++;
 if(cursor<tokens[a].start)parts.push({raw:text.slice(cursor,tokens[a].start),literal:true});
 const n=b-a,dp=Array(n+1).fill(Infinity),best=Array(n);dp[n]=0;
 for(let i=n-1;i>=0;i--){const t=tokens[a+i];dp[i]=9+dp[i+1];best[i]={end:i+1,raw:t.raw,start:t.start,stop:t.end,candidates:[]};
 for(let len=1;len<=Math.min(8,n-i);len++){const last=tokens[a+i+len-1],raw=text.slice(t.start,last.end),candidates=lookup(dict,raw);if(!candidates.length)continue;const score=1+(!candidates.some(e=>e.type==='exact')?0.8*len:0)+dp[i+len];if(score<dp[i]){dp[i]=score;best[i]={end:i+len,raw,start:t.start,stop:last.end,candidates};}}}
 let end=tokens[a].start;for(let i=0;i<n;){const p=best[i];if(end<p.start)parts.push({raw:text.slice(end,p.start),literal:true,separator:true});parts.push({...p,selected:null});end=p.stop;i=p.end;}cursor=end;a=b;
 }if(cursor<text.length)parts.push({raw:text.slice(cursor),literal:true});return parts;
}
export function compose(parts){return parts.map((p,i)=>{if(p.separator&&parts[i-1]?.selected&&parts[i+1]?.selected)return '';return p.selected?.title??p.raw;}).join('');}
