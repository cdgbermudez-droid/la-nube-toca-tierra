// El mundo: un camino de oeste a este que cruza los tres encuentros.
const LARGO = 252, PISO = 10, OESTE = 18;
const T = THREE, C = h => new T.Color(h);
let escena, camara, render, objetivo, post, sol, cielo, faroles = [], luces = [], agua = [], giratorios = [], brillos = [], texturas = {};
const ruido = { value: 0 };
// Textura en píxeles calculada por posición: hace que todo parezca pintado a mano
function pixelar(m, fuerza = .22, esc = 9) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 wpp=vec4(position,1.);\n#ifdef USE_INSTANCING\nwpp=instanceMatrix*wpp;\n#endif\nvWP=(modelMatrix*wpp).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nfloat hp(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}").replace("#include <color_fragment>", `#include <color_fragment>\nvec3 qp=floor(vWP*${esc.toFixed(1)}+.013);diffuseColor.rgb*=1.-${fuerza.toFixed(2)}*.5+${fuerza.toFixed(2)}*hp(qp);diffuseColor.rgb*=.93+.14*hp(floor(qp/5.));`);
  }; return m;
}
const tex = c => { const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };

const lotes = { caja: [], cil: [], cono: [], luz: [], plantas: {} };
const caja = (x, y, z, w, h, d, c, ry = 0, rz = 0) => lotes.caja.push([x, y + h / 2, z, w, h, d, c, ry, rz]);
const cil = (x, y, z, r, h, c) => lotes.cil.push([x, y + h / 2, z, r * 2, h, r * 2, c, 0, 0]);
const cono = (x, y, z, r, h, c, ry = 0) => lotes.cono.push([x, y + h / 2, z, r * 2, h, r * 2, c, ry, 0]);
const led = (x, y, z, w, h, d, c, ry = 0) => lotes.luz.push([x, y + h / 2, z, w, h, d, c, ry, 0]);
const planta = (n, x, z, e = 1, y = 0) => (lotes.plantas[n] ||= []).push([x, z, e, y]);
function farol(x, z, c = "#ffb45a") { caja(x, 0, z, .14, 3.2, .14, "#3a3550"); caja(x + .35, 3.1, z, .8, .12, .14, "#3a3550"); led(x + .65, 2.9, z, .36, .2, .3, c); faroles.push([x + .65, 2.7, z, c]); }
function casa(x, z, w, h, d, c, techo = "#a8482f", ventana = "#ffd27a") {
  caja(x, 0, z, w, h, d, c); const zf = z + d / 2;
  for (let i = 0; i < 4; i++) caja(x, h + i * .28, z, w + .5 - i * .1, .3, (d + .7) * (1 - i * .25), tono(techo, -i * .04));
  caja(x - w * .05, 0, zf, .9, 1.7, .12, "#5a3a2a"); led(x + w * .3, .9, zf + .02, .8, .7, .08, ventana); led(x - w * .32, .9, zf + .02, .8, .7, .08, ventana);
  caja(x + w * .3, .82, zf + .06, 1, .1, .12, "#f0e6d0"); caja(x - w * .32, .82, zf + .06, 1, .1, .12, "#f0e6d0"); caja(x, 0, zf + .3, w, .1, .7, "#9a8f86");
}
function cartel(x, z, txt, c = "#f0a72c") {
  const cv = lienzo(96, 26), g = cv.getContext("2d"); g.fillStyle = "#4a2f22"; g.fillRect(0, 0, 96, 26); g.fillStyle = c; g.fillRect(2, 2, 92, 22); g.fillStyle = INK; g.font = "400 20px Pixelify"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 48, 14);
  const m = new T.Mesh(new T.PlaneGeometry(2.9, .8), new T.MeshLambertMaterial({ map: tex(cv) })); m.position.set(x, 1.75, z + .08); m.castShadow = true; escena.add(m); caja(x, 0, z, .14, 1.9, .1, "#4a2f22");
}
function torre(x, z, h = 7) { for (const [a, b] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) caja(x + a, 0, z + b, .12, h, .12, "#8a4a4a"); for (let i = 1; i < h; i += 1.2) { caja(x, i, z + .4, 1.1, .1, .1, "#c9c2d8"); caja(x, i, z - .4, 1.1, .1, .1, "#8a4a4a"); } caja(x, h, z, 1.4, .15, 1.1, "#c9c2d8"); caja(x - .6, h - 1.4, z + .5, .3, 1.3, .2, "#efeaf8"); caja(x + .6, h - 1.4, z + .5, .3, 1.3, .2, "#efeaf8"); led(x, h + .1, z, .25, .3, .25, "#ff4a4a"); brillos.push([x, h + .3, z, "#ff4a4a", 1.2]); }
function molino(x, z, h, col = "#eeeaf6", aspas = 3, l = 2.4) {
  cil(x, 0, z, .16, h, col); const g = new T.Group(); for (let i = 0; i < aspas; i++) { const m = new T.Mesh(new T.BoxGeometry(.22, l, .06), new T.MeshLambertMaterial({ color: col })); m.geometry.translate(0, l / 2, 0); m.rotation.z = i * Math.PI * 2 / aspas; m.castShadow = true; g.add(m); } g.position.set(x, h, z + .3); escena.add(g); giratorios.push([g, aspas > 4 ? 1.6 : .8]);
}
function servidores(x, z, w, h, d) {
  caja(x, 0, z, w, h, d, "#d9d6ea"); caja(x, h, z, w + .2, .25, d + .2, "#a9a3c8"); caja(x, 0, z + d / 2 + .02, w - .6, h - .7, .1, "#2a2748");
  const rn = semilla(Math.round(x * 31 + z * 7) + 900); for (let i = 0; i < w * 2 - 2; i++) for (let k = 0; k < (h - 1) * 3; k++) if (rn() < .62) led(x - w / 2 + .75 + i * .5, .35 + k * .32, z + d / 2 + .08, .26, .08, .05, ["#4fe0ff", "#7bffb0", "#ffb52e", "#4fe0ff"][Math.floor(rn() * 4)]);
  for (let i = 0; i < w / 1.8; i++) { cil(x - w / 2 + 1 + i * 1.8, h + .2, z, .6, .4, "#8d87ab"); cil(x - w / 2 + 1 + i * 1.8, h + .6, z, .4, .06, "#2a2748"); }
}
function pintarPiso() {
  const W = (LARGO + OESTE + 14) * PISO, D = 38 * PISO, c = lienzo(W, D), g = c.getContext("2d"), im = g.createImageData(W, D), rn = semilla(99);
  const Z = [[0, "#8aa04a", "#6f8a3e"], [44, "#7d9a4c", "#5d7f45"], [68, "#c98d5a", "#b0744a"], [94, "#8c86a0", "#77718e"], [104, "#3f7f95", "#2f6880"], [115, "#8a7a78", "#74656a"], [127, "#5c5878", "#4d4969"], [137, "#77759a", "#676488"], [155, "#bd9a62", "#a5834f"], [176, "#efeaf2", "#d9d3e4"], [190, "#c4a868", "#a88d54"], [202, "#86a052", "#6f8a45"], [LARGO + 9, "#86a052", "#6f8a45"]].map(a => [a[0], rgb(a[1]), rgb(a[2])]);
  const camino = [[0, "#d8b27a"], [44, "#cfae7c"], [68, "#e3b27c"], [94, "#aaa3bf"], [104, "#6fb3bd"], [115, "#a99a92"], [127, "#3f3c58"], [155, "#d9bb83"], [176, "#fffdf8"], [190, "#dcc48a"], [202, "#cdb487"], [999, "#cdb487"]].map(a => [a[0], rgb(a[1])]);
  const suave = (x, y) => Math.sin(x * .031 + y * .02) + Math.sin(x * .013 - y * .041) + Math.sin((x + y) * .057);
  const zc = x => Math.sin(x * .13) * 1.1; // eje del camino
  for (let x = 0; x < W; x++) {
    const wx = x / PISO - OESTE; let i = 0; while (i < Z.length - 2 && wx > Z[i + 1][0]) i++;
    for (let y = 0; y < D; y++) {
      const wz = y / PISO - 24, b = BAYER[(y & 3) * 4 + (x & 3)]; const mez = (wx - Z[i + 1][0] + 3) / 3; const zi = mez > b && i < Z.length - 2 ? i + 1 : i;
      let col = suave(x, y) * .35 + .5 > b ? Z[zi][1] : Z[zi][2]; const k = (y * W + x) * 4; let v = .94 + rn() * .1;
      let ci = 0; while (camino[ci + 1][0] < wx + (b - .5) * 2) ci++;
      const dz = Math.abs(wz - zc(wx)); const anc = wx > 127 && wx < 155 ? 3.6 : 1.9; if (dz < anc + (b - .5) * .9) { col = camino[ci][1]; if (dz > anc - .4) v *= .93; if (wx > 127 && wx < 155 && dz < .1 && (Math.floor(wx) % 2)) col = [255, 210, 90]; }
      if (wx > 176 && wx < 189 && dz > 2) { const hx = Math.abs(((wx * .9 + (Math.floor(wz * .8) % 2) * .5) % 1) - .5), hz = Math.abs(((wz * .8 + 40) % 1) - .5); if (hx > .46 || hz > .46) col = [196, 188, 214]; }
      im.data[k] = col[0] * v; im.data[k + 1] = col[1] * v; im.data[k + 2] = col[2] * v; im.data[k + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const m = new T.Mesh(new T.PlaneGeometry(LARGO + OESTE + 14, 38), new T.MeshLambertMaterial({ map: tex(c) })); m.rotation.x = -Math.PI / 2; m.position.set((LARGO + 14 - OESTE) / 2, 0, -5); m.receiveShadow = true; escena.add(m);
}
function charco(x, z, w, d, col = "#4a9bb0") {
  const m = new T.Mesh(new T.CircleGeometry(1, 14), new T.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: .18 })); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.set(x, .03, z); m.receiveShadow = true; escena.add(m); agua.push(m);
  const o = new T.Mesh(m.geometry, new T.MeshLambertMaterial({ color: tono(col, -.35) })); o.rotation.x = m.rotation.x; o.scale.set(w + .25, d + .22, 1); o.position.set(x, .02, z); escena.add(o);
}
function construir() {
  const rn = semilla(2027), az = (a, b) => a + rn() * (b - a); pintarPiso();
  // --- Encuentro 1: pueblo y humedal
  casa(6, -9.5, 9, 3, 4, "#f1e3c4"); caja(6, 3.6, -7.6, 2.6, 1.3, .2, "#f1e3c4"); cartel(12.4, -5.6, "ESCUELA"); caja(1.2, 0, -6.2, .12, 5, .12, "#e8e4f0"); caja(1.85, 4.3, -6.2, 1.3, .24, .05, "#7fc4ee"); caja(1.85, 4.06, -6.2, 1.3, .24, .05, "#ffffff"); caja(1.85, 3.82, -6.2, 1.3, .24, .05, "#7fc4ee");
  casa(17.5, -10, 5, 2.6, 3.6, "#e9a98c", "#7a4a5a"); casa(25, -9.6, 6, 2.8, 4, "#cfe0c8"); casa(33.5, -10, 7, 3.1, 4, "#d8c7ea", "#5a4a8a"); cartel(37.8, -5.8, "BIBLIOTECA", "#7bd968"); molino(41, -10.5, 6.5, "#d8d4e4", 9, 1.3); cil(43.6, 0, -9.6, 1.2, 1.6, "#9fb4c4");
  for (const x of [3, 15, 27, 39]) farol(x, -4.6);
  for (let x = 14; x < 44; x += 2) { caja(x, 0, 8.2, .12, 1.1, .12, "#6a4a32"); caja(x + 1, .85, 8.2, 2, .05, .05, "#8a7a6a"); caja(x + 1, .5, 8.2, 2, .05, .05, "#8a7a6a"); }
  for (const [x, z] of [[-1, -6], [-5, -8], [-9, -5], [-7, -12], [-12, -9], [-4, 7], [-10, 8.5], [251, -11], [255, -7], [256, 6], [13.8, -12], [21.5, -12], [29.4, -13], [38.6, -13], [2, 9.5], [30, 10], [45, -9], [20, 10.5]]) planta("arbol", x, z, 1); for (const x of [44, 47, 50.5, 0, 10, 46, 53]) planta("eucalipto", x, -14.5 + (x % 3), 1.1);
  charco(50, -9.5, 5, 3); charco(58, -11, 4, 2.4); charco(53, 8.6, 5, 1.9); charco(62.5, 9, 3, 1.6);
  for (let i = 0; i < 46; i++) planta("junco", az(44, 66), rn() < .5 ? az(-13, -6.6) : az(6.8, 9.5), az(.8, 1.2));
  // topadora
  caja(43.8 + 6, 0, -5.9, 2.6, .7, .5, "#2b2838"); caja(49.8, 0, -7.3, 2.6, .7, .5, "#2b2838"); caja(49.8, .5, -6.6, 2.4, .9, 1.4, "#f0a72c"); caja(50.3, 1.4, -6.6, 1.2, 1.1, 1.2, "#ffc65a"); caja(50.3, 1.65, -6, 1, .6, .05, "#26304e"); caja(48, .1, -6.6, .25, 1.2, 2.2, "#b0a8c4");
  torre(66, -9, 8); farol(56, -5);
  // --- Encuentro 2: mina
  for (const [x, z, r, h, c] of [[70, -16, 7, 8, "#a5573f"], [80, -17, 9, 11, "#b8694a"], [91, -16, 7, 8, "#94506a"], [75, -13, 4, 4, "#c9794c"]]) cono(x, 0, z, r, h, c, x);
  for (let i = 0; i < 4; i++) caja(84, i * .5, -10.5, 9 - i * 2, .5, 5 - i, tono("#d28c58", -i * .06)); caja(84, 0, -7.9, 2.2, 2.4, .5, "#5a3a2a"); caja(84, 0, -7.7, 1.6, 2, .3, "#120d20"); caja(84, 0, -5.9, .1, .06, 4, "#8d87ab"); caja(84.9, 0, -5.9, .1, .06, 4, "#8d87ab"); caja(84.4, .25, -5.6, 1.3, .8, 1.2, "#6a6484"); led(84.2, 1, -5.6, .4, .3, .4, "#6fe8ff"); led(84.8, 1, -5.4, .3, .4, .3, "#c39bff"); led(84.5, 1, -5.9, .3, .3, .3, "#7bffb0"); brillos.push([84.4, 1.2, -5.6, "#6fe8ff", .5]);
  for (let i = 0; i < 12; i++) planta("cardon", 69 + i * 2.1, i % 3 ? az(-9, -6.5) : az(7.5, 9), az(.8, 1.2)); farol(80.4, -4.8); farol(90, -4.8);
  // oficinas de etiquetado
  for (const [x, w, h, c] of [[96, 5, 5, "#6a6494"], [101.4, 4.6, 6.6, "#5a5484"]]) { caja(x, 0, -10, w, h, 4, c); for (let k = 0; k < h - 1; k += 1.3) for (let i = 0; i < w - 1; i++) led(x - w / 2 + .9 + i, .7 + k, -7.98, .6, .6, .06, rn() < .7 ? "#9fd8ff" : "#3a3564"); }
  for (let i = 0; i < 4; i++) { caja(94.8 + i * 1.9, 0, -5.9, 1.3, .8, .7, "#7a5a4a"); led(94.8 + i * 1.9, .85, -5.9, .8, .55, .06, "#9fd8ff"); } farol(100, -4.8, "#9fd8ff");
  // fondo del mar con el cable
  for (let i = 0; i < 26; i++) planta(rn() < .5 ? "coral" : "alga", az(104.5, 114.5), i % 2 ? az(-13, -6) : az(6.4, 9), az(.7, 1.2)); for (let i = 0; i < 12; i++) caja(az(104, 115), 0, i % 2 ? az(-13, -6.4) : az(7, 9), az(.7, 2), az(.5, 1.5), az(.7, 1.6), "#3a6a80", rn());
  for (let x = 103; x < 116.5; x += .5) { cil(x, .02, -3.6 + Math.sin(x * .5) * .5, .24, .3, "#1c2238"); if (Math.floor(x * 2) % 3 === 0) led(x, .3, -3.6 + Math.sin(x * .5) * .5, .3, .08, .16, "#ffd23e"); } brillos.push([107, 1.4, -3.4, "#ffd23e", .35], [112, 1.4, -3.4, "#ffd23e", .35]);
  // montaña de aparatos
  for (let i = 0; i < 90; i++) { const a = az(0, 1), x = 121 + (rn() - .5) * 11, r = Math.abs(x - 121), h = Math.max(.2, 3.6 - r * .75) * a; caja(x, h, -9 + (rn() - .5) * 3 + (1 - a) * 1.4, az(.6, 1.5), az(.4, 1), az(.5, 1.1), ["#c9c2b0", "#8d8778", "#4a4668", "#6fa39a", "#b06a5a", "#d9d6ea"][Math.floor(rn() * 6)], rn() * 3); } for (let i = 0; i < 16; i++) planta("aparato", az(115.5, 127), i % 2 ? az(-7.4, -5.8) : az(6.8, 8.5), az(.7, 1.1)); farol(117, -4.8); 
  // ciudad
  for (const [x, w, h, c] of [[129, 4, 7, "#4a4574"], [133.4, 4, 9, "#3d3866"], [137.4, 3.4, 6, "#57508a"]]) { caja(x, 0, -11, w, h, 4, c); for (let k = 0; k < h - 1; k += 1.1) for (let i = 0; i < w - 1; i++) led(x - w / 2 + .9 + i, .8 + k, -8.98, .5, .6, .06, rn() < .55 ? "#ffcf7a" : "#2c2850"); } farol(127.5, -5); farol(134, -5, "#ff8fc0"); led(131.4, 2.4, -8.7, 2.6, .8, .1, "#ff7a5a");
  // centro de datos
  servidores(143.5, -10, 8, 4.2, 4.5); servidores(153, -10, 7.5, 4.2, 4.5); servidores(148.3, -15.5, 9, 6.5, 4); torre(157.6, -10, 6); farol(140, -5, "#9fe8ff"); farol(147, -5.4, "#9fe8ff"); farol(154.5, -5, "#9fe8ff"); cartel(138.6, -5.8, "LA NUBE", "#cfc0ea"); for (let i = 0; i < 6; i++) caja(140 + i * 3, 0, 8.4, 2.8, 1.1, .15, "#8d87ab");
  for (let i = 0; i < 3; i++) { caja(157.5 + i * 1.1, 0, -6.8, .8, 1.5, 1.4, "#4a9a6a"); }
  // campo seco
  casa(161, -10, 5, 2.5, 3.6, "#e4c79a", "#8a5a3a"); cil(166, 0, -9.6, .16, 3.6, "#6a5a4a"); cil(166, 3.4, -9.6, 1.4, 1.7, "#7fb0c8"); cil(156.8, 0, 7.6, .8, .8, "#a9a3a0"); molino(170.5, -11, 6, "#d8d4e4", 9, 1.3); charco(172.5, -8.4, 2, 1, "#5a8f98"); for (let i = 0; i < 24; i++) planta("coiron", az(156, 176), i % 2 ? az(-13, -6) : az(6.5, 9), az(.8, 1.2)); farol(159, -5); farol(168.5, -5);
  // --- Encuentro 3: salar
  for (const [x, z] of [[179, -10], [184.5, -10], [179, -14.5], [184.5, -14.5]]) { caja(x, 0, z, 5, .16, 3.8, "#cfc6de"); const m = new T.Mesh(new T.PlaneGeometry(4.5, 3.3), new T.MeshLambertMaterial({ color: "#59d0cf", emissive: "#2a8f9a", emissiveIntensity: .35 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .19, z); escena.add(m); }
  for (let i = 0; i < 6; i++) cono(177 + i * 2.2, 0, 8.6 + (i % 2) * .6, .8, .9, "#fffaf5"); charco(188.5, -7.8, 2.6, 1.3, "#7fc9d8"); for (const [x, z] of [[187.4, -7.2], [189, -8], [190, -7], [188.2, -6.5]]) planta("flamenco", x, z, .8); for (let i = 0; i < 3; i++) cono(172 + i * 9, 0, -20, 7, 6, "#9a7a9a", i);
  // Patagonia
  for (const [x, h] of [[193, 9], [201, 10], [208, 8]]) { cono(x, 0, -21, 7, h, "#7a7aa0", x); cono(x, h * .68, -21, 2.3, h * .33, "#ffffff", x); } molino(192, -13, 7.5); molino(197.5, -15, 8.5); molino(203, -13.5, 7); servidores(196, -8.8, 5, 2.6, 2.6); for (let i = 0; i < 34; i++) planta("coiron", az(190, 203), i % 2 ? az(-13, -5.8) : az(6.5, 9), az(.8, 1.3));
  // Maschwitz
  for (let i = 0; i < 6; i++) { const x = 204.6 + (i % 3) * 2.5, z = -8.4 - Math.floor(i / 3) * 3; caja(x, 0, z, 2.1, 1.9, 1.9, "#eef0f4"); caja(x, .3, z + .97, 1.7, 1.2, .04, "#c4cad6"); led(x + .7, 1.5, z + 1, .2, .12, .05, "#7bffb0"); } for (let x = 203; x < 212.5; x += 1) { caja(x, 0, -6.2, .08, 1.8, .08, "#8d87ab"); caja(x + .5, 1.6, -6.2, 1, .05, .05, "#8d87ab"); caja(x + .5, .8, -6.2, 1, .05, .05, "#8d87ab"); } led(207.6, .6, -6.1, 1.8, .8, .06, "#ffd23e"); casa(215, -10, 5, 2.6, 3.6, "#f0c0b0", "#6a4a7a"); casa(203.4, 11.5, 5, 1.2, 3, "#cfe0c8");
  // escuela de llegada
  casa(224, -10, 10, 3.2, 4.2, "#fbeecb", "#c8553a"); caja(224, 3.8, -8, 2.8, 1.3, .2, "#fbeecb"); cartel(230.6, -5.9, "ESCUELA"); casa(239, -11, 6, 2.6, 4, "#d8e6c8"); torre(234, -13, 7); for (const [x, z] of [[212, -13], [218.6, -13], [231.4, -11.5], [244, -9], [248, -6], [212, 9], [222, 10], [236, 10], [246, 9]]) planta("arbol", x, z, 1.05); planta("fogon", 244.6, .4, .9); brillos.push([244.6, .8, .4, "#ff9a3c", 2]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; caja(244.6 + Math.cos(a) * 2.6, 0, .4 + Math.sin(a) * 2.2, .7, .4, .5, "#7a5238", -a); }
  for (let i = 0; i < 7; i++) { caja(213 + i * 2.6, 0, 8.3, 1.8, .3, .7, "#8a5a3c"); planta("pasto", 213 + i * 2.6, 8.2, 1.2, .3); }
  for (let i = 0; i < 210; i++) { const x = az(-2, LARGO); if (x > 68 && x < 202) continue; planta("pasto", x, rn() < .6 ? az(-13, -5.4) : az(6, 9.4), az(.7, 1.3)); }
  volcar();
}
function volcar() {
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
  const inst = (geo, mat, l, sombra) => { const m = new T.InstancedMesh(geo, mat, l.length); l.forEach((a, i) => { M.compose(V.set(a[0], a[1], a[2]), Q.setFromEuler(E.set(0, a[7], a[8])), S.set(a[3], a[4], a[5])); m.setMatrixAt(i, M); m.setColorAt(i, C(a[6])); }); m.castShadow = m.receiveShadow = sombra; m.frustumCulled = false; escena.add(m); };
  const mat = pixelar(new T.MeshLambertMaterial());
  inst(new T.BoxGeometry(1, 1, 1), mat, lotes.caja, true); inst(new T.CylinderGeometry(.5, .5, 1, 10), mat, lotes.cil, true); inst(new T.ConeGeometry(.5, 1, 7), pixelar(new T.MeshLambertMaterial({ flatShading: true }), .22, 5), lotes.cono, true); inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), lotes.luz, false);
  for (const n in lotes.plantas) { const c = dibujo(n), g = new T.PlaneGeometry(c.width / 22, c.height / 22 * 1.15); g.translate(0, c.height / 44 * 1.15 - .05, 0); inst(g, new T.MeshLambertMaterial({ map: tex(c), alphaTest: .5, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: null, emissiveIntensity: 0 }), lotes.plantas[n].map(([x, z, e, y]) => [x, y, z, e, e, e, "#ffffff", 0, 0]), true); }
}

// ---- Luz: la tarde cae en el primer encuentro, la noche acompaña el segundo, amanece en el tercero
const HORAS = [
  [0, "#ffd9a0", 2.6, "#b9a6d8", 1.5, "#d8b9a4", .1, [9, 11, 7]], [40, "#ffbe7a", 2.6, "#a894d0", 1.35, "#cfa3a0", .3, [11, 8, 6]], [62, "#ff8f5e", 2.3, "#8a78c4", 1.2, "#8a6a96", .75, [13, 6, 5]],
  [80, "#d88ac8", 1.5, "#6f66b8", 1.35, "#4a3f7a", 1, [10, 9, 6]], [98, "#8f9cf0", 1.25, "#5c5aa8", 1.3, "#332f66", 1, [6, 11, 7]], [105, "#6fd8ff", 1.5, "#2f7fb0", 1.9, "#1c5a80", .7, [2, 14, 4]], [114, "#6fd8ff", 1.5, "#2f7fb0", 1.9, "#1c5a80", .7, [2, 14, 4]],
  [119, "#98a4f4", 1.35, "#5c5aa8", 1.35, "#332f66", 1, [-5, 11, 7]], [148, "#a0b4ff", 1.35, "#5854a6", 1.4, "#2c2860", 1, [-6, 11, 7]], [166, "#c9a4ee", 1.5, "#7468b4", 1.4, "#5a4a88", 1, [-10, 8, 6]],
  [180, "#ffb7a4", 2.1, "#9d93d4", 1.5, "#d8a8bc", .5, [-12, 7, 6]], [200, "#ffd4a0", 2.4, "#a9a6dc", 1.45, "#dcbcae", .15, [-11, 9, 6]], [LARGO, "#ffe8bc", 2.7, "#b4b8e4", 1.5, "#e4d0b0", .1, [-8, 12, 7]]
].map(h => [h[0], C(h[1]), h[2], C(h[3]), h[4], C(h[5]), h[6], new T.Vector3(...h[7])]);
let nocturno = 0;
function iluminar(x) {
  let i = 0; while (i < HORAS.length - 2 && x > HORAS[i + 1][0]) i++; const a = HORAS[i], b = HORAS[i + 1], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])));
  sol.color.lerpColors(a[1], b[1], k); sol.intensity = a[2] + (b[2] - a[2]) * k; cielo.color.lerpColors(a[3], b[3], k); cielo.groundColor.copy(cielo.color).multiplyScalar(.55); cielo.intensity = a[4] + (b[4] - a[4]) * k; escena.fog.color.lerpColors(a[5], b[5], k); escena.background = escena.fog.color; nocturno = a[6] + (b[6] - a[6]) * k;
  sol.position.lerpVectors(a[7], b[7], k).multiplyScalar(2.2); sol.position.x += x; sol.target.position.set(x, 0, 0);
}
let RAN = 300;
function motor(canvas) {
  render = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); render.shadowMap.enabled = true; render.shadowMap.type = T.BasicShadowMap;
  escena = new T.Scene(); escena.fog = new T.Fog("#d8b9a4", 24, 52); camara = new T.PerspectiveCamera(34, 1, 1, 90);
  sol = new T.DirectionalLight("#fff", 2.4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); const s = sol.shadow.camera; s.left = -20; s.right = 20; s.top = 18; s.bottom = -18; s.near = 1; s.far = 70; sol.shadow.bias = -.002; sol.shadow.normalBias = .03; escena.add(sol, sol.target);
  cielo = new T.HemisphereLight("#fff", "#888", 1.4); escena.add(cielo);
  for (let i = 0; i < 5; i++) { const l = new T.PointLight("#ffb45a", 0, 11, 1.4); escena.add(l); luces.push(l); }
  objetivo = new T.WebGLRenderTarget(16, 16, { magFilter: T.NearestFilter, minFilter: T.NearestFilter, type: T.HalfFloatType });
  post = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: objetivo.texture }, r: { value: new T.Vector2() }, s: ruido, grano: { value: 1 }, luz: { value: 1 }, crt: { value: 0 }, golpe: { value: 0 }, gris: { value: 0 }, brillo: { value: 1 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 r;uniform float s,grano,luz,crt,golpe,gris,brillo;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    vec3 br(vec2 p){vec3 c=texture2D(t,p).rgb;return max(c-.72,0.);}
    void main(){vec2 p=u;if(crt>.5){vec2 q=p-.5;p+=q*dot(q,q)*.06;}vec3 c=texture2D(t,p).rgb;
    if(luz>.5){vec3 g=vec3(0.);for(int i=0;i<10;i++){float a=float(i)*.628;vec2 d=vec2(cos(a),sin(a))/r;g+=br(p+d*2.5)+br(p+d*6.);}c+=g*.075;}
    c=c/(1.+c*.16)*1.1;c=pow(max(c,0.),vec3(1./2.2));vec2 px=floor(p*r);float b=fract(dot(mod(px,2.),vec2(.5,.75)));c=floor(c*30.+b*.8)/30.;
    c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.12-gris);c+=vec3(.02,-.005,.03)*(1.-c);
    if(grano>.5)c+=(h(px+floor(s*14.))-.5)*.045;vec2 v=u-.5;c*=1.-dot(v,v)*.75;c.r+=golpe*dot(v,v)*1.3;c.gb-=golpe*dot(v,v)*.5;
    if(crt>.5)c*=.86+.14*sin(u.y*r.y*6.283)+.05;gl_FragColor=vec4(c*brillo,1.);}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), post); q.frustumCulled = false; post.escena = new T.Scene(); post.escena.add(q); post.cam = new T.Camera();
}
function medir() { if (!render) return; const w = innerWidth, h = innerHeight, H = RAN, W = Math.max(150, Math.round(H * w / h)); render.setPixelRatio(1); render.setSize(w, h, false); if (w < h) { const k = Math.min(1.7, h / w); objetivo.setSize(Math.round(H * 1.5 * w / h), Math.round(H * 1.5)); } else objetivo.setSize(W, H); post.uniforms.r.value.set(objetivo.width, objetivo.height); camara.aspect = w / h; camara.updateProjectionMatrix(); render.domElement.style.width = "100%"; render.domElement.style.height = "100%"; }
function pintar() { render.setRenderTarget(objetivo); render.render(escena, camara); render.setRenderTarget(null); render.render(post.escena, post.cam); }
