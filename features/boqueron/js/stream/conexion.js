// Conexiones de Boquerón con TikTok LIVE (Euler Stream), Sala del Live y el simulador.
// Sin three ni DOM: WebSocket y temporizadores se inyectan para probarlo con node.
import { crearNormalizador } from './eventos.js';
import { crearSimulador } from './simulador.js';

const URL_EULER = 'wss://ws.eulerstream.com';
const URL_SALA = 'ws://localhost:3000';
const REINTENTO_LARGO = 30000;
const REINTENTO_CORTO = 5000;

const CODIGOS_CORTOS = new Set([1011, 1012, 4408, 4555, 4556, 4557]);
const CODIGOS_ERROR = new Set([4400, 4401, 4403]);

const TEXTOS_ERROR = {
  4400: 'El canal no es válido. Revisa el @ del canal.',
  4401: 'La clave de Euler fue rechazada. Revisa la clave en Modo stream.',
  4403: 'Euler rechazó la conexión. Revisa el canal y la clave.',
};

const TIPOS = new Set(['entra', 'comentario', 'tap', 'regalo', 'espectadores']);
const SEGMENTADOR = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter('es', { granularity: 'grapheme' })
  : null;

function cuentaGrafemas(texto) {
  if (!SEGMENTADOR) return Array.from(texto).length;
  let n = 0;
  for (const _ of SEGMENTADOR.segment(texto)) n++;
  return n;
}

/** Valida un evento ya normalizado que llega de Sala del Live. */
function eventoValido(ev) {
  if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return false;
  if (!TIPOS.has(ev.tipo)) return false;
  if (ev.tipo === 'espectadores') {
    return typeof ev.total === 'number' && Number.isFinite(ev.total) && ev.total >= 0;
  }
  if (typeof ev.id !== 'string' || !ev.id || ev.id.startsWith('@')) return false;
  if (typeof ev.nombre !== 'string' || !ev.nombre.trim() || cuentaGrafemas(ev.nombre) > 40) return false;
  if (typeof ev.foto !== 'string' || (ev.foto !== '' && !ev.foto.startsWith('https://'))) return false;
  if (ev.tipo === 'entra') return true;
  if (ev.tipo === 'comentario') return typeof ev.texto === 'string';
  if (ev.tipo === 'tap') return Number.isInteger(ev.cantidad) && ev.cantidad >= 1;
  if (ev.tipo === 'regalo') {
    return typeof ev.regalo === 'string' && ev.regalo.length > 0 &&
      typeof ev.diamantes === 'number' && Number.isFinite(ev.diamantes) && ev.diamantes >= 0 &&
      Number.isInteger(ev.cantidad) && ev.cantidad >= 1;
  }
  return false;
}

/**
 * Abre una conexión con la fuente indicada.
 * Devuelve { cierra() }; tras cerrar no emite más eventos ni estados ni reconecta.
 */
export function conecta({
  fuente, canal, clave, url, base = 0, alEvento, alEstado, alMensaje,
  WS = globalThis.WebSocket,
  espera = (fn, ms) => globalThis.setTimeout(fn, ms),
} = {}) {
  const normaliza = crearNormalizador();
  let cerrado = false;
  let socket = null;
  let temporizador = null;
  let simulado = null;
  let abrir = null;

  const avisa = (estado, texto) => {
    if (!cerrado && typeof alEstado === 'function') alEstado({ estado, texto });
  };
  const emite = ev => {
    if (!cerrado && ev && typeof alEvento === 'function') alEvento(ev);
  };

  function escucha(ws, tipo, fn) {
    if (typeof ws.addEventListener === 'function') ws.addEventListener(tipo, fn);
    else ws[`on${tipo}`] = fn;
  }

  function recibeEuler(dato, alTramaValida) {
    let marco;
    try { marco = JSON.parse(dato); } catch { return; }
    if (!marco || typeof marco !== 'object' || Array.isArray(marco)) return;
    const conMensajes = Array.isArray(marco.messages);
    const suelto = typeof marco.type === 'string';
    if (!conMensajes && !suelto) return;
    if (typeof alTramaValida === 'function') alTramaValida();
    if (conMensajes) {
      for (const m of marco.messages) {
        if (!m || typeof m !== 'object') continue;
        const ev = normaliza(m.type, m.data);
        if (alMensaje) alMensaje(m.type, m.data, ev);
        if (ev) emite(ev);
      }
      return;
    }
    const ev = normaliza(marco.type, marco.data);
    if (alMensaje) alMensaje(marco.type, marco.data, ev);
    if (ev) emite(ev);
  }

  function recibeSala(dato) {
    let marco;
    try { marco = JSON.parse(dato); } catch { return; }
    if (!marco || typeof marco !== 'object' || marco.type !== 'evento') return;
    if (!eventoValido(marco.evento)) return;
    emite(marco.evento);
  }

  function programaReintento(ms, motivo) {
    if (cerrado || temporizador !== null) return;
    avisa('esperando', `${motivo} Reintentando en ${ms / 1000} s…`);
    temporizador = espera(() => {
      temporizador = null;
      if (cerrado) return;
      abrir();
    }, ms);
  }

  function alCerrar(codigo) {
    const code = Number(codigo);
    if (CODIGOS_ERROR.has(code)) {
      avisa('error', TEXTOS_ERROR[code]);
      return;
    }
    if (CODIGOS_CORTOS.has(code)) {
      programaReintento(REINTENTO_CORTO, 'La conexión se interrumpió.');
      return;
    }
    programaReintento(REINTENTO_LARGO, code === 4404 ? 'El live no está disponible.' : 'Se perdió la conexión.');
  }

  function abreSocket(direccion, esEuler) {
    if (cerrado) return;
    let ws;
    try {
      ws = new WS(direccion);
    } catch {
      if (esEuler) programaReintento(REINTENTO_LARGO, 'No se pudo abrir la conexión.');
      else avisa('error', 'No se pudo abrir la conexión a Sala del Live.');
      return;
    }
    socket = ws;
    // Euler abre el socket antes de validar la clave o el live: 'conectado' se anuncia
    // recién con la primera trama JSON válida de este socket.
    let anunciado = false;

    escucha(ws, 'open', () => {
      if (cerrado || socket !== ws) return;
      if (!esEuler) {
        avisa('conectado', 'Conectado a Sala del Live');
        try { ws.send(JSON.stringify({ type: 'hello', role: 'carrera' })); } catch { /* se cerró */ }
      }
    });

    escucha(ws, 'message', ev => {
      if (cerrado || socket !== ws) return;
      const dato = ev && ev.data;
      if (typeof dato !== 'string') return;
      if (esEuler) {
        recibeEuler(dato, () => {
          if (anunciado) return;
          anunciado = true;
          avisa('conectado', `Conectado al live de @${canal || ''}`);
        });
      } else {
        recibeSala(dato);
      }
    });

    escucha(ws, 'close', ev => {
      if (cerrado || socket !== ws) return;
      socket = null;
      alCerrar(ev && ev.code);
    });

    escucha(ws, 'error', () => { /* el cierre o el reintento lo resuelven */ });
  }

  if (fuente === 'euler') {
    abrir = () => {
      if (cerrado) return;
      avisa('conectando', `Conectando al live de @${canal || ''}…`);
      const parametros = new URLSearchParams({ uniqueId: canal ?? '', apiKey: clave ?? '' });
      abreSocket(`${URL_EULER}?${parametros}`, true);
    };
    abrir();
  } else if (fuente === 'sala') {
    abrir = () => {
      if (cerrado) return;
      avisa('conectando', 'Conectando a Sala del Live…');
      abreSocket(url || URL_SALA, false);
    };
    abrir();
  } else if (fuente === 'simulador') {
    simulado = crearSimulador({ alEvento: ev => emite(ev), base });
    avisa('conectado', 'Simulador');
  } else {
    avisa('error', 'Fuente desconocida.');
  }

  return {
    cierra() {
      if (cerrado) return;
      cerrado = true;
      if (temporizador !== null) {
        try { globalThis.clearTimeout(temporizador); } catch { /* nada */ }
        temporizador = null;
      }
      if (simulado) {
        simulado.cierra();
        simulado = null;
      }
      const ws = socket;
      socket = null;
      if (ws) {
        try { ws.close(); } catch { /* ya estaba cerrado */ }
      }
    },
  };
}
