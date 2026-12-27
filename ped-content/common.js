function h32(s){
  s=String(s).trim().toLowerCase().replace(/\s+/g,' ');
  let x=0;
  for(let i=0;i<s.length;i++){ x=(Math.imul(x,31)+s.charCodeAt(i))|0; }
  return (x>>>0).toString(36);
}
module.exports={h:h32};module.exports.toks=function(s){return String(s).toLowerCase().replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(w=>w.length>2);};
