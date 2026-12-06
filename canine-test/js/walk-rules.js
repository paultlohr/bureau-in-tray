/* The Walk: rules and solver. No screen code, no wording.
   Loaded by the page (window.WalkRules) and by the Node tools (require).
   The page, the layout maker and the checker all use these same functions. */
(function (root) {
  "use strict";

  var W = 7, H = 8, N = W * H;
  var DIRS = ["up", "right", "down", "left"];
  var DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
  var RING_COST = 3, STEP_COST = 1;

  // NB[i*4+d] = neighbour of cell i in direction d, or -1 off the board.
  var NB = new Int16Array(N * 4);
  for (var i = 0; i < N; i++) {
    for (var d = 0; d < 4; d++) {
      var r = Math.floor(i / W) + DR[d], c = (i % W) + DC[d];
      NB[i * 4 + d] = r < 0 || r >= H || c < 0 || c >= W ? -1 : r * W + c;
    }
  }
  function row(i) { return Math.floor(i / W); }
  function col(i) { return i % W; }
  function adjacent(a, b) { return Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1; }
  function dirOf(a, b) { for (var d = 0; d < 4; d++) if (NB[a * 4 + d] === b) return d; return -1; }

  // ring = the squares touching the tree, diagonals included
  function ringOf(tree, blockedFn) {
    var out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var r = row(tree) + dr, c = col(tree) + dc;
      if (r < 0 || r >= H || c < 0 || c >= W) continue;
      var j = r * W + c;
      if (!blockedFn || !blockedFn(j)) out.push(j);
    }
    return out;
  }

  /* A layout: { home, posts:[5], hedges:[], tree, track:[cells in a straight line], phase0 }
     prepare() turns it into lookup tables. opts.unitCost: ring costs 1 (used only
     by the layout maker to ask "does the squirrel matter"). opts.noCarrier: the
     mail carrier stays home (same purpose). */
  function prepare(L, opts) {
    opts = opts || {};
    var blocked = new Uint8Array(N), cost = new Uint8Array(N), postIdx = new Int8Array(N), isRing = new Uint8Array(N);
    postIdx.fill(-1); cost.fill(STEP_COST);
    L.hedges.forEach(function (h) { blocked[h] = 1; });
    blocked[L.tree] = 1;
    var ring = ringOf(L.tree, function (j) { return blocked[j]; });
    ring.forEach(function (j) { isRing[j] = 1; if (!opts.unitCost) cost[j] = RING_COST; });
    L.posts.forEach(function (p, k) { postIdx[p] = k; });
    var track = opts.noCarrier ? [] : L.track.slice();
    var P = {
      L: L, home: L.home, blocked: blocked, cost: cost, isRing: isRing, ring: ring, postIdx: postIdx,
      nPosts: L.posts.length, ALL: (1 << L.posts.length) - 1,
      track: track, period: track.length > 1 ? 2 * (track.length - 1) : 1, phase0: L.phase0 || 0
    };
    buildBounds(P);
    return P;
  }

  // Where the mail carrier stands after `steps` player steps (-1 = no carrier).
  function carrierAt(P, steps) {
    var t = P.track, n = t.length;
    if (!n) return -1;
    if (n === 1) return t[0];
    var p = (P.phase0 + steps) % P.period;
    return p < n ? t[p] : t[P.period - p];
  }

  /* ---- the one legality rule, used by the page and by the solver ----
     vis: Uint8Array of squares on the leash. steps: steps taken so far.
     Returns "" if the Unit may step onto v, else the reason. Leash cost is
     checked separately (see stepCost / canAfford). */
  function blockReason(P, vis, steps, v, allRead) {
    if (v < 0) return "edge";
    if (P.blocked[v]) return "blocked";
    var c1 = carrierAt(P, steps), c2 = carrierAt(P, steps + 1);
    if (v === c1 || v === c2) return "carrier";
    if (v === P.home) return allRead ? "" : "home";
    if (vis[v]) return "leash";
    return "";
  }
  function stepCost(P, v) { return P.cost[v]; }

  /* ---- game state (the page keeps one of these) ---- */
  function newState(P, budget) {
    var vis = new Uint8Array(N); vis[P.home] = 1;
    return { path: [P.home], vis: vis, read: 0, used: 0, budget: budget, won: false };
  }
  function here(S) { return S.path[S.path.length - 1]; }
  function steps(S) { return S.path.length - 1; }

  // All four directions with what would happen. ok = may step now.
  function options(P, S) {
    var u = here(S), allRead = S.read === P.ALL, out = [];
    for (var d = 0; d < 4; d++) {
      var v = NB[u * 4 + d];
      var why = S.won ? "won" : blockReason(P, S.vis, steps(S), v, allRead);
      var cost = v >= 0 ? P.cost[v] : 0;
      if (!why && S.used + cost > S.budget) why = "short";
      out.push({ dir: d, name: DIRS[d], v: v, ok: !why, why: why, cost: cost, ring: v >= 0 && !!P.isRing[v], post: v >= 0 ? P.postIdx[v] : -1 });
    }
    return out;
  }

  // Apply one step. Returns null if illegal, else what happened.
  function move(P, S, v) {
    var o = options(P, S).filter(function (x) { return x.v === v; })[0];
    if (!o || !o.ok) return null;
    var before = steps(S);
    S.path.push(v);
    S.used += o.cost;
    var ev = { v: v, dir: o.dir, cost: o.cost, ring: o.ring, post: -1, bark: false, won: false, carrier: carrierAt(P, before + 1) };
    if (v === P.home) { S.won = true; ev.won = true; return ev; }
    S.vis[v] = 1;
    if (o.post >= 0 && !(S.read & (1 << o.post))) { S.read |= 1 << o.post; ev.post = o.post; }
    if (ev.carrier >= 0 && adjacent(v, ev.carrier)) ev.bark = true;
    return ev;
  }

  function undo(P, S) {
    if (S.path.length < 2) return false;
    var v = S.path.pop();
    S.used -= P.cost[v];
    if (S.won) { S.won = false; return true; }
    S.vis[v] = 0;
    var k = P.postIdx[v];
    if (k >= 0) S.read &= ~(1 << k);
    return true;
  }

  // "ok" | "won" | "out" (out of leash) | "boxed" (no legal square)
  function status(P, S) {
    if (S.won) return "won";
    var o = options(P, S);
    if (o.some(function (x) { return x.ok; })) return "ok";
    if (S.used >= S.budget || o.some(function (x) { return x.why === "short"; })) return "out";
    return "boxed";
  }

  function cloneState(S) {
    return { path: S.path.slice(), vis: new Uint8Array(S.vis), read: S.read, used: S.used, budget: S.budget, won: S.won };
  }

  // Replay a list of squares (path[0] must be home). Returns the final state or null.
  function replay(P, budget, path) {
    var S = newState(P, budget);
    if (path[0] !== P.home) return null;
    for (var i = 1; i < path.length; i++) if (!move(P, S, path[i])) return null;
    return S;
  }

  /* ---------------- solver ----------------
     Exact search over (square, leash so far, posts read, carrier phase).
     The carrier phase is the step count, and the leash is the visited set,
     so a depth-first walk over self-avoiding paths covers the whole state.
     Pruning: a lower bound (cheapest tour through the unread posts and home,
     ignoring the leash and the carrier) and a flood-fill check that every
     unread post and home can still be reached. Both are safe (never cut a
     real solution). Iterative deepening on cost gives the cheapest walk. */
  var BIG = 9999;
  function buildBounds(P) {
    var targets = P.L.posts.concat([P.home]), T = targets.length;
    var D = [];
    for (var t = 0; t < T; t++) {
      // D[t][u] = cheapest cost to walk from u to target t (cost of each square entered)
      var dist = new Int32Array(N).fill(BIG), tgt = targets[t];
      dist[tgt] = 0;
      var changed = true;
      while (changed) {
        changed = false;
        for (var x = 0; x < N; x++) {
          if (dist[x] >= BIG) continue;
          if (P.blocked[x]) continue;
          for (var d = 0; d < 4; d++) {
            var y = NB[x * 4 + d];
            if (y < 0 || P.blocked[y]) continue;
            var nd = dist[x] + P.cost[x];
            if (nd < dist[y]) { dist[y] = nd; changed = true; }
          }
        }
      }
      D.push(dist);
    }
    var np = P.nPosts, G = [];
    // G[j][rem] = cheapest from post j through every post in rem, then home
    for (var j = 0; j < np; j++) G.push(new Int32Array(1 << np).fill(BIG));
    var masks = []; for (var m = 0; m < (1 << np); m++) masks.push(m);
    masks.sort(function (a, b) { return pop(a) - pop(b); });
    masks.forEach(function (rem) {
      for (var j = 0; j < np; j++) {
        if (rem & (1 << j)) continue;
        if (!rem) { G[j][rem] = D[np][P.L.posts[j]]; continue; }
        var best = BIG;
        for (var k = 0; k < np; k++) if (rem & (1 << k)) {
          var c = D[k][P.L.posts[j]] + G[k][rem & ~(1 << k)];
          if (c < best) best = c;
        }
        G[j][rem] = best;
      }
    });
    P.D = D; P.G = G;
  }
  function pop(m) { var c = 0; while (m) { c += m & 1; m >>= 1; } return c; }
  function lowerBound(P, u, rem) {
    if (!rem) return P.D[P.nPosts][u];
    var best = BIG;
    for (var k = 0; k < P.nPosts; k++) if (rem & (1 << k)) {
      var c = P.D[k][u] + P.G[k][rem & ~(1 << k)];
      if (c < best) best = c;
    }
    return best;
  }

  var markGen = 1, MARK = new Uint32Array(N), QUEUE = new Int16Array(N);
  function reachOK(P, vis, u, rem) {
    markGen++;
    var qh = 0, qt = 0, homeNear = false, seen = 0;
    QUEUE[qt++] = u; MARK[u] = markGen;
    while (qh < qt) {
      var x = QUEUE[qh++];
      for (var d = 0; d < 4; d++) {
        var y = NB[x * 4 + d];
        if (y < 0) continue;
        if (y === P.home) { homeNear = true; continue; }
        if (P.blocked[y] || vis[y] || MARK[y] === markGen) continue;
        MARK[y] = markGen; QUEUE[qt++] = y;
        var k = P.postIdx[y];
        if (k >= 0 && (rem & (1 << k))) seen |= 1 << k;
      }
    }
    return homeNear && (seen & rem) === rem;
  }

  /* search(P, S, bound, onSolution, limit)
     Walks every legal continuation of S whose total cost is <= bound.
     onSolution(path, cost) returns true to stop. Returns "stopped" | "done" | "limit". */
  function search(P, S, bound, onSolution, limit) {
    var vis = new Uint8Array(S.vis), path = S.path.slice(), nodes = 0, aborted = false;
    limit = limit || Infinity;
    function dfs(u, used, read, st) {
      if (++nodes > limit) { aborted = true; return true; }
      var rem = P.ALL & ~read;
      if (used + lowerBound(P, u, rem) > bound) return false;
      if (!reachOK(P, vis, u, rem)) return false;
      var allRead = rem === 0;
      for (var d = 0; d < 4; d++) {
        var v = NB[u * 4 + d];
        if (blockReason(P, vis, st, v, allRead)) continue;
        var nu = used + P.cost[v];
        if (nu > bound) continue;
        if (v === P.home) {
          path.push(v);
          var stop = onSolution(path, nu);
          path.pop();
          if (stop) return true;
          continue;
        }
        var k = P.postIdx[v], nr = k >= 0 ? read | (1 << k) : read;
        vis[v] = 1; path.push(v);
        var s = dfs(v, nu, nr, st + 1);
        vis[v] = 0; path.pop();
        if (s) return true;
      }
      return false;
    }
    if (S.won) { onSolution(path, S.used); return "stopped"; }
    var stopped = dfs(here(S), S.used, S.read, steps(S));
    return { result: aborted ? "limit" : stopped ? "stopped" : "done", nodes: nodes };
  }

  // Cheapest finish from state S within S.budget (or maxCost).
  // Returns { cost, path } | { none: true } | { limit: true }.
  function solveMin(P, S, maxCost, limit) {
    if (maxCost == null) maxCost = S.budget;
    var lb = S.used + lowerBound(P, here(S), P.ALL & ~S.read);
    var nodesLeft = limit || Infinity, found = null;
    for (var b = Math.max(lb, S.used); b <= maxCost; b++) {
      var r = search(P, S, b, function (p, c) { found = { cost: c, path: p.slice() }; return true; }, nodesLeft);
      if (found) { found.nodes = r.nodes; return found; }
      if (r.result === "limit") return { limit: true };
      nodesLeft -= r.nodes;
    }
    return { none: true };
  }

  /* Can the walk still be finished from S within its leash? Stops at the first
     walk found. Returns 1 (yes), 0 (no) or -1 (search hit its node limit: unknown). */
  function canFinish(P, S, limit) {
    if (S.won) return 1;
    var r = search(P, S, S.budget, function () { return true; }, limit);
    return r.result === "stopped" ? 1 : r.result === "done" ? 0 : -1;
  }
  /* How many squares to step back to reach the most recent state from which the
     walk can be finished. Returns { back: k } or { limit: true }. */
  function rewindTarget(P, S, limit) {
    var T = cloneState(S);
    for (var k = 1; T.path.length > 1; k++) {
      undo(P, T);
      var f = canFinish(P, T, limit);
      if (f === 1) return { back: k };
      if (f === -1) return { limit: true };
    }
    return { back: S.path.length - 1 };
  }

  // Post order of a path, as a string of post numbers ("02143").
  function postOrder(P, path) {
    var s = "";
    path.forEach(function (c) { if (P.postIdx[c] >= 0) s += P.postIdx[c]; });
    return s;
  }

  /* Obstacle pictures for the blocked squares (screen dressing, kept here so the
     checker can test it). Each picture has max (per board) and weight.
     Rules: no two identical pictures on touching squares (diagonals count), and
     each picture at most max times. Boards with more obstacles than the caps
     allow (over 8) first get extra hedges (the overflow picture), then extra
     pictures whose cap is 2; never a second car or gnome. A small backtracking
     search, seeded, so the result is fixed per seed. Returns one index per hedge. */
  function touching(a, b) { return a !== b && Math.abs(row(a) - row(b)) <= 1 && Math.abs(col(a) - col(b)) <= 1; }
  function dealObstacles(hedges, pics, rnd, overflowIdx) {
    var n = hedges.length, order = hedges.map(function (h, i) { return i; });
    for (var i = n - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    // a seeded preference order of pictures for each square (weighted draw without replacement)
    var prefs = hedges.map(function () {
      var left = pics.map(function (x, q) { return q; }), out = [];
      while (left.length) {
        var tot = left.reduce(function (a, q) { return a + pics[q].weight; }, 0), r = rnd() * tot, k = 0;
        while (r >= pics[left[k]].weight) { r -= pics[left[k]].weight; k++; }
        out.push(left.splice(k, 1)[0]);
      }
      return out;
    });
    function attempt(cap) {
      var out = new Array(n), used = pics.map(function () { return 0; }), steps = 0;
      function go(d) {
        if (d === n) return true;
        if (++steps > 20000) return false;
        var i = order[d], pr = prefs[i];
        for (var k = 0; k < pr.length; k++) {
          var p = pr[k];
          if (used[p] >= cap[p]) continue;
          if (hedges.some(function (h, m) { return out[m] === p && touching(h, hedges[i]); })) continue;
          out[i] = p; used[p]++;
          if (go(d + 1)) return true;
          out[i] = undefined; used[p]--;
        }
        return false;
      }
      return go(0) ? out : null;
    }
    var base = pics.map(function (x) { return x.max; }), res;
    for (var extra = 0; extra <= n; extra++) {
      var c1 = base.slice(); c1[overflowIdx] += extra;               // extra hedges only
      if ((res = attempt(c1))) return res;
      var c2 = base.map(function (m) { return m > 1 ? m + extra : m; }); // then any cap-2 picture
      if ((res = attempt(c2))) return res;
    }
    // cannot keep twins apart (should not happen): plain caps-free fill, cars and gnomes still capped
    return attempt(base.map(function (m) { return m > 1 ? n : m; })) || hedges.map(function () { return overflowIdx; });
  }

  var api = {
    W: W, H: H, N: N, DIRS: DIRS, NB: NB, RING_COST: RING_COST,
    row: row, col: col, adjacent: adjacent, dirOf: dirOf, ringOf: ringOf,
    prepare: prepare, carrierAt: carrierAt, blockReason: blockReason, stepCost: stepCost,
    newState: newState, here: here, steps: steps, options: options, move: move, undo: undo,
    status: status, cloneState: cloneState, replay: replay,
    dealObstacles: dealObstacles, touching: touching, lowerBound: lowerBound, search: search, solveMin: solveMin, canFinish: canFinish, rewindTarget: rewindTarget, postOrder: postOrder
  };
  root.WalkRules = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
