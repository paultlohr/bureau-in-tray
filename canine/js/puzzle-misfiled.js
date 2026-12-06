/* Puzzle: Misfiled Items, played as "occasions". Sixteen index cards in a
   steel cabinet; four slots at the top show the four occasions' plain names
   from the start (Bedtime, The car...). Tap the four items that belong to
   one occasion, then File. A right four leaves four empty places (nothing
   else moves) and stamps the occasion's full label onto its slot ("Requested
   after lights out"), with its line in the message strip. A wrong four gets
   a line that says how to do better; nothing is counted.
   Hint: first names an occasion to start with, then points at one item of
   it that fits no other occasion on this board (never a red herring).
   "Show me one" (offered until the player first files a set, then never
   again on this device): selects three items of one occasion and leaves
   the fourth to find. When all four are filed the stamp lands where the
   cards were, in the same space.
   Inside the code an occasion is still a "drawer" (ids, content keys). */
(function () {
  "use strict";
  var B = window.Bureau, C = B.C, M = C.misfiled, E = B.E, S = B.S, esc = B.esc;

  function st() {
    if (!B.state.puzzle.misfiled) B.state.puzzle.misfiled = { sel: [], found: [], undo: [], hinted: null, hintOcc: null, hintN: 0, wrongN: 0, threeN: 0, showOneUsed: false };
    var s = B.state.puzzle.misfiled, b = B.state.batch.misfiled;
    s.board = b;
    if (B.state.filed.misfiled && s.found.length < 4) s.found = b.drawers.slice();
    return s;
  }
  function learned() { return !!(B.state.mfLearned || S.get("mfLearned")); }
  function offerShowOne(s) { return !learned() && !s.showOneUsed && s.found.length === 0; }
  function nameOf(id) { return E.drawerById(M, id).name; }
  // inside a sentence: "Start with the car", not "Start with The car"
  function midName(id) { return nameOf(id).replace(/^The /, "the "); }

  /* ---------------- the four occasion slots ---------------- */
  // Every slot keeps one size, filed or not, so stamping a label moves nothing.
  function slotInner(id, filed) {
    var d = E.drawerById(M, id);
    return '<span class="on">' + esc(d.name) + '</span><span class="ol">' + (filed ? esc(d.label) : "") + "</span>";
  }
  function slotsHtml(s) {
    return s.board.drawers.map(function (id) {
      var f = s.found.indexOf(id) >= 0;
      return '<button type="button" class="occ' + (f ? " filed" : "") + '" data-occ="' + id + '">' + slotInner(id, f) + "</button>";
    }).join("");
  }
  function setSlot(id, filed, fresh) {
    var el = document.querySelector('[data-occ="' + id + '"]'); if (!el) return;
    el.innerHTML = slotInner(id, filed);
    el.classList.toggle("filed", filed);
    el.classList.toggle("fresh", !!(filed && fresh && !B.reduced));
    el.classList.remove("hinted");
  }
  function slotTap(id) {
    var s = st(), d = E.drawerById(M, id);
    if (s.found.indexOf(id) >= 0) B.say(d.line, "found", null, true);   // the label itself is stamped on the slot
    else B.say(B.fmt(M.slotOpen, { OCC: d.name }));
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
    s.hintOcc = null;
    B.band("misfiled");
    var tiles = s.board.tiles.map(function (t, i) { return tileHtml(t, i, s); }).join("");
    var html =
      '<div class="cab">' +
        '<div class="cabhead"><div><p class="formno">' + esc(window.WalkGame.C.shell.copy.misfiled) + '</p><p class="cabinstr">' + esc(M.instruction) + "</p></div>" + B.dd1Html("misfiled") + "</div>" +
        B.msgHtml(solved ? M.solvedMsg : (M.remark || window.WalkGame.C.shell.sortRemark), "cabmsg") +
        '<div class="occs" id="occs" role="group" aria-label="' + esc(M.occasionsLabel) + '">' + slotsHtml(s) + "</div>" +
        '<div class="desk' + (solved ? " done" : "") + '" id="desk">' + (solved ? solvedHtml(s, false) : '<div class="tiles" id="tiles">' + tiles + "</div>") + "</div>" +
      "</div>";
    B.show(html, { name: "misfiled", paper: "canary" });
    sizeMsg(s);
    barFor(solved);
    B.on("[data-t]", function () { toggle(parseInt(this.getAttribute("data-t"), 10)); });
    B.on("[data-occ]", function () { slotTap(this.getAttribute("data-occ")); });
    B.wireDD1();
  }
  // The typed note never truncates and never changes height: once per board it is
  // given the height of the tallest line it can show at this width (two lines at least).
  function sizeMsg(s) {
    var m = document.getElementById("msg"), t = m && m.querySelector(".mtxt"); if (!t) return;
    var keep = t.textContent, names = s.board.drawers.map(function (id) { return E.drawerById(M, id); });
    var lines = [M.remark || window.WalkGame.C.shell.sortRemark, M.solvedMsg, M.fourAlready].concat(M.threeRight, M.wrong);
    names.forEach(function (d) { lines.push(d.line, B.fmt(M.slotOpen, { OCC: d.name }), B.fmt(M.showOneMsg, { OCC: d.name }), B.fmt(M.hintOccasion, { OCC: d.name.replace(/^The /, "the ") })); });
    s.board.tiles.forEach(function (tile) { lines.push(B.fmt(M.hint, { TILE: tile.t, OCC: E.drawerById(M, tile.drawer).name.replace(/^The /, "the ") })); });
    var cs = getComputedStyle(m), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), lh = parseFloat(getComputedStyle(t).lineHeight), most = 2 * lh;
    lines.forEach(function (x) { t.textContent = x; most = Math.max(most, t.getBoundingClientRect().height); });
    t.textContent = keep;
    m.style.height = Math.ceil(most + pad) + "px";
  }
  function barFor(solved) {
    var s = st();
    if (solved) return B.setBar([B.trayButton, { label: B.allFiled() ? C.ui.backToTray : C.ui.next, cls: "primary", id: "nextBtn", act: function () { B.next(); } }]);
    var second = offerShowOne(s) ? { label: M.showOne, id: "showOneBtn", act: showOne } : { label: C.ui.undo, id: "undoBtn", act: undo };
    B.setBar([B.trayButton, second, { label: C.ui.hint, id: "hintBtn", act: function (btn) { B.armHint(btn, hint); } },
      { label: M.fileButton, cls: "primary", id: "fileBtn", disabled: s.sel.length !== 4, act: file }]);
  }
  function syncTile(i) {
    var s = st(), el = document.querySelector('[data-t="' + i + '"]'), on = s.sel.indexOf(i) >= 0;
    if (el) { el.classList.toggle("sel", on); el.setAttribute("aria-pressed", String(on)); }
    var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = s.sel.length !== 4;
  }
  function clearHint() {
    Array.prototype.forEach.call(document.querySelectorAll(".tile.hinted, .occ.hinted"), function (e) { e.classList.remove("hinted"); });
    st().hinted = null;
  }

  function toggle(i) {
    var s = st(), k = s.sel.indexOf(i);
    if (k >= 0) { s.sel.splice(k, 1); s.undo.push({ t: "desel", i: i }); }
    else { if (s.sel.length >= 4) { return B.say(M.fourAlready); } s.sel.push(i); s.undo.push({ t: "sel", i: i }); }
    syncTile(i);
  }
  // Put an occasion's four cards back on the desk, or take them off, in place.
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
  function file() {
    var s = st(); if (s.sel.length !== 4) return;
    var tiles = s.sel.map(function (i) { return s.board.tiles[i]; }), counts = {};
    tiles.forEach(function (t) { counts[t.drawer] = (counts[t.drawer] || 0) + 1; });
    var best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    if (counts[best] === 4) {
      s.found.push(best); s.undo.push({ t: "file", d: best, sel: s.sel.slice() }); s.sel = []; clearHint();
      if (s.hintOcc === best) s.hintOcc = null;
      // The first set filed: "Show me one" is never offered again on this device.
      if (!learned()) { B.state.mfLearned = true; S.set("mfLearned", true); }
      var d = E.drawerById(M, best);
      setSlot(best, true, true);
      if (s.found.length >= 4) return solve(best);
      B.SND.thunk();
      setGone(best, true);
      barFor(false);
      B.say(d.line, "found", null, true);   // the label itself is stamped on the slot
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
    var m = document.getElementById("msg"); if (m) m.setAttribute("data-default", M.solvedMsg);
    var dl = E.drawerById(M, last);
    B.say(dl.line, "found", null, true);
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
      setSlot(u.d, false);
      setGone(u.d, false);
      var fb = document.getElementById("fileBtn"); if (fb) fb.disabled = s.sel.length !== 4;
    }
  }
  // Hint, step 1: name one unfiled occasion to start with. Step 2 (the next
  // Hint, while that occasion is still open): point at one of its items that
  // fits no other occasion on this board.
  function hint() {
    var s = st(), b = s.board;
    if (s.found.length >= 4) return;
    clearHint();
    if (!s.hintOcc || s.found.indexOf(s.hintOcc) >= 0) {
      s.hintOcc = E.hintOccasion(b, s.found, s.sel);
      if (!s.hintOcc) return;
      var slot = document.querySelector('[data-occ="' + s.hintOcc + '"]'); if (slot) slot.classList.add("hinted");
      document.body.setAttribute("data-hint-occ", s.hintOcc);
      return B.say(B.fmt(M.hintOccasion, { OCC: midName(s.hintOcc) }), "hintn");
    }
    var i = E.hintTile(b, s.hintOcc, s.sel, B.state.batch.seed + s.hintN++);
    if (i < 0) return;
    s.hinted = i;
    var el = document.querySelector('[data-t="' + i + '"]'); if (el) el.classList.add("hinted");
    document.body.setAttribute("data-hint-tile", String(i));
    B.say(B.fmt(M.hint, { TILE: b.tiles[i].t, OCC: midName(s.hintOcc) }), "hintn");
    B.reveal(el, "ifneeded");
  }
  // "Show me one": three items of one occasion, already selected.
  function showOne() {
    var s = st();
    if (!offerShowOne(s)) return;
    var r = E.showOne(s.board, s.found, B.state.batch.seed);
    if (!r) return;
    s.showOneUsed = true; clearHint();
    s.sel.slice().forEach(function (i) { s.sel.splice(s.sel.indexOf(i), 1); s.undo.push({ t: "desel", i: i }); syncTile(i); });
    r.tiles.forEach(function (i) { s.sel.push(i); s.undo.push({ t: "sel", i: i }); syncTile(i); });
    barFor(false);
    var slot = document.querySelector('[data-occ="' + r.occasion + '"]'); if (slot) slot.classList.add("hinted");
    document.body.setAttribute("data-show-one", r.occasion);
    B.say(B.fmt(M.showOneMsg, { OCC: nameOf(r.occasion) }), "hintn", null, true);
  }

  B.screens.misfiled = function () { render(); };
})();
