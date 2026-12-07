/* The Walk: screen code. Rules live in js/walk-rules.js (shared with the tools),
   words in js/content-walk.js, layouts in js/walk-layouts.js, the easy-to-hard
   order in js/walk-order.js, pictures in assets/walk/. Tapping does everything. */
(function () {
  "use strict";
  var R = window.WalkRules, C = window.WALK_CONTENT, LAYOUTS = window.WALK_LAYOUTS, ORDER = window.WALK_ORDER, E = window.BureauEngine, ART = window.BureauArt;
  var W = R.W, H = R.H, SVGNS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var shortScreen = window.matchMedia ? window.matchMedia("(max-height: 650px)") : { matches: false };
  var IMG = "assets/walk/", EXT = ".webp";
  var CHECK_LIMIT = 60000;   // dead-end check: node limit per move (worst seen in tests: 18k)
  var HINT_LIMIT = 400000, FIX_LIMIT = 200000;
  var POSES = { look: "unit_look", trot: "unit_trot", sniff: "unit_sniff", bark: "unit_bark", lunge: "unit_lunge", sit: "unit_sitfront", bow: "unit_bow2", paper: "unit_paper" };
  Object.keys(POSES).forEach(function (k) { var im = new Image(); im.src = IMG + POSES[k] + EXT; });

  function $(id) { return document.getElementById(id); }
  function fill(t, w) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return w[k] != null ? w[k] : m; }); }
  function cx(i) { return R.col(i) * 10 + 5; }
  function cy(i) { return R.row(i) * 10 + 5; }
  function place(el, i) { el.style.left = (R.col(i) * 100 / W) + "%"; el.style.top = (R.row(i) * 100 / H) + "%"; }
  function svg(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function div(cls, parent, html) { var d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; if (parent) parent.appendChild(d); return d; }
  // A picture whose request fails (a dropped connection) is asked for again, twice at most,
  // so one lost request does not leave a broken picture on the board for the whole walk.
  function img(src, alt) {
    var i = document.createElement("img"), tries = 0;
    i.onerror = function () { if (tries >= 2) return; tries++; setTimeout(function () { i.src = IMG + src + EXT + "?retry=" + tries; }, 400 * tries); };
    i.src = IMG + src + EXT; i.alt = alt || ""; i.draggable = false; return i;
  }
  function restartAnim(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var CHECK = '<svg viewBox="0 0 12 12" aria-hidden="true"><polyline points="2,6.4 4.8,9 10,3" fill="none" stroke="#fbf7ea" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var TICK = '<svg class="tick" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16 C7 18 9 21 11 25 C15 15 20 8 27 3" fill="none" stroke="#8f3526" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" filter="url(#roughInk)"/></svg>';
  var NAVY = "#1f2b45", MUSTARD = "#a07a22";

  /* ---------------- seed and layout ----------------
     ?seed=N forces layout N (mod 40) exactly, for testing. Otherwise the first walk
     of a visit is one of the five easiest (js/walk-order.js), picked by the clock,
     and "Walk again" steps up the easy-to-hard order. */
  var seed = 0, layoutId = 0, cfg = {};

  var L, P, S, places, news, obst, lineCount, firstStepDone, hintCell, pose, facingLeft, carrierLeft, solved, dead, rewinding, asking, savedNote, lungeTimer, rewindTimer;
  var checkCache = {}, stats = { checks: 0, maxCheckMs: 0, unknown: 0 };
  var el = {};

  function start(newSeed, newLayout) {
    clearTimeout(lungeTimer); clearTimeout(rewindTimer);
    seed = newSeed; layoutId = newLayout;
    L = LAYOUTS[layoutId];
    P = R.prepare(L);
    S = R.newState(P, L.budget);
    checkCache = {};
    var rp = E.rngFor(seed, "walk-places");
    places = E.shuffle(E.range(C.places.length), rp).slice(0, 5).map(function (i) { return C.places[i]; });
    news = places.map(function (pl) { return pl.headlines[Math.floor(rp() * pl.headlines.length)]; });
    obst = R.dealObstacles(L.hedges, C.obstacles, E.rngFor(seed, "walk-props"), C.obstacleOverflow).map(function (p) { return C.obstacles[p]; });
    lineCount = seed % 997;
    firstStepDone = false; hintCell = -1; pose = "look"; facingLeft = false; carrierLeft = false; solved = false; dead = false; rewinding = false; asking = false;
    document.body.setAttribute("data-seed", seed);
    document.body.setAttribute("data-layout", L.id);
    buildBoard();
    buildRoute();
    // a walk in progress before a reload comes back (cfg.path: the squares, home first)
    var back = cfg.resume && cfg.resume.layout === layoutId && cfg.resume.path;
    cfg.resume = null;
    if (back && back[0] === P.home) for (var i = 1; i < back.length; i++) { var ev = R.move(P, S, back[i]); if (!ev || ev.won) { if (ev) R.undo(P, S); break; } firstStepDone = true; pose = "trot"; }
    el.stamp.classList.remove("on");
    if (shortScreen.matches) setNote(C.notes.startShortHead, C.instruction);
    else setNote(C.notes.startHead, C.notes.start);
    checkDead();
    render();
    // the label's size is final once the fonts are in
    try { document.fonts.ready.then(function () { if (el.zoneTag && el.zoneTag.isConnected) { el.zoneTag.style.left = ""; placeZoneTag(); } }); } catch (e) { /* old browsers */ }
  }
  function savePath() { if (cfg.onPath) try { cfg.onPath({ layout: layoutId, path: solved ? null : S.path.slice() }); } catch (e) { /* ignore */ } }
  function pick(list) { return list[(lineCount++) % list.length]; }

  /* ---------------- dead-end check (item 1) ----------------
     After every move: can the walk still be finished? Cached by state. If the search
     hits its node limit the answer is "unknown" and nothing is shown. */
  function checkDead() {
    if (S.won) { dead = false; return; }
    var key = S.path.join(","), r = checkCache[key];
    if (r === undefined) {
      var t0 = performance.now();
      r = R.canFinish(P, S, CHECK_LIMIT);
      var ms = performance.now() - t0;
      stats.checks++; if (ms > stats.maxCheckMs) stats.maxCheckMs = ms; if (r === -1) stats.unknown++;
      checkCache[key] = r;
    }
    dead = r === 0;
  }

  /* ---------------- board drawing ---------------- */
  function buildBoard() {
    var b = el.board;
    b.innerHTML = "";
    // ground: flat sage tiles on pale paths; the squirrel zone is hatched (dashes belong to it alone)
    var g = svg("svg", { "class": "layer ground", viewBox: "0 0 70 80", "aria-hidden": "true", preserveAspectRatio: "none" }, b);
    var defs = svg("defs", {}, g);
    var pat = svg("pattern", { id: "zoneHatch", width: "1.8", height: "1.8", patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    svg("line", { x1: 0, y1: 0, x2: 0, y2: 1.8, stroke: MUSTARD, "stroke-width": "0.45", "stroke-opacity": "0.45" }, pat);
    svg("rect", { x: 0, y: 0, width: 70, height: 80, fill: "#ece5cd" }, g);
    for (var i = 0; i < R.N; i++) {
      var tx = R.col(i) * 10 + 0.65, ty = R.row(i) * 10 + 0.65;
      svg("rect", { x: tx, y: ty, width: 8.7, height: 8.7, rx: 1.3, fill: "#cfdcb7" }, g);
      if (P.isRing[i]) svg("rect", { x: tx, y: ty, width: 8.7, height: 8.7, rx: 1.3, fill: "url(#zoneHatch)" }, g);
    }
    var tr = R.row(L.tree), tc = R.col(L.tree);
    var x0 = Math.max(0, tc - 1) * 10, y0 = Math.max(0, tr - 1) * 10, x1 = Math.min(W, tc + 2) * 10, y1 = Math.min(H, tr + 2) * 10;
    svg("rect", { x: x0 + 0.35, y: y0 + 0.35, width: x1 - x0 - 0.7, height: y1 - y0 - 0.7, rx: 2.2, fill: "none", stroke: MUSTARD, "stroke-opacity": "0.8", "stroke-width": "0.45", "stroke-dasharray": "1.3 1.1" }, g);
    // mail carrier's track (navy: brick is kept for the leash and Bureau ink)
    var a = L.track[0], z = L.track[L.track.length - 1];
    svg("line", { x1: cx(a), y1: cy(a), x2: cx(z), y2: cy(z), stroke: NAVY, "stroke-opacity": "0.7", "stroke-width": "0.7", "stroke-dasharray": "0.1 1.9", "stroke-linecap": "round" }, g);
    [a, z].forEach(function (e) { svg("circle", { cx: cx(e), cy: cy(e), r: 0.8, fill: NAVY, "fill-opacity": "0.7" }, g); });
    // planned route (solved screen only)
    el.planned = svg("g", { visibility: "hidden" }, g);
    svg("line", { x1: cx(L.home), y1: cy(L.home) - 4.6, x2: cx(L.home), y2: 4, stroke: NAVY, "stroke-width": "0.9", "stroke-dasharray": "0.1 2.2", "stroke-linecap": "round" }, el.planned);
    // leash: rope, under the pictures
    el.leashEdge = svg("polyline", { fill: "none", stroke: NAVY, "stroke-width": "1.9", "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el.leashCore = svg("polyline", { fill: "none", stroke: "#a8452f", "stroke-width": "1.0", "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el.leashTwist = svg("polyline", { fill: "none", stroke: "#e7a58f", "stroke-opacity": "0.75", "stroke-width": "0.35", "stroke-dasharray": "0.7 1.1", "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    // the paper's own grain over the lawn (one grain size across the page)
    div("lawngrain", b);

    // pictures
    L.hedges.forEach(function (h, k) { var p = div("pic obst cell", b); place(p, h); p.appendChild(img(obst[k].img, obst[k].name)); });
    el.tree = div("pic tree cell", b); place(el.tree, L.tree); el.tree.appendChild(img("prop_tree", C.aria.tree));
    var home = div("pic home cell", b); place(home, L.home); home.appendChild(img("prop_home", C.aria.home));
    // the HOME plate sits above the dog so it always reads
    var plate = div("homeplate cell", b); place(plate, L.home);
    div("plate-home", plate).textContent = C.labels.home;
    el.places = L.posts.map(function (p, k) {
      var d = div("pic place cell", b); place(d, p);
      d.appendChild(img(places[k].img, places[k].name));
      div("badge", d, CHECK);
      return d;
    });
    el.mail = div("mail cell", b);
    el.mailImg = img("prop_carrier", C.aria.carrier); el.mail.appendChild(el.mailImg);
    el.mailPost = div("onpost", el.mail); el.mailPost.hidden = true;

    // overlay: the carrier's next three squares (footprints), his next-step arrow, plate corner ticks
    var o = svg("svg", { "class": "layer over", viewBox: "0 0 70 80", "aria-hidden": "true", preserveAspectRatio: "none" }, b);
    el.feet = svg("g", {}, o);
    el.arrow = svg("polygon", { points: "-0.4,-1.6 2.2,0 -0.4,1.6", fill: NAVY }, o);
    [[0, 0, 1, 1], [70, 0, -1, 1], [0, 80, 1, -1], [70, 80, -1, -1]].forEach(function (c) {
      svg("polyline", { points: (c[0] + c[2] * 3.2) + "," + (c[1] + c[3] * 0.6) + " " + (c[0] + c[2] * 0.6) + "," + (c[1] + c[3] * 0.6) + " " + (c[0] + c[2] * 0.6) + "," + (c[1] + c[3] * 3.2),
        fill: "none", stroke: NAVY, "stroke-width": "0.5" }, o);
    });
    // the squirrel zone's one label, inside the zone's top row (the zone's squares hold no pictures)
    el.zoneTag = div("zonetag", b); el.zoneTag.innerHTML = "<b></b><span></span>";
    var zl = C.labels.zone.split(": ");
    el.zoneTag.firstChild.textContent = zl[0] + ":"; el.zoneTag.lastChild.textContent = zl[1];

    // move squares (under the dog), then the dog
    el.mv = R.DIRS.map(function (name) {
      var bt = document.createElement("button");
      bt.type = "button"; bt.className = "mv cell"; bt.hidden = true; bt.setAttribute("data-dir", name);
      div("hintmark", bt).textContent = C.labels.hint; bt.lastChild.setAttribute("aria-hidden", "true");
      bt.addEventListener("click", function () { if (!rewinding) tryMove(+bt.getAttribute("data-cell")); });
      b.appendChild(bt);
      return bt;
    });
    el.unit = div("unit cell", b, '<div class="hop"><div class="lunge"><img alt=""></div></div><span class="barkmark" aria-hidden="true"></span>');
    el.unitImg = el.unit.querySelector("img"); el.hop = el.unit.querySelector(".hop"); el.lunge = el.unit.querySelector(".lunge"); el.barkmark = el.unit.querySelector(".barkmark");
    el.barkmark.textContent = C.labels.bark; el.unitImg.alt = C.aria.dog; el.unitImg.draggable = false;
    // the dog's pose picture changes often; a dropped request is asked for once more
    el.unitImg.onerror = function () { var s = el.unitImg.getAttribute("src") || ""; if (!/retry/.test(s)) el.unitImg.src = s + "?retry=1"; };
    // stamp (rough ink, from the shared art code)
    el.stampwrap = div("stampwrap", b);
    el.stamp = div("stamp", el.stampwrap, inter(ART.stamp(C.labels.stamp, { fs: 50, seed: seed % 89 })));
  }
  function inter(s) { return s.replace(/Inter, Arial, sans-serif/g, "Libre Franklin, Arial, sans-serif"); }
  /* The squirrel label never covers a square the Unit can step to, the Unit, a place or
     home. It stays where it is while that holds; otherwise it moves to the nearest clear
     spot around the tree (first choice: the ring's top row, as drawn). If no spot is
     clear it is hidden for that move; the hatching still marks the zone. */
  function placeZoneTag() {
    var t = el.zoneTag;
    if (!t || !t.isConnected) return;
    var b = el.board, bw = b.clientWidth, bh = b.clientHeight, cw = bw / W, ch = bh / H;
    if (!bw) return;
    var w = t.offsetWidth, h = t.offsetHeight, br = b.getBoundingClientRect(), ox = br.left + b.clientLeft, oy = br.top + b.clientTop, PAD = 2;
    var keep = [];
    function rectOf(e) { var r = e.getBoundingClientRect(); if (r.width) keep.push([r.left - ox, r.top - oy, r.right - ox, r.bottom - oy]); }
    el.mv.forEach(function (bt) { if (!bt.hidden) { rectOf(bt); rectOf(bt.firstChild); } });
    el.places.forEach(rectOf);
    rectOf(el.unit);
    [L.home, R.here(S)].forEach(function (c) { keep.push([R.col(c) * cw, R.row(c) * ch, (R.col(c) + 1) * cw, (R.row(c) + 1) * ch]); });
    function clear(x, y) {
      var x0 = x - w / 2, y0 = y - h / 2, x1 = x + w / 2, y1 = y + h / 2;
      if (x0 < 2 || y0 < 2 || x1 > bw - 2 || y1 > bh - 2) return false;
      return !keep.some(function (k) { return x0 < k[2] + PAD && x1 > k[0] - PAD && y0 < k[3] + PAD && y1 > k[1] - PAD; });
    }
    var cur = t.style.left ? [parseFloat(t.style.left), parseFloat(t.style.top)] : null;
    var spot = cur && t.style.visibility !== "hidden" && clear(cur[0], cur[1]) ? cur : null;
    if (!spot) {
      var tr = R.row(L.tree), tc = R.col(L.tree), cands = [];
      for (var y2 = (tr - 2) * 2; y2 <= (tr + 3) * 2; y2++) for (var x2 = (tc - 2) * 2; x2 <= (tc + 3) * 2; x2++) {
        var cxu = x2 / 2, cyu = y2 / 2;
        cands.push({ x: cxu * cw, y: cyu * ch, d: Math.abs(cxu - tc - 0.5) + Math.abs(cyu - tr + 0.5) * 1.01 });
      }
      // first choice: centred on the ring's top row (or just inside the board)
      var fx = Math.max(w / 2 + 3, Math.min(bw - w / 2 - 3, (tc + 0.5) * cw)), fy = Math.max(h / 2 + 3, (tr - 0.5) * ch);
      cands.unshift({ x: fx, y: fy, d: -1 });
      cands.sort(function (a, c) { return a.d - c.d; });
      for (var i = 0; i < cands.length && !spot; i++) if (clear(cands[i].x, cands[i].y)) spot = [cands[i].x, cands[i].y];
    }
    if (spot) { t.style.left = spot[0] + "px"; t.style.top = spot[1] + "px"; t.style.visibility = ""; }
    else { t.style.visibility = "hidden"; stats.tagHidden = (stats.tagHidden || 0) + 1; }
  }

  function buildRoute() {
    el.routeH.textContent = C.routeHead;
    el.routeList.innerHTML = "";
    el.route.setAttribute("aria-label", C.aria.route);
    el.routeItems = places.map(function (pl) {
      var li = document.createElement("li");
      li.appendChild(img(pl.img));
      var sp = document.createElement("span"); sp.textContent = pl.name; li.appendChild(sp);
      li.insertAdjacentHTML("beforeend", TICK);
      el.routeList.appendChild(li);
      return li;
    });
  }

  /* ---------------- render ---------------- */
  function render() {
    var left = S.budget - S.used, steps = R.steps(S);
    el.leashText.textContent = fill(C.formLine, { LEFT: left, BUDGET: S.budget });
    if (el.stripLeash) { el.stripLeash.textContent = fill(C.stripLeash, { LEFT: left, BUDGET: S.budget }); el.stripLeash.classList.toggle("dead", dead); }
    el.leashFill.style.width = (100 * left / S.budget) + "%";
    el.leashBar.classList.toggle("low", left <= 6);
    el.leashBar.classList.toggle("dead", dead);
    var pts = S.path.map(function (i) { return cx(i) + "," + (cy(i) + 1.2); }).join(" ");
    [el.leashEdge, el.leashCore, el.leashTwist].forEach(function (pl) { pl.setAttribute("points", pts); });
    el.places.forEach(function (d, k) {
      var read = !!(S.read & (1 << k));
      d.classList.toggle("read", read);
      el.routeItems[k].classList.toggle("read", read);
      el.routeItems[k].setAttribute("aria-label", places[k].name + ", " + (read ? C.aria.read : C.aria.unread));
    });
    var u = R.here(S);
    place(el.unit, u);
    renderCarrier(steps);
    el.unitImg.src = IMG + POSES[solved ? "paper" : pose] + EXT;
    el.unitImg.classList.toggle("flip", facingLeft && !solved);
    // on a place: step aside so it stays visible; at home (start and solved): beside the house
    var atHome = u === P.home, onPlace = !solved && P.postIdx[u] >= 0, side = R.col(u) >= W - 2 ? "l" : "r";
    el.unit.classList.toggle("aside", onPlace || atHome);
    el.unit.classList.toggle("aside-l", (onPlace || atHome) && side === "l");
    el.unit.classList.toggle("athome", atHome);
    // move buttons
    var opts = R.options(P, S);
    opts.forEach(function (o, d) {
      var bt = el.mv[d];
      if (!o.ok || solved || rewinding) { bt.hidden = true; bt.classList.remove("hint"); return; }
      bt.hidden = false;
      bt.setAttribute("data-cell", o.v);
      place(bt, o.v);
      var label = fill(C.aria.walk, { DIR: C.aria.dirs[o.name] });
      if (o.v === P.home) label += C.aria.toHome;
      else if (o.post >= 0) label += fill(C.aria.toPlace, { PLACE: places[o.post].the });
      if (o.ring) label += C.aria.ring;
      if (o.v === hintCell) label += C.aria.hint;
      bt.setAttribute("aria-label", label);
      bt.classList.toggle("hint", o.v === hintCell);
    });
    el.board.classList.toggle("hinting", hintCell >= 0 && !solved && !rewinding);
    if (!rewinding) savePath();
    placeZoneTag();
    var k = P.postIdx[u], where = u === P.home ? C.aria.atHome : k >= 0 ? fill(C.aria.atPlace, { PLACE: places[k].the }) : C.aria.onWalk;
    el.board.setAttribute("aria-label", fill(C.aria.board, { WHERE: where, READ: countRead(), LEFT: left }));
    el.instr.textContent = solved ? fill(C.solvedInstruction, { USED: S.used, BUDGET: S.budget }) : C.instruction;
    el.caption.textContent = solved ? C.solvedCaption : C.caption;
    if (el.bottombar) el.bottombar.setAttribute("data-mode", solved ? "solved" : "walk");
    el.planned.setAttribute("visibility", solved ? "visible" : "hidden");
    // the bar's buttons may be rebuilt by the shell, so they are looked up each time
    var bb = $("backBtn"), hb = $("hintBtn");
    if (bb) { bb.textContent = dead ? C.buttons.fix : C.buttons.back; bb.classList.toggle("fix", dead); bb.setAttribute("aria-disabled", solved || S.path.length < 2 ? "true" : "false"); }
    if (hb) hb.setAttribute("aria-disabled", solved ? "true" : "false");
  }
  function renderCarrier(steps) {
    var cpos = R.carrierAt(P, steps), cnext = R.carrierAt(P, steps + 1);
    if (cpos < 0) return;
    place(el.mail, cpos);
    if (R.col(cnext) < R.col(cpos)) carrierLeft = true; else if (R.col(cnext) > R.col(cpos)) carrierLeft = false;
    el.mailImg.classList.toggle("flip", carrierLeft);
    var pk = P.postIdx[cpos];
    el.mailPost.hidden = pk < 0;
    if (pk >= 0) { el.mailPost.innerHTML = ""; el.mailPost.appendChild(img(places[pk].img, places[pk].name)); el.mailPost.classList.toggle("read", !!(S.read & (1 << pk))); }
    // footprints on his next three squares, numbered; a square he visits twice shows both numbers
    el.feet.innerHTML = "";
    var byCell = {}, prev = cpos;
    for (var n = 1; n <= 3; n++) {
      var c = R.carrierAt(P, steps + n);
      (byCell[c] = byCell[c] || { nums: [], from: prev }).nums.push(n);
      prev = c;
    }
    if (!solved) Object.keys(byCell).forEach(function (key) {
      var c = +key, f = byCell[key], dx = R.col(c) - R.col(f.from), dy = R.row(c) - R.row(f.from);
      var ang = Math.atan2(dy, dx) * 180 / Math.PI + 90, gx = cx(c), gy = cy(c);
      var gfoot = svg("g", { transform: "translate(" + gx + "," + gy + ") rotate(" + ang + ")", fill: NAVY, "fill-opacity": "0.32", "class": "foot" }, el.feet);
      svg("ellipse", { cx: -1.2, cy: 0.9, rx: 0.85, ry: 1.6 }, gfoot);
      svg("ellipse", { cx: 1.2, cy: -1.1, rx: 0.85, ry: 1.6 }, gfoot);
      var t = svg("text", { x: R.col(c) * 10 + 8.8, y: R.row(c) * 10 + 3.6, "text-anchor": "end", "font-size": "3.2", "font-weight": "800", fill: NAVY, "fill-opacity": "0.75", "font-family": "Libre Franklin, Arial, sans-serif" }, el.feet);
      t.textContent = f.nums.join(" ");
    });
    // navy arrow for his next step, kept clear of his cap
    if (cnext !== cpos && !solved) {
      var ddx = R.col(cnext) - R.col(cpos), ddy = R.row(cnext) - R.row(cpos), a = Math.atan2(ddy, ddx) * 180 / Math.PI;
      var ax = cx(cpos) + ddx * 5.4 - (ddy ? 3.2 : 0), ay = cy(cpos) + ddy * 5.4 + (ddx ? 2.6 : 0);
      el.arrow.setAttribute("transform", "translate(" + ax + "," + ay + ") rotate(" + a + ")");
      el.arrow.setAttribute("visibility", "visible");
    } else el.arrow.setAttribute("visibility", "hidden");
  }
  function countRead() { var n = 0; for (var k = 0; k < 5; k++) if (S.read & (1 << k)) n++; return n; }

  function setNote(head, text, isNews) {
    endAsk();
    el.noteH.textContent = head; el.noteT.textContent = text;
    el.note.classList.toggle("news", !!isNews);
  }

  /* ---------------- actions ---------------- */
  function tryMove(v) {
    if (solved || rewinding) return false;
    var followedHint = v === hintCell;
    var ev = R.move(P, S, v);
    if (!ev) return false;
    hintCell = -1;
    if (ev.dir === 3) facingLeft = true; else if (ev.dir === 1) facingLeft = false;
    el.barkmark.classList.remove("go");
    if (!reduced) { restartAnim(el.hop, "go"); restartAnim(el.mail, "step"); }
    if (ev.won) { finish(); return true; }
    checkDead();
    var st = R.status(P, S);
    pose = "trot";
    if (st === "out") { pose = "sit"; setNote(C.notes.outHead, pick(C.outOfLeash)); }
    else if (st === "boxed") { pose = "sit"; setNote(C.notes.boxedHead, pick(C.boxedIn)); }
    else if (ev.post >= 0) { pose = "sniff"; setNote(fill(C.notes.placeHead, { NAME: places[ev.post].name.toUpperCase() }), news[ev.post], true); }
    else if (dead) setNote(C.notes.deadHead, pick(C.deadEnd));
    else if (ev.ring) { pose = "lunge"; setNote(C.notes.ringHead, pick(C.squirrel)); }
    else if (ev.bark) { pose = "bark"; setNote(C.notes.barkHead, pick(C.bark)); }
    else if (!firstStepDone) setNote(C.notes.firstHead, C.notes.first);
    else if (followedHint || el.noteH.textContent === C.notes.hintHead) setNote(C.notes.hintedHead, C.notes.hinted);
    if (ev.ring && pose === "trot") pose = "lunge";
    if (ev.bark && pose === "trot") pose = "bark";
    firstStepDone = true;
    render();
    if (ev.post >= 0 && !reduced) restartAnim(el.places[ev.post], "pop");
    if (ev.ring) lunge(v);
    if (ev.bark) restartAnim(el.barkmark, "go");
    return true;
  }
  function lunge(v) {
    clearTimeout(lungeTimer);
    if (reduced) return;
    var dr = Math.sign(R.row(L.tree) - R.row(v)), dc = Math.sign(R.col(L.tree) - R.col(v));
    el.lunge.style.setProperty("--lx", (dc * 42) + "%");
    el.lunge.style.setProperty("--ly", (dr * 42) + "%");
    el.lunge.classList.remove("go");
    lungeTimer = setTimeout(function () { restartAnim(el.lunge, "go"); restartAnim(el.tree, "shake"); }, 160);
  }
  function finish() {
    solved = true; hintCell = -1; dead = false;
    setNote(C.notes.solvedHead, pick(C.solved));
    // the stamp goes in the corner the finished route crosses least (bottom right on ties)
    var corners = [["b", "r", [3, 6], [6, 7]], ["b", "l", [0, 3], [6, 7]], ["t", "r", [3, 6], [0, 1]], ["t", "l", [0, 3], [0, 1]]], best = null;
    corners.forEach(function (c) {
      var inC = function (i) { return R.col(i) >= c[2][0] && R.col(i) <= c[2][1] && R.row(i) >= c[3][0] && R.row(i) <= c[3][1]; };
      // route squares count fully; the squirrel zone (its label) and home count half
      var n = S.path.filter(inC).length + 0.5 * P.ring.filter(inC).length + (inC(L.tree) ? 0.5 : 0);
      if (!best || n < best.n) best = { n: n, c: c };
    });
    var sw = el.stampwrap.style;
    sw.top = sw.bottom = sw.left = sw.right = "";
    sw[best.c[0] === "b" ? "bottom" : "top"] = "5%"; sw[best.c[1] === "r" ? "right" : "left"] = "3%";
    render();
    restartAnim(el.stamp, "on");
    if (cfg.onSolved) cfg.onSolved({ layout: L.id, used: S.used, budget: S.budget });
  }
  function quietUndo() { R.undo(P, S); el.barkmark.classList.remove("go"); el.lunge.classList.remove("go"); }
  function afterBack() {
    hintCell = -1; pose = S.path.length < 2 ? "look" : "trot";
    checkDead();
    var st = R.status(P, S);
    if (st === "out" || st === "boxed") pose = "sit";
  }
  function stepBack() {
    if (solved || rewinding) return;
    clearTimeout(lungeTimer);
    if (S.path.length < 2) { setNote(C.notes.backHead, C.notes.backHome); return; }
    if (dead) { fixWalk(); return; }
    quietUndo(); afterBack();
    setNote(C.notes.backHead, C.notes.back);
    render();
  }
  // "Step back to fix": rewind to the most recent state from which the walk can be finished
  function fixWalk() {
    var t = R.rewindTarget(P, S, FIX_LIMIT), k;
    if (t.limit) { // fallback: the stored solution, from where this walk left it
      var sol = L.solution, n = 0;
      while (n < S.path.length && n < sol.length && S.path[n] === sol[n]) n++;
      k = Math.max(1, S.path.length - n);
    } else k = t.back;
    var done = function () {
      rewinding = false; afterBack();
      setNote(C.notes.fixedHead, k === 1 ? C.notes.fixedOne : fill(C.notes.fixed, { N: k }));
      render();
    };
    if (reduced || k === 1) { for (var i = 0; i < k; i++) quietUndo(); done(); return; }
    rewinding = true;
    var left = k, gap = Math.max(30, Math.min(70, Math.round(500 / k)));
    (function stepOnce() {
      quietUndo(); left--; render();
      if (left > 0) rewindTimer = setTimeout(stepOnce, gap); else done();
    })();
  }
  function startOver() {
    clearTimeout(lungeTimer); clearTimeout(rewindTimer);
    S = R.newState(P, L.budget);
    hintCell = -1; pose = "bow"; facingLeft = false; solved = false; rewinding = false;
    el.stamp.classList.remove("on");
    checkDead();
    setNote(C.notes.startOverHead, C.notes.startOver);
    render();
  }
  // Start over asks once, in the note strip (a tremor can hit it by accident)
  function askStartOver() {
    if (asking) return;
    savedNote = { h: el.noteH.textContent, t: el.noteT.textContent, news: el.note.classList.contains("news") };
    el.noteH.textContent = C.notes.askHead; el.noteT.textContent = C.notes.ask;
    el.note.classList.remove("news"); el.note.classList.add("asking"); asking = true;
  }
  function endAsk() { if (asking) { asking = false; el.note.classList.remove("asking"); } }
  function keepWalking() { if (!asking) return; var s = savedNote; endAsk(); setNote(s.h, s.t, s.news); }

  /* Hint: one tap marks the next square of a real walk from here and names the
     place it heads for. If the walk cannot be finished, it says to step back to fix. */
  function hint() {
    if (solved) { setNote(C.notes.hintHead, C.notes.solvedNoHint); return; }
    if (rewinding) return;
    if (dead) { setNote(C.notes.hintHead, C.notes.hintBack); return; }
    var path = null, r = R.solveMin(P, S, S.budget, HINT_LIMIT);
    if (r.cost != null) path = r.path;
    if (!finishes(path)) {
      // the stored solution, if the walk so far is the start of it
      var sol = L.solution, n = 0;
      while (n < S.path.length && n < sol.length && S.path[n] === sol[n]) n++;
      path = n === S.path.length && finishes(sol) ? sol : null;
    }
    if (!path && r.limit) {
      // search ran out of room: take a square from which the walk can still be finished
      R.options(P, S).some(function (o) {
        if (!o.ok) return false;
        var T = R.cloneState(S); R.move(P, T, o.v);
        if (R.canFinish(P, T, CHECK_LIMIT) === 1) { path = S.path.concat([o.v]); return true; }
        return false;
      });
    }
    if (!path) { setNote(C.notes.hintHead, C.notes.hintBack); return; }
    hintCell = path[S.path.length];
    var post = -1;
    for (var i = S.path.length; i < path.length; i++) { var k = P.postIdx[path[i]]; if (k >= 0 && !(S.read & (1 << k))) { post = k; break; } }
    // the note names the direction (and the cost, on a squirrel square); the map marks the square HINT
    var dir = C.aria.dirs[R.DIRS[R.dirOf(R.here(S), hintCell)]], ring = !!P.isRing[hintCell];
    setNote(C.notes.hintHead, post >= 0 ? fill(ring ? C.notes.hintPlaceRing : C.notes.hintPlace, { DIR: dir, PLACE: places[post].the })
      : fill(ring ? C.notes.hintHomeRing : C.notes.hintHome, { DIR: dir }));
    render();
  }

  // A hint path is used only if it starts with the walk so far and, played out from
  // here by the game's own rules, gets home within the leash (so the marked square
  // can always be finished from).
  function finishes(path) {
    if (!path || path.length <= S.path.length) return false;
    for (var i = 0; i < S.path.length; i++) if (path[i] !== S.path[i]) return false;
    var T = R.cloneState(S);
    for (var j = S.path.length; j < path.length; j++) if (!R.move(P, T, path[j])) return false;
    return T.won;
  }

  /* Taps on a square that has no button: say why (item 7). Listens for clicks on the
     board only; never cancels anything, so the move buttons keep working. */
  function cellAt(ev) {
    var rc = el.board.getBoundingClientRect();
    var fx = (ev.clientX - rc.left - 2) / (rc.width - 4) * W, fy = (ev.clientY - rc.top - 2) / (rc.height - 4) * H;
    if (fx < 0 || fy < 0 || fx >= W || fy >= H) return -1;
    return Math.floor(fy) * W + Math.floor(fx);
  }
  function refusedTap(ev) {
    if (solved || rewinding || (ev.target.closest && ev.target.closest(".mv"))) return;
    var c = cellAt(ev), u = R.here(S), N = C.notes.refuse, line;
    if (c < 0) return;
    if (c === u) line = N.here;
    else if (!R.adjacent(c, u)) line = N.far;
    else {
      var o = R.options(P, S).filter(function (x) { return x.v === c; })[0];
      if (!o || o.ok) return;
      if (o.why === "blocked") {
        var hi = L.hedges.indexOf(c);
        line = c === L.tree ? N.tree : fill(N.blocked, { THING: cap(hi >= 0 ? obst[hi].name : "a hedge") });
      } else line = N[o.why] || N.far;
    }
    setNote(C.notes.refuseHead, line);
  }

  /* ---------------- mounting ----------------
     markup() gives the sheet's contents; the page puts it in place, then calls
     mount(cfg). cfg: { seed, layout, stripLeash (element, optional), onSolved(fn) }.
     The bar's buttons (#hintBtn, #backBtn) belong to the page; it calls
     WalkGame.hint() / WalkGame.stepBack() / WalkGame.askStartOver(). */
  function markup() {
    return '<div class="formline"><span class="t" id="leashText"></span><span class="leashbar" id="leashBar" aria-hidden="true"><i></i></span></div>' +
      '<h1 class="instr" id="instr"></h1>' +
      '<div class="plate"><div class="board" id="board" role="group"></div><div class="caption" id="caption" aria-hidden="true"></div></div>' +
      '<div class="note" id="note" role="status" aria-live="polite"><div class="note-h" id="noteH"></div><p class="note-t" id="noteT"></p>' +
      '<div class="ask" id="ask"><button type="button" class="yes" id="askYes"></button><button type="button" class="keep" id="askKeep"></button></div></div>' +
      '<section class="route" id="route"><h2 id="routeH"></h2><ul id="routeList"></ul></section>';
  }
  function onResize() { if (el.zoneTag && el.zoneTag.isConnected) { el.zoneTag.style.left = ""; placeZoneTag(); } }
  function mount(c) {
    unmount();
    cfg = c || {};
    el = {};
    ["leashText", "leashBar", "instr", "board", "caption", "note", "noteH", "noteT", "route", "routeH", "routeList", "bottombar", "askYes", "askKeep"].forEach(function (id) { el[id] = $(id); });
    el.stripLeash = cfg.stripLeash || null;
    el.leashFill = el.leashBar.querySelector("i");
    el.askYes.textContent = C.buttons.yes; el.askKeep.textContent = C.buttons.keep;
    el.askYes.addEventListener("click", function () { endAsk(); startOver(); });
    el.askKeep.addEventListener("click", keepWalking);
    el.board.addEventListener("click", refusedTap);
    window.addEventListener("resize", onResize);
    start(cfg.seed || 0, cfg.layout != null ? cfg.layout : ORDER.order[(cfg.seed || 0) % ORDER.firstPool]);
  }
  // clears every timer and listener this puzzle set (the shell calls it when the screen changes)
  function unmount() {
    clearTimeout(lungeTimer); clearTimeout(rewindTimer); rewinding = false;
    window.removeEventListener("resize", onResize);
  }
  function again() {
    var i = ORDER.order.indexOf(layoutId);
    start((seed + 1) % E.SEED_SPACE, ORDER.order[(i + 1) % ORDER.order.length]);
  }
  window.WalkGame = { markup: markup, mount: mount, unmount: unmount, hint: hint, stepBack: stepBack, askStartOver: askStartOver, again: again,
    note: function (h, t) { setNote(h, t); }, C: C };
  window.WalkTest = { get state() { return S; }, get layout() { return L; }, get seed() { return seed; }, get solved() { return solved; }, get places() { return places; },
    get dead() { return dead; }, get rewinding() { return rewinding; }, get hintCell() { return hintCell; }, stats: stats, order: ORDER };
})();
