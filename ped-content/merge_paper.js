// Merge one paper's corrections (ped-content/papers/<key>.json) into ped/app.js.
// Usage: node ped-content/merge_paper.js f5 [app.js path]
// Safe to re-run: existing keys are overwritten, others untouched.
const fs=require('fs');
const key=process.argv[2];
const APP=process.argv[3]||'ped/app.js';
if(!key){console.error('usage: node merge_paper.js <paper-key> [app.js]');process.exit(1)}
const data=JSON.parse(fs.readFileSync(`ped-content/papers/${key}.json`,'utf8'));
let src=fs.readFileSync(APP,'utf8');

function grab(name){
  const i=src.indexOf('var '+name+'=');
  if(i<0) throw new Error('no var '+name);
  let j=src.indexOf('[',i), k=src.indexOf('{',i);
  let start=(k>=0&&(j<0||k<j))?k:j;
  const open=src[start], close=open==='{'?'}':']';
  let depth=0,inStr=false,esc=false;
  for(let p=start;p<src.length;p++){
    const c=src[p];
    if(inStr){ if(esc)esc=false; else if(c==='\\')esc=true; else if(c==='"')inStr=false; continue; }
    if(c==='"'){inStr=true;continue;}
    if(c===open)depth++;
    else if(c===close){depth--; if(depth===0){ return {start,end:p+1,val:JSON.parse(src.slice(start,p+1))}; }}
  }
  throw new Error('unbalanced '+name);
}
function put(name,obj){
  const g=grab(name);
  src=src.slice(0,g.start)+JSON.stringify(obj)+src.slice(g.end);
}

// 1. per-question text: the "بيقول/وعايز" block (zzW), the reason (zzJ),
//    the per-option lines (zzH), and the circled slide (zzO).
const W=grab('zzW').val, J=grab('zzJ').val, H=grab('zzH').val, O=grab('zzO').val, D=grab('zzD').val;
let nW=0,nJ=0,nH=0,nO=0,nNote=0;
for(const [h,e] of Object.entries(data)){
  if(e.ar){W[h]=e.ar;nW++;}
  if(e.reason){J[h]=e.reason;nJ++;}
  if(e.lines){
    const o={};
    for(const l of e.lines) for(const t of (l.k||[])){
      o[String(t).trim().toLowerCase().replace(/\s+/g,' ').replace(/[.\s]+$/,'')]=l.ar;
    }
    H[h]=o;nH++;
  }
  if(e.box){
    const [l,p,x,y,w,h]=e.box.split(':').map(Number);
    O[h]={l,p,x,y,w,h};
    D[l+'-'+p]='slides/p'+l+'-'+p+'.webp'; nO++;
  } else if(e.full){
    // plain slide, no circle: keep the page, drop the ellipse
    O[h]={l:e.l,p:e.slide,x:0,y:0,w:0,h:0,full:1};
    D[e.l+'-'+e.slide]='slides/p'+e.l+'-'+e.slide+'.webp';
  }
}
put('zzW',W);put('zzJ',J);put('zzH',H);put('zzO',O);put('zzD',D);

// 2. notes and lecture labels on the formative paper's own items
const Fs=grab('zzF').val;
const tag=key.toUpperCase();
for(const f of Fs){
  for(const it of (f.items||[])){
    const h=(function(s){s=String(s||'').trim().toLowerCase().replace(/\s+/g,' ');let x=0;for(let i=0;i<s.length;i++){x=(Math.imul(x,31)+s.charCodeAt(i))|0}return (x>>>0).toString(36)})(it.q);
    const e=data[h]; if(!e) continue;
    if(e.note){it.note=e.note;nNote++;}
    if(e.lecture){it.lectureName=e.lecture;it.lecture=(e.l||it.lecture);}
  }
}
put('zzF',Fs);

// 3. same notes on the lecture-paper copies (je arrays carry the note at index 11)
const je=grab('je').val;
for(const arr of je) for(const it of arr){
  if(!Array.isArray(it)||typeof it[2]!=='string') continue;
  const h=(function(s){s=String(s||'').trim().toLowerCase().replace(/\s+/g,' ');let x=0;for(let i=0;i<s.length;i++){x=(Math.imul(x,31)+s.charCodeAt(i))|0}return (x>>>0).toString(36)})(it[2]);
  const e=data[h]; if(!e) continue;
  if(e.note){ while(it.length<12) it.push(''); it[11]=e.note; }
}
put('je',je);

fs.writeFileSync(APP,src);
console.log(JSON.stringify({paper:key,questions:Object.keys(data).length,ar:nW,reason:nJ,options:nH,boxes:nO,notes:nNote,bytes:src.length}));
