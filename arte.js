// Todo el arte se dibuja acá, píxel por píxel, sobre canvas.
const INK = "#17122e";
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const tono = (h, k) => { const c = rgb(h); return hex(k < 0 ? c.map((v, i) => v * (1 + k) + [30, 20, 60][i] * -k * .5) : c.map((v, i) => v + ([255, 240, 205][i] - v) * k)); };
const lienzo = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const semilla = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);

function contorno(c, color = INK) {
  const g = c.getContext("2d"), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), o = new Uint8ClampedArray(d.data), k = rgb(color);
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) { const i = (y * w + x) * 4; o[i] = k[0]; o[i + 1] = k[1]; o[i + 2] = k[2]; o[i + 3] = 255; }
  g.putImageData(new ImageData(o, w, h), 0, 0); return c;
}

// ---- Cuerpo entero: 6 cuadros (quieto, 4 de paso, golpe) x 2 vistas (frente, espalda)
const SW = 34, SH = 46;
function hojaPersona(L, cuadros = 6) {
  const hoja = lienzo(SW * cuadros, SH * 2), G = hoja.getContext("2d");
  for (let v = 0; v < 2; v++) for (let f = 0; f < cuadros; f++) {
    const c = lienzo(SW, SH), g = c.getContext("2d"), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const paso = [0, 2, 0, -2, 0, 1][f], b = f === 1 || f === 3 ? 1 : 0, golpe = f === 5;
    const p = L.piel, pd = tono(p, -.28), pl = tono(p, .22), h = L.pelo || "#222", hl = tono(h, .2), hd = tono(h, -.3), t = L.ropa, td = L.ropa2 || tono(t, -.28), tl = tono(t, .22), q = L.pant, qd = tono(q, -.3);
    // piernas
    const ly = 31 + b;
    r(12, ly, 4, 10 - b + (paso > 0 ? -1 : 0), q); r(18, ly, 4, 10 - b + (paso < 0 ? -1 : 0), qd);
    r(11 + (paso > 0 ? 1 : 0), 41 - (paso > 0 ? 1 : 0), 5, 3, "#2c2230"); r(18 - (paso < 0 ? 1 : 0), 41 - (paso < 0 ? 1 : 0), 5, 3, "#211a28");
    // mochila
    if (L.mochila) { if (v) { r(11, 19 + b, 12, 12, L.mochila); r(11, 19 + b, 12, 2, tono(L.mochila, .25)); r(13, 25 + b, 8, 4, tono(L.mochila, -.25)); } else r(8, 19 + b, 3, 10, tono(L.mochila, -.15)); }
    // torso
    if (!(L.mochila && v)) {
      r(11, 18 + b, 12, 14, t); r(20, 18 + b, 3, 14, td); r(11, 18 + b, 9, 1, tl); r(11, 30 + b, 12, 2, td);
      if (!v) { r(15, 18 + b, 4, 2, p); if (L.saco) { r(11, 31 + b, 12, 4, t); r(20, 31 + b, 3, 4, td); r(16, 21 + b, 1, 14, td); r(13, 27 + b, 2, 2, td); r(12, 22 + b, 3, 1, "#4a6fa8"); } }
      else if (L.saco) { r(11, 31 + b, 12, 4, t); r(20, 31 + b, 3, 4, td); }
    }
    if (L.mochila && !v) { r(12, 18 + b, 2, 9, L.mochila); r(20, 18 + b, 2, 9, tono(L.mochila, -.3)); }
    if (L.pañuelo) { r(12, 17 + b, 10, 3, L.pañuelo); if (!v) { r(14, 20 + b, 4, 2, L.pañuelo); r(15, 22 + b, 2, 1, tono(L.pañuelo, -.25)); } }
    // brazos
    if (golpe && !v) { r(8, 19, 3, 6, t); r(23, 19, 8, 3, td); r(30, 18, 3, 4, p); r(8, 25, 3, 3, p); }
    else { r(8, 19 + b + (paso > 0 ? 1 : 0), 3, 9, tl); r(8, 28 + b + (paso > 0 ? 1 : 0), 3, 3, p); r(23, 19 + b + (paso < 0 ? 1 : 0), 3, 9, td); r(23, 28 + b + (paso < 0 ? 1 : 0), 3, 3, pd); }
    // cabeza
    const y = 5 + b;
    if (L.largo) { r(10, y + 2, 14, 10, hd); r(8, y + 4, 3, 14, h); r(23, y + 4, 3, 14, hd); }
    r(11, y + 1, 12, 11, p); r(12, y + 12, 10, 1, pd); r(21, y + 2, 2, 10, pd); r(10, y + 6, 1, 3, p); r(23, y + 6, 1, 3, pd);
    if (!v) {
      r(12, y + 5, 2, 3, pl); r(14, y + 6, 2, 3, INK); r(19, y + 6, 2, 3, INK); r(14, y + 6, 1, 1, "#fff"); r(19, y + 6, 1, 1, "#fff");
      r(13, y + 4, 3, 1, hd); r(19, y + 4, 3, 1, hd); r(17, y + 8, 1, 2, pd); r(16, y + 10, 3, 1, tono(p, -.5));
      if (L.lentes) { r(12, y + 5, 5, 1, INK); r(18, y + 5, 5, 1, INK); r(12, y + 9, 5, 1, INK); r(18, y + 9, 5, 1, INK); r(12, y + 5, 1, 5, INK); r(16, y + 7, 3, 1, INK); r(22, y + 5, 1, 5, INK); }
      if (L.barba) { r(11, y + 8, 2, 4, h); r(21, y + 8, 2, 4, hd); r(12, y + 11, 10, 3, h); r(14, y + 9, 7, 1, h); }
      r(11, y, 12, 3, h); r(10, y + 1, 2, 5, h); r(22, y + 1, 2, 5, hd); r(13, y, 6, 1, hl); r(12, y + 3, 4, 1, h);
    } else { r(10, y, 14, 9, h); r(11, y + 9, 12, 2, hd); r(13, y, 6, 1, hl); r(21, y + 1, 3, 9, hd); if (L.largo) r(10, y + 8, 14, 9, h), r(15, y + 9, 1, 8, hd), r(19, y + 9, 1, 8, hd); }
    if (L.rulos) for (const [a, e] of [[9, 1], [11, -1], [14, -2], [18, -2], [21, -1], [23, 1], [9, 4], [23, 4]]) r(a, y + e, 3, 3, a > 18 ? hd : h);
    if (L.rodete) { r(14, y - 4, 6, 4, h); r(15, y - 4, 3, 1, hl); }
    if (L.vincha) { r(10, y + 3, 14, 2, L.vincha); }
    if (L.gorra) { const c1 = L.gorra; r(10, y - 2, 14, 5, c1); r(12, y - 3, 10, 1, tono(c1, .25)); r(21, y - 2, 3, 5, tono(c1, -.25)); if (!v) r(9, y + 3, 14, 2, tono(c1, -.35)); }
    if (L.casco) { const c1 = L.casco; r(10, y - 3, 14, 6, c1); r(12, y - 4, 10, 1, tono(c1, .4)); r(21, y - 3, 3, 6, tono(c1, -.25)); r(9, y + 2, 16, 2, tono(c1, -.2)); if (!v) r(15, y - 2, 4, 3, "#fffbe0"); }
    if (L.sombrero) { const c1 = L.sombrero; r(11, y - 4, 12, 6, c1); r(6, y + 1, 22, 2, tono(c1, -.12)); r(11, y, 12, 1, "#c8354f"); r(20, y - 4, 3, 5, tono(c1, -.25)); }
    contorno(c); G.drawImage(c, f * SW, v * SH);
  }
  return hoja;
}

// ---- Retratos grandes
function elipse(g, cx, cy, rx, ry, col, cond, luz = 1) {
  const R = [tono(col, .3), tono(col, .12), col, tono(col, -.2), tono(col, -.38)];
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny > 1 || (cond && !cond(x, y, nx, ny))) continue;
    const k = 1.75 + (nx * 1.7 + ny * .9) * luz + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * .9;
    g.fillStyle = R[Math.max(0, Math.min(4, Math.round(k)))]; g.fillRect(x, y, 1, 1);
  }
}
const RW = 72, RH = 84;
function retrato(L, jefe) {
  const c = lienzo(RW, RH), g = c.getContext("2d"), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const p = L.piel, pd = tono(p, -.3), pd2 = tono(p, -.5), h = L.pelo || "#333333", cx = 36, cy = 34, ry = jefe ? 24 : 21, rx = jefe ? 16 : 16;
  if (L.largo) { elipse(g, cx, 40, 23, 30, h); }
  if (L.rodete) elipse(g, cx, 9, 9, 8, h);
  if (L.rulos) for (let i = 0; i < 11; i++) { const a = Math.PI * (1 + i / 10); elipse(g, cx + Math.cos(a) * 18, 30 + Math.sin(a) * 20, 8, 8, h); }
  // hombros
  const ropa = jefe ? "#ebe6f5" : L.ropa;
  elipse(g, cx, 86, 33, 26, ropa, (x, y) => y < RH);
  r(29, 52, 14, 12, p); r(37, 52, 6, 12, pd); r(29, 54, 14, 3, pd);
  if (jefe) { // camisa que se derrite, como en el dibujo de referencia
    r(25, 60, 8, 3, "#fff"); r(27, 63, 7, 4, "#fff"); r(39, 60, 8, 3, "#cfc6e2"); r(38, 63, 7, 4, "#cfc6e2"); r(35, 66, 2, 18, "#b9aed4"); r(35, 71, 1, 1, INK); r(35, 78, 1, 1, INK);
  } else {
    if (L.saco) { r(33, 62, 6, 22, "#7aa0cc"); r(29, 60, 4, 12, "#fff"); r(39, 60, 4, 12, "#cfc7b4"); }
    if (L.mochila) { r(16, 64, 5, 20, L.mochila); r(51, 64, 5, 20, tono(L.mochila, -.25)); }
    if (L.pañuelo) { elipse(g, cx, 61, 15, 6, L.pañuelo); r(33, 66, 8, 7, L.pañuelo); r(38, 66, 3, 7, tono(L.pañuelo, -.25)); }
  }
  elipse(g, cx - rx, cy + 1, 3, 5, p); elipse(g, cx + rx, cy + 1, 3, 5, pd);
  elipse(g, cx, cy, rx, ry, p, null, .9);
  // cara
  const ey = cy + 1, lado = [cx - 7, cx + 7];
  for (const [i, x] of lado.entries()) {
    r(x - 4, ey - 3, 8, 1, pd); r(x - 3, ey - 1, 7, 4, "#fff"); r(x - 3, ey - 2, 7, 1, INK); r(x - 1 + (jefe ? 1 : 0), ey - 1, 3, 4, jefe ? "#3d4a78" : "#4a2c1c"); r(x + (jefe ? 1 : 0), ey, 1, 2, INK); r(x - 1 + (jefe ? 1 : 0), ey - 1, 1, 1, "#fff"); r(x - 3, ey + 4, 7, 1, pd);
    const cej = L.pelo ? tono(h, -.2) : tono(p, -.45);
    if (jefe) { r(x - 4, ey - 6 + (i ? 1 : L.ceja ? -2 : 0), 8, 2, cej); } else r(x - 4, ey - 6, 8, 2, cej);
  }
  r(cx, ey + 2, 2, 7, pd); r(cx - 2, ey + 9, 6, 1, pd2); r(cx - 3, ey + 7, 2, 2, tono(p, .25));
  if (jefe) { r(cx - 5, ey + 14, 10, 1, pd2); r(cx + 5, ey + 13, 2, 1, pd2); r(cx - 3, ey + 15, 6, 1, tono(p, -.15)); r(cx - 10, ey + 8, 1, 5, pd); r(cx + 10, ey + 8, 1, 5, pd); }
  else { r(cx - 5, ey + 13, 10, 1, pd2); r(cx - 4, ey + 14, 8, 1, "#f6e6dc"); r(cx - 3, ey + 15, 6, 1, tono(p, -.3)); }
  if (L.barba) { elipse(g, cx, cy, rx + 1, ry + 2, h, (x, y) => y > ey + 7 && !(y >= ey + 12 && y <= ey + 16 && Math.abs(x - cx) < 6) && (y > ey + 10 || Math.abs(x - cx) > 11), .7); }
  // pelo
  const cap = f => elipse(g, cx, cy - 1, rx + 2, ry + 3, h, f, 1.1);
  if (!L.corte) { cap((x, y) => y < cy - 9 + Math.round(Math.sin(x * .5) * 1.5) - (x < cx ? 1 : 0) || (Math.abs(x - cx) > rx - 2 && y < cy)); }
  if (L.corte === "romano") cap((x, y) => y < cy - 12 + (x % 3 === 0 ? 2 : 0) || (Math.abs(x - cx) > rx - 1 && y < cy - 3));
  if (L.corte === "corto") cap((x, y) => y < cy - 13 - (x > cx ? (x - cx) * .1 : 0) + (x % 4 === 0 ? 1 : 0) || (Math.abs(x - cx) > rx - 1 && y < cy));
  if (L.corte === "rapado") { cap((x, y) => (y < cy - 15 && ((x + y) & 1)) || (Math.abs(x - cx) > rx - 1 && y < cy - 2)); }
  if (L.corte === "pelado") { r(cx - 9, cy - 20, 6, 2, "#fff3e2"); r(cx - 11, cy - 17, 3, 3, "#fff3e2"); }
  if (L.lentes) { const fino = L.lentes === "finos", col = fino ? "#8d8aa6" : INK, an = fino ? 1 : 2; for (const x of lado) { r(x - 6, ey - 4, 12, an, col); r(x - 6, ey + 5, 12, 1, col); r(x - 6, ey - 4, 1, 10, col); r(x + 5, ey - 4, 1, 10, col); r(x - 4, ey - 2, 2, 1, "#ffffff"); } r(cx - 1, ey - 1, 2, 1, col); r(cx - rx - 1, ey - 2, 3, 1, col); r(cx + rx - 2, ey - 2, 3, 1, col); }
  if (L.vincha) r(cx - rx - 1, cy - 14, rx * 2 + 3, 4, L.vincha);
  if (L.gorra) { elipse(g, cx, cy - 10, rx + 4, 18, L.gorra, (x, y) => y < cy - 9); r(cx - rx - 6, cy - 10, rx * 2 + 9, 3, tono(L.gorra, -.35)); }
  if (L.casco) { elipse(g, cx, cy - 9, rx + 5, 20, L.casco, (x, y) => y < cy - 9); r(cx - rx - 6, cy - 10, rx * 2 + 13, 3, tono(L.casco, -.25)); }
  if (L.sombrero) { elipse(g, cx, cy - 14, rx, 15, L.sombrero, (x, y) => y < cy - 10); r(4, cy - 12, 64, 4, tono(L.sombrero, -.12)); r(cx - rx, cy - 15, rx * 2 + 1, 3, "#c8354f"); }
  if (jefe) { // gotas que caen de la cara
    const rn = semilla(jefe * 77 + 5); for (const x of [cx - 15, cx + 13]) { const l = 6 + Math.floor(rn() * 9); r(x, cy + 6, 3, l + 4, tono(p, x < cx ? .1 : -.25)); r(x - 1, cy + 9 + l, 4, 3, tono(p, x < cx ? .25 : -.1)); }
  }
  return contorno(c);
}

// ---- Magnate en el mundo: cabeza del retrato sobre un cuerpo de nube derretida
const JW = 84, JH = 120;
function hojaJefe(j, n) {
  const hoja = lienzo(JW * 4, JH), G = hoja.getContext("2d"), cara = retrato(j.look, n + 1);
  for (let f = 0; f < 4; f++) {
    const c = lienzo(JW, JH), g = c.getContext("2d"), rn = semilla(n * 991 + 7);
    elipse(g, 42, 86, 34, 30, "#ebe6f5");
    for (let i = 0; i < 13; i++) { const x = 9 + i * 5 + Math.floor(rn() * 3), l = 16 + rn() * 18 + Math.sin(f * Math.PI / 2 + i * 1.7) * 3, w = 4 + Math.floor(rn() * 4); const y0 = 86; g.fillStyle = i > 8 ? "#c5b9de" : i < 3 ? "#ffffff" : "#ebe6f5"; g.fillRect(x, y0, w, l); g.fillRect(x - 1, y0 + l - 3, w + 2, 4); }
    for (let i = 0; i < 5; i++) { g.fillStyle = "#a99bca"; g.fillRect(16 + i * 12, 92 + (i * 7 + f * 3) % 14, 2, 5); }
    g.drawImage(cara, 6, 8); contorno(c); G.drawImage(c, f * JW, 0);
  }
  return hoja;
}

// ---- Mitos: nubarrones con cara
function hojaMito(col, n = 0) {
  const hoja = lienzo(40 * 4, 34), G = hoja.getContext("2d");
  for (let f = 0; f < 4; f++) {
    const c = lienzo(40, 34), g = c.getContext("2d"), o = [0, 1, 0, -1][f];
    elipse(g, 12, 19 + o, 9, 8, col); elipse(g, 28, 18 - o, 10, 9, col); elipse(g, 20, 13, 11, 10, col); elipse(g, 20, 21, 14, 7, col);
    g.fillStyle = "#fff"; g.fillRect(13, 13, 5, 5); g.fillRect(22, 13, 5, 5); g.fillStyle = INK; g.fillRect(15, 15, 2, 3); g.fillRect(23, 15, 2, 3);
    g.fillRect(12, 11, 5, 1); g.fillRect(13, 10, 2, 1); g.fillRect(23, 11, 5, 1); g.fillRect(25, 10, 2, 1);
    g.fillRect(15, 21, 10, n ? 2 : 3); g.fillStyle = "#fff"; g.fillRect(16, 21, 2, 1); g.fillRect(21, 21, 2, 1);
    for (let i = 0; i < 3; i++) { g.fillStyle = tono(col, -.2); g.fillRect(10 + i * 9, 27, 2, 2 + (f + i) % 4); }
    contorno(c); G.drawImage(c, f * 40, 0);
  }
  return hoja;
}

// ---- Vegetación y cosas sueltas
const DIBUJOS = {
  arbol(g, r) { r(21, 38, 7, 24, "#5b3b2c"); r(26, 38, 3, 24, "#3e2822"); r(17, 40, 6, 3, "#5b3b2c"); for (const [x, y, a] of [[24, 14, 14], [13, 22, 11], [35, 22, 12], [24, 28, 15], [18, 12, 9], [32, 12, 9]]) elipse(g, x, y, a, a * .85, "#5d8a3c"); return [50, 64]; },
  eucalipto(g, r) { r(18, 26, 4, 52, "#cbb79c"); r(21, 26, 2, 52, "#8f7a66"); r(14, 40, 6, 2, "#cbb79c"); for (const [x, y, a] of [[20, 12, 11], [11, 24, 9], [28, 22, 10], [20, 32, 12], [13, 42, 7], [28, 40, 7]]) elipse(g, x, y, a, a, "#4f7f68"); return [40, 80]; },
  pasto(g, r) { for (let i = 0; i < 9; i++) r(2 + i * 2, 12 - (i * 5 % 9), 1, 4 + (i * 5 % 9), i % 2 ? "#8fae4a" : "#648a38"); return [22, 16]; },
  junco(g, r) { for (let i = 0; i < 8; i++) { const h = 14 + (i * 7 % 12); r(2 + i * 3, 30 - h, 1, h, i % 2 ? "#7da04c" : "#56793a"); if (i % 3 === 0) r(1 + i * 3, 30 - h - 5, 3, 6, "#7a4a2c"); } return [28, 32]; },
  cardon(g, r) { r(12, 6, 8, 44, "#6b8f4f"); r(17, 6, 3, 44, "#466a3c"); r(3, 18, 5, 14, "#6b8f4f"); r(3, 29, 10, 4, "#6b8f4f"); r(24, 12, 5, 16, "#5a7f45"); r(19, 25, 10, 4, "#466a3c"); for (let i = 0; i < 10; i++) r(14, 8 + i * 4, 1, 2, "#d9e0a0"); r(13, 3, 6, 3, "#f7f0d8"); return [32, 52]; },
  flamenco(g, r) { r(12, 20, 1, 14, "#e08a8a"); r(16, 20, 1, 14, "#c06a72"); elipse(g, 14, 15, 9, 6, "#ff9db0"); r(20, 10, 4, 6, "#c94f66"); r(5, 3, 2, 11, "#ffb3c2"); r(3, 2, 5, 3, "#ffb3c2"); r(1, 4, 3, 2, INK); return [26, 36]; },
  coral(g, r) { for (const [x, y, h] of [[4, 10, 18], [9, 3, 25], [14, 8, 20], [19, 5, 23], [24, 13, 15]]) { r(x, y, 3, h, "#ff7a7a"); r(x + 2, y, 1, h, "#b8405e"); r(x - 1, y, 5, 3, "#ffb09a"); } r(3, 24, 24, 4, "#b8405e"); return [30, 30]; },
  alga(g, r) { for (let i = 0; i < 26; i++) { r(5 + Math.round(Math.sin(i * .5) * 2), 40 - i * 1.5, 3, 2, i % 5 ? "#3fae7a" : "#7fe0a0"); r(13 + Math.round(Math.sin(i * .5 + 2) * 2), 40 - i, 3, 2, "#2a7f66"); } return [20, 42]; },
  coiron(g, r) { for (let i = 0; i < 11; i++) { const h = 6 + (i * 5 % 9); r(1 + i * 2, 16 - h, 1, h, i % 2 ? "#e6c66a" : "#b08f42"); } return [24, 18]; },
  aparato(g, r) { r(2, 4, 26, 20, "#c9c2b0"); r(24, 4, 4, 20, "#8d8778"); r(5, 7, 17, 13, "#22304a"); r(6, 8, 6, 3, "#4a6a90"); r(9, 24, 12, 3, "#8d8778"); r(13, 9, 1, 9, "#7fb4d8"); r(14, 13, 5, 1, "#7fb4d8"); return [30, 28]; },
  juncal(g, r) { return DIBUJOS.junco(g, r); },
  fogon(g, r) { r(4, 22, 22, 4, "#5b3b2c"); r(8, 19, 14, 3, "#7a4a2c"); elipse(g, 15, 13, 7, 10, "#ff7a2c"); elipse(g, 15, 16, 4, 6, "#ffd86a"); return [30, 28]; }
};
function dibujo(n) { const t = lienzo(80, 90), g = t.getContext("2d"); const [w, h] = DIBUJOS[n](g, (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); }); const c = lienzo(w, h); c.getContext("2d").drawImage(t, 0, 0); return contorno(c); }

// ---- Proyectiles y signos
function glifo(tipo, col) {
  const c = lienzo(16, 16), g = c.getContext("2d"), r = (x, y, w, h) => g.fillRect(x, y, w, h); g.fillStyle = col;
  if (tipo === "?") { r(4, 2, 8, 3); r(10, 4, 3, 4); r(7, 7, 4, 3); r(7, 9, 3, 2); r(7, 12, 3, 3); r(3, 4, 3, 2); }
  if (tipo === "!") { r(6, 2, 4, 8); r(6, 12, 4, 3); }
  if (tipo === "bola") { r(5, 3, 6, 10); r(3, 5, 10, 6); g.fillStyle = "#fff"; r(5, 5, 3, 3); }
  if (tipo === "like") { r(3, 4, 4, 4); r(9, 4, 4, 4); r(2, 5, 12, 4); r(4, 9, 8, 2); r(6, 11, 4, 2); g.fillStyle = "#fff"; r(4, 5, 2, 2); }
  if (tipo === "caja") { r(2, 3, 12, 11); g.fillStyle = tono(col, .3); r(2, 3, 12, 3); g.fillStyle = "#6a3f22"; r(7, 3, 2, 11); }
  if (tipo === "fono") { r(4, 1, 8, 14); g.fillStyle = "#26304e"; r(5, 3, 6, 9); g.fillStyle = "#7fd0ff"; r(6, 4, 2, 4); }
  if (tipo === "vent") { r(2, 2, 5, 5); r(9, 2, 5, 5); r(2, 9, 5, 5); r(9, 9, 5, 5); }
  return contorno(c);
}

// ---- Título que gotea
function tituloDerretido(cv, lineas, ancho) {
  const a = lienzo(ancho, lineas.length * 30 + 26), g = a.getContext("2d"); g.font = "400 48px Pixelify"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  lineas.forEach((t, i) => { g.fillStyle = "#fff"; g.fillText(t, ancho / 2, i * 30 + 28); });
  const d = g.getImageData(0, 0, a.width, a.height), W = a.width, H = a.height, rn = semilla(4242), on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = d.data[i * 4 + 3] > 110 ? 1 : 0;
  const ult = (lineas.length - 1) * 30;
  for (let x = 2; x < W - 3; x++) { let y = H - 1; while (y > ult && !on[y * W + x]) y--; if (y > ult + 12 && rn() < .22) { const l = 3 + rn() * 15; for (let k = 0; k < l; k++) { on[(y + k) * W + x] = 1; on[(y + k) * W + x + 1] = 1; } } }
  cv.width = W + 4; cv.height = H + 4; const q = cv.getContext("2d");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x]) { const k = (y % 30) / 30 + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * .3; q.fillStyle = y > ult + 28 ? "#cfc0ea" : k < .35 ? "#ffffff" : k < .62 ? "#f3e4f4" : "#ffc2cf"; q.fillRect(x + 2, y + 1, 1, 1); }
  contorno(cv, "#2b1f56"); 
}
