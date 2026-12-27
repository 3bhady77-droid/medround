const fs=require('fs');
const {h}=require('./common.js');
const pages=JSON.parse(fs.readFileSync('pages.json','utf8'));
const boxes=JSON.parse(fs.readFileSync('boxes.json','utf8'));
const banks=JSON.parse(fs.readFileSync('bank.json','utf8'));
const STOP=new Set('the a an of and or in on with for to from is are was were be been by as at which what following most best least more less than that this these those it its his her their child children patient newborn infant baby year years old month months day days case presentation shows show has have had not no all any can may should would will one two three about into during after before also there then only first second other another due because normal abnormal'.split(/\s+/));
function toks(s,allowShort){return String(s).toLowerCase().replace(/[^a-z0-9\s%]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&(allowShort||w.length>2||/^\d/.test(w)));}
const LINES={};
function linesOf(l,p){const k=l+'-'+p;if(LINES[k])return LINES[k];const pg=pages[l].pages[p-1];const ls=[];
 for(const w of pg.words){let line=ls.find(x=>Math.abs(x.y0-w.y0)<4);if(!line){line={y0:w.y0,y1:w.y1,words:[]};ls.push(line);}line.words.push(w);line.y0=Math.min(line.y0,w.y0);line.y1=Math.max(line.y1,w.y1);}
 ls.forEach(x=>{x.words.sort((a,b)=>a.x0-b.x0);x.text=x.words.map(w=>w.t).join(' ');});LINES[k]=ls;return ls;}
let added=0;
for(const p of banks) for(const q of p.questions){
  const key=h(q.stem); if(boxes[key]) continue;
  const lec=(String(q.source).match(/Neonat\w*\s*(\d)/)||[])[1];
  const lecId=lec?Number(lec):1;
  if(!q.page||!pages[lecId]||!pages[lecId].pages[q.page-1]||!pages[lecId].pages[q.page-1].words.length) continue;
  const pg=pages[lecId].pages[q.page-1];
  const stemToks=toks(q.stem,false);
  const pt=new Set(toks(pg.text,true));
  let sh=0;for(const t of stemToks) if(pt.has(t)) sh++;
  if(sh<2) continue;
  const ls=linesOf(lecId,q.page);let bl=null;
  for(let i=0;i<ls.length;i++){const lt=toks(ls[i].text,true);let s=0;for(const t of stemToks) if(lt.includes(t)) s++;
    if(!bl||s>bl.s) bl={s,i};}
  if(!bl||bl.s<2) continue;
  const words=ls[bl.i].words;
  const x0=Math.min(...words.map(w=>w.x0)),x1=Math.max(...words.map(w=>w.x1));
  const y0=Math.min(...words.map(w=>w.y0)),y1=Math.max(...words.map(w=>w.y1));
  boxes[key]={l:lecId,p:q.page,x:+Math.max(0,x0/pg.w*100-1.2).toFixed(2),y:+Math.max(0,y0/pg.h*100-0.9).toFixed(2),
    w:+Math.min(100-x0/pg.w*100+1.2,(x1-x0)/pg.w*100+2.4).toFixed(2),h:+Math.min(100-y0/pg.h*100+0.9,(y1-y0)/pg.h*100+1.8).toFixed(2),
    _src:'loose',_page:q.page,_aS:0,_line:words.map(w=>w.t).join(' ').slice(0,80)};
  added++;
}
fs.writeFileSync('boxes.json',JSON.stringify(boxes,null,1));
console.log('loose added',added,'total',Object.values(boxes).filter(Boolean).length,'of',Object.keys(boxes).length);
