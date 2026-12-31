import * as THREE from 'three';
import { crearMundo, via, punto, trazo, suelo, sueloLejos, vuelta, dist, LARGO, ALTO, LAZO, TUNEL, ANCHO } from './mundo.js';
import { crearVehiculo } from './vehiculos.js';
import { crearLuces } from './luces.js';
import { crearVueltas, avance } from './vueltas.js';
import { VEHICULOS } from './garaje.js';
import * as records from './records.js';
import { abreCompartir } from './compartir.js';
import { crearStream } from './stream/stream.js';
import { crearFisica, estadoFisico } from './fisica.js';
import { NIVELES, indice, estima, crearVigia } from './calidad.js';
import { crearEfectos } from './efectos.js';
import { crearGarajePanel } from './garaje-panel.js';
import { crearHumo } from './humo.js';
import { crearCaida } from './caida.js';
import { TRAMOS, LAMPARAS, RESALTOS } from '../tramos/index.js';
import { crearShow, botonVisible } from './anonuevo.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const tactil = matchMedia('(pointer:coarse)').matches, movil = tactil || innerWidth < 700;
document.body.classList.toggle('tactil', tactil); if (tactil) $('ayuda').textContent = 'Flechas a la izquierda para girar; gas, freno, nitro y freno de mano a la derecha. Arrastra para mirar alrededor.';
let ren; try { ren = new THREE.WebGLRenderer({ canvas: $('vista'), antialias: true, stencil: false, powerPreference: 'high-performance' }); } catch (e) { $('inicio').querySelector('.intro').textContent = 'Este navegador no pudo abrir los gráficos 3D. Prueba con Chrome, Edge o Safari actualizado.'; throw e; }
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .12, 9000), mundo = crearMundo(esc, movil); mundo.horizonte.prepara(ren);
const efectos = crearEfectos(ren);
const almacen = { lee(k) { try { return localStorage.getItem(k); } catch { return null; } }, pon(k, v) { try { localStorage.setItem(k, v); } catch { } } };
const hechos = new Map();
let vehId = almacen.lee('boqueron-vehiculo') || VEHICULOS[0].id;
if (!VEHICULOS.some(v => v.id === vehId)) vehId = VEHICULOS[0].id;
function creaVehiculo(id) {
  const f = VEHICULOS.find(v => v.id === id) || VEHICULOS[0];
  const ligera = !!NIVELES[nivel].ligera, k = f.id + (ligera ? '|ligera' : ''); if (!hechos.has(k)) hechos.set(k, f.crear({ ligera })); return hechos.get(k);
}
// ---- calidad gráfica: la que elija el jugador, o automática según el equipo y los FPS medidos
const almacenCal = new URLSearchParams(location.search).get('calidad') || almacen.lee('boqueron-calidad'), vigia = crearVigia(estima(ren, movil), movil ? 2 : 3);
let autoCal = true, nivel = indice(almacenCal) < 0 ? vigia.nivel : indice(almacenCal), veh = creaVehiculo(vehId); esc.add(veh.raiz);
const talla = () => { const pr = Math.max(.6, Math.min(devicePixelRatio * (NIVELES[nivel].pr < 1 ? NIVELES[nivel].pr : 1), NIVELES[nivel].pr)); ren.setPixelRatio(pr); ren.setSize(innerWidth, innerHeight, false); efectos.talla(innerWidth * pr, innerHeight * pr); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', talla);

// ---- tráfico, todo en el sentido de subida
const COL = [0xe9e6dc, 0x27598c, 0x8c1f1a, 0x4a4d50, 0x2b6e52, 0xb9bcbe, 0x1c1e20, 0xb5a27c], MUL = [0xb3271e, 0x1f4f86, 0xd9a521, 0xe9e6dc], BUS = [0x1d7a4a, 0xc8321f, 0x1f5fa8];
const CLASE = ['mula', 'sedan', 'bus', 'hatch', 'camioneta', 'mula', 'platon', 'buseta', 'taxi', 'sedan', 'mula', 'hatch'];
const TR = Array.from({ length: 24 }, (_, i) => { const c = CLASE[i % 12], t = c === 'mula' ? 'mula' : c.startsWith('bus') ? 'bus' : 'carro', v = crearVehiculo(c, t === 'mula' ? MUL[i % 4] : t === 'bus' ? BUS[i % 3] : COL[(i * 3 + (i / 12 | 0)) % 8], i); esc.add(v.g); return { ...v, t }; });
const ponTrafico = () => TR.forEach((v, i) => { v.s = vuelta(300 + i * (LARGO - 420) / TR.length + (i % 3) * 30); v.carril = v.t === 'carro' ? (i % 2 ? 1.9 : -1.9) : -1.9; v.d = v.carril; v.ang = 0; v.esp = 0; v.rozo = 0; v.v0 = v.v = v.t === 'mula' ? 7.5 + i % 3 * .6 : v.t === 'bus' ? 10.5 : 12.5 + i % 4; v.golpe = 0; });
const fisica = crearFisica({ via, dist, vuelta, ANCHO });

// ---- hora del día: la del dispositivo, o la que elija el jugador
const lamparas = []; for (const l of LAMPARAS) for (let s = l.desde; s <= l.hasta; s += l.cada) { const p = punto(s, l.lado * 6.3, 0); lamparas.push({ x: p.x, y: p.y, z: p.z, r: via(s).r, lado: l.lado }); }
const luces = crearLuces({ escena: esc, ren, mundo, moto: veh, trafico: TR, lamparas, movil });
let horaFija = null; const horaReal = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
const fmtHora = h => { const m = Math.floor(h * 60 + 1e-6) % 1440, H = m / 60 | 0; return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
function ponHora() { const h = horaFija ?? horaReal(); luces.pon(h); $('hTxt').textContent = fmtHora(h); $('hSub').textContent = horaFija === null ? 'Hora real' : 'Hora elegida'; if (horaFija === null) $('hRan').value = Math.round(h * 60); $('hRan').setAttribute('aria-valuetext', fmtHora(h)); }
$('reloj').addEventListener('click', e => { const p = $('hPan'); p.hidden = !p.hidden; $('reloj').setAttribute('aria-expanded', !p.hidden); e.currentTarget.blur(); });
$('hRan').addEventListener('input', e => { horaFija = e.target.value / 60; ponHora(); });
for (const b of document.querySelectorAll('[data-h]')) b.addEventListener('click', () => { horaFija = b.dataset.h === '' ? null : +b.dataset.h; ponHora(); $('hRan').value = Math.round((horaFija ?? horaReal()) * 60); b.blur(); });
ponHora(); setInterval(() => { if (horaFija === null) ponHora(); }, 10000);

// ---- estado
const PORTADA = 1800; // aquí la ciudad queda detrás del vehículo
const E = { modo: 'inicio', s: PORTADA, d: -1.8, v: 0, a: 0, giro: 0, inc: 0, t: 0, golpes: 0, cam: 0, sac: 0, vu: 0, parcial: 0, ultima: 0, valida: false, fre: false, vmax: 0, pausa: false, ...estadoFisico() };
let stream = null;
// ---- show de año nuevo: botón "Viaja al fin del año" y medianoche del 31 de dic. y del 1, 2 y 3 de enero
const show = crearShow({
  esc, punto, suelo: sueloLejos, movil, pr: () => ren.getPixelRatio(),
  alEmpezar() {
    const g = { horaFija, s: E.s, d: E.d, a: E.a, v: E.v, cam: E.cam };
    if (E.pausa) reanudar();
    for (const k in T) T[k] = false;
    $('hPan').hidden = true; $('reloj').setAttribute('aria-expanded', 'false');
    for (const id of ['dAjustes', 'dCompartir', 'dBorrar']) { const d = $(id); if (d?.open) d.close(); }
    horaFija = 23 + 59.5 / 60; ponHora();
    if (E.modo !== 'stream') { E.s = show.mirador.s - 3; E.d = show.mirador.lado * 3.1; E.a = 0; E.v = 0; }
    volumenMotor(); return g;
  },
  alTerminar(g) {
    if (g) { horaFija = g.horaFija; ponHora(); if (E.modo !== 'stream') { E.s = g.s; E.d = g.d; E.a = g.a; E.v = g.v; } }
    E.corte = true; acum = 0; ant = performance.now(); volumenMotor(); if (son?.on) motor(gasUI);
    if (E.pausa || E.modo === 'inicio') dibuja(0);
  },
});
const viajaFin = () => { show.sonido = true; show.iniciar(); };
for (const id of ['bFin', 'bFinPanel']) $(id)?.addEventListener('click', e => { viajaFin(); e.currentTarget.blur(); });
const pinBotonFin = () => { for (const id of ['bFin', 'bFinPanel']) { const b = $(id); if (b) b.hidden = !botonVisible(); } }; pinBotonFin();
setInterval(() => { pinBotonFin(); show.vigila(() => { show.sonido = !!son?.on || E.modo === 'inicio'; return true; }); }, 500);
const correrChk = $('correr');
correrChk.checked = almacen.lee('boqueron-sombra') !== '0';
let rec = null, recVuelta = null, refSombra = null, refVuelta = null, muestras = null, idxMuestra = 0, fantasma = null;
const memoria = new Map(), estSombra = { v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false };
// El reloj muestra décimas; los resultados y récords, centésimas. Todo en milisegundos.
const fmt = ms => { const ds = Math.floor(ms / 100), m = Math.floor(ds / 600), s = Math.floor(ds / 10) % 60; return `${m}:${String(s).padStart(2, '0')}.${ds % 10}`; };
const fmtRes = ms => { const cs = Math.round(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100; return `${m}:${String(s).padStart(2, '0')},${String(c).padStart(2, '0')}`; };
const mayus = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const pinMejor = () => $('mejor').textContent = [E.modo === 'juego' && E.valida ? `Vuelta ${E.vu}` : '', E.parcial ? `Mitad ${fmtRes(E.parcial)}` : '', E.ultima ? `Última ${fmtRes(E.ultima)}` : '', rec ? `Mejor ${fmtRes(rec.t)}${rec.vuelta ? ` (vuelta ${rec.vuelta})` : ''}` : ''].filter(Boolean).join(', ');
$('tramo').innerHTML = TRAMOS.map(t => `<option value="${t.id}">${t.nombre}</option>`).join('');
$('vehiculo').innerHTML = VEHICULOS.map(v => `<option value="${v.id}">${v.nombre}</option>`).join('');
$('vehiculo').value = vehId;
const muestraVeh = crearGarajePanel({ vehiculos: VEHICULOS, actual: () => veh, almacen }); muestraVeh();
const tramo = () => TRAMOS.find(t => t.id === $('tramo').value) || TRAMOS[0];
const claveMemoria = () => vehId + '|' + tramo().id;
function pintaRecord() {
  $('recuerdo').textContent = rec ? `Tu mejor vuelta aquí: ${fmtRes(rec.t)}` : 'Aún no tienes vuelta aquí';
  $('recuerdoVuelta').textContent = rec ? mayus(records.textoVuelta(rec.vuelta)) : '';
  $('bCompartir').hidden = !rec;
  $('bBorrar').hidden = !rec;
}
function cargaRecord() {
  const guardado = records.lee(vehId, tramo().id), sesion = memoria.get(claveMemoria());
  rec = guardado && sesion ? (sesion.t < guardado.t ? sesion : guardado) : (guardado || sesion || null);
  refSombra = rec && rec.sombra ? records.decodificaSombra(rec.sombra) : null;
  if (refSombra && refSombra.length < 2) refSombra = null;
  recVuelta = rec; refVuelta = null;
  pintaRecord(); pinMejor();
}
function ocultaSombra() { if (fantasma) { fantasma.raiz.visible = false; } $('delta').textContent = ''; }
let vu = crearVueltas(tramo().s, LARGO); mundo.ponMeta(vu.meta); cargaRecord();
correrChk.addEventListener('change', () => {
  almacen.pon('boqueron-sombra', correrChk.checked ? '1' : '0');
  if (!correrChk.checked) ocultaSombra();
});
function reinicia(auto) {
  const s0 = tramo().s; vu = crearVueltas(s0, LARGO); mundo.ponMeta(vu.meta);
  Object.assign(E, { modo: auto ? 'auto' : 'juego', s: s0, d: -1.8, v: auto ? 14 : 0, a: 0, giro: 0, inc: 0, t: 0, golpes: 0, sac: 0, vu: 0, valida: false, parcial: 0, ultima: 0, corte: true, visto: {}, cam: E.cam === 3 ? 0 : E.cam, fre: false, vmax: 0, pausa: false, ...estadoFisico() }); caida.termina(); humo.limpia();
  limpiaAvisos(); muestras = null; idxMuestra = 0; recVuelta = null; refVuelta = null; ocultaSombra(); ocultaCompHud();
  V.yaw = V.pit = 0; V.zoom = 1; $('tF').textContent = 'Freno'; $('tG').textContent = 'Gas'; ponTrafico(); for (const v of TR) if (Math.abs(dist(v.s, s0)) < 45) v.s = vuelta(v.s + 90); $('inicio').hidden = true; $('hud').hidden = false; document.body.classList.add('jugando'); cargaRecord(); if (!auto) avisa(tramo().nombre); if (!tactil) avisa('Esc para pausar', 1200);
}
function cambiaTramo() {
  if (E.modo === 'stream') return;
  const t = tramo();
  if (E.modo !== 'inicio') reinicia(E.modo === 'auto');
  else { vu = crearVueltas(t.s, LARGO); mundo.ponMeta(vu.meta); muestras = null; recVuelta = null; refVuelta = null; ocultaSombra(); cargaRecord(); }
}
function cambiaVehiculo(id) {
  if (E.modo === 'stream') return;
  if (id === vehId && VEHICULOS.some(v => v.id === id)) return;
  const f = VEHICULOS.find(v => v.id === id) || VEHICULOS[0];
  vehId = f.id; almacen.pon('boqueron-vehiculo', vehId);
  caida.termina(); if (veh.raiz.parent) veh.raiz.parent.remove(veh.raiz);
  if (fantasma) { esc.remove(fantasma.raiz); fantasma = null; }
  veh = creaVehiculo(vehId); esc.add(veh.raiz); luces.monta(veh); muestraVeh();
  muestras = null; recVuelta = null; refVuelta = null; ocultaSombra();
  if (E.modo !== 'inicio') reinicia(E.modo === 'auto');
  else { vu = crearVueltas(tramo().s, LARGO); mundo.ponMeta(vu.meta); cargaRecord(); }
}
const avisos = []; let tAviso = 0, avisoActivo = false;
const ctxMedir = document.createElement('canvas').getContext('2d');
function avisoRecord(ms, vuelta) {
  const base = '¡Tu mejor vuelta! ' + fmtRes(ms);
  const extra = vuelta ? ` en la vuelta ${vuelta}` : '';
  if (!extra) { avisa(base); return; }
  const cs = getComputedStyle($('aviso'));
  ctxMedir.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const cabe = ctxMedir.measureText(base + extra).width <= innerWidth - 32; // cabe en una línea
  avisa(base + (cabe ? extra : ''));
}
function muestraAviso() {
  if (!avisos.length) { avisoActivo = false; $('aviso').style.opacity = 0; return; }
  const [t, dur] = avisos.shift();
  avisoActivo = true; $('aviso').textContent = t; $('aviso').style.opacity = 1;
  clearTimeout(tAviso);
  tAviso = setTimeout(() => {
    $('aviso').style.opacity = 0;
    tAviso = setTimeout(() => { avisoActivo = false; muestraAviso(); }, 260);
  }, dur);
}
function avisa(t, dur = 1400) {
  if (avisos.length && avisos[avisos.length - 1][0] === t) return;
  avisos.push([t, dur]);
  if (!avisoActivo) { clearTimeout(tAviso); muestraAviso(); }
}
function limpiaAvisos() { avisos.length = 0; clearTimeout(tAviso); avisoActivo = false; $('aviso').style.opacity = 0; }

// ---- controles
const T = {}; const M = { ArrowLeft: 'i', a: 'i', ArrowRight: 'd', d: 'd', ArrowUp: 'g', w: 'g', ArrowDown: 'f', s: 'f', ' ': 'm', q: 'baja', e: 'sube', Shift: 'r', n: 'r' };
const tecla = (e, on) => { const k = M[e.key] || M[e.key.toLowerCase()]; if (k) { T[k] = on; if (E.modo !== 'inicio') e.preventDefault(); } };
addEventListener('keyup', e => tecla(e, false)); addEventListener('blur', () => { for (const k in T) T[k] = false; });
addEventListener('keydown', e => {
  if ($('dCompartir')?.open || $('dBorrar')?.open || $('dStream')?.open || $('dStreamMenu')?.open || $('dAjustes')?.open) return; // esos diálogos manejan sus propias teclas
  if (e.key === 'Escape') {
    if ($('dPausa').open) { e.preventDefault(); reanudar(); return; }
    if (!$('hPan').hidden) { e.preventDefault(); $('hPan').hidden = true; $('reloj').setAttribute('aria-expanded', 'false'); $('reloj').focus(); return; }
    if ((E.modo === 'juego' || E.modo === 'auto') && !E.pausa) { e.preventDefault(); pausar(); return; }
    return;
  }
  if (E.pausa) return;
  if (e.ctrlKey || e.metaKey || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (E.modo === 'stream') { if (!e.repeat && e.key.toLowerCase() === 'h') limpio(); return; }
  tecla(e, true);
  if (e.repeat || E.modo === 'inicio') return;
  const k = e.key.toLowerCase(); if (k === 'c') camara(); if (k === 'h') limpio(); if (k === 'r') reinicia();
});
for (const [id, k] of [['tI', 'i'], ['tD', 'd'], ['tG', 'g'], ['tF', 'f'], ['tN', 'r'], ['tM', 'm']]) { const b = $(id); if (!b) continue; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); T[k] = true; }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(x, () => T[k] = false); }
const CAMS = ['Persecución', 'Casco', 'Dron', 'Libre'], nomCam = i => i === 1 && veh.medio.ancho > .5 ? 'Cabina' : CAMS[i];
const camara = () => { if (E.modo === 'stream') return; E.cam = (E.cam + 1) % 4; E.corte = true; V.yaw = V.pit = 0; V.zoom = 1; if (E.cam === 3) entraLibre(); $('tF').textContent = E.cam === 3 ? 'Atrás' : 'Freno'; $('tG').textContent = E.cam === 3 ? 'Avanza' : 'Gas'; avisa(nomCam(E.cam)); }; const limpio = () => { const l = document.body.classList.toggle('limpio'); if (l) avisa('Toca la pantalla para volver'); };
// ---- mirar alrededor: mantener presionado y arrastrar. En la cámara Libre además se vuela y el juego queda en pausa.
const V = { baseC: new THREE.Vector3(), yaw: 0, pit: 0, zoom: 1, id: null, x: 0, y: 0, mov: 0, t: 0, base: new THREE.Vector3(), hay: false, pos: new THREE.Vector3(), ry: 0, rp: 0 }, vista = $('vista');
function entraLibre() { V.pos.copy(cam.position); const d = cam.getWorldDirection(new THREE.Vector3()); V.ry = Math.atan2(-d.x, -d.z); V.rp = Math.asin(clamp(d.y, -1, 1)); }
vista.addEventListener('pointerdown', e => { if (V.id !== null) return; V.id = e.pointerId; V.x = e.clientX; V.y = e.clientY; V.mov = 0; try { vista.setPointerCapture(e.pointerId); } catch { } vista.style.cursor = 'grabbing'; });
vista.addEventListener('pointermove', e => { if (e.pointerId !== V.id || E.modo === 'inicio' || E.modo === 'stream') return; const dx = e.clientX - V.x, dy = e.clientY - V.y; V.x = e.clientX; V.y = e.clientY; V.mov += Math.abs(dx) + Math.abs(dy); const k = 3.4 / Math.max(500, innerHeight) * V.zoom; if (E.cam === 3) { V.ry += dx * k; V.rp = clamp(V.rp + dy * k, -1.5, 1.5); } else { V.yaw -= dx * k * 1.3; V.pit = clamp(V.pit - dy * k, -1.35, 1.35); } });
for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) vista.addEventListener(x, e => { if (e.pointerId !== V.id) return; V.id = null; V.t = 0; vista.style.cursor = 'grab'; if (x === 'pointerup' && V.mov < 7) { document.body.classList.remove('limpio'); if (E.modo !== 'inicio') $('hPan').hidden = true; } });
vista.addEventListener('wheel', e => { if (E.modo === 'inicio' || E.modo === 'stream') return; e.preventDefault(); V.zoom = clamp(V.zoom * Math.exp(e.deltaY * .0012), .25, 1.35); }, { passive: false });
vista.addEventListener('dblclick', () => { V.yaw = V.pit = 0; V.zoom = 1; });
const eY = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
function vuela(dt) { // Libre: flechas o WASD, Q baja, E sube, Shift acelera
  const vel = (T.r ? 45 : 11) * dt, cp = Math.cos(V.rp); v1.set(-Math.sin(V.ry) * cp, Math.sin(V.rp), -Math.cos(V.ry) * cp); v2.set(Math.cos(V.ry), 0, -Math.sin(V.ry));
  V.pos.addScaledVector(v1, ((T.g ? 1 : 0) - (T.f ? 1 : 0)) * vel).addScaledVector(v2, ((T.d ? 1 : 0) - (T.i ? 1 : 0)) * vel); V.pos.y += ((T.sube ? 1 : 0) - (T.baja ? 1 : 0)) * vel; V.pos.y = Math.max(V.pos.y, suelo(V.pos.x, V.pos.z) + .5); cam.position.copy(V.pos); pC.copy(V.pos).add(v1);
}
function mira360(casco, dt) { // gira la cámara normal alrededor de la moto (o la cabeza, en casco)
  if (V.id === null) { V.t += dt; if (V.t > .5 && E.v > 2) { V.yaw = Math.atan2(Math.sin(V.yaw), Math.cos(V.yaw)); V.yaw = sua(V.yaw, 0, 3, dt); V.pit = sua(V.pit, 0, 3, dt); } }
  if (Math.abs(V.yaw) + Math.abs(V.pit) < .002) return; const ce = casco ? cam.position : v3.copy(veh.raiz.position).setY(veh.raiz.position.y + 1.15); v1.copy(casco ? pC : cam.position).sub(ce); const l = v1.length(), az = Math.atan2(v1.x, v1.z) + V.yaw * (casco ? 1 : 1), el = clamp(Math.asin(clamp(v1.y / l, -1, 1)) + (casco ? V.pit : -V.pit), casco ? -1.45 : -.12, 1.45);
  v1.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(l); if (casco) pC.copy(cam.position).add(v1); else { cam.position.copy(ce).add(v1); if (E.cam === 0 && V.pit) pC.lerp(ce, Math.min(1, (Math.abs(V.yaw) + Math.abs(V.pit)) * 1.5)); else pC.lerp(ce, Math.min(1, Math.abs(V.yaw) * 1.5)); }
}
const suelta = e => e.currentTarget.blur(); for (const [id, f] of [['btnIr', () => { sonido(true); reinicia(); }], ['btnVer', () => reinicia(true)], ['bCam', camara], ['bLim', limpio], ['bRei', () => { if (E.modo !== 'stream') reinicia(); }], ['bTra', () => { if (E.modo === 'stream') return; const n = $('tramo'); n.selectedIndex = (n.selectedIndex + 1) % TRAMOS.length; cambiaTramo(); }], ['rend', () => { largo = !largo; pinRend(); }], ['bSon', () => sonido(!son?.on)]]) $(id).addEventListener('click', e => { f(); suelta(e); });

// ---- pausa: congela física, tráfico, reloj, grabación y sombra; calla el motor
let tCompHud = 0;
function ocultaCompHud() { const b = $('bHudComp'); if (b) b.hidden = true; clearTimeout(tCompHud); }
function muestraCompHud() {
  const b = $('bHudComp'); if (!b) return;
  b.hidden = false; clearTimeout(tCompHud);
  tCompHud = setTimeout(() => { b.hidden = true; }, 7000);
}
function datosCompartir() {
  const f = VEHICULOS.find(v => v.id === vehId) || VEHICULOS[0];
  return { vehId, vehNombre: f.nombre, tramoId: tramo().id, tramoNombre: tramo().nombre, rec, trazo, largo: LARGO, meta: vu.meta };
}
function compartirActual(opciones) { return abreCompartir(datosCompartir(), opciones); }
function llenaPausa() {
  $('pVeh').textContent = veh.nombre || (VEHICULOS.find(v => v.id === vehId) || VEHICULOS[0]).nombre;
  $('pIni').textContent = tramo().nombre;
  $('pTiempo').textContent = E.valida ? fmt(E.t) : '0:00.0';
  $('pMejor').textContent = rec ? fmtRes(rec.t) : 'Sin récord';
  $('pMejorVuelta').textContent = rec ? mayus(records.textoVuelta(rec.vuelta)) : '';
  $('pSon').textContent = son?.on ? 'Silenciar' : 'Sonido';
  $('pComp').disabled = !rec;
  $('pBorrar').hidden = !rec;
  $('pCompNota').hidden = !!rec;
  $('pCompNota').textContent = rec ? '' : 'Aún no tienes un récord que compartir.';
}
function pausar(mostrarMenu = true) {
  if (E.modo === 'inicio' || E.modo === 'stream' || E.pausa || show.activo) return;
  E.pausa = true;
  for (const k in T) T[k] = false;
  V.id = null; vista.style.cursor = 'grab';
  $('hPan').hidden = true; $('reloj').setAttribute('aria-expanded', 'false');
  volumenMotor();
  if (mostrarMenu) {
    llenaPausa();
    const d = $('dPausa'); if (!d.open) d.showModal();
    $('pSeguir').focus();
  }
}
function reanudar() {
  if (!E.pausa) return;
  E.pausa = false;
  const d = $('dPausa'); if (d.open) d.close();
  for (const k in T) T[k] = false;
  acum = 0; ant = performance.now();
  volumenMotor(); if (son?.on) motor(gasUI);
}
function salirPortada() {
  if (E.modo === 'stream' && stream) stream.detener();
  E.pausa = false;
  const d = $('dPausa'); if (d.open) d.close();
  if (son) sonido(false); else $('bSon').textContent = 'Sonido';
  for (const k in T) T[k] = false;
  limpiaAvisos(); ocultaCompHud();
  muestras = null; idxMuestra = 0; recVuelta = null; refVuelta = null; ocultaSombra();
  vu = crearVueltas(tramo().s, LARGO); mundo.ponMeta(vu.meta);
  Object.assign(E, { modo: 'inicio', s: PORTADA, d: -1.8, v: 0, a: 0, giro: 0, inc: 0, t: 0, golpes: 0, sac: 0, vu: 0, valida: false, parcial: 0, ultima: 0, visto: {}, fre: false, vmax: 0, corte: true, ...estadoFisico() }); caida.termina();
  V.hay = false; V.yaw = V.pit = 0; V.zoom = 1;
  $('inicio').hidden = false; $('hud').hidden = true; document.body.classList.remove('jugando', 'limpio', 'modoStream');
  cargaRecord();
  $('btnIr').focus();
}
$('bMenu').addEventListener('click', e => { pausar(); suelta(e); });
$('pSeguir').addEventListener('click', () => reanudar());
$('pRei').addEventListener('click', e => {
  const auto = E.modo === 'auto'; const b = e.currentTarget;
  reanudar(); reinicia(auto); b.blur();
});
$('pCam').addEventListener('click', () => { camara(); if (E.pausa) dibuja(0); });
$('pSon').addEventListener('click', () => { sonido(!son?.on); llenaPausa(); });
$('pSalir').addEventListener('click', () => salirPortada());
$('pComp').addEventListener('click', () => {
  if (!rec) return;
  compartirActual({ alCerrar: () => { if ($('dPausa').open) $('pComp').focus(); } });
});
$('bCompartir').addEventListener('click', e => { compartirActual(); suelta(e); });
$('bHudComp').addEventListener('click', () => {
  if (!rec) return;
  ocultaCompHud();
  const yaPausa = E.pausa;
  if (!yaPausa) pausar(false);
  compartirActual({ alCerrar: () => { if (!yaPausa) reanudar(); } });
});
// ---- borrar la mejor vuelta de la combinación activa (vehículo + inicio)
let origenBorrar = null;
function textoBorrar() {
  if (!rec) return '';
  const f = VEHICULOS.find(v => v.id === vehId) || VEHICULOS[0];
  const vuelta = records.textoVuelta(rec.vuelta);
  const cierre = rec.sombra
    ? 'También se borra su sombra y no se puede deshacer.'
    : 'No se puede deshacer.';
  return `${fmtRes(rec.t)} con ${f.nombre} desde ${tramo().nombre}${vuelta ? `, ${vuelta}` : ''}. ${cierre}`;
}
function abreBorrar(origen) {
  if (!rec) return;
  origenBorrar = origen;
  $('borrarTexto').textContent = textoBorrar();
  $('borrarError').textContent = ''; $('borrarError').hidden = true;
  $('bConfirmar').disabled = false;
  const d = $('dBorrar');
  if (!d.open) d.showModal();
  $('bCancelar').focus();
}
function cierraBorrar(borrado) {
  const origen = origenBorrar; origenBorrar = null;
  const d = $('dBorrar'); if (d.open) d.close();
  if (origen === 'pausa') {
    llenaPausa();
    if ($('dPausa').open) (borrado || $('pBorrar').hidden ? $('pSeguir') : $('pBorrar')).focus();
  } else if (borrado || $('bBorrar').hidden) $('btnIr').focus();
  else $('bBorrar').focus();
}
function borraRecord() {
  if (!rec) { cierraBorrar(false); return; }
  const habia = !!records.lee(vehId, tramo().id);
  if (habia && !records.borra(vehId, tramo().id)) {
    // El navegador no dejó borrar: se dice en el diálogo y no se toca el récord.
    $('borrarError').textContent = 'No se pudo borrar: el almacenamiento del navegador falló. Tu vuelta sigue guardada.';
    $('borrarError').hidden = false;
    return;
  }
  memoria.delete(claveMemoria());
  rec = null; recVuelta = null; refSombra = null; refVuelta = null;
  ocultaSombra(); ocultaCompHud(); pintaRecord(); pinMejor();
  cierraBorrar(true);
}
$('bBorrar').addEventListener('click', e => { if (rec) abreBorrar('portada'); suelta(e); });
$('pBorrar').addEventListener('click', () => { if (rec) abreBorrar('pausa'); });
$('bCancelar').addEventListener('click', () => cierraBorrar(false));
$('bConfirmar').addEventListener('click', borraRecord);
$('dBorrar').addEventListener('cancel', e => { e.preventDefault(); cierraBorrar(false); });
$('dBorrar').addEventListener('click', e => { if (e.target === $('dBorrar')) cierraBorrar(false); });
$('dPausa').addEventListener('cancel', e => { e.preventDefault(); reanudar(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (E.modo === 'juego' || E.modo === 'auto') && !E.pausa) pausar();
});
$('tramo').addEventListener('change', e => { cambiaTramo(); e.target.blur(); });
$('vehiculo').addEventListener('change', e => { cambiaVehiculo(e.target.value); e.target.blur(); });

// ---- sonido sintetizado: una tabla de motor por vehículo
const MOTORES = {
  xpulse: { // monocilíndrico
    ondas: [['sawtooth', 1, .6], ['square', .5, .5], ['sawtooth', 1.5, .18]], hz: rpm => 40 + rpm * 118, filtro: (rpm, gas) => 350 + rpm * 900 + (gas ? 1300 : 0), ruido: v => (v / 40) ** 2 * .35 },
  e36: { // seis cilindros en línea: armónicos más ricos
    ondas: [['sawtooth', .5, .34], ['sawtooth', 1, .42], ['square', 1.5, .26], ['sawtooth', 2, .18], ['square', 2.5, .11], ['sawtooth', 3, .08]], hz: rpm => 34 + rpm * 150, filtro: (rpm, gas) => 260 + rpm * 1050 + (gas ? 1500 : 0), ruido: v => (v / 55) ** 2 * .45 },
  kaze: { // cuatro en línea que grita arriba
    ondas: [['sawtooth', 1, .5], ['square', 2, .2], ['sawtooth', .5, .22], ['sawtooth', 3, .13], ['triangle', 4, .12]], hz: rpm => 62 + rpm * 330, filtro: (rpm, gas) => 420 + rpm * 2300 + (gas ? 1700 : 0), ruido: v => (v / 60) ** 2 * .6 },
  kitsune: { // turbo: grave abajo y silbido con carga
    ondas: [['sawtooth', .5, .42], ['sawtooth', 1, .4], ['square', .75, .2], ['sawtooth', 2, .16], ['triangle', 9, .035], ['sawtooth', 3, .07]], hz: rpm => 36 + rpm * 172, filtro: (rpm, gas) => 280 + rpm * 1500 + (gas ? 1700 : 0), ruido: v => (v / 62) ** 2 * .5 },
};
let son; function sonido(on) {
  try {
    if (!son) { const c = new (window.AudioContext || window.webkitAudioContext)(), sal = c.createGain(), f = c.createBiquadFilter(), gm = c.createGain(); sal.gain.value = 0; sal.connect(c.destination); f.type = 'lowpass'; f.Q.value = 2; gm.gain.value = .16; f.connect(gm).connect(sal); const o = Array.from({ length: 6 }, () => { const q = c.createOscillator(), g = c.createGain(); g.gain.value = 0; q.connect(g).connect(f); q.start(); return [q, g]; });
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), D = b.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; const n = c.createBufferSource(); n.buffer = b; n.loop = true; const fv = c.createBiquadFilter(), gv = c.createGain(); fv.type = 'bandpass'; fv.frequency.value = 650; fv.Q.value = .5; gv.gain.value = 0; n.connect(fv).connect(gv).connect(sal); n.start();
      const eco = c.createDelay(.5), ge = c.createGain(), gx = c.createGain(); eco.delayTime.value = .085; ge.gain.value = .5; gx.gain.value = 0; gm.connect(gx).connect(eco).connect(ge).connect(eco); eco.connect(sal); 
      // llantas que chillan y siseo del nitro, con el mismo ruido
      const rama = (tipo, hz, Q) => { const f2 = c.createBiquadFilter(), g2 = c.createGain(); f2.type = tipo; f2.frequency.value = hz; f2.Q.value = Q; g2.gain.value = 0; n.connect(f2).connect(g2).connect(sal); return [f2, g2]; }, chilla = rama('bandpass', 1150, 9), sopla = rama('highpass', 2600, .7);
      son = { c, sal, f, o, gv, gx, chilla, sopla }; }
    son.on = on; son.c.resume(); volumenMotor(); $('bSon').textContent = on ? 'Silenciar' : 'Sonido';
  } catch { }
}
function volumenMotor() { // el motor se calla en pausa sin cambiar la preferencia de sonido
  if (son) son.sal.gain.setTargetAtTime(son.on && !E.pausa && !show.activo ? .55 * volumen : 0, son.c.currentTime, E.pausa ? .04 : .08);
}
function motor(gas) {
  if (!son?.on) return;
  const n = son.c.currentTime, perfil = MOTORES[vehId] || MOTORES.xpulse, rpm = E.rpm, hz = perfil.hz(rpm);
  for (let k = 0; k < son.o.length; k++) {
    const [q, g] = son.o[k], onda = perfil.ondas[k];
    if (onda) { if (q.type !== onda[0]) q.type = onda[0]; q.frequency.setTargetAtTime(hz * onda[1], n, .035); g.gain.setTargetAtTime(onda[2], n, .03); }
    else g.gain.setTargetAtTime(0, n, .03);
  }
  son.f.frequency.setTargetAtTime(perfil.filtro(rpm, gas), n, .05);
  son.gv.gain.setTargetAtTime(perfil.ruido(E.v), n, .1);
  const pat = E.caida > 0 ? .3 * Math.min(1, E.v / 8) : E.derT > 0 ? clamp(Math.abs(E.der) * 1.1, 0, .5) : E.fre && E.v > 12 ? .06 : 0; son.chilla[1].gain.setTargetAtTime(pat, n, .05); son.chilla[0].frequency.setTargetAtTime(980 + E.v * 9 + Math.sin(n * 31) * 60, n, .03); son.sopla[1].gain.setTargetAtTime(E.nitroOn ? .32 : 0, n, .06);
  son.gx.gain.setTargetAtTime(vuelta(E.s) > TUNEL[0] && vuelta(E.s) < TUNEL[1] ? .55 : 0, n, .06);
}

// ---- física: avanza sobre el eje (s) y se mueve de lado (d), con los datos del vehículo activo
let gasUI = false, sacude = true; const mando = { gas: false, freno: false, dir: 0, mano: false, nitro: false };
const EVENTOS = {
  muro: () => choque('¡Al muro!'), choque: v => choque(v.t === 'mula' ? '¡La mula!' : v.t === 'bus' ? '¡El bus!' : '¡Uy, cuidado!'),
  caida: () => { choque('¡Al piso!'); caida.empieza(veh, E); }, levanta: () => { caida.termina(); E.corte = true; },
  derrape: n => estilo(`Derrape ${n}`), roce: () => estilo(`¡Rozando! ×${E.combo}`), nitro: () => { golpeNitro = 1; }, derrapa: () => { }
};
const suceso = (tipo, dato) => { if (E.modo === 'juego' || tipo === 'levanta' || tipo === 'caida') EVENTOS[tipo]?.(dato); };
let golpeNitro = 0, tEst = 0; function estilo(t) { const e = $('estilo'); if (!e) return; e.textContent = t; e.classList.remove('sale'); void e.offsetWidth; e.classList.add('sale'); clearTimeout(tEst); tEst = setTimeout(() => e.classList.remove('sale'), 1500); }
/** Teclado, táctil y control: el control da dirección gradual. */
function leeMando() {
  mando.gas = !!T.g; mando.freno = !!T.f; mando.mano = !!T.m; mando.nitro = !!T.r; mando.dir = (T.i ? 1 : 0) - (T.d ? 1 : 0);
  const c = navigator.getGamepads?.().find?.(q => q?.connected && q.mapping === 'standard'); if (!c) return; const b = i => c.buttons[i]?.value > .15, x = c.axes[0] || 0;
  if (Math.abs(x) > .12) mando.dir = -Math.sign(x) * ((Math.abs(x) - .12) / .88) ** 1.4; mando.gas ||= b(7); mando.freno ||= b(6); mando.mano ||= b(1) || b(2); mando.nitro ||= b(0) || b(5);
}
function paso(dt) {
  const auto = E.modo === 'auto'; fisica.avanza(TR, dt); const m = auto ? fisica.piloto(E, TR) : mando; gasUI = m.gas;
  fisica.paso(E, m, veh, TR, dt, suceso, auto); if (veh.freno) veh.freno.material.color.setHex(E.fre ? 0xff3a22 : 0xa3160c);
  // vueltas: meta del tramo elegido, con cruce interpolado dentro del paso
  const ev = vu.paso(E.s, dt);
  E.vu = vu.vu; E.valida = vu.valida; E.t = vu.t; E.parcial = vu.parcial;
  if (ev.vuelta) {
    if (E.modo === 'juego') cierraVuelta(ev);
    E.parcial = 0; E.valida = true; E.golpes = 0; E.visto = {};
    if (E.modo === 'juego') iniciaGrabacion(); else { muestras = null; ocultaSombra(); }
    pinMejor();
  } else if (ev.inicio) {
    E.parcial = 0; E.golpes = 0; E.visto = {};
    if (E.modo === 'juego') { iniciaGrabacion(); avisa('¡Dale, que arrancó!'); } else { muestras = null; ocultaSombra(); }
    pinMejor();
  } else if (E.modo === 'juego' && E.valida && muestras) muestreaVuelta();
  if (ev.mitad != null) { E.parcial = ev.mitad; if (E.modo === 'juego') { pinMejor(); avisa(`Mitad ${fmtRes(ev.mitad)}`); } }
  if (E.modo === 'juego') { const sv = vuelta(E.s); for (const [s, t] of [[TUNEL[0] - 25, 'Al túnel'], [LAZO[0] - 5, '¡El helicoidal!'], [ALTO - 6, 'El alto'], [LARGO - 420, 'La Romelia']]) if (sv > s && sv < s + 60 && !E.visto[t]) { E.visto[t] = 1; avisa(t); } }
}
const caida = crearCaida(esc), humo = crearHumo(esc), tonoHumo = new THREE.Color(), EJES_CARRO = [[-.78, 1.24], [.78, 1.24]], EJE_MOTO = [[0, .69]];
let tCh = 0; function choque(t) { const n = performance.now(); if (E.modo !== 'juego' || n - tCh < 700) return; tCh = n; E.golpes++; avisa(t); }

// ---- grabación de la vuelta y sombra del mejor tiempo
function iniciaGrabacion() {
  muestras = [[0, E.d, E.a, E.inc, E.giro, E.v]];
  idxMuestra = 0; E.vmax = E.v;
  recVuelta = rec; refVuelta = rec && rec.sombra && refSombra && refSombra.length > 1 ? refSombra : null;
}
function muestreaVuelta() {
  if (E.v > E.vmax) E.vmax = E.v;
  const idx = Math.floor(vu.t / 100);
  if (idx <= idxMuestra) return;
  const sRel = Math.max(0, Math.min(LARGO, vu.sRel));
  for (let k = idxMuestra + 1; k <= idx; k++) muestras.push([sRel, E.d, E.a, E.inc, E.giro, E.v]);
  idxMuestra = idx;
}
function cierraVuelta(ev) {
  const lapMs = ev.vuelta.t;
  if (muestras) muestras.push([LARGO, E.d, E.a, E.inc, E.giro, E.v]);
  const sombra = muestras ? records.codificaSombra(muestras) : null;
  const datos = {
    t: Math.round(lapMs), vuelta: vu.vu - 1, fecha: new Date().toISOString(),
    vmax: +E.vmax.toFixed(2), vmed: +(LARGO / (lapMs / 1000)).toFixed(2),
    golpes: E.golpes, mitad: ev.vuelta.mitad != null ? Math.round(ev.vuelta.mitad) : 0, sombra,
  };
  E.ultima = datos.t;
  if (!rec || datos.t < rec.t) {
    records.guarda(vehId, tramo().id, datos);
    rec = datos; memoria.set(claveMemoria(), datos);
    refSombra = datos.sombra ? records.decodificaSombra(datos.sombra) : null;
    if (refSombra && refSombra.length < 2) refSombra = null;
    avisoRecord(datos.t, datos.vuelta);
    muestraCompHud();
  } else avisa('Vuelta ' + fmtRes(datos.t));
  pintaRecord(); pinMejor();
}
function tiempoSombra(ms, s, dur) {
  const n = ms.length;
  if (s <= ms[0][0]) return 0;
  if (s >= ms[n - 1][0]) return dur;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ms[mid][0] <= s) lo = mid; else hi = mid; }
  const ds = ms[hi][0] - ms[lo][0], f = ds > 1e-6 ? clamp((s - ms[lo][0]) / ds, 0, 1) : 0;
  const t0 = lo === n - 1 ? dur : lo * 100, t1 = hi === n - 1 ? dur : hi * 100;
  return t0 + (t1 - t0) * f;
}
function creaSombra() {
  if (fantasma && fantasma.id === vehId) return fantasma;
  if (fantasma) { esc.remove(fantasma.raiz); fantasma = null; }
  const f = VEHICULOS.find(v => v.id === vehId) || VEHICULOS[0];
  const v = f.crear({ ligera: true }); // instancia nueva, con menos detalle: nunca se comparten materiales con el vehículo real
  // Fresnel azul claro: interior tenue y borde más marcado para leerse de día y de noche,
  // sin tapar la vía que se ve a través.
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth,
    uniforms: {
      uInterior: { value: new THREE.Color(0x6fb7e8) },
      uBorde: { value: new THREE.Color(0xd9f4ff) },
      uOpacidad: { value: 1 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uInterior; uniform vec3 uBorde; uniform float uOpacidad;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float fres = pow(1.0 - clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.2);
        gl_FragColor = vec4(mix(uInterior, uBorde, fres), mix(.30, .85, fres) * uOpacidad);
      }`,
  });
  // Pre-pase de profundidad: transparente y con renderOrder 10/11 para entrar después de
  // la vía, la vegetación y los halos (si no, tapa la vía con un hueco negro). Cada pieza
  // escribe profundidad sin color y la visible usa LEQUAL, así solo se ve la capa más cercana.
  const soloProf = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true });
  const piezas = [];
  v.raiz.traverse(o => { if (o.isMesh) piezas.push(o); if (o.isLight || o.isSprite) o.visible = false; });
  for (const o of piezas) {
    if (!o.parent) continue;
    const pre = new THREE.Mesh(o.geometry, soloProf); // hija con transformación identidad: sigue la animación
    pre.renderOrder = 10; pre.castShadow = false; pre.receiveShadow = false; pre.frustumCulled = o.frustumCulled;
    o.add(pre);
    o.material = mat; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 11;
  }
  v.raiz.visible = false; esc.add(v.raiz);
  fantasma = { id: vehId, raiz: v.raiz, veh: v, mat };
  return fantasma;
}
function actualizaSombra(dt) {
  const dEl = $('delta'), activa = correrChk.checked && E.modo === 'juego' && E.valida && recVuelta && refVuelta && refVuelta.length > 1;
  if (!activa) { if (dEl.textContent) dEl.textContent = ''; if (fantasma) fantasma.raiz.visible = false; return; }
  const t = vu.t, dur = recVuelta.t, s = clamp(vu.sRel, 0, LARGO);
  const dtMs = t - tiempoSombra(refVuelta, s, dur);
  dEl.textContent = (dtMs < 0 ? '−' : '+') + (Math.abs(dtMs) / 1000).toFixed(2).replace('.', ',');
  dEl.style.color = dtMs < 0 ? '#7dffa0' : '#ffc928';
  if (t > dur + 1e-6) { if (fantasma) fantasma.raiz.visible = false; return; }
  const g = creaSombra(), ms = refVuelta, n = ms.length;
  let i0, i1, f;
  if (t >= dur) { i0 = i1 = n - 1; f = 0; }
  else {
    const tUlt = (n - 2) * 100;
    if (t <= tUlt) { const idx = t / 100; i0 = Math.floor(idx); i1 = Math.min(n - 2, i0 + 1); f = clamp(idx - i0, 0, 1); }
    else { i0 = n - 2; i1 = n - 1; f = (t - tUlt) / Math.max(1e-6, dur - tUlt); }
  }
  const m0 = ms[i0], m1 = ms[i1], lerp = c => m0[c] + (m1[c] - m0[c]) * f;
  const sr = lerp(0), d = lerp(1), a = lerp(2), inc = lerp(3), giro = lerp(4), v = lerp(5);
  coloca(g.raiz, vu.meta + sr, d, a); g.raiz.position.y += brincoResalto(vu.meta + sr, v);
  estSombra.v = v; estSombra.inc = inc; estSombra.giro = giro; estSombra.a = a; estSombra.gas = v > 1; estSombra.freno = false;
  g.veh.anima(estSombra, dt);
  const distCam = cam.position.distanceTo(g.raiz.position);
  let op = clamp((distCam - 1.2) / 2.8, 0, 1);
  // En casco o cabina la sombra queda casi encima de la cámara: bajo 6 m se aclara más.
  if (E.cam === 1 && E.modo !== 'inicio') op *= Math.min(1, distCam / 6);
  g.mat.uniforms.uOpacidad.value = op; g.raiz.visible = op > .01;
}

// ---- mapa
const map = $('mapa'), mx = map.getContext('2d'), LX = [Math.min(...trazo.x), Math.max(...trazo.x)], LZ = [Math.min(...trazo.z), Math.max(...trazo.z)];
function mapa() {
  const w = map.clientWidth, h = map.clientHeight, r = Math.min(devicePixelRatio, 2);
  if (map.width !== (w * r | 0)) { map.width = w * r; map.height = h * r; }
  mx.setTransform(r, 0, 0, r, 0, 0); mx.clearRect(0, 0, w, h);
  const e = Math.min((w - 20) / (LX[1] - LX[0]), (h - 20) / (LZ[1] - LZ[0]));
  const X = i => 10 + (trazo.x[i] - LX[0]) * e, Y = i => 10 + (trazo.z[i] - LZ[0]) * e, N = trazo.x.length;
  const puntoEn = u => { const f = (((u % 1) + 1) % 1) * N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f); return [X(i) + (X(j) - X(i)) * t, Y(i) + (Y(j) - Y(i)) * t]; };
  mx.lineJoin = 'round';
  for (const [c, a] of [['#10201a99', 7], ['#fbfaf3', 3]]) {
    mx.strokeStyle = c; mx.lineWidth = a; mx.beginPath();
    for (let i = 0; i <= N; i += 4) mx.lineTo(X(i % N), Y(i % N));
    mx.closePath(); mx.stroke();
  }
  if (E.modo === 'stream') { if (stream) stream.mapa(mx, puntoEn); return; }
  const metaU = vu.meta / LARGO, av = avance(E.s, vu.meta, LARGO) / LARGO;
  if (av > 0) {
    mx.strokeStyle = '#ffc928'; mx.lineWidth = 3; mx.beginPath();
    const pasos = Math.max(2, Math.ceil(av * 96)), p0 = puntoEn(metaU);
    mx.moveTo(p0[0], p0[1]);
    for (let k = 1; k <= pasos; k++) { const p = puntoEn(metaU + av * k / pasos); mx.lineTo(p[0], p[1]); }
    mx.stroke();
  }
  // meta a cuadros
  const pm = puntoEn(metaU), q = 4;
  mx.fillStyle = '#fbfaf3'; mx.fillRect(pm[0] - q, pm[1] - q, 2 * q, 2 * q);
  mx.fillStyle = '#10201a'; mx.fillRect(pm[0], pm[1] - q, q, q); mx.fillRect(pm[0] - q, pm[1], q, q);
  const p = puntoEn(vuelta(E.s) / LARGO);
  mx.fillStyle = '#c8321f'; mx.strokeStyle = '#fbfaf3'; mx.lineWidth = 2; mx.beginPath(); mx.arc(p[0], p[1], 5.5, 0, 7); mx.fill(); mx.stroke();
}

// ---- dibujo
const pC = new THREE.Vector3(), mira = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), ojo = new THREE.Vector3(); let reloj = 0;
const BLANCO = new THREE.Color(0xffffff), estVeh = { v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false };
let nAj = 0;
function coloca(o, s, d, a = 0) { const w = via(s); punto(s, d, 0, o.position); o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.y = w.r + a - Math.PI / 2; o.rotation.x = Math.atan(w.g); o.rotation.z = w.b * .9; }
const brincoResalto = (s, v) => { for (const q of RESALTOS) { const L = q.largo || 4, x = dist(s, q.s); if (Math.abs(x) < L / 2) return Math.sin(Math.PI * (x / L + .5)) ** 2 * (.07 + .05 * clamp(v / 15, 0, 1)); } return 0; };
// deja visibles las piezas de la portada antes de compilar
function dibujaListo() { coloca(veh.raiz, E.s, E.d, 0); camaraPortada(); mundo.ajusta(cam.position, NIVELES[nivel].veg, false); }
function dibuja(dt) {
  if (V.hay) { cam.position.copy(V.base); pC.copy(V.baseC); V.hay = false; }
  reloj += dt;
  const enStream = E.modo === 'stream', focoStream = enStream && stream ? stream.foco : null;
  if (!enStream) {
    coloca(veh.raiz, E.s, E.d, E.a); veh.raiz.position.y += brincoResalto(E.s, E.v);
    estVeh.v = E.v; estVeh.inc = E.inc; estVeh.giro = E.giro; estVeh.a = E.a; estVeh.gas = gasUI; estVeh.freno = E.fre; estVeh.derrape = E.der; estVeh.rpm = E.rpm; estVeh.nitro = E.nitroOn;
    if (E.der) veh.raiz.rotation.y += E.der; veh.anima(estVeh, dt); caida.cuadro(veh, E, dt);
    if (dt) { const carro = veh.medio.ancho > .5, pat = E.caida > 0 || E.modo === 'inicio' ? 0 : E.derT > 0 ? clamp(Math.abs(E.der) * 1.5, 0, 1) : E.fre && E.v > 14 ? .16 : carro && gasUI && E.v > .5 && E.v < 5 ? .5 : 0; tonoHumo.copy(esc.fog.color).lerp(BLANCO, .45).multiplyScalar(1.15 - .85 * luces.enc); veh.raiz.updateMatrixWorld(); humo.cuadro(dt, veh.raiz, carro ? EJES_CARRO : EJE_MOTO, pat, E.v, tonoHumo); }
    TR.forEach((v, i) => { coloca(v.g, v.s, v.d, v.ang || 0); const d = v.g.position.distanceTo(cam.position); v.g.visible = d < 900 && i < NIVELES[nivel].trafico && (E.modo !== 'inicio' || Math.abs(dist(v.s, E.s)) > 70); v.lejos?.(d > (nivel > 2 ? 110 : 60)); if (v.stops) for (const q of v.stops) q.visible = !!v.frena; });
  }
  mundo.holo.uniforms.t.value = reloj; mundo.holo.uniforms.moto.value.copy(veh.raiz.position);
  const casco = !enStream && E.cam === 1 && E.modo !== 'inicio', cm = veh.camara; veh.piloto.visible = !casco; let fov = 62;
  const enShow = show.activo;
  if (enShow) { veh.piloto.visible = true; fov = show.camara(dt, cam, pC); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  else if (enStream) { if (stream) stream.camara(dt, cam, pC); }
  else if (E.modo === 'inicio') { camaraPortada(dt); fov = 40; }
  else if (E.cam === 3) { vuela(dt); fov = 62; }
  else if (E.cam === 2) { const w = via(E.s), sv = vuelta(E.s), enT = sv > TUNEL[0] - 30 && sv < TUNEL[1] + 12, a = reloj * .12; if (enT) punto(E.s - 11, E.d * .5, 3.4, ojo); else { ojo.set(w.x + Math.cos(a) * 46, w.y + 34, w.z + Math.sin(a) * 46); ojo.y = Math.max(ojo.y, suelo(ojo.x, ojo.z) + 14); } if (E.dT !== enT) { E.dT = enT; E.corte = true; } cam.position.lerp(ojo, E.corte ? 1 : 1 - Math.exp(-3 * dt)); punto(E.s + 3, E.d, 1, mira); pC.lerp(mira, E.corte ? 1 : 1 - Math.exp(-9 * dt)); fov = 55; }
  else if (casco) { veh.g.updateWorldMatrix(true, false); cam.position.copy(veh.g.localToWorld(q1.set(cm.ojo[0], cm.ojo[1], cm.ojo[2]))); punto(E.s + 9 + E.v * .35, E.d * .72 + E.a * 5, 1.05, pC); fov = 72 + E.v * .25; }
  else { const at = cm.atras + E.v * .035; punto(E.s - at, E.d * .8 - Math.sin(E.a) * 2.2, cm.alto, ojo); cam.position.lerp(ojo, E.corte ? 1 : 1 - Math.exp(-14 * dt)); punto(E.s + 6 + E.v * .16, E.d * .62, 1.05, mira); pC.lerp(mira, E.corte ? 1 : 1 - Math.exp(-10 * dt)); fov = 60 + E.v * .36 + (E.nitroOn ? 9 : 0); }
  if (enShow) cam.lookAt(pC);
  else if (!enStream) {
    if (innerWidth < innerHeight) fov += 10; if (E.modo !== 'inicio') fov *= V.zoom; if (E.modo !== 'inicio') { if (Math.abs(cam.fov - fov) > .05) { cam.fov = E.corte ? fov : sua(cam.fov, fov, 5, dt); cam.updateProjectionMatrix(); } } else if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } E.corte = false;
    if (E.modo !== 'inicio' && E.cam !== 3) { V.base.copy(cam.position); V.baseC.copy(pC); V.hay = true; mira360(casco, dt); }
    if (sacude && E.cam !== 3) { const q = E.sac * .22 + (E.nitroOn ? .02 : 0) + Math.max(0, E.v - 38) * .0007; if (q) { cam.position.x += (Math.random() - .5) * q; cam.position.y += (Math.random() - .5) * q; } }
    cam.lookAt(pC); if (casco) { const baja = cm.baja || 0; if (baja) cam.rotateX(-baja); cam.rotateZ(E.inc * cm.ladeo); } else if (E.cam === 0 && E.modo !== 'inicio') cam.rotateZ(E.inc * .13);
  } else cam.lookAt(pC);
  const foco = enShow ? q1.copy(cam.position).addScaledVector(v1.subVectors(pC, cam.position).normalize(), 40) : enStream ? (focoStream ? q1.copy(veh.raiz.position) : q1.copy(pC)) : E.cam === 3 && E.modo !== 'inicio' ? q1.copy(V.pos).addScaledVector(v1.set(-Math.sin(V.ry), 0, -Math.cos(V.ry)), 30) : q1.copy(veh.raiz.position);
  const R = enShow ? 60 : enStream ? 70 : E.modo === 'inicio' ? 14 : NIVELES[nivel].radio, sc = mundo.sol.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.updateProjectionMatrix(); } mundo.sol.target.position.copy(foco); mundo.sol.position.copy(foco).addScaledVector(luces.dir, 260); mundo.cielo.malla.position.copy(cam.position);
  const enT2 = enStream ? !!(focoStream && (vuelta(focoStream.s) > TUNEL[0] - 8 && vuelta(focoStream.s) < TUNEL[1] + 6)) : (vuelta(E.s) > TUNEL[0] - 8 && vuelta(E.s) < TUNEL[1] - 6);
  luces.cuadro(foco, enT2 && E.modo !== 'inicio'); luces.estudio(E.modo === 'inicio' && !enShow, veh); luces.refleja(veh, enT2, NIVELES[nivel].reflejos); mundo.holo.uniforms.f.value = 1 - .6 * luces.enc;
  const dHolo = enStream ? (focoStream ? Math.abs(focoStream.d) : 0) : Math.abs(E.d);
  mundo.holoA.uniforms.f.value = clamp((dHolo - 2.6) / 1.4, 0, 1) * (1 - .6 * luces.enc);
  mundo.pasto.cuadro(reloj, veh.raiz.position, E.v);
  if (nAj++ % 12 === 0 || E.corte) mundo.ajusta(cam.position, NIVELES[nivel].veg, enShow || E.cam === 2 || (enStream && stream && stream.toma === 'dron'));
  if (enStream) { if (fantasma) fantasma.raiz.visible = false; } else actualizaSombra(dt);
  golpeNitro = Math.max(0, golpeNitro - dt * 2.2); const corre = E.modo === 'juego' || E.modo === 'auto';
  estEf.vel = !desenfoque || !corre || E.cam === 3 ? 0 : clamp((E.v - 16) / 44, 0, 1); estEf.nitro = desenfoque && corre ? sua(estEf.nitro, E.nitroOn ? 1 : 0, 6, dt) : 0; estEf.noche = luces.enc; estEf.golpe = Math.max(golpeNitro, corre && sacude ? E.sac * .6 : 0);
  efectos.dibuja(esc, cam, estEf);
}
let desenfoque = true, volumen = 1; const estEf = { vel: 0, nitro: 0, noche: 0, golpe: 0 };
/** Portada: la cámara rodea despacio al vehículo elegido, corrido a la derecha del panel. */
function camaraPortada() {
  const w = via(E.s), carro = veh.medio.ancho > .5, a = w.r + .62 + Math.sin(reloj * .11) * .5, ancho = innerWidth > 800, R = (carro ? 7.4 : 4.9) * (innerWidth < innerHeight ? 1.5 : 1);
  mira.copy(veh.raiz.position); mira.y += carro ? .62 : .78; ojo.set(mira.x + Math.cos(a) * R, mira.y + .62 + Math.sin(reloj * .17) * .22, mira.z - Math.sin(a) * R); cam.position.copy(ojo);
  q1.copy(mira).sub(ojo).normalize().cross(q2.set(0, 1, 0)); if (ancho) mira.addScaledVector(q1, -R * .2); else mira.y -= R * .2; pC.copy(mira);
}
let ant = 0, acum = 0, nHud = 0;
function ciclo(t) {
  requestAnimationFrame(ciclo); const real = (t - ant) / 1000, dt = Math.min(.05, real || 0); ant = t;
  if (document.hidden) { if ((E.modo === 'juego' || E.modo === 'auto') && !E.pausa) pausar(); return; }
  if (E.pausa) return;
  if (show.activo) { show.paso(dt); if (E.modo === 'stream' && stream) stream.paso(dt); mide(real); dibuja(dt); return; }
  if (E.modo === 'stream') { if (stream) stream.paso(dt); }
  else if (E.modo !== 'inicio' && E.cam === 3) { acum = 0; motor(false); }
  else if (E.modo !== 'inicio') { leeMando(); acum += dt; while (acum >= 1 / 120) { trafico2(); paso(1 / 120); acum -= 1 / 120; } motor(gasUI); }
  mide(real); dibuja(dt);
  if (E.modo === 'juego' || E.modo === 'auto') { hud(); $('t').textContent = E.modo === 'auto' ? 'Demo' : fmt(E.t); if (nHud++ % 6 === 0) { mapa(); if (nHud % 12 === 1) pinRend(); } }
  else if (E.modo === 'stream') { if (nHud++ % 6 === 0) { mapa(); if (nHud % 12 === 1) pinRend(); } }
}
let nTr = 0; const trafico2 = () => { if (nTr++ % 6 === 0) fisica.trafico(TR, 6 / 120, E.modo === 'juego' ? E : null); };
const hud = (() => { let km = -1, mar = -1, ni = -1, rp = -1, pt = -1; const e = { m: $('marcha'), n: $('nitroNivel'), r: $('rpmArco'), p: $('puntos'), c: $('combo') }; return () => {
  const k = Math.round(E.v * 3.6); if (k !== km) $('v').textContent = km = k; if (e.m && E.marcha !== mar) e.m.textContent = mar = E.marcha;
  const n = Math.round(E.nitro * 100); if (e.n && n !== ni) { ni = n; e.n.style.transform = `scaleX(${n / 100})`; } if (e.n) e.n.classList.toggle('prende', E.nitroOn);
  const q = Math.round(E.rpm * 60); if (e.r && q !== rp) { rp = q; e.r.style.strokeDashoffset = 100 - q / 60 * 100; e.r.classList.toggle('corte', E.rpm > .9); }
  const x = Math.round(E.puntos); if (e.p && x !== pt) { pt = x; e.p.textContent = x.toLocaleString('es-CO'); } if (e.c) { e.c.textContent = E.combo > 1 ? `×${E.combo}` : ''; }
}; })();
// ---- rendimiento: mide y, en automático, ajusta la calidad
let mt = [], tR = 0;
function ponCalidad(id) {
  autoCal = indice(id) < 0; if (autoCal) id = NIVELES[vigia.nivel].id; aplicaNivel(indice(id)); const n = $('aCalidadNota'); if (n) n.textContent = autoCal ? `Ahora en ${NIVELES[nivel].nombre.toLowerCase()}. Se ajusta sola para que el juego vaya fluido.` : '';
}
function aplicaNivel(n) {
  nivel = n; const q = NIVELES[n], sol = mundo.sol, otro = creaVehiculo(vehId); if (otro !== veh) { caida.termina(); veh.raiz.removeFromParent(); veh = otro; esc.add(veh.raiz); luces.monta(veh); muestraVeh(); } sol.castShadow = q.sombra > 0; if (q.sombra && sol.shadow.mapSize.x !== q.sombra) { sol.shadow.mapSize.setScalar(q.sombra); sol.shadow.map?.dispose(); sol.shadow.map = null; }
  mundo.matas(q.matas * (movil ? .8 : 1)); mundo.horizonte.calidad(q.lejos, q.siluetas); mundo.pasto.calidad(q.pasto, q.alcance); efectos.calidad(q.efectos); luces.reflejos(q.reflejos); talla(); nAj = 0;
}
let largo = false, dat = [0, 0, 0, 0]; const puntoVer = () => { if (E.cam !== 3) return Math.round(vuelta(E.s)); let m = 1e12, k = 0; for (let i = 0; i < trazo.x.length; i++) { const d = (trazo.x[i] - V.pos.x) ** 2 + (trazo.z[i] - V.pos.z) ** 2; if (d < m) { m = d; k = i; } } return Math.round(k / trazo.x.length * LARGO); }; function pinRend() { const [f, p, t, c] = dat; $('rend').textContent = `Punto ${puntoVer()}, ${Math.round(f)} FPS` + (largo ? `\nCuadro más lento ${Math.round(p * 1000)} ms\n${(t / 1e6).toFixed(2)} M de triángulos, ${c} dibujos\nCalidad ${NIVELES[nivel].nombre.toLowerCase()}${autoCal ? ' (automática)' : ''}, ${ren.domElement.width} × ${ren.domElement.height}` : ''); }
function mide(real) {
  if (!(real > 0 && real < 1)) return; mt.push(real); tR += real; if (tR < 1) return;
  const o = [...mt].sort((a, b) => b - a), fps = mt.length / tR, peor = o[Math.floor(o.length * .02)], f = efectos.info;
  dat = [fps, peor, f.triangles, f.calls]; pinRend();
  if (autoCal && E.modo !== 'inicio') { const n = vigia.mide(fps); if (n !== null) ponCalidad('auto'); } mt = []; tR = 0;
}
ponTrafico();
// ---- ajustes del jugador
const ajusta = (id, clave, def, f) => { const e = $(id), v = almacen.lee(clave) ?? def; f(v); if (!e) return; if (e.type === 'checkbox') e.checked = v !== '0'; else e.value = v; e.addEventListener(e.type === 'range' ? 'input' : 'change', () => { const n = e.type === 'checkbox' ? (e.checked ? '1' : '0') : e.value; almacen.pon(clave, n); f(n); if (E.pausa || E.modo === 'inicio') dibuja(0); }); };
const pideCal = new URLSearchParams(location.search).get('calidad');
ajusta('aCalidad', 'boqueron-calidad', 'auto', v => ponCalidad(pideCal || v)); ajusta('aVolumen', 'boqueron-volumen', '80', v => { volumen = v / 80; show.volumen = volumen; volumenMotor(); });
ajusta('aDesenfoque', 'boqueron-desenfoque', matchMedia('(prefers-reduced-motion:reduce)').matches ? '0' : '1', v => { desenfoque = v !== '0'; }); ajusta('aSacude', 'boqueron-sacude', '1', v => { sacude = v !== '0'; });
const abreAjustes = () => { const d = $('dAjustes'); if (d && !d.open) d.showModal(); }; for (const id of ['bAjustes', 'pAjustes']) $(id)?.addEventListener('click', abreAjustes); $('aCerrar')?.addEventListener('click', () => $('dAjustes').close()); $('dAjustes')?.addEventListener('click', e => { if (e.target === $('dAjustes')) $('dAjustes').close(); });
stream = crearStream({
  escena: esc, cam, mundo, via, punto, suelo, TUNEL, LARGO, ANCHO, movil, coloca,
  noche: () => luces.enc,
  getVeh: () => veh, trafico: TR,
  ponMeta: s => mundo.ponMeta(s),
  metaActual: () => vu.meta,
  salirPortada, ocultar: limpio,
  alEntrar() {
    if (son) sonido(false); else $('bSon').textContent = 'Sonido';
    for (const k in T) T[k] = false;
    V.id = null; vista.style.cursor = 'grab';
    limpiaAvisos(); ocultaCompHud();
    const d = $('dPausa'); if (d.open) d.close();
    if (fantasma) fantasma.raiz.visible = false;
    E.pausa = false; E.modo = 'stream'; E.corte = true;
    $('hPan').hidden = true; $('reloj').setAttribute('aria-expanded', 'false');
    $('inicio').hidden = true; $('hud').hidden = false;
    document.body.classList.remove('limpio'); document.body.classList.add('jugando');
  },
});
stream.autoArranque();
ren.debug.checkShaderErrors = false; dibujaListo(); await efectos.compila(esc, cam); dibuja(0);
requestAnimationFrame(ciclo);
window.__juego = {
  E, T, paso, dibuja, reinicia, TR, ren, trafico2, cam, luces, V, camara, records,
  pausar, reanudar, salirPortada, esc, stream,
  estadisticas: () => rec || records.lee(vehId, tramo().id),
  ponCalidad, get nivel() { return NIVELES[nivel].id; }, info: efectos.info, fisica,
  get veh() { return veh; }, get sombra() { return fantasma; }, show,
}; // para pruebas
