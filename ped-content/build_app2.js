const fs=require('fs');
const {h}=require('./common.js');
const core=JSON.parse(fs.readFileSync('build_core.json','utf8'));
const boxes=JSON.parse(fs.readFileSync('boxes.json','utf8'));
const BASE=fs.readFileSync('/tmp/hep_old.js','utf8');
function loadJson(p,d){try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch(e){return d}}
const VT=loadJson('content/vt.json',{}), QA=loadJson('content/qa.json',{}), JT=loadJson('content/jt.json',{});
const OVR=loadJson('content/boxes_override.json',{});
const FVT=loadJson('content/fvt.json',{}), FQA=loadJson('content/fqa.json',{}), FJT=loadJson('content/fjt.json',{}), FLA=loadJson('content/fla.json',{});

function dec(s){s=String(s||"").trim().toLowerCase().replace(/\s+/g," ");var x=0;for(var i=0;i<s.length;i++){x=(Math.imul(x,31)+s.charCodeAt(i))|0}return String(x>>>0)}
const remap={}; for(const [kh,m] of Object.entries(core.qmeta)) remap[kh]=dec(m.bank.stem);
function rekey(o){const r={};for(const k of Object.keys(o)){const nk=remap[k]||k;r[nk]=o[k];}return r;}
const LECT=core.LECT, SOURCES=core.SOURCES, TOPICS=core.TOPICS;
const de=[[1,LECT[0]],[2,LECT[1]],[3,LECT[2]],[4,LECT[3]],[5,LECT[4]],[6,"Neonatology 1 GD & cases"],[7,"Neonatology 2 GD"],[8,"Neonatology 3 GD"],[9,"Neonatology 4 GD"],[10,"Neonatology 5 GD"],[11,"Neonatology GD and cases (Dr Shaza)"],[12,"Assignment 5"]];
const ke={}; TOPICS.forEach((t,i)=>{ke[t]=["","",Math.min(5,i+1),"",null,null,0,0]});
const zzQ=rekey(Object.fromEntries(Object.entries(core.Qa).map(([hash,q])=>[hash,QA[hash]||q])));
const La=rekey(Object.fromEntries(Object.entries(core.la))); Object.assign(La,FLA);
const zzJ={};
for(const [hash,m] of Object.entries(core.qmeta)){const q=m.bank;const txt=String(q.options[q.correct]);
  const val=(JT[hash+'|'+txt]||(QA[hash]&&QA[hash].ar)||q.ar||'').trim(); if(val) zzJ[hash]=val;}
Object.assign(zzJ,FJT);
const zzW={}; Object.assign(zzW,VT); Object.assign(zzW,FVT);
const zzO={};
for(const [hash,b] of Object.entries(boxes)){ if(b) zzO[hash]={l:b.l,p:b.p,x:b.x,y:b.y,w:b.w,h:b.h}; }
for(const [hash,b] of Object.entries(OVR)){ if(b) zzO[hash]={l:b.l,p:b.p,x:b.x,y:b.y,w:b.w,h:b.h}; else delete zzO[hash]; }
const zzD={}; const used=new Set(); Object.values(zzO).forEach(b=>used.add(b.l+'-'+b.p));
used.forEach(k=>{const [l,p]=k.split('-');zzD[k]=`slides/p${l}-${p}.webp`});

const zzHObj={};
Object.keys(La).forEach(k=>{const o={};La[k].forEach(e=>{(e.k||[]).forEach(t=>{const key=String(t).trim().toLowerCase().replace(/\s+/g," ").replace(/[.\s]+$/,"");o[key]=e.ar})});zzHObj[k]=o});

const data=`var de=${JSON.stringify(de)};
var De=${JSON.stringify(SOURCES)};
var Ve=${JSON.stringify(TOPICS)};
var je=${JSON.stringify(core.je)};
var ke=${JSON.stringify(ke)};
var D=${JSON.stringify(core.D)};
var zzQ=${JSON.stringify(zzQ)};
var zzF=${JSON.stringify(core.Fs)};
var zzJ=${JSON.stringify(zzJ)};
var zzW=${JSON.stringify(zzW)};
var zzH=${JSON.stringify(zzHObj)};
function zzq(s){s=String(s||"").trim().toLowerCase().replace(/\\s+/g," ");var x=0;for(var i=0;i<s.length;i++){x=(Math.imul(x,31)+s.charCodeAt(i))|0}return String(x>>>0)}
`;

let code=BASE.slice(BASE.indexOf('var We={'));
const reps=[
 ['function sa(i,t){return jt[`${i}|${t}`]}','function sa(i,t){return zzJ[i]}','sa'],
 ['function ra(i,t){return Vt[`${i}-${t}`]}','function ra(i,t){return zzW[i]}','ra'],
 ['function Pe(i,t){if(!t)return;let n=ha[i];if(n)return n[ca(t)]}','function Pe(i,t){if(!t)return;let n=zzH[i];if(n)return n[ca(t)]}','Pe'],
 ['function ya(i){let t=i.kind==="mcq"?i.options[i.answer]:"";return oa[`${i.topic}|${t}`]}','function ya(i){return zzO[zzq(i.q)]}','ya'],
 ['function na(i,t){return Dt[`${i}-${t}`]}','function na(i,t){return zzD[i+"-"+t]}','na'],
 ['o=ra(n??0,i.n)','o=ra(0,zzq(i.q))','ra call'],
 ['sa(i.topic,l)','sa(zzq(i.q),l)','sa call'],
 ['Pe(i.topic,l)','Pe(zzq(i.q),l)','Pe call'],
 ['let a=B[i.topic],r=t===i.answer','let a=zzQ[zzq(i.q)]||B[i.topic],r=t===i.answer','zzQ'],
 ['h||"\\u0645\\u0634 \\u0627\\u0644\\u0625\\u062C\\u0627\\u0628\\u0629 \\u0647\\u0646\\u0627."','h||""','filler'],
 ['function an(){','function an(){return zzF}function anOld(){','formatives']
];
for(const [a,b,label] of reps){ if(code.indexOf(a)<0){console.error('MISS',label);continue;} code=code.split(a).join(b); }
code=code.split('Hepatology').join('Neonatology').split('MTR-417').join('PED-419').split('hep4.').join('neo4.');
const txt=[
 ['Exam 1 is liver function tests alone; each later paper adds the next lecture and brings the earlier ones back, through to liver tumours.','Exam 1 is Neonatology 1 alone; each later paper adds the next lecture and brings the earlier ones back, through to Neonatology 5.'],
 ["Every question that came from one of this year's formatives, gathered under its own formative. Sit one alone, or sit a mix of them all. The same questions still sit inside the lecture papers, so a formative question you miss here also shows under its lecture.",'The real papers, imported whole from the files he sat them from. Each formative is one paper with all its questions in the order they came, nothing added and nothing left out. Sit one alone, or sit a mix of them all.'],
 ['Each formative sits its own questions; the lecture papers keep the same questions filed under their lecture.','Inside the formatives, the weak spots and the mistakes come from these papers only.']
];
for(const [a,b] of txt){ if(code.indexOf(a)<0) console.error('TEXTMISS',a.slice(0,40)); code=code.split(a).join(b); }
fs.writeFileSync('/workspace/medround/ped/app.js', BASE.slice(0,BASE.indexOf('var de=['))+data+code);
console.log('bytes',fs.statSync('/workspace/medround/ped/app.js').size,'Vt',Object.keys(zzW).length,'zzJ',Object.keys(zzJ).length,'La',Object.keys(La).length,'zzO',Object.keys(zzO).length,'zzQ',Object.keys(zzQ).length);
