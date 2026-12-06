/* Pictures made by the tools, not by the game: the 1200 x 630 link
   previews (the default one and one per result) and the promotional
   pictures with the QR code. Drawn with the same kit as the card. Loaded
   only by tools/render.html. */
(function () {
  "use strict";
  var P = window.BureauCard.parts, A = window.BureauArt;
  var NAVY = "#1f2b45", RED = "#a03f2e", CREAM = "#f4ecd9", INK = "#1b1b1b";
  var SERIF = "Caladea, Georgia, serif", SANS = "Inter, Arial, sans-serif";

  function frame(ctx, W, H, left, right, bandH) {
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = CREAM; ctx.fillRect(16, 16, W - 32, H - 32);
    ctx.fillStyle = NAVY; ctx.fillRect(16, 16, W - 32, bandH);
    ctx.fillStyle = CREAM; ctx.font = "700 " + Math.round(bandH * 0.36) + "px " + SANS;
    ctx.textBaseline = "alphabetic";
    P.spaced(ctx, left, 52, 16 + bandH * 0.66, 3.2, "left");
    if (right) P.spaced(ctx, right, W - 52, 16 + bandH * 0.66, 3.2, "right");
    ctx.fillStyle = RED; ctx.fillRect(16, 16 + bandH, W - 32, 9);
  }
  function footer(ctx, W, H, y, big, small) {
    ctx.fillStyle = NAVY; ctx.fillRect(0, y, W, H - y);
    ctx.fillStyle = CREAM; P.fitSpaced(ctx, big, 800, 34, 18, 0.4, W - 104);
    P.spaced(ctx, big, 52, y + (H - y) * 0.52, 0.4, "left");
    if (small) { ctx.fillStyle = "rgba(244,236,217,0.8)"; P.fitSpaced(ctx, small, 600, 19, 12, 0.2, W - 104); P.spaced(ctx, small, 52, y + (H - y) * 0.84, 0.2, "left"); }
  }
  // a figure with a soft contact shadow under it
  function figure(ctx, img, x, bottom, h) {
    var w = img.width * h / img.height;
    ctx.save(); ctx.fillStyle = "rgba(31,43,69,0.22)"; ctx.beginPath(); ctx.ellipse(x + w / 2, bottom - 2, w * 0.42, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.drawImage(img, x, bottom - h, w, h); return w;
  }

  /* ---- the default link preview ---- */
  function drawDefault(cv, d) {
    var W = 1200, H = 630; cv.width = W; cv.height = H; var ctx = cv.getContext("2d");
    frame(ctx, W, H, "BUREAU OF HUMAN MAINTENANCE", "FIELD OFFICE", 64);
    P.seal(ctx, 112, 190, 62);
    ctx.fillStyle = RED; ctx.font = "800 24px " + SANS; P.spaced(ctx, "SUB-ADULT UNITS", 196, 168, 4, "left");
    ctx.fillStyle = NAVY; ctx.font = "900 92px " + SANS; ctx.fillText("The In Tray", 190, 246);
    ctx.fillStyle = INK; ctx.font = "400 44px " + SERIF; ctx.fillText(d.line1, 56, 318);
    ctx.fillStyle = RED; ctx.font = "italic 400 32px " + SERIF; ctx.fillText(d.line2, 56, 366); ctx.fillText(d.line3, 56, 404);
    ctx.save(); ctx.translate(330, 474); ctx.scale(0.68, 0.68); P.stamp(ctx, "PENDING", 0, 0, 420, -7, P.rng(11)); ctx.restore();
    // Hollis with DD-1 on the desk
    ctx.fillStyle = "rgba(31,43,69,0.85)"; ctx.fillRect(700, 512, 460, 8);
    if (d.hollis) figure(ctx, d.hollis, 760, 514, 380);
    if (d.dd1) figure(ctx, d.dd1, 1040, 514, 150);
    footer(ctx, W, H, 540, d.address, d.satire);
  }

  /* ---- one result: memo, ending and stated reason ---- */
  function drawResult(cv, d) {
    var W = 1200, H = 630; cv.width = W; cv.height = H; var ctx = cv.getContext("2d");
    frame(ctx, W, H, "BUREAU OF HUMAN MAINTENANCE", d.no, 60);
    ctx.fillStyle = RED; P.fitSpaced(ctx, d.re.toUpperCase(), 800, 36, 22, 4, 760);
    P.spaced(ctx, d.re.toUpperCase(), 56, 150, 4, "left");
    ctx.fillStyle = NAVY; ctx.fillRect(56, 168, 760, 4);
    ctx.fillStyle = NAVY; ctx.font = "800 22px " + SANS; P.spaced(ctx, d.label.toUpperCase(), 56, 214, 3.4, "left");
    var head = [{ t: d.reason, slot: "R" }], HW = 676, hs = 104, hl;
    for (; hs >= 52; hs -= 4) { ctx.font = "700 " + hs + "px " + "Caladea, Georgia, serif"; hl = P.measureRich(ctx, head, HW); if (hl <= 2 || (hl <= 3 && hs <= 64)) break; }
    var lh = Math.round(hs * 1.16), pad = hs * 0.13, hy = 230 + Math.round(hs * 0.95);
    ctx.font = "700 " + hs + "px " + SERIF;
    P.drawRich(ctx, head, 56 + pad, hy, HW, hs, lh, { fg: NAVY, hlBg: RED, hlFg: CREAM });
    ctx.fillStyle = NAVY; ctx.font = "italic 400 31px " + SERIF; ctx.fillText(d.blind, 56, 510);
    P.seal(ctx, 1098, 446, 70);
    P.stamp(ctx, d.stamp, 968, 318, 390, -8, P.rng(d.seed || 5));
    footer(ctx, W, H, 540, d.issued + " " + d.address, d.satire);
    return hl > 3;
  }

  /* ---- the promotional pictures (QR code and address printed large) ---- */
  function drawQR(ctx, rows, x, y, size) {
    var n = rows.length, q = 4, cell = Math.floor(size / (n + q * 2)), real = cell * (n + q * 2);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, real, real);
    ctx.fillStyle = "#111827";
    rows.forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === "1") ctx.fillRect(x + (c + q) * cell, y + (r + q) * cell, cell, cell); });
    return real;
  }
  function drawPromo(cv, d, W, H) {
    cv.width = W; cv.height = H; var ctx = cv.getContext("2d"), tall = H > W;
    frame(ctx, W, H, "BUREAU OF HUMAN MAINTENANCE", "FIELD OFFICE", 84);
    P.seal(ctx, 126, 230, 70);
    ctx.fillStyle = RED; ctx.font = "800 28px " + SANS; P.spaced(ctx, "SUB-ADULT UNITS", 222, 206, 4, "left");
    ctx.fillStyle = NAVY; ctx.font = "900 104px " + SANS; ctx.fillText("The In Tray", 216, 292);
    ctx.fillStyle = INK; ctx.font = "400 50px " + SERIF; ctx.fillText(d.line1, 60, 392);
    ctx.fillStyle = RED; ctx.font = "italic 400 38px " + SERIF; ctx.fillText(d.line2, 60, 450); ctx.fillText(d.line3, 60, 498);
    var qy, qs, tx, colW;
    if (tall) {
      // a finished card, tilted, and the two staff members
      if (d.card) { ctx.save(); ctx.translate(290, 768); ctx.rotate(-4 * Math.PI / 180); ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(-172, -210, 360, 450); ctx.drawImage(d.card, -180, -225, 360, 450); ctx.restore(); }
      ctx.fillStyle = "rgba(31,43,69,0.85)"; ctx.fillRect(540, 984, 490, 8);
      if (d.hollis) figure(ctx, d.hollis, 570, 986, 430);
      if (d.dd1) figure(ctx, d.dd1, 880, 986, 170);
      qy = 1016; qs = 220;
    } else {
      ctx.fillStyle = "rgba(31,43,69,0.85)"; ctx.fillRect(680, 848, 350, 8);
      if (d.hollis) figure(ctx, d.hollis, 700, 850, 300);
      if (d.dd1) figure(ctx, d.dd1, 930, 850, 130);
      qy = 548; qs = 300;
    }
    var real = drawQR(ctx, d.qr, 60, qy, qs);
    tx = 60 + real + 30; colW = (tall ? W - 60 : 680) - tx;
    ctx.fillStyle = NAVY; ctx.font = "400 32px " + SERIF;
    var tl = P.wrapPlain(ctx, d.scan, colW), y = qy + 36;
    tl.forEach(function (t) { ctx.fillText(t, tx, y); y += 40; });
    ctx.fillStyle = RED; ctx.font = "italic 400 30px " + SERIF; ctx.fillText(d.free, tx, y + 6);
    // the address, large
    if (tall) { ctx.fillStyle = NAVY; P.fitSpaced(ctx, d.address, 800, 56, 28, 0.4, colW); P.spaced(ctx, d.address, tx, qy + real - 12, 0.4, "left"); }
    else { ctx.fillStyle = NAVY; P.fitSpaced(ctx, d.address, 800, 64, 30, 0.5, W - 120); P.spaced(ctx, d.address, 60, 946, 0.5, "left"); }
    footer(ctx, W, H, H - 96, d.bookLine, d.satire);
  }

  window.BureauPreview = { drawDefault: drawDefault, drawResult: drawResult, drawPromo: drawPromo };
})();
