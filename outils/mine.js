// Fabrique des positions originales : l'ordinateur joue contre lui-même avec des fautes, on garde les moments où un seul coup gagne.
const C=require('../src/engine.js'),fs=require('fs');const [,,seed,secs,out]=process.argv;let s=+seed*7919+13;Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const end=Date.now()+secs*1000,o=fs.createWriteStream(out),seen=new Set();const {uci}=C;
function key(p){return p.fen().split(' ').slice(0,2).join(' ')}
function line(p,n){// ligne principale d'un mat en n
  const L=[];const p2=new C.Pos(p.fen());for(let k=n;k>0;k--){const w=C.mates(p2,k);if(!w.length)return null;L.push(uci(w[0]));p2.make(w[0]);if(k>1){const d=C.defend(p2,k-1);L.push(uci(d));p2.make(d)}}return L}
let games=0,cnt={};
while(Date.now()<end){games++;C.clearTT();const p=new C.Pos();let prev=0;const strong=Math.random()<.5?2:3;
  for(let i=0;i<160;i++){if(p.status())break;let mv=null;
    if(i<8){const L=C.think(p,{depth:2,multi:12}).lines.filter(l=>l.score>-60);mv=(L.length?L[Math.random()*L.length|0]:C.think(p,{depth:2}).lines[0]).m}
    else{
      const k=key(p);
      const L0=C.think(p,{depth:3,multi:6}).lines;
      if(!seen.has(k)){seen.add(k);const mat=p.material(p.s);let done=false;
        const big=mat<=9&&L0[0].score>-200?C.think(p,{depth:5,nodes:60000}).lines[0].score:0;
        for(let n=1;big>C.MATE-10&&n<=3&&!done;n++){ if(false)break;
          // test rapide : la recherche voit-elle un mat ?
          if(n===1){if(!C.win(p,1))continue}else{const r=C.think(p,{depth:n*2,nodes:90000}).lines[0];if(!r||r.score<C.MATE-2*n)continue}
          const w=C.mates(p,n);if(w.length)done=true;if(w.length===1&&mat<=(n===1?9:7)){const l=line(p,n);if(l){o.write(JSON.stringify({t:'m'+n,f:p.fen(),s:l,mat})+'\n');cnt['m'+n]=(cnt['m'+n]||0)+1}}}
        if(!done&&mat>=-4&&mat<=4&&L0.length>1&&L0[0].score-L0[1].score>=110&&L0[0].score>120){const a=C.think(p,{depth:6,multi:2,nodes:150000}).lines;
          if(a.length>1&&a[0].score>=180&&a[0].score<20000&&a[1].score<=a[0].score-170&&a[1].score<150){
            C.clearTT();const b=C.think(p,{depth:9,multi:2,nodes:1200000}).lines;
            if(b[0].uci===a[0].uci&&b[0].score>=190&&b[0].score<20000&&b[1].score<=b[0].score-170&&b[1].score<140){
              // suite : tant que le coup du joueur est unique
              const L=[b[0].uci],q=new C.Pos(p.fen());let sc=b[0].score;q.make(b[0].m);
              for(let k2=0;k2<4;k2++){if(q.status())break;const r=C.think(q,{depth:8,nodes:500000}).lines[0];const u=uci(r.m);q.make(r.m);if(q.status()){break}
                const z=C.think(q,{depth:8,multi:2,nodes:700000}).lines;const uniq=z.length<2||z[0].score-z[1].score>=140&&z[0].score>=180;
                if(!uniq)break;L.push(u,z[0].uci);q.make(z[0].m)}
              o.write(JSON.stringify({t:'t',f:p.fen(),s:L,mat,e:sc,e2:b[1].score,prev})+'\n');cnt.t=(cnt.t||0)+1}}}}
      const L=L0;
      if(Math.random()<.16){const A=p.legal();mv=A[Math.random()*A.length|0]}else{let bs=-1e9;for(const l of L){const v=l.score+(Math.random()*2-1)*70;if(v>bs){bs=v;mv=l.m}}}
      if(L[0].score>1500&&L[0].score<20000&&Math.random()<.1)break;
    }
    p.make(mv);
  }}
o.end();console.log(seed,games,JSON.stringify(cnt));
