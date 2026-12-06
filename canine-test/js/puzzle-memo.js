/* Puzzle: The Memo (blind). Seven requests, eight paper slips at a time, no
   typing. The request screen is built once and then changed in place, so
   picking never moves the page. Then the memo is revealed line by line at a
   reading pace (tap anywhere to go faster), the ruling gets a beat of its
   own, the stamp lands in the middle of the screen, and the card follows
   underneath on the same screen with one main action (Post to Facebook).
   Also: the shared-link landing. Nothing here sends anything anywhere; the
   Facebook and book links are plain links the player taps. */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, MC = C.memo, E = B.E, esc = B.esc;
  var KEYS = MC.requests.map(function (r) { return r.key; });

  function st() {
    if (!B.state.puzzle.memo) B.state.puzzle.memo = { step: 0, picks: {}, pages: {}, redraft: 0 };
    return B.state.puzzle.memo;
  }
  function memoIndex() { return B.state.batch.memoIndex; }
  function resetMemo() { B.state.puzzle.memo = null; }

  /* ---------------- intro ---------------- */
  function intro() {
    B.band("memo");
    var html = '<div class="introcard"><img class="introdog" src="assets/chars/unit_sitfront.webp" width="100" height="120" alt="">' +
      "<h1>" + esc(MC.introTitle) + '</h1><p class="big">' + esc(MC.introLines[0]) + '</p><p class="note">' + esc(MC.introLines[1]) + '</p><p class="note two">' + esc(MC.introLines[2]) + "</p></div>";
    B.show(html, { name: "memo-intro", paper: "pink" });
    B.setBar([B.trayButton, { label: MC.begin, cls: "red", id: "beginBtn", act: begin }]);
    // the old Begin button id, kept for anyone driving the page by data-act
    var bb = document.getElementById("beginBtn"); if (bb) bb.setAttribute("data-act", "begin");
  }
  function begin() { var s = st(); s.step = 0; s.picks = {}; request(); }

  /* ---------------- one request (built once, then changed in place) ---------------- */
  function options(key) {
    var s = st(), page = s.pages[key] || 0, seed = B.state.batch.seed;
    if (key === "ENDING") return E.endingPage(MC, seed, page, s.redraft).map(function (o) { return { idx: o.kind, label: o.label }; });
    var pool = MC.pools[key], order = E.dealOrder(seed, key, pool.length, s.redraft);
    return E.dealPage(order, page, 8).map(function (i) { return { idx: i, label: key === "REASON" ? '"' + pool[i].t + '"' : pool[i].t }; });
  }
  function choicesHtml(key, opts) {
    var s = st(), cells = opts.map(function (o) {
      return '<button type="button" class="choice' + (key === "REASON" ? " reason" : "") + (s.picks[key] === o.idx ? " pick" : "") + '" data-c="' + o.idx + '">' + esc(o.label) + "</button>";
    });
    while (cells.length < 8) cells.push('<span class="choice spacer" aria-hidden="true"></span>');
    return cells.join("");
  }
  function progHtml() {
    var s = st(), out = "";
    for (var i = 0; i < KEYS.length; i++) out += "<i" + (i < s.step ? ' class="on"' : i === s.step ? ' class="cur"' : "") + "></i>";
    return out;
  }
  function request() {
    var s = st(), r = MC.requests[s.step], key = r.key, opts = options(key);
    var built = document.body.getAttribute("data-screen") === "memo-request" && document.getElementById("choices");
    if (!built) {
      B.band("memo");
      var html =
        '<div class="reqtop"><div class="carriage"><p class="formno" id="itemNo"></p><div class="slots" id="prog">' + progHtml() + '</div><span class="sr" id="itemOf"></span></div>' + B.dd1Html("memo") + "</div>" +
        '<div class="reqhead"><h2 id="reqLabel"></h2><p class="note" id="reqNote"></p></div>' +
        '<div class="choices" id="choices"></div>' +
        '<button type="button" class="others" data-act="others"><span class="shuf" aria-hidden="true">&#8644;</span> ' + esc(MC.showOthers) + "</button>";
      B.show(html, { name: "memo-request", paper: "pink" });
      B.setBar([B.trayButton, { label: MC.back, id: "backBtn", act: back }]);
      B.on('[data-act="others"]', function () { var k = KEYS[st().step]; st().pages[k] = (st().pages[k] || 0) + 1; fill(true); });
      B.wireDD1();
    }
    fill(false);
  }
  // Change only the words on the slips, the heading and the progress row.
  function fill(sameStep) {
    var s = st(), r = MC.requests[s.step], key = r.key, opts = options(key);
    document.getElementById("reqLabel").textContent = r.label;
    document.getElementById("reqNote").textContent = r.note;
    document.getElementById("itemOf").textContent = B.fmt(MC.itemOf, { N: s.step + 1, T: MC.requests.length });
    document.getElementById("itemNo").textContent = B.fmt(MC.itemOf, { N: s.step + 1, T: MC.requests.length }).toUpperCase();
    document.getElementById("prog").innerHTML = progHtml();
    var ch = document.getElementById("choices");
    ch.innerHTML = choicesHtml(key, opts);
    if (!B.reduced) { ch.classList.remove("fresh"); void ch.offsetWidth; ch.classList.add("fresh"); }
    B.on("[data-c]", function () { choose(parseInt(this.getAttribute("data-c"), 10), this); }, ch);
    B.lock(120);   // new slips under the finger: ignore only a double tap
    if (!sameStep) B.announce(B.fmt(MC.itemOf, { N: s.step + 1, T: MC.requests.length }) + ". " + r.label + ". " + r.note);
    // keep the heading in view if the page had been scrolled (never jumps when it is already visible)
    B.reveal(document.querySelector(".reqtop"), "ifneeded");
  }
  function choose(idx, el) {
    var s = st(), key = KEYS[s.step];
    s.picks[key] = idx;
    Array.prototype.forEach.call(document.querySelectorAll(".choice"), function (c) { c.classList.remove("pick"); });
    el.classList.add("pick");
    var pause = B.reduced ? 80 : 260;
    B.lock(pause + 120);   // until the next slips are in place, plus a double tap
    setTimeout(function () {
      if (document.body.getAttribute("data-screen") !== "memo-request") return;
      if (s.step < KEYS.length - 1) { s.step++; fill(false); }
      else reveal({ animate: true });
    }, pause);
  }
  function back() {
    var s = st();
    if (s.step === 0) return intro();
    s.step--; delete s.picks[KEYS[s.step + 1]]; fill(false);
  }

  /* ---------------- reveal ---------------- */
  function memoHtml(r) {
    return '<div class="memo" id="memoPaper"><div class="mno">' + esc(r.no) + '</div><div class="mre">' + esc(r.re) + "</div><ol>" +
      r.lines.map(function (l, i) { return '<li class="ml later" data-line="' + i + '">' + B.segHtml(l) + "</li>"; }).join("") + "</ol>" +
      '<div class="ruling"><div class="lbl ml later" data-line="rl">' + esc(MC.rulingLabel) + '</div><p id="rulingText" class="ml later" data-line="end">' + B.segHtml(r.ending) + "</p></div>" +
      '<div id="memoStamp" class="stampslot later">' + B.stampHtml(r.stamp, false, -6) + "</div></div>" +
      (MC.filedLine ? '<div class="filedrow"><img src="assets/chars/unit_bow2.webp" width="74" height="80" alt=""><p>' + esc(MC.filedLine) + "</p></div>" : "");
  }
  function words(segs) { return E.plain(segs).split(/\s+/).length; }
  function readMs(n) { return Math.min(3600, Math.max(1500, 500 + n * 210)); }

  var revealTimer = null;
  function reveal(opts) {
    opts = opts || {};
    var s = st(), mi = opts.memoIndex != null ? opts.memoIndex : memoIndex(), picks = opts.picks || s.picks;
    var r = E.renderMemo(MC, mi, picks), shared = !!opts.shared;
    var animate = opts.animate && !B.reduced;
    var link = shareUrl(mi, picks);
    B.band("memo");
    var top = shared
      ? '<div class="landtop"><div><p class="kicker">' + esc(MC.shareKicker) + '</p><p class="landline">' + esc(MC.landingTop) + '</p></div><img class="hollis-sm" src="assets/chars/unit_paper.webp" width="96" height="80" alt=""></div>'
      : '<p class="kicker">' + esc(MC.revealKicker) + "</p>";
    var html = top + memoHtml(r) + cardBlockHtml(r, mi, picks, shared);
    B.show(html, { name: shared ? "shared" : "memo-reveal", paper: "pink" });
    document.body.setAttribute("data-share-link", link);
    document.body.setAttribute("data-reveal", "running");
    drawCard(r, document.getElementById("cardSlot"));
    wireCardBlock(r, mi, picks, shared, link);

    var lines = Array.prototype.slice.call(document.querySelectorAll("#memoPaper .ml"));
    var stampEl = document.getElementById("memoStamp"), block = document.getElementById("cardBlock");
    var i = 0, phase = "lines";
    function alive() { return stampEl.isConnected; }
    function showEl(el) { el.classList.remove("later"); if (animate) el.classList.add("lineIn", "drop"); keepVisible(el); }
    function next() {
      clearTimeout(revealTimer);
      if (!alive() || phase === "done") return;
      if (phase === "lines") {
        var el = lines[i]; showEl(el); i++;
        var isLabel = el.getAttribute("data-line") === "rl";
        if (i >= lines.length) { phase = "peak"; linesDone(); revealTimer = setTimeout(next, readMs(words(r.ending)) + 300); return; }
        // The ruling label stands alone for a beat before the ruling.
        revealTimer = setTimeout(next, isLabel ? 1600 : readMs(el.textContent.split(/\s+/).length));
        return;
      }
      if (phase === "peak") { phase = "card"; peak(); revealTimer = setTimeout(next, animate ? 1900 : 0); return; }
      if (phase === "card") { phase = "done"; showCard(); }
    }
    function peak() {
      B.reveal(stampEl);
      var land = function () {
        if (!alive()) return;
        stampEl.classList.remove("later");
        var sp = stampEl.querySelector(".stamp"); if (animate && sp) { sp.classList.add("slam"); }
        if (!shared && !B.state.filed.memo) B.markFiled("memo"); else if (animate) B.SND.thunk();
        B.announce(r.re + ". " + E.plain(r.ending) + " " + r.stamp + ".");
      };
      if (animate) revealTimer2 = setTimeout(land, 520); else land();
    }
    function showCard() {
      block.classList.remove("later");
      if (animate) block.classList.add("lineIn");
      document.body.setAttribute("data-reveal", "done");
      if (animate) B.reveal(block, "top");
    }
    // The moment every line is showing, "Show the rest" has nothing left to
    // do, so the bar changes to the card's own bar at once (review 7).
    function linesDone() { setFinalBar(r, mi, picks, shared, link); }
    // "Show the rest": every line at once, then the stamp in the middle of the screen, then the card.
    function rest() {
      if (phase !== "lines") return;
      clearTimeout(revealTimer);
      lines.forEach(function (l) { l.classList.remove("later"); });
      i = lines.length; phase = "peak"; linesDone(); next();
    }
    var revealTimer2 = null;
    B.onLeave(function () { clearTimeout(revealTimer); clearTimeout(revealTimer2); });

    if (!animate) {
      lines.forEach(function (l) { l.classList.remove("later"); });
      stampEl.classList.remove("later");
      if (!shared && !B.state.filed.memo) B.markFiled("memo");
      phase = "done"; setFinalBar(r, mi, picks, shared, link); showCard();
      B.announce(r.re + ". " + E.plain(r.ending) + " " + r.stamp + ".");
      return;
    }
    B.setBar([shared ? { label: MC.seeTray, id: "trayBtn", act: function () { B.screens.tray(); } } : B.trayButton,
      { label: MC.tapToContinue, cls: "primary", id: "skipBtn", act: rest }]);
    // Tap anywhere on the memo to bring the next line sooner.
    document.getElementById("memoPaper").addEventListener("click", function () { if (phase === "lines") next(); });
    next();
  }
  // While the memo is being read, keep the newest line above the bar (gently).
  function keepVisible(el) {
    try {
      var r = el.getBoundingClientRect(), bar = document.getElementById("bar").getBoundingClientRect().top;
      if (r.bottom > bar - 24) window.scrollBy({ top: r.bottom - (bar - 24), behavior: B.reduced ? "auto" : "smooth" });
    } catch (e) { /* old browsers */ }
  }

  /* ---------------- the card, its actions, Hollis's note ---------------- */
  function canShareFiles() {
    try { return !!(navigator.canShare && navigator.share && window.File && navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] })); } catch (e) { return false; }
  }
  function cardBlockHtml(r, mi, picks, shared) {
    var canShare = canShareFiles();
    var actions = shared
      ? '<p class="landnote">' + esc(MC.landingNote) + "</p>"
      // Save (and Share where the phone can) with "Draft another memo" right
      // beside them, so the second memo is seen without scrolling (review 7).
      : '<div class="actions">' +
          (canShare ? '<button type="button" class="btn ghost" data-act="share" id="shareBtn">' + esc(MC.share) + "</button>" : "") +
          '<button type="button" class="btn ghost" data-act="save" id="saveBtn">' + esc(MC.saveCard) + "</button>" +
          '<button type="button" class="btn ghost' + (canShare ? " full" : "") + '" data-act="another" id="anotherBtn">' + esc(MC.draftAnother) + "</button></div>" +
        '<p class="cardnote" id="cardNote" aria-live="polite"></p>' +
        '<details class="more"><summary>' + esc(MC.more) + '</summary><div class="morein">' +
          '<button type="button" class="btn ghost" data-act="link" id="linkBtn">' + esc(MC.copyLink) + '</button><div id="linkSlot"></div>' +
          '<button type="button" class="btn ghost" data-act="redraft" id="redraftBtn">' + esc(MC.redraft) + "</button></div></details>";
    var hollis = shared ? "" : hollisNote(r, picks);
    return '<section class="cardblock later" id="cardBlock" aria-label="' + esc(MC.cardHeading) + '">' +
      '<div id="cardSlot" class="cardslot"></div>' + actions +
      '<p class="bookline">' + esc(MC.bookLine) + "<br>" + B.bookLink() + "</p>" + hollis + "</section>";
  }
  function hollisNote(r, picks) {
    var seed = B.state.batch ? B.state.batch.seed : 0, t = MC.hollisAfter[seed % MC.hollisAfter.length];
    var segs = E.fill(t, r.words);
    return '<div class="hollisnote"><div class="hdr">' + esc(MC.hollisFrom) + '</div><p class="hq">' + B.segHtml(segs) + "</p></div>";
  }
  function fbHref(link) { return "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(link); }
  function setFinalBar(r, mi, picks, shared, link) {
    if (shared) B.setBar([{ label: MC.seeTray, id: "trayBtn", act: function () { B.screens.tray(); } }, { label: MC.draftOwn, cls: "red", id: "ownBtn", act: function () { own(mi); } }]);
    else B.setBar([B.trayButton, { label: MC.postFacebook, cls: "red", id: "fbBtn", href: fbHref(link) }]);
  }
  function own(mi) {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* file:// */ }
    B.state.batch.memoIndex = B.otherMemo(mi); B.markBatch(B.state.batch); B.saveBatch();
    resetMemo(); intro();
  }
  function wireCardBlock(r, mi, picks, shared, link) {
    var box = document.getElementById("cardBlock");
    function note(t) { var n = document.getElementById("cardNote"); if (n) n.textContent = t; B.announce(t); }
    noteFn = note;
    B.on('[data-act="save"]', function () { save(r); }, box);
    B.on('[data-act="share"]', function () {
      if (!lastCard || !lastCard.file) return overlay(lastCard ? lastCard.url : "");
      // Called straight from the tap, so the phone treats it as the player's own action.
      // Only a real failure shows the picture; closing the share sheet does nothing.
      try {
        navigator.share({ files: [lastCard.file], title: r.re, url: link }).then(function () { note(MC.savedShared); }, function (err) {
          if (err && err.name !== "AbortError") overlay(lastCard.url);
        });
      } catch (e) { overlay(lastCard.url); }
    }, box);
    B.on('[data-act="link"]', function () {
      function manual() {
        document.getElementById("linkSlot").innerHTML = '<input class="linkbox" id="linkBox" readonly aria-label="Link to this memo" value="' + esc(link) + '">';
        var lb = document.getElementById("linkBox"); lb.focus({ preventScroll: true }); lb.select(); note(MC.linkManual);
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { note(MC.linkCopied); }, manual);
        else manual();
      } catch (e) { manual(); }
    }, box);
    B.on('[data-act="redraft"]', function () { var s = st(); s.redraft++; s.step = 0; s.picks = {}; s.pages = {}; request(); }, box);
    B.on('[data-act="another"]', function () { B.state.batch.memoIndex = B.otherMemo(mi); B.markBatch(B.state.batch); B.saveBatch(); resetMemo(); intro(); }, box);
  }

  var lastCard = null;
  function drawCard(r, slot) {
    lastCard = null;
    var BC = window.BureauCard, SH = window.WalkGame.C.shell;
    Promise.all([BC.fontsReady(), BC.loadImg("assets/chars/unit_trot.webp")]).then(function (got) {
      if (!slot.isConnected) return;
      var cv = document.createElement("canvas");
      var res = BC.draw(cv, { memo: r, seed: B.state.batch.seed, dog: got[1],
        words: { head: SH.cardHead, book: SH.cardBook, copy: SH.cardCopy, cta: MC.cardCta || SH.cardCta, link: C.book.webAddress, satire: C.book.satire } });
      var url = cv.toDataURL("image/png");
      lastCard = { canvas: cv, url: url, overflow: res.overflow, file: null };
      document.body.setAttribute("data-card-overflow", String(res.overflow));
      // test hook: what the card actually drew
      window.BureauCardLast = { picks: res.picks, mode: res.mode, size: res.size, chosen: E.plain ? Object.keys(r.words || {}).map(function (k) { return r.words[k]; }) : [] };
      slot.innerHTML = '<img class="cardimg" id="cardImg" width="1080" height="1350" alt="' + esc("Memo card. " + r.re + ". The Unit's stated reason: " + r.reason + ". " + r.stamp + ".") + '" src="' + url + '">';
      // Have the picture file ready before anyone taps Share.
      try { cv.toBlob(function (blob) { if (blob && window.File && lastCard && lastCard.canvas === cv) lastCard.file = new File([blob], "bureau-memo.png", { type: "image/png" }); }, "image/png"); } catch (e) { /* no file sharing */ }
    });
  }
  // While the web address is undecided ("[GAME ADDRESS]") links use a placeholder base, so the
  // share code path still runs; rebuild the share pages once the address is known.
  var PLACEHOLDER_BASE = "https://game-address.invalid/";
  function siteBase() { return /^https?:\/\//.test(C.book.siteUrl) ? C.book.siteUrl : PLACEHOLDER_BASE; }
  function shareUrl(mi, picks) { return siteBase() + "s/" + E.shareCode(mi, picks) + ".html#" + E.encodeShare(mi, picks); }
  function inAppOrIOS() {
    var ua = navigator.userAgent || "";
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|Snapchat|; wv\)/.test(ua) || /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  // The one confirmation after Save or Share: one line, in one place (#cardNote).
  var noteFn = function () {};
  function overlay(url) {
    if (!url || document.querySelector(".overlay")) return;
    var o = document.createElement("div"); o.className = "overlay"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", MC.saveCard);
    o.innerHTML = "<p>" + esc(MC.pressHold) + '</p><img alt="Memo card" src="' + url + '"><p>' + esc(MC.openInBrowser) + '</p><button type="button" class="btn">' + esc(MC.close) + "</button>";
    document.body.appendChild(o);
    o.querySelector("button").addEventListener("click", function () { o.remove(); noteFn(MC.savedShown); });
    o.querySelector("button").focus({ preventScroll: true });
  }
  function save(r) {
    if (!lastCard) return;
    if (inAppOrIOS()) return overlay(lastCard.url);
    try {
      lastCard.canvas.toBlob(function (blob) {
        if (!blob) return overlay(lastCard.url);
        var a = document.createElement("a"), u = URL.createObjectURL(blob);
        a.href = u; a.download = "bureau-memo-" + r.id + ".png"; document.body.appendChild(a); a.click(); a.remove();
        noteFn(MC.savedDownload);
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      }, "image/png");
    } catch (e) { overlay(lastCard.url); }
  }

  /* ---------------- entry points ---------------- */
  B.screens.memo = function () {
    var s = st();
    if (B.state.filed.memo && s.picks.ENDING != null) return reveal({});
    if (s.step > 0 || Object.keys(s.picks).length) return request();
    intro();
  };
  B.screens.shared = function (d) { reveal({ memoIndex: d.memoIndex, picks: d.picks, shared: true, animate: true }); };
})();
