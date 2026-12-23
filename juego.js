const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const CLAVE = "nube-toca-tierra-1", QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const nuevo = () => ({ heroe: "", x: 3, hechas: [], jefes: [], mitos: [], notas: {}, paseo: false, sonido: true, grano: true, luz: true, crt: false, brillo: 100 });
let G = nuevo(), modo = "carga", t = 0, yo = null, gente = [], enemigos = [], tiros = [], zonas = [], chispas = [], jefe = null, pausaTiro = 0, sacudon = 0, camX = 3, camZ = 0, fuera = null, destino = null, mouse = null;
const tecla = {}, palanca = { x: 0, z: 0, on: false }, HOJAS = {};
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch (e) { } };
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return null; } };

// ---------- Sonido
let ac = null, maestro = null, paso16 = 0, proxima = 0;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); maestro = ac.createGain(); maestro.gain.value = .5; maestro.connect(ac.destination); } catch (e) { return; } } if (ac.state === "suspended") ac.resume(); }
function nota(f, d = .12, tipo = "square", v = .08, hasta = f, cu = 0) { if (!ac || !G.sonido) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + cu; o.type = tipo; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(Math.max(20, hasta), a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0008, a + d); o.connect(g).connect(maestro); o.start(a); o.stop(a + d + .02); }
const SON = { tiro: () => nota(520, .09, "square", .035, 880), golpe: () => nota(180, .1, "sawtooth", .06, 70), daño: () => { nota(220, .22, "sawtooth", .1, 60); }, bien: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, .22, "triangle", .1, f, i * .08)), mal: () => nota(170, .3, "square", .05, 110), habla: () => [330, 392].forEach((f, i) => nota(f, .08, "triangle", .08, f, i * .07)), rueda: () => nota(300, .16, "sine", .08, 90), poder: () => [262, 392, 523].forEach((f, i) => nota(f, .4, "triangle", .1, f * 1.5, i * .04)), derretir: () => nota(400, 1.4, "sine", .14, 45) };
function musica() {
  if (!ac || !G.sonido || modo === "carga" || ac.state !== "running") { proxima = 0; return; }
  if (proxima < ac.currentTime) proxima = ac.currentTime + .05;
  while (proxima < ac.currentTime + .25) { // milonga: 3-3-2 en el bajo
    const vel = jefe ? .13 : .17, comp = Math.floor(paso16 / 16) % 4, k = paso16 % 16, r = [110, 87.3, 98, 82.4][comp], m = nocturno > .6 ? 1 : 0, cu = proxima - ac.currentTime;
    if (k % 8 === 0 || k % 8 === 3 || k % 8 === 6) nota(r * (k % 8 === 6 ? 1.5 : 1), .3, "triangle", .085, r * (k % 8 === 6 ? 1.5 : 1), cu);
    const esc_ = [220, 261.6, 293.7, 329.6, 392, 440]; const q = (paso16 * 7 + comp * 3 + (paso16 >> 3)) % 11; if (q < (jefe ? 6 : 4) && k % 2 === 0) nota(esc_[q % 6] * (m ? 1 : 2), .35, "sine", .035, esc_[q % 6] * (m ? 1 : 2), cu);
    if (jefe && k % 4 === 2) nota(1800, .03, "square", .012, 900, cu);
    paso16++; proxima += vel;
  }
}

// ---------- Figuras
function figura(hoja, cols, filas, esc_ = 22) {
  const tx = tex(hoja); tx.repeat.set(1 / cols, 1 / filas); const w = hoja.width / cols, h = hoja.height / filas; const g = new T.PlaneGeometry(w / esc_, h / esc_ * 1.13); g.translate(0, h / esc_ * .565 - .06, 0);
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tx, alphaTest: .5, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: .12 })); m.castShadow = true; m.cols = cols; m.filas = filas; escena.add(m);
  m.cuadro = (c, f = 0) => tx.offset.set(c / cols, 1 - (f + 1) / filas); m.cuadro(0); m.destello = 0; return m;
}
const TEXG = {}; const glifoTex = (k, c) => TEXG[k + c] ||= tex(glifo(k, c));
function signo(k, c, e = .7) { const m = new T.Mesh(new T.PlaneGeometry(e, e), new T.MeshBasicMaterial({ map: glifoTex(k, c), alphaTest: .5, side: T.DoubleSide })); m.rotation.x = -.35; escena.add(m); return m; }
const GEO_CH = new T.BoxGeometry(.13, .13, .13), MATS = {}; const matCh = c => MATS[c] ||= new T.MeshBasicMaterial({ color: c });
function chispa(x, y, z, c, n = 8, f = 4) { if (QUIETO) n = Math.ceil(n / 3); for (let i = 0; i < n && chispas.length < 240; i++) { const m = new T.Mesh(GEO_CH, matCh(c)); m.position.set(x, y, z); escena.add(m); chispas.push({ m, vx: (Math.random() - .5) * f, vy: Math.random() * f, vz: (Math.random() - .5) * f, t: .4 + Math.random() * .5 }); } }
const quitar = m => { escena.remove(m); };

function poblar() {
  for (const p of PARADAS) { const m = figura(hojaPersona(p.look, 1), 1, 2); const z = p.final ? .4 : -2.9; m.position.set(p.x, 0, z); const s = signo("!", "#ffd23e", .8); s.position.set(p.x, 2.95, z); gente.push({ p, m, s, x: p.x, z }); }
  for (const j of JEFES) { j.m = figura(hojaJefe(j, JEFES.indexOf(j)), 4, 1); j.m.position.set(j.x + 3, 0, -1.6); j.nube = []; const rn = semilla(j.x * 13); for (let i = 0; i < 26; i++) { const e = .55 + rn() * .75, b = new T.Mesh(new T.IcosahedronGeometry(e, 1), pixelar(new T.MeshLambertMaterial({ color: i % 4 ? "#d9cff0" : "#ffc6d4", emissive: "#6a5a9a", emissiveIntensity: .35, flatShading: true }), .1, 6)); b.a = rn() * 6.28; b.r = 1.5 + rn() * 1; b.y0 = .3 + rn() * 3.6; b.position.set(j.x + 3, b.y0, -1.6); escena.add(b); j.nube.push(b); } }
}
function actualizarGente() { for (const n of gente) { const h = G.hechas.includes(n.p.x); n.s.material.map = glifoTex(h ? "bola" : "!", h ? EJES[n.p.eje][1] : "#ffd23e"); n.s.scale.setScalar(h ? .55 : 1); } for (const j of JEFES) { const v = !G.jefes.includes(j.id); j.m.visible = v; j.nube.forEach(b => b.visible = v); } }
function crearEnemigos() {
  enemigos.forEach(e => quitar(e.m)); enemigos = [];
  HOJAS.mito ||= hojaMito("#7a6ba8"); HOJAS.spam ||= hojaMito("#d86a8c", 1);
  MITOS.forEach((d, i) => { if (G.mitos.includes(i)) return; enemigo("mito", d.x, 1.5, { d, i }); enemigo("spam", d.x + 2, -1.2, {}); enemigo("spam", d.x + 3, 3, {}); });
}
function enemigo(tipo, x, z, mas) { const g = tipo === "mito"; const m = figura(HOJAS[tipo], 4, 1, g ? 17 : 30); m.position.set(x, .5, z); const e = { tipo, m, x, z, x0: x, z0: z, v: g ? 7 : 2, max: g ? 7 : 2, r: g ? .9 : .55, cd: 1 + Math.random() * 1.5, vx: 0, vz: 0, lento: 0, f: Math.random() * 6, ...mas }; enemigos.push(e); return e; }

function empezar(x) {
  if (yo) { quitar(yo.m); } const H = HEROES[G.heroe] || HEROES.vera; HOJAS[G.heroe] ||= hojaPersona(H.look);
  yo = { H, m: figura(HOJAS[G.heroe], 6, 2), x: x ?? G.x, z: 1, vida: H.vida, mx: 1, mz: 0, atq: 0, cd: 0, q: 0, e: 0, carga: 0, mate: 3, rueda: 0, rcd: 0, inv: 1, escudo: 0, ult: 0, lado: 1 };
  if (yo.x < 1.5) yo.x = 3; camX = yo.x; tiros.forEach(b => quitar(b.m)); tiros = []; zonas.forEach(b => quitar(b.m)); zonas = []; salirJefe(); crearEnemigos(); actualizarGente();
  modo = "juego"; ver(""); document.body.classList.add("jugando"); hud(true); guardar(); cartelEnc(encDe(yo.x), true);
}
const encDe = x => x < 68 ? 1 : x < 176 ? 2 : 3;
let encActual = 0;
function cartelEnc(n, fuerza) { if (n === encActual && !fuerza) return; encActual = n; const c = $("#encuentro"); c.innerHTML = `<span>${ENC[n][0]}</span><b>${ENC[n][1]}</b>`; c.classList.remove("va"); void c.offsetWidth; c.classList.add("va"); }

// ---------- Interfaz
function ver(id) { for (const e of document.querySelectorAll(".pantalla")) e.hidden = e.id !== id; }
let hudPrev = "";
function hud(todo) {
  if (!yo) return; const sig = proximaParada(); let v = ""; for (let i = 0; i < yo.H.vida; i++) v += `<i class="${i < yo.vida ? "" : "no"}"></i>`;
  const clave = [yo.vida, yo.mate, G.hechas.length, G.jefes.length, sig?.x, G.paseo].join(); if (clave !== hudPrev || todo) { hudPrev = clave; $("#vida").innerHTML = v; $("#vida").setAttribute("aria-label", `Vida ${yo.vida} de ${yo.H.vida}`); $("#mate b").textContent = yo.mate; $("#quien").textContent = yo.H.nombre + (G.paseo ? " · modo paseo" : ""); $("#sigue").innerHTML = sig ? `Buscá a <b>${esc(sig.quien)}</b>, ${esc(sig.rol)}` : "Recorrido completo"; $("#cuenta").textContent = `${G.hechas.length} de ${PARADAS.length} paradas`; $("#cable").innerHTML = PARADAS.map(p => `<i style="left:${p.x / LARGO * 100}%;${G.hechas.includes(p.x) ? "background:" + EJES[p.eje][1] : ""}"></i>`).join("") + JEFES.map(j => `<i class="j${G.jefes.includes(j.id) ? " ok" : ""}" style="left:${j.x / LARGO * 100}%"></i>`).join("") + `<u id="punto"></u>`; $("#bq span").textContent = yo.H.q[0]; $("#be span").textContent = yo.H.e[0]; }
  $("#punto").style.left = yo.x / LARGO * 100 + "%"; $("#bq").style.setProperty("--c", Math.max(0, yo.q / yo.H.q[2])); $("#be").style.setProperty("--c", Math.max(0, yo.e / yo.H.e[2])); $("#br").style.setProperty("--c", 1 - yo.carga / 100); $("#br").classList.toggle("lista", yo.carga >= 100);
}
const proximaParada = () => PARADAS.filter(p => !G.hechas.includes(p.x)).sort((a, b) => (a.x < yo.x - 6 ? 1000 : 0) + Math.abs(a.x - yo.x) - (b.x < yo.x - 6 ? 1000 : 0) - Math.abs(b.x - yo.x))[0];
let avisoT = 0; function aviso(html, s = 5) { const a = $("#aviso"); a.innerHTML = html; a.classList.add("va"); avisoT = s; }
const dlg = $("#dlg"); let alCerrar = null, reloj = 0;
function abrir(html, cl, cierra) { audio(); modo = "dialogo"; soltar(); dlg.className = cl || ""; dlg.innerHTML = html; alCerrar = cierra || null; if (!dlg.open) dlg.showModal(); dlg.tabIndex = -1; (dlg.querySelector(".op button, .pie .oro") && !dlg.querySelector("figure") ? dlg.querySelector(".op button, .pie .oro") : dlg).focus({ preventScroll: true }); dlg.scrollTop = 0; dlg.querySelectorAll("canvas[data-r]").forEach(ponerRetrato); $("#tope").classList.add("off"); }
function cerrar() { clearInterval(reloj); if (dlg.open) dlg.close(); $("#tope").classList.remove("off"); const f = alCerrar; alCerrar = null; if (f) f(); else if (yo) modo = "juego"; }
dlg.addEventListener("cancel", e => { e.preventDefault(); if (dlg.dataset.fijo !== "1") cerrar(); });
dlg.addEventListener("click", e => { const b = e.target.closest("[data-ac]"); if (b) ACC[b.dataset.ac]?.(b); });
function ponerRetrato(c) { const [t_, k] = c.dataset.r.split(":"); const L = t_ === "h" ? HEROES[k].look : t_ === "j" ? JEFES[+k].look : PARADAS[+k].look; const r = retrato(L, t_ === "j" ? +k + 1 : 0); c.width = r.width; c.height = r.height; c.getContext("2d").drawImage(r, 0, 0); }
const mezcla = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const ligas = l => l ? `<p class="ligas">${l.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join("")}</p>` : "";

function hablar(n) {
  const p = n.p, i = PARADAS.indexOf(p), hecha = G.hechas.includes(p.x), F = FOTOS[p.x]; SON.habla();
  abrir(`<div class="ficha" data-i="${i}"><div class="cara"><canvas data-r="p:${i}"></canvas><p><b>${esc(p.quien)}</b>${esc(p.rol)}</p></div><div class="cuerpo">
    <p class="eje" style="--e:${EJES[p.eje][1]}">${EJES[p.eje][0]}</p><h2>${esc(p.titulo)}</h2><p class="habla">${esc(p.habla)}</p>
    ${F ? `<figure><img src="${F.src}" alt="${esc(F.alt)}"><figcaption>${esc(F.alt)}. Foto: <a href="${esc(F.url)}" target="_blank" rel="noopener">${esc(F.credito)}</a></figcaption></figure>` : ""}
    <p>${esc(p.texto)}</p>${p.op ? `<div class="op">${mezcla(p.op).map(o => `<button data-ac="op">${esc(o)}</button>`).join("")}</div><div class="dato" aria-live="polite"></div>` : `
    ${p.seg ? `<button class="chico" data-ac="reloj" data-s="${p.seg}">Poner ${p.seg / 60} minutos</button>` : ""}<label class="nota">Bitácora del grupo (opcional)<textarea rows="3" placeholder="Lo que quieran guardar de la charla">${esc(G.notas[p.x] || "")}</textarea></label>`}
    ${ligas(p.links)}<div class="pie">${p.op && !hecha ? "" : `<button class="oro" data-ac="lista">${hecha ? "Seguir" : "Ya lo charlamos"}</button>`}<button class="chico" data-ac="cerrar">Después</button></div></div></div>`, "carta");
}
function completar(p) {
  if (!G.hechas.includes(p.x)) { G.hechas.push(p.x); yo.carga = Math.min(100, yo.carga + 35); const n = gente.find(g => g.p === p); chispa(n.x, 2, n.z, EJES[p.eje][1], 22, 6); aviso(`<b>${esc(p.quien)} se suma a la asamblea.</b> Recuperás la vida y el mate.`, 4); SON.bien(); }
  yo.vida = yo.H.vida; yo.mate = 3; G.x = p.x; guardar(); actualizarGente(); hud(true); if (p.final) final();
}
const ACC = {
  cerrar() { nota_(); cerrar(); },
  lista() { const p = PARADAS[+$(".ficha").dataset.i]; nota_(); cerrar(); completar(p); },
  op(b) {
    const p = PARADAS[+$(".ficha").dataset.i]; if (b.textContent !== p.op[0]) { b.disabled = true; b.classList.add("no"); SON.mal(); $(".dato").innerHTML = "<p>Esa no. Discútanla y prueben otra.</p>"; return; }
    SON.bien(); dlg.querySelectorAll(".op button").forEach(x => { x.disabled = true; }); b.classList.add("si"); $(".dato").innerHTML = `<p>${esc(p.dato)}</p>`; if (!$(".pie .oro")) { $(".pie").innerHTML = `<button class="oro" data-ac="lista">Seguir</button>`; } $(".pie .oro").focus();
  },
  reloj(b) { clearInterval(reloj); let s = +b.dataset.s; const m = () => { b.textContent = s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "¡Tiempo!"; }; m(); reloj = setInterval(() => { s--; m(); if (s <= 0) { clearInterval(reloj); SON.bien(); } }, 1000); },
  pelear() { cerrar(); },
  opj(b) {
    const j = JEFES[+$(".ficha").dataset.j]; if (b.textContent !== j.op[0]) { SON.mal(); dlg.dataset.fijo = ""; j.hp = Math.ceil(j.vida * .35); j.abierto = false; aviso("<b>Esa pregunta no le mueve un pelo.</b> La nube se vuelve a armar. Deshacela y probá otra.", 5); cerrar(); return; }
    SON.bien(); b.classList.add("si"); dlg.querySelectorAll(".op button").forEach(x => { x.disabled = true; }); $(".dato").innerHTML = `<h3>Lo que había detrás de la nube</h3><p>${esc(j.detras)}</p>`; $(".pie").innerHTML = `<button class="oro" data-ac="derretir">Seguir</button>`; $(".pie .oro").focus();
  },
  derretir() { const j = JEFES[+$(".ficha").dataset.j]; dlg.dataset.fijo = ""; cerrar(); j.derrite = 1.6; SON.derretir(); G.jefes.push(j.id); tiros.forEach(b => b.de && (b.t = 0)); G.x = j.x; yo.vida = yo.H.vida; guardar(); },
  ir(b) { const x = +b.dataset.x; cerrar(); empezar(x - 3.2); },
  pausa() { pausa(); }, mapa() { recorrido(); }, bitacora() { bitacora(); }, seguir() { cerrar(); },
  tog(b) { const k = b.dataset.k; G[k] = !G[k]; b.setAttribute("aria-pressed", G[k]); efectos(); guardar(); hud(true); },
  copiar(b) { const tx = textoBitacora(); navigator.clipboard?.writeText(tx).then(() => { b.textContent = "Copiada"; }, () => { b.textContent = "No se pudo copiar"; }); },
  salir() { cerrar(); portada(); }
};
function nota_() { const a = $(".nota textarea"); if (a) { const k = PARADAS[+$(".ficha").dataset.i].x; if (a.value.trim()) G.notas[k] = a.value.trim(); else delete G.notas[k]; guardar(); } }
const efectos = () => { const u = post.uniforms; u.grano.value = +G.grano; u.luz.value = +G.luz; u.crt.value = +G.crt; u.brillo.value = G.brillo / 100; };
const vuelve = m => () => { modo = m; };
function pausa() { if (modo !== "juego") return; const g = (k, n) => `<button class="tog" data-ac="tog" data-k="${k}" aria-pressed="${G[k]}">${n}</button>`;
  abrir(`<h2>Pausa</h2><div class="pie izq"><button class="oro" data-ac="seguir">Seguir</button><button class="chico" data-ac="mapa">Recorrido y guía</button><button class="chico" data-ac="bitacora">Bitácora</button><button class="chico" data-ac="salir">Volver al inicio</button></div>
  <h3>Ajustes</h3><div class="togs">${g("paseo", "Modo paseo (sin daño)")}${g("sonido", "Sonido")}${g("grano", "Grano")}${g("luz", "Resplandor")}${g("crt", "Pantalla vieja")}</div><label class="brillo">Brillo <input type="range" min="80" max="150" value="${G.brillo}" id="rb"></label>
  <h3>Controles</h3><dl class="teclas"><dt>W A S D, flechas o clic derecho</dt><dd>Moverse</dd><dt>Clic o Espacio</dt><dd>Preguntar (atacar)</dd><dt>Shift</dt><dd>Esquivar</dd><dt>Q y E</dt><dd>Habilidades</dd><dt>R</dt><dd>Asamblea, cuando está cargada</dd><dt>C</dt><dd>Tomar un mate: recupera vida</dd><dt>F</dt><dd>Hablar</dd><dt>Esc</dt><dd>Pausa</dd></dl><p class="tenue">En el celular: apoyá el pulgar izquierdo para moverte y usá los botones de la derecha.</p>`, "papel"); $("#rb").oninput = e => { G.brillo = +e.target.value; efectos(); guardar(); }; }
const GUIA = { 1: "Presentación y bitácora, video, nociones de EAI, problema y conflicto, Teatro Imagen. Termina con Don Muro.", 2: "Mapa de ideas previas, los cinco conflictos (minerales, energía, agua, residuos y trabajo) y la vuelta al mapa. Aparecen Don Manzano, Don Selva y Don Buscapié.", 3: "Análisis de casos situados, cartografía del distrito, juegos con IA y cierre. Termina con Don Ventana." };
function recorrido() {
  const v = modo === "portada" ? "portada" : null; const fila = n => PARADAS.filter(p => p.enc === n).map(p => `<li><button data-ac="ir" data-x="${p.x}"><i style="background:${G.hechas.includes(p.x) ? EJES[p.eje][1] : "transparent"}"></i><b>${esc(p.titulo)}</b><span>${p.op ? "Pregunta" : p.seg ? `Consigna, ${p.seg / 60} min` : "Consigna"}</span></button></li>`).join("");
  abrir(`<h2>Recorrido y guía</h2><p>Un equipo juega y el resto decide en voz alta. En cada parada el juego se detiene: ahí ocurre el taller. Pueden empezar por cualquier punto.</p>${[1, 2, 3].map(n => `<h3>${ENC[n][0]}</h3><p class="tenue">${GUIA[n]}</p><ul class="lista">${fila(n)}</ul>`).join("")}
  <h3>Los cinco ejes</h3><p class="ejes">${EJES.map(e => `<span style="--e:${e[1]}">${e[0]}</span>`).join("")}</p>
  <h3>Bibliografía</h3><p class="tenue">Costa, F. (2021), Tecnoceno, Taurus. Crawford, K. (2022), Atlas de IA, FCE. Parikka, J. (2021), Una geología de los medios, Caja Negra. Zukerfeld, M. (2014), revista Hipertextos. Ley 27.621 de Educación Ambiental Integral (2021).</p>
  <p class="tenue">Los magnates son caricaturas ficticias. Lo que dicen es parte del juego y no son citas de nadie.</p><div class="pie"><button class="oro" data-ac="seguir">Cerrar</button></div>`, "papel", v ? vuelve(v) : null);
}
const textoBitacora = () => PARADAS.filter(p => G.notas[p.x]).map(p => `${p.titulo}\n${G.notas[p.x]}`).concat(G.mitos.length ? ["Mitos desarmados\n" + G.mitos.map(i => `- ${MITOS[i].mito}: ${MITOS[i].dato}`).join("\n")] : []).join("\n\n");
function bitacora(v) { const n = PARADAS.filter(p => G.notas[p.x]); abrir(`<h2>Bitácora</h2>${n.length || G.mitos.length ? "" : "<p>Todavía está en blanco. Se completa con lo que escriban en las paradas y con los mitos que desarmen.</p>"}${n.map(p => `<h3>${esc(p.titulo)}</h3><p class="pre">${esc(G.notas[p.x])}</p>`).join("")}${G.mitos.length ? `<h3>Mitos desarmados</h3><ul class="mitos">${G.mitos.map(i => `<li><s>${esc(MITOS[i].mito)}</s> ${esc(MITOS[i].dato)}</li>`).join("")}</ul>` : ""}<div class="pie"><button class="oro" data-ac="seguir">Cerrar</button>${n.length || G.mitos.length ? `<button class="chico" data-ac="copiar">Copiar todo</button>` : ""}</div>`, "papel", v ? vuelve(v) : null); }
function final() { modo = "fin"; document.body.classList.remove("jugando"); const e = EJES.map((x, i) => [x, PARADAS.filter(p => p.eje === i && G.hechas.includes(p.x)).length, PARADAS.filter(p => p.eje === i).length]); $("#fejes").innerHTML = e.map(([x, a, b]) => `<li style="--e:${x[1]}"><b>${a}/${b}</b>${x[0]}</li>`).join(""); $("#fcuenta").textContent = `${G.hechas.length} paradas, ${G.mitos.length} mitos desarmados y ${G.jefes.length} de ${JEFES.length} magnates derretidos.`; ver("fin"); $("#fseguir").focus({ preventScroll: true }); }

// ---------- Jefes
function entrarJefe(j) { jefe = j; j.hp = j.vida; j.abierto = false; j.cd = 1.6; j.n = 0; j.px = j.x + 3; j.pz = -.6; $("#jefe").hidden = false; $("#jefe b").textContent = j.nombre; $("#jefe span").textContent = j.rol;
  const i = JEFES.indexOf(j); SON.habla(); abrir(`<div class="ficha mag"><div class="cara"><canvas data-r="j:${i}"></canvas><p><b>${j.nombre}</b>${j.rol}</p></div><div class="cuerpo"><p class="habla grande">${esc(j.dice)}</p><p>Se tapa con una nube. Deshacela a preguntas y mirá qué hay detrás.</p><div class="pie"><button class="oro" data-ac="pelear">Encararlo</button></div></div></div>`, "carta oscura"); }
function salirJefe() { jefe = null; $("#jefe").hidden = true; }
function preguntaJefe(j) { j.abierto = true; tiros.forEach(b => { quitar(b.m); }); tiros = []; zonas.forEach(b => quitar(b.m)); zonas = []; const i = JEFES.indexOf(j); abrir(`<div class="ficha mag" data-j="${i}"><div class="cara"><canvas data-r="j:${i}"></canvas><p><b>${j.nombre}</b>${j.rol}</p></div><div class="cuerpo"><h2>Se quedó sin nube</h2><p class="habla">${esc(j.dice)}</p><p>¿Qué le preguntan?</p><div class="op">${mezcla(j.op).map(o => `<button data-ac="opj">${esc(o)}</button>`).join("")}</div><div class="dato" aria-live="polite"></div><div class="pie"></div></div></div>`, "carta oscura"); dlg.dataset.fijo = "1"; }
function tiro(x, z, vx, vz, k, c, de = 1, mas = {}) { if (tiros.length > 150) return; const m = signo(k, c, de ? .75 : .7); m.position.set(x, 1.1, z); tiros.push({ m, x, z, vx, vz, de, t: de ? 5 : 1.1, d: 1, ...mas }); }
function zona(x, z, r, esp, c) { const m = new T.Mesh(new T.RingGeometry(r * .82, r, 20), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); escena.add(m); const k = signo("caja", "#c98a4a", 1.5); k.position.set(x, 12, z); zonas.push({ m, k, x, z, r, t: esp, T: esp }); }
const ATAQUES = {
  anillo(j) { const n = 12, o = j.n * .26; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + o; tiro(j.px, j.pz, Math.cos(a) * 3.8, Math.sin(a) * 3.8, "like", "#ff5b7a"); } return 1.7; },
  aparatos(j) { const a = Math.atan2(yo.z - j.pz, yo.x - j.px); for (const d of [-.28, 0, .28]) tiro(j.px, j.pz, Math.cos(a + d) * 6, Math.sin(a + d) * 6, "fono", "#dfe3f2"); return j.n % 4 === 3 ? 1.7 : .75; },
  paquetes(j) { for (let i = 0; i < 4; i++) zona(i ? j.x - 6 + Math.random() * 12 : yo.x, i ? -3 + Math.random() * 8 : yo.z, 1.5, 1.15 + i * .12, "#ff7a3c"); return 1.75; },
  espiral(j) { for (let i = 0; i < 3; i++) { const a = j.n * .31 + i * 2.094; tiro(j.px, j.pz, Math.cos(a) * 4, Math.sin(a) * 4, "bola", ["#4fc9ff", "#ff6a4d", "#ffd23e"][i]); } return j.n % 22 === 21 ? 1.6 : .17; },
  ventanas(j) { if (j.n % 4 === 3 && enemigos.filter(e => e.tipo === "spam" && Math.abs(e.x - j.x) < 12).length < 4) { enemigo("spam", j.px - 2, j.pz + 2, {}); enemigo("spam", j.px - 2, j.pz - 1.5, {}); return 1.6; } const h = (j.n * 3) % 6; for (let i = 0; i < 7; i++) if (i !== h && i !== h + 1) tiro(j.x + 7, -4 + i * 1.55, -4.6, 0, "vent", "#7bd0ff"); return 1.55; }
};
function actJefe(dt) {
  for (const j of JEFES) {
    if (Math.abs(j.x - camX) > 26) continue; const m = j.m, viva = jefe === j; if (!m.visible) continue;
    m.cuadro(Math.floor(t * 5) % 4); if (!viva) { j.px = j.x + 3; j.pz = -1.6; }
    if (j.derrite > 0) { j.derrite -= dt; const k = Math.max(.02, j.derrite / 1.6); m.scale.set(1 + (1 - k) * .7, k, 1); if (Math.random() < .5) chispa(j.px + (Math.random() - .5) * 3, k * 3, j.pz, "#ebe6f5", 2, 3); if (j.derrite <= 0) { charco(j.px, j.pz, 2.6, 1.5, "#d9cff0"); m.visible = false; j.nube.forEach(b => b.visible = false); salirJefe(); aviso(`<b>${j.nombre} se derritió.</b> El camino queda abierto.`, 4); hud(true); } continue; }
    const k = viva ? j.hp / j.vida : 1; j.nube.forEach((b, i) => { b.visible = i / j.nube.length < k; const a = b.a + t * .5; b.position.set(j.px + Math.cos(a) * b.r * 1.15, b.y0 + Math.sin(t * 2 + i) * .12, j.pz + Math.sin(a) * b.r * .6 + .2); });
    if (viva && modo === "juego" && !j.abierto) {
      j.pz = -.4 + Math.sin(t * .7) * 2.4; j.px = j.x + 3 + Math.sin(t * .43) * 1.5; j.cd -= dt; if (j.cd <= 0) { j.cd = ATAQUES[j.ataque](j) * (j.hp < j.vida * .4 ? .82 : 1); j.n++; }
      if (Math.hypot(yo.x - j.px, yo.z - j.pz) < 1.6) dañar(1); $("#jefe i").style.width = k * 100 + "%"; if (j.hp <= 0) preguntaJefe(j);
    }
    m.position.set(j.px, 0, j.pz); m.destello = Math.max(0, m.destello - dt * 5); m.material.emissiveIntensity = .15 + m.destello * .8;
  }
}

// ---------- Pelea
function dañar(n) { if (yo.inv > 0 || yo.escudo > 0 || yo.rueda > 0 || modo !== "juego") return; yo.inv = 1.1; SON.daño(); sacudon = .3; post.uniforms.golpe.value = 1; if (G.paseo) return; yo.vida -= n; if (yo.vida <= 0) { yo.vida = 0; hud(true); const m = G.x; aviso("<b>Te tapó la nube.</b> Volvés a la última parada, con la vida completa.", 5); empezar(Math.max(3, m - 2)); } }
function pegar(o, n, dx, dz) { yo.carga = Math.min(100, yo.carga + n * 2.2); if (o === jefe) { if (o.abierto || o.derrite > 0) return; o.hp -= n; o.m.destello = 1; chispa(o.px, 2, o.pz, "#d9cff0", 5, 5); SON.golpe(); return; }
  o.v -= n; o.m.destello = 1; o.vx += dx * 5; o.vz += dz * 5; SON.golpe(); chispa(o.x, 1.2, o.z, o.tipo === "mito" ? "#a99bca" : "#ff8fb0", 5); if (o.v <= 0) { quitar(o.m); enemigos.splice(enemigos.indexOf(o), 1); chispa(o.x, 1.2, o.z, "#ffffff", 14, 6); if (o.tipo === "mito") { G.mitos.push(o.i); guardar(); aviso(`<s>${esc(o.d.mito)}</s><br><b>${esc(o.d.dato)}</b>`, 8); SON.bien(); } } }
const blancos = () => { const a = enemigos.filter(e => Math.abs(e.x - yo.x) < 14); if (jefe && !jefe.abierto && !(jefe.derrite > 0)) a.push(jefe); return a; }; const px = o => o.px ?? o.x, pz = o => o.pz ?? o.z;
function apuntar(max) { let m = null, d = max; for (const o of blancos()) { const q = Math.hypot(px(o) - yo.x, pz(o) - yo.z); if (q < d) { d = q; m = o; } } return m; }
function atacar(pto) {
  if (yo.cd > 0 || modo !== "juego") return; let dx = yo.mx, dz = yo.mz; const o = pto || (a => a && { x: px(a), z: pz(a) })(apuntar(10)); if (o) { dx = o.x - yo.x; dz = o.z - yo.z; } const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; yo.atq = .2; if (Math.abs(dx) > .15) yo.lado = Math.sign(dx); yo.mx = dx; yo.mz = dz;
  if (G.heroe === "teo") { yo.cd = .42; nota(240, .1, "sawtooth", .04, 420); for (let i = -3; i <= 3; i++) { const a = Math.atan2(dz, dx) + i * .3; chispa(yo.x + Math.cos(a) * 1.7, 1.1, yo.z + Math.sin(a) * 1.7, "#ffe0a0", 1, 1.5); } for (const b of blancos()) { const ex = px(b) - yo.x, ez = pz(b) - yo.z, d = Math.hypot(ex, ez); if (d < (b === jefe ? 3.4 : 2.5) && (ex * dx + ez * dz) / (d || 1) > .2) pegar(b, 2, dx, dz); } tiros.forEach(b => { if (b.de && Math.hypot(b.x - yo.x - dx, b.z - yo.z - dz) < 1.5) b.t = 0; }); }
  else { yo.cd = .32; SON.tiro(); tiro(yo.x + dx * .7, yo.z + dz * .7, dx * 13, dz * 13, "?", "#ffe27a", 0); }
}
function rodar() { if (yo.rcd > 0 || modo !== "juego") return; yo.rueda = .24; yo.rcd = .75; SON.rueda(); chispa(yo.x, .3, yo.z, "#e8dcc8", 6, 3); }
function onda(r, n, c) { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; chispa(yo.x + Math.cos(a) * r * .5, .8, yo.z + Math.sin(a) * r * .5, c, 1, 3); } for (const b of blancos()) { const ex = px(b) - yo.x, ez = pz(b) - yo.z, d = Math.hypot(ex, ez) || 1; if (d < r + (b === jefe ? 1.3 : 0)) { pegar(b, n, ex / d * 1.6, ez / d * 1.6); if (b.lento !== undefined) b.lento = 3; } } tiros.forEach(b => { if (b.de && Math.hypot(b.x - yo.x, b.z - yo.z) < r) b.t = 0; }); }
function poder(k) {
  if (modo !== "juego") return; if (k === "q" && yo.q <= 0) { yo.q = yo.H.q[2]; SON.poder(); if (G.heroe === "teo") { yo.vida = Math.min(yo.H.vida, yo.vida + 2); chispa(yo.x, 1.4, yo.z, "#7bd968", 16, 4); } else { yo.escudo = 3; chispa(yo.x, 1.4, yo.z, "#4fc9ff", 16, 4); } }
  if (k === "e" && yo.e <= 0) { yo.e = yo.H.e[2]; SON.poder(); if (G.heroe === "teo") onda(3.2, 4, "#ffb52e"); else onda(5, 2, "#c39bff"); }
  if (k === "r" && yo.carga >= 100) { yo.carga = 0; SON.poder(); SON.bien(); sacudon = .4; yo.ult = 1.6; onda(14, 9, "#ffd23e"); yo.inv = 2; ronda(); aviso("<b>¡Asamblea!</b> Nadie derrite una nube en soledad.", 3); }
  if (k === "c" && yo.mate > 0 && yo.vida < yo.H.vida) { yo.mate--; yo.vida = Math.min(yo.H.vida, yo.vida + 2); nota(500, .3, "sine", .08, 700); chispa(yo.x, 1.6, yo.z, "#7bd968", 8, 3); } hud();
}
let corro = []; function ronda() { corro.forEach(m => quitar(m)); const l = (G.hechas.length ? PARADAS.filter(p => G.hechas.includes(p.x)) : PARADAS.slice(0, 5)).slice(-9); corro = l.map((p, i) => { const m = figura(hojaPersona(p.look, 1), 1, 2); m.a = i / l.length * 6.283; m.material.emissiveIntensity = .6; return m; }); }

// ---------- Vuelta del juego
let cerca = null, camD = 1;
function mover(dt) {
  let dx = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) + palanca.x, dz = (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - (tecla.KeyW || tecla.ArrowUp ? 1 : 0) + palanca.z;
  if (dx || dz) destino = null; else if (destino) { dx = destino.x - yo.x; dz = destino.z - yo.z; if (Math.hypot(dx, dz) < .25) { destino = null; dx = dz = 0; } }
  let l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; l = 1; } if (l > .15) { yo.mx = dx / l; yo.mz = dz / l; } else dx = dz = 0;
  let v = yo.H.vel; if (yo.rueda > 0) { yo.rueda -= dt; dx = yo.mx; dz = yo.mz; v = 17; } else if (yo.atq > 0) v *= .55;
  yo.x += dx * v * dt; yo.z += dz * v * dt * .9; let a = 1.5, b = LARGO - 3; if (jefe) { a = jefe.x - 6.5; b = jefe.x + 7; } yo.x = Math.max(a, Math.min(b, yo.x)); yo.z = Math.max(-4.4, Math.min(5.6, yo.z));
  for (const n of gente) { const ex = yo.x - n.x, ez = yo.z - n.z, d = Math.hypot(ex, ez); if (d < .8 && d > .01) { yo.x = n.x + ex / d * .8; yo.z = n.z + ez / d * .8; } }
  for (const k of ["cd", "q", "e", "rcd", "inv", "escudo", "atq", "ult"]) yo[k] = Math.max(0, yo[k] - dt);
  if (tecla.Space || tecla.atacar) atacar(); if (mouse && mouse.on) atacar(mouse.p);
  const anda = (dx || dz) && yo.rueda <= 0, atras = yo.mz < -.6 && Math.abs(yo.mx) < .75 && yo.atq <= 0; if (Math.abs(yo.mx) > .2) yo.lado = Math.sign(yo.mx);
  yo.m.cuadro(yo.atq > 0 ? 5 : anda ? 1 + Math.floor(t * 9) % 4 : 0, atras ? 1 : 0); yo.m.scale.set(yo.lado, yo.rueda > 0 ? .72 : 1, 1); yo.m.rotation.z = yo.rueda > 0 ? -yo.mx * .5 : 0; yo.m.position.set(yo.x, 0, yo.z); yo.m.visible = !(yo.inv > 0 && yo.inv < 1.1 && Math.floor(t * 14) % 2); yo.m.material.emissiveIntensity = yo.escudo > 0 ? .55 + Math.sin(t * 9) * .15 : .16;
  corro.forEach(m => { m.position.set(yo.x + Math.cos(m.a + t * .6) * 3.2, 0, yo.z + Math.sin(m.a + t * .6) * 2.4); m.visible = yo.ult > 0; });
  cerca = null; let q = 2.7; for (const n of gente) { const d = Math.hypot(yo.x - n.x, yo.z - n.z); if (d < q) { q = d; cerca = n; } }
  cartelEnc(encDe(yo.x)); if (!jefe) for (const j of JEFES) if (!G.jefes.includes(j.id) && yo.x > j.x - 5.5 && yo.x < j.x + 7) { entrarJefe(j); break; }
}
function actEnemigos(dt) {
  for (const e of [...enemigos]) { if (Math.abs(e.x - yo.x) > 22) { e.m.visible = false; continue; } e.m.visible = true; const dx = yo.x - e.x, dz = yo.z - e.z, d = Math.hypot(dx, dz) || 1; e.lento = Math.max(0, e.lento - dt); const k = e.lento > 0 ? .3 : 1;
    if (d < 9 && modo === "juego") { const v = (e.tipo === "mito" ? (d > 5 ? 1.5 : d < 3.4 ? -1.2 : 0) : 2.7) * k; e.x += dx / d * v * dt; e.z += dz / d * v * dt; if (e.tipo === "mito") { e.cd -= dt * k; if (e.cd <= 0) { e.cd = 2.1; for (const s of [-.22, .22]) { const a = Math.atan2(dz, dx) + s; tiro(e.x, e.z, Math.cos(a) * 4.4, Math.sin(a) * 4.4, "bola", "#b48cff"); } } } } else { e.x += (e.x0 - e.x) * dt * .4; e.z += (e.z0 - e.z) * dt * .4; }
    e.x += e.vx * dt; e.z += e.vz * dt; e.vx *= 1 - 6 * dt; e.vz *= 1 - 6 * dt; e.z = Math.max(-4.4, Math.min(5.6, e.z)); if (d < e.r + .45) dañar(1); e.m.cuadro(Math.floor(t * 6 + e.f) % 4); e.m.position.set(e.x, .45 + Math.sin(t * 3 + e.f) * .15, e.z); e.m.destello = Math.max(0, e.m.destello - dt * 5); e.m.material.emissiveIntensity = .2 + e.m.destello; }
  for (let i = tiros.length - 1; i >= 0; i--) { const b = tiros[i]; b.t -= dt; b.x += b.vx * dt; b.z += b.vz * dt; if (b.t > 0) { if (b.de) { if (Math.hypot(b.x - yo.x, b.z - yo.z) < .55 && yo.rueda <= 0) { dañar(b.d); b.t = 0; } } else for (const o of blancos()) if (Math.hypot(b.x - px(o), b.z - pz(o)) < (o === jefe ? 1.9 : o.r + .4)) { pegar(o, 1, b.vx / 13, b.vz / 13); b.t = 0; break; } } if (b.t <= 0) { quitar(b.m); tiros.splice(i, 1); } else { b.m.position.set(b.x, 1.1, b.z); if (b.de) b.m.rotation.z = Math.sin(t * 8 + i) * .25; } }
  for (let i = zonas.length - 1; i >= 0; i--) { const z = zonas[i]; z.t -= dt; z.k.position.y = Math.max(.6, z.t / z.T * 13); z.m.material.opacity = .45 + .5 * Math.abs(Math.sin(t * 12)); if (z.t <= 0) { if (Math.hypot(yo.x - z.x, yo.z - z.z) < z.r) dañar(1); chispa(z.x, .5, z.z, "#c98a4a", 10, 6); SON.golpe(); quitar(z.m); quitar(z.k); zonas.splice(i, 1); } }
}
// Polvo, burbujas, nieve o luciérnagas según el lugar
let motas = null; function polvo() { const n = 130, g = new T.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { a[i] = (Math.random() - .5) * 30; a[i + 1] = Math.random() * 9; a[i + 2] = (Math.random() - .5) * 20; } g.setAttribute("position", new T.BufferAttribute(a, 3)); motas = new T.Points(g, new T.PointsMaterial({ size: 2, sizeAttenuation: false, color: "#fff", transparent: true, opacity: .8 })); motas.frustumCulled = false; escena.add(motas); }
function actMotas(dt) { const x = camX, m = x > 103 && x < 116 ? ["#c8f4ff", 1.2, .1] : x > 189 && x < 203 ? ["#ffffff", -1.4, -2] : x > 68 && x < 94 ? ["#ffd9b0", .05, 2] : x > 137 && x < 156 ? ["#8fe8ff", .5, 0] : ["#fff0b0", .12, .4]; motas.material.color.set(m[0]); const a = motas.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + m[1] * dt * (1 + i % 3 * .4), X = a.getX(i) + (m[2] + Math.sin(t + i) * .3) * dt; if (y > 9) y = 0; if (y < 0) y = 9; const rel = ((X - x + 15) % 30 + 30) % 30 - 15; a.setXYZ(i, x + rel, y, a.getZ(i)); } a.needsUpdate = true; }
const V3 = new T.Vector3(), PL = new T.Plane(new T.Vector3(0, 1, 0), 0), RC = new T.Raycaster();
const alPiso = e => { RC.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camara); return RC.ray.intersectPlane(PL, new T.Vector3()); };
function actCamara(dt) {
  const alto = innerWidth < innerHeight; let tx, tz = 0, d = alto ? 1.28 : 1; if (modo === "portada" || modo === "elegir" || modo === "carga") { tx = 147 + (QUIETO ? 0 : Math.sin(t * .09) * 5); tz = -2.5; d = 1.12; camX = tx; } else { tx = yo.x + (jefe ? 0 : yo.lado * .8); if (jefe) { tx = yo.x * .5 + jefe.px * .5; if (alto) d = 1.9; } tz = yo.z * .45; }
  const k = Math.min(1, dt * 4.5); camD += (d - camD) * k; d = camD; camX += (tx - camX) * k; camZ += (tz - camZ) * k; sacudon = Math.max(0, sacudon - dt); const s = QUIETO ? 0 : sacudon * .5; camara.position.set(camX + (Math.random() - .5) * s, 9 * d + (Math.random() - .5) * s, camZ + 14.2 * d); camara.lookAt(camX, 1.3, camZ - .5); escena.fog.near = 24 * d; escena.fog.far = 52 * d; iluminar(camX);
  const l = [...faroles.map(f => [...f, 1]), ...brillos].map(f => [Math.abs(f[0] - camX), f]).sort((a, b) => a[0] - b[0]).slice(0, 4); l.forEach(([, f], i) => { const L = luces[i]; L.position.set(f[0], f[1] - .2, f[2] + .9); L.color.set(f[3]); L.intensity = 26 * f[4] * Math.max(.05, nocturno) * (.94 + Math.sin(t * 7 + i * 2) * .06); }); const L = luces[4]; if (yo && modo !== "portada" && modo !== "elegir") { L.position.set(yo.x, 2.6, yo.z + 1.6); L.color.set("#ffdca8"); L.intensity = 13 * nocturno; } else L.intensity = 0;
}
let ant = 0, lento = 0, cuadros = 0;
function vuelta(ms) {
  requestAnimationFrame(vuelta); const real = (ms - ant) / 1000 || .016, dt = Math.min(.045, real); ant = ms; paso(dt);
  if (modo === "juego" && real < .5) { cuadros++; lento += real; if (lento > 3) { const f = cuadros / lento; if (f < 26 && RAN > 210) { RAN -= 45; medir(); if (RAN < 240) { sol.shadow.mapSize.set(512, 512); sol.shadow.map?.dispose(); sol.shadow.map = null; } } lento = cuadros = 0; } }
}
function paso(dt) {
  t += dt; ruido.value = t; if (modo === "juego" && yo) { mover(dt); if (modo === "juego") actEnemigos(dt); if (yo) hud(); }
  if (modo !== "dialogo") actJefe(dt); for (const g of giratorios) g[0].rotation.z += dt * g[1]; agua.forEach((m, i) => { m.material.emissiveIntensity = .16 + Math.sin(t * 1.6 + i) * .06; });
  for (let i = chispas.length - 1; i >= 0; i--) { const c = chispas[i]; c.t -= dt; c.vy -= 9 * dt; const p = c.m.position; p.x += c.vx * dt; p.y = Math.max(.06, p.y + c.vy * dt); p.z += c.vz * dt; if (c.t <= 0) { quitar(c.m); chispas.splice(i, 1); } }
  for (const n of gente) if (Math.abs(n.x - camX) < 20) { n.s.position.y = 2.95 + Math.sin(t * 3 + n.x) * .1; n.m.scale.y = 1 + Math.sin(t * 2.2 + n.x) * .012; if (yo) n.m.scale.x = yo.x < n.x ? -1 : 1; }
  post.uniforms.golpe.value = Math.max(0, post.uniforms.golpe.value - dt * 2.5); if (avisoT > 0 && modo !== "dialogo") { avisoT -= dt; if (avisoT <= 0) $("#aviso").classList.remove("va"); }
  actCamara(dt); actMotas(dt); musica(); pintar();
  const h = $("#hablar"); if (modo === "juego" && cerca) { V3.set(cerca.x, 3.5, cerca.z).project(camara); h.hidden = false; h.style.transform = `translate(-50%,-100%) translate(${Math.max(90, Math.min(innerWidth - 90, (V3.x + 1) / 2 * innerWidth))}px,${Math.max(120, (1 - V3.y) / 2 * innerHeight)}px)`; const s = "Hablar con " + cerca.p.quien; if (h.dataset.t !== s) { h.dataset.t = s; h.lastElementChild.textContent = s; } } else h.hidden = true;
}

// ---------- Entradas
const soltar = () => { for (const k in tecla) tecla[k] = false; palanca.x = palanca.z = 0; destino = null; if (mouse) mouse.on = false; $("#joy").hidden = true; idJoy = null; };
addEventListener("keydown", e => {
  if (dlg.open || modo !== "juego") return; if (e.target.closest?.("button") && (e.code === "Space" || e.code === "Enter")) e.target.blur(); audio(); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") rodar(); if (e.code === "KeyQ") poder("q"); if (e.code === "KeyE") poder("e"); if (e.code === "KeyR") poder("r"); if (e.code === "KeyC") poder("c"); if ((e.code === "KeyF" || e.code === "Enter") && cerca) { e.preventDefault(); hablar(cerca); } if (e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); pausa(); }
});
addEventListener("keyup", e => { tecla[e.code] = false; }); addEventListener("blur", soltar);
let idJoy = null, jx = 0, jy = 0; const cv = $("#cv");
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("pointerdown", e => { audio(); if (modo !== "juego") return; if (e.pointerType === "mouse") { if (e.button === 2) destino = alPiso(e); else if (e.button === 0) { mouse = { on: true, p: alPiso(e) }; atacar(mouse.p); } } else if (idJoy === null) { idJoy = e.pointerId; jx = e.clientX; jy = e.clientY; const j = $("#joy"); j.hidden = false; j.style.left = jx + "px"; j.style.top = jy + "px"; j.firstElementChild.style.transform = ""; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } });
cv.addEventListener("pointermove", e => { if (e.pointerId === idJoy) { let dx = e.clientX - jx, dy = e.clientY - jy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } palanca.x = l < 7 ? 0 : dx / m; palanca.z = l < 7 ? 0 : dy / m; $("#joy").firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; } else if (e.pointerType === "mouse" && modo === "juego") { if (mouse?.on) mouse.p = alPiso(e); if (e.buttons & 2) destino = alPiso(e); } });
const finJoy = e => { if (e.pointerId === idJoy) { idJoy = null; palanca.x = palanca.z = 0; $("#joy").hidden = true; } if (e.pointerType === "mouse" && mouse) mouse.on = false; };
cv.addEventListener("pointerup", finJoy); cv.addEventListener("pointercancel", finJoy);
const boton = (id, f) => $(id).addEventListener("pointerdown", e => { e.preventDefault(); audio(); f(); });
boton("#bq", () => poder("q")); boton("#be", () => poder("e")); boton("#br", () => poder("r")); boton("#mate", () => poder("c")); boton("#besq", rodar); boton("#batq", () => { tecla.atacar = true; }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("#batq").addEventListener(ev, () => { tecla.atacar = false; });
$("#hablar").addEventListener("click", () => cerca && modo === "juego" && hablar(cerca)); $("#bpausa").onclick = () => { audio(); pausa(); };
addEventListener("resize", medir); document.addEventListener("visibilitychange", () => { if (document.hidden && ac) ac.suspend(); else if (ac) ac.resume(); });

// ---------- Portada
function portada() { modo = "portada"; document.body.classList.remove("jugando"); $("#aviso").classList.remove("va"); salirJefe(); ver("portada"); const g = leer(); $("#seguir").hidden = !(g && g.heroe); $("#jugar").textContent = g && g.heroe ? "Empezar de nuevo" : "Jugar"; $("#jugar").className = g && g.heroe ? "chico" : "oro"; }
let elegido = "vera", desde = 3;
function elegirHeroe(k) { elegido = k; for (const b of document.querySelectorAll("[data-h]")) b.setAttribute("aria-pressed", b.dataset.h === k); const H = HEROES[k]; $("#hret").dataset.r = "h:" + k; ponerRetrato($("#hret")); $("#hinfo").innerHTML = `<p class="rol">${H.rol}</p><h2>${H.nombre}</h2><p>${H.dice}</p><dl><dt>${H.q[0]}</dt><dd>${H.q[1]}</dd><dt>${H.e[0]}</dt><dd>${H.e[1]}</dd><dt>Asamblea</dt><dd>La gente que conociste viene a ayudarte</dd></dl>`; }
$("#jugar").onclick = () => { audio(); modo = "elegir"; ver("elegir"); elegirHeroe(elegido); }; $("#seguir").onclick = () => { audio(); G = { ...nuevo(), ...leer() }; efectos(); empezar(G.x); };
$("#guia").onclick = () => { if (!G.heroe) { const g = leer(); G = { ...nuevo(), ...(g || {}) }; G.heroe ||= "vera"; } recorrido(); };
document.querySelectorAll("[data-h]").forEach(b => b.onclick = () => elegirHeroe(b.dataset.h)); document.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { desde = +b.dataset.e; document.querySelectorAll("[data-e]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
$("#epaseo").onclick = e => { const b = e.currentTarget; b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); };
$("#salir").onclick = () => { audio(); G = nuevo(); G.heroe = elegido; G.paseo = $("#epaseo").getAttribute("aria-pressed") === "true"; efectos(); empezar(desde); aviso(matchMedia("(pointer:coarse)").matches ? "Movete con el pulgar izquierdo. Buscá a quien tenga un signo de admiración." : "Movete con <b>W A S D</b>. Buscá a quien tenga un signo de admiración y hablale con <b>F</b>.", 9); };
$("#volver").onclick = portada; $("#fseguir").onclick = () => { ver(""); modo = "juego"; document.body.classList.add("jugando"); }; $("#fbit").onclick = () => bitacora("fin"); $("#finicio").onclick = portada;
function afiche() { // los cinco comparten una misma camisa que se derrite
  const c = $("#afiche"), W = 292, H = 112; c.width = W; c.height = H; const g = c.getContext("2d"), a = lienzo(W, H), q = a.getContext("2d"), rn = semilla(31);
  for (let x = 14; x < W - 14; x += 1) { const u = (x - W / 2) / (W / 2 - 14), top = 74 + u * u * 16; q.fillStyle = "#ebe6f5"; q.fillRect(x, top, 1, 96 - top); }
  for (let x = 12; x < W - 20;) { const w = 5 + Math.floor(rn() * 8), l = 2 + rn() * 15; q.fillStyle = "#ebe6f5"; q.fillRect(x, 90, w, l); q.fillRect(x - 1, 88 + l, w + 2, 4); q.fillStyle = "#c5b9de"; q.fillRect(x + w - 2, 90, 2, l); x += w + 1 + Math.floor(rn() * 6); }
  contorno(a); g.drawImage(a, 0, 0); JEFES.map((j, i) => [i, [8, 60, 112, 162, 212][i], [20, 8, 13, 5, 16][i]]).sort((m, n) => n[2] - m[2]).forEach(([i, x, y]) => { const r = retrato(JEFES[i].look, i + 1); g.drawImage(r, 0, 0, RW, 78, x, y, RW, 78); });
}
async function arrancar(prev) {
  const barra = p => new Promise(r => { $("#carga i").style.width = p + "%"; setTimeout(r, 20); });
  try {
    await Promise.all([document.fonts.load("400 48px Pixelify"), document.fonts.load("400 16px Legible")]).catch(() => { }); tituloDerretido($("#titulo"), ["La nube", "toca tierra"], 212); await barra(20); motor(cv); medir(); await barra(40); construir(); await barra(75); poblar(); polvo(); afiche(); await barra(95);
    iluminar(147); efectos(); const g = prev?.G || leer(); if (g) G = { ...nuevo(), ...g }; efectos(); portada(); if (prev?.modo === "juego" && G.heroe) empezar(G.x); requestAnimationFrame(vuelta); $("#carga").hidden = true;
  } catch (e) { console.error(e); $("#carga p").textContent = "Este dispositivo no pudo abrir la escena 3D. Probá con otro navegador o activá la aceleración gráfica."; }
}
window.claude?.hot?.snapshot?.(() => ({ G: { ...G, x: yo ? yo.x : G.x }, modo: modo === "portada" ? "portada" : "juego" }));
if (window.claude?.hot?.ready) window.claude.hot.ready(arrancar); else arrancar(window.claude?.hot?.data ?? {});
