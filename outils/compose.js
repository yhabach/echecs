// Compose des positions originales au hasard (peu de pièces) et garde celles où une vraie combinaison, unique, gagne.
const C=require('../src/engine.js'),fs=require('fs');const [,,seed,secs,out,mode]=process.argv;let s=+seed*104729+7;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},ri=n=>rnd()*n|0;
const end=Date.now()+secs*1000,O=[],{uci}=C,LET=' PNBRQK';let cnt={},vus=0,tour=true;
function fenAlea(){const b=Array(128).fill('');const put=(l,t)=>{for(let k=0;k<30;k++){const q=t();if(!(q&0x88)&&!b[q]){b[q]=l;return q}}return -1};
  const roi=w=>{const y=w?0:7,x=rnd();return x<.55?y*16+[6,7,6,1,2][ri(5)]:x<.8?y*16+3+ri(3):(w?ri(4):4+ri(4))*16+ri(8)};put('K',()=>roi(1));put('k',()=>roi(0));
  // positions orientées vers un thème : pion avancé, pièce clouée, découverte
  if(mode){const w=rnd()<.5,mj=l=>w?l:l.toLowerCase(),ad=l=>w?l.toLowerCase():l;let kq=-1;for(let q=0;q<128;q++)if(b[q]===(w?'k':'K'))kq=q;
    if(mode==='promo')put(mj('P'),()=>(w?5+ri(2):2-ri(2))*16+ri(8));
    else{const ds=[-17,-15,15,17,-16,-1,1,16],k=ri(8),d=ds[k],sl=mj(k<4?(rnd()<.75?'B':'Q'):(rnd()<.75?'R':'Q')),a1=1+ri(3),a2=a1+1+ri(3),x=kq+d*a1,y=kq+d*a2;if(!(x&0x88)&&!(y&0x88)&&!b[x]&&!b[y]){b[y]=sl;b[x]=mode==='cloue'?ad('NBRQN'[ri(5)]):mj('NNBRP'[ri(4)])}}
    tour=w}else tour=rnd()<.5;
  const n=1+ri(5);for(let i=0;i<n;i++){put('P',()=>((rnd()<.8?1+ri(2):3+ri(4))*16+ri(8)));put('p',()=>((rnd()<.8?6-ri(2):4-ri(4))*16+ri(8)))}
  const pcs='NNBBRRRQQ';const a=1+ri(4),c=Math.max(1,a-1+ri(3));for(let i=0;i<a;i++)put(pcs[ri(9)],()=>ri(8)*16+ri(8));for(let i=0;i<c;i++)put(pcs[ri(9)].toLowerCase(),()=>ri(8)*16+ri(8));
  let f='';for(let r=7;r>=0;r--){let e=0;for(let x=0;x<8;x++){const p=b[r*16+x];if(!p)e++;else{if(e)f+=e;e=0;f+=p}}if(e)f+=e;if(r)f+='/'}return f+(tour?' w - - 0 1':' b - - 0 1')}
function mateLine(p,n){const L=[],q=new C.Pos(p.fen());for(let k=n;k>0;k--){const w=C.mates(q,k);if(!w.length)return null;L.push(uci(w[0]));q.make(w[0]);if(k>1){const d=C.defend(q,k-1);L.push(uci(d));q.make(d)}}return L}
while(Date.now()<end){const p=new C.Pos(fenAlea());vus++;if(p.attacked(p.k[p.s^1],p.s)||Math.abs((p.k[0]&7)-(p.k[1]&7))<2&&Math.abs((p.k[0]>>4)-(p.k[1]>>4))<2)continue;if(p.inCheck()&&rnd()<.9)continue;const mat=p.material(p.s);if(mat>3||mat<-7)continue;
  const a=C.think(p,{depth:4,multi:2,nodes:40000}).lines;if(a.length<2)continue;const A=a[0];
  if(A.score>C.MATE-8){for(let n=1;n<=3;n++){const w=C.mates(p,n);if(!w.length)continue;if(w.length===1&&(n>1||rnd()<.5)){const l=mateLine(p,n);if(l){O.push({t:'m'+n,f:p.fen(),s:l,mat});cnt['m'+n]=(cnt['m'+n]||0)+1}}break}continue}
  if(A.score<180||a[1].score>140||A.score-a[1].score<170)continue;
  const t=(A.m>>7)&127,cap=p.b[t]&7;if(cap>1){p.make(A.m);const rec=p.legal().some(m=>((m>>7)&127)===t);p.undo();if(!rec&&rnd()<.93)continue}
  C.clearTT();const b=C.think(p,{depth:9,multi:2,nodes:700000}).lines;if(b[0].uci!==A.uci||b[0].score<190||b[0].score>20000||b[0].score-b[1].score<170||b[1].score>140)continue;
  const L=[b[0].uci],q=new C.Pos(p.fen());q.make(b[0].m);for(let k=0;k<4;k++){if(q.status())break;const r=C.think(q,{depth:8,nodes:350000}).lines[0],u=uci(r.m);q.make(r.m);if(q.status())break;const z=C.think(q,{depth:8,multi:2,nodes:500000}).lines;if(!(z.length<2||z[0].score-z[1].score>=140&&z[0].score>=180))break;L.push(u,z[0].uci);q.make(z[0].m)}
  if(L.length===1&&cap&&rnd()<.8)continue;O.push({t:'t',f:p.fen(),s:L,mat,e:b[0].score,e2:b[1].score});cnt['t'+(L.length+1)/2]=(cnt['t'+(L.length+1)/2]||0)+1}
fs.writeFileSync(out,O.map(x=>JSON.stringify(x)).join('\n')+'\n');console.log(seed,vus,JSON.stringify(cnt));
