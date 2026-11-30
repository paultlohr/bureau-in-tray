/* Draws the 1080 x 1350 memo card on a canvas. Everything is drawn in code
   (no image files), so the canvas can always be saved, even from disk.
   Layout: header band, RE line, the child's stated reason as the headline,
   up to three short ruling lines, the ruling's stamp word, a pictogram of
   the chosen item, the seal, and one footer with the book and address. */
(function () {
  "use strict";
  var NAVY = "#1f2b45", RED = "#a03f2e", CREAM = "#f4ecd9", INK = "#1b1b1b";
  var W = 1080, H = 1350, L = 72, RT = W - 72;
  var SERIF = "Caladea, Georgia, serif", SANS = "Inter, Arial, sans-serif";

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

  function seal(ctx, cx, cy, r) {
    var k = r / 100; ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.arc(0, 0, 95 * k, 0, 7); ctx.stroke();
    ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(0, 0, 79 * k, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.arc(0, 0, 50 * k, 0, 7); ctx.stroke();
    var text = "BUREAU OF HUMAN MAINTENANCE · FIELD OFFICE · ";
    ctx.fillStyle = NAVY; ctx.font = "700 " + (13.5 * k) + "px " + SANS; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var step = (Math.PI * 2) / text.length;
    for (var i = 0; i < text.length; i++) { ctx.save(); ctx.rotate(-Math.PI / 2 + i * step + step / 2); ctx.translate(0, -64 * k); ctx.fillText(text[i], 0, 0); ctx.restore(); }
    ctx.fillStyle = RED; ctx.beginPath();
    for (var j = 0; j < 10; j++) { var rr = (j % 2 ? 17 : 38) * k, a = -Math.PI / 2 + j * Math.PI / 5; ctx[j ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore(); ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  }

  function stamp(ctx, word, cx, cy, maxW, rot, rand) {
    var sh = 170, c = document.createElement("canvas"), s = c.getContext("2d");
    s.font = "900 120px " + SANS;
    var size = 120; while (size > 48) { s.font = "900 " + size + "px " + SANS; if (s.measureText(word).width + word.length * size * 0.06 <= maxW - 110) break; size -= 2; }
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

  /* d = { memo (renderMemo result), book, seed } ; returns {canvas, overflow} */
  function draw(canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d"), rand = rng(d.seed || 7), m = d.memo, overflow = false;
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = CREAM; ctx.fillRect(18, 18, W - 36, H - 36);
    for (var i = 0; i < 9000; i++) { ctx.fillStyle = rand() < 0.5 ? "rgba(120,96,60,0.07)" : "rgba(255,255,255,0.13)"; ctx.fillRect(18 + rand() * (W - 36), 18 + rand() * (H - 36), 1 + rand() * 2, 1 + rand() * 2); }

    // band
    ctx.fillStyle = NAVY; ctx.fillRect(18, 18, W - 36, 84);
    ctx.fillStyle = CREAM; ctx.font = "700 27px " + SANS;
    spaced(ctx, "BUREAU OF HUMAN MAINTENANCE", L - 10, 72, 3.6, "left");
    spaced(ctx, m.no, RT + 10, 72, 3.6, "right");
    ctx.fillStyle = RED; ctx.fillRect(18, 102, W - 36, 10);

    // RE line
    ctx.fillStyle = RED; fitSpaced(ctx, m.re.toUpperCase(), 800, 40, 26, 5, RT - L);
    spaced(ctx, m.re.toUpperCase(), L, 176, 5, "left");
    ctx.fillStyle = NAVY; ctx.fillRect(L, 202, RT - L, 4);

    // label + headline (the stated reason)
    ctx.fillStyle = NAVY; ctx.font = "800 27px " + SANS;
    spaced(ctx, d.reasonLabel.toUpperCase(), L, 262, 4, "left");
    var head = [{ t: '"' }, { t: m.reason, slot: "REASON" }, { t: '."' }];
    var hs = 124, hl;
    for (; hs >= 64; hs -= 4) { ctx.font = "700 " + hs + "px " + SERIF; hl = measureRich(ctx, head, RT - L - 10); if (hl <= 2 || (hl <= 3 && hs <= 96)) break; }
    if (hl > 3) overflow = true;
    var lhH = Math.round(hs * 1.17), hy = 262 + 28 + hs;
    ctx.font = "700 " + hs + "px " + SERIF;
    drawRich(ctx, head, L + 4, hy, RT - L - 10, hs, lhH, { fg: NAVY, hlBg: RED, hlFg: CREAM });
    var yAfter = hy + (hl - 1) * lhH + Math.round(hs * 0.45);

    // ruling lines (2 or 3 short sentences)
    ctx.fillStyle = NAVY; ctx.fillRect(L, yAfter, 120, 6);
    var top = yAfter + 36, bottomLimit = 1000, cs = 60, lhC, total;
    for (; cs >= 38; cs -= 2) {
      ctx.font = "400 " + cs + "px " + SERIF; lhC = Math.round(cs * 1.24);
      total = 0; m.card.forEach(function (l) { total += measureRich(ctx, l, RT - L) * lhC + Math.round(cs * 0.36); });
      if (top + cs + total - Math.round(cs * 0.36) <= bottomLimit) break;
    }
    if (top + cs + total - Math.round(cs * 0.36) > bottomLimit) overflow = true;
    var cy = top + cs;
    ctx.font = "400 " + cs + "px " + SERIF;
    m.card.forEach(function (l) { var n = drawRich(ctx, l, L, cy, RT - L, cs, lhC, { fg: INK, hlBg: RED, hlFg: CREAM }); cy += n * lhC + Math.round(cs * 0.36); });

    // stamp, pictogram, seal
    stamp(ctx, m.stamp, 330, 1120, 560, -6 - rand() * 4, rand);
    window.BureauArt.drawPicto(ctx, m.icon, 668, 1036, 160);
    seal(ctx, 948, 1118, 96);

    // footer
    ctx.fillStyle = NAVY; ctx.fillRect(L, 1236, RT - L, 3);
    var foot = d.book.cardFooter + " · " + d.book.webAddress;
    ctx.fillStyle = NAVY; fitSpaced(ctx, foot, 700, 28, 18, 0.5, RT - L);
    spaced(ctx, foot, L, 1281, 0.5, "left");
    ctx.fillStyle = RED; fitSpaced(ctx, d.book.satire.toUpperCase(), 700, 21, 14, 2.4, RT - L);
    spaced(ctx, d.book.satire.toUpperCase(), L, 1318, 2.4, "left");
    return { canvas: canvas, overflow: overflow };
  }

  window.BureauCard = { draw: draw, W: W, H: H };
})();
