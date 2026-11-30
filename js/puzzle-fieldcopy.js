/* Puzzle: Inspection of Field Copy. One form on a light table with two tabs,
   Copy 1 (original, blue onion-skin, read only) and Copy 2 (field, white,
   red header). Tap each line on Copy 2 that changed.
   Both copies are on the page at once, stacked in the same place; flipping
   only switches which one is visible, so the page never changes height.
   A tap changes only the line tapped. */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, F = C.fieldcopy, esc = B.esc;

  function st() {
    var b = B.state.batch;
    if (!B.state.puzzle.fieldcopy) B.state.puzzle.fieldcopy = { found: [], view: 2, matchN: 0, hinted: null };
    var s = B.state.puzzle.fieldcopy;
    s.form = F.forms[b.fieldcopy.formIndex]; s.shown = b.fieldcopy.shown;
    s.total = s.shown.filter(function (x) { return x.changed; }).length;
    if (B.state.filed.fieldcopy && s.found.length < s.total) s.found = s.shown.filter(function (x) { return x.changed; }).map(function (x) { return x.field; });
    return s;
  }

  // A found line keeps its height: only the changed value gets the red ring.
  // What Copy 1 said and the joke go to the message strip above the form.
  function lineInner(f, val, found) {
    return '<span class="fl">' + esc(f.label) + '</span><span class="fv">' + '<span class="val">' + esc(val) + "</span>" +
      '<span class="sr">' + esc(found ? " " + F.foundSr + " " + F.copy1Said + " " + f.orig + "." : "") + "</span></span>";
  }
  function counter(s) { return B.fmt(F.counter, { N: s.found.length, T: s.total }); }

  function render() {
    var s = st(), form = s.form, solved = s.found.length >= s.total;
    if (solved) s.view = 2;
    B.setBand(F.title, "");
    var l1 = s.shown.map(function (x) {
      var f = form.fields[x.field];
      return '<button type="button" class="fline" data-c1="' + x.field + '" tabindex="-1">' + lineInner(f, f.orig, false) + "</button>";
    }).join("");
    var l2 = s.shown.map(function (x) {
      var f = form.fields[x.field], found = s.found.indexOf(x.field) >= 0, val = x.changed ? f.field : f.orig;
      return '<button type="button" class="fline' + (found ? " found" : "") + '" data-f="' + x.field + '" aria-pressed="' + found + '">' + lineInner(f, val, found) + "</button>";
    }).join("");
    var html =
      '<div class="shead"><div><p class="kicker">' + esc(form.no) + '</p><h2 class="fctitle">' + esc(form.title) + "</h2></div>" + B.dd1Html("fieldcopy") + "</div>" +
      '<div class="fcsticky">' +
        '<div class="tabs" role="group" aria-label="' + esc(F.flipLabel) + '">' +
          '<button type="button" class="tab t1" data-copy="1" aria-pressed="false"><span class="tn">' + esc(F.copy1Tab) + '</span><span class="ts">' + esc(F.copy1Sub) + "</span></button>" +
          '<button type="button" class="tab t2" data-copy="2" aria-pressed="true"><span class="tn">' + esc(F.copy2Tab) + '</span><span class="ts" id="fcCount">' + esc(counter(s)) + "</span></button>" +
        "</div>" + B.msgHtml(solved ? F.solvedMsg : F.instruction) +
      "</div>" +
      '<div class="lighttable"><div class="stack" id="stack" data-view="2">' +
        '<div class="form copy1" role="region" aria-label="' + esc(F.copy1Head) + '"><div class="fhead"><span class="which">' + esc(F.copy1Head) + '</span><span class="fnote">' + esc(F.copy1Note) + "</span></div>" + l1 + "</div>" +
        '<div class="form copy2" role="region" aria-label="' + esc(F.copy2Head) + '"><div class="fhead"><span class="which">' + esc(F.copy2Head) + '</span><span class="fnote">' + esc(F.copy2Note) + "</span></div>" + l2 + "</div>" +
      "</div></div>" +
      '<div id="solvedSlot">' + (solved ? solvedHtml(s, false) : "") + "</div>";
    B.show(html, { name: "fieldcopy" });
    setView(s.view);
    barFor(solved);
    B.on("[data-f]", function () { tap(parseInt(this.getAttribute("data-f"), 10)); });
    B.on("[data-c1]", function () { B.say(F.onCopy1); });
    B.on("[data-copy]", function () { flip(parseInt(this.getAttribute("data-copy"), 10)); });
    B.wireDD1();
  }
  function solvedHtml(s, slam) {
    return '<div class="solvedbox" id="solved"><div class="lbl">' + esc(s.form.no + " · " + s.form.title) + "</div>" + B.stampHtml(F.stamp, slam, -5) + "<p>" + esc(s.form.ending) + "</p></div>";
  }
  function barFor(solved) {
    if (solved) B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", id: "nextBtn", act: function () { B.next(); } }]);
    else B.setBar([B.trayButton, { label: C.ui.undo, id: "undoBtn", act: undo }, { label: C.ui.hint, id: "hintBtn", act: function (btn) { B.armHint(btn, hint); } }]);
  }
  function setView(v) {
    var s = st(); s.view = v;
    var stack = document.getElementById("stack"); if (!stack) return;
    stack.setAttribute("data-view", String(v));
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (t) { t.setAttribute("aria-pressed", String(t.getAttribute("data-copy") === String(v))); });
    // Only the visible copy can be reached by keyboard or screen reader.
    Array.prototype.forEach.call(document.querySelectorAll("[data-c1]"), function (el) { el.tabIndex = v === 1 ? 0 : -1; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-f]"), function (el) { el.tabIndex = v === 2 ? 0 : -1; });
  }
  function flip(v) {
    var s = st();
    if (s.found.length >= s.total && v === 1) return;
    s.hinted = null; clearHint();
    setView(v);
    B.say(v === 1 ? F.nowCopy1 : F.nowCopy2);
  }
  function clearHint() { Array.prototype.forEach.call(document.querySelectorAll(".fline.hinted"), function (e) { e.classList.remove("hinted"); }); }
  function updateLine(fi) {
    var s = st(), x = s.shown.filter(function (y) { return y.field === fi; })[0], f = s.form.fields[fi], found = s.found.indexOf(fi) >= 0;
    var el = document.querySelector('[data-f="' + fi + '"]'); if (!el) return;
    el.innerHTML = lineInner(f, x.changed ? f.field : f.orig, found);
    el.classList.toggle("found", found); el.setAttribute("aria-pressed", String(found));
    var c = document.getElementById("fcCount"); if (c) c.textContent = counter(s);
  }

  function tap(fi) {
    var s = st(), x = s.shown.filter(function (y) { return y.field === fi; })[0];
    if (s.found.length >= s.total) return;
    if (s.found.indexOf(fi) >= 0) return;
    if (!x.changed) { B.say(F.matchLines[s.matchN++ % F.matchLines.length]); return; }
    s.found.push(fi); s.hinted = null; clearHint();
    updateLine(fi);
    if (s.found.length >= s.total) return solve();
    B.SND.tick();
    var f = s.form.fields[fi];
    B.say(F.copy1Said + " " + f.orig + ". " + f.joke, "found", f.label, true);
  }
  function solve() {
    var s = st(), last = s.form.fields[s.found[s.found.length - 1]];
    B.markFiled("fieldcopy");
    var slot = document.getElementById("solvedSlot");
    slot.innerHTML = solvedHtml(s, true);
    B.say(F.copy1Said + " " + last.orig + ". " + last.joke, "found", last.label, true);
    barFor(true);
    B.announce(F.stamp + ". " + s.form.ending);
    B.lock(500);
    B.reveal(document.getElementById("solved"));
  }
  function undo() {
    var s = st();
    if (!s.found.length || s.found.length >= s.total) return B.say(C.ui.nothingToUndo);
    var fi = s.found.pop(); updateLine(fi); B.say(counter(s) + ".");
  }
  function hint() {
    var s = st(), left = s.shown.filter(function (x) { return x.changed && s.found.indexOf(x.field) < 0; });
    if (!left.length) return;
    var pick = left[(s.found.length * 3 + B.state.batch.seed) % left.length];
    s.hinted = pick.field; clearHint();
    if (s.view !== 2) setView(2);
    var el = document.querySelector('[data-f="' + pick.field + '"]'); if (el) el.classList.add("hinted");
    B.say(B.fmt(F.hint, { LABEL: s.form.fields[pick.field].label }), "hintn");
    B.reveal(el, "ifneeded");
  }

  B.screens.fieldcopy = function () { render(); };
})();
