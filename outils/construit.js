// Trie la banque d'exercices, la répartit entre les parcours, contrôle tout, puis assemble la page.
// node outils/construit.js brut1.jsonl … ; sans fichier : reprend donnees/banque.json
const fs=require('fs'),path=require('path'),cp=require('child_process'),R=path.join(__dirname,'..'),C=require('../src/engine.js'),K=require('../src/contenu.js');
const V=[0,1,3,3,5,9,100],DIR=[[-17,3],[-15,3],[15,3],[17,3],[-16,4],[-1,4],[1,4],[16,4]];
function ctl(L){const t='/tmp/ctl_in_'+process.pid;const n=4,parts=[...Array(n)].map((_,i)=>L.filter((_,k)=>k%n===i));parts.forEach((p,i)=>fs.writeFileSync(t+i,p.join('\n')+'\n'));cp.execSync(parts.map((_,i)=>`/tmp/ctl < ${t+i} > ${t+i}.o`).join(' & ')+' & wait',{shell:'/bin/bash'});const o=[];parts.forEach((p,i)=>fs.readFileSync(t+i+'.o','utf8').trim().split('\n').forEach((x,k)=>{if(p[k]!==undefined)o[k*n+i]=x}));return o}
const att=(p,s,by)=>{const o=[];const L=[];const b=p.b;for(const d of [-33,-31,-18,-14,14,18,31,33]){const t=s+d;if(!(t&0x88)&&b[t]===(2|by<<3))o.push(t)}for(const [d,k] of DIR){let t=s+d,n=1;while(!(t&0x88)){const x=b[t];if(x){if((x>>3)===by&&((x&7)===5||(x&7)===k||((x&7)===6&&n===1)||((x&7)===1&&n===1&&k===3&&((d>0)===(by===1)))))o.push(t);break}t+=d;n++}}return o};
const legalTo=(p,t)=>p.legal().filter(m=>((m>>7)&127)===t);
function classe(x){ // thèmes
  const p=new C.Pos(x.f),me=p.s,m0=p.material(me),T=new Set(),S=x.s;let low=0;
  for(let i=0;i<S.length;i+=2){
    const m=p.find(S[i]);if(!m)return null;const f=m&127,t=(m>>7)&127,pc=p.b[f]&7,cap=p.b[t]&7,q0=new C.Pos(p.fen());
    // défenseur : on prend le gardien d'une pièce qui tombe ensuite
    if(cap>1&&S[i+2]){const nt=C.sq(S[i+2].slice(2,4));if(nt!==t&&(p.b[nt]&7)>1&&(p.b[nt]>>3)!==me&&att(p,nt,me^1).includes(t))T.add('defenseur')}
    // case gardée seulement par une pièce clouée
    if(cap){const g=att(p,t,me^1);p.make(m);const rec=legalTo(p,t);p.undo();if(!rec.length&&g.some(s=>(p.b[s]&7)!==6))T.add('clouage');if(i===0&&!rec.length&&!g.length&&cap>1&&S.length===1)T.add('libre')}
    p.make(m);if((m>>14)&7)T.add('promotion');
    const kq=p.k[me^1],ck=att(p,kq,me);if(ck.length>1)T.add('double');
    const mv=p.b[t]&7,nx=S[i+2]&&[C.sq(S[i+2].slice(0,2)),C.sq(S[i+2].slice(2,4))];
    // découverte
    if(ck.some(s=>s!==t))T.add('decouverte');else if(nx&&nx[0]!==t){const sl=p.b[nx[0]]&7;if(sl>2&&sl<6&&(q0.b[nx[1]]&7)>1&&att(p,nx[1],me).includes(nx[0])&&!att(q0,nx[1],me).includes(nx[0])&&q0.b[nx[1]]===p.b[nx[1]])T.add('decouverte')}
    // fourchette
    if(cap<2){const cib=[];for(let s=0;s<120;s++){if(s&0x88)continue;const y=p.b[s];if(!y||(y>>3)===me||(y&7)===1)continue;if(!att(p,s,me).includes(t))continue;const v=y&7;if(v===6||V[v]>V[mv]||!att(p,s,me^1).length)cib.push(s)}if(cib.length>1&&(nx?nx[0]===t&&cib.includes(nx[1]):cib.some(s=>(p.b[s]&7)===6)&&!legalTo(p,t).length&&x.t==='t'))T.add('fourchette')}
    // enfilade et clouage sur une ligne
    if(mv>2&&mv<6)for(const [d,k] of DIR){if(mv!==5&&mv!==k)continue;let s=t+d,a=-1,b=-1;while(!(s&0x88)){if(p.b[s]){if(a<0)a=s;else{b=s;break}}s+=d}if(b<0||(p.b[a]>>3)===me||(p.b[b]>>3)===me)continue;const va=p.b[a]&7,vb=p.b[b]&7;if(vb===1||va===1)continue;if((va===6||V[va]>V[vb])&&(V[vb]>V[mv]||!att(p,b,me^1).filter(z=>z!==a).length)&&(nx?nx[0]===t&&nx[1]===b:va===6&&!legalTo(p,t).length))T.add('enfilade');if(vb===6&&V[va]>=3&&nx&&nx[1]===a)T.add('clouage')}
    if(S[i+1]){const r=p.find(S[i+1]);if(!r)return null;p.make(r);low=Math.min(low,p.material(me)-m0)}
  }
  if(low<=-2)T.add('sacrifice');
  if(p.status()==='mat'){const k=p.k[p.s],by=att(p,k,me),r=k>>4;if(r===(p.s?7:0)&&by.length===1&&(p.b[by[0]]&7)>3&&(by[0]>>4)===r){const d=p.s?-16:16;let n=0;for(const e of [-1,0,1]){const s=k+d+e;if(!(s&0x88)&&p.b[s]&&(p.b[s]>>3)===p.s)n++}if(n>1)T.add('couloir')}if(by.length===1&&(p.b[by[0]]&7)===2){let l=1;for(const [d] of DIR){const s=k+d;if(!(s&0x88)&&!(p.b[s]&&(p.b[s]>>3)===p.s))l=0}if(l)T.add('etouffe')}}
  const q=new C.Pos(x.f),m1=q.find(S[0]);q.make(m1);const ch=q.inCheck();q.undo();if(!ch&&!q.b[(m1>>7)&127]&&!((m1>>14)&7)&&x.t!=='t'&&x.t!=='m1')T.add('calme');
  // difficulté estimée
  let nch=0;const L=q.legal();for(const m of L){q.make(m);if(q.inCheck())nch++;q.undo()}const calme=!ch&&!q.b[(m1>>7)&127];
  let r;if(x.t[0]==='m')r=[0,430,930,1380][+x.t[1]]+Math.min(nch-1,9)*(x.t==='m1'?26:22)+(L.length>32?45:0)+(calme&&x.t!=='m1'?230:0)+(T.has('sacrifice')?130:0)+((q.b[m1&127]&7)===2?35:0)+(T.has('double')||T.has('decouverte')?60:0);
  else{r=720+(S.length-1)/2*230+(calme?170:0)+(ch?0:50)+(T.has('sacrifice')?170:0)+(T.has('libre')?-190:0)+(T.has('decouverte')?60:0)+(L.length>35?40:0);}
  return {T:[...T],r:Math.round(r)};
}
const files=process.argv.slice(2).filter(a=>a.endsWith('.jsonl'));let bank;
if(files.length){
  const raw=[],vu=new Set();for(const f of files)for(const l of fs.readFileSync(f,'utf8').split('\n')){if(!l)continue;let x;try{x=JSON.parse(l)}catch(e){continue}const k=x.f.split(' ').slice(0,2).join(' ');if(vu.has(k))continue;vu.add(k);x.f=x.f.split(' ').slice(0,4).join(' ');raw.push(x)}
  const o=ctl(raw.map(x=>x.t+'|'+x.f+'|'+x.s.join(' ')));const ko={};bank=raw.filter((x,i)=>{if(o[i].startsWith('OK')){const g=o[i].split(' ');if(g[1])x.g=+g[1];return true}const w=o[i].replace(/-?\d+/g,'n');ko[w]=(ko[w]||0)+1;return false});
  console.log('positions trouvées',raw.length,'gardées après second contrôle',bank.length,ko);
  bank=bank.map(x=>{const c=classe(x);if(!c)return null;return Object.assign(x,{m:c.T,r:c.r})}).filter(Boolean);
  // au plus deux exercices tirés d'une même partie (même structure de pions)
  const pion=x=>x.f.split(' ')[0].replace(/[^pP1-8\/]/g,y=>'1');const cnt={};bank=bank.filter(x=>{const k=pion(x)+x.t;cnt[k]=(cnt[k]||0)+1;return cnt[k]<2});
  const h=s=>{let a=5381;for(const c of s)a=(a*33^c.charCodeAt(0))>>>0;return a.toString(36)};bank.forEach(x=>x.id=(x.t==='t'?'t':x.t+'-')+h(x.t+x.f));
  for(const t of ['m1','m2','m3','t']){const P=bank.filter(x=>x.t===t).sort((a,b)=>a.r-b.r);P.forEach((x,i)=>x.d=1+Math.floor(i/P.length*5))}
  fs.writeFileSync(R+'/donnees/banque.json',JSON.stringify(bank).replace(/\},\{/g,'},\n{'));
}else bank=JSON.parse(fs.readFileSync(R+'/donnees/banque.json','utf8'));
const st={};bank.forEach(x=>{st[x.t]=(st[x.t]||0)+1;x.m.forEach(m=>st[m]=(st[m]||0)+1);if(x.t==='t')st['t'+(x.s.length+1)/2]=(st['t'+(x.s.length+1)/2]||0)+1});console.log(JSON.stringify(st));
/* répartition */
const pris=new Set(),manque=[];const dans={m1:x=>x.t==='m1',m2:x=>x.t==='m2',m3:x=>x.t==='m3',m12:x=>x.t==='m1'||x.t==='m2','m*':x=>x.t[0]==='m',t:x=>x.t==='t',t2:x=>x.t==='t'&&x.s.length>=3,t3:x=>x.t==='t'&&x.s.length>=5,'*':x=>x.t!=='m1'};
function tire(s,n,qui){let P=bank.filter(x=>!pris.has(x.id)&&dans[s.pool](x)&&(!s.tag||x.m.includes(s.tag))&&(!s.filtre||s.filtre(x)));let Q=P.filter(x=>x.d<=(s.max||5)&&x.d>=(s.min||1));if(Q.length<n){Q=Q.concat(P.filter(x=>!Q.includes(x)).sort((a,b)=>a.r-b.r));}
  if(s.pool==='t'&&!s.tag)Q=Q.filter(x=>x.g>=200||x.s.length>1);Q.sort((a,b)=>a.r-b.r||(a.id<b.id?-1:1));let o=[];if(Q.length<=n)o=Q;else for(let i=0;i<n;i++)o.push(Q[Math.floor((i+.5)*Q.length/n)]);if(o.length<n)manque.push(qui+' : '+o.length+'/'+n+' '+s.pool+' '+(s.tag||''));o.forEach(x=>pris.add(x.id));return o.map(x=>x.id)}
const D={lecons:{},yusu:[],polgar:[],wood:[],sov:[]};const Le=[].concat(...K.ETAPES.map(e=>e.l),K.DESEQ,K.FINALES);
// d'abord les thèmes rares, puis le reste
const ord=[];Le.forEach(l=>{l.e.forEach((e,i)=>{if(e.pool)ord.push({s:e,n:e.n,q:l.id,put:o=>e._=o})})});K.YUSU.forEach(g=>g.c.forEach(c=>{c.pool&&ord.push({s:c,n:8,q:c.id,put:o=>c._=o})}));
const rare=o=>bank.filter(x=>dans[o.s.pool](x)&&(!o.s.tag||x.m.includes(o.s.tag))).length/(o.s.tag?1:.1);ord.sort((a,b)=>rare(a)-rare(b)).forEach(o=>o.put(tire(o.s,o.n,o.q)));
Le.forEach(l=>{D.lecons[l.id]=[].concat(...l.e.map((e,i)=>e.pool?e._:[l.id+'.'+i]))});
const by=Object.fromEntries(bank.map(x=>[x.id,x]));
K.YUSU.forEach(g=>g.c.forEach(c=>{const I=c._.map(i=>by[i]).sort((a,b)=>a.r-b.r).map(x=>x.id);const ex=[I[0],I[3]||I[1]],t=I.filter(i=>!ex.includes(i));D.yusu.push({id:c.id,ex,ids:t,pts:t.map((_,i)=>i<2?1:i<4?2:3)})}));
D.wood=tire({pool:'t',min:1,max:5,filtre:x=>!x.m.includes('libre')},52,'wood').concat(tire({pool:'m2'},8,'wood'));{const A=D.wood.map(i=>by[i]).sort((a,b)=>a.r-b.r).map(x=>x.id);D.wood=A}
D.sov=tire({pool:'t2',min:2,filtre:x=>new C.Pos(x.f).legal().length>9},12,'sov').sort((a,b)=>by[a].r-by[b].r);
for(const [n,max] of [[1,10],[2,8],[3,5]]){const P=bank.filter(x=>x.t==='m'+n&&!pris.has(x.id)).sort((a,b)=>a.r-b.r);const k=Math.min(max,Math.floor(P.length/12));for(let i=0;i<k;i++){const seg=P.slice(Math.floor(i*P.length/k),Math.floor((i+1)*P.length/k)).slice(0,12);seg.forEach(x=>pris.add(x.id));D.polgar.push({n,t:String(i+1),ids:seg.map(x=>x.id)})}}
if(manque.length)console.log('MANQUE',manque.join(' ; '));
/* étoiles : minimum calculé */
function etoiles(e){const p0=new C.Pos(e.f),s0=C.sq(e.s),pc=p0.b[s0],G=e.g.map(C.sq),full=(1<<G.length)-1;let F=[[s0,0]],v=new Set([s0+',0']),d=0;while(F.length&&d<20){d++;const N=[];for(const [s,g] of F){const p=new C.Pos(e.f);p.b[s0]=0;p.b[s]=pc;for(const m of p.pseudo(false)){if((m&127)!==s)continue;const t=(m>>7)&127,i=G.indexOf(t),h=i<0?g:g|1<<i;if(h===full)return d;if(!v.has(t+','+h)){v.add(t+','+h);N.push([t,h])}}}F=N}return 0}
/* contrôle des leçons */
const err=[];const roi=f=>/k/.test(f.split(' ')[0])&&/K/.test(f.split(' ')[0]);const L=[],Lq=[];
Le.concat([{id:'j',p:[],e:K.AJOUER.map(j=>Object.assign({k:'jeu'},j))}]).forEach(l=>{l.p.forEach((p,i)=>{if(roi(p.f)){L.push('l|'+p.f+'|');Lq.push(l.id+' page '+i)}});l.e.forEach((e,i)=>{const q=l.id+'.'+i;if(e.pool)return;
  if(e.f&&roi(e.f)){L.push('l|'+e.f+'|'+(e.ok&&e.k==='coup'?e.ok[0]:''));Lq.push(q)}
  if(e.k==='etoiles'){e.n=etoiles(e);if(!e.n)err.push(q+' étoiles impossibles')}
  if(e.k==='coup'){const p=new C.Pos(e.f),A=p.legal(),h={legal:()=>A,mat1:()=>C.mates(p,1),echec:()=>A.filter(m=>{p.make(m);const c=p.inCheck();p.undo();return c}),ligne7:()=>A.filter(m=>((m>>7)&127)>>4===6)}[e.pred];if(e.pred==='consigne'){if(!e.ok.every(u=>p.find(u)))err.push(q+' illégal')}else if(h){const a=h().map(C.uci).sort().join();if(a!==e.ok.slice().sort().join())err.push(q+' '+e.pred+' '+a)}else{const r=C.think(p,{depth:9,multi:3}).lines;const s=r.find(x=>e.ok.includes(x.uci));if(!s||r[0].score-s.score>60)err.push(q+' avis moteur : '+r.map(x=>x.uci+' '+x.score).join(', ')+' attendu '+e.ok)}}
  if(e.k==='choix'&&e.pred){const p=new C.Pos(e.f);let v;if(e.pred==='roque')v=p.legal().some(m=>(m>>17)&2)?'oui':'non';if(e.pred==='kpk')v=C.kpkWin(p)?'gain':'nulle';const w=e.c[e.r];if((e.pred==='roque'&&!w.toLowerCase().startsWith(v))||(e.pred==='kpk'&&((v==='gain')!==/^(Oui|Gain)/.test(w))))err.push(q+' '+e.pred+' '+v)}
  if(e.k==='jeu'){const p=new C.Pos(e.f),k=C.kpkWin(p);if(k!==null){if((e.but==='nulle')===k)err.push(q+' kpk '+k)}else{const r=C.think(p,{ms:600}).lines[0];const ok=e.but==='nulle'?Math.abs(r.score)<200||r.score>0:r.score>120;if(!ok&&e.id!=='j6')err.push(q+' avis '+r.score)}}
})});
ctl(L).forEach((r,i)=>{if(!r.startsWith('OK'))err.push(Lq[i]+' '+r+' '+L[i])});
if(err.length)console.log('À REVOIR\n'+err.join('\n'));
D.banque=bank.filter(x=>pris.has(x.id)).map(x=>[x.id,x.t==='t'?'t':x.t,x.r,x.d,x.m.join(','),x.f,x.s.join(' ')].join('|'));
let cont=fs.readFileSync(R+'/src/contenu.js','utf8').replace(/if \(typeof module[^\n]*\n?/,'');const min={};Le.forEach(l=>l.e.forEach((e,i)=>{if(e.k==='etoiles')min[l.id+'.'+i]=e.n}));
cont+='Object.keys(MINI).forEach(function (k) { var a = k.split("."); [].concat.apply([], ETAPES.map(function (e) { return e.l; })).forEach(function (l) { if (l.id === a[0]) l.e[+a[1]].n = MINI[k]; }); });\n';
const don='var MINI = '+JSON.stringify(min)+';\nvar DONNEES = '+JSON.stringify(D).replace(/","/g,'",\n"').replace(/</g,'\\u003c')+';\n';
const rd=f=>fs.readFileSync(R+'/src/'+f,'utf8');let css=rd('style.css');
{const cl={},so={};css=css.replace(/--([a-z]+):light-dark\(([^,]+),([^)]+)\)/g,(a,n,x,y)=>{cl[n]=x;so[n]=y;return '--'+n+':'+x});const dk=Object.entries(so).map(([n,y])=>'--'+n+':'+y).join(';');css=css.replace(':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}',`:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark;${dk}}\n@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${dk}}}`);if(/light-dark/.test(css.replace(/color-scheme:light dark/g,'')))console.log('light-dark restant')}
const nav=[['accueil','Accueil',6],['methodes','Méthodes',2],['jouer','Jouer',1],['revoir','Réviser',4],['niveau','Niveau',5]].map(([v,t,p])=>`<button data-a="onglet" data-v="${v}"><svg class="pc b" viewBox="0 0 45 45"><use href="#p${p}"/></svg>${t}</button>`).join('');
const page=font=>`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Six méthodes d'échecs</title>
<meta name="claude:search" content="Jeu d'entraînement aux échecs en français, du débutant complet au joueur avancé. On suit six parcours (étapes, Polgár, Woodpecker, Silman, Yusupov, école soviétique) avec exercices, parties guidées ou libres contre l'ordinateur, révision et suivi du niveau. Échiquier vert d'eau et sable, bandeaux pétrole. Aussi appelé chess trainer, tactique, problèmes d'échecs.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0f3a40">
${font?'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Sans+Condensed:wght@700&family=Fira+Sans:wght@400;500;600&display=swap">\n':''}<style>
${css}</style></head><body>
${rd('pieces.svg')}
<main id="app"><p style="padding:24px">Mise en place des pièces…</p></main><nav aria-label="Rubriques">${nav}</nav><div id="pr"></div>
<script id="moteur">
${rd('engine.js')}</script>
<script>
${don}${cont}</script>
<script>{
${rd('1-base.js')}
${rd('2-exercices.js')}
${rd('3-partie.js')}}</script></body></html>
`;
fs.mkdirSync(R+'/dist/android',{recursive:true});fs.writeFileSync(R+'/dist/index.html',page(true));fs.writeFileSync(R+'/dist/android/index.html',page(false));
/* version web installable : dossier docs, chemins relatifs, marche hors connexion */
{const tete='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icone-192.png"><link rel="apple-touch-icon" href="icone-180.png">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Échecs"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n';
const w=page(false).replace('<style>',()=>tete+'<style>').replace('</body></html>',()=>'<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});</script></body></html>');
const v=require('crypto').createHash('sha256').update(w).digest('hex').slice(0,10);fs.mkdirSync(R+'/docs',{recursive:true});fs.writeFileSync(R+'/docs/index.html',w);fs.writeFileSync(R+'/docs/sw.js',rd('sw.js').replace('VERSION_AUTO',v));fs.copyFileSync(R+'/src/manifest.webmanifest',R+'/docs/manifest.webmanifest');fs.writeFileSync(R+'/docs/.nojekyll','')}
console.log('exercices placés',pris.size,'leçons',Le.length,'polgar',D.polgar.map(s=>s.n+'×'+s.ids.length).join(' '),'wood',D.wood.length,'yusu',D.yusu.map(y=>y.ids.length).join(),'sov',D.sov.length,'page',Math.round(page(true).length/1024)+' Ko');
