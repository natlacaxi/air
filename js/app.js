(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var A = window.AIRPORTS, Q = window.Quiz;
  var KEY = "talcoaeronautics.v1";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Stockage ---------- */
  function fresh() { return { best: {}, played: {}, missed: [], total: 0, good: 0 }; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { return fresh(); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var S = load();

  /* ---------- État ---------- */
  var len = 10, mode = null, revision = false, qs = [], idx = 0, score = 0, wrong = [], locked = false, streak = 0;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ---------- Effet d'onde sur les boutons ---------- */
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".btn");
    if (!b || reduce) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    var s = el("span", "ripple");
    s.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (e.clientX - r.left - d / 2) + "px;top:" + (e.clientY - r.top - d / 2) + "px";
    b.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  });

  /* ---------- Navigation ---------- */
  var views = ["home", "quiz", "result", "fiches", "stats"];
  function show(v) {
    views.forEach(function (n) { $("#view-" + n).hidden = n !== v; });
    var tab = v === "quiz" || v === "result" ? "home" : v;
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.view === tab); });
    $(".tabs").hidden = v === "quiz";
    window.scrollTo(0, 0);
    if (v === "stats") renderStats();
    if (v === "home") renderHome();
  }
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () { show(b.dataset.view); });
  });

  /* ---------- Accueil ---------- */
  function renderHome() {
    var seg = $("#lenSeg"); seg.innerHTML = "";
    [5, 10, 20].forEach(function (n) {
      var b = el("button", n === len ? "on" : "", String(n));
      b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", n === len);
      b.addEventListener("click", function () { len = n; renderHome(); });
      seg.appendChild(b);
    });
    var g = $("#modes"); g.innerHTML = "";
    Object.keys(Q.MODES).forEach(function (k, i) {
      var m = Q.MODES[k];
      var b = el("button", "mode"); b.type = "button";
      b.style.setProperty("--c1", m.c[0]); b.style.setProperty("--c2", m.c[1]); b.style.setProperty("--i", i);
      b.appendChild(el("span", "ic", m.icon)).setAttribute("aria-hidden", "true");
      b.appendChild(el("b", "", m.label)); b.appendChild(el("small", "", m.desc));
      b.appendChild(el("em", "", S.best[k] != null ? "Meilleur : " + S.best[k] + " %" : "Nouveau"));
      b.addEventListener("click", function () { start(k, false); });
      g.appendChild(b);
    });
    var r = $("#revBtn");
    if (S.missed.length) { r.hidden = false; r.textContent = "Réviser mes erreurs (" + S.missed.length + " aéroport" + (S.missed.length > 1 ? "s" : "") + ")"; }
    else r.hidden = true;
  }
  $("#revBtn").addEventListener("click", function () { start("mix", true); });
  $("#playBtn").addEventListener("click", function () { $("#modes").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); });

  /* ---------- Quiz ---------- */
  function start(k, rev) {
    mode = k; revision = rev; streak = 0;
    qs = Q.build(k, len, rev ? S.missed : null);
    idx = 0; score = 0; wrong = [];
    show("quiz"); render();
  }
  function render() {
    locked = false;
    var q = qs[idx];
    var t = $("#qText"); t.textContent = q.q; t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
    $("#qCount").textContent = (idx + 1) + " / " + qs.length;
    $("#barFill").style.width = ((idx + 1) / qs.length * 100) + "%";
    $(".bar").setAttribute("aria-valuenow", Math.round((idx + 1) / qs.length * 100));
    var sk = $("#streak");
    if (streak >= 2) { sk.hidden = false; sk.textContent = "🔥 " + streak + " d'affilée"; } else sk.hidden = true;
    var o = $("#opts"); o.innerHTML = "";
    q.options.forEach(function (txt, i) {
      var b = el("button", "opt"); b.type = "button"; b.style.setProperty("--i", i);
      b.appendChild(el("kbd", "", String(i + 1)));
      b.appendChild(el("span", "", txt));
      b.addEventListener("click", function () { answer(i); });
      o.appendChild(b);
    });
    $("#fb").hidden = true; $("#nextBtn").hidden = true;
    $("#nextBtn").textContent = idx === qs.length - 1 ? "Voir le résultat" : "Suivant";
  }
  function answer(i) {
    if (locked) return; locked = true;
    var q = qs[idx], ok = i === q.answer;
    document.querySelectorAll(".opt").forEach(function (b, j) {
      b.disabled = true;
      if (j === q.answer) b.classList.add("good");
      else if (j === i) b.classList.add("bad");
    });
    S.total++;
    if (ok) { S.good++; score++; streak++; buzz(15); } else { streak = 0; buzz([30, 40, 30]); }
    var pos = S.missed.indexOf(q.rang);
    if (ok) { if (revision && pos !== -1) S.missed.splice(pos, 1); }
    else { wrong.push(q); if (pos === -1) S.missed.push(q.rang); }
    save();
    var fb = $("#fb"); fb.hidden = false; fb.className = "fb " + (ok ? "ok" : "ko");
    fb.innerHTML = ""; fb.appendChild(el("b", "", ok ? "Bonne réponse ! " : "Raté. "));
    fb.appendChild(document.createTextNode(q.explain));
    $("#nextBtn").hidden = false; $("#nextBtn").focus({ preventScroll: true });
    $("#nextBtn").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }
  $("#nextBtn").addEventListener("click", function () { if (idx < qs.length - 1) { idx++; render(); } else finish(); });
  $("#quitBtn").addEventListener("click", function () { show("home"); });
  document.addEventListener("keydown", function (e) {
    if ($("#view-quiz").hidden) return;
    if (e.key >= "1" && e.key <= "4") answer(+e.key - 1);
    else if (e.key === "Enter" && !$("#nextBtn").hidden && document.activeElement !== $("#nextBtn")) { e.preventDefault(); $("#nextBtn").click(); }
  });

  function finish() {
    var pct = Math.round(score / qs.length * 100);
    var key = revision ? "revision" : mode;
    S.played[key] = (S.played[key] || 0) + 1;
    if (!revision && (S.best[mode] == null || pct > S.best[mode])) S.best[mode] = pct;
    save();
    $("#scoreMsg").textContent = pct === 100 ? "Sans faute, bravo ! 🏆" : pct >= 80 ? "Très bien joué 🎉" : pct >= 50 ? "Pas mal, continue 💪" : "Courage, ça vient avec la pratique ✈";
    var r = $("#review"); r.innerHTML = "";
    if (wrong.length) {
      r.appendChild(el("h3", "", "À revoir"));
      wrong.forEach(function (q, i) {
        var d = el("div", "rv"); d.style.setProperty("--i", i);
        d.appendChild(el("b", "", q.q)); d.appendChild(el("p", "", q.explain)); r.appendChild(d);
      });
    }
    show("result");
    // anneau + compteur animés
    var fg = $("#ringFg"), C = 327;
    fg.style.strokeDashoffset = C;
    $("#scoreNum").textContent = "0 / " + qs.length; $("#scorePct").textContent = "0 %";
    requestAnimationFrame(function () { requestAnimationFrame(function () { fg.style.strokeDashoffset = C * (1 - pct / 100); }); });
    var t0 = null, dur = reduce ? 1 : 1100;
    (function tick(ts) {
      if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      $("#scoreNum").textContent = Math.round(score * e) + " / " + qs.length;
      $("#scorePct").textContent = Math.round(pct * e) + " %";
      if (k < 1) requestAnimationFrame(tick);
    })(performance.now());
    if (pct >= 80 && !reduce) confetti();
  }
  $("#againBtn").addEventListener("click", function () { start(mode, revision); });
  $("#homeBtn").addEventListener("click", function () { show("home"); });

  /* ---------- Confettis ---------- */
  function confetti() {
    var c = $("#confetti"), x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight;
    var cols = ["#22d3ee", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#60a5fa"], P = [];
    for (var i = 0; i < 130; i++) P.push({ x: W / 2 + (Math.random() - .5) * 120, y: H * .38, vx: (Math.random() - .5) * 13, vy: -Math.random() * 14 - 4,
      s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length] });
    var f = 0;
    (function step() {
      x.clearRect(0, 0, W, H); f++;
      P.forEach(function (p) {
        p.vy += .38; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .99;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - f / 140);
        x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
      });
      if (f < 140) requestAnimationFrame(step); else x.clearRect(0, 0, W, H);
    })();
  }

  /* ---------- Schéma des pistes (SVG) ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function runwaySvg(a) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("class", "rwy"); s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Schéma des pistes de " + a.nom);
    function add(p, t, at) { var n = document.createElementNS(NS, t); for (var k in at) n.setAttribute(k, at[k]); p.appendChild(n); return n; }
    add(s, "circle", { cx: 60, cy: 60, r: 57, class: "disk" });
    add(s, "circle", { cx: 60, cy: 60, r: 46, class: "ring2" });
    a.axes.forEach(function (ax, i) {
      var g = add(s, "g", { class: "axis" });
      g.setAttribute("transform", "rotate(" + ax[0] + " 60 60)");
      g.style.animationDelay = (i * 80) + "ms";
      var off = ax[1] * 9;
      add(g, "rect", { x: 60 + off - 2.6, y: 14, width: 5.2, height: 92, rx: 1.6, class: "strip" });
      add(g, "line", { x1: 60 + off, y1: 18, x2: 60 + off, y2: 102, class: "dash" });
    });
    var n = add(s, "text", { x: 60, y: 11, class: "nn" }); n.textContent = "N";
    return s;
  }

  /* ---------- Fiches ---------- */
  function norm(t) { return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function renderList(f) {
    var l = $("#list"); l.innerHTML = "";
    var t = norm(f || ""), n = 0;
    A.filter(function (a) { return !t || norm([a.nom, a.iata, a.oaci, a.ville, a.dept, a.region, a.pistes_txt].join(" ")).indexOf(t) !== -1; })
    .forEach(function (a) {
      var d = el("details", "fiche"); d.style.setProperty("--rc", a.color); d.style.setProperty("--i", Math.min(n++, 12));
      var s = el("summary");
      s.appendChild(el("span", "n", String(a.rang)));
      var tt = el("span", "t"); tt.appendChild(el("b", "", a.nom)); tt.appendChild(el("small", "", a.ville)); s.appendChild(tt);
      s.appendChild(el("span", "codes", a.iata + " · " + a.oaci));
      d.appendChild(s);
      var body = el("div", "fbody"), left = el("div");
      left.appendChild(el("span", "chip", a.region));
      var dl = el("dl");
      [["IATA", a.iata], ["OACI", a.oaci], ["Département", a.dept], ["Pistes", a.pistes_txt],
       ["Axes", a.axes.map(function (x) { return ("00" + x[0]).slice(-3) + "°"; }).filter(function (v, i, r) { return r.indexOf(v) === i; }).join(" / ")]]
      .forEach(function (r) { dl.appendChild(el("dt", "", r[0])); dl.appendChild(el("dd", "", r[1])); });
      left.appendChild(dl); left.appendChild(el("p", "note", a.detail));
      var lk = el("a", "sat", "🛰 Vue satellite"); lk.href = a.sat; lk.target = "_blank"; lk.rel = "noopener"; left.appendChild(lk);
      body.appendChild(left);
      var holder = el("div"); body.appendChild(holder); d.appendChild(body);
      d.addEventListener("toggle", function () { if (d.open && !holder.firstChild) holder.appendChild(runwaySvg(a)); });
      l.appendChild(d);
    });
    if (!l.children.length) l.appendChild(el("p", "empty", "Aucun résultat."));
  }
  $("#search").addEventListener("input", function (e) { renderList(e.target.value); });

  /* ---------- Stats ---------- */
  function renderStats() {
    var st = $("#stats"); st.innerHTML = "";
    var rate = S.total ? Math.round(S.good / S.total * 100) : 0;
    var top = el("div", "kpis");
    [[S.total, "Réponses"], [rate + " %", "Réussite"], [S.missed.length, "À revoir"]].forEach(function (k, i) {
      var d = el("div", "kpi"); d.style.setProperty("--i", i); d.appendChild(el("b", "", String(k[0]))); d.appendChild(el("small", "", k[1])); top.appendChild(d);
    });
    st.appendChild(top);
    var fills = [];
    Object.keys(Q.MODES).forEach(function (k) {
      var m = Q.MODES[k], v = S.best[k] || 0;
      var r = el("div", "srow"); r.style.setProperty("--c1", m.c[0]); r.style.setProperty("--c2", m.c[1]);
      r.appendChild(el("span", "", m.label));
      var bar = el("div", "bar"), i = el("i"); bar.appendChild(i); r.appendChild(bar);
      r.appendChild(el("em", "", S.best[k] != null ? v + " %" : "–")); st.appendChild(r); fills.push([i, v]);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { fills.forEach(function (f) { f[0].style.width = f[1] + "%"; }); }); });
    if (S.missed.length) {
      st.appendChild(el("h3", "", "Aéroports à revoir"));
      st.appendChild(el("p", "note", S.missed.map(function (r) { return A.filter(function (a) { return a.rang === r; })[0].nom; }).join(", ")));
    }
  }
  $("#resetBtn").addEventListener("click", function () {
    if (confirm("Effacer toute la progression ?")) { S = fresh(); save(); renderStats(); }
  });

  /* ---------- Installation PWA ---------- */
  var deferred = null;
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  function refreshInstall() {
    var hide = standalone;
    $("#installBtn").hidden = hide; $("#installHero").hidden = hide;
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; refreshInstall(); });
  window.addEventListener("appinstalled", function () { standalone = true; deferred = null; refreshInstall(); toast("TalcoAeronautics est installée 🎉"); });
  function installHow() {
    var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios) return "Sur iPhone / iPad (Safari) : appuie sur le bouton Partager (le carré avec une flèche), puis sur « Sur l'écran d'accueil ».";
    if (/android/i.test(ua)) return "Sur Android : ouvre le menu ⋮ du navigateur, puis « Installer l'application » (ou « Ajouter à l'écran d'accueil »).";
    return "Sur ordinateur (Chrome / Edge) : clique sur l'icône d'installation à droite de la barre d'adresse, ou ouvre le menu puis « Installer TalcoAeronautics ».";
  }
  function doInstall() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; });
    } else {
      $("#installHow").textContent = installHow();
      var dlg = $("#installDlg");
      if (dlg.showModal) dlg.showModal(); else alert(installHow());
    }
  }
  $("#installBtn").addEventListener("click", doInstall);
  $("#installHero").addEventListener("click", doInstall);
  refreshInstall();

  function toast(t) { var e = $("#offline"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3200); }
  window.addEventListener("offline", function () { toast("Hors-ligne : TalcoAeronautics continue de fonctionner."); });
  window.addEventListener("online", function () { toast("De retour en ligne."); });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  renderList(""); show("home");
})();
