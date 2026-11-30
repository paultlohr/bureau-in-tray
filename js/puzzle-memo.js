/* Puzzle: The Memo (blind). Seven requests, eight big choices at a time,
   no typing. Then the memo is revealed line by line with the picks dropping
   in as red blocks, the ending arrives last with its stamp, and a postable
   card is drawn. Also: the shared-link view. */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, MC = C.memo, E = B.E, esc = B.esc;
  var KEYS = MC.requests.map(function (r) { return r.key; });

  function st() {
    if (!B.state.puzzle.memo) B.state.puzzle.memo = { step: 0, picks: {}, pages: {}, redraft: 0, hinted: null };
    return B.state.puzzle.memo;
  }
  function memoIndex() { return B.state.batch.memoIndex; }

  /* ---------------- intro ---------------- */
  function intro() {
    B.setBand(MC.title, "");
    var html = '<div class="introcard"><div class="eq">' + B.A.equip("memo") + "</div>" +
      "<h1>" + esc(MC.introTitle) + '</h1><p class="big">' + esc(MC.introLines[0]) + '</p><p class="note">' + esc(MC.introLines[1]) + "</p></div>" +
      '<div class="btnrow"><button type="button" class="btn red full" data-act="begin">' + esc(MC.begin) + "</button></div>";
    B.show(html, { name: "memo-intro" });
    B.setBar([B.trayButton], "one");
    B.on('[data-act="begin"]', function () { var s = st(); s.step = 0; s.picks = {}; request(); });
  }

  /* ---------------- one request ---------------- */
  function options(key) {
    var s = st(), page = s.pages[key] || 0, seed = B.state.batch.seed;
    if (key === "ENDING") return E.endingPage(MC, seed, page, s.redraft).map(function (o) { return { idx: o.kind, label: o.label }; });
    var pool = MC.pools[key], order = E.dealOrder(seed, key, pool.length, s.redraft);
    return E.dealPage(order, page, 8).map(function (i) { return { idx: i, label: key === "REASON" ? '"' + pool[i].t + '"' : pool[i].t }; });
  }
  function request() {
    var s = st(), r = MC.requests[s.step], key = r.key, opts = options(key);
    B.setBand(MC.title, "");
    var ch = opts.map(function (o) {
      var picked = s.picks[key] === o.idx;
      return '<button type="button" class="choice' + (key === "REASON" ? " reason" : "") + (picked ? " pick" : "") + (s.hinted === o.idx ? " hinted" : "") + '" data-c="' + o.idx + '">' + esc(o.label) + "</button>";
    }).join("");
    var html =
      '<div class="strip perchline typebar">' + B.dd1Html("memo") + '<div class="carriage"><span class="sheet" id="itemOf">' + esc(B.fmt(MC.itemOf, { N: s.step + 1, T: MC.requests.length })) + "</span></div></div>" +
      '<div class="reqhead"><h2 id="reqLabel">' + esc(r.label) + '</h2><p class="note">' + esc(r.note) + "</p></div>" +
      '<div class="choices" id="choices">' + ch + "</div>" +
      '<button type="button" class="btn ghost others" data-act="others">' + esc(MC.showOthers) + "</button>" +
      '<div class="notice" id="memoNote"></div>';
    B.show(html, { name: "memo-request", lock: 400 });
    var strip = document.querySelector(".typebar"); strip.style.marginTop = "40px";
    B.setBar([B.trayButton, { label: MC.back, act: back }, { label: C.ui.hint, act: function (btn) { B.armHint(btn, hint); } }]);
    B.on("[data-c]", function () { choose(parseInt(this.getAttribute("data-c"), 10), this); });
    B.on('[data-act="others"]', function () { var k = KEYS[st().step]; st().pages[k] = (st().pages[k] || 0) + 1; st().hinted = null; request(); });
    B.wireDD1();
  }
  function choose(idx, el) {
    var s = st(), key = KEYS[s.step];
    s.picks[key] = idx; s.hinted = null;
    Array.prototype.forEach.call(document.querySelectorAll(".choice"), function (c) { c.classList.remove("pick"); });
    el.classList.add("pick");
    B.lock(600);
    setTimeout(function () {
      if (s.step < KEYS.length - 1) { s.step++; request(); }
      else reveal({ animate: true });
    }, B.reduced ? 80 : 260);
  }
  function back() {
    var s = st();
    if (s.step === 0) return intro();
    s.step--; delete s.picks[KEYS[s.step + 1]]; s.hinted = null; request();
  }
  function hint() {
    var s = st(), opts = options(KEYS[s.step]);
    var o = opts[(B.state.batch.seed + s.step * 5 + (s.pages[KEYS[s.step]] || 0)) % opts.length];
    s.hinted = o.idx;
    var el = document.querySelector('[data-c="' + o.idx + '"]'); if (el) el.classList.add("hinted");
    var n = document.getElementById("memoNote"); if (n) { n.className = "notice hintn"; n.textContent = B.fmt(MC.hint, { CHOICE: o.label }); }
    B.toast(B.fmt(MC.hint, { CHOICE: o.label }), null, "hintt");
  }

  /* ---------------- reveal ---------------- */
  function memoHtml(r, later) {
    var cls = later ? " later" : "";
    return '<div class="memo" id="memoPaper"><div class="mno">' + esc(r.no) + '</div><div class="mre">' + esc(r.re) + "</div><ol>" +
      r.lines.map(function (l, i) { return '<li class="ml' + cls + '" data-line="' + i + '">' + B.segHtml(l) + "</li>"; }).join("") + "</ol>" +
      '<div class="ruling ml' + cls + '" data-line="end"><div class="lbl">Ruling</div><p id="rulingText">' + B.segHtml(r.ending) + "</p></div>" +
      '<div class="ml' + cls + '" data-line="stamp" id="memoStamp"></div></div>';
  }
  var revealTimer = null;
  function reveal(opts) {
    opts = opts || {};
    var s = st(), mi = opts.memoIndex != null ? opts.memoIndex : memoIndex(), picks = opts.picks || s.picks;
    var r = E.renderMemo(MC, mi, picks), shared = !!opts.shared;
    var animate = opts.animate && !B.reduced;
    B.setBand(shared ? MC.title : MC.title, "");
    var html = '<p class="kicker">' + esc(shared ? MC.shareKicker : MC.revealKicker) + "</p>" + memoHtml(r, animate) +
      '<div id="afterReveal"></div>';
    B.show(html, { name: shared ? "shared" : "memo-reveal" });
    if (animate) B.setBar([B.trayButton, { label: MC.tapToContinue, cls: "primary", id: "skipBtn", act: function () { finish(); } }], "two");
    clearTimeout(revealTimer);
    var lines = Array.prototype.slice.call(document.querySelectorAll(".ml"));
    function finish() {
      clearTimeout(revealTimer);
      lines.forEach(function (l) { l.classList.remove("later"); });
      document.getElementById("memoStamp").innerHTML = B.stampHtml(r.stamp, animate, -6);
      if (!shared && !B.state.filed.memo) B.markFiled("memo"); else if (animate) B.SND.thunk();
      document.body.setAttribute("data-reveal", "done");
      B.announce(r.re + ". " + E.plain(r.lines[r.lines.length - 1]) + " " + E.plain(r.ending) + " " + r.stamp + ".");
      after(r, mi, picks, shared);
    }
    document.body.setAttribute("data-reveal", "running");
    if (!animate) return finish();
    var i = 0;
    (function step() {
      if (i >= lines.length - 1) return finish();
      lines[i].classList.remove("later"); lines[i].classList.add("lineIn", "drop");
      try { var rb = lines[i].getBoundingClientRect(), barH = document.getElementById("bar").offsetHeight; if (rb.bottom > window.innerHeight - barH - 70) window.scrollBy({ top: rb.bottom - (window.innerHeight - barH - 70), behavior: "smooth" }); } catch (e) { /* old browsers */ }
      i++;
      revealTimer = setTimeout(step, i === lines.length - 1 ? 1500 : 1150);
    })();
  }
  function after(r, mi, picks, shared) {
    var box = document.getElementById("afterReveal");
    function own() {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* file:// */ }
      B.state.batch.memoIndex = mi; B.markBatch(B.state.batch); B.saveBatch();
      B.state.puzzle.memo = null; intro();
    }
    if (shared) {
      box.innerHTML = '<div id="cardSlot" style="margin-top:14px"></div>';
      drawCard(r, document.getElementById("cardSlot"));
      B.setBar([{ label: MC.seeTray, id: "trayBtn", act: function () { B.screens.tray(); } }, { label: MC.draftOwn, cls: "red", id: "ownBtn", act: own }], "two");
    } else {
      box.innerHTML = '<div class="btnrow"><button type="button" class="btn ghost full" data-act="redraft">' + esc(MC.redraft) + "</button></div>";
      B.on('[data-act="redraft"]', redraft, box);
      B.setBar([B.trayButton, { label: MC.seeCard, cls: "red", id: "cardBtn", act: function () { cardScreen(mi, picks); } }], "two");
    }
  }
  function redraft() { var s = st(); s.redraft++; s.step = 0; s.picks = {}; s.pages = {}; s.hinted = null; request(); }

  /* ---------------- card ---------------- */
  function fontsReady() {
    try {
      if (document.fonts && document.fonts.load) return Promise.all(["700 40px Caladea", "400 40px Caladea", "900 40px Inter", "800 40px Inter", "700 40px Inter"].map(function (f) { return document.fonts.load(f); }));
    } catch (e) { /* fall through */ }
    return Promise.resolve();
  }
  var lastCard = null;
  function drawCard(r, slot, cb) {
    fontsReady().then(function () {
      var cv = document.createElement("canvas");
      var res = window.BureauCard.draw(cv, { memo: r, book: C.book, seed: B.state.batch.seed, reasonLabel: MC.cardReason });
      var url = cv.toDataURL("image/png");
      lastCard = { canvas: cv, url: url, overflow: res.overflow };
      document.body.setAttribute("data-card-overflow", String(res.overflow));
      slot.innerHTML = '<img class="cardimg" id="cardImg" alt="' + esc("Memo card. " + r.re + ". The Unit's stated reason: " + r.reason + ". " + r.stamp + ".") + '" src="' + url + '">';
      if (cb) cb(cv, url);
    });
  }
  function shareUrl(mi, picks) { return location.href.split("#")[0].split("?")[0] + "#" + E.encodeShare(mi, picks); }
  function inAppOrIOS() {
    var ua = navigator.userAgent || "";
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|Snapchat|; wv\)/.test(ua) || /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  function overlay(url) {
    var o = document.createElement("div"); o.className = "overlay"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", MC.saveCard);
    o.innerHTML = '<p>' + esc(MC.pressHold) + '</p><img alt="Memo card" src="' + url + '"><p>' + esc(MC.openInBrowser) + '</p><button type="button" class="btn">' + esc(MC.close) + "</button>";
    document.body.appendChild(o);
    o.querySelector("button").addEventListener("click", function () { o.remove(); });
    o.querySelector("button").focus();
  }
  function cardScreen(mi, picks) {
    var r = E.renderMemo(MC, mi, picks), link = shareUrl(mi, picks);
    B.setBand(MC.title, "");
    var canShare = false;
    try { canShare = !!(navigator.canShare && navigator.share && window.File && navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] })); } catch (e) { canShare = false; }
    var html = '<p class="kicker">' + esc(r.re) + '</p><div id="cardSlot"></div>' +
      '<div class="btnrow">' +
      (canShare ? '<button type="button" class="btn ghost" data-act="share">' + esc(MC.share) + "</button>" : "") +
      '<button type="button" class="btn ghost' + (canShare ? "" : " full") + '" data-act="link">' + esc(MC.copyLink) + "</button>" +
      '<button type="button" class="btn ghost full" data-act="redraft">' + esc(MC.redraft) + "</button>" +
      '</div><div id="linkSlot"></div><div class="notice" id="cardNote"></div>';
    B.show(html, { name: "memo-card" });
    B.setBar([B.trayButton, { label: MC.saveCard, cls: "red", id: "saveBtn", act: save }], "two");
    document.body.setAttribute("data-share-link", link);
    drawCard(r, document.getElementById("cardSlot"));
    function note(t) { document.getElementById("cardNote").textContent = t; B.announce(t); }
    function save() {
      if (!lastCard) return;
      if (inAppOrIOS()) return overlay(lastCard.url);
      try {
        lastCard.canvas.toBlob(function (blob) {
          if (!blob) return overlay(lastCard.url);
          var a = document.createElement("a"), u = URL.createObjectURL(blob);
          a.href = u; a.download = "bureau-memo-" + r.id + ".png"; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        }, "image/png");
      } catch (e) { overlay(lastCard.url); }
    }
    B.on('[data-act="share"]', function () {
      if (!lastCard) return;
      var done = false, fallback = setTimeout(function () { if (!done) overlay(lastCard.url); }, 2500);
      lastCard.canvas.toBlob(function (blob) {
        try {
          var f = new File([blob], "bureau-memo.png", { type: "image/png" });
          navigator.share({ files: [f], title: r.re, url: link }).then(function () { done = true; clearTimeout(fallback); }, function () { done = true; clearTimeout(fallback); });
        } catch (e) { clearTimeout(fallback); overlay(lastCard.url); }
      }, "image/png");
    });
    B.on('[data-act="link"]', function () {
      function manual() {
        document.getElementById("linkSlot").innerHTML = '<input class="linkbox" id="linkBox" readonly aria-label="Link to this memo" value="' + esc(link) + '">';
        var lb = document.getElementById("linkBox"); lb.focus(); lb.select(); note(MC.linkManual);
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { note(MC.linkCopied); }, manual);
        else manual();
      } catch (e) { manual(); }
    });
    B.on('[data-act="redraft"]', redraft);
    B.on('[data-act="tray"]', function () { B.screens.tray(); });
  }

  /* ---------------- entry points ---------------- */
  B.screens.memo = function () {
    var s = st();
    if (B.state.filed.memo && s.picks.ENDING != null) return reveal({});
    if (s.step > 0 || Object.keys(s.picks).length) return request();
    intro();
  };
  B.screens.shared = function (d) { reveal({ memoIndex: d.memoIndex, picks: d.picks, shared: true, animate: true }); };
  B.memoCard = function (mi, picks) { cardScreen(mi, picks); };
})();
