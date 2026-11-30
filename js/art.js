/* Everything drawn in code: seal, rubber stamp, desk equipment, DD-1 and the
   small pictograms used on the card. Each pictogram is a list of
   [colour, SVG path] in a 48 x 48 box, so the same drawing works on the
   page (SVG) and on the card (canvas Path2D). No image files. */
(function () {
  "use strict";
  var N = "#1f2b45", R = "#a03f2e", K = "#f4ecd9", T = "#74d9cf", S = "#5c6a88";

  function circ(cx, cy, r) { return "M" + (cx - r) + " " + cy + " a" + r + " " + r + " 0 1 0 " + (2 * r) + " 0 a" + r + " " + r + " 0 1 0 " + (-2 * r) + " 0 Z"; }
  function ell(cx, cy, rx, ry) { return "M" + (cx - rx) + " " + cy + " a" + rx + " " + ry + " 0 1 0 " + (2 * rx) + " 0 a" + rx + " " + ry + " 0 1 0 " + (-2 * rx) + " 0 Z"; }

  /* ---------- pictograms for the card (one per kind of item) ---------- */
  var PICTO = {
    shoe: [[N, "M4 35 V21 Q4 16 9 16 H16 Q18.5 16 19.5 18.5 L22 23.5 Q24 25.5 28 26.3 L38 28.2 Q45 30 45 35.5 V37 H4 Z"], [R, "M4 37 H45 V41.5 H4 Z"], [K, "M18.5 21.6 L22 19.4 L23 20.9 L19.5 23.1 Z M21.8 25 L25.3 22.8 L26.3 24.3 L22.8 26.5 Z"]],
    cup: [[N, "M11 13 H37 L33.5 41 Q33.2 44 30.5 44 H17.5 Q14.8 44 14.5 41 Z"], [K, "M12.4 22 H35.6 L35.1 26 H12.9 Z"], [R, "M25.5 3 H28.5 L27.6 13 H24.6 Z"], [N, "M9 10 H39 V14 H9 Z"]],
    blanket: [[N, "M6 12 H42 Q45 12 45 15 V29 H3 V15 Q3 12 6 12 Z"], [R, "M3 29 H45 V37 Q45 40 42 40 H6 Q3 40 3 37 Z"], [K, "M7 18 H41 V19.6 H7 Z M7 23.5 H41 V25.1 H7 Z M7 33.5 H41 V35 H7 Z"], [R, "M37 12 H42 Q45 12 45 15 V20 Z"]],
    dinosaur: [[N, ell(21, 30, 13, 8.5)], [N, "M28 26 Q33 22 34 12 L39 12 Q39 24 32 31 Z"], [N, ell(39, 10, 6, 4)], [N, "M10 27 Q4 30 1 38 Q7 35 12 33 Z"],
      [N, "M11 34 H16 V44 H11 Z M18 35 H22.5 V43 H18 Z M24 35 H28.5 V43 H24 Z M29 34 H34 V44 H29 Z"], [K, circ(41, 9, 1.3)], [R, "M15 22.5 L18 18 L21 22 Z M22 22 L25 17.5 L28 21.8 Z"]],
    rock: [[N, "M6 36 Q4 28 10 22 Q16 14 26 15 Q38 16 42 26 Q46 36 38 39.5 Q24 43 12 40.5 Q7 39.5 6 36 Z"], [K, "M13.5 25 Q17 19 24 18.6 V21.2 Q19 21.6 16.3 26.2 Z"], [S, "M30 33 Q34 31 37 33 Q34 34.5 30 33 Z"]],
    book: [[N, "M6 8 H38 Q42 8 42 12 V41 H10 Q6 41 6 37 Z"], [K, "M10 34.5 H42 V38.5 H10 Q8.5 38.5 8.5 36.5 Q8.5 34.5 10 34.5 Z"], [R, "M29 8 V21 L32.5 17.8 L36 21 V8 Z"]],
    bear: [[N, circ(15, 9, 5) + circ(33, 9, 5) + circ(24, 17, 11) + ell(24, 36, 12, 10)], [K, ell(24, 20.5, 5, 4) + circ(19.5, 14, 1.4) + circ(28.5, 14, 1.4)], [N, circ(24, 19.5, 1.7)], [R, "M18 27 L24 29.5 L30 27 L30 32 L24 29.5 L18 32 Z"]],
    crown: [[N, "M5 39 V15 L14.5 26 L24 9 L33.5 26 L43 15 V39 Z"], [R, "M5 33 H43 V39 H5 Z"], [K, circ(24, 29, 2.2) + circ(14, 30, 1.6) + circ(34, 30, 1.6)]],
    backpack: [[N, "M19 3 H29 V10 H26 V6.5 H22 V10 H19 Z"], [N, "M11 15 Q11 8 18 8 H30 Q37 8 37 15 V42 Q37 45 34 45 H14 Q11 45 11 42 Z"], [R, "M15.5 27 H32.5 V38 Q32.5 40.5 30 40.5 H18 Q15.5 40.5 15.5 38 Z"], [K, "M15.5 21 H32.5 V23 H15.5 Z"]],
    ball: [[N, circ(24, 24, 19)], [R, "M5.3 21 H42.7 Q43.3 24 42.7 27 H5.3 Q4.7 24 5.3 21 Z"], [K, "M13 12 Q17 8.5 22 8 V10.6 Q17.6 11.3 14.8 14 Z"]],
    crayon: [[N, "M9 11 H33 V26 H9 Z"], [R, "M33 11 L42 16.8 Q44.2 18.5 42 20.2 L33 26 Z M5.5 11 H9 V26 H5.5 Q4 26 4 24.5 V12.5 Q4 11 5.5 11 Z"], [K, "M12.5 11 H15 V26 H12.5 Z M27 11 H29.5 V26 H27 Z M17.5 16.6 H24.5 V20.4 H17.5 Z"],
      [R, "M4 40 L11 34.5 L18 40 L25 34.5 L32 40 L39 34.5 L44.5 38.5 L44.5 42 L39 38 L32 43.5 L25 38 L18 43.5 L11 38 L4 43.5 Z"]],
    sock: [[N, "M17 5 H32 V26 Q32 30.5 29.5 33 L20.5 42 Q16 46.5 11 42 Q6.5 37.5 11 33 L17 27 Z"], [R, "M17 5 H32 V11 H17 Z"], [K, "M17 15 H32 V16.8 H17 Z"]]
  };

  /* ---------- DD-1, the office cat (flat navy, teal eyes) ---------- */
  // three poses in a 48 x 48 box
  var DD1 = {
    sit: [[N, "M31 43 Q43 44 41 33 Q40 29 37 30 Q39 33.5 38 37.5 Q36 40.5 30 40 Z"], [N, "M11 46 Q9 34 13 26 Q11 22 11 18 L9 7.5 L16 12.5 Q21 10.8 26 12.5 L33 7.5 L31 18 Q31 22 29 26 Q35 34 33 46 Z"], [R, "M13 25 H29 V27.4 H13 Z"], [T, ell(17.2, 18.6, 1.9, 1.5) + ell(24.8, 18.6, 1.9, 1.5)]],
    loaf: [[N, "M4 40 Q4 29 14 27 L13 19 L18.5 23.5 Q22.5 22.5 26.5 23.5 L32 19 L31 27 Q42 29 44 40 Q44 44 40 44 H8 Q4 44 4 40 Z"], [R, "M13 31.6 H31 V33.8 H13 Z"], [T, ell(18.5, 28.2, 1.9, 1.2) + ell(25.5, 28.2, 1.9, 1.2)]],
    back: [[N, "M17 43 Q5 44 7 33 Q8 29 11 30 Q9 33.5 10 37.5 Q12 40.5 18 40 Z"], [N, "M15 46 Q13 34 17 26 Q15 22 15 18 L13 7.5 L20 12.5 Q25 10.8 30 12.5 L37 7.5 L35 18 Q35 22 33 26 Q39 34 37 46 Z"]]
  };

  /* ---------- desk equipment for the In Tray rows (64 x 64) ---------- */
  var EQUIP = {
    // filing cabinet, three drawers, label holders and pulls
    misfiled: [[N, "M10 4 H54 Q56 4 56 6 V60 H8 V6 Q8 4 10 4 Z"], [K, "M12 8 H52 V24 H12 Z M12 26 H52 V42 H12 Z M12 44 H52 V58 H12 Z"],
      [N, "M24 11 H40 V17 H24 Z M24 29 H40 V35 H24 Z M24 47 H40 V53 H24 Z"], [K, "M26 12.6 H38 V15.4 H26 Z M26 30.6 H38 V33.4 H26 Z M26 48.6 H38 V51.4 H26 Z"],
      [R, "M27 19 H37 V21.6 H27 Z M27 37 H37 V39.6 H27 Z M27 54.6 H37 V56.6 H27 Z"]],
    // light table with two sheets and a magnifier
    fieldcopy: [[N, "M4 40 L12 16 H58 L50 40 Z"], [K, "M9.5 37 L15.5 19 H53.5 L47.5 37 Z"], [N, "M18 23 H34 V25 H18 Z M17 28 H31 V30 H17 Z M16 33 H33 V35 H16 Z"],
      [N, "M6 41 H52 V46 H6 Z M10 46 H14 V58 H10 Z M44 46 H48 V58 H44 Z"],
      [R, circ(44, 26, 9.5)], [K, circ(44, 26, 6.5)], [R, "M50 32 L60 42 L57 45 L47 35 Z"]],
    // typewriter with a sheet and a red redaction marker
    memo: [[N, "M16.5 2.5 H47.5 V25 H16.5 Z"], [K, "M18 4 H46 V24 H18 Z"], [N, "M22 9 H42 V11 H22 Z"], [N, "M22 14 H31 V16 H22 Z"], [N, "M33 13 H42 V17 H33 Z"],
      [N, "M8 24 H56 V30 H8 Z M6 30 H58 L60 54 Q60 58 56 58 H8 Q4 58 4 54 Z"],
      [K, circ(15, 38, 2.3) + circ(23, 38, 2.3) + circ(31, 38, 2.3) + circ(39, 38, 2.3) + circ(47, 38, 2.3) + circ(19, 45, 2.3) + circ(27, 45, 2.3) + circ(35, 45, 2.3) + circ(43, 45, 2.3) + "M20 50.5 H44 V53 H20 Z"],
      [R, "M44 2 L50 0 L60 22 L54 24 Z"], [N, "M54 24 L60 22 L61 25 L56 27 Z"]]
  };

  function svgOf(paths, view, cls, label) {
    var a = label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true" focusable="false"';
    return '<svg class="' + (cls || "") + '" viewBox="0 0 ' + view + " " + view + '" xmlns="http://www.w3.org/2000/svg"' + a + ">" +
      paths.map(function (p) { return '<path fill="' + p[0] + '" fill-rule="evenodd" d="' + p[1] + '"/>'; }).join("") + "</svg>";
  }
  function picto(name, cls) { return svgOf(PICTO[name] || PICTO.rock, 48, cls); }
  function dd1(pose, cls) { return svgOf(DD1[pose] || DD1.sit, 48, cls); }
  function equip(name, cls) { return svgOf(EQUIP[name], 64, cls); }
  function drawPicto(ctx, name, x, y, size) {
    var paths = PICTO[name] || PICTO.rock, k = size / 48;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    paths.forEach(function (p) { ctx.fillStyle = p[0]; ctx.fill(new Path2D(p[1]), "evenodd"); });
    ctx.restore();
  }

  /* ---------- seal (the social seal: ring text and a red star) ---------- */
  var sealN = 0;
  function seal(size) {
    var id = "sealpath" + (sealN++), pts = [];
    for (var j = 0; j < 10; j++) { var rr = j % 2 ? 17 : 38, a = -Math.PI / 2 + j * Math.PI / 5; pts.push((100 + Math.cos(a) * rr).toFixed(1) + "," + (100 + Math.sin(a) * rr).toFixed(1)); }
    return '<svg class="seal" width="' + size + '" height="' + size + '" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Seal of the Bureau of Human Maintenance">' +
      '<circle cx="100" cy="100" r="95" fill="none" stroke="' + N + '" stroke-width="6"/>' +
      '<circle cx="100" cy="100" r="79" fill="none" stroke="' + N + '" stroke-width="2"/>' +
      '<defs><path id="' + id + '" d="M100,100 m-63,0 a63,63 0 1,1 126,0 a63,63 0 1,1 -126,0"/></defs>' +
      '<text font-family="Inter, Arial, sans-serif" font-weight="700" font-size="13.2" fill="' + N + '" letter-spacing="1.2"><textPath href="#' + id + '" startOffset="0">BUREAU OF HUMAN MAINTENANCE · FIELD OFFICE ·</textPath></text>' +
      '<circle cx="100" cy="100" r="50" fill="none" stroke="' + N + '" stroke-width="1.5"/><polygon points="' + pts.join(" ") + '" fill="' + R + '"/></svg>';
  }

  /* ---------- rubber stamp, rough ink (SVG noise filter) ---------- */
  var stampN = 0;
  function stamp(word, opt) {
    opt = opt || {};
    var fs = opt.fs || 50, ls = 3, w = Math.max(220, Math.round(word.length * fs * 0.74 + 70)), h = Math.round(fs * 1.9), sd = (opt.seed || 7) + (stampN++);
    var id = "ink" + sd + "x" + stampN;
    return '<svg viewBox="0 0 ' + w + " " + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Stamped: ' + word + '"><defs><filter id="' + id + '" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="' + sd + '" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.85" result="m"/>' +
      '<feComposite in="SourceGraphic" in2="m" operator="in" result="c"/>' +
      '<feTurbulence type="turbulence" baseFrequency="0.04" numOctaves="2" seed="' + (sd + 3) + '" result="d"/>' +
      '<feDisplacementMap in="c" in2="d" scale="3.5"/></filter></defs>' +
      '<g filter="url(#' + id + ')" fill="' + R + '" stroke="' + R + '">' +
      '<rect x="5" y="5" width="' + (w - 10) + '" height="' + (h - 10) + '" fill="none" stroke-width="7" rx="3"/>' +
      '<rect x="15" y="15" width="' + (w - 30) + '" height="' + (h - 30) + '" fill="none" stroke-width="2.5"/>' +
      '<text x="' + w / 2 + '" y="' + (h / 2 + fs * 0.36) + '" text-anchor="middle" stroke="none" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="' + fs + '" letter-spacing="' + ls + '" textLength="' + (w - 70) + '" lengthAdjust="spacingAndGlyphs">' + word + "</text></g></svg>";
  }

  window.BureauArt = { picto: picto, dd1: dd1, equip: equip, seal: seal, stamp: stamp, drawPicto: drawPicto, PICTO: PICTO, colors: { N: N, R: R, K: K, T: T } };
})();
