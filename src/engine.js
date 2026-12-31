/* Moteur d'échecs écrit pour ce projet : règles complètes, recherche, mats forcés, notation française.
   Marche dans la page, dans un Worker et sous Node. */
var Chess = (function () {
  "use strict";
  // pièces : 1 P, 2 C, 3 F, 4 T, 5 D, 6 R ; +8 pour les noirs. Plateau 0x88, a1 = 0.
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  var LET = " PNBRQK  pnbrqk", FR = " PCFTDR", VAL = [0, 100, 320, 335, 500, 950, 0];
  var DN = [-33, -31, -18, -14, 14, 18, 31, 33], DB = [-17, -15, 15, 17], DR = [-16, -1, 1, 16], DQ = DB.concat(DR);
  var seed = 20261230;
  function rnd32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var ZL = new Int32Array(16 * 128), ZH = new Int32Array(16 * 128), zcl = new Int32Array(16), zch = new Int32Array(16), zel = new Int32Array(128), zeh = new Int32Array(128);
  for (var i = 0; i < 2048; i++) { ZL[i] = rnd32(); ZH[i] = rnd32(); }
  for (i = 0; i < 16; i++) { zcl[i] = rnd32(); zch[i] = rnd32(); }
  for (i = 0; i < 128; i++) { zel[i] = rnd32(); zeh[i] = rnd32(); }
  var ZSL = rnd32(), ZSH = rnd32();
  var CR = new Uint8Array(128).fill(15); CR[0] = 13; CR[7] = 14; CR[4] = 12; CR[112] = 7; CR[119] = 11; CR[116] = 3;

  // tables de position, calculées par formule
  var MG = [], EG = [];
  (function () {
    for (var p = 0; p < 16; p++) { MG[p] = new Int16Array(128); EG[p] = new Int16Array(128); }
    for (var t = 1; t <= 6; t++) for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
      var cf = 3.5 - Math.abs(f - 3.5), cr = 3.5 - Math.abs(r - 3.5), c = cf + cr, m = 0, e = 0;
      if (t === P) { m = (r - 1) * 3 + (f > 1 && f < 6 ? (r - 1) * 5 : 0) + ((f === 3 || f === 4) ? (r === 3 ? 16 : r === 1 ? -14 : 6) : 0) - (r > 1 && (f < 1 || f > 6) ? 6 : 0); e = [0, 0, 5, 14, 30, 60, 110, 0][r]; }
      if (t === N) { m = c * 11 - 44 + (r === 0 ? -12 : 0) + (r > 3 && r < 6 ? 8 : 0); e = c * 8 - 32; }
      if (t === B) { m = c * 5 - 18 + (r === 0 ? -12 : 0) + (r === 1 && (f === 1 || f === 6) ? 12 : 0); e = c * 4 - 14; }
      if (t === R) { m = (r === 6 ? 18 : 0) + cf * 3 - 5; e = (r === 6 ? 14 : 0); }
      if (t === Q) { m = c * 2 - 6 - (r > 1 && r < 5 ? 2 : 0); e = c * 6 - 20; }
      if (t === K) { m = -r * 22 + (r === 0 && (f === 6 || f === 2 || f === 1) ? 26 : 0) - (f > 2 && f < 6 ? 14 : 0) + 8; e = c * 11 - 40; }
      MG[t][r * 16 + f] = Math.round(m) + VAL[t]; EG[t][r * 16 + f] = Math.round(e) + (t === P ? 115 : t === R ? 530 : VAL[t]);
      MG[t + 8][(7 - r) * 16 + f] = MG[t][r * 16 + f]; EG[t + 8][(7 - r) * 16 + f] = EG[t][r * 16 + f];
    }
  })();
  var PH = [0, 0, 1, 1, 2, 4, 0];

  function Pos(fen) {
    this.b = new Int8Array(128); this.k = [0, 0]; this.hist = [];
    this.load(fen || Pos.START);
  }
  Pos.START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  Pos.prototype = {
    load: function (fen) {
      var a = fen.trim().split(/\s+/), s = 112, i, c;
      this.b.fill(0); this.hist = [];
      for (i = 0; i < a[0].length; i++) {
        c = a[0][i];
        if (c === "/") s = (s & 0x70) - 16; else if (c > "0" && c < "9") s += +c;
        else { var p = LET.indexOf(c); this.b[s] = p; if ((p & 7) === K) this.k[p >> 3] = s; s++; }
      }
      this.s = a[1] === "b" ? 1 : 0;
      this.c = 0; var cs = a[2] || "-"; if (cs.indexOf("K") >= 0) this.c |= 1; if (cs.indexOf("Q") >= 0) this.c |= 2; if (cs.indexOf("k") >= 0) this.c |= 4; if (cs.indexOf("q") >= 0) this.c |= 8;
      this.e = a[3] && a[3] !== "-" ? sq(a[3]) : -1; this.h = +(a[4] || 0); this.n = +(a[5] || 1); this.rehash(); return this;
    },
    rehash: function () {
      var l = 0, h = 0; for (var s = 0; s < 128; s++) if (!(s & 0x88) && this.b[s]) { l ^= ZL[this.b[s] * 128 + s]; h ^= ZH[this.b[s] * 128 + s]; }
      if (this.s) { l ^= ZSL; h ^= ZSH; } l ^= zcl[this.c]; h ^= zch[this.c]; if (this.e >= 0) { l ^= zel[this.e]; h ^= zeh[this.e]; } this.zl = l; this.zh = h;
    },
    fen: function () {
      var o = ""; for (var r = 7; r >= 0; r--) { var e = 0; for (var f = 0; f < 8; f++) { var p = this.b[r * 16 + f]; if (!p) e++; else { if (e) o += e; e = 0; o += LET[p]; } } if (e) o += e; if (r) o += "/"; }
      var c = (this.c & 1 ? "K" : "") + (this.c & 2 ? "Q" : "") + (this.c & 4 ? "k" : "") + (this.c & 8 ? "q" : "");
      return o + (this.s ? " b " : " w ") + (c || "-") + " " + (this.e >= 0 ? nm(this.e) : "-") + " " + this.h + " " + this.n;
    },
    attacked: function (s, by) { // la case s est-elle attaquée par le camp by ?
      var b = this.b, o = by << 3, i, t, d, p;
      d = by ? 16 : -16; t = s + d - 1; if (!(t & 0x88) && b[t] === (P | o)) return true; t = s + d + 1; if (!(t & 0x88) && b[t] === (P | o)) return true;
      for (i = 0; i < 8; i++) { t = s + DN[i]; if (!(t & 0x88) && b[t] === (N | o)) return true; }
      for (i = 0; i < 8; i++) {
        d = DQ[i]; t = s + d; if (t & 0x88) continue; if (b[t] === (K | o)) return true;
        while (!(t & 0x88)) { p = b[t]; if (p) { if ((p >> 3) === by) { p &= 7; if (p === Q || p === (i < 4 ? B : R)) return true; } break; } t += d; }
      }
      return false;
    },
    inCheck: function () { return this.attacked(this.k[this.s], this.s ^ 1); },
    // coup : from | to<<7 | promo<<14 | drapeau<<17 (1 en passant, 2 roque, 4 double pas)
    pseudo: function (caps) {
      var b = this.b, me = this.s, o = me << 3, L = [], s, p, t, i, d, q;
      for (s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        p = b[s]; if (!p || (p >> 3) !== me) continue; p &= 7;
        if (p === P) {
          d = me ? -16 : 16; t = s + d; var last = me ? 0 : 7;
          if (!b[t]) {
            if ((t >> 4) === last) { L.push(s | t << 7 | Q << 14); if (!caps) L.push(s | t << 7 | R << 14, s | t << 7 | B << 14, s | t << 7 | N << 14); }
            else if (!caps) { L.push(s | t << 7); if ((s >> 4) === (me ? 6 : 1) && !b[t + d]) L.push(s | (t + d) << 7 | 4 << 17); }
          }
          for (i = -1; i < 2; i += 2) {
            t = s + d + i; if (t & 0x88) continue; q = b[t];
            if (q && (q >> 3) !== me) { if ((t >> 4) === last) { L.push(s | t << 7 | Q << 14); if (!caps) L.push(s | t << 7 | R << 14, s | t << 7 | B << 14, s | t << 7 | N << 14); } else L.push(s | t << 7); }
            else if (t === this.e && !q) L.push(s | t << 7 | 1 << 17);
          }
        } else if (p === N || p === K) {
          var D = p === N ? DN : DQ;
          for (i = 0; i < 8; i++) { t = s + D[i]; if (t & 0x88) continue; q = b[t]; if (q ? (q >> 3) !== me : !caps) L.push(s | t << 7); }
          if (p === K && !caps && this.c) {
            var y = me ? 112 : 0, ks = me ? 4 : 1, qs = me ? 8 : 2;
            if (s === y + 4 && (this.c & (ks | qs)) && !this.attacked(s, me ^ 1)) {
              if ((this.c & ks) && !b[y + 5] && !b[y + 6] && b[y + 7] === (R | o) && !this.attacked(y + 5, me ^ 1)) L.push(s | (y + 6) << 7 | 2 << 17);
              if ((this.c & qs) && !b[y + 3] && !b[y + 2] && !b[y + 1] && b[y] === (R | o) && !this.attacked(y + 3, me ^ 1)) L.push(s | (y + 2) << 7 | 2 << 17);
            }
          }
        } else {
          var A = p === B ? DB : p === R ? DR : DQ;
          for (i = 0; i < A.length; i++) { d = A[i]; t = s + d; while (!(t & 0x88)) { q = b[t]; if (q) { if ((q >> 3) !== me) L.push(s | t << 7); break; } if (!caps) L.push(s | t << 7); t += d; } }
        }
      }
      return L;
    },
    make: function (m) { // renvoie false (et annule) si le coup laisse le roi en prise
      var b = this.b, f = m & 127, t = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 17, me = this.s, p = b[f], c = b[t], cs = t;
      if (fl & 1) { cs = t + (me ? 16 : -16); c = b[cs]; b[cs] = 0; }
      this.hist.push([m, c, this.c, this.e, this.h, this.zl, this.zh]);
      var l = this.zl, h = this.zh;
      if (c) { l ^= ZL[c * 128 + cs]; h ^= ZH[c * 128 + cs]; }
      l ^= ZL[p * 128 + f]; h ^= ZH[p * 128 + f]; b[f] = 0; var np = pr ? pr | (me << 3) : p; b[t] = np; l ^= ZL[np * 128 + t]; h ^= ZH[np * 128 + t];
      if ((p & 7) === K) {
        this.k[me] = t;
        if (fl & 2) { var rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1, r = b[rf]; b[rf] = 0; b[rt] = r; l ^= ZL[r * 128 + rf] ^ ZL[r * 128 + rt]; h ^= ZH[r * 128 + rf] ^ ZH[r * 128 + rt]; }
      }
      if (this.e >= 0) { l ^= zel[this.e]; h ^= zeh[this.e]; } this.e = -1;
      if (fl & 4) { var ep = (f + t) >> 1, o = (P | ((me ^ 1) << 3)); // case notée seulement si une prise est possible
        if ((!((t - 1) & 0x88) && b[t - 1] === o) || (!((t + 1) & 0x88) && b[t + 1] === o)) { this.e = ep; l ^= zel[ep]; h ^= zeh[ep]; } }
      var nc = this.c & CR[f] & CR[t]; if (nc !== this.c) { l ^= zcl[this.c] ^ zcl[nc]; h ^= zch[this.c] ^ zch[nc]; this.c = nc; }
      this.h = (c || (p & 7) === P) ? 0 : this.h + 1; if (me) this.n++; this.s ^= 1; this.zl = l ^ ZSL; this.zh = h ^ ZSH;
      if (this.attacked(this.k[me], me ^ 1)) { this.undo(); return false; }
      return true;
    },
    undo: function () {
      var u = this.hist.pop(), m = u[0], b = this.b, f = m & 127, t = (m >> 7) & 127, fl = m >> 17; this.s ^= 1; var me = this.s; if (me) this.n--;
      var p = ((m >> 14) & 7) ? P | (me << 3) : b[t]; b[t] = 0; b[f] = p; if (u[1]) b[fl & 1 ? t + (me ? 16 : -16) : t] = u[1];
      if ((p & 7) === K) { this.k[me] = f; if (fl & 2) { var rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1; b[rf] = b[rt]; b[rt] = 0; } }
      this.c = u[2]; this.e = u[3]; this.h = u[4]; this.zl = u[5]; this.zh = u[6]; return m;
    },
    nullMove: function () { this.hist.push([0, 0, this.c, this.e, this.h, this.zl, this.zh]); if (this.e >= 0) { this.zl ^= zel[this.e]; this.zh ^= zeh[this.e]; } this.e = -1; this.s ^= 1; this.zl ^= ZSL; this.zh ^= ZSH; },
    undoNull: function () { var u = this.hist.pop(); this.s ^= 1; this.e = u[3]; this.zl = u[5]; this.zh = u[6]; },
    legal: function () { var L = this.pseudo(false), o = []; for (var i = 0; i < L.length; i++) if (this.make(L[i])) { this.undo(); o.push(L[i]); } return o; },
    hasLegal: function () { var L = this.pseudo(false); for (var i = 0; i < L.length; i++) if (this.make(L[i])) { this.undo(); return true; } return false; },
    find: function (u) { var L = this.legal(); for (var i = 0; i < L.length; i++) if (uci(L[i]) === u) return L[i]; return 0; },
    reps: function () { var c = 1; for (var i = this.hist.length - 2, n = 0; i >= 0 && n < this.h; i -= 2, n += 2) if (this.hist[i][5] === this.zl && this.hist[i][6] === this.zh) c++; return c; },
    dead: function () { // matériel insuffisant
      var n = 0, bc = [0, 0], o = 0; for (var s = 0; s < 120; s++) { if (s & 0x88) continue; var p = this.b[s] & 7; if (!p || p === K) continue; if (p === N) { n++; o++; } else if (p === B) { bc[((s >> 4) + s) & 1]++; o++; } else return false; }
      return o < 2 || (n === 0 && (!bc[0] || !bc[1]));
    },
    status: function () { // "", mat, pat, materiel, 50, repetition
      if (!this.hasLegal()) return this.inCheck() ? "mat" : "pat"; if (this.dead()) return "materiel"; if (this.h >= 100) return "50"; if (this.reps() >= 3) return "repetition"; return "";
    },
    san: function (m) {
      var f = m & 127, t = (m >> 7) & 127, p = this.b[f] & 7, pr = (m >> 14) & 7, fl = m >> 17, s;
      if (fl & 2) s = t > f ? "0-0" : "0-0-0";
      else {
        var cap = this.b[t] || (fl & 1);
        if (p === P) s = (cap ? nm(f)[0] + "x" : "") + nm(t) + (pr ? "=" + FR[pr] : "");
        else {
          var L = this.legal(), sf = 0, sr = 0, am = 0;
          for (var i = 0; i < L.length; i++) { var g = L[i] & 127; if (((L[i] >> 7) & 127) === t && g !== f && (this.b[g] & 7) === p) { am = 1; if ((g & 7) === (f & 7)) sf = 1; if ((g >> 4) === (f >> 4)) sr = 1; } }
          s = FR[p] + (am ? (!sf ? nm(f)[0] : !sr ? nm(f)[1] : nm(f)) : "") + (cap ? "x" : "") + nm(t);
        }
      }
      this.make(m); if (this.inCheck()) s += this.hasLegal() ? "+" : "#"; this.undo(); return s;
    },
    // notation complète pour débutant : case de départ et d'arrivée, e2-e4, Cg1xf3+
    notation: function (m) {
      var f = m & 127, t = (m >> 7) & 127, p = this.b[f] & 7, pr = (m >> 14) & 7, fl = m >> 17, c = this.san(m), q = /[+#]$/.test(c) ? c.slice(-1) : "";
      if (fl & 2) return (t > f ? "0-0" : "0-0-0") + q + " (" + nm(f) + "-" + nm(t) + ")";
      return (p === P ? "" : FR[p]) + nm(f) + (this.b[t] || (fl & 1) ? "x" : "-") + nm(t) + (pr ? "=" + FR[pr] : "") + q;
    },
    // lit la notation française ou anglaise, e2-e4 ou e2e4
    parse: function (txt) {
      var x = txt.replace(/[+#!?]|e\.p\./g, "").replace(/[oO]/g, "0").replace("=", ""), L = this.legal(), i, en = { C: "C", F: "F", T: "T", D: "D", N: "C", B: "F", Q: "D" };
      for (i = 0; i < L.length; i++) if (uci(L[i]) === x.toLowerCase() || this.notation(L[i]).replace(/[-x+#=]/g, "") === x.replace(/[-x]/g, "")) return L[i];
      function tr(lang) { return x.replace(/[A-Z]/g, function (c) { if (lang === "en") return { K: "R", Q: "D", R: "T", B: "F", N: "C" }[c] || c; return c; }); }
      var c = { fr: 0, en: 0 };
      for (var lg in c) { var y = tr(lg).replace(/0-0(-0)?|[-x]/g, function (c) { return c.length > 1 ? c : ""; }); for (i = 0; i < L.length; i++) { var s = this.san(L[i]).replace(/[+#=x]/g, ""); if (s === y) { c[lg] = L[i]; break; } if (/^[CFTDR]/.test(y) && y.length > 3 && s[0] === y[0] && s.slice(-2) === y.slice(-2)) { var fr = nm(L[i] & 127), mid = y.slice(1, -2); if (mid === fr || mid === fr[0] || mid === fr[1]) c[lg] = c[lg] || L[i]; } } }
      return this.lang === "en" ? c.en || c.fr : c.fr || c.en;
    },
    material: function (me) { var v = 0; for (var s = 0; s < 120; s++) { if (s & 0x88) continue; var p = this.b[s]; if (p) v += ((p >> 3) === me ? 1 : -1) * [0, 1, 3, 3, 5, 9, 0][p & 7]; } return v; }
  };
  function sq(n) { return (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 16; }
  function nm(s) { return "abcdefgh"[s & 7] + ((s >> 4) + 1); }
  function uci(m) { return nm(m & 127) + nm((m >> 7) & 127) + (((m >> 14) & 7) ? " pnbrq"[(m >> 14) & 7] : ""); }

  /* ---------- évaluation ---------- */
  var pf = [new Int8Array(10), new Int8Array(10)], pmin = [new Int8Array(10), new Int8Array(10)], pmax = [new Int8Array(10), new Int8Array(10)];
  function evaluate(p) { // du point de vue du camp au trait
    var b = p.b, mg = 0, eg = 0, ph = 0, s, x, t, me, f, r, i, d, q, cnt = [0, 0], bis = [0, 0], np = [0, 0];
    for (i = 0; i < 10; i++) { pf[0][i] = pf[1][i] = 0; pmin[0][i] = pmin[1][i] = 9; pmax[0][i] = pmax[1][i] = -1; }
    for (s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } x = b[s]; if ((x & 7) === P) { me = x >> 3; f = (s & 7) + 1; r = s >> 4; pf[me][f]++; if (r < pmin[me][f]) pmin[me][f] = r; if (r > pmax[me][f]) pmax[me][f] = r; np[me]++; } }
    for (s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; } x = b[s]; if (!x) continue; me = x >> 3; t = x & 7; var a = MG[x][s], z = EG[x][s], o = me ^ 1; ph += PH[t]; cnt[me] += VAL[t]; f = (s & 7) + 1; r = s >> 4;
      if (t === P) {
        if (pf[me][f] > 1) { a -= 7; z -= 12; } if (!pf[me][f - 1] && !pf[me][f + 1]) { a -= 11; z -= 13; }
        var pass = me ? Math.min(pmin[0][f - 1], pmin[0][f], pmin[0][f + 1]) >= r || (Math.min(pmin[0][f - 1], pmin[0][f], pmin[0][f + 1]) === 9) : Math.max(pmax[1][f - 1], pmax[1][f], pmax[1][f + 1]) <= r;
        if (pass) { var rr = me ? 7 - r : r; a += rr * rr * 2; z += rr * rr * 4; q = p.k[o]; var qs = me ? 0 : 7; z += 5 * rr * (Math.max(Math.abs((q & 7) - f + 1), Math.abs((q >> 4) - qs)) - Math.max(Math.abs((p.k[me] & 7) - f + 1), Math.abs((p.k[me] >> 4) - qs))); }
      } else if (t === B || t === R || t === Q) {
        var A = t === B ? DB : t === R ? DR : DQ, mob = 0; for (i = 0; i < A.length; i++) { d = A[i]; q = s + d; while (!(q & 0x88)) { mob++; if (b[q]) break; q += d; } }
        if (t === B) { a += mob * 4 - 24; z += mob * 4 - 24; bis[me]++; } else if (t === R) { a += mob * 2 - 14; z += mob * 4 - 28; if (!pf[me][f]) a += pf[o][f] ? 10 : 22; } else { a += mob - 13; z += mob * 2 - 26; }
      } else if (t === N) { var ad = me ? 16 : -16; if (((!((s + ad - 1) & 0x88)) && b[s + ad - 1] === (P | me << 3)) || ((!((s + ad + 1) & 0x88)) && b[s + ad + 1] === (P | me << 3))) a += 8; }
      else if (t === K) { d = me ? -16 : 16; for (i = -1; i < 2; i++) { q = s + d + i; if (!(q & 0x88)) { if (b[q] === (P | me << 3)) a += 14; else if (!((q + d) & 0x88) && b[q + d] === (P | me << 3)) a += 7; if (!pf[me][(q & 7) + 1]) a -= 14; } } }
      if (me) { mg -= a; eg -= z; } else { mg += a; eg += z; }
    }
    if (bis[0] > 1) { mg += 25; eg += 40; } if (bis[1] > 1) { mg -= 25; eg -= 40; }
    if (ph > 24) ph = 24; var v = (mg * ph + eg * (24 - ph)) / 24;
    // finales sans pions : pousser le roi au bord
    var w = v > 0 ? 0 : 1; if (!np[w ^ 1] && cnt[w ^ 1] < 400 && cnt[w] >= cnt[w ^ 1] + 400) { var ek = p.k[w ^ 1], mk = p.k[w], cd = Math.max(3 - (ek & 7), (ek & 7) - 4) + Math.max(3 - (ek >> 4), (ek >> 4) - 4), kd = Math.abs((ek & 7) - (mk & 7)) + Math.abs((ek >> 4) - (mk >> 4)); var bon = cd * 22 + (14 - kd) * 9; v += w ? -bon : bon; }
    if (!np[w] && cnt[w] - cnt[w ^ 1] < 400) v /= 6;
    v = Math.round(v) | 0; return (p.s ? -v : v) + 8;
  }

  /* ---------- recherche ---------- */
  var MATE = 30000, SZ = 1 << 18, tk = new Int32Array(SZ), tm = new Int32Array(SZ), ts = new Int16Array(SZ), td = new Int8Array(SZ), tf = new Int8Array(SZ);
  var killer = new Int32Array(256), hh = new Int32Array(16 * 128), nodes = 0, stop = false, tEnd = 0, nMax = 0;
  function clearTT() { tk.fill(0); tm.fill(0); tf.fill(0); hh.fill(0); killer.fill(0); }
  var now = typeof performance !== "undefined" ? function () { return performance.now(); } : Date.now;
  function order(p, L, tt, ply) {
    var sc = new Array(L.length), b = p.b; for (var i = 0; i < L.length; i++) { var m = L[i], c = b[(m >> 7) & 127] & 7, a = b[m & 127]; sc[i] = m === tt ? 1e9 : c ? 1e6 + VAL[c] * 16 - VAL[a & 7] : ((m >> 14) & 7) === Q ? 9e5 : m === killer[ply * 2] ? 8e5 : m === killer[ply * 2 + 1] ? 7e5 : Math.min(6e5, hh[a * 128 + ((m >> 7) & 127)]); }
    return sc;
  }
  function pick(L, S, i) { var k = i; for (var j = i + 1; j < L.length; j++) if (S[j] > S[k]) k = j; var m = L[k], s = S[k]; L[k] = L[i]; S[k] = S[i]; L[i] = m; S[i] = s; return m; }
  function qs(p, al, be, ply) {
    nodes++; var chk = ply < 40 && p.inCheck(), v;
    if (!chk) { v = evaluate(p); if (v >= be) return v; if (v > al) al = v; } if (ply > 90) return evaluate(p);
    var L = p.pseudo(!chk), S = order(p, L, 0, 100), any = false, st = v;
    for (var i = 0; i < L.length; i++) { var m = pick(L, S, i); if (!chk && st + VAL[p.b[(m >> 7) & 127] & 7] + 220 + (((m >> 14) & 7) ? 800 : 0) < al) continue; if (!p.make(m)) continue; any = true; v = -qs(p, -be, -al, ply + 1); p.undo(); if (v >= be) return v; if (v > al) al = v; }
    return chk && !any ? -MATE + ply : al;
  }
  function search(p, d, al, be, ply, nul) {
    if (stop) return 0; if ((++nodes & 1023) === 0 && ((tEnd && now() > tEnd) || (nMax && nodes > nMax))) { stop = true; return 0; }
    if (p.h >= 100 || (p.h > 3 && p.reps() > 1) || p.dead()) return 0;
    var chk = p.inCheck(); if (chk) d++; if (d <= 0) return qs(p, al, be, ply); if (ply > 80) return evaluate(p);
    var ix = p.zl & (SZ - 1), tt = 0, a0 = al, v, pv = be - al > 1;
    if (tk[ix] === p.zh && tf[ix]) { tt = tm[ix]; if (td[ix] >= d && !pv) { v = ts[ix]; if (v > 29000) v -= ply; else if (v < -29000) v += ply; if (tf[ix] === 3 || (tf[ix] === 1 && v >= be) || (tf[ix] === 2 && v <= al)) return v; } }
    if (!pv && !chk && Math.abs(be) < 29000) {
      var ev = evaluate(p); if (d < 4 && ev - 120 * d > be) return ev;
      if (nul && d > 2 && ev >= be) { var pc = 0; for (var s = 0; s < 120 && !pc; s++) { if (s & 0x88) continue; var x = p.b[s]; if (x && (x >> 3) === p.s && (x & 7) > 1 && (x & 7) < 6) pc = 1; } if (pc) { p.nullMove(); v = -search(p, d - 3 - (d > 6 ? 1 : 0), -be, -be + 1, ply + 1, false); p.undoNull(); if (stop) return 0; if (v >= be) return v > 29000 ? be : v; } }
    }
    var L = p.pseudo(false), S = order(p, L, tt, ply), best = -MATE * 2, bm = 0, n = 0;
    for (var i = 0; i < L.length; i++) {
      var m = pick(L, S, i), quiet = !p.b[(m >> 7) & 127] && !((m >> 14) & 7); if (!p.make(m)) continue; n++;
      if (n === 1) v = -search(p, d - 1, -be, -al, ply + 1, true);
      else { var red = 0; if (d > 2 && n > 4 && quiet && !chk && !p.inCheck()) red = n > 12 && d > 4 ? 2 : 1; v = -search(p, d - 1 - red, -al - 1, -al, ply + 1, true); if (v > al && red) v = -search(p, d - 1, -al - 1, -al, ply + 1, true); if (v > al && v < be) v = -search(p, d - 1, -be, -al, ply + 1, true); }
      p.undo(); if (stop) return 0; if (v > best) { best = v; bm = m; } if (v > al) al = v;
      if (al >= be) { if (quiet) { if (killer[ply * 2] !== m) { killer[ply * 2 + 1] = killer[ply * 2]; killer[ply * 2] = m; } hh[p.b[m & 127] * 128 + ((m >> 7) & 127)] += d * d; } break; }
    }
    if (!n) return chk ? -MATE + ply : 0;
    v = best; if (v > 29000) v += ply; else if (v < -29000) v -= ply; tk[ix] = p.zh; tm[ix] = bm; ts[ix] = v; td[ix] = d; tf[ix] = best >= be ? 1 : best <= a0 ? 2 : 3; return best;
  }
  // o = {depth, ms, nodes, multi} -> {lines:[{m,uci,score,pv}], depth, nodes}
  function think(p, o) {
    o = o || {}; stop = false; nodes = 0; tEnd = o.ms ? now() + o.ms : 0; nMax = o.nodes || 0; killer.fill(0); for (var i = 0; i < hh.length; i++) hh[i] >>= 3;
    var L = p.legal(), mu = Math.min(o.multi || 1, L.length), lines = L.map(function (m) { return { m: m, score: -99999, prev: 0 }; }), out = null, D = o.depth || 60;
    if (!L.length) return { lines: [], depth: 0, nodes: 0 };
    for (var d = 1; d <= D; d++) {
      var cur = [];
      for (var i2 = 0; i2 < lines.length; i2++) {
        var x = lines[i2], al = cur.length >= mu ? cur[mu - 1].score : -MATE * 2, v;
        p.make(x.m);
        if (p.reps() > 1 && p.hist.length > 1) v = 0;
        else if (cur.length < mu) v = -search(p, d - 1, -MATE * 2, MATE * 2, 1, true);
        else { v = -search(p, d - 1, -al - 1, -al, 1, true); if (!stop && v > al) v = -search(p, d - 1, -MATE * 2, -al, 1, true); }
        p.undo(); if (stop) break;
        if (cur.length < mu || v > al) { var e = { m: x.m, score: v }; var k = cur.length; while (k > 0 && cur[k - 1].score < v) k--; cur.splice(k, 0, e); if (cur.length > mu) cur.length = mu; }
      }
      if (stop && out) break; if (stop && !cur.length) { cur = [{ m: lines[0].m, score: evaluate(p) }]; }
      cur.forEach(function (e) { e.uci = uci(e.m); e.pv = pvLine(p, e.m, d); }); out = { lines: cur, depth: stop ? d - 1 : d, nodes: nodes };
      var set = {}; cur.forEach(function (e) { set[e.m] = 1; }); lines = cur.map(function (e) { return { m: e.m }; }).concat(lines.filter(function (l) { return !set[l.m]; }));
      if (stop || (Math.abs(cur[0].score) > 29000 && mu === 1 && MATE - Math.abs(cur[0].score) <= d) || (L.length === 1 && !o.full)) break;
    }
    out.nodes = nodes; return out;
  }
  function pvLine(p, m, d) { var o = [uci(m)], n = 1; p.make(m); while (n < d && n < 12) { var ix = p.zl & (SZ - 1); if (tk[ix] !== p.zh || !tm[ix]) break; var mv = tm[ix]; if (p.legal().indexOf(mv) < 0 || p.reps() > 2) break; o.push(uci(mv)); p.make(mv); n++; } while (n--) p.undo(); return o; }

  /* ---------- mats forcés, recherche exhaustive ---------- */
  function mates(p, n) { // tous les premiers coups qui matent en n coups au plus
    var L = p.pseudo(false), o = []; for (var i = 0; i < L.length; i++) { if (!p.make(L[i])) continue; if (lost(p, n - 1)) o.push(L[i]); p.undo(); } return o;
  }
  function win(p, n) { // le camp au trait mate-t-il en n coups au plus ?
    var L = p.pseudo(false), i, r; if (n === 1) { for (i = 0; i < L.length; i++) { if (!p.make(L[i])) continue; r = p.inCheck() && !p.hasLegal(); p.undo(); if (r) return true; } return false; }
    var S = []; for (i = 0; i < L.length; i++) { if (!p.make(L[i])) { S[i] = -1; continue; } S[i] = p.inCheck() ? 2 : 1; p.undo(); }
    for (var k = 2; k > 0; k--) for (i = 0; i < L.length; i++) { if (S[i] !== k) continue; p.make(L[i]); r = lost(p, n - 1); p.undo(); if (r) return true; } return false;
  }
  function lost(p, n) { // le camp au trait est-il mat, ou maté en n coups quoi qu'il joue ?
    var L = p.pseudo(false), any = false, i, r; if (n === 0) return p.inCheck() && !p.hasLegal();
    for (i = 0; i < L.length; i++) { if (!p.make(L[i])) continue; any = true; r = win(p, n); p.undo(); if (!r) return false; } return any || p.inCheck();
  }
  function defend(p, n) { // réponse qui résiste le plus longtemps
    var L = p.legal(), best = 0, bk = -1; for (var i = 0; i < L.length; i++) { p.make(L[i]); var k = 1; while (k <= n && !win(p, k)) k++; p.undo(); if (k > bk || (k === bk && p.b[(L[i] >> 7) & 127] && !p.b[(best >> 7) & 127])) { bk = k; best = L[i]; } } return best;
  }
  function perft(p, d) { if (!d) return 1; var L = p.pseudo(false), n = 0; for (var i = 0; i < L.length; i++) if (p.make(L[i])) { n += perft(p, d - 1); p.undo(); } return n; }

  /* ---------- roi et pion contre roi : table exacte ---------- */
  var kpk = null; // index : trait | roi blanc | roi noir | pion (rangs 2 à 7) ; 1 = gain blanc
  function buildKPK() {
    var N0 = 2 * 64 * 64 * 48, T = new Uint8Array(N0), U = 0, W = 1, D = 2, X = 3, i, ch = true;
    function id(s, w, b, q) { return ((s * 64 + w) * 64 + b) * 48 + q - 8; } function dist(a, b) { return Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))); }
    function km(k) { var o = [], f = k & 7, r = k >> 3; for (var x = -1; x < 2; x++) for (var y = -1; y < 2; y++) if ((x || y) && f + x >= 0 && f + x < 8 && r + y >= 0 && r + y < 8) o.push(k + x + 8 * y); return o; }
    var KM = []; for (i = 0; i < 64; i++) KM.push(km(i));
    function patt(q, s) { return (s >> 3) === (q >> 3) + 1 && Math.abs((s & 7) - (q & 7)) === 1; }
    var s, w, b, q, all = [];
    for (w = 0; w < 64; w++) for (b = 0; b < 64; b++) for (q = 8; q < 56; q++) {
      var bad = w === b || w === q || b === q || dist(w, b) < 2; if (bad || patt(q, b)) T[id(0, w, b, q)] = X; if (bad) { T[id(1, w, b, q)] = X; continue; }
      if (T[id(0, w, b, q)] === U) { if (q >= 48) { var pr = q + 8; if (pr !== w && pr !== b && (dist(b, pr) > 1 || dist(w, pr) < 2)) { // promotion sûre, sauf pat évité par la tour
              T[id(0, w, b, q)] = W; } } if (T[id(0, w, b, q)] === U) all.push(id(0, w, b, q)); }
      // trait aux noirs
      var esc = 0, un = 0; KM[b].forEach(function (t) { if (dist(t, w) < 2 || patt(q, t)) return; un++; if (t === q) esc = 1; }); if (esc) T[id(1, w, b, q)] = D; else if (!un) T[id(1, w, b, q)] = patt(q, b) ? W : D; else all.push(id(1, w, b, q));
    }
    while (ch) { ch = false; for (i = 0; i < all.length; i++) { var a = all[i]; if (T[a]) continue; q = a % 48 + 8; var y = (a / 48) | 0; b = y & 63; w = (y >> 6) & 63; s = y >> 12; var nw = 0, nu = 0, j, M, t, v;
        if (!s) { M = KM[w]; for (j = 0; j < M.length; j++) { t = M[j]; if (t === q || dist(t, b) < 2) continue; v = T[id(1, t, b, q)]; if (v === W) nw = 1; if (v === U) nu = 1; } if (q < 48 && q + 8 !== w && q + 8 !== b) { v = T[id(1, w, b, q + 8)]; if (v === W) nw = 1; if (v === U) nu = 1; if (q < 16 && q + 16 !== w && q + 16 !== b) { v = T[id(1, w, b, q + 16)]; if (v === W) nw = 1; if (v === U) nu = 1; } } if (nw) { T[a] = W; ch = true; } else if (!nu) { T[a] = D; ch = true; } }
        else { var nd = 0; M = KM[b]; for (j = 0; j < M.length; j++) { t = M[j]; if (dist(t, w) < 2 || patt(q, t)) continue; v = T[id(0, w, t, q)]; if (v === D) nd = 1; if (v === U) nu = 1; } if (nd) { T[a] = D; ch = true; } else if (!nu) { T[a] = W; ch = true; } }
      } }
    kpk = T; return T;
  }
  function kpkWin(p) { // null si la position n'est pas roi+pion contre roi ; sinon true si le camp au pion gagne
    var pw = -1, me = 0; for (var s = 0; s < 120; s++) { if (s & 0x88) continue; var x = p.b[s]; if (!x || (x & 7) === K) continue; if ((x & 7) !== P || pw >= 0) return null; pw = s; me = x >> 3; } if (pw < 0) return null; if (!kpk) buildKPK();
    function c(s) { var r = s >> 4, f = s & 7; if (me) r = 7 - r; return r * 8 + f; } return kpk[(((p.s === me ? 0 : 1) * 64 + c(p.k[me])) * 64 + c(p.k[me ^ 1])) * 48 + c(pw) - 8] === 1;
  }

  /* ---------- niveaux de l'ordinateur ---------- */
  var LEVELS = [
    { n: "Découverte", d: "Il oublie souvent ses pièces.", ms: 120, depth: 1, noise: 260, rnd: 0.3 }, { n: "Débutant", d: "Il voit les prises simples.", ms: 200, depth: 2, noise: 130, rnd: 0.1 },
    { n: "Amateur", d: "Il punit les grosses fautes.", ms: 300, depth: 3, noise: 60, rnd: 0.02 }, { n: "Joueur de club", d: "Il calcule quatre à cinq demi-coups.", ms: 700, depth: 5, noise: 25, rnd: 0 },
    { n: "Confirmé", d: "Il réfléchit une seconde et demie.", ms: 1500, depth: 30, noise: 6, rnd: 0 }, { n: "Au maximum", d: "Il réfléchit quatre secondes.", ms: 4000, depth: 60, noise: 0, rnd: 0 }];
  function play(p, lv) {
    var c = LEVELS[lv], L = p.legal(); if (!L.length) return null; if (c.rnd && Math.random() < c.rnd) { var x = L[Math.random() * L.length | 0]; return uci(x); }
    var r = think(p, { depth: c.depth, ms: c.ms, multi: c.noise ? 6 : 1 }), b = null, bs = -1e9; r.lines.forEach(function (l) { var s = l.score + (c.noise ? (Math.random() * 2 - 1) * c.noise : 0); if (s > bs) { bs = s; b = l; } }); return b.uci;
  }
  return { Pos: Pos, think: think, evaluate: evaluate, mates: mates, win: win, lost: lost, defend: defend, perft: perft, uci: uci, sq: sq, nm: nm, kpkWin: kpkWin, buildKPK: buildKPK, LEVELS: LEVELS, play: play, clearTT: clearTT, MATE: MATE };
})();
if (typeof module !== "undefined") module.exports = Chess;
