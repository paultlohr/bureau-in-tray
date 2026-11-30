/* The shell: In Tray, closing memo, the bottom bar, DD-1, stamps, the
   message strip, screen changes (a short cross-fade) and start-up.
   The three puzzles live in puzzle-fieldcopy.js, puzzle-misfiled.js and
   puzzle-memo.js.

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
  var ORDER = ["fieldcopy", "misfiled", "memo"];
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

  function setBand(l, r) { $("#bandL").textContent = l || "Bureau of Human Maintenance"; $("#bandR").textContent = r || ""; }
  B.setBand = setBand;

  /* ---------------- the bar: always one row, always the same height ----------------
     spec: [{label, act, cls, disabled, id, href}] ; an item with href is a plain
     link that opens in a new tab (used only for Post to Facebook). */
  function setBar(spec) {
    barEl.innerHTML = "";
    barEl.hidden = false;
    barEl.style.gridTemplateColumns = "repeat(" + Math.max(1, (spec || []).length) + ", minmax(0, 1fr))";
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
    if (animate) swapTimer = setTimeout(function () {
      screenEl.classList.add("entering"); screenEl.classList.remove("enter");
      swapTimer = setTimeout(function () { screenEl.classList.remove("entering"); }, 220);
    }, 110);
  }
  B.show = show;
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
    return '<div class="stampwrap"' + (extra || "") + '><div class="stamp' + (slam && !reduced ? " slam" : "") + '" style="--rot:' + (rot || -5) + 'deg">' + A.stamp(word, { seed: (B.state.batch ? B.state.batch.seed : 7) % 97 }) + "</div></div>";
  };

  /* ---------------- DD-1 (painted art, one fixed box per screen) ---------------- */
  // Each screen has its own pose(s); the seed picks one. The box size is
  // fixed per screen so the picture can never move anything.
  var POSES = { tray: ["sit"], fieldcopy: ["back", "sit"], misfiled: ["loaf"], memo: ["paw", "walk"], closing: ["asleep"] };
  var ddCount = 0;
  B.dd1Html = function (key) {
    var list = POSES[key] || ["sit"], seed = B.state.batch ? B.state.batch.seed : 0;
    var pose = list[seed % list.length];
    return '<button type="button" class="dd1 dd1-' + key + '" data-dd1="' + key + '" data-pose="' + pose + '" aria-label="' + esc(C.ui.dd1Name) + '">' +
      '<img src="assets/chars/dd1_' + pose + '.webp" alt="" draggable="false"><span class="dd1cap" aria-hidden="true"></span></button>';
  };
  B.wireDD1 = function () {
    B.on("[data-dd1]", function () {
      var btn = this, img = btn.querySelector("img"), cap = btn.querySelector(".dd1cap"), base = btn.getAttribute("data-pose");
      var lines = C.dd1, k = ((B.state.batch ? B.state.batch.seed : 0) + ddCount++) % lines.length;
      img.src = "assets/chars/dd1_" + (ddCount % 2 ? "eyeroll" : "delighted") + ".webp";
      cap.textContent = lines[k]; btn.classList.add("talking"); announce(lines[k]);
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { if (!btn.isConnected) return; img.src = "assets/chars/dd1_" + base + ".webp"; btn.classList.remove("talking"); cap.textContent = ""; }, 3600);
    });
  };

  /* ---------------- batches ---------------- */
  function saveBatch() {
    var st = B.state;
    S.set("batch", { seed: st.batch.seed, memoIndex: st.batch.memoIndex, filed: st.filed, closingSeen: st.closingSeen, t: Date.now() });
  }
  B.saveBatch = saveBatch;
  function stamp(b) {
    document.body.setAttribute("data-seed", b.seed);
    document.body.setAttribute("data-memo", C.memo.memos[b.memoIndex].id);
    document.body.setAttribute("data-form", C.fieldcopy.forms[b.fieldcopy.formIndex].id);
    document.body.setAttribute("data-drawers", b.misfiled.drawers.join(","));
  }
  B.markBatch = stamp;
  function startBatch(b, pushHist) {
    var st = B.state;
    st.batch = b; st.filed = {}; st.closingSeen = false; st.puzzle = {};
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
  function showTray() {
    var st = B.state, b = st.batch, T = C.tray;
    if (B.allFiled() && !st.closingSeen) { st.closingSeen = true; saveBatch(); return showClosing(); }
    setBand("Bureau of Human Maintenance", "");
    var nos = { fieldcopy: C.fieldcopy.forms[b.fieldcopy.formIndex].no, misfiled: T.rowNo.misfiled, memo: T.rowNo.memo };
    var rows = ORDER.map(function (k, i) {
      var r = T.rows[k], f = !!st.filed[k];
      return '<button type="button" class="row' + (f ? " filed" : "") + '" data-go="' + k + '" aria-label="' + esc((i + 1) + ". " + r.title + ". " + (f ? T.filed : T.open)) + '">' +
        '<span class="eq">' + A.equip(k) + "</span>" +
        '<span><span class="hd"><span class="no">' + esc((i + 1) + " · " + nos[k]) + "</span>" +
        (f ? '<span class="mini-stamp">' + A.stamp("FILED", { fs: 46, seed: i + 3 }) + "</span>" : '<span class="st">' + esc(T.open) + "</span>") +
        '</span><span class="t">' + esc(r.title) + '</span><span class="l">' + esc(r.line) + "</span></span></button>";
    }).join("");
    var all = B.allFiled() ? '<div class="allfiled" id="allfiled"><p>' + esc(T.allFiledLine) + '</p><button type="button" class="btn ghost" data-act="closing">' + esc(T.readClosing) + '</button><p class="nextnote">' + esc(T.newBatchNote) + "</p></div>" : "";
    var html =
      '<div class="shead trayhead">' + A.seal(64) + '<div><p class="kicker">' + esc(T.kicker) + "</p><h1>" + esc(T.title) + '</h1></div>' + B.dd1Html("tray") + "</div>" +
      '<p class="plain">' + esc(T.subtitle) + "</p>" +
      '<p class="welcome">' + esc(T.welcome) + "</p>" +
      '<div class="rows">' + rows + "</div>" + all +
      '<div class="trayfoot">' +
      '<div class="promo"><img src="' + esc(C.book.cover) + '" width="54" height="86" alt="Cover of ' + esc(C.book.title) + '"><p>' + esc(C.book.promo) + "<br>" + bookLink() + "</p></div>" +
      '<p class="addr">' + esc(C.book.webAddress) + "</p>" +
      '<div class="footrow"><button type="button" class="switch" role="switch" aria-checked="' + SND.get() + '" data-act="sound"><span class="knob" aria-hidden="true"></span><span class="sl">' + esc(SND.get() ? T.soundOn : T.soundOff) + "</span></button>" +
      '<span class="batchno">' + esc(T.batchLabel + " " + b.seed) + "</span></div></div>";
    show(html, { name: "tray" });
    var firstOpen = ORDER.filter(function (k) { return !st.filed[k]; })[0];
    if (firstOpen) setBar([{ label: Object.keys(st.filed).length ? C.ui.next : T.startTop, cls: "primary", id: "goBtn", act: function () { B.screens[firstOpen](); } }]);
    else setBar([{ label: T.newBatch, cls: "red", id: "newBatchBtn", act: function () { B.newBatch(); } }]);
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
    setBand("Bureau of Human Maintenance", "");
    var html = '<div class="closing"><div class="shead"><p class="kicker">' + esc(K.kicker) + "</p>" + B.dd1Html("closing") + "</div>" +
      '<div class="memo"><div class="hdr">' + esc(K.to) + "<br>" + esc(K.from) + "<br>" + esc(K.re) + "</div>" +
      paras.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '<div class="signrow"><div><div class="sig">' + esc(K.sign) + '</div><div class="sigt">' + esc(K.signTitle) + "</div>" + B.stampHtml(K.stamp, true, -4) + "</div>" +
      '<div class="hollis"><img src="assets/chars/hollis_stamp.webp" width="120" height="159" alt="' + esc(K.hollisAlt) + '"></div></div></div>' +
      '<p class="nextnote closingnext">' + esc(C.tray.newBatchNote) + "</p></div>";
    show(html, { name: "closing" });
    setBar([B.trayButton, { label: C.tray.newBatch, cls: "red", id: "newBatchBtn", act: function () { B.newBatch(); } }]);
    B.wireDD1();
    SND.thunk();
  }
  B.screens.closing = showClosing;

  /* ---------------- start-up ---------------- */
  function syncTop() { try { document.documentElement.style.setProperty("--toph", Math.round(topEl.getBoundingClientRect().height) + "px"); } catch (e) { /* ignore */ } }
  function boot() {
    var st = B.state;
    syncTop(); window.addEventListener("resize", syncTop);
    SND.set(!!S.get("sound"));
    st.hist = (S.get("history") || []).filter(function (h) { return h && typeof h.memoIndex === "number"; }).slice(-3);
    var q = {};
    try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) { q = {}; }
    var seedParam = /^\d{1,5}$/.test(q.seed || "") ? parseInt(q.seed, 10) % E.SEED_SPACE : null;

    if (seedParam != null) {
      // Testing aid: ?seed=N reproduces a play exactly. History is not used.
      startBatch(E.makeBatch(C, seedParam), true);
    } else {
      var saved = S.get("batch");
      var fresh = !saved || typeof saved.seed !== "number" || Date.now() - (saved.t || 0) > 6 * 3600 * 1000 || (saved.filed && ORDER.every(function (k) { return saved.filed[k]; }));
      if (!fresh) {
        var b = E.makeBatch(C, saved.seed % E.SEED_SPACE);
        if (typeof saved.memoIndex === "number" && saved.memoIndex < C.memo.memos.length) b.memoIndex = saved.memoIndex;
        st.batch = b; st.filed = saved.filed || {}; st.closingSeen = !!saved.closingSeen; stamp(b);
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
