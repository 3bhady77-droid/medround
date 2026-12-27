const fs=require('fs');
const {h}=require('./common.js');
const pages=JSON.parse(fs.readFileSync('pages.json','utf8'));
const STOP=new Set('the a an of and or in on with for to from is are was were be been by as at which what following most best least more less than that this these those it its his her their child children patient newborn infant baby year years old month months day days case presentation shows show has have had not no all any can may should would will one two three about into during after before also there then only first second other another due because normal abnormal'.split(/\s+/));
function toks(s,allowShort){return String(s).toLowerCase().replace(/[^a-z0-9\s%]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&(allowShort||w.length>2||/^\d/.test(w)));}
function mt(t,set){if(set.has(t))return true;for(const u of set){if(u.length>=5&&t.length>=5&&(u.startsWith(t)||t.startsWith(u)))return true;}return false;}
const LINES={};
function linesOf(l,p){const k=l+'-'+p;if(LINES[k])return LINES[k];const pg=pages[l].pages[p-1];const ls=[];
 for(const w of pg.words){let line=ls.find(x=>Math.abs(x.y0-w.y0)<4);if(!line){line={y0:w.y0,y1:w.y1,words:[]};ls.push(line);}line.words.push(w);line.y0=Math.min(line.y0,w.y0);line.y1=Math.max(line.y1,w.y1);}
 ls.forEach(x=>{x.words.sort((a,b)=>a.x0-b.x0);x.text=x.words.map(w=>w.t).join(' ');});LINES[k]=ls;return ls;}
function boxOf(l,p,words){const pg=pages[l].pages[p-1];
 const x0=Math.min(...words.map(w=>w.x0)),x1=Math.max(...words.map(w=>w.x1));
 const y0=Math.min(...words.map(w=>w.y0)),y1=Math.max(...words.map(w=>w.y1));
 const padX=1.2,padY=0.8;
 return {l,p,x:+Math.max(0,x0/pg.w*100-padX).toFixed(2),y:+Math.max(0,y0/pg.h*100-padY).toFixed(2),
   w:+Math.min(100-x0/pg.w*100+padX,(x1-x0)/pg.w*100+padX*2).toFixed(2),
   h:+Math.min(100-y0/pg.h*100+padY,(y1-y0)/pg.h*100+padY*2).toFixed(2)};}
function isContents(pg){const t=pg.text.trim().toLowerCase();return /^contents\b/.test(t)||/\bcontents\b/.test(t.slice(0,50));}
function tryPage(lecId,p,ansToks,stemToks,minA){
  const pg=pages[lecId]&&pages[lecId].pages[p-1];
  if(!pg||!pg.words.length||isContents(pg)) return null;
  const pt=new Set(toks(pg.text,true));
  let ah=0;for(const t of ansToks) if(mt(t,pt)) ah++;
  const aS=ansToks.length?ah/ansToks.length:0;
  const ls=linesOf(lecId,p);let bl=null;
  for(let i=0;i<ls.length;i++){
    const lt=toks(ls[i].text,true);
    let a=0;for(const t of ansToks) if(mt(t,new Set(lt))) a++;
    let s=0;for(const t of stemToks) if(lt.includes(t)) s++;
    const sc=a*4+s;
    if(!bl||sc>bl.sc) bl={sc,a,s,i};
  }
  if(!bl||bl.a<minA) return null;
  return {aS,bl,ls};
}
function findBox(q){
  const ai=(q.correct!==undefined?q.correct:q.answer);
  const ansRaw=String(q.options[ai]||'');
  let ansToks=toks(ansRaw,false); if(!ansToks.length) ansToks=toks(ansRaw,true);
  const stemToks=toks(q.stem||q.q||'',false);
  const lec=(String(q.source||'').match(/Neonat\w*\s*(\d)/)||[])[1];
  const lecId=lec?Number(lec):(/shaza/i.test(q.source||'')?11:1);
  const hint=q.page;
  if(!hint||!pages[lecId]) return null;
  const need1=1, need2=Math.min(2,ansToks.length);
  let best=null;
  const t0=tryPage(lecId,hint,ansToks,stemToks,need1);
  if(t0&&t0.aS>=0.33) best={l:lecId,p:hint,d:0,...t0};
  if(!best){
    for(const d of [-1,1]){
      const p=hint+d;
      const t=tryPage(lecId,p,ansToks,stemToks,need2);
      if(t&&t.aS>=0.6){ best={l:lecId,p,d,...t}; break; }
    }
  }
  if(!best){
    const n=pages[lecId].pages.length;
    for(let p=3;p<=n;p++){
      const t=tryPage(lecId,p,ansToks,stemToks,need2);
      if(t&&t.aS>=0.7){
        const score=t.aS*3+t.bl.a/Math.max(1,ansToks.length);
        if(!best||score>best.score) best={l:lecId,p,d:99,score,...t};
      }
    }
  }
  if(!best) return null;
  let words=[...best.ls[best.bl.i].words];
  const nx=best.ls[best.bl.i+1];
  if(nx&&Math.abs(nx.y0-best.ls[best.bl.i].y1)<6&&Math.abs(nx.words[0].x0-best.ls[best.bl.i].words[0].x0)<40&&best.bl.a<ansToks.length) words=words.concat(nx.words);
  return {box:boxOf(best.l,best.p,words),aS:+best.aS.toFixed(2),d:best.d,line:words.map(w=>w.t).join(' ').slice(0,95)};
}
module.exports={findBox,toks,linesOf};
if(require.main===module){
  const banks=JSON.parse(fs.readFileSync('bank.json','utf8'));
  const out={};let ok=0,none=0;const st={};
  banks.forEach(p=>p.questions.forEach(q=>{
    const r=findBox(q);const key=h(q.stem);
    if(!r){out[key]=null;none++;return;}
    ok++;st['d'+r.d]=(st['d'+r.d]||0)+1;
    out[key]={...r.box,_src:'d'+r.d,_page:r.box.p,_aS:r.aS,_line:r.line};
  }));
  fs.writeFileSync('boxes.json',JSON.stringify(out,null,1));
  console.log('ok',ok,'none',none,st);
}
