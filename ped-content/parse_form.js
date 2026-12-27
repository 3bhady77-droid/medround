const {execSync}=require('child_process');
const fs=require('fs');
function clean(line){
  // drop arabic runs and their punctuation, keep latin/digits
  let out=line.replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u200e\u200f\u061f\u060c\u061b]+/g,' ');
  return out.replace(/\s+/g,' ').replace(/\s+$/,'');
}
function parse(file){
  const txt=execSync(`pdftotext -layout ${JSON.stringify('/downloads/'+file)} -`,{maxBuffer:1e8}).toString();
  const lines=txt.split('\n');
  const qs=[]; let cur=null; let mode=null;
  const push=()=>{ if(cur&&cur.stem) qs.push(cur); cur=null; };
  for(let raw of lines){
    const line=clean(raw.replace(/\f/g,''));
    if(!line.trim()) continue;
    let m=line.match(/^\s*(\d{1,3})\.\s*(.*)$/);
    if(m){
      const n=Number(m[1]);
      if(cur && (cur.answer || n===cur.n+1) && n>cur.n){
        push();
        cur={n, stem:m[2].trim(), options:[], answer:null};
        mode='stem';
        continue;
      }
      if(!cur){ cur={n, stem:m[2].trim(), options:[], answer:null}; mode='stem'; continue; }
    }
    if(!cur) continue;
    let am=line.match(/^\s*The correct answer is\s*(.+)$/);
    if(am){
      let rest=am[1].trim();
      let letter=rest.match(/^\(?([a-dA-D])\)?[^a-zA-Z]*$/);
      if(letter){ cur.answer=letter[1].toLowerCase(); mode=null; continue; }
      const low=rest.toLowerCase();
      let i=cur.options.findIndex(o=>{const ol=o.toLowerCase().trim(); return ol===low||ol.startsWith(low)||low.startsWith(ol)||new RegExp('(^|\\s)'+ol.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$').test(low);});
      if(i>=0){ cur.answer='abcd'[i]; cur.answerText=rest; mode=null; continue; }
      cur.answerText=rest; mode=null; continue;
    }
    let om=line.match(/^\s*([a-d])[\.\)]\s*(.*)$/);
    if(om && !cur.answer && cur.options.length<4 && 'abcd'.indexOf(om[1])===cur.options.length){
      cur.options.push(om[2].trim()); mode='opt'; continue;
    }
    if(cur.answer) continue;
    if(mode==='stem'&&cur.options.length===0){ cur.stem+=' '+line.trim(); }
    else if(mode==='opt'&&cur.options.length){ cur.options[cur.options.length-1]+=' '+line.trim(); }
  }
  push();
  return qs;
}
const files=['Formative 1','Formative 2','Formative 3','Formative 4','Formative 5'];
const all={};
for(const f of files){
  const qs=parse(f);
  const bad=qs.filter(q=>q.options.length!==4||!q.answer);
  all[f]=qs;
  console.log(f,'parsed',qs.length,'bad',bad.length, bad.slice(0,4).map(q=>q.n+'|opts'+q.options.length+'|'+q.answer+'|'+q.stem.slice(0,50)).join(' // '));
}
fs.writeFileSync('formatives_raw.json',JSON.stringify(all,null,1));
