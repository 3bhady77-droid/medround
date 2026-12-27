const {execSync}=require('child_process');const fs=require('fs');
const groups=JSON.parse(fs.readFileSync('imgonly.json','utf8'));
const out={};
let done=0;
for(const k of Object.keys(groups)){
  const [l,p]=k.split('-').map(Number);
  const src=`pages/l${l}-p${p}.png`;
  if(!fs.existsSync(src)){ console.error('missing',src); continue; }
  let tsv='';
  try{ tsv=execSync(`tesseract ${src} - --psm 3 tsv 2>/dev/null`,{maxBuffer:1e8}).toString(); }catch(e){ console.error('ocr fail',k); continue; }
  const lines=tsv.split('\n').slice(1);
  const words=[];
  for(const line of lines){
    const c=line.split('\t');
    if(c.length<12) continue;
    const t=c[11].trim(); if(!t) continue;
    const conf=parseFloat(c[10]); if(!(conf>40)) continue;
    const left=+c[6],top=+c[7],w=+c[8],h=+c[9];
    if(!w||!h) continue;
    words.push({x0:left,y0:top,x1:left+w,y1:top+h,t});
  }
  if(!words.length){ continue; }
  const maxX=Math.max(...words.map(w=>w.x1)), maxY=Math.max(...words.map(w=>w.y1));
  // page size in px from identify
  const dim=execSync(`identify -format "%w %h" ${src}`).toString().trim().split(' ').map(Number);
  out[k]={w:dim[0],h:dim[1],words,text:words.map(w=>w.t).join(' ')};
  done++;
}
fs.writeFileSync('pages_ocr.json',JSON.stringify(out));
console.log('ocr pages',done,'of',Object.keys(groups).length);
