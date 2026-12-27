const fs=require('fs');
const {h}=require('./common.js');
const pages=JSON.parse(fs.readFileSync('pages.json','utf8'));
const ocr=JSON.parse(fs.readFileSync('pages_ocr.json','utf8'));
const boxes=JSON.parse(fs.readFileSync('boxes.json','utf8'));
const banks=JSON.parse(fs.readFileSync('bank.json','utf8'));
const STOP=new Set('the a an of and or in on with for to from is are was were be been by as at which what following most best least more less than that this these those it its his her their child children patient newborn infant baby year years old month months day days case presentation shows show has have had not no all any can may should would will one two three about into during after before also there then only first second other another due because normal abnormal'.split(/\s+/));
function toks(s){return String(s).toLowerCase().replace(/[^a-z0-9\s%]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&(w.length>2||/^\d/.test(w)));}
function mt(t,set){if(set.has(t))return true;for(const u of set){if(u.length>=5&&t.length>=5&&(u.startsWith(t)||t.startsWith(u)))return true;}return false;}
function linesOfPg(pg){const ls=[];for(const w of pg.words){let l=ls.find(x=>Math.abs(x.y0-w.y0)<Math.max(6,(w.y1-w.y0)*0.6));if(!l){l={y0:w.y0,y1:w.y1,words:[]};ls.push(l);}l.words.push(w);l.y0=Math.min(l.y0,w.y0);l.y1=Math.max(l.y1,w.y1);}ls.forEach(l=>{l.words.sort((a,b)=>a.x0-b.x0);l.text=l.words.map(w=>w.t).join(' ')});return ls;}
const corpus={};
for(const l of Object.keys(pages)){corpus[l]={};pages[l].pages.forEach((pg,i)=>{if(pg.words.length)corpus[l][i+1]={w:pg.w,h:pg.h,words:pg.words};});}
for(const [k,pg] of Object.entries(ocr)){const [l,p]=k.split('-');corpus[l]=corpus[l]||{};corpus[l][p]={w:pg.w,h:pg.h,words:pg.words};}
let n=0; const miss=[];
for(const pp of banks) for(const q of pp.questions){
  const key=h(q.stem);
  const cur=boxes[key];
  if(cur&&!cur.full) continue;             // already circled
  const lecAll=Object.keys(corpus);
  const qT=[...new Set([...toks(q.en||''),...toks(q.ar||''),...toks(q.options[q.correct])])];
  if(qT.length<3){ miss.push(key); continue; }
  let best=null;
  for(const LL of lecAll) for(const p of Object.keys(corpus[LL])){
    const pg=corpus[LL][p]; const ls=linesOfPg(pg);
    for(let i=0;i<ls.length;i++){
      const lt=toks(ls[i].text);
      let m=0; for(const t of qT) if(mt(t,new Set(lt))) m++;
      if(m<2) continue;
      const score=m/Math.min(qT.length,8);
      if(!best||score>best.score) best={l:Number(LL),p:Number(p),i,score,m,ls,pg};
    }
  }
  if(!best||best.score<0.2){ miss.push(key); continue; }
  const words=best.ls[best.i].words;
  const x0=Math.min(...words.map(w=>w.x0)),x1=Math.max(...words.map(w=>w.x1));
  const y0=Math.min(...words.map(w=>w.y0)),y1=Math.max(...words.map(w=>w.y1));
  boxes[key]={l:best.l,p:best.p,x:+Math.max(0,x0/best.pg.w*100-1.2).toFixed(2),y:+Math.max(0,y0/best.pg.h*100-0.9).toFixed(2),
    w:+Math.min(100-x0/best.pg.w*100+1.2,(x1-x0)/best.pg.w*100+2.4).toFixed(2),h:+Math.min(100-y0/best.pg.h*100+0.9,(y1-y0)/best.pg.h*100+1.8).toFixed(2),
    _src:'ar',_page:best.p,_aS:+best.score.toFixed(2),_line:words.map(w=>w.t).join(' ').slice(0,70)};
  n++;
}
fs.writeFileSync('boxes.json',JSON.stringify(boxes,null,1));
const vals=Object.values(boxes).filter(Boolean);
console.log('ar-pass added',n,'circled now',vals.filter(v=>!v.full).length,'plain left',vals.filter(v=>v.full).length,'none',Object.keys(boxes).length-vals.length);
