/* Puzzle: Inspection of Field Copy. One form on a light table with a FLIP
   control between Copy 1 (original) and Copy 2 (field). Tap each line on
   Copy 2 that changed. No penalty for a wrong tap beyond a gentle line. */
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

  function render(opts) {
    var s = st(), form = s.form, solved = s.found.length >= s.total, copy1 = s.view === 1 && !solved;
    B.setBand(F.title, "");
    var lines = s.shown.map(function (x) {
      var f = form.fields[x.field], found = s.found.indexOf(x.field) >= 0;
      var val = copy1 ? f.orig : (x.changed ? f.field : f.orig);
      var inner = '<span class="fl">' + esc(f.label) + '</span><span class="fv">' + (found ? '<span class="val">' + esc(val) + "</span>" : esc(val)) +
        (found ? '<span class="was">' + esc(F.copy1Said + " " + f.orig) + '</span><span class="jk">' + esc(f.joke) + "</span>" : "") + "</span>";
      return '<button type="button" class="fline' + (found && !copy1 ? " found" : "") + (s.hinted === x.field && !found ? " hinted" : "") + '" data-f="' + x.field + '">' + inner + "</button>";
    }).join("");
    var counter = B.fmt(F.counter, { N: s.found.length, T: s.total });
    var solvedBox = solved ? '<div class="solvedbox" id="solved"><div class="lbl">' + esc(form.no + " · " + form.title) + "</div>" + B.stampHtml(F.stamp, opts && opts.slam, -5) + "<p>" + esc(form.ending) + "</p></div>" : "";
    var html = solvedBox +
      (solved ? "" : '<p class="kicker">' + esc(form.no + " · " + form.title) + '</p><p class="instr">' + esc(F.instruction) + "</p>") +
      '<div class="strip perchline">' + B.dd1Html("fieldcopy") + '<div class="lightedge"><span id="fcCount">' + esc(counter) + '</span><span class="lamp" aria-hidden="true"></span></div></div>' +
      '<div class="lighttable"><div class="form' + (copy1 ? " copy1" : "") + '"><div class="fhead"><span class="which">' + esc(copy1 ? F.copy1 : F.copy2) + "</span>" + esc(form.no + " · " + form.title) + "</div>" + lines + "</div></div>" +
      '<div class="notice" id="fcNote" aria-live="polite"></div>';
    B.show(html, { name: "fieldcopy", keepScroll: opts && opts.keepScroll, lock: opts && opts.lock });
    if (solved) {
      B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", act: function () { B.next(); } }], "two");
    } else {
      // FLIP lives in the sticky bar so it is always under the thumb.
      var bar = document.getElementById("bar");
      B.setBar([
        { label: F.copy1, cls: "flipbtn" + (s.view === 1 ? " primary" : ""), act: function () { s.view = 1; s.hinted = null; render({ keepScroll: true, lock: 150 }); } },
        { label: F.copy2, cls: "flipbtn" + (s.view === 2 ? " primary" : ""), act: function () { s.view = 2; render({ keepScroll: true, lock: 150 }); } },
        B.trayButton,
        { label: C.ui.undo, act: undo },
        { label: C.ui.hint, act: function (btn) { B.armHint(btn, hint); } }
      ], "fc");
      Array.prototype.forEach.call(bar.querySelectorAll(".flipbtn"), function (el, i) { el.setAttribute("aria-pressed", String(s.view === i + 1)); });
    }
    B.on("[data-f]", function () { tap(parseInt(this.getAttribute("data-f"), 10)); });
    B.wireDD1();
  }

  function note(t, kind) { var n = document.getElementById("fcNote"); if (n) { n.textContent = t; n.className = "notice" + (kind ? " hintn" : ""); } B.toast(t, null, kind); }

  function tap(fi) {
    var s = st(), x = s.shown.filter(function (y) { return y.field === fi; })[0];
    if (s.found.length >= s.total) return;
    if (s.view === 1) return note(F.onCopy1);
    if (s.found.indexOf(fi) >= 0) return;
    if (!x.changed) { note(F.matchLines[s.matchN++ % F.matchLines.length]); return; }
    s.found.push(fi); s.hinted = null;
    var f = s.form.fields[fi];
    if (s.found.length >= s.total) { B.markFiled("fieldcopy"); render({ slam: true }); B.announce(F.stamp + ". " + s.form.ending); return; }
    B.SND.tick();
    render({ keepScroll: true, lock: 120 });
    note(f.label + ". " + F.copy1Said + " " + f.orig + ". " + f.joke);
  }
  function undo() {
    var s = st();
    if (!s.found.length || s.found.length >= s.total) return note(C.ui.nothingToUndo);
    s.found.pop(); render({ keepScroll: true, lock: 120 });
  }
  function hint() {
    var s = st(), left = s.shown.filter(function (x) { return x.changed && s.found.indexOf(x.field) < 0; });
    if (!left.length) return;
    var pick = left[(s.found.length * 3 + B.state.batch.seed) % left.length];
    s.hinted = pick.field; s.view = 2;
    render({ keepScroll: true, lock: 120 });
    var el = document.querySelector('[data-f="' + pick.field + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center" });
    note(B.fmt(F.hint, { LABEL: s.form.fields[pick.field].label }), "hintt");
  }

  B.screens.fieldcopy = function () { render({}); };
})();
