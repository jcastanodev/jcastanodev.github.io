// Tarjeta PNG de la mejor vuelta y diálogo para compartirla, sin librerías ni servidor.
import { decodificaSombra, textoVuelta } from './records.js';

const $ = id => document.getElementById(id);
const VERDE = '#0b6b3f', VERDE_OSC = '#074427', BLANCO = '#fbfaf3', AMBAR = '#ffc928';
const CLARO = '#d3dcd5', ANCHO = 1080, ALTO = 1350;
const RAMPA = [[86, 182, 255], [255, 216, 74], [255, 90, 60]]; // lento (azul) a rápido (rojo)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const FUENTE_C = '"Barlow Condensed", "Arial Narrow", sans-serif';
const FUENTE = 'Barlow, system-ui, sans-serif';
const mod = (s, n) => { const r = s % n; return r < 0 ? r + n : r; };

const fmtRes = ms => {
  const cs = Math.round(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
  return `${m}:${String(s).padStart(2, '0')},${String(c).padStart(2, '0')}`;
};

function fmtFecha(fecha) {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

/** URL pública del juego, sin parámetros. */
export function urlJuego(loc = location) { return loc.origin + loc.pathname; }

/** Resumen corto para copiar o compartir como texto. */
export function textoResumen(datos) {
  const r = datos.rec, v = textoVuelta(r.vuelta);
  return `${fmtRes(r.t)} en Boquerón con ${datos.vehNombre} desde ${datos.tramoNombre}`
    + `${v ? `, ${v}` : ''}. ¿Me superas? ${urlJuego()}`;
}

function filasEstadisticas(rec) {
  const filas = [];
  // Los récords migrados solo traen tiempo: todo lo demás en cero y sin sombra.
  const migrado = !(rec.vmax > 0) && !(rec.vmed > 0) && !(rec.mitad > 0) && !rec.sombra;
  if (rec.mitad > 0) filas.push(['Mitad', fmtRes(rec.mitad)]);
  if (rec.vmax > 0) filas.push(['Vel. máx.', `${Math.round(rec.vmax * 3.6)} km/h`]);
  if (rec.vmed > 0) filas.push(['Vel. media', `${Math.round(rec.vmed * 3.6)} km/h`]);
  if (!migrado) filas.push(['Choques', String(Number.isFinite(rec.golpes) ? rec.golpes : 0)]);
  return filas;
}

function colorRampa(t) {
  const x = Math.max(0, Math.min(1, t)) * (RAMPA.length - 1), i = Math.min(RAMPA.length - 2, Math.floor(x));
  const f = x - i, a = RAMPA[i], b = RAMPA[i + 1];
  const c = k => Math.round(a[k] + (b[k] - a[k]) * f);
  return `rgb(${c(0)},${c(1)},${c(2)})`;
}

function velocidadEn(muestras, s) {
  const n = muestras.length;
  if (s <= muestras[0][0]) return muestras[0][5];
  if (s >= muestras[n - 1][0]) return muestras[n - 1][5];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (muestras[mid][0] <= s) lo = mid; else hi = mid; }
  const ds = muestras[hi][0] - muestras[lo][0], f = ds > 1e-6 ? (s - muestras[lo][0]) / ds : 0;
  return muestras[lo][5] + (muestras[hi][5] - muestras[lo][5]) * f;
}

async function cargaFuentes() {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`700 120px ${FUENTE_C}`),
      document.fonts.load(`600 48px ${FUENTE_C}`),
      document.fonts.load(`500 32px ${FUENTE}`),
    ]);
    await document.fonts.ready;
  } catch { /* si falla, se dibuja con la fuente de respaldo */ }
}

function poneTexto(g, t, x, y, fuente, color, alin = 'left') {
  g.font = fuente; g.fillStyle = color; g.textAlign = alin; g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
}
const anchoTexto = (g, t, fuente) => { g.font = fuente; return g.measureText(t).width; };

function rectRedondeado(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function mapaDeTrazo(trazo, x0, y0, ancho, alto) {
  let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < trazo.x.length; i++) {
    const x = trazo.x[i], z = trazo.z[i];
    if (x < xmin) xmin = x; if (x > xmax) xmax = x;
    if (z < zmin) zmin = z; if (z > zmax) zmax = z;
  }
  const sx = xmax - xmin || 1, sz = zmax - zmin || 1, esc = Math.min(ancho / sx, alto / sz);
  const ox = x0 + (ancho - sx * esc) / 2 - xmin * esc, oz = y0 + (alto - sz * esc) / 2 - zmin * esc;
  return { X: x => ox + x * esc, Y: z => oz + z * esc };
}

function dibujaCircuito(g, datos, x0, y0, ancho, alto) {
  const { trazo, largo, meta } = datos, N = trazo.x.length;
  const M = mapaDeTrazo(trazo, x0, y0, ancho, alto);
  const muestras = datos.rec.sombra ? decodificaSombra(datos.rec.sombra) : null;
  const haySombra = !!(muestras && muestras.length > 1);
  const paso = Math.max(1, Math.floor(N / 520)), pts = [];
  for (let i = 0; i < N; i += paso) pts.push([M.X(trazo.x[i]), M.Y(trazo.z[i]), i]);
  const n = pts.length;

  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#04351f'; g.lineWidth = 21;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k < n; k++) g.lineTo(pts[k][0], pts[k][1]);
  g.closePath(); g.stroke();

  if (haySombra) {
    let vmin = Infinity, vmax = -Infinity;
    for (const m of muestras) { if (m[5] < vmin) vmin = m[5]; if (m[5] > vmax) vmax = m[5]; }
    const rango = vmax - vmin;
    g.lineWidth = 10;
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[(k + 1) % n];
      const sA = mod(a[2] * largo / N - meta, largo);
      const salto = mod((b[2] === 0 ? N : b[2]) - a[2], N) * largo / N;
      const v = velocidadEn(muestras, mod(sA + salto / 2, largo));
      g.strokeStyle = colorRampa(rango > 1e-3 ? (v - vmin) / rango : .5);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  } else {
    g.strokeStyle = BLANCO; g.lineWidth = 11;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < n; k++) g.lineTo(pts[k][0], pts[k][1]);
    g.closePath(); g.stroke();
  }

  // Meta: rombo a cuadros con su etiqueta.
  const u = mod(meta, largo) / largo * N, i0 = Math.floor(u) % N, i1 = (i0 + 1) % N, f = u - Math.floor(u);
  const mx = M.X(trazo.x[i0] + (trazo.x[i1] - trazo.x[i0]) * f);
  const my = M.Y(trazo.z[i0] + (trazo.z[i1] - trazo.z[i0]) * f);
  g.save(); g.translate(mx, my); g.rotate(Math.PI / 4);
  g.fillStyle = BLANCO; g.fillRect(-15, -15, 30, 30);
  g.fillStyle = '#0b3f28'; g.fillRect(-15, -15, 15, 15); g.fillRect(0, 0, 15, 15);
  g.strokeStyle = '#083d26'; g.lineWidth = 3; g.strokeRect(-15, -15, 30, 30);
  g.restore();
  const etiquetaDer = mx < x0 + ancho * .72;
  const lx = etiquetaDer ? mx + 24 : mx - 24;
  g.font = `600 30px ${FUENTE_C}`; g.textAlign = etiquetaDer ? 'left' : 'right'; g.textBaseline = 'middle';
  g.lineWidth = 5; g.strokeStyle = VERDE_OSC; g.strokeText('Meta', lx, my - 18);
  g.fillStyle = AMBAR; g.fillText('Meta', lx, my - 18);

  if (haySombra) {
    const bx = 720, bw = 180, by = y0 + alto + 22;
    const grad = g.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, colorRampa(0)); grad.addColorStop(.5, colorRampa(.5)); grad.addColorStop(1, colorRampa(1));
    g.fillStyle = grad; rectRedondeado(g, bx, by, bw, 14, 7); g.fill();
    g.textBaseline = 'middle';
    poneTexto(g, 'lento', bx - 12, by + 8, `600 26px ${FUENTE}`, CLARO, 'right');
    poneTexto(g, 'rápido', bx + bw + 12, by + 8, `600 26px ${FUENTE}`, CLARO, 'left');
  }
}

/** Dibuja la tarjeta 1080x1350 y devuelve el canvas. */
export async function dibujaTarjeta(datos) {
  await cargaFuentes();
  const cv = document.createElement('canvas'); cv.width = ANCHO; cv.height = ALTO;
  const g = cv.getContext('2d'), r = datos.rec;
  const fondo = g.createLinearGradient(0, 0, 0, ALTO);
  fondo.addColorStop(0, '#0d7445'); fondo.addColorStop(1, '#074c2e');
  g.fillStyle = fondo; g.fillRect(0, 0, ANCHO, ALTO);
  g.strokeStyle = BLANCO; g.lineWidth = 6; rectRedondeado(g, 26, 26, ANCHO - 52, ALTO - 52, 22); g.stroke();

  // Cabecera
  poneTexto(g, 'Boquerón', 76, 176, `700 146px ${FUENTE_C}`, BLANCO);
  const km = (datos.largo / 1000).toFixed(2).replace('.', ',');
  poneTexto(g, `Circuito · ${km} km`, 1004, 116, `600 34px ${FUENTE_C}`, AMBAR, 'right');
  const fecha = fmtFecha(r.fecha);
  if (fecha) poneTexto(g, fecha, 1004, 164, `500 31px ${FUENTE}`, CLARO, 'right');
  // 14 px más de aire bajo la cola de la "q" de Boquerón.
  g.fillStyle = AMBAR; g.fillRect(76, 218, 928, 4);

  // Vehículo e inicio
  poneTexto(g, datos.vehNombre, 76, 296, `600 62px ${FUENTE_C}`, BLANCO);
  poneTexto(g, `Inicio: ${datos.tramoNombre}`, 76, 348, `500 36px ${FUENTE}`, CLARO);

  // Tiempo grande con centésimas (24 px más de aire respecto a "Inicio").
  const txt = fmtRes(r.t), coma = txt.indexOf(',');
  const entero = coma >= 0 ? txt.slice(0, coma) : txt, frac = coma >= 0 ? txt.slice(coma) : '';
  let pxE = 218, pxF = 128;
  const fE = () => `700 ${pxE}px ${FUENTE_C}`, fF = () => `700 ${pxF}px ${FUENTE_C}`;
  const total = anchoTexto(g, entero, fE()) + anchoTexto(g, frac, fF());
  if (total > 928) { const k = 928 / total; pxE = Math.floor(pxE * k); pxF = Math.floor(pxF * k); }
  poneTexto(g, entero, 76, 548, fE(), BLANCO);
  if (frac) poneTexto(g, frac, 76 + anchoTexto(g, entero, fE()), 548, fF(), AMBAR);

  // Vuelta del récord, con aire bajo el tiempo y sobre las estadísticas.
  const lapTxt = textoVuelta(r.vuelta);
  if (lapTxt) {
    poneTexto(g, lapTxt[0].toUpperCase() + lapTxt.slice(1), 76, 600, `600 36px ${FUENTE}`, AMBAR);
  }

  // Datos: los que falten no se inventan.
  const filas = filasEstadisticas(r);
  const yCaja = lapTxt ? 632 : 586;
  let yMapa = lapTxt ? 684 : 628;
  if (filas.length) {
    g.fillStyle = 'rgba(255,255,255,.09)'; rectRedondeado(g, 76, yCaja, 928, 128, 16); g.fill();
    const colW = 928 / filas.length;
    filas.forEach(([rot, val], i) => {
      const cx = 76 + i * colW + 28;
      if (i) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(76 + i * colW, yCaja + 24, 2, 82); }
      poneTexto(g, rot.toUpperCase(), cx, yCaja + 42, `600 25px ${FUENTE}`, '#bcd6c8');
      poneTexto(g, val, cx, yCaja + 106, `600 58px ${FUENTE_C}`, BLANCO);
    });
    yMapa = yCaja + 168;
  }
  dibujaCircuito(g, datos, 100, yMapa, 880, 1126 - yMapa);

  // Pie: URL sin parámetros y crédito ODbL.
  g.strokeStyle = 'rgba(251,250,243,.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(76, 1212); g.lineTo(1004, 1212); g.stroke();
  const url = urlJuego(); let pxUrl = 31;
  while (pxUrl > 18 && anchoTexto(g, url, `600 ${pxUrl}px ${FUENTE}`) > 928) pxUrl--;
  poneTexto(g, url, 76, 1264, `600 ${pxUrl}px ${FUENTE}`, BLANCO);
  poneTexto(g, 'Trazado © colaboradores de OpenStreetMap', 76, 1312, `500 27px ${FUENTE}`, CLARO);
  return cv;
}

// ---- diálogo de vista previa y acciones
let dialogo = null, listo = false, turno = 0, urlActual = null, archivoActual = null;
let datosActual = null, alCerrar = null, tCopia = 0;

function estado(t) { const e = $('cEstado'); if (e) e.textContent = t; }
function revoca() { if (urlActual) { URL.revokeObjectURL(urlActual); urlActual = null; } archivoActual = null; }
function nombreArchivo(d) {
  const limpia = t => String(t || 'vuelta').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `boqueron-${limpia(d.vehId)}-${limpia(d.tramoId)}.png`;
}
function puedeCompartir(file) {
  try {
    return typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [file] });
  } catch { return false; }
}

async function comparte() {
  if (!archivoActual || !datosActual || typeof navigator.share !== 'function') return;
  try {
    await navigator.share({ files: [archivoActual], title: 'Boquerón', text: textoResumen(datosActual) });
    estado('Listo para compartir.');
  } catch (e) {
    if (e && e.name === 'AbortError') return; // cancelar el diálogo del sistema no es un error
    estado('No se pudo compartir. Prueba con Copiar texto o Descargar imagen.');
  }
}

async function copiaTexto() {
  if (!datosActual) return;
  const texto = textoResumen(datosActual), boton = $('cCopiar');
  let ok = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(texto); ok = true; } } catch { /* sin permiso */ }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
    } catch { ok = false; }
  }
  estado(ok ? 'Texto copiado al portapapeles.' : 'No se pudo copiar. Selecciona el texto y cópialo a mano.');
  if (ok) {
    boton.textContent = 'Copiado';
    clearTimeout(tCopia);
    tCopia = setTimeout(() => { boton.textContent = 'Copiar texto'; }, 2400);
  }
}

function descargaImagen() {
  if (!urlActual || !datosActual) return;
  const a = document.createElement('a');
  a.href = urlActual; a.download = nombreArchivo(datosActual);
  document.body.appendChild(a); a.click(); a.remove();
  estado('Imagen descargada.');
}

function inicializa() {
  if (listo) return;
  listo = true; dialogo = $('dCompartir');
  $('cShare').addEventListener('click', comparte);
  $('cCopiar').addEventListener('click', copiaTexto);
  $('cBajar').addEventListener('click', descargaImagen);
  $('cCerrar').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('close', () => {
    turno++; clearTimeout(tCopia); revoca();
    const img = $('cImg'); if (img) img.removeAttribute('src');
    const cb = alCerrar; alCerrar = null;
    if (cb) cb();
  });
}

/** Abre el diálogo con la vista previa de la mejor vuelta. `alCerrar` corre al cerrarlo. */
export async function abreCompartir(datos, opciones = {}) {
  if (!datos || !datos.rec) return false;
  inicializa();
  datosActual = datos; alCerrar = opciones.alCerrar || null;
  const mi = ++turno, d = dialogo;
  revoca(); clearTimeout(tCopia);
  $('cImg').removeAttribute('src');
  $('cResumen').textContent = textoResumen(datos);
  $('cCopiar').textContent = 'Copiar texto';
  $('cShare').hidden = true;
  estado('Preparando la imagen…');
  if (!d.open) d.showModal();
  $('cCerrar').focus();
  try {
    const cv = await dibujaTarjeta(datos);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) throw new Error('PNG vacío');
    if (mi !== turno || !d.open) return true;
    urlActual = URL.createObjectURL(blob);
    archivoActual = new File([blob], nombreArchivo(datos), { type: 'image/png' });
    $('cImg').src = urlActual;
    const puede = puedeCompartir(archivoActual);
    $('cShare').hidden = !puede;
    estado('');
    if (document.activeElement === $('cCerrar')) $(puede ? 'cShare' : 'cCopiar').focus();
  } catch {
    if (mi === turno) estado('No se pudo generar la imagen.');
  }
  return true;
}
