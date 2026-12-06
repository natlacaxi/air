/* Générateur de questions — aucune dépendance */
(function () {
  "use strict";
  var A = window.AIRPORTS;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }); }

  /* Construit 4 choix : bonne réponse + 3 leurres distincts issus d'une liste de candidats */
  function choices(answer, candidates) {
    var pool = shuffle(uniq(candidates.filter(function (c) { return c !== answer; })));
    var opts = shuffle([answer].concat(pool.slice(0, 3)));
    return { options: opts, answer: opts.indexOf(answer) };
  }

  function others(a) { return A.filter(function (x) { return x.rang !== a.rang; }); }
  function fieldOf(list, f) { return list.map(function (x) { return x[f]; }); }

  /* ---------- Modes ---------- */
  var T = {};

  // CODES
  T.nomIata = function (a) {
    var c = choices(a.iata, fieldOf(others(a), "iata"));
    return mk("Quel est le code IATA de « " + a.nom + " » ?", c, a, "IATA = 3 lettres (voyageurs, bagages).");
  };
  T.nomOaci = function (a) {
    var c = choices(a.oaci, fieldOf(others(a), "oaci"));
    return mk("Quel est le code OACI de « " + a.nom + " » ?", c, a, "OACI = 4 lettres, toujours « LF » en France.");
  };
  T.iataNom = function (a) {
    var c = choices(a.nom, fieldOf(others(a), "nom"));
    return mk("Quel aéroport porte le code IATA « " + a.iata + " » ?", c, a, a.iata + " = " + a.nom + " (OACI " + a.oaci + ").");
  };
  T.oaciNom = function (a) {
    var c = choices(a.nom, fieldOf(others(a), "nom"));
    return mk("Quel aéroport porte le code OACI « " + a.oaci + " » ?", c, a, a.oaci + " = " + a.nom + " (IATA " + a.iata + ").");
  };
  T.oaciIata = function (a) {
    var c = choices(a.iata, fieldOf(others(a), "iata"));
    return mk("Quel est le code IATA correspondant à l'OACI « " + a.oaci + " » ?", c, a, a.oaci + " ↔ " + a.iata + " : " + a.nom + ".");
  };

  // PISTES
  T.pistesNom = function (a) {
    var cand = others(a).filter(function (x) { return x.pistes_txt !== a.pistes_txt; });
    var c = choices(a.nom, fieldOf(cand, "nom"));
    return mk("Quel aéroport possède ces pistes : " + a.pistes_txt + " ?", c, a, a.nom + " — " + a.pistes_txt + ".");
  };
  T.nomPistes = function (a) {
    var cand = others(a).filter(function (x) { return x.pistes_txt !== a.pistes_txt; });
    var c = choices(a.pistes_txt, fieldOf(cand, "pistes_txt"));
    return mk("Quelles sont les pistes de « " + a.nom + " » ?", c, a, a.nom + " — " + a.pistes_txt + ".");
  };

  // GÉOGRAPHIE
  T.nomRegion = function (a) {
    var c = choices(a.region, fieldOf(A, "region"));
    return mk("Dans quelle région se trouve « " + a.nom + " » ?", c, a, a.nom + " : " + a.dept + ", " + a.region + ".");
  };
  T.nomDept = function (a) {
    var c = choices(a.dept, fieldOf(A, "dept"));
    return mk("Dans quel département se trouve « " + a.nom + " » ?", c, a, a.nom + " : " + a.dept + ", " + a.region + ".");
  };
  T.villeNom = function (a) {
    var c = choices(a.nom, fieldOf(others(a), "nom"));
    return mk("Quel aéroport est situé à « " + a.ville + " » ?", c, a, a.ville + " → " + a.nom + ".");
  };

  // DÉCODAGE DES PISTES
  function allRunways() {
    var r = [];
    A.forEach(function (a) {
      a.pistes.forEach(function (p) {
        var m = p.match(/^(\d\d[LRC]?)\/(\d\d[LRC]?)/);
        if (m) r.push({ a: m[1], b: m[2], apt: a });
      });
    });
    return r;
  }
  var RW = allRunways();

  T.opposite = function () {
    var r = pick(RW);
    var flip = Math.random() < 0.5;
    var q = flip ? r.b : r.a, ans = flip ? r.a : r.b;
    var num = parseInt(ans, 10), suf = ans.replace(/\d+/, "");
    var cand = [];
    [num - 1, num + 1, num + 9, num - 9, num + 2, num - 2, num + 18].forEach(function (n) {
      if (n >= 1 && n <= 36 && n !== num) cand.push(("0" + n).slice(-2) + suf);
    });
    if (suf) cand.push(("0" + num).slice(-2) + (suf === "L" ? "R" : "L"));
    var c = choices(ans, cand);
    return mk("Quelle est la piste opposée de « " + q + " » ?", c, r.apt,
      "Règle des 18 : " + q + " et " + ans + " forment une même piste" + (suf ? " (les lettres s'inversent : L ↔ R)." : "."));
  };
  T.capPiste = function () {
    var r = pick(RW), flip = Math.random() < 0.5;
    var q = flip ? r.b : r.a;
    var deg = parseInt(q, 10) * 10;
    var cand = [];
    for (var d = 10; d <= 360; d += 10) cand.push(("00" + d).slice(-3) + "°");
    var near = [deg + 10, deg - 10, deg + 20, deg - 20, deg + 180].map(function (d) { d = ((d - 1 + 360) % 360) + 1; return ("00" + d).slice(-3) + "°"; });
    var c = choices(("00" + deg).slice(-3) + "°", near.concat(cand));
    return mk("Quel est le cap magnétique approximatif de la piste « " + q + " » ?", c, r.apt,
      "Numéro × 10 : " + q.replace(/[LRC]/, "") + " → " + deg + "°.");
  };
  T.lettres = function () {
    var par = RW.filter(function (r) { return /[LR]/.test(r.a); });
    var r = pick(par), l = r.a.slice(-1);
    var ans = l === "L" ? "Gauche (Left)" : "Droite (Right)";
    var c = choices(ans, ["Gauche (Left)", "Droite (Right)", "Centre", "Secondaire"]);
    return mk("Sur la piste « " + r.a + " », que signifie la lettre « " + l + " » ?", c, r.apt,
      "L, C, R = position relative des pistes parallèles (gauche, centre, droite).");
  };

  // CULTURE / GÉOMÉTRIE (questions fixes, toutes tirées de l'atlas)
  var GEO = [
    ["Quel aéroport possède quatre pistes parallèles ?", "Paris-Charles-de-Gaulle"],
    ["Quel aéroport a deux pistes qui se croisent (08/26 et 01/19) ?", "Lille-Lesquin"],
    ["Quel aéroport a deux pistes parallèles en bord de mer ?", "Nice Côte d'Azur"],
    ["Quel aéroport comporte une piste en herbe ?", "Carcassonne-Salvaza"],
    ["Quel aéroport franco-suisse a deux codes IATA ?", "EuroAirport Bâle-Mulhouse"],
    ["Quel aéroport porte le nom d'un empereur né dans la ville ?", "Ajaccio-Napoléon-Bonaparte"]
  ];
  T.geometrie = function () {
    var g = pick(GEO);
    var a = A.filter(function (x) { return x.nom === g[1]; })[0];
    var c = choices(g[1], fieldOf(A, "nom"));
    return mk(g[0], c, a, a.detail);
  };

  function mk(q, c, a, explain) {
    return { q: q, options: c.options, answer: c.answer, explain: explain, rang: a.rang, nom: a.nom };
  }

  var MODES = {
    codes: { c: ["#22d3ee", "#3b82f6"], label: "Codes IATA / OACI", icon: "✈", desc: "Associe aéroports et codes", gens: ["nomIata", "nomOaci", "iataNom", "oaciNom", "oaciIata"] },
    pistes: { c: ["#a78bfa", "#ec4899"], label: "Pistes", icon: "🛬", desc: "Retrouve les désignations de pistes", gens: ["pistesNom", "nomPistes"] },
    geo: { c: ["#34d399", "#06b6d4"], label: "Géographie", icon: "🗺", desc: "Région, département, ville", gens: ["nomRegion", "nomDept", "villeNom"] },
    decode: { c: ["#fbbf24", "#fb923c"], label: "Décoder une piste", icon: "🧭", desc: "Règle des 18, caps, L / R", gens: ["opposite", "capPiste", "lettres"] },
    culture: { c: ["#f472b6", "#8b5cf6"], label: "Repères visuels", icon: "👁", desc: "Géométrie et anecdotes", gens: ["geometrie"] },
    mix: { c: ["#60a5fa", "#a78bfa"], label: "Mix complet", icon: "🎲", desc: "Un peu de tout", gens: null }
  };

  function gensFor(mode) {
    if (mode === "mix") return Object.keys(T);
    return MODES[mode].gens;
  }

  /* Construit un quiz de n questions. missedPool = tableau de rangs (mode révision) */
  function build(mode, n, missedPool) {
    var out = [], seen = {}, guard = 0;
    var gens = gensFor(mode);
    var subjects = A;
    if (missedPool && missedPool.length) {
      subjects = A.filter(function (a) { return missedPool.indexOf(a.rang) !== -1; });
      gens = ["nomIata", "nomOaci", "iataNom", "oaciNom", "pistesNom", "nomPistes", "nomRegion", "villeNom"];
    }
    while (out.length < n && guard++ < 500) {
      var g = pick(gens), a = pick(subjects);
      var qn = (/^(opposite|capPiste|lettres|geometrie)$/.test(g)) ? T[g]() : T[g](a);
      if (seen[qn.q]) continue;
      seen[qn.q] = 1;
      out.push(qn);
    }
    return out;
  }

  window.Quiz = { MODES: MODES, build: build, shuffle: shuffle };
})();
