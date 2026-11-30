/* Puzzle: Misfiled Items. Sixteen index cards, four drawers. Tap four that
   belong in one drawer, then File. A wrong four gets a kind line; nothing is
   counted. Found drawers slide into the cabinet with their label and line. */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, M = C.misfiled, E = B.E, esc = B.esc;

  function st() {
    if (!B.state.puzzle.misfiled) B.state.puzzle.misfiled = { sel: [], found: [], undo: [], hinted: null, wrongN: 0, threeN: 0 };
    var s = B.state.puzzle.misfiled, b = B.state.batch.misfiled;
    s.board = b;
    if (B.state.filed.misfiled && s.found.length < 4) s.found = b.drawers.slice();
    return s;
  }
  function drawerHtml(id, isNew, withLine) {
    var d = E.drawerById(M, id), s = st();
    var its = s.board.tiles.filter(function (t) { return t.drawer === id; }).map(function (t) { return t.t; }).join(" · ");
    return '<div class="drawer' + (isNew ? " new" : "") + '"><div class="holder">' + esc(d.label) + '</div><div class="its">' + esc(its) + "</div>" + (withLine ? '<div class="ln">' + esc(d.line) + "</div>" : "") + '<span class="pull" aria-hidden="true"></span></div>';
  }

  function render(opts) {
    opts = opts || {};
    var s = st(), solved = s.found.length >= 4;
    B.setBand(M.title, "");
    var boxes = [0, 1, 2, 3].map(function (i) { return "<i" + (i < s.found.length ? ' class="on"' : "") + "></i>"; }).join("");
    var tiles = s.board.tiles.map(function (t, i) {
      if (s.found.indexOf(t.drawer) >= 0) return "";
      var sel = s.sel.indexOf(i) >= 0;
      return '<button type="button" class="tile' + (sel ? " sel" : "") + (s.hinted === i ? " hinted" : "") + '" data-t="' + i + '" aria-pressed="' + sel + '">' + esc(t.t) + "</button>";
    }).join("");
    var drawers = s.found.map(function (id, k) { return drawerHtml(id, opts.newDrawer && k === s.found.length - 1, solved); }).join("");
    var solvedBox = solved ? '<div class="solvedbox" id="solved"><div class="lbl">' + esc(M.solvedLabel) + "</div>" + B.stampHtml(M.stamp, opts.slam, -4) + "<p>" + esc(M.endings[s.board.endingIndex]) + "</p></div>" : "";
    var html = solvedBox +
      (solved ? "" : '<p class="instr">' + esc(M.instruction) + "</p>") +
      (solved ? "" : '<div class="strip perchline">' + B.dd1Html("misfiled") + '<div class="cabtop"><span>' + esc(M.drawersFiled) + '</span><span class="boxes" aria-label="' + esc(M.drawersFiled + ": " + s.found.length + " of 4") + '">' + boxes + '</span></div><div class="tiles">' + tiles + "</div></div>") +
      '<div class="notice" id="mfNote"></div>' +
      '<div class="drawers">' + drawers + "</div>";
    B.show(html, { name: "misfiled", keepScroll: opts.keepScroll, lock: opts.lock });
    if (solved) {
      B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", act: function () { B.next(); } }], "two");
    } else {
      B.setBar([B.trayButton, { label: C.ui.undo, act: undo }, { label: C.ui.hint, act: function (btn) { B.armHint(btn, hint); } },
        { label: M.fileButton, cls: "primary", id: "fileBtn", disabled: s.sel.length !== 4, act: file }], "four");
    }
    B.on("[data-t]", function () { toggle(parseInt(this.getAttribute("data-t"), 10)); });
    B.wireDD1();
    if (opts.note) note(opts.note, opts.noteTitle);
  }
  function note(t, title, kind) { var n = document.getElementById("mfNote"); if (n) { n.innerHTML = (title ? "<b>" + esc(title) + "</b>" : "") + esc(t); n.className = "notice" + (kind === "hintt" ? " hintn" : ""); } B.toast(t, title, kind); }

  function toggle(i) {
    var s = st(), k = s.sel.indexOf(i);
    if (k >= 0) { s.sel.splice(k, 1); s.undo.push({ t: "desel", i: i }); }
    else { if (s.sel.length >= 4) { return note(M.instruction); } s.sel.push(i); s.undo.push({ t: "sel", i: i }); }
    // update in place (no re-render, so nothing moves under the finger)
    var el = document.querySelector('[data-t="' + i + '"]'), on = s.sel.indexOf(i) >= 0;
    if (el) { el.classList.toggle("sel", on); el.setAttribute("aria-pressed", String(on)); }
    var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = s.sel.length !== 4;
  }
  function file() {
    var s = st(); if (s.sel.length !== 4) return;
    var tiles = s.sel.map(function (i) { return s.board.tiles[i]; }), counts = {};
    tiles.forEach(function (t) { counts[t.drawer] = (counts[t.drawer] || 0) + 1; });
    var best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    if (counts[best] === 4) {
      s.found.push(best); s.undo.push({ t: "file", d: best, sel: s.sel.slice() }); s.sel = []; s.hinted = null;
      var d = E.drawerById(M, best);
      if (s.found.length >= 4) { B.markFiled("misfiled"); render({ slam: true }); B.announce(M.stamp + ". " + M.endings[s.board.endingIndex]); return; }
      B.SND.thunk();
      render({ keepScroll: true, newDrawer: true, note: d.line, noteTitle: d.label, lock: 200 });
    } else if (counts[best] === 3) {
      note(M.threeRight[s.threeN++ % M.threeRight.length]);
    } else {
      note(M.wrong[s.wrongN++ % M.wrong.length]);
    }
  }
  function undo() {
    var s = st(), u = s.undo.pop();
    if (!u) return note(C.ui.nothingToUndo);
    if (u.t === "sel") { s.sel.splice(s.sel.indexOf(u.i), 1); }
    else if (u.t === "desel") { if (s.sel.length < 4) s.sel.push(u.i); }
    else if (u.t === "file") { s.found.pop(); s.sel = u.sel; }
    render({ keepScroll: true, lock: 120 });
  }
  function hint() {
    var s = st();
    var left = s.board.drawers.filter(function (d) { return s.found.indexOf(d) < 0; });
    if (!left.length) return;
    // Prefer the drawer the player has already started on.
    var d = left[0], bestN = -1;
    left.forEach(function (id) { var n = s.sel.filter(function (i) { return s.board.tiles[i].drawer === id; }).length; if (n > bestN) { bestN = n; d = id; } });
    var cands = []; s.board.tiles.forEach(function (t, i) { if (t.drawer === d && s.sel.indexOf(i) < 0) cands.push(i); });
    if (!cands.length) return;
    var i = cands[(B.state.batch.seed + s.found.length) % cands.length];
    s.hinted = i;
    render({ keepScroll: true, lock: 120 });
    note(B.fmt(M.hint, { TILE: s.board.tiles[i].t }), null, "hintt");
  }

  B.screens.misfiled = function () { render({}); };
})();
