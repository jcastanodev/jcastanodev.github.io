// Integración del modo stream de Boquerón: conexión, pantalla, configuración,
// menú en vivo, historial por canal y coordinación con juego.js.
import { crearCarrera } from './carrera.js';
import { crearDirector } from './director.js';
import { crearCorredores } from './corredores.js';
import { crearTomas } from './tomas.js';
import { conecta } from './conexion.js';
import { VEHICULOS } from '../garaje.js';
import * as THREE from 'three';

const CLAVE_CONFIG = 'boqueron-stream';
const PREFIJO_HISTORIAL = 'boqueron-stream-historial-';
const INICIO_STREAM = 34;
const CADA_GUARDADO = 5;
const CADA_UI = .25;
const RETENCION_MIN = 10; // minutos que se guardan los puntos de quien sale
const QUIETO_MIN = 5;
const MAX_AVISOS = 4;
const SALE = { tipo: 'sale', corto: 'sale' };
const DURA_AVISO = 7000, DURA_REGALO = 11000;
const NOMBRES_DEMO = [
  'Ana', 'Beto', 'Carla', 'Dani', 'Elena', 'Fer', 'Gabi', 'Hugo',
  'Iris', 'Juan', 'Karla', 'Luis', 'Majo', 'Nico', 'Oli', 'Paco',
  'Quique', 'Rosa', 'Sofi', 'Tato', 'Uli', 'Vale', 'Willy', 'Xime', 'Yago', 'Zoe',
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function leeLocal(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function escribeLocal(k, v) {
  try { localStorage.setItem(k, v); } catch { /* almacenamiento bloqueado o lleno */ }
}
function leerConfig() {
  const crudo = leeLocal(CLAVE_CONFIG);
  if (!crudo) return {};
  try {
    const o = JSON.parse(crudo);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch { return {}; }
}
function escribeConfig(datos) {
  escribeLocal(CLAVE_CONFIG, JSON.stringify(datos));
}

/** Acepta @usuario, usuario o un enlace de perfil/live de TikTok. Devuelve el usuario sin @ o ''. */
function normalizaCanal(entrada) {
  const texto = String(entrada ?? '').trim();
  if (!texto) return '';
  let valor = texto;
  const enlace = texto.match(/(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([^/?#\s]+)/i);
  if (enlace) valor = enlace[1];
  else valor = texto.replace(/^@+/, '');
  return /^[A-Za-z0-9._]{2,24}$/.test(valor) ? valor : '';
}

function nombreDemo(i) {
  const base = NOMBRES_DEMO[i % NOMBRES_DEMO.length];
  return i < NOMBRES_DEMO.length ? base : `${base} ${i + 1}`;
}

function colorCss(color) {
  const n = Number.isInteger(color) && color >= 0 && color <= 0xffffff ? color : 0xffffff;
  return '#' + n.toString(16).padStart(6, '0');
}

export function crearStream(deps) {
  const $id = id => document.getElementById(id);
  const ui = {
    dStream: $id('dStream'), sFuente: $id('sFuente'), sCanal: $id('sCanal'), sClave: $id('sClave'),
    sClaveFila: $id('sClaveFila'), sOlvidar: $id('sOlvidar'), sLimite: $id('sLimite'),
    sLimiteAyuda: $id('sLimiteAyuda'), sError: $id('sError'), sAviso: $id('sAviso'),
    sEmpezar: $id('sEmpezar'), sProbar: $id('sProbar'), sCerrar: $id('sCerrar'),
    streamHud: $id('streamHud'), stEstadoCaja: $id('stEstadoCaja'), stEstado: $id('stEstado'),
    stEstadoDetalle: $id('stEstadoDetalle'), stErrorCaja: $id('stErrorCaja'), stErrorTexto: $id('stErrorTexto'),
    stConfig: $id('stConfig'), stSin: $id('stSin'), stSinSub: $id('stSinSub'),
    stCajaTabla: $id('stCajaTabla'), stFilas: $id('stFilas'), stCupo: $id('stCupo'),
    stCola: $id('stCola'), stCorto: $id('stCorto'), stEventos: $id('stEventos'), stCaida: $id('stCaida'), stMenu: $id('stMenu'), stOcultar: $id('stOcultar'),
    dStreamMenu: $id('dStreamMenu'), smCanal: $id('smCanal'), smLimite: $id('smLimite'),
    smAviso: $id('smAviso'), smSeguir: $id('smSeguir'), smNueva: $id('smNueva'), smSalir: $id('smSalir'),
    smGente: $id('smGente'), smVacio: $id('smVacio'), smQuietos: $id('smQuietos'), smRetencion: $id('smRetencion'), smCuenta: $id('smCuenta'), smAjuste: $id('smAjuste'), smAforo: $id('smAforo'), smRegistro: $id('smRegistro'), smRegistroVacio: $id('smRegistroVacio'), smCopiar: $id('smCopiar'), smTipos: $id('smTipos'),
  };
  const filas = [];
  for (let i = 0; i < 5; i++) {
    const tr = document.createElement('tr'), tdN = document.createElement('td');
    const tdNombre = document.createElement('td'), tdPts = document.createElement('td');
    tr.append(tdN, tdNombre, tdPts);
    ui.stFilas.append(tr);
    filas.push({ tr, tdN, tdNombre, tdPts });
  }

  let activo = false;
  let carrera = null, director = null, corredores = null, tomas = null, conexion = null;
  let fuenteActual = '', canalActual = '', canalHistorial = '';
  let limiteActual = deps.movil ? 10 : 20;
  let inicioActual = INICIO_STREAM;
  let focoId = null, focoCorredor = null, focoToma = 'persecucion', corteCam = true, estadoCamIniciada = false;
  let estadoConexion = { estado: 'conectando', texto: 'Conectando…' };
  const avisos = [], porId = new Map(); // lo que se ve en la lista de eventos y junto a cada nombre
  const filasGente = new Map(); let tGente = 0;
  let vehOculto = null, mallasVeh = [], traficoVisible = null, metaAnterior = null;
  let tUI = 0, dirty = false, tGuardado = 0, tLimite = 0;
  let relleno = null;
  const estFaro = { v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false };
  const vRelleno = new THREE.Vector3(), vDirRelleno = new THREE.Vector3();

  function limitePorDefecto() { return deps.movil ? 10 : 20; }

  function creaVelocidad() {
    let actual = null, sAnt = 0;
    return s => {
      let kMax = 0;
      for (let q = 0; q < 60; q += 10) kMax = Math.max(kMax, Math.abs(deps.via(s + q).k));
      const objetivo = Math.max(9, Math.min(25, Math.sqrt(6.2 / (kMax + 1e-4))));
      if (actual === null || s < sAnt - 1 || s > sAnt + 500) actual = objetivo;
      else {
        const ds = Math.max(0, s - sAnt);
        actual += (objetivo - actual) * (1 - Math.exp(-ds / 35));
      }
      sAnt = s;
      return actual;
    };
  }

  function marcaUI() { dirty = true; }

  const cifra = n => Number(n || 0).toLocaleString('es-CO');
  let espectadores = null;
  // Últimos mensajes que llegaron de TikTok, para saber si algo no llegó o llegó sin usuario.
  const registro = [], tipos = new Map(); // tipos: cuántos llegaron de cada uno y el último, tal como vino
  function anota(tipo, data, ev) {
    if (typeof tipo !== 'string') return;
    if (tipos.has(tipo) || tipos.size < 60) tipos.set(tipo, { n: (tipos.get(tipo)?.n || 0) + 1, data });
    if (ev?.tipo === 'espectadores') return;
    const deInteres = ev || /Like|Chat|Gift|Member|Social|Barrage/.test(tipo);
    if (!deInteres) return;
    registro.push({ hora: new Date().toLocaleTimeString('es-CO'), tipo: tipo.replace(/^Webcast|Message$/g, ''), quien: ev ? ev.nombre : '', id: ev?.id, hizo: ev ? ev.tipo + (ev.tipo === 'tap' ? ` ×${ev.cantidad}` : '') : 'no se usó', ...(ev ? {} : { crudo: JSON.stringify(data)?.slice(0, 1500) }) });
    if (registro.length > 60) registro.shift();
  }
  function pintaRegistro() {
    ui.smRegistroVacio.hidden = tipos.size > 0; ui.smCopiar.hidden = !tipos.size;
    ui.smTipos.textContent = tipos.size ? 'Recibidos: ' + [...tipos].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k.replace(/^Webcast|Message$/g, '')} ${v.n}`).join(', ') : '';
    ui.smRegistro.replaceChildren(...registro.slice(-15).reverse().map(r => { const li = document.createElement('li'); li.textContent = `${r.hora} · ${r.quien || r.tipo} · ${r.hizo}`; return li; }));
  }
  const conAjuste = () => leerConfig().ajuste !== false;
  const retencionMin = () => { const n = Number(leerConfig().retencion); return [5, 10, 30, 60].includes(n) ? n : RETENCION_MIN; };

  /** Textos de un evento: `largo` para la lista y `corto` para la tarjeta del corredor. null si no hay nada que contar. */
  function describe(ev, r, suma, cantidad) {
    const gana = suma ? `+${cifra(suma)}` : '';
    if (ev.tipo === 'comentario') return { largo: ev.texto ? `comentó: ${ev.texto}` : 'comentó', corto: `${gana} comentó`, gana };
    if (ev.tipo === 'tap') { const n = `${cifra(cantidad)} tap${cantidad === 1 ? '' : 's'}`; return { largo: `dio ${n}`, corto: cantidad === suma ? `+${n}` : `${gana} taps`, gana }; }
    if (ev.tipo === 'regalo') { const q = ev.regalo || 'un regalo'; return { largo: `regaló ${q}${cantidad > 1 ? ` ×${cifra(cantidad)}` : ''}`, corto: `${gana} ${q}`.trim(), gana }; }
    if (ev.tipo !== 'entra' || !r.llega) return null; // ya estaba: TikTok repite las entradas
    if (r.llega === 'vuelve') return { largo: `volvió con ${cifra(r.total)} punto${r.total === 1 ? '' : 's'}`, corto: 'volvió', gana: '' };
    return { largo: r.enCola ? 'entró a la cola' : 'entró a la carrera', corto: 'entró', gana: '' };
  }

  function avisaEvento(ev, r, ahora) {
    // Los taps llegan en ráfagas: lo mismo de la misma persona se suma en un solo aviso.
    let a = avisos.find(x => x.id === ev.id && x.tipo === ev.tipo && (ev.tipo !== 'regalo' || x.regalo === ev.regalo));
    const suma = (a ? a.suma : 0) + r.puntos, cantidad = (a ? a.cantidad : 0) + (ev.cantidad || 1);
    const d = describe(ev, r, suma, cantidad);
    if (!d) return;
    if (a) { avisos.splice(avisos.indexOf(a), 1); }
    else {
      const li = document.createElement('li'), texto = document.createElement('span'), nombre = document.createElement('b'), que = document.createElement('span'), puntos = document.createElement('strong');
      li.dataset.tipo = ev.tipo; texto.append(nombre, ' ', que); li.append(texto, puntos);
      a = { id: ev.id, tipo: ev.tipo, regalo: ev.regalo, li, nombre, que, puntos };
    }
    Object.assign(a, { suma, cantidad, corto: d.corto, hasta: ahora + (ev.tipo === 'regalo' ? DURA_REGALO : DURA_AVISO) });
    a.nombre.textContent = ev.nombre || ev.id;
    a.que.textContent = d.largo + (r.enCola && ev.tipo !== 'entra' ? ' (en cola)' : '');
    a.puntos.textContent = d.gana;
    avisos.push(a);
    ui.stEventos.prepend(a.li); // el más nuevo arriba
    porId.set(ev.id, a);
    while (avisos.length > MAX_AVISOS) { const k = avisos.findIndex(x => x.tipo !== 'regalo'); avisos.splice(k < 0 || k === avisos.length - 1 ? 0 : k, 1)[0].li.remove(); }
  }

  function venceAvisos(ahora) {
    for (let i = avisos.length - 1; i >= 0; i--) if (ahora >= avisos[i].hasta) avisos.splice(i, 1)[0].li.remove();
    for (const [id, a] of porId) if (ahora >= a.hasta) porId.delete(id);
  }

  function limpiaEventos() { avisos.length = 0; porId.clear(); ui.stEventos.textContent = ''; }

  function procesarEvento(ev, ahora, precarga = false) {
    if (!ev || !carrera) return;
    if (ev.tipo === 'espectadores') {
      espectadores = ev.total;
      carrera.ponEspectadores(ev.total, ahora);
      for (const u of ev.presentes || []) procesarEvento({ tipo: 'entra', lista: true, ...u }, ahora);
      return;
    }
    const r = carrera.evento(ev, ahora);
    if (!precarga) {
      if (!ev.lista) director.interaccion(ev.id, ev.tipo, ahora);
      if (r.llega === 'vuelve') r.total = carrera.gente(ahora).find(p => p.id === ev.id)?.puntos || 0;
      avisaEvento(ev, r, ahora);
    }
    marcaUI();
  }

  function guardarHistorial() {
    if (!carrera || !canalHistorial || fuenteActual === 'simulador') return;
    try { escribeLocal(PREFIJO_HISTORIAL + encodeURIComponent(canalHistorial), JSON.stringify(carrera.exporta(Date.now()))); } catch { /* nada */ }
  }

  function pintaUI() {
    if (!ui.streamHud) return;
    const pista = carrera ? carrera.pista : [];
    const cola = carrera ? carrera.cola : [];
    const vacia = pista.length === 0;

    const est = estadoConexion.estado || 'conectando';
    let etiqueta = 'Conectando', detalle = estadoConexion.texto || '';
    if (est === 'esperando') { etiqueta = 'Esperando el live'; }
    else if (est === 'error') {
      etiqueta = /clave/i.test(estadoConexion.texto || '') ? 'Error de clave' : 'Error de conexión';
      detalle = estadoConexion.texto || 'No se pudo conectar.';
    } else if (est === 'conectado') {
      etiqueta = 'Conectado';
      detalle = fuenteActual === 'simulador' ? 'Sin live (simulador)'
        : fuenteActual === 'sala' ? 'Sala del Live'
          : canalActual ? `Live de @${canalActual}` : 'Live conectado';
    } else if (est === 'conectando') {
      etiqueta = 'Conectando';
    }
    ui.stEstadoCaja.dataset.estado = est;
    ui.stEstado.textContent = etiqueta;
    if (est === 'error') {
      ui.stEstadoDetalle.textContent = '';
      ui.stEstadoDetalle.hidden = true;
      ui.stErrorTexto.textContent = detalle;
      ui.stErrorCaja.hidden = false;
    } else {
      ui.stEstadoDetalle.textContent = detalle;
      ui.stEstadoDetalle.hidden = !detalle;
      ui.stErrorCaja.hidden = true;
    }

    ui.stCorto.textContent = `${pista.length}/${limiteActual}` + (cola.length ? ` · ${cola.length} en cola` : ' en pista');
    ui.stCaida.textContent = est === 'conectado' ? '' : detalle || etiqueta;
    ui.stSin.hidden = !vacia;
    ui.stSinSub.hidden = !vacia;
    ui.stCajaTabla.hidden = vacia;
    if (!vacia) {
      const top = pista.slice(0, 5);
      for (let i = 0; i < 5; i++) {
        const fila = filas[i], c = top[i];
        fila.tr.hidden = !c;
        if (!c) continue;
        fila.tdN.textContent = String(i + 1);
        fila.tdNombre.textContent = c.nombre || c.id || '?';
        fila.tdPts.textContent = cifra(c.puntos);
      }
      ui.stCupo.textContent = `${pista.length} / ${limiteActual} corredores` + (cola.length ? ` · ${cola.length} en cola` : '');
      if (!cola.length) ui.stCola.textContent = 'En cola: nadie';
      else {
        const primeros = cola.slice(0, 3).map(x => `${x.nombre || x.id} (${cifra(x.puntos)})`).join(', ');
        ui.stCola.textContent = `Próximos en cola: ${primeros}${cola.length > 3 ? ` +${cola.length - 3} más` : ''}`;
      }
    }
  }

  function actualizaFuenteConfig() {
    const esEuler = ui.sFuente.value === 'euler';
    if (ui.sClaveFila) ui.sClaveFila.hidden = !esEuler;
    if (ui.sLimiteAyuda) {
      ui.sLimiteAyuda.textContent = 'De 1 a 100. Un número alto pide un PC más potente: si se ve lento, bájalo.';
    }
  }

  function pintaConfig() {
    const cfg = leerConfig();
    const fuente = cfg.fuente === 'sala' ? 'sala' : 'euler';
    ui.sFuente.value = fuente;
    ui.sCanal.value = typeof cfg.canal === 'string' ? cfg.canal : '';
    ui.sClave.value = typeof cfg.clave === 'string' ? cfg.clave : '';
    const lim = Number(cfg.limite);
    ui.sLimite.value = String(Number.isInteger(lim) && lim >= 1 && lim <= 100 ? lim : limitePorDefecto());
    ui.sError.textContent = '';
    ui.sError.hidden = true;
    ui.sAviso.textContent = '';
    actualizaFuenteConfig();
  }

  function abrirConfig() {
    pintaConfig();
    if (!ui.dStream.open) ui.dStream.showModal();
    if (!ui.sCanal.value) ui.sCanal.focus();
    else if (ui.sFuente.value === 'euler' && !ui.sClave.value) ui.sClave.focus();
    else ui.sEmpezar.focus();
  }

  function errorConfig(texto) {
    ui.sError.textContent = texto;
    ui.sError.hidden = false;
  }

  /** Guarda lo escrito tal como está, para que recargar la página no obligue a llenarlo otra vez. */
  function guardaFormulario() {
    const datos = leerConfig();
    datos.fuente = ui.sFuente.value === 'sala' ? 'sala' : 'euler';
    datos.canal = ui.sCanal.value.trim();
    const clave = ui.sClave.value.trim();
    if (clave) datos.clave = clave; else delete datos.clave;
    const limite = Number(ui.sLimite.value);
    if (Number.isInteger(limite) && limite >= 1 && limite <= 100) datos.limite = limite;
    escribeConfig(datos);
  }

  function validarYArrancar(fuenteForzada) {
    ui.sError.hidden = true;
    ui.sError.textContent = '';
    const fuente = fuenteForzada || (ui.sFuente.value === 'sala' ? 'sala' : 'euler');
    const limite = Number(ui.sLimite.value);
    if (!Number.isInteger(limite) || limite < 1 || limite > 100) {
      errorConfig('Escribe un límite entre 1 y 100 corredores.');
      ui.sLimite.focus();
      return;
    }
    const canalTexto = ui.sCanal.value.trim();
    const canal = normalizaCanal(canalTexto);
    if (fuente === 'euler' && !canal) {
      errorConfig('Escribe un @ de canal válido (de 2 a 24 letras, números, puntos o guiones bajos) o pega el enlace de tu live.');
      ui.sCanal.focus();
      return;
    }
    if (fuente === 'sala' && canalTexto && !canal) {
      errorConfig('El canal no es válido. Usa de 2 a 24 letras, números, puntos o guiones bajos.');
      ui.sCanal.focus();
      return;
    }
    const clave = ui.sClave.value.trim();
    if (fuente === 'euler' && !clave) {
      errorConfig('Falta la clave de Euler Stream.');
      ui.sClave.focus();
      return;
    }
    guardaFormulario();
    const d = ui.dStream;
    if (d.open) d.close();
    iniciar({
      fuente,
      canal: fuente === 'euler' ? canal : (canal || (fuente === 'sala' ? 'sala' : 'demo')),
      clave: fuente === 'euler' ? clave : '',
      limite,
      inicio: INICIO_STREAM,
      cantidadDemo: fuente === 'simulador' ? Math.min(limite, 12) : 0,
    });
  }

  function mostrarMenu() {
    if (!activo) return;
    const canalTxt = fuenteActual === 'simulador' ? 'Simulador (sin live)'
      : fuenteActual === 'sala' ? (canalActual && canalActual !== 'sala' ? `@${canalActual} · Sala del Live` : 'Sala del Live')
        : `@${canalActual}`;
    ui.smCanal.textContent = `Canal: ${canalTxt}`;
    ui.smLimite.value = String(limiteActual);
    ui.smAviso.textContent = '';
    ui.smRetencion.value = String(retencionMin()); ui.smAjuste.checked = conAjuste();
    filasGente.clear(); ui.smGente.textContent = '';
    pintaGente();
    clearInterval(tGente); tGente = setInterval(pintaGente, 1000);
    if (!ui.dStreamMenu.open) ui.dStreamMenu.showModal();
    ui.smSeguir.focus();
  }

  const hace = ms => { const s = Math.floor(ms / 1000); return s < 60 ? 'activo hace un momento' : `sin señales hace ${Math.floor(s / 60)} min`; };

  /** Lista para sacar o devolver corredores. El orden queda fijo al abrir el menú, para no mover el botón bajo el dedo. */
  function pintaGente() {
    if (!carrera) return;
    const lista = carrera.gente(performance.now()), vivos = new Set(lista.map(p => p.id)), orden = { pista: 0, cola: 1, fuera: 2 };
    for (const [id, f] of filasGente) if (!vivos.has(id)) { f.li.remove(); filasGente.delete(id); }
    lista.sort((a, b) => orden[a.lugar] - orden[b.lugar] || b.quieto - a.quieto);
    for (const p of lista) {
      let f = filasGente.get(p.id);
      if (!f) {
        const li = document.createElement('li'), datos = document.createElement('div'), nombre = document.createElement('b'), detalle = document.createElement('small'), boton = document.createElement('button');
        boton.type = 'button'; datos.append(nombre, detalle); li.append(datos, boton); ui.smGente.append(li);
        f = { li, nombre, detalle, boton, fuera: false };
        boton.addEventListener('click', () => { const t = performance.now(); if (f.fuera) carrera?.devolver(p.id, t); else carrera?.sacar(p.id, t); marcaUI(); pintaGente(); });
        filasGente.set(p.id, f);
      }
      f.fuera = p.lugar === 'fuera';
      f.li.classList.toggle('fuera', f.fuera);
      f.li.style.setProperty('--c', colorCss(p.color));
      f.nombre.textContent = p.nombre || p.id;
      f.detalle.textContent = `${cifra(p.puntos)} pts · ` + (f.fuera ? `${p.auto ? 'salió · ' : ''}se borra en ${Math.max(1, Math.ceil(p.vence / 60000))} min` : (p.lugar === 'cola' ? 'en cola · ' : '') + hace(p.quieto));
      f.boton.textContent = f.fuera ? 'Devolver' : 'Sacar';
      f.boton.setAttribute('aria-label', `${f.boton.textContent} a ${p.nombre || p.id}`);
    }
    pintaRegistro();
    const quietos = lista.filter(p => p.lugar !== 'fuera' && p.quieto >= QUIETO_MIN * 60000).length;
    ui.smQuietos.hidden = !quietos;
    ui.smQuietos.textContent = quietos === 1 ? `Sacar al que lleva ${QUIETO_MIN} min quieto` : `Sacar a los ${quietos} que llevan ${QUIETO_MIN} min quietos`;
    ui.smVacio.hidden = lista.length > 0;
    ui.smCuenta.textContent = `${lista.filter(p => p.lugar === 'pista').length} en pista`;
    ui.smAforo.textContent = espectadores === null ? 'Esperando el número de espectadores de TikTok.' : `Ahora hay ${cifra(espectadores)} espectador${espectadores === 1 ? '' : 'es'} en el live.`;
  }

  function cierraMenu() {
    clearInterval(tGente); tGente = 0;
    if (tLimite) {
      clearTimeout(tLimite); tLimite = 0;
      if (activo) cambiarLimiteEnVivo(ui.smLimite.value);
    }
    if (ui.dStreamMenu.open) ui.dStreamMenu.close();
  }

  function aplicaLimiteMenu() {
    if (tLimite) { clearTimeout(tLimite); tLimite = 0; }
    cambiarLimiteEnVivo(ui.smLimite.value);
  }

  function cambiarLimiteEnVivo(valor) {
    if (!activo || !carrera) return;
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      ui.smAviso.textContent = 'Escribe un número entre 1 y 100.';
      return;
    }
    limiteActual = n;
    carrera.ponLimite(n, performance.now());
    const prev = leerConfig();
    prev.limite = n;
    escribeConfig(prev);
    ui.smAviso.textContent = `Límite: ${n} corredor${n === 1 ? '' : 'es'}.`;
    marcaUI();
  }

  // El vehículo del jugador va sobre el corredor enfocado para prestarle las luces, sin verse. Se esconde por capas
  // y no con `visible`, porque el juego prende `piloto.visible` en cada cuadro.
  function escondeVeh(veh) {
    vehOculto = veh;
    veh.raiz.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { mallasVeh.push([o, o.layers.mask]); o.layers.set(31); } });
  }
  function muestraVeh() {
    for (const [o, capas] of mallasVeh) o.layers.mask = capas;
    mallasVeh = []; vehOculto = null;
  }

  function iniciar({ fuente = 'simulador', canal = '', clave = '', limite, inicio = INICIO_STREAM, cantidadDemo = 0 }) {
    if (activo) detener();
    fuenteActual = fuente;
    canalActual = canal;
    canalHistorial = fuente === 'simulador' ? (canal || 'demo') : (canal || (fuente === 'sala' ? 'sala' : 'euler'));
    limiteActual = clamp(Math.round(Number.isFinite(Number(limite)) ? Number(limite) : limitePorDefecto()), 1, 100);
    inicioActual = Number.isFinite(Number(inicio)) ? Number(inicio) : INICIO_STREAM;

    const historial = fuente === 'simulador' ? null : leeLocal(PREFIJO_HISTORIAL + encodeURIComponent(canalHistorial));
    carrera = crearCarrera({
      limite: limiteActual, largo: deps.LARGO, inicio: inicioActual,
      velocidad: creaVelocidad(), curva: s => deps.via(s).k,
      azar: Math.random, historial,
      retencion: retencionMin() * 60000, ahora: performance.now(), fecha: Date.now(),
    });
    carrera.ponAjuste(conAjuste()); espectadores = null;
    director = crearDirector({ azar: Math.random });
    tomas = crearTomas({
      via: deps.via, punto: deps.punto, suelo: deps.suelo,
      TUNEL: deps.TUNEL, LARGO: deps.LARGO, ANCHO: deps.ANCHO,
    });
    corredores = crearCorredores({
      escena: deps.escena, fabricas: VEHICULOS, coloca: deps.coloca, movil: deps.movil,
    });
    corredores.prepara?.();

    relleno = new THREE.PointLight(0xfff0dc, 0, 26, 1.2);
    deps.escena.add(relleno);

    metaAnterior = deps.metaActual();
    deps.ponMeta(inicioActual);

    escondeVeh(deps.getVeh());
    traficoVisible = deps.trafico.map(v => {
      const par = [v.g, v.g.visible];
      v.g.visible = false;
      return par;
    });
    estadoConexion = { estado: 'conectando', texto: 'Conectando…' };
    limpiaEventos(); registro.length = 0; tipos.clear();
    focoId = null; focoCorredor = null; focoToma = 'persecucion';
    corteCam = true; estadoCamIniciada = false;
    tUI = 0; dirty = false; tGuardado = 0;
    activo = true;

    deps.alEntrar();
    document.body.classList.add('modoStream');
    document.body.classList.remove('limpio');
    if (ui.streamHud) ui.streamHud.hidden = false;

    if (cantidadDemo > 0) {
      const ahora = performance.now();
      const n = Math.min(100, Math.floor(cantidadDemo));
      for (let i = 0; i < n; i++) {
        procesarEvento({ tipo: 'entra', id: `demo-${i}`, nombre: nombreDemo(i), foto: '' }, ahora, true);
      }
      for (let i = 0; i < n; i++) {
        const nombre = nombreDemo(i);
        if (i % 4 === 0) procesarEvento({ tipo: 'comentario', id: `demo-${i}`, nombre, foto: '', texto: '¡Vamos!' }, ahora, true);
        if (i % 7 === 0) procesarEvento({ tipo: 'tap', id: `demo-${i}`, nombre, foto: '', cantidad: 1 + (i % 5) }, ahora, true);
        if (i % 19 === 0) procesarEvento({ tipo: 'regalo', id: `demo-${i}`, nombre, foto: '', regalo: 'Rosa', diamantes: 5, cantidad: 1 }, ahora, true);
      }
    }

    conexion = conecta({
      fuente,
      canal: fuente === 'euler' ? canal : '',
      clave: fuente === 'euler' ? clave : undefined,
      base: cantidadDemo, alMensaje: anota,
      alEvento: ev => {
        if (!activo) return;
        procesarEvento(ev, performance.now(), false);
      },
      alEstado: est => {
        if (!activo) return;
        estadoConexion = { estado: (est && est.estado) || 'conectando', texto: (est && est.texto) || '' };
        if (estadoConexion.estado !== 'conectado') { espectadores = null; carrera.ponEspectadores(null); } // sin conexión el número ya no vale
        marcaUI();
      },
    });

    pintaUI();
    tUI = 0; dirty = false;
  }

  function detener() {
    if (tLimite) { clearTimeout(tLimite); tLimite = 0; }
    cierraMenu();
    if (ui.dStream && ui.dStream.open) ui.dStream.close();
    if (activo && carrera) guardarHistorial();
    if (conexion) { try { conexion.cierra(); } catch { /* nada */ } conexion = null; }
    if (corredores) { try { corredores.limpia(); } catch { /* nada */ } corredores = null; }
    if (tomas) { tomas.resetea(); tomas = null; }
    if (relleno) {
      try { deps.escena.remove(relleno); relleno.dispose(); } catch { /* nada */ }
      relleno = null;
    }
    muestraVeh();
    if (traficoVisible) {
      for (const [g, vis] of traficoVisible) { try { g.visible = vis; } catch { /* nada */ } }
      traficoVisible = null;
    }
    if (metaAnterior != null) { try { deps.ponMeta(metaAnterior); } catch { /* nada */ } metaAnterior = null; }
    try { deps.cam.fov = 62; deps.cam.updateProjectionMatrix(); } catch { /* nada */ }
    if (ui.streamHud) ui.streamHud.hidden = true;
    document.body.classList.remove('modoStream');
    limpiaEventos();
    carrera = null; director = null;
    focoId = null; focoCorredor = null; focoToma = 'persecucion';
    corteCam = true; estadoCamIniciada = false;
    activo = false; dirty = false; tUI = 0;
  }

  function paso(dt) {
    if (!activo || !carrera) return;
    const ahora = performance.now();
    carrera.paso(dt, ahora);
    const foco = director.paso(ahora, carrera.pista);
    if (foco) {
      if (foco.corte) corteCam = true;
      focoId = foco.id;
      focoToma = foco.toma;
    } else {
      focoId = null;
    }
    focoCorredor = focoId == null ? null : (carrera.pista.find(c => c.id === focoId) || null);
    venceAvisos(ahora);
    let enVia = carrera.pista, letreros = porId;
    if (carrera.saliendo.length) {
      enVia = [...carrera.pista, ...carrera.saliendo]; letreros = new Map(porId);
      for (const c of carrera.saliendo) letreros.set(c.id, SALE);
    }
    corredores.cuadro(enVia, dt, deps.cam, focoId, letreros);
    const veh = deps.getVeh();
    if (veh !== vehOculto) { muestraVeh(); escondeVeh(veh); } // cambiar la calidad arma otro vehículo
    const f = focoCorredor;
    if (f) deps.coloca(veh.raiz, f.s, f.d, f.a);
    else deps.coloca(veh.raiz, inicioActual - 6, 0, 0);
    estFaro.v = f ? f.v : 0; estFaro.inc = f ? f.inc : 0; estFaro.giro = f ? f.giro : 0;
    estFaro.a = f ? f.a : 0; estFaro.gas = !!f; estFaro.freno = false;
    veh.anima(estFaro, dt);

    tGuardado += dt;
    if (tGuardado >= CADA_GUARDADO) { tGuardado = 0; guardarHistorial(); }
    tUI += dt;
    if (dirty && tUI >= CADA_UI) {
      pintaUI();
      tUI = 0; dirty = false;
    }
  }

  function camara(dt, cam, pC) {
    if (!activo || !tomas) return;
    const c = focoCorredor || (carrera && carrera.pista.length ? carrera.pista[0] : null);
    const corte = corteCam || !estadoCamIniciada;
    tomas.cuadro({ toma: focoToma || 'persecucion', corte, dt, corredor: c, cam, pC, inicio: inicioActual });
    corteCam = false;
    estadoCamIniciada = true;
    const vertical = innerWidth < innerHeight;
    const fov = vertical ? 72 : 62;
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (relleno) {
      if (c) {
        deps.punto(c.s, c.d, 1, vRelleno);
        vDirRelleno.copy(cam.position).sub(vRelleno);
        const dist = vDirRelleno.length();
        if (dist > 1e-6) vDirRelleno.multiplyScalar(Math.min(5, dist * .6) / dist);
        else vDirRelleno.set(0, 0, 0);
        relleno.position.copy(vRelleno).add(vDirRelleno);
        relleno.position.y += 3;
        relleno.intensity = 45 * deps.noche();
      } else {
        relleno.intensity = 0;
      }
    }
  }

  function mapa(ctx, puntoEn) {
    if (!activo || !carrera || !ctx) return;
    const pista = carrera.pista;
    const uDe = s => (Number.isFinite(s) ? (((s % deps.LARGO) + deps.LARGO) % deps.LARGO) / deps.LARGO : 0);
    // El pelotón ocupa pocos metros de un circuito de 7 km: se separan un poco los
    // puntos por carril y por orden dentro del carril para que se vea cada color.
    const porCarril = new Map();
    for (const c of pista) {
      const k = Math.round((Number.isFinite(c.d) ? c.d : 0) * 10);
      if (!porCarril.has(k)) porCarril.set(k, []);
      porCarril.get(k).push(c);
    }
    const lugares = new Map();
    for (const lista of porCarril.values()) {
      const sep = lista.length > 1 ? Math.min(5, 32 / (lista.length - 1)) : 0;
      lista.forEach((c, j) => lugares.set(c.id, (j - (lista.length - 1) / 2) * sep));
    }
    const puntos = [];
    for (const c of pista) {
      const u = uDe(c.s);
      const [x, y] = puntoEn(u);
      const [x2, y2] = puntoEn(u + .002);
      let tx = x2 - x, ty = y2 - y;
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const along = lugares.get(c.id) || 0;
      const lane = clamp(Number.isFinite(c.d) ? c.d : 0, -2.7, 2.7) * 1.5;
      puntos.push({
        id: c.id, color: c.color,
        x: x + tx * along - ty * lane,
        y: y + ty * along + tx * lane,
      });
    }
    const radio = pista.length > 40 ? 2.1 : pista.length > 24 ? 2.5 : 2.9;
    for (const p of puntos) {
      if (p.id === focoId) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, radio, 0, Math.PI * 2);
      ctx.fillStyle = colorCss(p.color); ctx.fill();
      ctx.lineWidth = 1.1; ctx.strokeStyle = '#10201a'; ctx.stroke();
    }
    const f = puntos.find(p => p.id === focoId);
    if (f) {
      ctx.beginPath(); ctx.arc(f.x, f.y, radio + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = colorCss(f.color); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#10201a'; ctx.stroke();
      ctx.beginPath(); ctx.arc(f.x, f.y, radio + 4.6, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = '#ffc928'; ctx.stroke();
    }
  }

  function desconecta() {
    if (conexion) { try { conexion.cierra(); } catch { /* nada */ } conexion = null; }
  }

  function autoArranque() {
    let params;
    try { params = new URLSearchParams(location.search); } catch { return; }
    if (params.get('stream') !== 'demo') return;
    const crudoN = params.get('corredores');
    const n = crudoN == null || crudoN === '' ? 0 : clamp(Math.floor(Number(crudoN) || 0), 0, 100);
    const crudoInicio = params.get('inicio');
    let inicio = INICIO_STREAM;
    if (crudoInicio !== null && crudoInicio !== '') {
      const n = Number(crudoInicio);
      if (Number.isFinite(n)) inicio = ((n % deps.LARGO) + deps.LARGO) % deps.LARGO;
    }
    const limite = n > 0 ? Math.min(100, n) : limitePorDefecto();
    iniciar({ fuente: 'simulador', canal: 'demo', clave: '', limite, inicio, cantidadDemo: n });
  }

  // ---- interfaz
  if (ui.sFuente) {
    ui.sFuente.addEventListener('change', () => {
      actualizaFuenteConfig();
      guardaFormulario();
      ui.sError.hidden = true;
      ui.sAviso.textContent = '';
    });
  }
  ui.sCanal.addEventListener('input', () => { ui.sError.hidden = true; guardaFormulario(); });
  ui.sClave.addEventListener('input', () => { ui.sError.hidden = true; guardaFormulario(); });
  ui.sLimite.addEventListener('input', () => { ui.sError.hidden = true; guardaFormulario(); });
  ui.sEmpezar.addEventListener('click', () => validarYArrancar());
  ui.sProbar.addEventListener('click', () => validarYArrancar('simulador'));
  ui.sCerrar.addEventListener('click', () => { if (ui.dStream.open) ui.dStream.close(); });
  ui.sOlvidar.addEventListener('click', () => {
    const cfg = leerConfig();
    if ('clave' in cfg) delete cfg.clave;
    escribeConfig(cfg);
    ui.sClave.value = '';
    ui.sAviso.textContent = 'Clave olvidada en este navegador.';
  });
  ui.dStream.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') {
      e.preventDefault();
      ui.sEmpezar.click();
    }
  });
  ui.dStream.addEventListener('cancel', () => { ui.sError.hidden = true; });

  ui.stMenu.addEventListener('click', e => { mostrarMenu(); e.currentTarget.blur(); });
  ui.stOcultar.addEventListener('click', e => { e.currentTarget.blur(); if (deps.ocultar) deps.ocultar(); });
  ui.stConfig.addEventListener('click', e => {
    e.currentTarget.blur();
    if (activo) deps.salirPortada();
    abrirConfig();
  });
  ui.smLimite.addEventListener('input', () => {
    if (tLimite) clearTimeout(tLimite);
    tLimite = setTimeout(() => { tLimite = 0; cambiarLimiteEnVivo(ui.smLimite.value); }, 300);
  });
  ui.smLimite.addEventListener('change', aplicaLimiteMenu);
  ui.dStreamMenu.addEventListener('close', () => { clearInterval(tGente); tGente = 0; });
  ui.smRetencion.addEventListener('change', () => {
    const n = Number(ui.smRetencion.value), cfg = leerConfig();
    cfg.retencion = n; escribeConfig(cfg);
    if (carrera) { carrera.ponRetencion(n * 60000); pintaGente(); }
  });
  ui.smAjuste.addEventListener('change', () => {
    const cfg = leerConfig(); cfg.ajuste = ui.smAjuste.checked; escribeConfig(cfg);
    carrera?.ponAjuste(cfg.ajuste);
  });
  ui.smCopiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(JSON.stringify({ registro, tipos: [...tipos].map(([tipo, v]) => ({ tipo, n: v.n, ultimo: JSON.stringify(v.data)?.slice(0, 1500) })) }, null, 1)); ui.smCopiar.textContent = 'Copiado'; }
    catch { ui.smCopiar.textContent = 'No se pudo copiar'; }
    setTimeout(() => { ui.smCopiar.textContent = 'Copiar registro'; }, 1500);
  });
  ui.smQuietos.addEventListener('click', () => {
    if (!carrera) return;
    const t = performance.now();
    for (const p of carrera.gente(t)) if (p.lugar !== 'fuera' && p.quieto >= QUIETO_MIN * 60000) carrera.sacar(p.id, t);
    marcaUI(); pintaGente();
  });
  ui.smSeguir.addEventListener('click', () => cierraMenu());
  ui.smNueva.addEventListener('click', () => {
    if (!activo || !carrera) return;
    carrera.nuevaCarrera();
    limpiaEventos();
    marcaUI();
    cierraMenu();
  });
  ui.smSalir.addEventListener('click', () => {
    cierraMenu();
    if (activo) deps.salirPortada();
  });

  const botonPortada = $id('btnStream');
  if (botonPortada) botonPortada.addEventListener('click', e => { e.currentTarget.blur(); abrirConfig(); });

  return {
    abrirConfig, autoArranque, paso, camara, mapa, detener, desconecta,
    salir() { if (activo) deps.salirPortada(); },
    get activo() { return activo; },
    get pista() { return carrera ? carrera.pista : []; },
    get cola() { return carrera ? carrera.cola : []; },
    get foco() { return focoCorredor; },
    get focoId() { return focoId; },
    get toma() { return focoToma; },
    evento(ev) { procesarEvento(ev, performance.now()); }, // para pruebas
    get fuente() { return fuenteActual; },
    get canal() { return canalActual; },
    get limite() { return limiteActual; },
    get carrera() { return carrera; },
    get director() { return director; },
    get corredores() { return corredores; },
    get tomas() { return tomas; },
  };
}
