/* Puzzle: Inspection of Field Copy. One form on a light table with two tabs,
   Copy 1 (original, blue onion-skin, read only) and Copy 2 (field, white,
   red header).
   The flow (Paul's, review 7):
   - It opens on Copy 1. Nothing on Copy 1 can be tapped. The bar has In Tray
     and one main button, Inspect Copy 2.
   - Going to Copy 2 is always instant. Tap each line on Copy 2 that changed.
   - Going back is a request to Records: the Copy 1 tab reads "Request it".
     A requisition panel covers the top of the form (it sits on top, so
     nothing moves), three small stamps land one by one, a comment from
     Records appears, and Copy 1 arrives after 3 s, then 4 s, then 5 s.
     "Never mind" withdraws the request and stays on Copy 2. While waiting,
     the form, Undo and Hint cannot be tapped.
   - A found line shows what Copy 1 said under it ("Was: On"); the space for
     that is kept from the start, so nothing changes height.
   Both copies are on the page at once, stacked in the same place; flipping
   only switches which one is visible, so the page never changes height.
   The seven lines and the five changes are fixed once per play from the
   seed (js/engine.js, frozen) and copied once into this puzzle's state;
   nothing is ever recomputed on a flip. */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, F = C.fieldcopy, esc = B.esc;
  var WAITS = [3000, 4000, 5000];

  function st() {
    var b = B.state.batch;
    if (!B.state.puzzle.fieldcopy) {
      var form = F.forms[b.fieldcopy.formIndex];
      B.state.puzzle.fieldcopy = {
        found: [], view: 1, matchN: 0, hinted: null,
        got: 0,          // how many times Copy 1 has been retrieved (sets the wait)
        asked: 0,        // how many requests were filed (picks the comment)
        seenCopy1: false, waiting: false,
        form: form,
        // the frozen snapshot every screen draws from
        lines: Object.freeze(b.fieldcopy.shown.map(function (x) {
          var f = form.fields[x.field];
          return Object.freeze({ field: x.field, changed: x.changed, label: f.label, orig: f.orig, now: x.changed ? f.field : f.orig, joke: f.joke });
        }))
      };
    }
    var s = B.state.puzzle.fieldcopy;
    s.total = s.lines.filter(function (x) { return x.changed; }).length;
    if (B.state.filed.fieldcopy && s.found.length < s.total) s.found = s.lines.filter(function (x) { return x.changed; }).map(function (x) { return x.field; });
    return s;
  }
  function lineOf(s, fi) { return s.lines.filter(function (y) { return y.field === fi; })[0]; }

  // A found line keeps its height: the changed value gets the red ring and
  // the "Was:" line (always there, hidden until found) becomes visible.
  function lineInner(x, val, found, withWas) {
    return '<span class="fl">' + esc(x.label) + '</span><span class="fv">' + '<span class="val">' + esc(val) + "</span>" +
      (withWas ? '<span class="was" aria-hidden="true">' + esc(F.was + " " + x.orig) + "</span>" : '<span class="was" aria-hidden="true"></span>') +
      '<span class="sr">' + esc(found ? " " + F.foundSr + " " + F.copy1Said + " " + x.orig + "." : "") + "</span></span>";
  }
  function counter(s) { return B.fmt(F.counter, { N: s.found.length, T: s.total }); }
  function solved(s) { return s.found.length >= s.total; }

  function stampsHtml() {
    return F.waitStamps.map(function (w, i) {
      return '<span class="rws" data-n="' + i + '">' + B.A.stamp(w, { fs: 34, seed: i + 11 }) + "</span>";
    }).join("");
  }

  function render() {
    var s = st(), done = solved(s);
    if (done) s.view = 2;
    s.waiting = false;
    B.setBand(F.title, "");
    var l1 = s.lines.map(function (x) {
      return '<div class="fline">' + lineInner(x, x.orig, false, false) + "</div>";
    }).join("");
    var l2 = s.lines.map(function (x) {
      var found = s.found.indexOf(x.field) >= 0;
      return '<button type="button" class="fline' + (found ? " found" : "") + '" data-f="' + x.field + '" aria-pressed="' + found + '">' + lineInner(x, x.now, found, true) + "</button>";
    }).join("");
    var html =
      '<div class="shead"><div><p class="kicker">' + esc(s.form.no) + '</p><h2 class="fctitle">' + esc(s.form.title) + "</h2></div>" + B.dd1Html("fieldcopy") + "</div>" +
      '<div class="fcsticky" id="fcsticky">' +
        '<div class="tabs" role="group" aria-label="' + esc(F.flipLabel) + '">' +
          '<button type="button" class="tab t1" data-copy="1" aria-pressed="false"><span class="tn">' + esc(F.copy1Tab) + '</span><span class="ts" id="t1sub">' + esc(F.copy1Sub) + "</span></button>" +
          '<button type="button" class="tab t2" data-copy="2" aria-pressed="false"><span class="tn">' + esc(F.copy2Tab) + '</span><span class="ts" id="fcCount">' + esc(counter(s)) + "</span></button>" +
        "</div>" + B.msgHtml(done ? F.solvedMsg : (s.view === 1 ? (s.seenCopy1 ? F.copy1Again : F.copy1Msg) : F.instruction)) +
        '<div class="reqwait" id="reqWait" hidden>' +
          '<p class="rwt">' + esc(F.waitTitle) + '</p><p class="rwl">' + esc(F.waitLine) + "</p>" +
          '<div class="rwstamps" aria-hidden="true">' + stampsHtml() + "</div>" +
          '<p class="rwc" id="rwComment"></p>' +
          '<button type="button" class="rwno" id="neverBtn">' + esc(F.neverMind) + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="lighttable"><div class="stack" id="stack" data-view="' + s.view + '">' +
        '<div class="form copy1" role="region" aria-label="' + esc(F.copy1Head) + '"><div class="fhead"><span class="which">' + esc(F.copy1Head) + '</span><span class="fnote">' + esc(F.copy1Note) + "</span></div>" + l1 + "</div>" +
        '<div class="form copy2" role="region" aria-label="' + esc(F.copy2Head) + '"><div class="fhead"><span class="which">' + esc(F.copy2Head) + '</span><span class="fnote">' + esc(F.copy2Note) + "</span></div>" + l2 + "</div>" +
      "</div></div>" +
      '<div id="solvedSlot">' + (done ? solvedHtml(s, false) : "") + "</div>";
    B.show(html, { name: "fieldcopy" });
    setView(s.view, true);
    B.on("[data-f]", function () { tap(parseInt(this.getAttribute("data-f"), 10)); });
    B.on("[data-copy]", function () { tabTap(parseInt(this.getAttribute("data-copy"), 10)); });
    B.on("#neverBtn", neverMind);
    B.onLeave(function () { stopWait(); });
    B.wireDD1();
  }
  function solvedHtml(s, slam) {
    return '<div class="solvedbox" id="solved"><div class="lbl">' + esc(s.form.no + " · " + s.form.title) + "</div>" + B.stampHtml(F.stamp, slam, -5) + "<p>" + esc(s.form.ending) + "</p></div>";
  }
  function barFor(s) {
    if (solved(s)) B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", id: "nextBtn", act: function () { B.next(); } }]);
    else if (s.view === 1) B.setBar([B.trayButton, { label: F.inspect, cls: "primary", id: "inspectBtn", act: function () { toCopy2(); } }]);
    else B.setBar([B.trayButton, { label: C.ui.undo, id: "undoBtn", act: undo }, { label: C.ui.hint, id: "hintBtn", act: function (btn) { B.armHint(btn, hint); } }]);
  }
  // Show one copy. Only the visible copy can be reached by keyboard or screen reader.
  function setView(v, first) {
    var s = st(); s.view = v;
    var stack = document.getElementById("stack"); if (!stack) return;
    stack.setAttribute("data-view", String(v));
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (t) { t.setAttribute("aria-pressed", String(t.getAttribute("data-copy") === String(v))); });
    var t1 = document.querySelector('[data-copy="1"]'), sub = document.getElementById("t1sub"), done = solved(s);
    var asks = v === 2 && !done;
    sub.textContent = asks ? F.copy1Request : F.copy1Sub;
    if (asks) t1.setAttribute("aria-label", F.copy1RequestLabel); else t1.removeAttribute("aria-label");
    t1.classList.toggle("ask", asks);
    if (done) t1.setAttribute("aria-disabled", "true");
    Array.prototype.forEach.call(document.querySelectorAll("[data-f]"), function (el) { el.tabIndex = v === 2 ? 0 : -1; });
    var m = document.getElementById("msg");
    if (m && !done) { m.setAttribute("data-default", v === 1 ? (s.seenCopy1 ? F.copy1Again : F.copy1Msg) : F.instruction); if (!first) B.sayDefault(); }
    if (v === 1) s.seenCopy1 = true;
    barFor(s);
  }
  function tabTap(v) {
    var s = st();
    if (s.waiting || solved(s)) return;
    if (v === 2) { if (s.view !== 2) toCopy2(); return; }
    if (s.view === 2) request();
  }
  function toCopy2() {
    var s = st(); if (s.waiting) return;
    s.hinted = null; clearHint();
    setView(2);
    B.announce(F.nowCopy2);
  }

  /* ---------------- the wait for Copy 1 ---------------- */
  var timers = [];
  function stopWait() { timers.forEach(clearTimeout); timers = []; var s = B.state.puzzle.fieldcopy; if (s) s.waiting = false; }
  function setWaiting(on) {
    var w = document.getElementById("reqWait"), stack = document.getElementById("stack"), sticky = document.getElementById("fcsticky");
    if (w) w.hidden = !on;
    if (stack) stack.classList.toggle("waiting", on);
    if (sticky) sticky.classList.toggle("waiting", on);
    ["undoBtn", "hintBtn"].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = on; });
    document.body.setAttribute("data-fc-wait", on ? "1" : "");
  }
  function request() {
    var s = st();
    if (s.waiting) return;
    s.waiting = true; s.hinted = null; clearHint();
    var ms = WAITS[Math.min(s.got, WAITS.length - 1)];
    var k = (B.state.batch.seed + s.asked) % F.backComments.length; // consecutive requests always differ
    s.asked++;
    var comment = F.backComments[k];
    document.getElementById("rwComment").textContent = comment;
    Array.prototype.forEach.call(document.querySelectorAll(".rws"), function (e) { e.classList.remove("on"); });
    setWaiting(true);
    document.body.setAttribute("data-fc-comment", comment);
    document.body.setAttribute("data-fc-wait-ms", String(ms));
    B.announce(F.waitSr + " " + comment);
    try { document.getElementById("neverBtn").focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
    [0.2, 0.5, 0.8].forEach(function (f, i) {
      timers.push(setTimeout(function () { var e = document.querySelector('.rws[data-n="' + i + '"]'); if (e) e.classList.add("on"); B.SND.tick(); }, Math.round(ms * f)));
    });
    timers.push(setTimeout(function () {
      if (!document.getElementById("stack")) return;
      stopWait(); setWaiting(false);
      s.got++;
      setView(1);
      B.SND.thunk();
      B.announce(F.waitDone);
    }, ms));
  }
  function neverMind() {
    var s = st(); if (!s.waiting) return;
    stopWait(); setWaiting(false);
    B.say(F.cancelled);
    try { document.querySelector('[data-copy="2"]').focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
  }

  /* ---------------- marking lines ---------------- */
  function clearHint() { Array.prototype.forEach.call(document.querySelectorAll(".fline.hinted"), function (e) { e.classList.remove("hinted"); }); }
  function updateLine(fi) {
    var s = st(), x = lineOf(s, fi), found = s.found.indexOf(fi) >= 0;
    var el = document.querySelector('[data-f="' + fi + '"]'); if (!el) return;
    el.innerHTML = lineInner(x, x.now, found, true);
    el.classList.toggle("found", found); el.setAttribute("aria-pressed", String(found));
    var c = document.getElementById("fcCount"); if (c) c.textContent = counter(s);
  }
  function tap(fi) {
    var s = st(), x = lineOf(s, fi);
    if (s.waiting || s.view !== 2 || solved(s)) return;
    if (s.found.indexOf(fi) >= 0) return;
    if (!x.changed) { B.say(F.matchLines[s.matchN++ % F.matchLines.length]); return; }
    s.found.push(fi); s.hinted = null; clearHint();
    updateLine(fi);
    if (solved(s)) return solve();
    B.SND.tick();
    B.say(F.copy1Said + " " + x.orig + ". " + x.joke, "found", x.label, true);
  }
  function solve() {
    var s = st(), last = lineOf(s, s.found[s.found.length - 1]);
    B.markFiled("fieldcopy");
    var slot = document.getElementById("solvedSlot");
    slot.innerHTML = solvedHtml(s, true);
    var m = document.getElementById("msg"); if (m) m.setAttribute("data-default", F.solvedMsg);
    B.say(F.copy1Said + " " + last.orig + ". " + last.joke, "found", last.label, true);
    setView(2, true);
    B.announce(F.stamp + ". " + s.form.ending);
    B.lock(500);
    B.reveal(document.getElementById("solved"));
  }
  function undo() {
    var s = st();
    if (s.waiting) return;
    if (!s.found.length || solved(s)) return B.say(C.ui.nothingToUndo);
    var fi = s.found.pop(); updateLine(fi); B.say(counter(s) + ".");
  }
  function hint() {
    var s = st(); if (s.waiting) return;
    var left = s.lines.filter(function (x) { return x.changed && s.found.indexOf(x.field) < 0; });
    if (!left.length) return;
    var pick = left[(s.found.length * 3 + B.state.batch.seed) % left.length];
    s.hinted = pick.field; clearHint();
    if (s.view !== 2) setView(2);
    var el = document.querySelector('[data-f="' + pick.field + '"]'); if (el) el.classList.add("hinted");
    B.say(B.fmt(F.hint, { LABEL: pick.label }), "hintn");
    B.reveal(el, "ifneeded");
  }

  B.screens.fieldcopy = function () { render(); };
})();
