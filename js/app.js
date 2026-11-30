/* The shell: In Tray, closing memo, the bottom bar, DD-1, stamps, notices,
   batches (one seed per play) and start-up. The three puzzles live in
   puzzle-fieldcopy.js, puzzle-misfiled.js and puzzle-memo.js. */
(function () {
  "use strict";
  var C = window.BUREAU_CONTENT, E = window.BureauEngine, A = window.BureauArt, S = window.BureauStore, SND = window.BureauSound;
  var ORDER = ["fieldcopy", "misfiled", "memo"];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var screenEl = $("#screen"), barEl = $("#bar"), liveEl = $("#live"), toastEl = $("#toast");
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

  var lockUntil = 0;
  // Ignore taps for a moment after the screen changes, so a shaky double tap
  // does not land on whatever appears under the finger.
  function guard(fn) { return function (ev) { if (Date.now() < lockUntil) { if (ev) ev.preventDefault(); return; } return fn.call(this, ev); }; }
  B.guard = guard;
  B.lock = function (ms) { lockUntil = Date.now() + (ms || 350); };

  function setBand(l, r) { $("#bandL").textContent = l || "Bureau of Human Maintenance"; $("#bandR").textContent = r || ""; }
  B.setBand = setBand;

  // spec: [{label, act, cls, disabled, id, aria}] ; layout: "", "four", "two", "one"
  function setBar(spec, layout) {
    barEl.className = "bar" + (layout ? " " + layout : "");
    barEl.innerHTML = "";
    barEl.hidden = !spec || !spec.length;
    (spec || []).forEach(function (b) {
      var el = document.createElement("button");
      el.type = "button"; el.className = "tbtn " + (b.cls || ""); el.textContent = b.label;
      if (b.id) el.id = b.id;
      if (b.disabled) el.disabled = true;
      if (b.aria) el.setAttribute("aria-label", b.aria);
      el.addEventListener("click", guard(function () { SND.tick(); b.act(el); }));
      barEl.appendChild(el);
    });
  }
  B.setBar = setBar;

  function show(html, opts) {
    opts = opts || {};
    screenEl.innerHTML = html + '<p class="sat">' + esc(C.book.satire) + "</p>";
    B.lock(opts.lock || 350);
    if (!opts.keepScroll) window.scrollTo(0, 0);
    try { screenEl.focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
    document.body.setAttribute("data-screen", opts.name || "");
    hideToast();
  }
  B.show = show;
  B.on = function (sel, fn, root) { Array.prototype.forEach.call((root || screenEl).querySelectorAll(sel), function (el) { el.addEventListener("click", guard(function (ev) { SND.tick(); fn.call(el, ev, el); })); }); };

  function announce(t) { liveEl.textContent = ""; setTimeout(function () { liveEl.textContent = t; }, 30); }
  B.announce = announce;
  var toastTimer = null;
  // A short line just above the bar, where the eye already is. Taps pass through it.
  function toast(t, title, kind) {
    toastEl.innerHTML = (title ? "<b>" + esc(title) + "</b>" : "") + esc(t);
    toastEl.className = "toast" + (kind ? " " + kind : ""); toastEl.hidden = false;
    announce((title ? title + ". " : "") + t); clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, 4800);
  }
  function hideToast() { toastEl.hidden = true; }
  B.toast = toast;

  // Hint needs two taps, so a stray tap never spoils anything.
  B.armHint = function (btn, fn) {
    if (btn.classList.contains("armed")) { btn.classList.remove("armed"); btn.textContent = C.ui.hint; fn(); return; }
    btn.classList.add("armed"); btn.textContent = C.ui.hintAgain;
    setTimeout(function () { if (btn.isConnected) { btn.classList.remove("armed"); btn.textContent = C.ui.hint; } }, 4000);
  };

  B.stampHtml = function (word, slam, rot) {
    return '<div class="stampwrap"><div class="stamp' + (slam && !reduced ? " slam" : "") + '" style="--rot:' + (rot || -5) + 'deg">' + A.stamp(word, { seed: (B.state.batch ? B.state.batch.seed : 7) % 97 }) + "</div></div>";
  };

  /* ---------------- DD-1 ---------------- */
  var POSES = ["sit", "loaf", "back"];
  var ddCount = 0;
  B.dd1Html = function (key) {
    var spot = (B.state.batch && B.state.batch.dd1[key]) || 0;
    var pose = POSES[(spot + (B.state.batch ? B.state.batch.seed : 0)) % 3];
    return '<button type="button" class="dd1 s' + spot + '" data-dd1="' + key + '" aria-label="' + esc(C.ui.dd1Name) + '">' + A.dd1(pose) + "</button>";
  };
  B.wireDD1 = function () {
    B.on("[data-dd1]", function () {
      var lines = C.dd1, k = ((B.state.batch ? B.state.batch.seed : 0) + ddCount++) % lines.length;
      toast(lines[k]);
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
  B.trayButton = { label: C.ui.inTray, act: function () { showTray(); } };

  /* ---------------- IN TRAY ---------------- */
  function showTray() {
    var st = B.state, b = st.batch, T = C.tray;
    if (B.allFiled() && !st.closingSeen) { st.closingSeen = true; saveBatch(); return showClosing(); }
    setBand("Bureau of Human Maintenance", "");
    var nos = { fieldcopy: C.fieldcopy.forms[b.fieldcopy.formIndex].no, misfiled: "Drawer audit", memo: "Sealed memo" };
    var rows = ORDER.map(function (k, i) {
      var r = T.rows[k], f = !!st.filed[k];
      return '<button type="button" class="row' + (f ? " filed" : "") + '" data-go="' + k + '" aria-label="' + esc((i + 1) + ". " + r.title + ". " + (f ? T.filed : T.open)) + '">' +
        '<span class="eq">' + A.equip(k) + "</span>" +
        '<span><span class="hd"><span class="no">' + esc((i + 1) + " · " + nos[k]) + "</span>" +
        (f ? '<span class="mini-stamp">' + A.stamp("FILED", { fs: 46, seed: i + 3 }) + "</span>" : '<span class="st">' + esc(T.open) + "</span>") +
        '</span><span class="t">' + esc(r.title) + '</span><span class="l">' + esc(r.line) + "</span></span></button>";
    }).join("");
    var all = B.allFiled() ? '<div class="allfiled" id="allfiled"><p>' + esc(T.allFiledLine) + '</p><button type="button" class="btn" data-act="newbatch">' + esc(T.newBatch) + '</button><button type="button" class="btn ghost" data-act="closing">' + esc(T.readClosing) + "</button></div>" : "";
    var html =
      '<div class="trayhead">' + A.seal(64) + '<div><p class="kicker">' + esc(T.kicker) + "</p><h1>" + esc(T.title) + "</h1></div>" + B.dd1Html("tray") + "</div>" +
      '<p class="welcome">' + esc(T.welcome) + "</p>" +
      '<div class="rows">' + rows + "</div>" + all +
      '<div class="trayfoot"><button type="button" class="switch" role="switch" aria-checked="' + SND.get() + '" data-act="sound"><span>' + esc(SND.get() ? T.soundOn : T.soundOff) + '</span><span class="knob" aria-hidden="true"></span></button>' +
      '<div class="promo"><img src="' + esc(C.book.cover) + '" alt="Cover of ' + esc(C.book.title) + '"><p>' + esc(C.book.promo) + '<br><span class="addr">' + esc(C.book.webAddress) + "</span></p></div>" +
      '<p class="batchno">' + esc(T.batchLabel + " " + b.seed) + "</p></div>";
    show(html, { name: "tray" });
    setBar(null);
    B.on("[data-go]", function () { B.screens[this.getAttribute("data-go")](); });
    B.on('[data-act="newbatch"]', function () { B.newBatch(); });
    B.on('[data-act="closing"]', function () { showClosing(); });
    B.on('[data-act="sound"]', function () {
      SND.set(!SND.get()); S.set("sound", SND.get());
      this.setAttribute("aria-checked", SND.get()); this.firstChild.textContent = SND.get() ? T.soundOn : T.soundOff; SND.tick();
    });
    B.wireDD1();
  }
  B.screens.tray = showTray;

  /* ---------------- closing memo (Agent Hollis) ---------------- */
  function showClosing() {
    var K = C.closing, paras = K.memos[B.state.batch.closingIndex % K.memos.length];
    setBand("Bureau of Human Maintenance", "");
    var html = '<div class="closing"><p class="kicker">' + esc(K.kicker) + "</p>" +
      '<div class="memo"><div class="hdr">' + esc(K.to) + "<br>" + esc(K.from) + "<br>" + esc(K.re) + "</div>" +
      paras.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '<div class="sig">' + esc(K.sign) + '</div><div class="sigt">' + esc(K.signTitle) + "</div>" + B.stampHtml(K.stamp, true, -4) + "</div></div>";
    show(html, { name: "closing" });
    setBar([B.trayButton, { label: C.tray.newBatch, cls: "red", id: "newBatchBtn", act: function () { B.newBatch(); } }], "two");
    SND.thunk();
  }
  B.screens.closing = showClosing;

  /* ---------------- start-up ---------------- */
  function boot() {
    var st = B.state;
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
