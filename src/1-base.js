/* Outils, sauvegarde, échiquier. */
var C = Chess, Pos = C.Pos, $ = function (i) { return document.getElementById(i); };
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); }
function jour(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function plusJours(n) { var d = new Date(); d.setDate(d.getDate() + n); return jour(d); }
function duree(ms) { var s = Math.round(ms / 1000), m = s / 60 | 0; return m ? m + " min " + ("0" + s % 60).slice(-2) : s + " s"; }
function pl(n, a, b) { return n + " " + (n > 1 ? (b || a + "s") : a); }

/* ---------- sauvegarde : clé -> [valeur, date] ; la plus récente gagne ---------- */
var CLE = "echecs6", S = {}, base = null, sales = {}, minuteur = 0;
try { S = JSON.parse(localStorage.getItem(CLE) || "{}") || {}; } catch (e) { S = {}; }
function lire(k, d) { return S[k] ? S[k][0] : d; }
function garder(k, v) { S[k] = [v, Date.now()]; sales[part(k)] = 1; clearTimeout(minuteur); minuteur = setTimeout(ecrire, 500); }
function part(k) { return k[0] === "g" ? "parties" : k[0] === "x" ? "exercices" : "suivi"; }
function ecrire() {
  try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { }
  if (!base) return; Object.keys(sales).forEach(function (p) { var o = {}; for (var k in S) if (part(k) === p) o[k] = S[k]; delete sales[p]; base.doc(p).set({ j: JSON.stringify(o) }).catch(function () { sales[p] = 1; }); });
}
function fusion(o) { var n = 0; for (var k in o) if (Array.isArray(o[k]) && (!S[k] || o[k][1] > S[k][1])) { S[k] = o[k]; n++; } return n; }
function relier() {
  if (!window.claude || !claude.use) return;
  Promise.all([claude.use("db"), claude.use("user")]).then(function (r) {
    if (!r[0] || !r[1]) return; return r[1].id().then(function (id) {
      if (!id) return; var col = r[0].collection("data/users/" + id), P = ["parties", "exercices", "suivi"];
      return Promise.all(P.map(function (p) { return col.doc(p).get(); })).then(function (D) {
        var n = 0; D.forEach(function (s) { if (s.exists) try { n += fusion(JSON.parse(s.data().j)); } catch (e) { } });
        base = col; P.forEach(function (p) { sales[p] = 1; }); ecrire(); if (n && V.n === "accueil") dessine();
      });
    });
  }).catch(function () { });
}
function codeSortie() { return "ECHECS6:" + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function codeEntree(t) { var o = JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s/g, "").replace(/^ECHECS6:/, ""))))); if (!o || typeof o !== "object") throw 0; var n = fusion(o); sales = { parties: 1, exercices: 1, suivi: 1 }; ecrire(); return n; }

/* ---------- niveau d'apprentissage ---------- */
var BANDES = [[0, "Découverte"], [600, "Débutant"], [900, "Intermédiaire"], [1250, "Confirmé"], [1600, "Avancé"], [2000, "Expert"]];
function cote() { return lire("s.cote", 400); }
function bande(r) { var i = 0; while (i < BANDES.length - 1 && r >= BANDES[i + 1][0]) i++; var a = BANDES[i][0], b = i < BANDES.length - 1 ? BANDES[i + 1][0] : a + 400; return { i: i, n: BANDES[i][1], p: Math.max(0, Math.min(1, (r - (i ? a : 300)) / (b - (i ? a : 300)))), suiv: BANDES[i + 1] }; }
function noter(diff, score, k) { // évolution façon Elo ; repère interne au jeu
  var r = cote(), e = 1 / (1 + Math.pow(10, (diff - r) / 400)), n = Math.max(300, Math.round(r + (k || 24) * (score - e))); garder("s.cote", n);
  var h = lire("s.hist", {}), d = jour(); h[d] = [n, ((h[d] || [0, 0])[1]) + 1]; garder("s.hist", h); return n - r;
}
function serie() { var h = lire("s.hist", {}), n = 0, d = new Date(); if (!h[jour(d)]) d.setDate(d.getDate() - 1); while (h[jour(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }

/* ---------- exercices ---------- */
var BANQUE = {}, PAR = {};
DONNEES.banque.forEach(function (l) { var a = l.split("|"); BANQUE[a[0]] = { id: a[0], k: a[1][0] === "m" ? "mat" : "tac", n: +a[1][1] || 0, r: +a[2], d: +a[3], m: a[4] ? a[4].split(",") : [], f: a[5], s: a[6].split(" ") }; });
[].concat.apply([], ETAPES.map(function (e) { return e.l; })).concat(DESEQ, FINALES).forEach(function (l) { PAR[l.id] = l; });
function exo(id) {
  if (BANQUE[id]) return BANQUE[id];
  if (id.slice(0, 2) === "p:") { var q = lire("s.perso", {})[id]; return q ? { id: id, k: "perso", f: q.f, ok: q.ok, x: q.x, q: "Ta partie : trouve mieux que " + q.j + ".", r: 900 } : null; }
  if (id[0] === "j") return Object.assign({ k: "jeu", id: id, r: 1300 }, AJOUER.filter(function (a) { return a.id === id; })[0]);
  var a = id.split("."), l = PAR[a[0]], e = l && l.e[+a[1]]; return e ? Object.assign({ id: id, r: 330 + 90 * (+a[0][1] || 1) + (a[0][0] === "e" ? 0 : 250) }, e) : null;
}
function idsLecon(l) { return DONNEES.lecons[l.id]; }
function fait(id) { var x = lire("x." + id); return !!(x && x[0] > 0); }
function avance(ids) { var n = 0; ids.forEach(function (i) { if (fait(i)) n++; }); return n; }
function resultat(id, score, diff) { // score 1 du premier coup, 0.5 avec aide, 0 raté
  var x = lire("x." + id), d = jour(), b = x ? x.slice() : [0, 0, "", 0, ""], delta = 0; // [meilleur, essais, dernier jour noté, boîte, à revoir le]
  if (b[2] !== d) delta = noter(diff || 500, score); b[0] = Math.max(b[0], score); b[1]++; b[2] = d;
  if (score < 1) { b[3] = 1; b[4] = plusJours(1); } else if (b[3]) { if (!b[4] || b[4] <= d) { b[3]++; b[4] = b[3] > 4 ? "" : plusJours([0, 1, 3, 7, 21][b[3]]); if (b[3] > 4) b[3] = 0; } }
  garder("x." + id, b); return delta;
}
function aRevoir(tout) { var d = jour(), o = []; for (var k in S) if (k.slice(0, 2) === "x.") { var b = S[k][0]; if (b[3] && b[4] && (tout || b[4] <= d) && exo(k.slice(2))) o.push(k.slice(2)); } return o; }

/* ---------- calcul en arrière-plan ---------- */
var W = null, att = {}, num = 0;
(function () { try { var src = $("moteur").textContent + ";onmessage=function(e){var q=e.data,r;try{r=Tache(q)}catch(x){r={err:String(x)}}postMessage({i:q.i,r:r})};" + Tache.toString(); W = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" }))); W.onmessage = function (e) { var f = att[e.data.i]; delete att[e.data.i]; if (f) f(e.data.r); }; W.onerror = function () { W = null; var a = att; att = {}; for (var k in a) a[k](Tache(a[k].q)); }; } catch (e) { W = null; } })();
function Tache(q) { // exécutée dans le Worker, ou ici s'il manque
  var p = new Chess.Pos(q.f); (q.l || []).forEach(function (u) { p.make(p.find(u)); });
  if (q.op === "joue") return Chess.play(p, q.lv);
  if (q.op === "mats") { var o = {}; for (var n = 1; n <= 2; n++) { var m = Chess.mates(p, n); if (m.length) return { n: n, m: m.map(Chess.uci) }; } var t = Chess.think(p, { depth: 7, ms: 700 }).lines[0]; return t && t.score >= Chess.MATE - 5 ? { n: 3, m: [t.uci] } : { n: 0, m: [] }; }
  return Chess.think(p, q.o);
}
function calcul(q) { return new Promise(function (ok) { if (!W) { setTimeout(function () { ok(Tache(q)); }, 20); return; } q.i = ++num; ok.q = q; att[q.i] = ok; W.postMessage(q); }); }

/* ---------- aides d'analyse ---------- */
var VP = [0, 1, 3, 3, 5, 9, 100], NOM = ["", "pion", "cavalier", "fou", "tour", "dame", "roi"], ART = ["", "le pion", "le cavalier", "le fou", "la tour", "la dame", "le roi"], TON = ["", "ton pion", "ton cavalier", "ton fou", "ta tour", "ta dame", "ton roi"];
function maj(s) { return s[0].toUpperCase() + s.slice(1); }
function toutes(f) { for (var s = 0; s < 120; s++) if (!(s & 0x88)) f(s); }
function see(p, m) { // bilan d'une suite de prises sur une même case
  var t = (m >> 7) & 127, g = VP[p.b[t] & 7] + ((m >> 17) & 1 ? 1 : 0), b = null, bv = 99; if (!p.make(m)) return -99;
  p.pseudo(true).forEach(function (x) { if (((x >> 7) & 127) === t && VP[p.b[x & 127] & 7] < bv) { if (p.make(x)) { p.undo(); b = x; bv = VP[p.b[x & 127] & 7]; } } });
  var r = b ? Math.max(0, see(p, b)) : 0; p.undo(); return g - r;
}
function enPrise(p, camp) { // pièces de ce camp que l'autre peut prendre avec profit
  var nul = p.s === camp, o = {}; if (nul) { if (p.inCheck()) return []; p.nullMove(); }
  p.pseudo(true).forEach(function (m) { var t = (m >> 7) & 127; if (!p.b[t] || (p.b[t] & 7) === 6) return; if (!p.make(m)) return; p.undo(); var g = see(p, m); if (g > 0 && (!o[t] || o[t].g < g)) o[t] = { s: t, g: g, m: m }; });
  if (nul) p.undoNull(); return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.g - a.g; });
}
function menaceMat(p) { if (p.inCheck()) return 0; p.nullMove(); var m = C.mates(p, 1); p.undoNull(); return m[0] || 0; }
function bilan(p, me) { // les sept déséquilibres, vus du camp me ; v > 0 : pour lui
  var o = me ^ 1, R = [], P = [[], []], N = [[], []], F = [[], []], T = [[], []], D = [[], []], z = function (s, c) { return c ? 7 - (s >> 4) : s >> 4; };
  toutes(function (s) { var x = p.b[s]; if (x) [, P, N, F, T, D, [[], []]][x & 7][x >> 3].push(s); });
  var mt = p.material(me); R.push({ n: "Matériel", v: mt, x: mt ? Math.abs(mt) + " point" + (Math.abs(mt) > 1 ? "s" : "") : "égal" });
  function mineures(c) { var f = P[0].length + P[1].length; return N[c].length * (f > 12 ? 1.1 : 0.9) + F[c].length + (F[c].length > 1 ? 0.7 : 0); } var mi = mineures(me) - mineures(o);
  R.push({ n: "Fous et cavaliers", v: Math.abs(mi) < 0.05 ? 0 : mi * 2, x: F[me].length + " fou" + (F[me].length > 1 ? "s" : "") + ", " + N[me].length + " cav. contre " + F[o].length + " et " + N[o].length });
  function pions(c) { var a = 0, t = []; P[c].forEach(function (s) { var f = s & 7, co = P[c].filter(function (q) { return (q & 7) === f; }).length, v = P[c].some(function (q) { return Math.abs((q & 7) - f) === 1; }), ps = !P[c ^ 1].some(function (q) { return Math.abs((q & 7) - f) < 2 && (c ? q < (s & 112) : q > (s | 15)); }); if (co > 1) { a -= 0.6; t.push("doublé"); } if (!v) { a -= 0.7; t.push("isolé"); } if (ps) { a += 0.6 + z(s, c) * 0.25; t.push("passé"); } }); return [a, t]; }
  var pa = pions(me), pb = pions(o); function txt(t) { var u = ["passé", "isolé", "doublé"].map(function (k) { var n = t.filter(function (y) { return y === k; }).length; return n ? n + " " + k + (n > 1 ? "s" : "") : ""; }).filter(Boolean).join(", "); return u || "sans défaut"; }
  R.push({ n: "Structure de pions", v: pa[0] - pb[0], x: txt(pa[1]) + " contre " + txt(pb[1]) });
  function esp(c) { var a = 0; toutes(function (s) { if (z(s, c) > 3 && p.attacked(s, c)) a++; }); return a; } var e1 = esp(me), e2 = esp(o); R.push({ n: "Espace", v: Math.abs(e1 - e2) < 3 ? 0 : (e1 - e2) / 3, x: e1 + " cases contre " + e2 });
  function dev(c) { var a = 0, y = c ? 112 : 0; [1, 2, 5, 6].forEach(function (f) { var q = p.b[y + f] & 7; if (!(p.b[y + f] && (p.b[y + f] >> 3) === c && (q === 2 || q === 3))) a++; }); var k = p.k[c]; if ((k >> 4) === (c ? 7 : 0) && ((k & 7) > 5 || (k & 7) < 3)) a += 1.5; return a; }
  if (p.n < 18) { var d1 = dev(me), d2 = dev(o); R.push({ n: "Développement", v: d1 - d2, x: d1 === d2 ? "égal" : d1 > d2 ? "tu es en avance" : "tu es en retard" }); }
  function col(c) { var a = 0; T[c].forEach(function (s) { var f = s & 7, m = P[c].some(function (q) { return (q & 7) === f; }), h = P[c ^ 1].some(function (q) { return (q & 7) === f; }); if (!m) a += h ? 0.6 : 1.2; if (z(s, c) === 6) a += 1; }); return a; } var c1 = col(me), c2 = col(o); R.push({ n: "Colonnes ouvertes", v: c1 - c2, x: c1 === c2 ? "égal" : c1 > c2 ? "tes tours sont mieux" : "ses tours sont mieux" });
  function roi(c) { if (!D[c ^ 1].length) return 0; var k = p.k[c], a = 0, u = c ? -16 : 16; for (var i = -1; i < 2; i++) { var q = k + u + i; if (q & 0x88) continue; if (p.b[q] === (1 | c << 3)) a += 0.8; else if (!((q + u) & 0x88) && p.b[q + u] === (1 | c << 3)) a += 0.4; } if ((k & 7) > 2 && (k & 7) < 6) a -= 0.8; return a; } var r1 = roi(me), r2 = roi(o); R.push({ n: "Sécurité du roi", v: Math.abs(r1 - r2) < 0.5 ? 0 : r1 - r2, x: Math.abs(r1 - r2) < 0.5 ? "comparable" : r1 > r2 ? "ton roi est mieux abrité" : "son roi est mieux abrité" });
  return R;
}
var PLANS = { "Matériel": ["Échange des pièces, pas des pions : ton avantage grossit quand il reste peu de pièces.", "Évite les échanges et cherche des complications."], "Fous et cavaliers": ["Ouvre la position si tu as les fous, ferme-la si tu as les cavaliers.", "Échange sa meilleure pièce mineure."], "Structure de pions": ["Attaque ses pions faibles, ou pousse ton pion passé soutenu.", "Reste actif : des pièces vivantes compensent des pions faibles."], "Espace": ["Garde les pièces sur l'échiquier et améliore-les sans te presser.", "Échange des pièces ou casse le centre avec un pion."], "Développement": ["Ouvre le jeu maintenant, avant qu'il ne rattrape son retard.", "Sors une pièce à chaque coup et roque."], "Colonnes ouvertes": ["Double tes tours et entre en septième rangée.", "Dispute-lui la colonne en y mettant une tour."], "Sécurité du roi": ["Amène tes pièces vers son roi. Garde les dames.", "Mets ton roi à l'abri, ou échange les dames."] };

/* ---------- échiquier ---------- */
var B = null; // {pos, flip, joue(uci), touche(case), libre, sel, buts, der, m, a, etoiles, bon, faux}
function plateau(o) { B = Object.assign({ pos: new Pos(), flip: 0, sel: -1, buts: [], der: null, m: [], a: [], et: [] }, o); return B; }
function pieceSvg(x) { return '<svg class="pc ' + (x >> 3 ? "n" : "b") + '" viewBox="0 0 45 45"><use href="#p' + (x & 7) + '"/></svg>'; }
var NC = ["", "pion", "cavalier", "fou", "tour", "dame", "roi"];
function htmlPlateau(b, mini) {
  var h = "", ck = -1; b = b || B; if (!mini && !b.libre && b.pos.b[b.pos.k[b.pos.s]] && (b.pos.b[b.pos.k[b.pos.s]] & 7) === 6 && b.pos.inCheck()) ck = b.pos.k[b.pos.s];
  for (var i = 0; i < 64; i++) {
    var r = b.flip ? i >> 3 : 7 - (i >> 3), f = b.flip ? 7 - (i & 7) : i & 7, s = r * 16 + f, x = b.pos.b[s], n = C.nm(s), c = "sq " + ((r + f) & 1 ? "cl" : "fo");
    if (b.der && b.der.indexOf(s) >= 0) c += " der"; if (s === b.sel) c += " sel"; if (b.m.indexOf(n) >= 0) c += " mq"; if (s === ck) c += " ech"; if (b.bon === n) c += " bon"; if (b.faux === n) c += " faux";
    h += '<div class="' + c + '"' + (mini ? "" : ' data-s="' + n + '" role="button" aria-label="' + n + (x ? ", " + NC[x & 7] + (x >> 3 ? " noir" : " blanc") : "") + '"') + ">";
    if (x) h += pieceSvg(x); if (b.et.indexOf(n) >= 0) h += '<svg class="et" viewBox="0 0 24 24"><polygon points="12,2 15,9 22,9.500 16.500,14 18.500,21 12,17 5.500,21 7.500,14 2,9.500 9,9"/></svg>'; if (b.buts.indexOf(s) >= 0) h += '<b class="pt' + (x ? " an" : "") + '"></b>'; h += "</div>";
  }
  if (b.a.length) { h += '<svg class="fl" viewBox="0 0 8 8">'; b.a.forEach(function (u) { var a = xy(C.sq(u.slice(0, 2)), b.flip), z = xy(C.sq(u.slice(2, 4)), b.flip), dx = z[0] - a[0], dy = z[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ex = z[0] - ux * 0.42, ey = z[1] - uy * 0.42; h += '<path d="M' + (a[0] + ux * 0.25) + " " + (a[1] + uy * 0.25) + "L" + ex + " " + ey + '"/><path class="pt2" d="M' + (z[0] - ux * 0.12) + " " + (z[1] - uy * 0.12) + "L" + (ex - uy * 0.2) + " " + (ey + ux * 0.2) + "L" + (ex + uy * 0.2) + " " + (ey - ux * 0.2) + 'z"/>'; }); h += "</svg>"; }
  return h;
}
function xy(s, fl) { var f = s & 7, r = s >> 4; return fl ? [7 - f + 0.5, r + 0.5] : [f + 0.5, 7 - r + 0.5]; }
function peins() { // ne remplace que les cases qui changent : le doigt garde sa case pendant un glisser
  var e = $("bd"); if (!e) return; if (peins.f !== B.flip || $("rgs") !== peins.r) { peins.f = B.flip; peins.r = $("rgs"); var bo = bords(B.flip); $("rgs").innerHTML = bo[0]; $("cos").innerHTML = bo[1]; } feuille(); var h = htmlPlateau(), o = e.children; if (!o || o.length < 64) { e.innerHTML = h; return; }
  var t = document.createElement("div"); t.innerHTML = h; var n = t.children; if (n[0].dataset.s !== o[0].dataset.s) { e.innerHTML = h; return; }
  while (e.children.length > 64) e.lastElementChild.remove(); for (var i = 0; i < 64; i++) if (n[i].outerHTML !== o[i].outerHTML) { o[i].className = n[i].className; o[i].innerHTML = n[i].innerHTML; o[i].setAttribute("aria-label", n[i].getAttribute("aria-label")); } if (n.length > 64) e.appendChild(n[64]);
}
/* cadre : chiffres des rangées à gauche, lettres des colonnes en bas, toujours visibles */
function bords(fl) { var r = "", c = ""; for (var i = 0; i < 8; i++) { r += "<span>" + (fl ? i + 1 : 8 - i) + "</span>"; c += "<span>" + "abcdefgh"[fl ? 7 - i : i] + "</span>"; } return [r, c]; }
function cadre(h, fl, vif) { var b = bords(fl); return '<div class="cad"><div class="rgs"' + (vif ? ' id="rgs"' : "") + ">" + b[0] + "</div>" + h + '<div class="cos"' + (vif ? ' id="cos"' : "") + ">" + b[1] + "</div></div>"; }
var JEU = cadre('<div class="bd" id="bd"></div>', 0, 1) + '<div class="feuille" id="fe" aria-label="Coups joués"></div>';
/* feuille de partie : chaque coup avec sa case de départ et sa case d'arrivée */
function tableau(L, noir, n0) { // L : coups notés ; noir : le premier est noir
  var h = '<div class="fr ft"><span></span><b>Blancs</b><b>Noirs</b></div>', i = 0, n = n0 || 1, k = 0, d = L.length - 1; function c(j) { return "<span" + (j === d ? ' class="ici"' : "") + ">" + (L[j] || "") + "</span>"; }
  while (i < L.length) { h += '<div class="fr"><i>' + n + ".</i>"; if (noir && !k) h += "<span>…</span>" + c(i++); else { h += c(i++); h += i < L.length ? c(i++) : "<span></span>"; } h += "</div>"; n++; k = 1; } return h;
}
var LEG = '<p class="leg">C cavalier, F fou, T tour, D dame, R roi, sans lettre : pion. x prise, + échec, # mat, 0-0 roque.</p>';
function feuille() {
  var e = $("fe"); if (!e || !B) return; var exo1 = V.n === "exo" && X.e, k = exo1 && X.e.k, ess = (exo1 && X.essais) || [], h = "", L; if (exo1 && ["clic", "cases", "choix", "etat"].indexOf(k) >= 0) { e.hidden = true; return; } e.hidden = false;
  if (k === "etoiles") h = '<p>Tes coups : <b class="cps">' + ((X.log || []).join(", ") || "…") + "</b></p>";
  else { var f0 = exo1 && X.e.f ? X.e.f : undefined, U = B.pos.hist.map(function (x) { return C.uci(x[0]); }), cle = (f0 || "") + U.join(), p = new Pos(f0), nr = p.s; if (feuille.c !== cle) { feuille.c = cle; feuille.L = U.map(function (u) { var m = p.find(u), s = p.notation(m); p.make(m); return s; }); } L = feuille.L; h = L.length ? tableau(L, nr) : "<p>Les coups s'écrivent ici, par exemple e2-e4 : de la case e2 à la case e4.</p>"; if (L.length) h += LEG; }
  if (ess.length) h += '<p class="ess">Essais refusés : ' + ess.join(", ") + "</p>"; e.innerHTML = h; var z = e.querySelector(".ici"); if (z && z.parentNode) e.scrollTop = z.parentNode.offsetTop + z.parentNode.offsetHeight - e.clientHeight + 6;
}
function mini(f, a, m) { var p = new Pos(f); return cadre('<div class="bd mini">' + htmlPlateau({ pos: p, flip: 0, sel: -1, buts: [], der: null, m: m || [], a: a || [], et: [] }, 1) + "</div>", 0); }
function coupsDe(s) { return B.libre ? B.pos.pseudo(false).filter(function (m) { return (m & 127) === s; }) : B.pos.legal().filter(function (m) { return (m & 127) === s; }); }
function choisit(s) { B.sel = s; B.buts = s < 0 ? [] : coupsDe(s).map(function (m) { return (m >> 7) & 127; }); peins(); }
function peut(s) { var x = B.pos.b[s]; return B.joue && !B.bloque && x && (x >> 3) === B.pos.s; }
function tente(f, t) { // renvoie vrai si un coup part
  var L = coupsDe(f).filter(function (m) { return ((m >> 7) & 127) === t; }); if (!L.length) return false; B.sel = -1; B.buts = [];
  if (L.length > 1) { promo(L); return true; } var u = C.uci(L[0]); peins(); B.joue(u); return true;
}
function promo(L) { var me = B.pos.s; $("pr").innerHTML = '<div class="voile" data-a="promoNon"><div class="boite"><p>Promouvoir en :</p><div class="choixp">' + [5, 4, 3, 2].map(function (k) { return '<button data-a="promo" data-v="' + C.uci(L.filter(function (m) { return ((m >> 14) & 7) === k; })[0]) + '" aria-label="' + NC[k] + '">' + pieceSvg(k | me << 3) + "</button>"; }).join("") + "</div></div></div>"; }
var glisse = null;
function presse(e) {
  var q = e.target.closest && e.target.closest("#bd [data-s]"); if (glisse) { if (glisse.g) glisse.g.remove(); glisse = null; } if (!q || !B) return; var s = C.sq(q.dataset.s); if (B.touche) { e.preventDefault(); B.touche(q.dataset.s); return; }
  if (!B.joue || B.bloque) return; e.preventDefault(); if (B.sel >= 0 && B.sel !== s && B.buts.indexOf(s) >= 0) { tente(B.sel, s); return; }
  if (peut(s)) { var deja = B.sel === s; choisit(s); glisse = { s: s, deja: deja, x: e.clientX, y: e.clientY, g: null }; } else choisit(-1);
}
function bouge(e) {
  if (!glisse) return; if (!glisse.g) { if (Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) < 6) return; var bd = $("bd"), w = bd.clientWidth / 8, g = document.createElement("div"); g.className = "vol"; g.innerHTML = pieceSvg(B.pos.b[glisse.s]); g.style.width = g.style.height = w * 1.25 + "px"; document.body.appendChild(g); glisse.g = g; glisse.w = w * 1.25; var c = bd.querySelector('[data-s="' + C.nm(glisse.s) + '"] .pc'); if (c) c.style.opacity = 0.25; }
  glisse.g.style.transform = "translate(" + (e.clientX - glisse.w / 2) + "px," + (e.clientY - glisse.w * 0.75) + "px)";
}
function lache(e) { if (!glisse) return; var g = glisse; glisse = null; if (!g.g) { if (g.deja) choisit(-1); return; } g.g.remove(); var q = document.elementFromPoint(e.clientX, e.clientY); q = q && q.closest("#bd [data-s]"); var t = q ? C.sq(q.dataset.s) : -1; if (t < 0 || t === g.s || !tente(g.s, t)) peins(); }
