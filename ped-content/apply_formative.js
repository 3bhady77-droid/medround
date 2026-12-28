// Merge one formative correction file (e.g. formative-3.json) into ped/app.js.
// Usage: node ped-content/apply_formative.js ped-content/formative-3.json [ped/app.js]
// Idempotent: re-running replaces the same question keys, nothing else changes.
const fs=require('fs');
const dataFile=process.argv[2];
const appFile=process.argv[3]||'ped/app.js';
if(!dataFile){console.error('usage: node apply_formative.js <data.json> [app.js]');process.exit(1);}
const data=JSON.parse(fs.readFileSync(dataFile,'utf8'));
let s=fs.readFileSync(appFile,'utf8');
function grab(name){
  const i=s.indexOf('var '+name+'='); if(i<0) throw new Error('missing var '+name);
  let j=i+('var '+name+'=').length;
  const c=s[j];
  if(c!=='{'&&c!=='['){const k=s.indexOf(';',j);return {start:j,end:k,val:s.slice(j,k)};}
  let d=0,inStr=false,esc=false;
  for(let k=j;k<s.length;k++){
    const ch=s[k];
    if(inStr){ if(esc){esc=false;continue;} if(ch==='\\'){esc=true;continue;} if(ch==='"')inStr=false; continue; }
    if(ch==='"'){inStr=true;continue;}
    if(ch==='{'||ch==='[')d++;
    else if(ch==='}'||ch===']'){d--; if(d===0) return {start:j,end:k+1,val:s.slice(j,k+1)};}
  }
  throw new Error('unbalanced '+name);
}
function load(n){return JSON.parse(grab(n).val);}
const Fs=load('zzF'), W=load('zzW'), J=load('zzJ'), H=load('zzH'), O=load('zzO'), D=load('zzD');
const label=data.paper;
const f=Fs.find(x=>x.label===label);
if(!f) throw new Error('no formative '+label+' in zzF');
let touched=0, missed=[];
for(const it of data.items){
  const item=f.items.find(x=>x.n===it.n);
  if(!item){missed.push(it.n);continue;}
  if(item.q!==undefined && it.hash){ /* keyed by stem hash */ }
  item.lectureName=it.lecture;
  W[it.hash]=it.ar;
  J[it.hash]=it.reason;
  const map={};
  for(const [txt,line] of Object.entries(it.opts)) map[txt]=line;
  H[it.hash]=map;
  if(it.box){
    O[it.hash]={l:it.box.l,p:it.box.p,x:it.box.x,y:it.box.y,w:it.box.w,h:it.box.h};
    D[it.box.l+'-'+it.box.p]='slides/p'+it.box.l+'-'+it.box.p+'.webp';
  } else if(it.slide){
    // no stating line in the lecture: show the page plain (no ellipse) with the note under it
    O[it.hash]={l:it.slide.l,p:it.slide.p,x:0,y:0,w:0,h:0,full:1};
    D[it.slide.l+'-'+it.slide.p]='slides/p'+it.slide.l+'-'+it.slide.p+'.webp';
  } else { delete O[it.hash]; }
  if(it.note) item.note=it.note;
  touched++;
}
function put(name,obj){
  const g=grab(name);
  s=s.slice(0,g.start)+JSON.stringify(obj)+s.slice(g.end);
}
put('zzF',Fs); put('zzW',W); put('zzJ',J); put('zzH',H); put('zzO',O); put('zzD',D);
fs.writeFileSync(appFile,s);
console.log('applied',touched,'questions of',label,'to',appFile,'| boxes',data.items.filter(i=>i.box).length,'| notes',data.items.filter(i=>i.note).length, missed.length?('| unmatched '+missed.join(',')):'');
