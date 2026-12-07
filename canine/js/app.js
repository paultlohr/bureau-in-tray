/* The shell: In Tray, closing memo, the bottom bar, DD-1, stamps, the
   message strip, screen changes (a short cross-fade) and start-up.
   The three puzzles live in puzzle-walk.js (The Walk, mounted as
   B.screens.walk), puzzle-misfiled.js and puzzle-memo.js.

   Layout rules that stop the screen from jumping:
   - the band at the top and the bar at the bottom are sticky and never
     change height; the bar is always one row;
   - a screen change fades the old paper out and the new one in, and the
     scroll goes back to the top only while nothing is visible;
   - inside a puzzle a tap changes only what was tapped (no re-render);
   - every message has one fixed-height place on the screen (the strip),
     so a message never moves or covers anything. */
(function () {
  "use strict";
  var C = window.BUREAU_CONTENT, E = window.BureauEngine, A = window.BureauArt, S = window.BureauStore, SND = window.BureauSound;
  var WG = window.WalkGame, WC = WG.C, SH = WC.shell, WORDER = window.WALK_ORDER;
  var ORDER = ["walk", "misfiled", "memo"];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var appEl = $("#app"), topEl = $("#top"), screenEl = $("#screen"), barEl = $("#bar"), liveEl = $("#live");
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var B = window.Bureau = {
    C: C, E: E, A: A, S: S, SND: SND, ORDER: ORDER, reduced: reduced, screens: {},
    state: { batch: null, filed: {}, closingSeen: false, hist: [], puzzle: {} }
  };

  /* ---------------- small helpers ---------------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function segHtml(segs) { return segs.map(function (s) { return s.slot ? '<mark class="pk' + (s.t.length <= 20 ? " nw" : "") + '" data-slot="' + s.slot + '">' + esc(s.t) + "</mark>" : esc(s.t); }).join(""); }
  function fmt(t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  B.esc = esc; B.segHtml = segHtml; B.fmt = fmt;

  // Tap protection (review 7: the old 350 ms lock dropped deliberate early taps).
  // A tap is ignored only if
  //  - its press started on the PREVIOUS screen (the same finger, still going
  //    down when the screen changed), or
  //  - it comes within 120 ms of a screen change, faster than anyone can
  //    see the new screen and aim (this catches a shaky double tap), or
  //  - a puzzle asked for a short pause (B.lock, e.g. while a stamp lands).
  // A keyboard press has no finger and is never ignored for the first rule.
  var SCREEN_GUARD = 120;
  var lockUntil = 0, shownAt = -1, lastDown = -1;
  var now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };
  document.addEventListener("pointerdown", function () { lastDown = now(); }, true);
  function guard(fn) {
    return function (ev) {
      var t = now();
      var sameSequence = ev && ev.detail > 0 && lastDown >= 0 && lastDown < shownAt;
      if (t < lockUntil || sameSequence) { if (ev) ev.preventDefault(); B.dropped = (B.dropped || 0) + 1; return; }
      return fn.call(this, ev);
    };
  }
  B.guard = guard;
  B.lock = function (ms) { lockUntil = Math.max(lockUntil, now() + (ms || SCREEN_GUARD)); };

  // The top strip: seal, title, a small typed line (or, on short screens during the
  // walk, the leash count), and on the right either a typed word or one small button.
  function inter(svg) { return String(svg).replace(/Inter, Arial, sans-serif/g, "Libre Franklin, Arial, sans-serif"); }
  B.inter = inter;
  function setBand(l, r, btn) {
    var L = $("#bandL"), R = $("#bandR");
    L.innerHTML = '<span class="sealdisc">' + inter(A.seal(28)) + '</span><span class="bt">' + esc(l || SH.band.tray) + "</span>" +
      (r ? "<small>" + esc(r) + "</small>" : "") + '<span class="stripleash" id="bandLeash"></span>';
    R.innerHTML = "";
    if (btn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "textbtn"; b.id = btn.id || "bandBtn"; b.textContent = btn.label;
      b.addEventListener("click", guard(function (ev) { SND.tick(); btn.act(b, ev); }));
      R.appendChild(b);
    }
  }
  B.setBand = setBand;
  // band words per screen from the shell block
  B.band = function (key, btn) { setBand(SH.band[key], SH.bandSub[key], btn); };

  /* ---------------- the bar: always one row, always the same height ----------------
     spec: [{label, act, cls, disabled, id, href}] ; an item with href is a plain
     link that opens in a new tab (used only for Post to Facebook). */
  function setBar(spec) {
    barEl.innerHTML = "";
    barEl.hidden = false;
    // optional b.w: a wider column for a longer label (default 1)
    barEl.style.gridTemplateColumns = (spec && spec.length ? spec : [{}]).map(function (b) { return "minmax(0, " + (b.w || 1) + "fr)"; }).join(" ");
    (spec || []).forEach(function (b) {
      var el;
      if (b.href) {
        el = document.createElement("a"); el.href = b.href; el.target = "_blank"; el.rel = "noopener";
      } else { el = document.createElement("button"); el.type = "button"; }
      el.className = "tbtn " + (b.cls || ""); el.textContent = b.label;
      if (b.id) el.id = b.id;
      if (b.disabled) el.disabled = true;
      if (b.act) el.addEventListener("click", guard(function (ev) { SND.tick(); b.act(el, ev); }));
      barEl.appendChild(el);
    });
  }
  B.setBar = setBar;

  /* ---------------- screen changes ---------------- */
  var leaveHooks = [];
  B.onLeave = function (fn) { leaveHooks.push(fn); };
  function runLeave() { var h = leaveHooks; leaveHooks = []; h.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }

  // A still copy of the old paper, fixed where it was, fading out on top
  // while the new paper is put in place underneath and the scroll resets.
  function ghost() {
    var old = document.querySelectorAll(".screenghost"); Array.prototype.forEach.call(old, function (g) { g.remove(); });
    var topB = topEl.getBoundingClientRect().bottom, barT = barEl.hidden ? window.innerHeight : barEl.getBoundingClientRect().top;
    var ar = appEl.getBoundingClientRect(), sr = screenEl.getBoundingClientRect();
    var g = document.createElement("div"); g.className = "screenghost"; g.setAttribute("aria-hidden", "true");
    g.style.top = topB + "px"; g.style.height = Math.max(0, barT - topB) + "px"; g.style.left = ar.left + "px"; g.style.width = ar.width + "px";
    var inner = screenEl.cloneNode(true);
    inner.removeAttribute("id"); inner.removeAttribute("tabindex"); inner.className = "screen";
    // the fading copy keeps its own paper colour (the new screen may use another)
    try { inner.style.backgroundColor = getComputedStyle(screenEl).backgroundColor; inner.style.boxShadow = getComputedStyle(screenEl).boxShadow; } catch (e) { /* ignore */ }
    Array.prototype.forEach.call(inner.querySelectorAll("*"), function (el) {
      if (!(el instanceof SVGElement)) el.removeAttribute("id");
      Array.prototype.slice.call(el.attributes).forEach(function (a) { if (/^data-/.test(a.name)) el.removeAttribute(a.name); });
    });
    inner.style.position = "absolute"; inner.style.left = "0"; inner.style.right = "0"; inner.style.top = (sr.top - topB) + "px";
    g.appendChild(inner); document.body.appendChild(g);
    void g.offsetWidth; g.style.opacity = "0";
    setTimeout(function () { g.remove(); }, 220);
  }

  var swapTimer = null;
  function show(html, opts) {
    opts = opts || {};
    runLeave(); clearTimeout(msgTimer);
    var animate = !reduced && !opts.instant && screenEl.childElementCount > 0;
    if (animate) { try { ghost(); } catch (e) { animate = false; } }
    clearTimeout(swapTimer);
    screenEl.classList.remove("entering");
    if (animate) screenEl.classList.add("enter");
    screenEl.innerHTML = html + '<p class="sat">' + esc(C.book.satire) + "</p>";
    window.scrollTo(0, 0);
    shownAt = now(); lockUntil = 0;
    B.lock(opts.lock || SCREEN_GUARD);
    try { screenEl.focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
    document.body.setAttribute("data-screen", opts.name || "");
    document.body.setAttribute("data-paper", opts.paper || "white");
    placeSat(); setTimeout(placeSat, 300);
    try { document.fonts.ready.then(placeSat); } catch (e) { /* old browsers */ }
    if (animate) swapTimer = setTimeout(function () {
      screenEl.classList.add("entering"); screenEl.classList.remove("enter");
      swapTimer = setTimeout(function () { screenEl.classList.remove("entering"); }, 220);
    }, 110);
  }
  B.show = show;
  // The satire line is either fully visible or fully below the bar when the page is at
  // the top, never sliced by it; when scrolled to the end it always clears the bar.
  function placeSat() {
    var sat = screenEl.querySelector(".sat"); if (!sat) return;
    sat.style.marginTop = "";
    var r = sat.getBoundingClientRect(), top = r.top + window.scrollY, bot = r.bottom + window.scrollY;
    var barH = barEl.hidden ? 0 : barEl.getBoundingClientRect().height, fold = window.innerHeight - barH;
    if (top < fold && bot > fold) sat.style.marginTop = (parseFloat(getComputedStyle(sat).marginTop) + (fold - top) + 6) + "px";
  }
  B.placeSat = placeSat;
  B.on = function (sel, fn, root) { Array.prototype.forEach.call((root || screenEl).querySelectorAll(sel), function (el) { el.addEventListener("click", guard(function (ev) { SND.tick(); fn.call(el, ev, el); })); }); };

  // Scroll an element into the visible part of the page (between band and bar).
  B.reveal = function (el, where) {
    if (!el) return;
    var r = el.getBoundingClientRect(), top = topEl.getBoundingClientRect().bottom, bot = barEl.hidden ? window.innerHeight : barEl.getBoundingClientRect().top;
    var target;
    if (where === "top") target = window.scrollY + r.top - top - 10;
    else target = window.scrollY + r.top - top - Math.max(10, ((bot - top) - r.height) / 2);
    if (where === "ifneeded" && r.top >= top && r.bottom <= bot) return;
    window.scrollTo({ top: Math.max(0, target), behavior: reduced ? "auto" : "smooth" });
  };

  function announce(t) { liveEl.textContent = ""; setTimeout(function () { liveEl.textContent = t; }, 30); }
  B.announce = announce;

  /* ---------------- the message strip: one fixed place per screen ---------------- */
  var msgTimer = null;
  B.say = function (t, kind, title, stay) {
    var m = document.getElementById("msg"); if (!m) { announce(t); return; }
    var txt = m.querySelector(".mtxt");
    txt.innerHTML = (title ? "<b>" + esc(title) + "</b> " : "") + esc(t);
    m.className = "msg" + (kind ? " " + kind : "") + (m.classList.contains("cabmsg") ? " cabmsg" : "");
    announce((title ? title + ". " : "") + t);
    clearTimeout(msgTimer);
    if (!stay) msgTimer = setTimeout(function () { B.sayDefault(); }, 6000);
  };
  B.sayDefault = function () {
    var m = document.getElementById("msg"); if (!m) return;
    var d = m.getAttribute("data-default") || "";
    m.querySelector(".mtxt").textContent = d; m.className = "msg" + (m.classList.contains("cabmsg") ? " cabmsg" : "");
  };
  B.msgHtml = function (def, extraCls) {
    return '<div class="msg' + (extraCls ? " " + extraCls : "") + '" id="msg" data-default="' + esc(def) + '"><span class="mtxt">' + esc(def) + "</span></div>";
  };

  // Hint needs two taps, so a stray tap never spoils anything.
  B.armHint = function (btn, fn) {
    if (btn.classList.contains("armed")) { btn.classList.remove("armed"); btn.textContent = C.ui.hint; fn(); return; }
    btn.classList.add("armed"); btn.textContent = C.ui.hintAgain;
    setTimeout(function () { if (btn.isConnected) { btn.classList.remove("armed"); btn.textContent = C.ui.hint; } }, 4000);
  };

  B.stampHtml = function (word, slam, rot, extra) {
    return '<div class="stampwrap"' + (extra || "") + '><div class="stamp' + (slam && !reduced ? " slam" : "") + '" style="--rot:' + (rot || -5) + 'deg">' + inter(A.stamp(word, { seed: (B.state.batch ? B.state.batch.seed : 7) % 97 })) + "</div></div>";
  };

  /* ---------------- the Unit (painted cut-outs, one fixed box per screen) ----------------
     Game one's DD-1 slot, now the dog. Each screen has its own pose(s); the seed
     picks one. The box size is fixed per screen so the picture can never move
     anything. Tapping it shows one of the content's dd1 lines beside it. */
  var POSES = { tray: ["sit"], misfiled: ["curl"], memo: ["chew", "sitfront"], closing: ["roll"], reveal: ["bow2"] };
  var ddCount = 0;
  B.dd1Html = function (key) {
    var list = POSES[key] || ["sit"], seed = B.state.batch ? B.state.batch.seed : 0;
    var pose = list[seed % list.length];
    return '<button type="button" class="dd1 dd1-' + key + '" data-dd1="' + key + '" data-pose="' + pose + '" aria-label="' + esc(C.ui.dd1Name) + '">' +
      '<img src="assets/chars/unit_' + pose + '.webp" alt="" draggable="false"><span class="dd1cap" aria-hidden="true"></span></button>';
  };
  B.wireDD1 = function () {
    B.on("[data-dd1]", function () {
      var btn = this, img = btn.querySelector("img"), cap = btn.querySelector(".dd1cap"), base = btn.getAttribute("data-pose");
      var lines = C.dd1, k = ((B.state.batch ? B.state.batch.seed : 0) + ddCount++) % lines.length;
      img.src = "assets/chars/unit_" + (ddCount % 2 ? "look" : "bow2") + ".webp";
      cap.textContent = lines[k]; btn.classList.add("talking"); announce(lines[k]);
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { if (!btn.isConnected) return; img.src = "assets/chars/unit_" + base + ".webp"; btn.classList.remove("talking"); cap.textContent = ""; }, 3600);
    });
  };

  /* ---------------- batches ---------------- */
  function saveBatch() {
    var st = B.state;
    S.set("batch", { seed: st.batch.seed, memoIndex: st.batch.memoIndex, walk: st.batch.walk, filed: st.filed, closingSeen: st.closingSeen, walkPath: st.walkPath || null, t: Date.now() });
  }
  B.saveBatch = saveBatch;
  function stamp(b) {
    document.body.setAttribute("data-seed", b.seed);
    document.body.setAttribute("data-memo", C.memo.memos[b.memoIndex].id);
    document.body.setAttribute("data-walk", String(b.walk));
    document.body.setAttribute("data-drawers", b.misfiled.drawers.join(","));
  }
  B.markBatch = stamp;
  // The walk's layout: the first walk of a visit is one of the easiest five; each
  // later batch takes the next harder one after the last walk played.
  function walkFor(b, hist) {
    var O = WORDER.order, last = null;
    for (var i = hist.length - 1; i >= 0; i--) if (hist[i] && typeof hist[i].walk === "number" && hist[i].walk >= 0) { last = hist[i].walk; break; }
    if (last == null || O.indexOf(last) < 0) return O[b.seed % WORDER.firstPool];
    return O[(O.indexOf(last) + 1) % O.length];
  }
  function startBatch(b, pushHist, forcedWalk) {
    var st = B.state;
    b.walk = forcedWalk != null ? forcedWalk : walkFor(b, st.hist);
    st.batch = b; st.filed = {}; st.closingSeen = false; st.puzzle = {}; st.walkPath = null;
    if (pushHist) { st.hist.push(E.summary(b)); st.hist = st.hist.slice(-3); S.set("history", st.hist); }
    stamp(b); saveBatch();
  }
  B.newBatch = function () {
    var b = E.freshBatch(C, E.clockSeed(), B.state.hist);
    startBatch(b, true);
    showTray();
  };
  B.markFiled = function (key) {
    B.state.filed[key] = true; saveBatch(); SND.thunk();
  };
  B.allFiled = function () { return ORDER.every(function (k) { return B.state.filed[k]; }); };
  B.next = function () {
    for (var i = 0; i < ORDER.length; i++) if (!B.state.filed[ORDER[i]]) return B.screens[ORDER[i]]();
    showTray();
  };
  B.trayButton = { label: C.ui.inTray, id: "trayBtn", act: function () { showTray(); } };

  // A different memo from the one given (used by "Draft another memo" and by
  // "Draft your own" on a shared link, so the surprise is never spoiled).
  B.otherMemo = function (notIndex) {
    var n = C.memo.memos.length, seed = B.state.batch ? B.state.batch.seed : 0, recent = B.state.hist.map(function (h) { return h.memoIndex; });
    var cands = []; for (var i = 0; i < n; i++) if (i !== notIndex) cands.push(i);
    var fresh = cands.filter(function (i) { return recent.indexOf(i) < 0; });
    var pool = fresh.length ? fresh : cands;
    return pool[seed % pool.length];
  };

  /* ---------------- IN TRAY ---------------- */
  function bookLink(cls) { return '<a class="booklink' + (cls ? " " + cls : "") + '" href="' + esc(C.book.storeUrl) + '" target="_blank" rel="noopener">' + esc(C.ui.fieldManual) + "</a>"; }
  B.bookLink = bookLink;
  // The start screen: the manila case file holding three coloured copies (white,
  // canary, pink). A filed copy gets the rough FILED stamp in the same space as OPEN.
  function showTray() {
    var st = B.state, b = st.batch, T = C.tray;
    if (B.allFiled() && !st.closingSeen) { st.closingSeen = true; saveBatch(); return showClosing(); }
    B.band("tray");
    var rows = ORDER.map(function (k, i) {
      var r = (T.rows && T.rows[k]) || SH.rows[k], f = !!st.filed[k], cno = (T.rowNo && T.rowNo[k]) || SH.copy[k];
      var openW = String(T.open || SH.open).toUpperCase(), filedW = String(T.filed || SH.filed).toUpperCase();
      return '<button type="button" class="copyrow copy-' + k + (f ? " filed" : "") + '" data-go="' + k + '" aria-label="' + esc((i + 1) + ". " + r.title + ". " + (f ? filedW : openW)) + '">' +
        '<span class="num" aria-hidden="true">' + (i + 1) + '</span><span class="cno">' + esc(cno) + '</span><span class="t">' + esc(r.title) + '</span><span class="l">' + esc(r.line) + "</span>" +
        (f ? '<span class="rowstamp" aria-hidden="true">' + inter(A.stamp(filedW, { fs: 46, seed: i + 3 })) + "</span>" : '<span class="rowopen" aria-hidden="true">' + esc(openW) + "</span>") +
        (k === "memo" ? '<span class="bites" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' : "") + "</button>";
    }).join("");
    var all = B.allFiled() ? '<div class="allfiled" id="allfiled"><p>' + esc(T.allFiledLine) + '</p><button type="button" class="btn ghost" data-act="closing">' + esc(T.readClosing) + '</button><p class="nextnote">' + esc(T.newBatchNote) + "</p></div>" : "";
    var html =
      '<div class="casefile"><div class="ftab">' + esc(SH.caseTab) + '</div><div class="fbody">' +
      '<div class="titlecard"><p class="kicker">' + esc(T.kicker || SH.kicker) + "</p><h1>" + esc(T.title || SH.title) + '</h1><p class="sub">' + esc(T.subtitle || SH.subtitle) + "</p>" + B.dd1Html("tray") + "</div>" +
      '<p class="welcome">' + esc((T.welcomeByCount && T.welcomeByCount[ORDER.filter(function (k) { return st.filed[k]; }).length]) || T.welcome || SH.welcome) + "</p>" +
      '<div class="rows">' + rows + "</div>" + all +
      '<div class="trayfoot">' +
      '<div class="promo"><img class="promodog" src="assets/chars/unit_chew.webp" width="92" height="51" alt=""><p>' + esc(C.book.promo || SH.footer) + "<br>" + bookLink() + "</p></div>" +
      '<p class="addr">' + esc(C.book.webAddress).replace(/\//g, "/<wbr>") + "</p>" +
      '<div class="footrow"><button type="button" class="switch" role="switch" aria-checked="' + SND.get() + '" data-act="sound"><span class="knob" aria-hidden="true"></span><span class="sl">' + esc(SND.get() ? T.soundOn : T.soundOff) + "</span></button>" +
      '<span class="batchno">' + esc(T.batchLabel + " " + b.seed) + "</span></div></div></div></div>";
    show(html, { name: "tray", paper: "desk" });
    var firstOpen = ORDER.filter(function (k) { return !st.filed[k]; })[0];
    if (firstOpen) setBar([{ label: Object.keys(st.filed).length ? C.ui.next : T.startTop, cls: "primary", id: "goBtn", act: function () { B.screens[firstOpen](); } }]);
    else setBar([{ label: T.newBatch, cls: "primary", id: "newBatchBtn", act: function () { B.newBatch(); } }]);
    B.on("[data-go]", function () { B.screens[this.getAttribute("data-go")](); });
    B.on('[data-act="closing"]', function () { showClosing(); });
    B.on('[data-act="sound"]', function () {
      SND.set(!SND.get()); S.set("sound", SND.get());
      this.setAttribute("aria-checked", SND.get()); this.querySelector(".sl").textContent = SND.get() ? T.soundOn : T.soundOff; SND.tick();
    });
    B.wireDD1();
  }
  B.screens.tray = showTray;

  /* ---------------- closing memo (Agent Hollis) ---------------- */
  function showClosing() {
    var K = C.closing, paras = K.memos[B.state.batch.closingIndex % K.memos.length];
    B.band("closing");
    var html = '<div class="closing"><div class="shead"><p class="kicker">' + esc(K.kicker) + "</p>" + B.dd1Html("closing") + "</div>" +
      '<div class="memo"><div class="hdr">' + esc(K.to) + "<br>" + esc(K.from) + "<br>" + esc(K.re) + "</div>" +
      paras.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '<div class="signrow"><div><div class="sig">' + esc(K.sign) + '</div><div class="sigt">' + esc(K.signTitle) + "</div>" + B.stampHtml(K.stamp, true, -4) + "</div>" +
      '<div class="hollis"><img src="assets/chars/unit_sitfront.webp" width="120" height="145" alt=""></div></div></div>' +
      '<p class="nextnote closingnext">' + esc(C.tray.newBatchNote) + "</p></div>";
    show(html, { name: "closing", paper: "white" });
    setBar([B.trayButton, { label: C.tray.newBatch, cls: "primary", id: "newBatchBtn", act: function () { B.newBatch(); } }]);
    B.wireDD1();
    SND.thunk();
  }
  B.screens.closing = showClosing;

  /* ---------------- puzzle one: The Walk (js/puzzle-walk.js) ----------------
     The walk draws its own board, note strip and route list; the shell gives it
     the paper, the top strip (Start over on the right), and the bar. Its timers
     and listeners are cleared when the screen changes. */
  function showWalk() {
    var b = B.state.batch;
    B.band("walk", { label: WC.buttons.startOver, id: "startOver", act: function () { WG.askStartOver(); } });
    show('<div class="walksheet">' + WG.markup() + "</div>", { name: "walk", paper: "white" });
    walkBar(false);
    var wp = B.state.walkPath;
    WG.mount({ seed: b.seed, layout: b.walk, stripLeash: $("#bandLeash"), resume: !B.state.filed.walk && wp && wp.layout === b.walk ? wp : null,
      onPath: function (w) { var old = B.state.walkPath; B.state.walkPath = w.path && w.path.length > 1 ? w : null; if (JSON.stringify(old) !== JSON.stringify(B.state.walkPath)) saveBatch(); },
      onSolved: function () {
      if (!B.state.filed.walk) B.markFiled("walk");
      walkBar(true);
    } });
    B.onLeave(WG.unmount);
  }
  function walkBar(solved) {
    if (solved) setBar([B.trayButton, { label: WC.buttons.again, id: "againBtn", act: function () { WG.again(); walkBar(false); } },
      { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", id: "nextBtn", act: function () { B.next(); } }]);
    else setBar([B.trayButton, { label: WC.buttons.hint, id: "hintBtn", act: function () { WG.hint(); } },
      { label: WC.buttons.back, cls: "primary", w: 1.6, id: "backBtn", act: function () { WG.stepBack(); } }]);
  }
  B.screens.walk = showWalk;

  /* ---------------- start-up ---------------- */
  function syncTop() { try { document.documentElement.style.setProperty("--toph", Math.round(topEl.getBoundingClientRect().height) + "px"); } catch (e) { /* ignore */ } }
  function boot() {
    var st = B.state;
    syncTop(); window.addEventListener("resize", function () { syncTop(); placeSat(); });
    SND.set(!!S.get("sound"));
    st.hist = (S.get("history") || []).filter(function (h) { return h && typeof h.memoIndex === "number"; }).slice(-3);
    var q = {};
    try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) { q = {}; }
    var seedParam = /^\d{1,5}$/.test(q.seed || "") ? parseInt(q.seed, 10) % E.SEED_SPACE : null;

    var walkParam = /^\d{1,2}$/.test(q.walk || "") ? parseInt(q.walk, 10) % 40 : null;
    if (seedParam != null) {
      // Testing aid: ?seed=N reproduces a play exactly (walk from the easy pool, or ?walk=N). History is not used.
      st.hist = [];
      startBatch(E.makeBatch(C, seedParam), true, walkParam != null ? walkParam : WORDER.order[seedParam % WORDER.firstPool]);
    } else {
      var saved = S.get("batch");
      // A batch from the last 6 hours comes back as it was, FILED stamps included (all three
      // filed too: the start screen then offers a new batch). Older or missing: a new batch.
      var fresh = !saved || typeof saved.seed !== "number" || Date.now() - (saved.t || 0) > 6 * 3600 * 1000;
      if (!fresh) {
        var b = E.makeBatch(C, saved.seed % E.SEED_SPACE);
        if (typeof saved.memoIndex === "number" && saved.memoIndex < C.memo.memos.length) b.memoIndex = saved.memoIndex;
        b.walk = typeof saved.walk === "number" && saved.walk >= 0 && saved.walk < 40 ? saved.walk : walkFor(b, st.hist);
        st.batch = b; st.filed = saved.filed || {}; st.closingSeen = !!saved.closingSeen; stamp(b);
        // a walk part-way done comes back where it was (checked square by square when it is replayed)
        var wp = saved.walkPath;
        st.walkPath = wp && typeof wp.layout === "number" && Array.isArray(wp.path) && wp.path.length < 60 && wp.path.every(function (c) { return typeof c === "number"; }) ? wp : null;
      } else {
        startBatch(E.freshBatch(C, E.clockSeed(), st.hist), true);
      }
    }
    // A shared link opens on the sender's memo.
    var shared = E.decodeShare(location.hash, C.memo);
    if (shared) return B.screens.shared(shared);
    if (location.hash && location.hash.length > 1) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* file:// */ } }
    showTray();
  }
  B.boot = boot;
  window.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 0); });
  window.addEventListener("hashchange", function () { var s = E.decodeShare(location.hash, C.memo); if (s) B.screens.shared(s); });
})();
