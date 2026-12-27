const fs=require('fs');
const groups=JSON.parse(fs.readFileSync('imgonly.json','utf8'));
const ocr=JSON.parse(fs.readFileSync('pages_ocr.json','utf8'));
const STOP=new Set('the a an of and or in on with for to from is are was were be been by as at which what following most best least more less than that this these those it its his her their child children patient newborn infant baby year years old month months day days case presentation shows show has have had not no all any can may should would will one two three about into during after before also there then only first second other another due because normal abnormal'.split(/\s+/));
function toks(s,allowShort){return String(s).toLowerCase().replace(/[^a-z0-9\s%]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&(allowShort||w.length>2||/^\d/.test(w)));}
function mt(t,set){if(set.has(t))return true;for(const u of set){if(u.length>=5&&t.length>=5&&(u.startsWith(t)||t.startsWith(u)))return true;}return false;}
function linesOf(pg){const ls=[];for(const w of pg.words){let l=ls.find(x=>Math.abs(x.y0-w.y0)<Math.max(6,(w.y1-w.y0)*0.6));if(!l){l={y0:w.y0,y1:w.y1,words:[]};ls.push(l);}l.words.push(w);l.y0=Math.min(l.y0,w.y0);l.y1=Math.max(l.y1,w.y1);}ls.forEach(l=>{l.words.sort((a,b)=>a.x0-b.x0);l.text=l.words.map(w=>w.t).join(' ')});return ls;}
const out={}; const stat={};
for(const [k,qs] of Object.entries(groups)){
  const pg=ocr[k]; if(!pg) { stat.nopage=(stat.nopage||0)+qs.length; continue; }
  const ls=linesOf(pg);
  for(const q of qs){
    let ansToks=toks(q.ans,false); if(!ansToks.length) ansToks=toks(q.ans,true);
    const stemToks=toks(q.stem,false);
    let bl=null;
    for(let i=0;i<ls.length;i++){
      const lt=toks(ls[i].text,true);
      let a=0;for(const t of ansToks) if(mt(t,new Set(lt))) a++;
      let s=0;for(const t of stemToks) if(lt.includes(t)) s++;
      const sc=a*4+s;
      if(!bl||sc>bl.sc) bl={sc,a,s,i};
    }
    if(!bl||bl.a<1){ stat.nohit=(stat.nohit||0)+1; continue; }
    let words=[...ls[bl.i].words];
    const nx=ls[bl.i+1];
    if(nx&&Math.abs(nx.y0-ls[bl.i].y1)<10) words=words.concat(nx.words);
    const x0=Math.min(...words.map(w=>w.x0)),x1=Math.max(...words.map(w=>w.x1));
    const y0=Math.min(...words.map(w=>w.y0)),y1=Math.max(...words.map(w=>w.y1));
    const [l,p]=k.split('-').map(Number);
    const box={l,p,
      x:+Math.max(0,x0/pg.w*100-1.2).toFixed(2), y:+Math.max(0,y0/pg.h*100-0.9).toFixed(2),
      w:+Math.min(100-x0/pg.w*100+1.2,(x1-x0)/pg.w*100+2.4).toFixed(2),
      h:+Math.min(100-y0/pg.h*100+0.9,(y1-y0)/pg.h*100+1.8).toFixed(2),
      _ocr:true,_a:bl.a,_line:words.map(w=>w.t).join(' ').slice(0,80)};
    out[q.hash]=box;
    stat.hit=(stat.hit||0)+1;
  }
}
fs.writeFileSync('boxes_ocr.json',JSON.stringify(out,null,1));
console.log(stat,'total new',Object.keys(out).length);
