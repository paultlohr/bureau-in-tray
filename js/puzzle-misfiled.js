/* Puzzle: Misfiled Items. Sixteen index cards in a steel cabinet, four
   drawers. Tap four that belong in one drawer, then File. A wrong four gets
   a kind line in the cabinet's message strip; nothing is counted.
   A filed card leaves an empty slot, so the other cards never move. A filed
   drawer is added below the cards with its label, items and line. When all
   four are filed the stamp lands where the cards were, in the same space. */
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
  // A filed drawer is a closed drawer front with its label; tap it to open
  // it and see what went in. Four fronts are reserved from the start, so a
  // new drawer never pushes anything.
  function drawerHtml(id, isNew) {
    var d = E.drawerById(M, id), s = st();
    var its = s.board.tiles.filter(function (t) { return t.drawer === id; }).map(function (t) { return t.t; }).join(" · ");
    return '<details class="drawer' + (isNew ? " new" : "") + '" data-drawer="' + id + '"><summary class="holder">' + esc(d.label) + '</summary><div class="its">' + esc(its) + '</div><div class="ln">' + esc(d.line) + '</div></details>';
  }
  function drawersHtml(s) {
    var out = s.found.map(function (id) { return drawerHtml(id, false); });
    while (out.length < 4) out.push('<div class="drawer empty" aria-hidden="true"></div>');
    return out.join("");
  }
  function putDrawer(id) {
    var slot = document.querySelector("#drawers .drawer.empty"); if (!slot) return;
    var tmp = document.createElement("div"); tmp.innerHTML = drawerHtml(id, true); slot.parentNode.replaceChild(tmp.firstChild, slot);
  }
  function tileHtml(t, i, s) {
    if (s.found.indexOf(t.drawer) >= 0) return '<span class="tile gone" data-slot="' + i + '" aria-hidden="true"></span>';
    var sel = s.sel.indexOf(i) >= 0;
    return '<button type="button" class="tile' + (sel ? " sel" : "") + '" data-t="' + i + '" aria-pressed="' + sel + '">' + esc(t.t) + "</button>";
  }
  function solvedHtml(s, slam) {
    return '<div class="solvedbox" id="solved"><div class="lbl">' + esc(M.solvedLabel) + "</div>" + B.stampHtml(M.stamp, slam, -4) + "<p>" + esc(M.endings[s.board.endingIndex]) + "</p></div>";
  }

  function render() {
    var s = st(), solved = s.found.length >= 4;
    B.setBand(M.title, "");
    var tiles = s.board.tiles.map(function (t, i) { return tileHtml(t, i, s); }).join("");
    var html =
      '<div class="cab">' +
        '<div class="cabhead">' + B.msgHtml(solved ? M.solvedMsg : M.instruction, "cabmsg") + B.dd1Html("misfiled") + "</div>" +
        '<div class="desk' + (solved ? " done" : "") + '" id="desk">' + (solved ? solvedHtml(s, false) : '<div class="tiles" id="tiles">' + tiles + "</div>") + "</div>" +
      "</div>" +
      '<p class="drawerslbl">' + esc(M.drawersLabel) + '</p><div class="drawers" id="drawers">' + drawersHtml(s) + "</div>";
    B.show(html, { name: "misfiled" });
    barFor(solved);
    B.on("[data-t]", function () { toggle(parseInt(this.getAttribute("data-t"), 10)); });
    B.wireDD1();
  }
  function barFor(solved) {
    var s = st();
    if (solved) B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", id: "nextBtn", act: function () { B.next(); } }]);
    else B.setBar([B.trayButton, { label: C.ui.undo, id: "undoBtn", act: undo }, { label: C.ui.hint, id: "hintBtn", act: function (btn) { B.armHint(btn, hint); } },
      { label: M.fileButton, cls: "primary", id: "fileBtn", disabled: s.sel.length !== 4, act: file }]);
  }
  function syncTile(i) {
    var s = st(), el = document.querySelector('[data-t="' + i + '"]'), on = s.sel.indexOf(i) >= 0;
    if (el) { el.classList.toggle("sel", on); el.setAttribute("aria-pressed", String(on)); }
    var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = s.sel.length !== 4;
  }
  function clearHint() { Array.prototype.forEach.call(document.querySelectorAll(".tile.hinted"), function (e) { e.classList.remove("hinted"); }); st().hinted = null; }

  function toggle(i) {
    var s = st(), k = s.sel.indexOf(i);
    if (k >= 0) { s.sel.splice(k, 1); s.undo.push({ t: "desel", i: i }); }
    else { if (s.sel.length >= 4) { return B.say(M.fourAlready); } s.sel.push(i); s.undo.push({ t: "sel", i: i }); }
    syncTile(i);
  }
  // Put a drawer's four cards back on the desk, or take them off, in place.
  function setGone(id, gone) {
    var s = st();
    s.board.tiles.forEach(function (t, i) {
      if (t.drawer !== id) return;
      var cur = document.querySelector('[data-t="' + i + '"]') || document.querySelector('.tile[data-slot="' + i + '"]');
      var tmp = document.createElement("div"); tmp.innerHTML = gone ? '<span class="tile gone" data-slot="' + i + '" aria-hidden="true"></span>' : tileHtml(t, i, s);
      var nu = tmp.firstChild;
      if (cur) cur.parentNode.replaceChild(nu, cur);
      if (!gone) B.on("[data-t='" + i + "']", function () { toggle(i); }, nu.parentNode);
    });
  }
  function markSlots() {
    // remember which slot is which, so Undo can put a card back in its own place
    var tiles = document.querySelectorAll("#tiles > .tile");
    Array.prototype.forEach.call(tiles, function (el, i) { if (el.classList.contains("gone")) el.setAttribute("data-slot", i); });
  }
  function file() {
    var s = st(); if (s.sel.length !== 4) return;
    var tiles = s.sel.map(function (i) { return s.board.tiles[i]; }), counts = {};
    tiles.forEach(function (t) { counts[t.drawer] = (counts[t.drawer] || 0) + 1; });
    var best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    if (counts[best] === 4) {
      s.found.push(best); s.undo.push({ t: "file", d: best, sel: s.sel.slice() }); s.sel = []; clearHint();
      var d = E.drawerById(M, best);
      if (s.found.length >= 4) return solve(best);
      B.SND.thunk();
      setGone(best, true); markSlots();
      putDrawer(best);
      var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = true;
      B.say(d.line, "found", d.label, true);
      B.lock(250);
    } else if (counts[best] === 3) {
      B.say(M.threeRight[s.threeN++ % M.threeRight.length]);
    } else {
      B.say(M.wrong[s.wrongN++ % M.wrong.length]);
    }
  }
  function solve(last) {
    var s = st();
    B.markFiled("misfiled");
    var desk = document.getElementById("desk");
    desk.style.minHeight = desk.offsetHeight + "px";       // the stamp takes the cards' place, same height
    desk.innerHTML = solvedHtml(s, true); desk.classList.add("done");
    putDrawer(last);
    var dl = E.drawerById(M, last);
    B.say(dl.line, "found", dl.label, true);
    barFor(true);
    B.announce(M.stamp + ". " + M.endings[s.board.endingIndex]);
    B.lock(500);
    B.reveal(document.getElementById("solved"), "ifneeded");
  }
  function undo() {
    var s = st(), u = s.undo.pop();
    clearHint();
    if (!u) return B.say(C.ui.nothingToUndo);
    if (u.t === "sel") { s.sel.splice(s.sel.indexOf(u.i), 1); syncTile(u.i); }
    else if (u.t === "desel") { if (s.sel.length < 4) { s.sel.push(u.i); syncTile(u.i); } }
    else if (u.t === "file") {
      s.found.pop(); s.sel = u.sel;
      var dr = document.querySelector('[data-drawer="' + u.d + '"]');
      if (dr) { var e = document.createElement("div"); e.className = "drawer empty"; e.setAttribute("aria-hidden", "true"); var drs = document.getElementById("drawers"); dr.remove(); drs.appendChild(e); }
      setGone(u.d, false);
      var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = s.sel.length !== 4;
    }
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
    clearHint(); s.hinted = i;
    var el = document.querySelector('[data-t="' + i + '"]'); if (el) el.classList.add("hinted");
    B.say(B.fmt(M.hint, { TILE: s.board.tiles[i].t }), "hintn");
  }

  B.screens.misfiled = function () { render(); };
})();
