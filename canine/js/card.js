/* Draws the 1080 x 1350 memo card and the 1200 x 630 link picture on a canvas.
   Game two's look ("Forms in Triplicate"): the dark desk, three coloured copies
   fanned, the white memo with the picked words in navy blocks, the rough stamp,
   the dog, and one footer. Text uses the fonts the game ships (Libre Franklin,
   Source Serif 4, Courier Prime): callers wait for document.fonts first. */
(function () {
  "use strict";
  var NAVY = "#1f2b45", RED = "#8f3526", CREAM = "#f4ecd9", PAPER = "#fbf7ea", DESK = "#141c30", CANARY = "#f4e17c", PINK = "#f0c6bc",
    MANILA = "#dcc48e", PALE = "#c9d2e6", MUTED = "#4a5160", INK = NAVY;
  var W = 1080, H = 1350, L = 72, RT = W - 72;
  var SERIF = "'Source Serif 4', Georgia, serif", SANS = "'Libre Franklin', Arial, sans-serif", MONO = "'Courier Prime', 'Courier New', monospace";
  var FONTS = ["400 40px 'Source Serif 4'", "600 40px 'Source Serif 4'", "700 40px 'Libre Franklin'", "800 40px 'Libre Franklin'", "900 40px 'Libre Franklin'", "400 40px 'Courier Prime'", "700 40px 'Courier Prime'"];

  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; }

  function spaced(ctx, text, x, y, sp, align) {
    var ws = [], w = 0, i;
    for (i = 0; i < text.length; i++) { ws.push(ctx.measureText(text[i]).width); w += ws[i] + (i < text.length - 1 ? sp : 0); }
    var cx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    ctx.textAlign = "left";
    for (i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ws[i] + sp; }
    return w;
  }
  function fitSpaced(ctx, text, weight, max, min, sp, width) {
    var s = max;
    for (; s > min; s--) { ctx.font = weight + " " + s + "px " + SANS; var w = ctx.measureText(text).width + sp * (text.length - 1); if (w <= width) break; }
    ctx.font = weight + " " + s + "px " + SANS; return s;
  }

  /* ---- rich text: words made of pieces, some highlighted (the picks) ---- */
  function toWords(segs) {
    var words = [], cur = [];
    segs.forEach(function (s) {
      var parts = s.t.split(/( )/);
      parts.forEach(function (p) {
        if (p === " ") { if (cur.length) words.push(cur); cur = []; }
        else if (p) cur.push({ t: p, hl: !!s.slot });
      });
    });
    if (cur.length) words.push(cur);
    return words;
  }
  function layout(ctx, segs, maxW) {
    var words = toWords(segs), sp = ctx.measureText(" ").width, lines = [], line = [], lw = 0;
    words.forEach(function (wd) {
      var w = 0; wd.forEach(function (p) { p.w = ctx.measureText(p.t).width; w += p.w; });
      var add = (line.length ? sp : 0) + w;
      if (line.length && lw + add > maxW) { lines.push(line); line = []; lw = 0; add = w; }
      line.push({ pieces: wd, w: w }); lw += add;
    });
    if (line.length) lines.push(line);
    return { lines: lines, sp: sp };
  }
  function drawRich(ctx, segs, x, y, maxW, size, lh, style) {
    var lay = layout(ctx, segs, maxW), sp = lay.sp, pad = size * 0.13, top = size * 0.86, bot = size * 0.26;
    lay.lines.forEach(function (line, li) {
      var cx = x, by = y + li * lh, prevEndHl = false;
      line.forEach(function (wd, wi) {
        var ps = wd.pieces;
        if (wi) {
          if (prevEndHl && ps[0].hl) { ctx.fillStyle = style.hlBg; ctx.fillRect(cx - 0.5, by - top, sp + 1, top + bot); }
          cx += sp;
        }
        ps.forEach(function (p, pi) {
          if (p.hl) {
            var l = pi === 0 ? pad : pad * 0.35, r = pi === ps.length - 1 ? pad : pad * 0.3;
            ctx.fillStyle = style.hlBg; ctx.fillRect(cx - l, by - top, p.w + l + r, top + bot);
            ctx.fillStyle = style.hlFg;
          } else ctx.fillStyle = style.fg;
          ctx.fillText(p.t, cx, by);
          cx += p.w;
        });
        prevEndHl = ps[ps.length - 1].hl;
      });
    });
    return lay.lines.length;
  }
  function measureRich(ctx, segs, maxW) { return layout(ctx, segs, maxW).lines.length; }

  function stamp(ctx, word, cx, cy, maxW, rot, rand) {
    var sh = 170, c = document.createElement("canvas"), s = c.getContext("2d");
    s.font = "900 120px " + SANS;
    var size = 120; while (size > 28) { s.font = "900 " + size + "px " + SANS; if (s.measureText(word).width + word.length * size * 0.06 <= maxW - 110) break; size -= 2; }
    var sw = Math.min(maxW, Math.round(s.measureText(word).width + word.length * size * 0.06 + 110));
    c.width = sw + 40; c.height = sh + 40; s = c.getContext("2d"); s.translate(20, 20);
    s.strokeStyle = RED; s.fillStyle = RED;
    s.lineWidth = 12; s.strokeRect(6, 6, sw - 12, sh - 12);
    s.lineWidth = 4; s.strokeRect(24, 24, sw - 48, sh - 48);
    s.font = "900 " + size + "px " + SANS; s.textBaseline = "middle";
    spaced(s, word, sw / 2, sh / 2 + size * 0.04, size * 0.06, "center");
    s.globalCompositeOperation = "destination-out";
    for (var i = 0; i < 1100; i++) { var x = rand() * sw, y = rand() * sh, r = rand() * rand() * 4.2 + 0.4; s.globalAlpha = 0.35 + rand() * 0.65; s.beginPath(); s.arc(x, y, r, 0, 7); s.fill(); }
    for (var k = 0; k < 7; k++) { s.globalAlpha = 0.12 + rand() * 0.18; s.lineWidth = 2 + rand() * 6; s.beginPath(); var y0 = rand() * sh; s.moveTo(-10, y0); s.lineTo(sw + 10, y0 + (rand() - 0.5) * 40); s.stroke(); }
    s.globalAlpha = 1; s.globalCompositeOperation = "source-over";
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180); ctx.globalAlpha = 0.93; ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore();
  }

  function paper(ctx, rand, x0, y0, w, h, colour) {
    ctx.fillStyle = colour; ctx.fillRect(x0, y0, w, h);
    for (var i = 0; i < w * h / 90; i++) { ctx.fillStyle = rand() < 0.5 ? "rgba(31,43,69,0.05)" : "rgba(255,255,255,0.12)"; ctx.fillRect(x0 + rand() * w, y0 + rand() * h, 1 + rand() * 2, 1 + rand() * 2); }
  }
  function sheet(ctx, rand, x, y, w, h, rot, colour, flat) {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot * Math.PI / 180);
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowOffsetY = 6; ctx.shadowBlur = 14;
    ctx.fillStyle = colour; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = "transparent";
    if (!flat) paper(ctx, rand, -w / 2, -h / 2, w, h, colour); ctx.restore();
  }
  function wrapPlain(ctx, text, maxW) {
    var ws = String(text).split(" "), lines = [], cur = "";
    ws.forEach(function (w) { var t = cur ? cur + " " + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  // the navy dog drawn in cream (it sits on the dark desk)
  function tinted(img, w, h, colour) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; var t = c.getContext("2d");
    var r = Math.min(w / img.width, h / img.height), dw = img.width * r, dh = img.height * r;
    t.drawImage(img, (w - dw) / 2, h - dh, dw, dh);
    t.globalCompositeOperation = "source-in"; t.fillStyle = colour; t.fillRect(0, 0, w, h);
    return c;
  }
  function contain(ctx, img, x, y, w, h) {
    var r = Math.min(w / img.width, h / img.height), dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, x + (w - dw) / 2, y + h - dh, dw, dh);
  }

  // split one memo line (segments, some of them picks) into sentences; a pick never splits
  function splitSentences(segs) {
    var out = [], cur = [];
    segs.forEach(function (g) {
      if (g.slot) { cur.push(g); return; }
      var parts = g.t.split(/(?<=[.?]"?) +/);
      parts.forEach(function (pt, i) {
        if (pt) cur.push({ t: pt });
        if (i < parts.length - 1) { out.push(cur); cur = []; }
      });
    });
    if (cur.length) out.push(cur);
    return out.filter(function (sn) { return sn.some(function (g) { return g.t.trim(); }); });
  }
  function countPicks(lines) { var seen = []; lines.forEach(function (l) { l.forEach(function (g) { if (g.slot && seen.indexOf(g.t) < 0) seen.push(g.t); }); }); return seen.length; }

  /* d = { memo (renderMemo result), seed, words: { head, book, copy, cta, link, satire }, dog (loaded Image, optional) }
     returns { overflow }. */
  function draw(canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d"), rand = rng(d.seed || 7), m = d.memo, w = d.words || {};
    ctx.fillStyle = DESK; ctx.fillRect(0, 0, W, H);
    // header
    ctx.textBaseline = "alphabetic"; ctx.fillStyle = CREAM; ctx.font = "800 30px " + SANS;
    spaced(ctx, w.head || "BUREAU OF HUMAN MAINTENANCE", 56, 92, 4.8, "left");
    ctx.fillStyle = PALE; ctx.font = "400 26px " + MONO; ctx.textAlign = "right"; ctx.fillText(w.book || "Canine Units", W - 56, 90); ctx.textAlign = "left";
    // three copies fanned: pink, canary, then the white memo on top
    var px = 56, py = 128, pw = W - 112, ph = 968;
    sheet(ctx, rand, px + 14, py + 14, pw - 4, ph - 8, 1.6, PINK);
    sheet(ctx, rand, px - 6, py + 8, pw - 4, ph - 8, -1.1, CANARY);
    sheet(ctx, rand, px, py, pw, ph - 8, 0, PAPER);
    var x0 = px + 64, x1 = px + pw - 64, y = py + 52 + 40;
    ctx.fillStyle = NAVY; ctx.font = "900 40px " + SANS; spaced(ctx, String(m.no).toUpperCase(), x0, y, 4.8, "left");
    ctx.fillStyle = MUTED; ctx.font = "400 28px " + MONO; ctx.textAlign = "right"; ctx.fillText(w.copy || "White copy", x1, y); ctx.textAlign = "left";
    ctx.fillStyle = NAVY; ctx.fillRect(x0, y + 16, x1 - x0, 4);
    y += 70;
    ctx.font = "400 32px " + MONO; ctx.fillStyle = NAVY;
    wrapPlain(ctx, /^re:/i.test(m.re) ? m.re : "RE: " + m.re, x1 - x0).slice(0, 2).forEach(function (t) { ctx.fillText(t, x0, y); y += 43; });
    // the memo's card lines: picked words in navy blocks, the ruling line's picks in brick
    // body. The player's picks are the point of the card, so they are always drawn.
    // 1. the whole memo (its lines, then the ruling) if it fits at 30 px or more;
    // 2. otherwise a condensed memo: only the sentences that hold picks (in order, as many
    //    as fit, at least four picks), then the ruling. The type is sized up to fill the sheet.
    var top = y + 16, bottomLimit = py + ph - 8 - 170, maxW = x1 - x0, MIN = 30, size = 0, body = null, mode = "full";
    function heightAt(lines, sz) {
      ctx.font = "400 " + sz + "px " + SERIF;
      var t = 0; lines.forEach(function (l) { t += measureRich(ctx, l, maxW) * sz * 1.42 + sz * 0.45; }); return t;
    }
    function largest(lines, min, max) { for (var sz = max; sz >= min; sz--) if (top + heightAt(lines, sz) <= bottomLimit) return sz; return 0; }
    var full = (m.lines || []).concat(m.ending ? [m.ending] : []);
    size = largest(full, MIN, 50);
    if (size) body = full;
    else {
      mode = "condensed";
      var sents = [];
      (m.lines || []).forEach(function (l) { splitSentences(l).forEach(function (sn) { if (sn.some(function (g) { return g.slot; })) sents.push(sn); }); });
      var ruling = m.ending ? [m.ending] : [];
      // most sentences first; the largest type at which they fit
      for (var n = sents.length; n >= 1 && !body; n--) {
        var cand = sents.slice(0, n).concat(ruling);
        if (countPicks(cand) < 4 && n < sents.length) break;
        var sz = largest(cand, MIN, 50);
        if (sz) { body = cand; size = sz; }
      }
      if (!body) {   // last resort: the fewest sentences that still show four picks, smaller type
        var k = 1; while (k < sents.length && countPicks(sents.slice(0, k)) < 4) k++;
        body = sents.slice(0, k).concat(ruling); size = largest(body, 22, 50) || 22; mode = "condensed-small";
      }
    }
    var overflow = top + heightAt(body, size) > bottomLimit;
    ctx.font = "400 " + size + "px " + SERIF;
    var cy = top + size;
    body.forEach(function (l, i) {
      var isRuling = m.ending && l === m.ending;
      var n2 = drawRich(ctx, l, x0, cy, maxW, size, size * 1.42, { fg: INK, hlBg: isRuling ? RED : NAVY, hlFg: PAPER });
      cy += n2 * size * 1.42 + size * 0.45;
    });
    var drawn = [];
    body.forEach(function (l) { l.forEach(function (g) { if (g.slot && drawn.indexOf(g.t) < 0) drawn.push(g.t); }); });
    // the stamp, bottom right of the memo
    stamp(ctx, m.stamp, x1 - 190, py + ph - 8 - 96, 420, -9, rand);
    // footer: the dog in cream, the line, the address, the satire line
    var fy = py + ph + 34;
    if (d.dog) ctx.drawImage(tinted(d.dog, 250, 190, CREAM), 56, fy);
    var tx = 56 + 250 + 32, tw = W - 56 - tx;
    ctx.fillStyle = CREAM; ctx.font = "800 40px " + SANS;
    var ly = fy + 44;
    wrapPlain(ctx, w.cta || "", tw).slice(0, 2).forEach(function (t) { ctx.fillText(t, tx, ly); ly += 46; });
    // the address: 28 px, a little smaller only if a long address needs it (never under 22 px)
    var ls = 28; ctx.font = "400 " + ls + "px " + MONO;
    while (ls > 22 && ctx.measureText(w.link || "").width > tw) { ls--; ctx.font = "400 " + ls + "px " + MONO; }
    ctx.fillStyle = CANARY; ctx.fillText(w.link || "", tx, ly + 6);
    ctx.fillStyle = PALE; ctx.font = "400 24px " + SERIF; ctx.fillText(w.satire || "", tx, ly + 46);
    return { canvas: canvas, overflow: overflow, mode: mode, size: size, picks: drawn };
  }

  /* The link picture (1200 x 630): the case file with three copies on the left,
     the line and a large TAP HERE TO PLAY button on the right.
     d = { kicker, title, sub, head, line, button, satire, tab, dog (Image) } */
  function drawPoster(canvas, d) {
    var PW = 1200, PH = 630; canvas.width = PW; canvas.height = PH;
    var ctx = canvas.getContext("2d"), rand = rng(11);
    ctx.fillStyle = DESK; ctx.fillRect(0, 0, PW, PH);
    // folder: tab, body, three copies
    ctx.fillStyle = MANILA;
    roundRect(ctx, 40, 40, 300, 50, [14, 20, 0, 0]); ctx.fill();
    roundRect(ctx, 40, 84, 560, 506, [0, 16, 16, 16]); ctx.fill();
    ctx.fillStyle = NAVY; ctx.font = "700 22px " + MONO; ctx.fillText(d.tab || "CASE FILE C-884", 62, 74);
    sheet(ctx, rand, 74, 118, 512, 446, 2, PINK);
    sheet(ctx, rand, 66, 112, 512, 446, -1.2, CANARY);
    sheet(ctx, rand, 62, 106, 512, 446, 0, PAPER);
    ctx.fillStyle = RED; ctx.font = "800 24px " + SANS; spaced(ctx, d.kicker || "CANINE UNITS", 94, 166, 4.3, "left");
    ctx.fillStyle = NAVY; ctx.font = "900 68px " + SANS;
    var ty = 238; wrapPlain(ctx, d.title || "", 330).forEach(function (t) { ctx.fillText(t, 94, ty); ty += 68; });
    ctx.font = "400 28px " + SERIF; ty += 6;
    wrapPlain(ctx, d.sub || "", 290).forEach(function (t) { ctx.fillText(t, 94, ty); ty += 36; });
    if (d.dog) contain(ctx, d.dog, 374, 300, 190, 252);
    // right side
    var rx = 640, rw = PW - 48 - rx;
    ctx.fillStyle = CREAM; ctx.font = "800 24px " + SANS; spaced(ctx, d.head || "BUREAU OF HUMAN MAINTENANCE", rx, 130, 3.8, "left");
    ctx.font = "800 46px " + SANS; var hy = 196;
    wrapPlain(ctx, d.line || "", rw).forEach(function (t) { ctx.fillText(t, rx, hy); hy += 52; });
    // the button: canary, a hard brick shadow, a navy play triangle
    var by = hy + 24, bh = 112;
    ctx.fillStyle = RED; roundRect(ctx, rx, by + 8, rw, bh, 14); ctx.fill();
    ctx.fillStyle = CANARY; roundRect(ctx, rx, by, rw, bh, 14); ctx.fill();
    ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(rx + 34, by + 29); ctx.lineTo(rx + 76, by + 56); ctx.lineTo(rx + 34, by + 83); ctx.closePath(); ctx.fill();
    var bsize = 54; ctx.font = "900 " + bsize + "px " + SANS;
    while (bsize > 30 && ctx.measureText(d.button || "").width > rw - 120) { bsize -= 2; ctx.font = "900 " + bsize + "px " + SANS; }
    ctx.fillText(d.button || "", rx + 98, by + 56 + bsize * 0.36);
    ctx.fillStyle = PALE; ctx.font = "400 22px " + SERIF; ctx.fillText(d.satire || "", rx, by + bh + 64);
    return canvas;
  }
  // text that shrinks (to a floor) until it fits one line
  function fitText(ctx, text, weight, family, max, min, width) {
    var sz = max; ctx.font = weight + " " + sz + "px " + family;
    while (sz > min && ctx.measureText(text).width > width) { sz--; ctx.font = weight + " " + sz + "px " + family; }
    return sz;
  }
  // the canary TAP HERE TO PLAY button with a hard brick shadow
  function playButton(ctx, x, y, w, h, label, maxSize) {
    ctx.fillStyle = RED; roundRect(ctx, x, y + Math.round(h * 0.07), w, h, 14); ctx.fill();
    ctx.fillStyle = CANARY; roundRect(ctx, x, y, w, h, 14); ctx.fill();
    var t = h * 0.24; ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(x + h * 0.3, y + h / 2 - t); ctx.lineTo(x + h * 0.3 + t * 1.6, y + h / 2); ctx.lineTo(x + h * 0.3, y + h / 2 + t); ctx.closePath(); ctx.fill();
    var sz = fitText(ctx, label, "900", SANS, maxSize, 24, w - h * 0.3 - t * 1.6 - 40);
    ctx.fillText(label, x + h * 0.3 + t * 1.6 + 22, y + h / 2 + sz * 0.36);
  }

  /* One result's link picture (1200 x 630), for its share page. Flat colours (no grain),
     so it saves as a small palette PNG. d = { no, re, label, reason, stamp, head, line,
     button, address, satire, seed }. Returns true if the reason did not fit. */
  function drawShare(canvas, d) {
    var PW = 1200, PH = 630; canvas.width = PW; canvas.height = PH;
    var ctx = canvas.getContext("2d"), rand = rng(d.seed || 5);
    ctx.fillStyle = DESK; ctx.fillRect(0, 0, PW, PH);
    sheet(ctx, rand, 58, 52, 560, 534, 2, PINK, true);
    sheet(ctx, rand, 50, 46, 560, 534, -1.2, CANARY, true);
    sheet(ctx, rand, 44, 40, 560, 534, 0, PAPER, true);
    var x0 = 84, x1 = 564, y = 104;
    ctx.fillStyle = NAVY; ctx.font = "900 30px " + SANS; spaced(ctx, String(d.no).toUpperCase(), x0, y, 3.6, "left");
    ctx.fillRect(x0, y + 14, x1 - x0, 3);
    ctx.font = "400 24px " + MONO; y += 54;
    wrapPlain(ctx, d.re, x1 - x0).slice(0, 2).forEach(function (t) { ctx.fillText(t, x0, y); y += 32; });
    ctx.font = "400 26px " + SERIF; ctx.fillStyle = INK; y += 16; ctx.fillText(d.label + ":", x0, y); y += 18;
    // the stated reason, in a navy block, as large as fits
    var q = '"' + d.reason + '"', size, lines, over = true;
    for (size = 52; size >= 30; size -= 2) {
      ctx.font = "700 " + size + "px " + SANS; lines = wrapPlain(ctx, q, x1 - x0 - 24);
      if (lines.length * size * 1.3 <= 240) { over = false; break; }
    }
    lines.forEach(function (t) {
      var lw = ctx.measureText(t).width;
      ctx.fillStyle = NAVY; ctx.fillRect(x0, y + 6, lw + 24, size * 1.22);
      ctx.fillStyle = PAPER; ctx.fillText(t, x0 + 12, y + 6 + size * 0.98);
      y += size * 1.3;
    });
    stamp(ctx, d.stamp, 372, 478, 400, -8, rand);
    // right side
    var rx = 660, rw = PW - 48 - rx;
    ctx.fillStyle = CREAM; ctx.font = "800 22px " + SANS; spaced(ctx, d.head, rx, 104, 3.3, "left");
    ctx.font = "800 42px " + SANS; var hy = 172;
    wrapPlain(ctx, d.line, rw).forEach(function (t) { ctx.fillText(t, rx, hy); hy += 50; });
    playButton(ctx, rx, hy + 18, rw, 100, d.button, 46);
    var ay = hy + 18 + 100 + 64;
    ctx.fillStyle = CANARY; fitText(ctx, d.address, "400", MONO, 26, 18, rw); ctx.fillText(d.address, rx, ay);
    ctx.fillStyle = PALE; ctx.font = "400 20px " + SERIF; ctx.fillText(d.satire, rx, ay + 40);
    return over;
  }

  /* The promo picture with a QR code (1080 x 1350 or 1080 x 1080).
     d = { head, tab, kicker, title, sub, line, qr: ["0101..", ...], scan, free, address, satire, dog } */
  function drawPromo(canvas, d, PW, PH) {
    canvas.width = PW; canvas.height = PH;
    var ctx = canvas.getContext("2d"), rand = rng(17), tall = PH > PW;
    ctx.fillStyle = DESK; ctx.fillRect(0, 0, PW, PH);
    ctx.fillStyle = CREAM; ctx.font = "800 30px " + SANS; spaced(ctx, d.head, 56, 84, 4.8, "left");
    // the case file: tab, body, three copies, the title card with the dog
    var fx = 56, fy = 120, fw = PW - 112, fh = tall ? 500 : 360;
    ctx.fillStyle = MANILA; roundRect(ctx, fx, fy, 330, 54, [14, 20, 0, 0]); ctx.fill();
    roundRect(ctx, fx, fy + 48, fw, fh, [0, 16, 16, 16]); ctx.fill();
    ctx.fillStyle = NAVY; ctx.font = "700 26px " + MONO; ctx.fillText(d.tab, fx + 24, fy + 36);
    var sx = fx + 26, sy = fy + 74, sw = fw - 52, shh = fh - 52;
    sheet(ctx, rand, sx + 12, sy + 10, sw, shh, 1.6, PINK);
    sheet(ctx, rand, sx + 4, sy + 6, sw, shh, -1.0, CANARY);
    sheet(ctx, rand, sx, sy, sw, shh, 0, PAPER);
    ctx.fillStyle = RED; ctx.font = "800 28px " + SANS; spaced(ctx, d.kicker, sx + 40, sy + 66, 5, "left");
    ctx.fillStyle = NAVY; var ts = tall ? 88 : 62; ctx.font = "900 " + ts + "px " + SANS;
    var ty = sy + 66 + ts + 6; wrapPlain(ctx, d.title, sw * 0.6).forEach(function (t) { ctx.fillText(t, sx + 40, ty); ty += ts * 0.98; });
    var subSize = tall ? 32 : 28; ctx.font = "400 " + subSize + "px " + SERIF; ty += 8;
    wrapPlain(ctx, d.sub, sw * 0.62).forEach(function (t) { ctx.fillText(t, sx + 40, ty); ty += subSize * 1.3; });
    if (d.dog) contain(ctx, d.dog, sx + sw - 270, sy + 30, 240, shh - 40);
    // the line, then the QR code on white beside the scan words
    var ly = fy + 48 + fh + (tall ? 84 : 64);
    ctx.fillStyle = CREAM; ctx.font = "800 " + (tall ? 50 : 44) + "px " + SANS;
    wrapPlain(ctx, d.line, PW - 112).forEach(function (t) { ctx.fillText(t, 56, ly); ly += tall ? 58 : 52; });
    var qs = tall ? 300 : 230, qx = 56, qy = ly - 10;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(qx, qy, qs, qs);
    var n = d.qr.length, quiet = 4, mod = Math.floor(qs / (n + quiet * 2)), off = Math.floor((qs - mod * n) / 2);
    ctx.fillStyle = DESK;
    d.qr.forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === "1") ctx.fillRect(qx + off + c * mod, qy + off + r * mod, mod, mod); });
    var tx = qx + qs + 40, tw = PW - 56 - tx, yy = qy + 44;
    ctx.fillStyle = CREAM; ctx.font = "400 30px " + SERIF;
    wrapPlain(ctx, d.scan, tw).forEach(function (t) { ctx.fillText(t, tx, yy); yy += 40; });
    yy += 20; ctx.font = "700 30px " + SANS; wrapPlain(ctx, d.free, tw).forEach(function (t) { ctx.fillText(t, tx, yy); yy += 40; });
    ctx.fillStyle = CANARY; fitText(ctx, d.address, "700", MONO, 32, 22, PW - 112);
    ctx.fillText(d.address, 56, qy + qs + 56);
    ctx.fillStyle = PALE; ctx.font = "400 24px " + SERIF; ctx.fillText(d.satire, 56, Math.min(PH - 40, qy + qs + 104));
    return canvas;
  }
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Array.isArray(r) ? r : [r, r, r, r];
    ctx.beginPath(); ctx.moveTo(x + rr[0], y); ctx.lineTo(x + w - rr[1], y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr[1]);
    ctx.lineTo(x + w, y + h - rr[2]); ctx.quadraticCurveTo(x + w, y + h, x + w - rr[2], y + h); ctx.lineTo(x + rr[3], y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr[3]);
    ctx.lineTo(x, y + rr[0]); ctx.quadraticCurveTo(x, y, x + rr[0], y); ctx.closePath();
  }
  function fontsReady() {
    try { if (document.fonts && document.fonts.load) return Promise.all(FONTS.map(function (f) { return document.fonts.load(f); })); } catch (e) { /* fall through */ }
    return Promise.resolve();
  }
  function loadImg(src) {
    return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
  }

  window.BureauCard = { draw: draw, splitSentences: splitSentences, drawPoster: drawPoster, drawShare: drawShare, drawPromo: drawPromo, fontsReady: fontsReady, loadImg: loadImg, W: W, H: H,
    parts: { spaced: spaced, fitSpaced: fitSpaced, drawRich: drawRich, measureRich: measureRich, stamp: stamp, paper: paper, wrapPlain: wrapPlain, rng: rng } };
})();
