// Capturas del juego en lote: un solo Chrome y una sola carga del mundo para todas las vistas.
// Armar el mundo tarda unos 9 s y cada vista menos de 1 s: pedir todas las vistas en una llamada.
const AYUDA = `Uso: node features/boqueron/herramientas/captura.mjs [--salida carpeta] [--plan plan.json] ["vista" ...]

Una vista es "clave=valor,clave=valor" entre comillas:
  "s=3800"                          persecución en el punto 3800
  "s=3800,cam=casco,hora=20"        cámara casco (persecucion | casco | dron), 8 p. m.
  "s=3800,alto=3,d=2,giro=30"       cámara libre a 3 m sobre la vía, 2 m a la izquierda, girada 30° a la izquierda
  "x=9303,y=7985,alto=110"          desde arriba, norte arriba (coordenadas de datos/pista.js); imprime metros por píxel
  "x=9303,y=7985,alto=3,rumbo=90"   a esa altura, mirando al rumbo (0 norte, 90 este)
Comunes: nombre, hora (0 a 24, por defecto 11), ancho, altura (1280 x 720), vehiculo (kitsune | kaze | e36 | xpulse),
  formato (png | webp; webp baja la calidad hasta 150 KB), trafico=1, interfaz=1, movil=1, calidad (minima | baja | media | alta | ultra; por defecto alta)

Modelo suelto, sin cargar el mundo (1 s): "modelo=e36.js:crearE36" muestra seis ángulos en una sola imagen e imprime
  triángulos y medidas. args=[...] no cabe aquí por las comas: usar --plan. ver=tres+lado+atras elige los ángulos
  (tres tresAtras lado ladoIzq frente atras arriba bajo ojo); v, inc, giro y freno posan la animación; lejos=1 pide la versión lejana.

--plan: lista JSON de vistas con esas claves. Ahí también caben escenas en vivo, con la interfaz visible:
  { "nombre": "menu", "consulta": "?x=1", "js": "__juego.reinicia()", "hasta": "__juego.E.v > 0", "espera": 500 }
  js se ejecuta, hasta se espera (máximo 45 s) y espera son ms. Vistas seguidas con igual consulta comparten la página.

Imprime una línea JSON por captura, con la ruta. Sale con 1 si hubo un error en la página o en una vista.`;
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';

const RAIZ = path.resolve(import.meta.dirname, '../../..'), PESO = 150 * 1024, CAMARAS = ['persecucion', 'casco', 'dron'];
const NUMEROS = ['s', 'd', 'alto', 'giro', 'x', 'y', 'rumbo', 'hora', 'ancho', 'altura', 'espera', 'v', 'inc'], SI_NO = ['trafico', 'interfaz', 'movil', 'lejos', 'freno'];
const CLAVES = [...NUMEROS, ...SI_NO, 'cam', 'nombre', 'vehiculo', 'formato', 'consulta', 'js', 'hasta', 'modelo', 'args', 'ver', 'calidad'];
const sale = m => { console.error(m); process.exit(2); }, duerme = ms => new Promise(r => setTimeout(r, ms));

function revisa(v, i) {
  const donde = `Vista ${i + 1}`;
  for (const k of Object.keys(v)) if (!CLAVES.includes(k)) sale(`${donde}: no existe la clave "${k}". Claves: ${CLAVES.join(', ')}`);
  for (const k of NUMEROS) if (k in v) { if (v[k] === '' || !Number.isFinite(+v[k])) sale(`${donde}: "${k}" debe ser un número`); v[k] = +v[k]; }
  for (const k of SI_NO) if (k in v) v[k] = v[k] === true || +v[k] === 1;
  if (v.cam && !CAMARAS.includes(v.cam)) sale(`${donde}: cam debe ser ${CAMARAS.join(', ')}`);
  if (v.formato && !['png', 'webp'].includes(v.formato)) sale(`${donde}: formato debe ser png o webp`);
  if (v.modelo) {
    const [m, f] = v.modelo.split(':'); if (!f) sale(`${donde}: modelo va como archivo.js:fabrica`);
    const q = new URLSearchParams({ m: '../js/' + m, f }); if (v.args) q.set('args', typeof v.args === 'string' ? v.args : JSON.stringify(v.args)); if (v.ver) q.set('vistas', v.ver.replaceAll('+', ','));
    for (const k of ['v', 'inc', 'giro']) if (k in v) q.set(k, v[k]); for (const k of ['lejos', 'freno']) if (v[k]) q.set(k, 1);
    v.consulta = 'herramientas/modelo.html?' + q; v.js = 'window.__info';
  }
  v.escena = 'js' in v || 'hasta' in v || 'espera' in v;
  const mapa = 'x' in v || 'y' in v;
  if (mapa && !('x' in v && 'y' in v && 'alto' in v)) sale(`${donde}: una vista de mapa necesita x, y y alto`);
  if (!mapa && !v.escena && !('s' in v)) sale(`${donde}: falta s, x e y, o una escena (js, hasta, espera)`);
  const nombre = String(v.nombre || `vista-${i + 1}`);
  if (!/^[\w-]+$/.test(nombre)) sale(`${donde}: nombre solo admite letras sin tilde, números, guion y guion bajo`);
  return { hora: 11, ancho: 1280, altura: 720, formato: 'png', consulta: '', ...v, nombre };
}

const args = process.argv.slice(2), vistas = [];
let salida = path.join(os.tmpdir(), 'boqueron-capturas', path.basename(RAIZ));
if (!args.length || args.includes('--help')) { console.log(AYUDA); process.exit(args.length ? 0 : 2); }
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--salida') salida = path.resolve(args[++i] ?? sale('Falta la carpeta de --salida'));
  // PowerShell 5 guarda los JSON con BOM
  else if (args[i] === '--plan') vistas.push(...JSON.parse(fs.readFileSync(args[++i] ?? sale('Falta el archivo de --plan'), 'utf8').replace(/^\uFEFF/, '')));
  else vistas.push(Object.fromEntries(args[i].split(',').map(p => { const k = p.indexOf('='); if (k < 1) sale(`No entiendo "${p}" en "${args[i]}". Va como clave=valor, y la vista entre comillas`); return [p.slice(0, k).trim(), p.slice(k + 1).trim()]; })));
}
const plan = vistas.map(revisa);
const repetido = plan.find((v, i) => plan.findIndex(o => o.nombre === v.nombre) !== i); if (repetido) sale(`Nombre repetido: ${repetido.nombre}`);
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => f && fs.existsSync(f));
if (!chrome) sale('No encontré Chrome. Pon su ruta en la variable CHROME');
fs.mkdirSync(salida, { recursive: true });

// Corre en la página: acomoda la cámara y dibuja sin depender del ciclo, que queda en pausa
async function posa(v) {
  const J = window.__juego, { punto, vuelta } = await import('/features/boqueron/js/mundo.js'), { PISTA: P } = await import('/features/boqueron/datos/pista.js');
  const todos = window.__trafico ??= [...J.TR];
  if (v.vehiculo) { const e = document.getElementById('vehiculo'); if (![...e.options].some(o => o.value === v.vehiculo)) throw Error(`no existe el vehículo ${v.vehiculo}`); e.value = v.vehiculo; e.dispatchEvent(new Event('change', { bubbles: true })); }
  const h = document.getElementById('hRan'); h.value = v.hora * 60; h.dispatchEvent(new Event('input'));
  J.TR.length = 0; if (v.trafico) J.TR.push(...todos); else todos.forEach(t => { t.g.visible = false; });
  J.ponCalidad(v.calidad ?? 'alta'); J.reinicia(); J.E.v = 0; J.V.yaw = J.V.pit = 0; J.V.zoom = 1;
  const info = {};
  if ('x' in v || 'alto' in v) {
    if (J.E.cam !== 3) { J.E.cam = 2; J.camara(); }
    if ('x' in v) {
      let j = 0, m = Infinity; P.x.forEach((x, i) => { const q = (x - v.x) ** 2 + (P.y[i] - v.y) ** 2; if (q < m) { m = q; j = i; } });
      const cenital = !('rumbo' in v); J.E.s = j * P.paso; info.cenital = cenital;
      J.V.pos.set(v.x - P.centro[0], P.z[j] - P.z0 + v.alto, -(v.y - P.centro[1])); J.V.ry = cenital ? 0 : -v.rumbo * Math.PI / 180; J.V.rp = cenital ? -Math.PI / 2 : -.12;
    } else {
      J.E.s = vuelta(v.s); const a = punto(v.s, 0, 0).clone(), b = punto(v.s + 8, 0, 0).clone();
      J.V.pos.copy(punto(v.s, v.d ?? 0, v.alto)); J.V.ry = Math.atan2(a.x - b.x, a.z - b.z) + (v.giro ?? 0) * Math.PI / 180; J.V.rp = -.12;
    }
  } else { J.E.cam = ['persecucion', 'casco', 'dron'].indexOf(v.cam ?? 'persecucion'); J.E.s = vuelta(v.s); if ('d' in v) J.E.d = v.d; J.E.corte = true; }
  J.E.pausa = true;
  for (let i = 0; i < 13; i++) J.dibuja(1 / 60); // la vegetación cercana se ajusta cada 12 cuadros
  await new Promise(k => requestAnimationFrame(() => { J.dibuja(0); requestAnimationFrame(k); }));
  return { s: Math.round(J.E.s), triangulos: J.info.triangles, dibujos: J.info.calls, calidad: J.nivel, fov: J.cam.fov, ...info };
}

const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json', svg: 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(e ? '' : d); });
});
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'boqueron-chrome-'));
const nav = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'default'), '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const cerrado = new Promise(k => nav.once('exit', k));
let mal = 0, ws, n = 0; const cola = new Map();
const falla = m => { mal = 1; console.log('ERROR', m); };
const cdp = (method, params = {}) => new Promise((ok, no) => {
  const id = ++n, t = setTimeout(() => { cola.delete(id); no(Error(`${method} no respondió en 60 s`)); }, 60000);
  cola.set(id, m => { clearTimeout(t); m.error ? no(Error(m.error.message)) : ok(m.result); }); ws.send(JSON.stringify({ id, method, params }));
});
const evalua = async expression => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 400));
  return r.result.value;
};
const hasta = async (expr, max) => { const fin = Date.now() + max; while (!await evalua(`!!(${expr})`)) { if (Date.now() > fin) throw Error(`no se cumplió en ${max / 1000} s: ${expr}`); await duerme(100); } };

try {
  const url = await new Promise((ok, no) => { let b = ''; const t = setTimeout(() => no(Error('Chrome no abrió en 20 s')), 20000); nav.once('error', no); nav.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } }); });
  const pagina = (await (await fetch(`http://${new URL(url).host}/json`)).json()).find(x => x.type === 'page');
  ws = new WebSocket(pagina.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('no pude conectar con Chrome')); });
  ws.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) { cola.get(m.id)?.(m); cola.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') falla(m.params.exceptionDetails.exception?.description?.slice(0, 400) || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') falla('consola: ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
  };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  let cargada = null;
  for (const v of plan) {
    const t0 = Date.now();
    try {
      const movil = !!v.movil || v.ancho < 700;
      await cdp('Emulation.setDeviceMetricsOverride', { width: v.ancho, height: v.altura, deviceScaleFactor: 1, mobile: movil });
      // una escena en vivo cambia el estado del juego: después de ella, una vista fija vuelve a cargar
      const clave = JSON.stringify([v.consulta, movil, v.escena]);
      if (v.modelo || clave !== cargada) {
        cargada = null; await cdp('Emulation.setTouchEmulationEnabled', { enabled: movil });
        await cdp('Page.navigate', { url: 'about:blank' });
        await cdp('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/features/boqueron/${v.consulta}` });
        await hasta(`window.__juego || !(document.getElementById('cRe')?.hidden ?? true)`, 90000);
        if (!await evalua('!!window.__juego')) throw Error('el juego no cargó: ' + await evalua(`document.getElementById('cEst').textContent`));
        cargada = v.modelo ? null : clave;
      }
      let info = {};
      if (v.escena) {
        if (!v.modelo) await hasta(`document.getElementById('carga').hidden`, 10000);
        if (v.js) { const r = await evalua(v.js); if (r !== undefined && r !== null) info.js = r; }
        if (v.hasta) await hasta(v.hasta, 45000);
        if (v.espera) await duerme(v.espera);
      } else {
        await evalua(`(() => { let e = document.getElementById('solo-vista'); if (!e) { e = document.createElement('style'); e.id = 'solo-vista'; document.head.append(e); } e.textContent = ${JSON.stringify(v.interfaz ? '#carga{display:none!important}' : 'body *:not(#vista){visibility:hidden!important}#vista{visibility:visible!important}')}; })()`);
        info = await evalua(`(${posa})(${JSON.stringify(v)})`);
        if (info.cenital) info.metrosPorPixel = +(2 * v.alto * Math.tan(info.fov * Math.PI / 360) / v.altura).toFixed(4);
        delete info.cenital; delete info.fov;
        if (info.triangulos > 1.5e6 || info.dibujos > 750) info.aviso = 'pasa el límite de 1,5 M de triángulos o 750 dibujos';
      }
      const foto = async quality => Buffer.from((await cdp('Page.captureScreenshot', { format: v.formato, ...(quality && { quality }) })).data, 'base64');
      let d = await foto(v.formato === 'webp' ? 85 : 0);
      if (v.formato === 'webp') for (let q = 75; d.length > PESO && q >= 35; q -= 10) d = await foto(q);
      const archivo = path.join(salida, `${v.nombre}.${v.formato}`); fs.writeFileSync(archivo, d);
      console.log(JSON.stringify({ archivo, kb: Math.round(d.length / 1024), seg: +((Date.now() - t0) / 1000).toFixed(1), ...info }));
    } catch (e) { falla(`${v.nombre}: ${e.message}`); if (ws.readyState !== WebSocket.OPEN) break; }
  }
} catch (e) { falla(e.message); } finally {
  if (ws?.readyState === WebSocket.OPEN) await Promise.race([cdp('Browser.close').catch(() => {}), duerme(3000)]);
  await Promise.race([cerrado, duerme(3000)]); nav.kill(); srv.close(); srv.closeAllConnections();
  try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows puede tener el perfil ocupado; queda en la carpeta temporal */ }
}
process.exit(mal);
