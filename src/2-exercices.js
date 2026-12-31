/* Navigation, cours et exercices. */
var V = { n: "accueil" }, piles = [], ECR = {}, ACT = {};
function va(n, o, rempl) { if (!rempl) piles.push(V); if (piles.length > 40) piles.shift(); V = Object.assign({ n: n }, o); fini(); dessine(1); }
function retour() { if ($("pr").innerHTML) { $("pr").innerHTML = ""; return true; } if (!piles.length) return false; V = piles.pop(); fini(); dessine(1); return true; }
function fini() { clearInterval(X.tic); clearInterval(G.tic); X.jeton++; G.jeton++; }
function dessine(haut) { B = null; var e = ECR[V.n]; $("app").innerHTML = e(); document.body.dataset.v = V.n; if (haut) window.scrollTo(0, 0); var t = ["accueil", "jouer", "revoir", "niveau"].indexOf(V.n) >= 0 ? V.n : V.n === "partie" || V.n === "analyse" || V.n === "parties" ? "jouer" : "methodes"; [].forEach.call(document.querySelectorAll("nav button"), function (b) { b.setAttribute("aria-current", b.dataset.v === t ? "page" : "false"); }); if (ECR[V.n].apres) ECR[V.n].apres(); }
function tete(t, s, c) { return '<header class="tete"' + (c ? ' style="--c:' + c + '"' : "") + '><button class="ret" data-a="retour" aria-label="Retour"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div><h1>' + esc(t) + "</h1>" + (s ? "<p>" + esc(s) + "</p>" : "") + "</div></header>"; }
function barre(p, c) { return '<span class="ba"><span style="width:' + Math.round(p * 100) + "%" + (c ? ";background:" + c : "") + '"></span></span>'; }
function meth(id) { return METH.filter(function (m) { return m.id === id; })[0]; }
function lecons(m) { return m === "etapes" ? [].concat.apply([], ETAPES.map(function (e) { return e.l; })) : m === "silman" ? DESEQ.concat(FINALES) : []; }
function progres(m) { // part du parcours déjà réussie
  if (m === "etapes" || m === "silman") { var t = 0, f = 0; lecons(m).forEach(function (l) { var i = idsLecon(l); t += i.length; f += avance(i); }); return f / t; }
  if (m === "polgar") { var a = [].concat.apply([], DONNEES.polgar.map(function (s) { return s.ids; })); return avance(a) / a.length; }
  if (m === "wood") { var w = lire("w.serie"); return w ? Math.min(1, w.cycles.length / 5) : 0; }
  if (m === "yusu") { var n = 0; DONNEES.yusu.forEach(function (c) { if (noteY(c.id) >= 0.5) n++; }); return n / DONNEES.yusu.length; }
  var g = lire("g.liste", []).filter(function (x) { return x.ana; }).length; return (Math.min(1, g / 10) + avance(DONNEES.sov) / DONNEES.sov.length + avance(AJOUER.map(function (j) { return j.id; })) / AJOUER.length) / 3;
}
function prochaine() { var L = lecons("etapes"); for (var i = 0; i < L.length; i++) if (avance(idsLecon(L[i])) < idsLecon(L[i]).length) return L[i]; return null; }
function etapeDe(l) { for (var i = 0; i < ETAPES.length; i++) if (ETAPES[i].l.indexOf(l) >= 0) return i; return 0; }

/* ---------- accueil ---------- */
ECR.accueil = function () {
  var l = prochaine(), r = cote(), b = bande(r), rv = aRevoir().length, cur = lire("g.cours"), q = l && l.p[0];
  return '<div class="heros"><div class="hg"><h1>Six méthodes d\'échecs</h1><p class="nv"><b>' + b.n + "</b> <span>" + r + " points</span></p>" + barre(b.p, "var(--vif)") +
    (l ? '<button class="gros" data-a="lecon" data-v="' + l.id + '">' + (lire("s.hist") ? "Continuer" : "Commencer") + " : " + esc(l.t) + "</button><p class=\"doux\">" + ETAPES[etapeDe(l)].t + ", " + avance(idsLecon(l)) + " exercice" + (avance(idsLecon(l)) > 1 ? "s" : "") + " sur " + idsLecon(l).length + "</p>" : '<button class="gros" data-a="meth" data-v="yusu">Continuer avec Yusupov</button>') +
    '<div class="duo"><button data-a="jouer" data-v="guide">Partie guidée</button><button data-a="jouer" data-v="libre">Partie libre</button></div></div><div class="hd">' + mini(q && q.f.indexOf("/8/8/8/8/8/8/") !== 1 ? q.f : Pos.START, q ? q.a : [], q ? q.m : []) + "</div></div>" +
    '<div class="corps">' + (cur ? '<button class="ligne vive" data-a="reprendre"><b>Reprendre ta partie en cours</b><span>' + (cur.guide ? "Guidée : " + meth(cur.guide).n : "Libre") + ", niveau " + C.LEVELS[cur.lv].n + "</span></button>" : "") +
    (rv ? '<button class="ligne vive" data-a="onglet" data-v="revoir"><b>' + pl(rv, "position") + " à revoir aujourd'hui</b><span>Les exercices que tu as ratés reviennent au bon moment.</span></button>" : "") +
    "<h2>Choisis ta méthode</h2>" + listeMeth() + '<p class="mention">Jeu inspiré de ces méthodes, sans lien avec leurs auteurs ni leurs éditeurs. Les positions et les textes sont originaux.</p></div>';
};
function listeMeth() { return '<div class="meths">' + METH.map(function (m, i) { var p = progres(m.id); return '<button data-a="meth" data-v="' + m.id + '" style="--c:' + m.c + '"><svg class="pc b" viewBox="0 0 45 45"><use href="#p' + [1, 6, 2, 3, 4, 5][i] + '"/></svg><span><b>' + m.n + "</b><em>" + m.s + "</em>" + barre(p, "#fff") + "</span><strong>" + Math.round(p * 100) + " %</strong></button>"; }).join("") + "</div>"; }
ECR.methodes = function () { return tete("Les six méthodes", "Conseil : les étapes d'abord, Polgár en parallèle, puis les autres.") + '<div class="corps">' + listeMeth() + "</div>"; };

/* ---------- pages des méthodes ---------- */
function ligneL(id, t, ids, act) { var a = avance(ids), n = ids.length; return '<button class="ligne' + (a >= n ? " ok" : "") + '" data-a="' + act + '" data-v="' + id + '"><b>' + esc(t) + "</b><span>" + a + "/" + n + "</span>" + barre(a / n) + "</button>"; }
ECR.meth = function () {
  var m = meth(V.id), h = tete(m.n, m.s, m.c) + '<div class="corps" style="--c:' + m.c + '"><p class="intro">' + esc(m.h) + " <span>Inspiré du travail de " + esc(m.o) + '.</span></p><button class="gros" data-a="guidee" data-v="' + m.id + '">Jouer une partie guidée par cette méthode</button>';
  if (m.id === "etapes") h += ETAPES.map(function (e) { return "<h2>" + e.t + " <small>" + e.s + '</small></h2><div class="liste">' + e.l.map(function (l) { return ligneL(l.id, l.t, idsLecon(l), "lecon"); }).join("") + "</div>"; }).join("");
  if (m.id === "polgar") h += [1, 2, 3].map(function (n) { return "<h2>Mat en " + n + '</h2><div class="liste">' + DONNEES.polgar.map(function (s, i) { return s.n === n ? ligneL(i, "Série " + s.t, s.ids, "polgar") : ""; }).join("") + "</div>"; }).join("");
  if (m.id === "silman") h += '<h2>Les déséquilibres</h2><div class="liste">' + DESEQ.map(function (l) { return ligneL(l.id, l.t, idsLecon(l), "lecon"); }).join("") + '</div><h2>Finales <small>selon ton niveau</small></h2><div class="liste">' + FINALES.map(function (l) { return ligneL(l.id, l.t, idsLecon(l), "lecon"); }).join("") + "</div>";
  if (m.id === "wood") h += woodPage();
  if (m.id === "yusu") h += YUSU.map(function (g) { return "<h2>" + g.t + '</h2><div class="liste">' + g.c.map(function (c) { var d = lire("y." + c.id), n = noteY(c.id); return '<button class="ligne' + (n >= 0.5 ? " ok" : "") + '" data-a="chap" data-v="' + c.id + '"><b>' + esc(c.t) + "</b><span>" + (d ? d.pts + "/" + d.max + " points" : "à faire") + "</span>" + barre(Math.max(0, n)) + "</button>"; }).join("") + "</div>"; }).join("");
  if (m.id === "sov") h += sovPage(); return h + "</div>";
};
ECR.lecon = function () {
  var l = PAR[V.id], p = l.p[V.p || 0], n = l.p.length, i = V.p || 0, ids = idsLecon(l), c = V.id[0] === "e" ? meth("etapes").c : meth("silman").c, vide = p.f.indexOf("8/8/8/8/8/8/8/8") === 0 && !p.m;
  return tete(l.t, V.id[0] === "e" ? ETAPES[etapeDe(l)].t : "Méthode Silman", c) + '<div class="scene" style="--c:' + c + '">' + (vide ? "" : '<div class="gau">' + mini(p.f, p.a, p.m) + "</div>") + '<div class="dro"><p class="cours">' + rich(p.x) + "</p>" + (n > 1 ? '<p class="doux">Page ' + (i + 1) + " sur " + n + "</p>" : "") + '<div class="btns">' + (i ? '<button data-a="page" data-v="' + (i - 1) + '">Précédent</button>' : "") + (i < n - 1 ? '<button class="pri" data-a="page" data-v="' + (i + 1) + '">Suite du cours</button>' : '<button class="pri" data-a="faire">' + (avance(ids) ? "Continuer les exercices" : "Passer aux " + ids.length + " exercices") + "</button>") + "</div></div></div>";
};
ACT.lecon = function (v) { va("lecon", { id: v, p: 0 }); }; ACT.page = function (v) { V.p = +v; dessine(1); };
ACT.faire = function () { var l = PAR[V.id], ids = idsLecon(l), d = 0; while (d < ids.length && fait(ids[d])) d++; lance({ ids: ids, d: d % ids.length, t: l.t, c: V.id[0] === "e" ? meth("etapes").c : meth("silman").c, mode: "apprend", suite: suivante(l) }); };
function suivante(l) { var L = lecons(l.id[0] === "e" ? "etapes" : "silman"), i = L.indexOf(l); return L[i + 1] ? { a: "lecon", v: L[i + 1].id, t: "Leçon suivante : " + L[i + 1].t } : null; }
ACT.polgar = function (v) { var s = DONNEES.polgar[+v], d = 0; while (d < s.ids.length && fait(s.ids[d])) d++; lance({ ids: s.ids, d: d % s.ids.length, t: "Mat en " + s.n + ", série " + s.t, c: meth("polgar").c, mode: "apprend", suite: DONNEES.polgar[+v + 1] ? { a: "polgar", v: +v + 1, t: "Série suivante" } : null }); };

/* ---------- Woodpecker ---------- */
function woodPage() {
  var w = lire("w.serie"), h = "<h2>Ta série</h2>"; if (!w) return h + '<p>Choisis une taille. Tu referas exactement la même série à chaque tour, dans le même ordre.</p><div class="duo trio">' + [20, 40, 60].map(function (n) { return '<button data-a="woodNew" data-v="' + n + '">' + n + " positions</button>"; }).join("") + "</div>";
  var mx = Math.max.apply(null, w.cycles.map(function (c) { return c.ms; }).concat([1])), der = w.cycles[w.cycles.length - 1]; if (w.cycles.length) h += '<div class="tours">' + w.cycles.map(function (c, i) { return "<div><span>Tour " + (i + 1) + '</span><span class="ba"><span style="width:' + Math.round(c.ms / mx * 100) + '%"></span></span><b>' + duree(c.ms) + "</b><em>" + c.ok + "/" + w.ids.length + " justes</em></div>"; }).join("") + "</div>";
  h += "<p>" + (w.i ? "Tour " + (w.cycles.length + 1) + " en cours : position " + (w.i + 1) + " sur " + w.ids.length + "." : der ? "Objectif du tour " + (w.cycles.length + 1) + " : moins de " + duree(der.ms / 2) + ". Repose-toi un jour ou plus avant de recommencer." : "Premier tour : prends ton temps et vise la justesse.") + '</p><button class="gros" data-a="woodGo">' + (w.i ? "Reprendre le tour" : "Lancer le tour " + (w.cycles.length + 1)) + '</button><button class="lien" data-a="woodStop">Changer de série</button>'; return h;
}
ACT.woodNew = function (v) { garder("w.serie", { ids: DONNEES.wood.slice(0, +v), cycles: [], i: 0, ms: 0, ok: 0 }); dessine(); };
ACT.woodStop = function () { demande("Changer de série ? Les temps de celle-ci seront effacés.", "Changer", function () { garder("w.serie", null); dessine(); }); };
ACT.woodGo = function () { var w = lire("w.serie"); lance({ ids: w.ids, d: w.i, t: "Tour " + (w.cycles.length + 1), c: meth("wood").c, mode: "wood", ms0: w.ms, ok0: w.ok }); };

/* ---------- Yusupov ---------- */
function noteY(id) { var d = lire("y." + id); return d ? d.pts / d.max : -1; }
function chapY(id) { return DONNEES.yusu.filter(function (c) { return c.id === id; })[0]; }
function texteY(id) { var r; YUSU.forEach(function (g) { g.c.forEach(function (c) { if (c.id === id) r = c; }); }); return r; }
ECR.chap = function () { // un cours avec deux exemples, puis le test
  var t = texteY(V.id), c = chapY(V.id), i = V.p || 0, x = exo(c.ex[i]), d = lire("y." + V.id), p = new Pos(x.f), sol = "", q = new Pos(x.f); if (V.vu) sol = x.s.map(function (u, k) { var m = q.find(u), s = q.notation(m); q.make(m); return (k % 2 ? "" : "<b>") + s + (k % 2 ? "" : "</b>"); }).join(" ");
  return tete(t.t, "Cours, exemple " + (i + 1) + " sur 2", meth("yusu").c) + '<div class="scene" style="--c:' + meth("yusu").c + '"><div class="gau">' + cadre('<div class="bd mini">' + htmlPlateau({ pos: V.vu ? q : p, flip: p.s, sel: -1, buts: [], der: null, m: [], a: [], et: [] }, 1) + "</div>", p.s) + '</div><div class="dro"><p class="cours">' + rich(t.x) + "</p><p>" + (p.s ? "Les Noirs" : "Les Blancs") + " jouent. " + (V.vu ? "Solution : " + sol + (x.m.length ? ". Thème : " + x.m.map(nomTheme).join(", ") + "." : ".") : "Cherche d'abord, puis regarde la solution.") + '</p><div class="btns">' + (V.vu ? "" : '<button data-a="yvu">Montrer la solution</button>') + (i < 1 ? '<button class="pri" data-a="page2">Deuxième exemple</button>' : '<button class="pri" data-a="ytest">Commencer le test</button>') + "</div>" + '<p class="doux">Test : ' + c.ids.length + " positions, " + c.ids.reduce(function (a, y, k) { return a + c.pts[k]; }, 0) + " points. Une seule tentative par position. Il faut la moitié des points pour passer." + (d ? " Dernière note : " + d.pts + "/" + d.max + "." : "") + "</p></div></div>";
};
ACT.chap = function (v) { va("chap", { id: v, p: 0 }); }; ACT.yvu = function () { V.vu = 1; dessine(); }; ACT.page2 = function () { V.p = 1; V.vu = 0; dessine(1); };
ACT.ytest = function () { var c = chapY(V.id); lance({ ids: c.ids, pts: c.pts, d: 0, t: texteY(V.id).t, c: meth("yusu").c, mode: "test", chap: V.id }); };

/* ---------- moteur d'exercices ---------- */
var THEMES = { fourchette: "fourchette", clouage: "clouage", enfilade: "enfilade", decouverte: "attaque à la découverte", double: "échec double", defenseur: "élimination du défenseur", promotion: "promotion", couloir: "mat du couloir", etouffe: "mat étouffé", sacrifice: "sacrifice", libre: "pièce non défendue", calme: "coup calme" };
function nomTheme(m) { return THEMES[m] || m; }
var X = { jeton: 0 };
function lance(o) { var j = X.jeton + 1; X = Object.assign({ jeton: j, i: 0, ok: 0, pts0: 0, res: [], t0: Date.now(), delta: 0 }, o); X.i = o.d || 0; X.ok = o.ok0 || 0; va("exo"); }
ECR.exo = function () { return tete(X.t, "", X.c) + '<div class="scene" style="--c:' + X.c + '"><div class="enonce" id="en"></div><div class="gau">' + JEU + '</div><div class="dro" id="pn"></div></div>'; };
ECR.exo.apres = function () { if (X.fin) finExos(); else charge(); };
function demiN(f) { return f.split(" ")[1] === "b" ? 1 : 0; }
function charge() {
  var e = X.e = exo(X.ids[X.i]); X.pas = 0; X.ess = 0; X.aide = 0; X.etat = "joue"; X.jeton++; X.te = Date.now(); X.msg = ""; X.cand = null; X.essais = []; X.log = []; if (!e) { suivant(); return; }
  var o = { pos: new Pos(e.f || "8/8/8/8/8/8/8/8 w - -"), flip: e.k === "jeu" || BANQUE[e.id] || e.k === "perso" ? demiN(e.f) : 0 };
  if (e.k === "clic") o.touche = toucheClic; else if (e.k === "cases") { o.touche = toucheCases; o.libre = 1; o.sel = C.sq(e.s); } else if (e.k === "etoiles") { o.libre = 1; o.joue = joueEtoile; o.et = e.g.slice(); X.coups = 0; } else if (e.k === "choix" || e.k === "etat") { } else if (e.k === "jeu") { o.joue = joueJeu; X.coups = 0; } else o.joue = joueExo;
  plateau(o); if (X.mode === "calcul" && B.pos.legal().length > 2) X.cand = []; $("en").innerHTML = enonce(e); peins(); panneau();
  if (X.mode === "wood") { clearInterval(X.tic); X.tic = setInterval(function () { var c = $("chrono"); if (c) c.textContent = duree((X.ms0 || 0) + Date.now() - X.t0); }, 500); }
}
function enonce(e) {
  var qui = e.f && demiN(e.f) ? "Les Noirs jouent" : "Les Blancs jouent", t = e.q || (e.k === "clic" ? "Touche la case **" + e.c + "**." : e.k === "cases" ? "Touche toutes les cases où " + ART[B.pos.b[C.sq(e.s)] & 7] + " de " + e.s + " peut aller, puis valide." : e.k === "etoiles" ? "Ramasse " + (e.g.length > 1 ? "les " + e.g.length + " étoiles" : "l'étoile") + " en " + pl(e.n, "coup") + "." : e.k === "etat" ? (demiN(e.f) ? "Les Noirs" : "Les Blancs") + " doivent jouer. Que vois-tu ?" : e.k === "mat" ? qui + " et matent en " + pl(e.n, "coup") + "." : qui + " et gagnent du matériel.");
  var n = X.ids.length; return '<div class="pts">' + (n > 16 ? "<span>" + (X.i + 1) + " / " + n + "</span>" : X.ids.map(function (id, i) { var r = X.res[i]; return '<i class="' + (i === X.i ? "ici " : "") + (r === 1 ? "o" : r === 0.5 ? "m" : r === 0 ? "k" : X.mode === "apprend" && fait(id) ? "o" : "") + '"></i>'; }).join("")) + (X.mode === "wood" ? '<b id="chrono">' + duree(X.ms0 || 0) + "</b>" : "") + (X.pts ? "<b>" + pl(X.pts[X.i], "point") + "</b>" : "") + "</div><p>" + rich(t) + "</p>";
}
function panneau() {
  var e = X.e, h = X.msg ? '<div class="msg ' + (X.cl || "") + '" role="status">' + X.msg + "</div>" : "", app = X.mode !== "wood" && X.mode !== "test";
  if (X.etat === "joue") {
    if (e.k === "choix" || e.k === "etat") h += '<div class="choix">' + (e.k === "etat" ? ["Échec", "Échec et mat", "Pat", "Rien de spécial"] : e.c).map(function (c, i) { return '<button data-a="rep" data-v="' + i + '">' + esc(c) + "</button>"; }).join("") + "</div>";
    if (e.k === "cases") h += '<div class="btns"><button class="pri" data-a="valide">Valider</button></div>';
    if (X.cand && X.cand.length < 2) h += '<p class="doux">Avant de jouer, montre tes deux **coups candidats** sur l\'échiquier.</p>'.replace(/\*\*(.+?)\*\*/, "<b>$1</b>");
    var b = ""; if (app && ["mat", "tac", "coup", "perso"].indexOf(e.k) >= 0) b += '<button data-a="indice">Indice</button><button data-a="solution">Voir la solution</button>'; if (e.k === "jeu") b += '<button data-a="refais">Recommencer</button>'; if (X.mode === "wood" || X.mode === "test") b += '<button data-a="passe">Je ne trouve pas</button>'; if (b) h += '<div class="btns">' + b + "</div>";
  } else if (X.etat === "fini") h += '<div class="btns">' + (e.k === "jeu" && !X.reussi ? '<button data-a="refais">Recommencer</button>' : "") + '<button class="pri" id="suiv" data-a="suivant">' + (X.i < X.ids.length - 1 ? "Suivant" : "Terminer") + "</button></div>";
  $("pn").innerHTML = h;
}
function dit(t, cl) { X.msg = t; X.cl = cl || ""; panneau(); }
function reussit(t, sc) {
  if (X.etat === "fini") return; X.etat = "fini"; X.reussi = true; if (B) B.bloque = true; var s = sc != null ? sc : X.ess || X.aide > 1 ? (X.ess && X.sol ? 0 : 0.5) : X.aide ? 0.5 : 1; if (X.sol) s = 0; note(s);
  dit("<b>" + (s === 1 ? ["Juste.", "Bien vu.", "Exact."][X.i % 3] : s ? "Trouvé." : "Voilà la solution.") + "</b> " + (t || ""), s ? "bon" : ""); if (X.mode === "wood" && s === 1) { var j = X.jeton; setTimeout(function () { if (j === X.jeton && V.n === "exo") suivant(); }, 700); }
}
function note(s) { X.res[X.i] = s; if (s === 1) X.ok++; if (X.pts && s === 1) X.pts0 += X.pts[X.i]; X.delta += resultat(X.e.id, s, X.e.r); if (X.mode === "wood") { var w = lire("w.serie"); if (w) { w.i = X.i + 1; w.ok = X.ok; w.ms = (X.ms0 || 0) + Date.now() - X.t0; garder("w.serie", w); } } }
function rate(t) { // mauvais essai
  X.ess++; if (X.mode === "wood" || X.mode === "test") { X.etat = "fini"; X.reussi = false; if (B) B.bloque = true; note(0); dit("<b>Non.</b> " + (t || "") + " " + ligneSol(), "non"); } else dit("<b>Pas encore.</b> " + (t || ""), "non");
}
function ligneSol() { var e = X.e; if (!e.s || !e.s.length || typeof e.s === "string") return e.ok ? "Il fallait jouer " + sanDe(e.f, [e.ok[0]]) + ". " + rich(e.x || "") : rich(e.x || ""); return "La ligne : " + sanDe(e.f, e.s) + "."; }
function sanDe(f, L) { var p = new Pos(f), o = [], n = p.s; L.forEach(function (u, i) { var m = p.find(u); if (!m) return; o.push((i % 2 ? "" : "<b>") + p.notation(m) + (i % 2 ? "" : "</b>")); p.make(m); }); return o.join(" "); }
function motifs() { var m = X.e.m; return m && m.length ? "Thème : " + m.map(nomTheme).join(", ") + "." : X.e.x ? rich(X.e.x) : ""; }
function pose(u) { var m = B.pos.find(u); if (!m) return 0; B.der = [m & 127, (m >> 7) & 127]; B.pos.make(m); B.sel = -1; B.buts = []; B.a = []; return m; }
function joueExo(u) {
  var e = X.e, p = B.pos; if (X.etat !== "joue") return;
  if (X.cand && X.cand.length < 2) { if (X.cand.indexOf(u) < 0) X.cand.push(u); B.a = X.cand.slice(); peins(); panneau(); if (X.cand.length === 2) dit("Tes candidats sont notés. Calcule-les jusqu'au bout, puis joue le meilleur."); return; }
  var av = p.fen(), s = p.notation(p.find(u)), bon = false, fin = false, rep = null, n = e.n ? e.n - X.pas / 2 : 0;
  if (e.k === "mat") { if (n === 3) bon = u === e.s[0]; else { p.make(p.find(u)); bon = C.lost(p, n - 1); p.undo(); } }
  else if (e.k === "tac") { bon = u === e.s[X.pas]; if (!bon) { p.make(p.find(u)); if (p.status() === "mat") { bon = true; fin = true; } p.undo(); } }
  else bon = e.ok.indexOf(u) >= 0;
  if (!bon) { X.essais.push(s); X.sol = X.sol || false; var j = X.jeton; pose(u); B.faux = u.slice(2, 4); B.bloque = true; peins(); rate(s + (e.k === "mat" ? " ne force pas le mat." : "."));
    if (X.etat === "joue") refute(av, u, s, j); return; }
  pose(u); B.bon = u.slice(2, 4);
  if (e.k === "mat") { if (p.status() === "mat") fin = true; else { rep = u === e.s[X.pas] && e.s[X.pas + 1] ? e.s[X.pas + 1] : C.uci(C.defend(p, n - 1)); if (u !== e.s[X.pas]) e = X.e = Object.assign({}, e, { s: [] }); } }
  else if (e.k === "tac") { if (!fin) { rep = e.s[X.pas + 1]; if (!rep) fin = true; } } else fin = true;
  peins(); if (fin) { reussit((X.cand ? "Ton coup " + (X.cand.indexOf(u) >= 0 ? "était" : "n'était pas") + " dans tes candidats. " : "") + motifs()); return; }
  B.bloque = true; dit("<b>Oui, " + s + ".</b> Continue.", "bon"); var jt = X.jeton; setTimeout(function () { if (jt !== X.jeton || V.n !== "exo") return; X.pas += 2; pose(rep); B.bon = null; B.bloque = false; peins(); }, 550);
}
function refute(av, u, s, j) { // montre la réponse qui réfute, puis remet la position
  calcul({ op: "pense", f: av, l: [u], o: { ms: 350, depth: 9 } }).then(function (r) {
    if (j !== X.jeton || V.n !== "exo") return; var l = r && r.lines && r.lines[0]; if (l) { var m = B.pos.find(l.uci), t = m ? B.pos.notation(m) : ""; if (t) { B.a = [l.uci]; dit("<b>Pas encore.</b> Après " + s + ", l'adversaire répond <b>" + t + "</b>. Essaie autre chose.", "non"); peins(); } }
    setTimeout(function () { if (j !== X.jeton || V.n !== "exo" || X.etat !== "joue") return; B.pos = new Pos(av); B.der = null; B.faux = null; B.a = []; B.bloque = false; peins(); }, 1500);
  });
}
ACT.indice = function () {
  var e = X.e, u = e.k === "mat" || e.k === "tac" ? e.s[X.pas] || C.uci((C.mates(B.pos, e.n - X.pas / 2) || [])[0] || 0) : e.ok[0]; X.aide++; if (!u) return;
  if (X.aide === 1 && e.m && e.m.length) dit("Indice : " + e.m.map(nomTheme).join(", ") + "."); else { X.aide = Math.max(2, X.aide); B.m = [u.slice(0, 2)]; peins(); dit("Indice : joue avec " + ART[B.pos.b[C.sq(u.slice(0, 2))] & 7] + " de " + u.slice(0, 2) + "."); }
};
ACT.solution = function () { X.sol = true; var e = X.e, s = ligneSol(); var u = (e.s && e.s[X.pas]) || (e.ok && e.ok[0]); if (u) B.a = [u]; peins(); X.ess++; reussit(s + " " + motifs()); };
ACT.passe = function () { rate(""); }; ACT.suivant = function () { suivant(); };
function suivant() { if (X.i < X.ids.length - 1) { X.i++; charge(); } else { X.fin = true; finExos(); } }
function toucheClic(n) { if (X.etat !== "joue") return; if (n === X.e.c) { B.bon = n; B.faux = null; peins(); reussit(n + " : colonne " + n[0] + ", rangée " + n[1] + "."); } else { B.faux = n; peins(); rate("Tu as touché " + n + ". La lettre donne la colonne, le chiffre la rangée."); } }
function toucheCases(n) { if (X.etat !== "joue" || n === X.e.s) return; var i = B.m.indexOf(n); if (i >= 0) B.m.splice(i, 1); else B.m.push(n); peins(); }
function casesDe(e) { var p = new Pos(e.f), s = C.sq(e.s), rois = 0; for (var i = 0; i < 128; i++) if (!(i & 0x88) && (p.b[i] & 7) === 6) rois++; var o = {}; (rois > 0 && (p.b[s] & 7) === 6 || rois === 2 ? legalSeul(p) : p.pseudo(false)).forEach(function (m) { if ((m & 127) === s) o[C.nm((m >> 7) & 127)] = 1; }); return Object.keys(o); }
function legalSeul(p) { return p.pseudo(false).filter(function (m) { if (!p.make(m)) return false; p.undo(); return true; }); }
ACT.valide = function () { var a = casesDe(X.e).sort().join(), b = B.m.slice().sort().join(); if (a === b) reussit(""); else { var c = casesDe(X.e), man = c.filter(function (n) { return B.m.indexOf(n) < 0; }).length, tr = B.m.filter(function (n) { return c.indexOf(n) < 0; }).length; rate((man ? "Il manque " + pl(man, "case") + ". " : "") + (tr ? pl(tr, "case") + " en trop." : "")); if (X.ess > 2) { B.m = c; peins(); X.sol = true; reussit("Les cases sont marquées."); } } };
function joueEtoile(u) { var p = B.pos, m = p.pseudo(false).filter(function (y) { return C.uci(y) === u; })[0], f = m & 127, t = (m >> 7) & 127; p.b[t] = p.b[f]; p.b[f] = 0; B.der = [f, t]; B.et = B.et.filter(function (n) { return n !== C.nm(t); }); X.coups++; X.log.push(C.nm(f) + "-" + C.nm(t)); peins(); if (!B.et.length) { if (X.coups <= X.e.n) reussit(pl(X.coups, "coup") + ", c'est le minimum."); else reussit(pl(X.coups, "coup") + ". Le minimum est " + X.e.n + ".", 0.5); } else if (X.coups >= X.e.n + 6) { rate("Trop de coups. On recommence."); charge2(); } }
function charge2() { var s = X.ess, m = X.msg, c = X.cl; charge(); X.ess = s; dit(m, c); }
ACT.rep = function (v) {
  var e = X.e, b; if (e.k === "etat") { var p = new Pos(e.f), st = p.status(); b = st === "mat" ? 1 : st === "pat" ? 2 : p.inCheck() ? 0 : 3; } else b = e.r;
  if (+v === b) reussit(rich(e.x || ["Le roi est attaqué, mais il a une parade.", "Le roi est attaqué et n'a aucune parade.", "Pas d'échec et aucun coup légal : partie nulle.", "Le roi n'est pas attaqué et il reste des coups."][b])); else rate(X.mode === "apprend" || X.mode === "revoir" ? "Regarde encore la position." : "");
};
ACT.refais = function () { charge(); };
/* position à jouer contre l'ordinateur */
function joueJeu(u) {
  var e = X.e, p = B.pos, me = B.flip, k0 = C.kpkWin(p), s = p.notation(p.find(u)), pr = u.length > 4 && u[4] === "q"; pose(u); X.coups++; peins(); var k1 = C.kpkWin(p), st = p.status();
  if (finJeu(st, true)) return;
  if (k0 !== null && k1 !== null && (e.but === "nulle" ? !k0 && k1 : k0 && !k1)) { X.ess++; X.essais.push(s); B.bloque = true; dit("<b>Attention.</b> " + s + (e.but === "nulle" ? " laisse passer le pion." : " laisse échapper le gain : c'est maintenant nul.") + " Reprends ce coup.", "non"); var j = X.jeton; setTimeout(function () { if (j !== X.jeton || V.n !== "exo") return; p.undo(); X.coups--; B.der = null; B.bloque = false; peins(); }, 1500); return; }
  if (e.but === "promo" && pr && !p.pseudo(true).some(function (m) { if (((m >> 7) & 127) !== C.sq(u.slice(2, 4)) || !p.make(m)) return false; p.undo(); return true; })) { reussit("Ton pion est devenu dame."); return; }
  if (e.but === "gain" && p.material(me) >= 9 && enPrise(p, me).length === 0 && !p.inCheck() && X.coups > 3 && p.material(me) - new Pos(e.f).material(me) >= 3) { reussit("Ton avantage est décisif."); return; }
  if (X.coups >= e.n) { if (e.but === "nulle") reussit("Tu as tenu " + e.n + " coups : la nulle est sauvée."); else { X.etat = "fini"; X.reussi = false; B.bloque = true; if (!X.deja) { note(0); X.deja = 1; } dit("<b>Limite atteinte.</b> " + e.n + " coups sont passés. Essaie encore.", "non"); } return; }
  B.bloque = true; var jt = X.jeton; dit("Coup " + X.coups + " sur " + e.n + ". L'ordinateur réfléchit."); calcul({ op: "pense", f: p.fen(), o: { ms: 450, depth: 22 } }).then(function (r) {
    if (jt !== X.jeton || V.n !== "exo") return; var l = r.lines[0]; if (!l) return; pose(l.uci); B.bloque = false; peins(); if (finJeu(p.status(), false)) return;
    if (e.but === "nulle" && l.uci[4] === "q" && !p.legal().some(function (m) { return ((m >> 7) & 127) === C.sq(l.uci.slice(2, 4)); })) { perdJeu("Son pion est devenu dame."); return; } if (e.but === "promo" && !pionDe(p, me) && (p.material(me) >= 5 || (enPrise(p, me ^ 1)[0] || { g: 0 }).g >= 5)) { reussit("Il a dû donner sa tour contre ton pion : c'est gagné."); return; } if (e.but === "promo" && !pionDe(p, me)) { perdJeu("Tu as perdu ton pion."); return; } dit("Coup " + X.coups + " sur " + e.n + ". À toi.");
  });
}
function pionDe(p, me) { var o = false; toutes(function (s) { if (p.b[s] === (1 | me << 3) || p.b[s] === (5 | me << 3)) o = true; }); return o; }
function perdJeu(t) { X.etat = "fini"; X.reussi = false; B.bloque = true; if (!X.deja) { note(0); X.deja = 1; } dit("<b>Perdu cette fois.</b> " + t, "non"); }
function finJeu(st, moi) { if (!st) return false; var b = X.e.but; if (st === "mat") { if (moi) reussit("Échec et mat en " + pl(X.coups, "coup") + "."); else perdJeu("Tu es mat."); } else if (b === "nulle") reussit(st === "pat" ? "Pat : la partie est nulle." : "La partie est nulle."); else perdJeu(st === "pat" ? "C'est pat : partie nulle. Laisse une case à son roi." : "La partie est nulle."); return true; }
function finExos() {
  clearInterval(X.tic); var n = X.ids.length, h = "", s = X.suite; if (X.mode === "wood") { var w = lire("w.serie"); if (w && w.i >= n) { w.cycles.push({ ms: w.ms, ok: w.ok, j: jour() }); w.i = 0; w.ms = 0; w.ok = 0; garder("w.serie", w); } var L = w.cycles, a = L[L.length - 1], b = L[L.length - 2]; h = "<h2>Tour " + L.length + " terminé</h2><p>" + a.ok + " justes sur " + n + " en " + duree(a.ms) + ".</p><p>" + (b ? a.ms <= b.ms / 2 ? "Objectif tenu : au moins deux fois plus vite." : "Le tour précédent durait " + duree(b.ms) + ". L'objectif était " + duree(b.ms / 2) + "." : "Refais la même série dans un jour ou deux, en visant " + duree(a.ms / 2) + ".") + "</p>"; }
  else if (X.mode === "test") { var mx = X.pts.reduce(function (a, b) { return a + b; }, 0), r = X.pts0 / mx, d = lire("y." + X.chap); garder("y." + X.chap, { pts: Math.max(X.pts0, d ? d.pts : 0), max: mx, n: (d ? d.n : 0) + 1 }); h = "<h2>" + X.pts0 + " points sur " + mx + "</h2><p>" + (r >= 0.85 ? "Excellent. Passe au chapitre suivant." : r >= 0.7 ? "Bien. Chapitre validé." : r >= 0.5 ? "Validé de justesse. Relis tes erreurs avant de continuer." : "Pas encore validé. Relis le cours, puis refais le test un autre jour.") + "</p>"; }
  else { var a2 = X.mode === "apprend" ? avance(X.ids) : X.res.filter(function (y) { return y > 0; }).length; h = "<h2>" + (a2 >= n ? "Série terminée" : "Série parcourue") + "</h2><p>" + a2 + " exercice" + (a2 > 1 ? "s réussis" : " réussi") + " sur " + n + (X.res.some(function (y) { return y === 0 || y === 0.5; }) ? ". Ceux qui t'ont résisté reviendront dans Réviser." : ".") + "</p>"; }
  var bd = bande(cote()); h += '<p class="nv"><b>' + bd.n + "</b> <span>" + cote() + " points" + (X.delta ? " (" + (X.delta > 0 ? "+" : "") + X.delta + ")" : "") + "</span></p>" + barre(bd.p); $("app").innerHTML = tete(X.t, "", X.c) + '<div class="corps bilan" style="--c:' + X.c + '">' + h + '<div class="btns">' + (s ? '<button class="pri" data-a="suite">' + esc(s.t) + "</button>" : "") + '<button data-a="retour">Retour</button></div></div>'; B = null;
}
ACT.suite = function () { var s = X.suite; V = piles.pop() || V; if (V.n === "lecon") V = piles.pop() || V; ACT[s.a](s.v); };

/* ---------- révision ---------- */
ECR.revoir = function () { var a = aRevoir(), t = aRevoir(1).length, p = Object.keys(lire("s.perso", {})); return tete("Réviser", "Ce que tu as raté revient après 1, 3, 7 puis 21 jours.") + '<div class="corps">' + (a.length ? '<button class="gros" data-a="revGo">Revoir ' + pl(Math.min(20, a.length), "position") + "</button>" : '<p class="intro">' + (t ? "Rien à revoir aujourd'hui. " + pl(t, "position") + " reviendr" + (t > 1 ? "ont" : "a") + " dans les prochains jours." : "Rien à revoir pour l'instant. Tes exercices ratés arriveront ici tout seuls.") + "</p>") + (p.length ? '<h2>Tes propres erreurs</h2><p>Positions tirées de tes parties, au moment où un meilleur coup existait.</p><button data-a="persoGo">Revoir ' + pl(Math.min(15, p.length), "erreur") + "</button>" : "") + '<h2>Entraînement libre</h2><div class="duo trio">' + [["1", "Mats"], ["2", "Tactique"], ["3", "Mélange"]].map(function (x) { return '<button data-a="melange" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("") + '</div><p class="doux">Dix positions choisies autour de ton niveau.</p></div>'; };
ACT.revGo = function () { lance({ ids: aRevoir().slice(0, 20), t: "Révision", c: "#0f3a40", mode: "revoir" }); };
ACT.persoGo = function () { lance({ ids: Object.keys(lire("s.perso", {})).slice(-15).reverse(), t: "Tes erreurs", c: meth("sov").c, mode: "revoir" }); };
ACT.melange = function (v) { var r = cote(), L = Object.keys(BANQUE).filter(function (k) { return v === "3" || (BANQUE[k].k === "mat") === (v === "1"); }).map(function (k) { return [Math.abs(BANQUE[k].r - r) + Math.random() * 180 + (fait(k) ? 250 : 0), k]; }).sort(function (a, b) { return a[0] - b[0]; }); lance({ ids: L.slice(0, 10).map(function (x) { return x[1]; }), t: "Entraînement libre", c: "#0f3a40", mode: "revoir" }); };

/* ---------- niveau ---------- */
ECR.niveau = function () {
  var r = cote(), b = bande(r), h = lire("s.hist", {}), J = Object.keys(h).sort().slice(-30), n = 0, ok = 0, k; for (k in S) if (k.slice(0, 2) === "x.") { n++; if (S[k][0][0] > 0) ok++; } var g = lire("g.liste", []);
  var gr = ""; if (J.length > 1) { var v = J.map(function (d) { return h[d][0]; }), mi = Math.min.apply(0, v) - 20, ma = Math.max.apply(0, v) + 20, P = v.map(function (y, i) { return (i / (v.length - 1) * 296 + 2).toFixed(1) + "," + (78 - (y - mi) / (ma - mi) * 74).toFixed(1); }); gr = '<svg class="courbe" viewBox="0 0 300 82" role="img" aria-label="Évolution de tes points"><polyline points="' + P.join(" ") + '"/></svg><p class="axe"><span>' + J[0].split("-").reverse().slice(0, 2).join("/") + "</span><span>" + J[J.length - 1].split("-").reverse().slice(0, 2).join("/") + "</span></p>"; }
  return tete("Ton niveau", "") + '<div class="corps"><div class="grand"><strong>' + r + "</strong><div><b>" + b.n + "</b><span>" + (b.suiv ? b.suiv[0] - r + " points avant « " + b.suiv[1] + " »" : "Dernier palier atteint") + "</span></div></div>" + barre(b.p) + gr + '<p class="doux">Ces points sont un repère propre à ce jeu, pas un classement officiel.</p><div class="chif"><div><strong>' + serie() + "</strong><span>jour" + (serie() > 1 ? "s" : "") + " d'affilée</span></div><div><strong>" + ok + "</strong><span>exercices réussis</span></div><div><strong>" + g.length + "</strong><span>parties jouées</span></div></div><h2>Par méthode</h2><div class=\"tours\">" + METH.map(function (m) { var p = progres(m.id); return "<div><span>" + m.n + '</span><span class="ba"><span style="width:' + Math.round(p * 100) + "%;background:" + m.c + '"></span></span><b>' + Math.round(p * 100) + " %</b></div>"; }).join("") + '</div><h2>Changer d\'appareil</h2><p>' + (base ? "Tes progrès sont enregistrés dans ton compte Claude et sur cet appareil. " : "Tes progrès sont enregistrés sur cet appareil. ") + 'Pour les emporter vers un autre téléphone, copie ce code là-bas.</p><div class="btns"><button data-a="copie">Copier mon code</button><button data-a="colle">Entrer un code</button></div><div id="code"></div></div>';
};
ACT.copie = function () { var c = codeSortie(); $("code").innerHTML = '<textarea id="codetxt" readonly rows="4" aria-label="Ton code de progression"></textarea><p class="doux" id="codemsg"></p>'; $("codetxt").value = c; $("codetxt").select(); function m(t) { $("codemsg").textContent = t; } try { navigator.clipboard.writeText(c).then(function () { m("Code copié. Colle-le dans « Entrer un code » sur l'autre appareil."); }, function () { m("Copie le texte ci-dessus à la main."); }); } catch (e) { m("Copie le texte ci-dessus à la main."); } };
ACT.colle = function () { $("code").innerHTML = '<textarea id="codetxt" rows="4" placeholder="ECHECS6:…" aria-label="Code à entrer"></textarea><div class="btns"><button class="pri" data-a="codeOk">Récupérer mes progrès</button></div><p class="doux" id="codemsg"></p>'; };
ACT.codeOk = function () { try { codeEntree($("codetxt").value); dessine(1); } catch (e) { $("codemsg").textContent = "Ce code n'est pas complet. Copie-le en entier, du mot ECHECS6 jusqu'à la fin."; } };
function demande(t, ok, f) { ACT.ouiD = function () { $("pr").innerHTML = ""; f(); }; $("pr").innerHTML = '<div class="voile"><div class="boite" role="dialog" aria-modal="true"><p>' + esc(t) + '</p><div class="btns"><button data-a="promoNon">Annuler</button><button class="pri" data-a="ouiD">' + esc(ok) + "</button></div></div></div>"; }
ACT.promoNon = function () { $("pr").innerHTML = ""; if (B) choisit(-1); }; ACT.promo = function (u) { $("pr").innerHTML = ""; peins(); B.joue(u); };
ACT.retour = function () { if (!retour()) { V = { n: "accueil" }; dessine(1); } }; ACT.onglet = function (v) { if (v === V.n) return; piles = v === "accueil" ? [] : [{ n: "accueil" }]; va(v, {}, 1); }; ACT.meth = function (v) { va("meth", { id: v }); };
