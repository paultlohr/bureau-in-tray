/* Bureau puzzles: the engine. Pure logic, no screen code, no wording.
   Runs in the browser (window.BureauEngine) and in Node (the tools load it).
   Everything random in one play comes from one number, the seed. */
(function (root) {
  "use strict";

  /* ---------------- seeded random ---------------- */
  function hashStr(s) { // FNV-1a, 32 bit
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // One independent stream per purpose, so playing the puzzles in any order
  // gives the same content for the same seed.
  function rngFor(seed, salt) { return mulberry32(hashStr(String(seed) + "|" + salt)); }
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  // The seed is taken from the clock: seconds and milliseconds (0 to 59999).
  // Nothing is ever read from storage to choose it.
  function clockSeed(now) { var d = now || new Date(); return d.getSeconds() * 1000 + d.getMilliseconds(); }
  var SEED_SPACE = 60000;

  /* ---------------- memo ---------------- */
  var SLOT_RE = /\{(ITEM|NUMBER|PLACE|FOOD|ANIMAL|REASON)\}/g;

  // Turn "No Unit may leave without {ITEM}." into segments:
  // [{t:"No Unit may leave without "}, {t:"both shoes", slot:"ITEM"}, {t:"."}]
  function fill(template, words) {
    var out = [], last = 0, m;
    SLOT_RE.lastIndex = 0;
    while ((m = SLOT_RE.exec(template))) {
      if (m.index > last) out.push({ t: template.slice(last, m.index) });
      out.push({ t: words[m[1]], slot: m[1] });
      last = m.index + m[0].length;
    }
    if (last < template.length) out.push({ t: template.slice(last) });
    return out;
  }
  function plain(segs) { return segs.map(function (s) { return s.t; }).join(""); }

  // picks = {ITEM: i, NUMBER: i, PLACE: i, FOOD: i, ANIMAL: i, REASON: i, ENDING: i}
  function wordsFor(memoC, picks) {
    var w = {};
    ["ITEM", "NUMBER", "PLACE", "FOOD", "ANIMAL", "REASON"].forEach(function (k) { w[k] = memoC.pools[k][picks[k]].t; });
    return w;
  }
  function renderMemo(memoC, memoIndex, picks) {
    var m = memoC.memos[memoIndex], w = wordsFor(memoC, picks), e = m.endings[picks.ENDING];
    return {
      id: m.id, no: m.no, re: m.re,
      lines: m.lines.map(function (l) { return fill(l, w); }),
      ending: fill(e.text, w),
      stamp: e.stamp,
      card: e.card.map(function (l) { return fill(l, w); }),
      reason: w.REASON,
      icon: memoC.pools.ITEM[picks.ITEM].icon,
      words: w
    };
  }

  // The order in which pool entries are dealt, eight at a time.
  function dealOrder(seed, key, poolLen, redraft) {
    return shuffle(range(poolLen), rngFor(seed, "deal|" + key + "|" + (redraft || 0)));
  }
  function dealPage(order, page, size) {
    var out = [], n = order.length;
    for (var i = 0; i < size && i < n; i++) out.push(order[(page * size + i) % n]);
    return out;
  }
  // Ending choices: one label for each of the six kinds, shuffled.
  function endingPage(memoC, seed, page, redraft) {
    var rnd = rngFor(seed, "endings|" + (redraft || 0) + "|" + page);
    var kinds = shuffle(range(memoC.endingLabels.length), rnd);
    return kinds.map(function (k) {
      var labels = memoC.endingLabels[k];
      return { kind: k, label: labels[(page + k) % labels.length] };
    });
  }

  /* ---------------- share link ---------------- */
  // "#d=1.<memo>.<item>.<number>.<place>.<food>.<animal>.<reason>.<ending>"
  // Only small numbers. Never words.
  var SHARE_KEYS = ["ITEM", "NUMBER", "PLACE", "FOOD", "ANIMAL", "REASON"];
  function encodeShare(memoIndex, picks) {
    var parts = [1, memoIndex];
    SHARE_KEYS.forEach(function (k) { parts.push(picks[k]); });
    parts.push(picks.ENDING);
    return "d=" + parts.join(".");
  }
  // The name of the small static page that carries the link preview for a
  // result: memo, ending kind and stated reason (3 x 6 x 40 = 720 pages).
  function shareCode(memoIndex, picks) { return memoIndex + "-" + picks.ENDING + "-" + picks.REASON; }
  function decodeShare(hash, memoC) {
    try {
      var h = String(hash || "").replace(/^#/, "");
      var m = /^d=([0-9.]{1,80})$/.exec(h);
      if (!m) return null;
      var p = m[1].split(".");
      if (p.length !== 9 || p[0] !== "1") return null;
      var nums = p.map(function (x) { return /^\d{1,4}$/.test(x) ? parseInt(x, 10) : -1; });
      if (nums.some(function (x) { return x < 0; })) return null;
      var memoIndex = nums[1];
      if (memoIndex >= memoC.memos.length) return null;
      var picks = {};
      for (var i = 0; i < SHARE_KEYS.length; i++) {
        var k = SHARE_KEYS[i];
        if (nums[2 + i] >= memoC.pools[k].length) return null;
        picks[k] = nums[2 + i];
      }
      if (nums[8] >= memoC.memos[memoIndex].endings.length) return null;
      picks.ENDING = nums[8];
      return { memoIndex: memoIndex, picks: picks };
    } catch (e) { return null; }
  }

  /* ---------------- misfiled items ---------------- */
  function drawerById(misC, id) { for (var i = 0; i < misC.drawers.length; i++) if (misC.drawers[i].id === id) return misC.drawers[i]; return null; }

  // How many ways can these tiles be split into the chosen drawers, four
  // each, if every tile may go in its own drawer or any "alt" drawer that is
  // on the board? A fair board has exactly one.
  function countGroupings(tiles, drawerIds, limit) {
    var cap = {}; drawerIds.forEach(function (d) { cap[d] = 4; });
    var opts = tiles.map(function (t) {
      var o = [t.drawer];
      (t.alt || []).forEach(function (a) { if (cap[a] !== undefined && o.indexOf(a) < 0) o.push(a); });
      return o;
    });
    // forced tiles first, then branch
    var order = range(tiles.length).sort(function (a, b) { return opts[a].length - opts[b].length; });
    var count = 0; limit = limit || 2;
    (function go(i) {
      if (count >= limit) return;
      if (i === order.length) { count++; return; }
      var o = opts[order[i]];
      for (var j = 0; j < o.length; j++) {
        if (cap[o[j]] > 0) { cap[o[j]]--; go(i + 1); cap[o[j]]++; }
      }
    })(0);
    return count;
  }

  function tilesFor(misC, drawerIds, itemIdx) {
    var tiles = [];
    drawerIds.forEach(function (id, k) {
      var d = drawerById(misC, id);
      itemIdx[k].forEach(function (ii) { var it = d.items[ii]; tiles.push({ t: it.t, drawer: id, alt: it.alt || [] }); });
    });
    return tiles;
  }

  /* Dealing rules (review 7):
     1. At most one occasion from misC.exclusive on a board (pocket, hand and
        park can each hold a leaf, a rock or a stick, so two of them on one
        board turns sorting into guesswork).
     2. No two tiles from DIFFERENT occasions share a key word (rock, sock,
        shoe, bathroom, half, shirt, need...). Key words are worked out from
        the content: any word, after misC.ignoreWords and a plain plural
        rule, that appears in tiles of two or more occasions.
     3. Exactly one grouping (countGroupings).
     4. Every occasion on the board has at least one tile that fits no other
        occasion on the board, so the Hint can always point at a safe one. */
  function words(t, ignore) {
    return String(t).toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(function (w) { return w && ignore.indexOf(w) < 0; })
      .map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; });
  }
  var kwCache = null, kwFor = null;
  function keyWords(misC) {
    if (kwFor === misC && kwCache) return kwCache;
    var ignore = misC.ignoreWords || [], seen = {};
    misC.drawers.forEach(function (d) { d.items.forEach(function (it) { words(it.t, ignore).forEach(function (w) { (seen[w] = seen[w] || {})[d.id] = true; }); }); });
    var out = Object.keys(seen).filter(function (w) { return Object.keys(seen[w]).length > 1; }).sort();
    kwFor = misC; kwCache = out;
    return out;
  }
  function legalDrawerSet(misC, ids) {
    var ex = misC.exclusive || [];
    return ids.filter(function (id) { return ex.indexOf(id) >= 0; }).length <= 1;
  }
  // Two tiles from different occasions that share a key word, or null.
  function keyWordClash(misC, tiles) {
    var kw = keyWords(misC), ignore = misC.ignoreWords || [], owner = {};
    for (var i = 0; i < tiles.length; i++) {
      var ws = words(tiles[i].t, ignore);
      for (var j = 0; j < ws.length; j++) {
        if (kw.indexOf(ws[j]) < 0) continue;
        var o = owner[ws[j]];
        if (o && o.drawer !== tiles[i].drawer) return { word: ws[j], a: o.t, b: tiles[i].t };
        if (!o) owner[ws[j]] = tiles[i];
      }
    }
    return null;
  }
  // A tile "fits only its own occasion here" when none of its alt occasions is on the board.
  function cleanTile(t, drawerIds) { return !(t.alt || []).some(function (a) { return drawerIds.indexOf(a) >= 0; }); }
  function everyOccasionHasCleanTile(tiles, ids) {
    return ids.every(function (id) { return tiles.some(function (t) { return t.drawer === id && cleanTile(t, ids); }); });
  }
  function fairDraw(misC, tiles, ids) {
    return countGroupings(tiles, ids) === 1 && !keyWordClash(misC, tiles) && everyOccasionHasCleanTile(tiles, ids);
  }
  // Four occasions in shuffled order, skipping any that would break rule 1.
  function pickDrawers(misC, rnd) {
    var ex = misC.exclusive || [], out = [], haveEx = false;
    shuffle(misC.drawers.map(function (d) { return d.id; }), rnd).forEach(function (id) {
      if (out.length >= 4) return;
      var isEx = ex.indexOf(id) >= 0;
      if (isEx && haveEx) return;
      if (isEx) haveEx = true;
      out.push(id);
    });
    return out;
  }

  // Deal a board: four occasions, four items each, positions shuffled.
  // A draw is kept only if it passes all four rules above (fairDraw);
  // tools/check_drawers.js checks every draw this function can produce.
  function dealMisfiled(misC, seed, attempt) {
    var rnd = rngFor(seed, "misfiled|" + (attempt || 0));
    var ids = pickDrawers(misC, rnd);
    var itemIdx, tiles, tries = 0;
    do {
      itemIdx = ids.map(function (id) { return shuffle(range(drawerById(misC, id).items.length), rnd).slice(0, 4).sort(); });
      tiles = tilesFor(misC, ids, itemIdx);
      tries++;
    } while (!fairDraw(misC, tiles, ids) && tries < 400);
    if (!fairDraw(misC, tiles, ids)) {
      // Safety net: walk through every possible draw for these drawers, from
      // a random starting point, until a fair one turns up. The checker
      // proves every drawer set has at least one fair draw.
      var subs = [];
      (function go(s, cur) { if (cur.length === 4) { subs.push(cur.slice()); return; } for (var i = s; i < 6; i++) { cur.push(i); go(i + 1, cur); cur.pop(); } })(0, []);
      var S = subs.length, total = S * S * S * S, start = Math.floor(rnd() * total);
      for (var k = 0; k < total; k++) {
        var x = (start + k) % total;
        itemIdx = [subs[x % S], subs[Math.floor(x / S) % S], subs[Math.floor(x / (S * S)) % S], subs[Math.floor(x / (S * S * S)) % S]];
        tiles = tilesFor(misC, ids, itemIdx);
        if (fairDraw(misC, tiles, ids)) break;
      }
    }
    var order = shuffle(range(16), rnd);
    return {
      drawers: ids, items: itemIdx,
      tiles: order.map(function (i) { return tiles[i]; }),
      endingIndex: Math.floor(rnd() * misC.endings.length)
    };
  }

  /* ---------------- misfiled: Hint and "Show me one" ----------------
     Both work on one unfiled occasion: the one the player has started on
     most (counting selected tiles), else the first unfiled one in slot
     order, skipping any whose safe tiles are all already selected. They
     only ever point at a "clean" tile: one that fits no other occasion
     dealt on this board, never a red herring. */
  function hintOccasion(board, found, sel) {
    sel = sel || [];
    var left = board.drawers.filter(function (d) { return found.indexOf(d) < 0; });
    if (!left.length) return null;
    function freeClean(id) { return board.tiles.some(function (t, i) { return t.drawer === id && sel.indexOf(i) < 0 && cleanTile(t, board.drawers); }); }
    var best = null, bestN = -1;
    left.forEach(function (id) {
      if (!freeClean(id)) return;
      var n = sel.filter(function (i) { return board.tiles[i].drawer === id; }).length;
      if (n > bestN) { bestN = n; best = id; }
    });
    return best || left[0];
  }
  function hintTile(board, occ, sel, salt) {
    sel = sel || [];
    var clean = [], free = [];
    board.tiles.forEach(function (t, i) { if (t.drawer === occ && cleanTile(t, board.drawers)) { clean.push(i); if (sel.indexOf(i) < 0) free.push(i); } });
    var pool = free.length ? free : clean;
    return pool.length ? pool[(salt || 0) % pool.length] : -1;
  }
  // Three tiles of one occasion, already selected; the player finds the
  // fourth. The tricky ones (tiles that could pass for another occasion on
  // this board) are the ones shown, so the fourth left to find is always a
  // safe one: it fits no other occasion here.
  function showOne(board, found, salt) {
    var occ = hintOccasion(board, found, []);
    if (!occ) return null;
    var mine = []; board.tiles.forEach(function (t, i) { if (t.drawer === occ) mine.push(i); });
    var clean = mine.filter(function (i) { return cleanTile(board.tiles[i], board.drawers); });
    var leave = clean[(salt || 0) % clean.length];
    return { occasion: occ, tiles: mine.filter(function (i) { return i !== leave; }), fourth: leave };
  }

  /* ---------------- field copy ----------------
     The form, the seven lines shown and which five changed are fixed once,
     from the seed, and frozen: flipping between copies only shows or hides
     what is already on the page and can never change a value. */
  function dealFieldCopy(fcC, seed, formIndex) {
    var rnd = rngFor(seed, "fieldcopy");
    if (formIndex == null) formIndex = Math.floor(rnd() * fcC.forms.length);
    var form = fcC.forms[formIndex], n = form.fields.length;
    var idx = shuffle(range(n), rngFor(seed, "fieldcopy|fields"));
    var changed = idx.slice(0, 5), same = idx.slice(5, 7);
    var shown = changed.concat(same).sort(function (a, b) { return a - b; });
    return Object.freeze({ formIndex: formIndex, shown: Object.freeze(shown.map(function (i) { return Object.freeze({ field: i, changed: changed.indexOf(i) >= 0 }); })) });
  }

  /* ---------------- one play ---------------- */
  function makeBatch(C, seed) {
    var r = rngFor(seed, "batch");
    var memoIndex = Math.floor(r() * C.memo.memos.length);
    var mis = dealMisfiled(C.misfiled, seed);
    var fc = C.fieldcopy ? dealFieldCopy(C.fieldcopy, seed) : null;   // game two has no field-copy puzzle
    var dd = rngFor(seed, "dd1");
    return {
      seed: seed,
      memoIndex: memoIndex,
      misfiled: mis,
      fieldcopy: fc,
      dd1: { fieldcopy: Math.floor(dd() * 3), misfiled: Math.floor(dd() * 3), memo: Math.floor(dd() * 3), tray: Math.floor(dd() * 3) },
      closingIndex: Math.floor(r() * C.closing.memos.length)
    };
  }
  // Does this batch repeat what was just played? history = list of recent
  // batches (newest last), each {memoIndex, formIndex, drawers}.
  function repeats(b, history) {
    if (!history || !history.length) return false;
    var last = history[history.length - 1], prev = history[history.length - 2];
    if (b.memoIndex === last.memoIndex || (prev && b.memoIndex === prev.memoIndex)) return true;
    if (b.fieldcopy && (b.fieldcopy.formIndex === last.formIndex || (prev && b.fieldcopy.formIndex === prev.formIndex))) return true;
    var shared = b.misfiled.drawers.filter(function (d) { return last.drawers.indexOf(d) >= 0; }).length;
    if (shared > 2) return true;
    // never the very same four drawers as the play before last either
    if (prev && b.misfiled.drawers.slice().sort().join() === prev.drawers.slice().sort().join()) return true;
    return false;
  }
  function summary(b) { return { memoIndex: b.memoIndex, formIndex: b.fieldcopy ? b.fieldcopy.formIndex : -1, drawers: b.misfiled.drawers.slice(), walk: b.walk != null ? b.walk : -1 }; }
  // Pick a fresh batch starting from a clock seed, stepping the seed until
  // it does not repeat recent plays. The final seed reproduces it exactly.
  function freshBatch(C, startSeed, history) {
    var s = ((startSeed % SEED_SPACE) + SEED_SPACE) % SEED_SPACE, b;
    for (var i = 0; i < 2000; i++) {
      b = makeBatch(C, s);
      if (!repeats(b, history)) return b;
      s = (s + 7919) % SEED_SPACE;
    }
    return b;
  }

  var api = {
    hashStr: hashStr, rngFor: rngFor, shuffle: shuffle, range: range, clockSeed: clockSeed, SEED_SPACE: SEED_SPACE,
    fill: fill, plain: plain, renderMemo: renderMemo, wordsFor: wordsFor, dealOrder: dealOrder, dealPage: dealPage, endingPage: endingPage,
    encodeShare: encodeShare, decodeShare: decodeShare, shareCode: shareCode,
    countGroupings: countGroupings, tilesFor: tilesFor, dealMisfiled: dealMisfiled, drawerById: drawerById,
    keyWords: keyWords, keyWordClash: keyWordClash, legalDrawerSet: legalDrawerSet, cleanTile: cleanTile, fairDraw: fairDraw,
    everyOccasionHasCleanTile: everyOccasionHasCleanTile, hintOccasion: hintOccasion, hintTile: hintTile, showOne: showOne,
    dealFieldCopy: dealFieldCopy, makeBatch: makeBatch, repeats: repeats, summary: summary, freshBatch: freshBatch
  };
  root.BureauEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
