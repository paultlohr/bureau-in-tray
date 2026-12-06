/* Memory first, browser storage only as a bonus. If storage is blocked or
   throws (private mode, in-app browsers, opened from disk), everything still
   works for the visit; nothing in the game is ever locked behind it. */
(function () {
  "use strict";
  var mem = {}, PREFIX = "bureau.canine.";
  function get(k) {
    try { var v = window.localStorage.getItem(PREFIX + k); if (v != null) return JSON.parse(v); } catch (e) { /* storage unavailable */ }
    return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
  }
  function set(k, v) {
    mem[k] = v;
    try { window.localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* memory only */ }
  }
  window.BureauStore = { get: get, set: set };
})();

/* Optional sound, off by default: a stamp thunk and a soft tick, made in code. */
(function () {
  "use strict";
  var ctx = null, on = false;
  function ac() {
    if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ctx = new A(); } catch (e) { return null; } }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) { /* ignore */ } }
    return ctx;
  }
  function tick() {
    if (!on) return; var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = "triangle"; o.frequency.setValueAtTime(1500, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.06);
  }
  function thunk() {
    if (!on) return; var c = ac(); if (!c) return;
    var t = c.currentTime, len = Math.floor(c.sampleRate * 0.18), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var n = c.createBufferSource(); n.buffer = buf;
    var f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
    var g = c.createGain(); g.gain.value = 0.5;
    n.connect(f); f.connect(g); g.connect(c.destination); n.start(t);
    var o = c.createOscillator(), og = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.2);
    og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.3);
  }
  window.BureauSound = { tick: tick, thunk: thunk, set: function (v) { on = !!v; if (on) ac(); }, get: function () { return on; } };
})();
