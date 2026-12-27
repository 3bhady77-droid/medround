const fs=require('fs');
const {h}=require('./common.js');
const bank=JSON.parse(fs.readFileSync('bank.json','utf8'));
const Dr=JSON.parse(fs.readFileSync('dr.json','utf8'));
const formRaw=JSON.parse(fs.readFileSync('formatives_raw.json','utf8'));

const LECT=["Neonatology 1","Neonatology 2","Neonatology 3","Neonatology 4","Neonatology 5"];
const SOURCES=["Origin not recorded","LMS Formative 1","LMS Formative 2","LMS Formative 3","LMS Formative 4","LMS Formative 5","Group discussion","Assignment 5","Retention drill","Clinical case"];
const TOPICS=["n1","n2","n3","n4","n5","f1","f2","f3","f4","f5"];
const FORM_TOPIC={"Formative 1":"f1","Formative 2":"f2","Formative 3":"f3","Formative 4":"f4","Formative 5":"f5"};

// lecture index from the bank's source label
function lecOf(src){
  const m=String(src||'').match(/Neonat(?:ology)?\s*(\d)/i);
  if(m) return Number(m[1]);
  if(/shaza/i.test(src||'')) return 11;
  return 1;
}
function sourceOf(tag){
  const t=String(tag||'');
  if(/assignment/i.test(t)) return 7;
  if(/group discussion/i.test(t)) return 6;
  if(/retention/i.test(t)) return 8;
  if(/clinical case/i.test(t)) return 9;
  return 0;
}

// ---- formatives ----
const formQ={}; // stem-hash -> {formative, num}
const Fs=[];
for(const [fname,qs] of Object.entries(formRaw)){
  const items=[];
  for(const q of qs){
    if(q.options.length!==4||!q.answer) { console.error('skip bad',fname,q.n); continue; }
    const ans='abcd'.indexOf(q.answer);
    const item={
      kind:'mcq', q:q.stem, options:q.options, answer:ans,
      lecture:0, lectureName:'', topic:FORM_TOPIC[fname],
      source:SOURCES.indexOf(fname), ref:'Q'+q.n, formative:fname,
      modelAnswer:'', note:'', n:q.n
    };
    items.push(item);
    formQ[h(q.stem)]=fname+'|'+q.n;
  }
  Fs.push({key:fname.toLowerCase().replace(/\s+/g,'-'),label:fname,items});
}

// ---- bank -> exams ----
const exams=[]; const writtenExams=[];
const qmeta={}; // hash -> meta
bank.forEach(p=>{
  const mcq=p.questions.map(q=>{
    const hash=h(q.stem);
    const lec=lecOf(q.source);
    const f=formQ[hash];
    const srcIdx=f?SOURCES.indexOf(f.split('|')[0]):sourceOf(q.tag);
    const ref=f?'Q'+f.split('|')[1]:'';
    qmeta[hash]={bank:q,paper:p.paper,lec,srcIdx,ref,formative:f?f.split('|')[0]:''};
    return {kind:'mcq', q:q.stem, options:q.options, answer:q.correct, lecture:lec, topic:'n'+p.paper,
      source:srcIdx, ref, formative:f?f.split('|')[0]:'', modelAnswer:'', note:'', n:0};
  });
  const wr=p.written.map(w=>({kind:'written', q:w.prompt, options:[], answer:0, lecture:lecOf(p.questions[0]&&p.questions[0].source)||p.paper,
      topic:'n'+p.paper, source:0, ref:'', formative:'', modelAnswer:(w.points||[]).join('\n'), note:'', n:0}));
  exams.push(mcq); writtenExams.push(wr);
});

// numbering per exam: MCQs 1..72 then written 73..82
const je=exams.map((mcq,i)=>{
  const all=[...mcq,...writtenExams[i]];
  return all.map((q,k)=>({...q, n:k+1}));
});
// je tuples
const jeTuples=je.map(arr=>arr.map(q=>[q.n, q.kind==='mcq'?0:1, q.q, q.options, q.answer, LECT.indexOf(q.lectureName||'')>=0?LECT.indexOf(q.lectureName):q.lecture-1, TOPICS.indexOf(q.topic), q.source, q.ref, q.formative, q.modelAnswer, q.note]));

// D exams
const D=je.map((arr,i)=>({n:i+1,title:'Exam '+(i+1),covers:LECT.slice(0,i+1),count:arr.length,mcq:arr.filter(q=>q.kind==='mcq').length,written:arr.filter(q=>q.kind==='written').length}));

// Qa / la from bank + Dr
const Qa={}; const la={};
for(const [hash,m] of Object.entries(qmeta)){
  const q=m.bank;
  Qa[hash]={ar:q.ar||'', en:q.en||''};
  const perQ=Dr[m.paper+':'+q.id];
  if(perQ){
    const entries=[];
    q.options.forEach((opt,idx)=>{
      if(idx===q.correct) return;
      const e=perQ[idx];
      if(!e) return;
      let txt=(e.wrong||'').trim();
      if(e.right) txt+=' ولو السؤال كان عن '+e.right.trim().replace(/^لو /,'');
      entries.push({k:[opt], ar:txt});
    });
    if(entries.length) la[hash]=entries;
  }
}
fs.writeFileSync('build_core.json',JSON.stringify({je:jeTuples,jeObj:je,D,Fs,Qa,la,qmeta,SOURCES,TOPICS,LECT},null,0));
console.log('exams',jeTuples.map(e=>e.length));
console.log('Fs',Fs.map(f=>f.label+':'+f.items.length));
console.log('Qa',Object.keys(Qa).length,'la',Object.keys(la).length,'qmeta',Object.keys(qmeta).length);
