// Pruebas de conexiones y simulador de Boquerón (sin dependencias).
import assert from 'node:assert/strict';
import { conecta } from '../js/stream/conexion.js';
import { crearSimulador } from '../js/stream/simulador.js';

let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };
const igual = (a, b, msg) => { assert.deepEqual(a, b, msg); pasos++; };
const esperaMs = ms => new Promise(r => setTimeout(r, ms));

class WSfalso {
  static todas = [];
  constructor(url) {
    this.url = url;
    this.eventos = {};
    this.enviados = [];
    this.cerrado = false;
    WSfalso.todas.push(this);
  }
  addEventListener(tipo, fn) { (this.eventos[tipo] ??= []).push(fn); }
  dispara(tipo, ev = {}) { for (const fn of this.eventos[tipo] || []) fn(ev); }
  abrir() { this.dispara('open', {}); }
  recibe(dato) {
    const data = typeof dato === 'string' ? dato : JSON.stringify(dato);
    this.dispara('message', { data });
  }
  cerrar(code = 1000) { this.cerrado = true; this.dispara('close', { code }); }
  send(texto) { this.enviados.push(texto); }
  close() { this.cerrado = true; }
}

function colaEspera() {
  const pendientes = [];
  const espera = (fn, ms) => {
    const item = { fn, ms };
    pendientes.push(item);
    return item;
  };
  return { espera, pendientes };
}

const CLAVE = 'clave-super-secreta-123';

// 1. Euler: URL con URLSearchParams, estados, tramas múltiples, suelta, dañada y cierre silencioso.
{
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [], eventos = [];
  const c = conecta({
    fuente: 'euler', canal: '@boqueron', clave: CLAVE + '+/=&', WS: WSfalso, espera,
    alEvento: e => eventos.push(e), alEstado: s => estados.push(s),
  });
  ok(estados.length === 1 && estados[0].estado === 'conectando', 'estado inicial conectando');
  ok(WSfalso.todas.length === 1, 'abre un WebSocket');
  const ws = WSfalso.todas[0];
  const u = new URL(ws.url);
  ok(u.protocol === 'wss:' && u.hostname === 'ws.eulerstream.com', 'host de Euler');
  ok(u.searchParams.get('uniqueId') === '@boqueron', 'uniqueId del canal');
  ok(u.searchParams.get('apiKey') === CLAVE + '+/=&', 'apiKey con URLSearchParams');

  ws.abrir();
  // Euler abre el socket y a veces lo cierra después con 4400/4401: no está conectado aún.
  igual(estados[estados.length - 1].estado, 'conectando', 'Euler sigue en conectando tras open');

  // Tramas dañadas: no lanzan, no conectan y no producen eventos.
  for (const dañada of ['no es json', '{', 'null', '[]', JSON.stringify({ messages: 'x' })]) {
    ws.recibe(dañada);
  }
  ok(!estados.some(s => s.estado === 'conectado'), 'tramas dañadas no anuncian conectado');
  igual(eventos.length, 0, 'tramas dañadas sin eventos');

  // Primera trama JSON válida sin eventos conocidos (workerInfo/roomInfo): anuncia conectado una vez.
  ws.recibe({ messages: [{ type: 'workerInfo', data: { connected: true } }] });
  igual(estados.filter(s => s.estado === 'conectado').length, 1, 'conectado una vez con trama válida');
  ok(estados[estados.length - 1].texto.includes('@boqueron'), 'texto con el canal');
  igual(eventos.length, 0, 'workerInfo no produce eventos');
  ws.recibe({ type: 'roomInfo', data: { viewers: 3 } });
  igual(estados.filter(s => s.estado === 'conectado').length, 1, 'conectado no se repite en la misma conexión');

  // Trama con varios mensajes: chat nuevo y like viejo.
  ws.recibe({ messages: [
    { type: 'WebcastChatMessage', data: { common: { msgId: 'c1' }, user: { uniqueId: 'ana', nickname: 'Ana' }, content: 'hola' } },
    { type: 'WebcastLikeMessage', data: { common: { msgId: 'l1' }, user: { userId: '2', nickname: 'Beto' }, likeCount: 4 } },
  ] });
  igual(eventos.length, 2, 'dos eventos de una trama');
  igual(eventos[0], { tipo: 'comentario', id: 'ana', nombre: 'Ana', foto: '', texto: 'hola' }, 'chat normalizado');
  igual(eventos[1], { tipo: 'tap', id: '2', nombre: 'Beto', foto: '', cantidad: 4 }, 'tap normalizado');

  // Mensaje suelto.
  ws.recibe({ type: 'WebcastMemberMessage', data: { common: { msgId: 'm1' }, user: { uniqueId: 'carla', nickname: 'Carla' } } });
  igual(eventos.length, 3, 'mensaje suelto');
  igual(eventos[2], { tipo: 'entra', id: 'carla', nombre: 'Carla', foto: '' }, 'entra normalizado');

  // Duplicado por msgId.
  ws.recibe({ type: 'WebcastChatMessage', data: { common: { msgId: 'c1' }, user: { uniqueId: 'ana', nickname: 'Ana' }, content: 'hola' } });
  igual(eventos.length, 3, 'duplicado ignorado en conexión');

  // Tramas sin eventos válidos: no lanzan y no producen eventos.
  for (const sinEvento of ['{}', JSON.stringify({ messages: [{ type: 'WebcastChatMessage', data: null }] })]) {
    ws.recibe(sinEvento);
  }
  igual(eventos.length, 3, 'tramas sin eventos ignoradas');
  igual(estados.filter(s => s.estado === 'conectado').length, 1, 'conectado sigue una sola vez');

  // cierra(): cierra el socket y silencia mensajes, estados y cierres posteriores.
  const estadosAntes = estados.length;
  c.cierra();
  ok(ws.cerrado, 'cierra el WebSocket activo');
  ws.recibe({ type: 'WebcastMemberMessage', data: { common: { msgId: 'm2' }, user: { uniqueId: 'dani', nickname: 'Dani' } } });
  igual(eventos.length, 3, 'no emite tras cierra');
  ws.dispara('close', { code: 4404 });
  igual(estados.length, estadosAntes, 'no cambia estado tras cierra');
  igual(pendientes.length, 0, 'no programa reintento tras cierra');
  c.cierra(); // idempotente
}

// 2. Sala: hello al abrir, URL por defecto, evento ya normalizado y validación.
{
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [], eventos = [];
  const c = conecta({
    fuente: 'sala', WS: WSfalso, espera,
    alEvento: e => eventos.push(e), alEstado: s => estados.push(s),
  });
  ok(WSfalso.todas.length === 1 && WSfalso.todas[0].url === 'ws://localhost:3000', 'URL por defecto de Sala');
  const ws = WSfalso.todas[0];
  ws.abrir();
  igual(ws.enviados.length, 1, 'un mensaje al abrir');
  igual(JSON.parse(ws.enviados[0]), { type: 'hello', role: 'carrera' }, 'hello de rol carrera');
  ok(estados.some(s => s.estado === 'conectado'), 'conectado en Sala');

  const valido = { tipo: 'comentario', id: 'u1', nombre: 'Uno', foto: 'https://cdn.ejemplo.com/u1.jpg', texto: 'hola' };
  ws.recibe({ type: 'evento', evento: valido });
  igual(eventos.length, 1, 'evento válido de Sala');
  igual(eventos[0], valido, 'evento de Sala pasa tal cual');

  const invalidos = [
    null,
    { tipo: 'comentario', nombre: 'Uno', foto: '', texto: 'x' },
    { tipo: 'comentario', id: '@u1', nombre: 'Uno', foto: '', texto: 'x' },
    { tipo: 'comentario', id: 'u1', nombre: '', foto: '', texto: 'x' },
    { tipo: 'comentario', id: 'u1', nombre: 'a'.repeat(41), foto: '', texto: 'x' },
    { tipo: 'comentario', id: 'u1', nombre: 'Uno', foto: 'http://inseguro/x.jpg', texto: 'x' },
    { tipo: 'comentario', id: 'u1', nombre: 'Uno', foto: '', texto: 3 },
    { tipo: 'tap', id: 'u1', nombre: 'Uno', foto: '', cantidad: 0 },
    { tipo: 'tap', id: 'u1', nombre: 'Uno', foto: '', cantidad: '3' },
    { tipo: 'regalo', id: 'u1', nombre: 'Uno', foto: '', regalo: 'Rosa', diamantes: 5, cantidad: 0 },
    { tipo: 'regalo', id: 'u1', nombre: 'Uno', foto: '', regalo: '', diamantes: 5, cantidad: 1 },
    { tipo: 'espectadores', total: -1 },
    { tipo: 'desconocido', id: 'u1' },
  ];
  for (const ev of invalidos) ws.recibe({ type: 'evento', evento: ev });
  ws.recibe('{roto');
  ws.recibe({ type: 'otra', evento: valido });
  ws.recibe({ type: 'evento', evento: valido, extra: true });
  igual(eventos.length, 2, 'solo pasa el evento válido extra');
  igual(eventos[1].texto, 'hola', 'evento válido con campo extra');

  ws.recibe({ type: 'evento', evento: { tipo: 'espectadores', total: 88 } });
  igual(eventos[2], { tipo: 'espectadores', total: 88 }, 'espectadores válidos de Sala');

  c.cierra();
  ok(ws.cerrado, 'cierra Sala');
  igual(pendientes.length, 0, 'sin reintentos pendientes');
}

// 3. Códigos 4400, 4401 y 4403: error, sin reintento y sin filtrar la clave.
for (const code of [4400, 4401, 4403]) {
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [];
  const c = conecta({
    fuente: 'euler', canal: '@canal', clave: CLAVE, WS: WSfalso, espera,
    alEvento: () => {}, alEstado: s => estados.push(s),
  });
  const ws = WSfalso.todas[0];
  ws.abrir();
  ws.cerrar(code);
  ok(!estados.some(s => s.estado === 'conectado'), `código ${code} tras open no anuncia conectado`);
  const ult = estados[estados.length - 1];
  ok(ult.estado === 'error', `código ${code} pasa a error`);
  ok(typeof ult.texto === 'string' && ult.texto.length > 0, `código ${code} trae texto`);
  ok(!ult.texto.includes(CLAVE), `código ${code} no incluye la clave`);
  ok(!ult.texto.includes(encodeURIComponent(CLAVE)), `código ${code} no incluye la clave codificada`);
  ok(ult.texto.toLowerCase().includes('clave') || ult.texto.toLowerCase().includes('canal'), `código ${code} dice qué revisar`);
  igual(pendientes.length, 0, `código ${code} no reintenta`);
  igual(WSfalso.todas.length, 1, `código ${code} no abre otro socket`);
  c.cierra();
}

// 4. Códigos de reintento: 30 s y 5 s. Al cumplirse la espera reconecta.
for (const code of [4404, 4005, 4006, 4429, 4500, 1006, undefined]) {
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [];
  const c = conecta({
    fuente: 'euler', canal: '@canal', clave: CLAVE, WS: WSfalso, espera,
    alEvento: () => {}, alEstado: s => estados.push(s),
  });
  const ws = WSfalso.todas[0];
  ws.abrir();
  if (code === undefined) ws.dispara('close', {});
  else ws.cerrar(code);
  const ult = estados[estados.length - 1];
  ok(ult.estado === 'esperando', `código ${code} queda esperando`);
  ok(ult.texto.includes('30'), `código ${code} avisa 30 s`);
  igual(pendientes.length, 1, `código ${code} programa un reintento`);
  igual(pendientes[0].ms, 30000, `código ${code} espera 30000 ms`);
  pendientes[0].fn();
  igual(WSfalso.todas.length, 2, `código ${code} reconecta al cumplirse`);
  ok(estados[estados.length - 1].estado === 'conectando', `código ${code} vuelve a conectando`);
  c.cierra();
}

for (const code of [1011, 1012, 4408, 4555, 4556, 4557]) {
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [];
  const c = conecta({
    fuente: 'euler', canal: '@canal', clave: CLAVE, WS: WSfalso, espera,
    alEvento: () => {}, alEstado: s => estados.push(s),
  });
  const ws = WSfalso.todas[0];
  ws.abrir();
  ws.cerrar(code);
  const ult = estados[estados.length - 1];
  ok(ult.estado === 'esperando', `código ${code} queda esperando`);
  ok(ult.texto.includes('5'), `código ${code} avisa 5 s`);
  igual(pendientes.length, 1, `código ${code} programa un reintento`);
  igual(pendientes[0].ms, 5000, `código ${code} espera 5000 ms`);
  c.cierra();
}

// 5. cierra() durante la espera: el reintento pendiente no reconecta ni cambia el estado.
{
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [];
  const c = conecta({
    fuente: 'euler', canal: '@canal', clave: CLAVE, WS: WSfalso, espera,
    alEvento: () => {}, alEstado: s => estados.push(s),
  });
  WSfalso.todas[0].abrir();
  WSfalso.todas[0].cerrar(4404);
  igual(pendientes.length, 1, 'reintento programado');
  const antes = estados.length;
  c.cierra();
  pendientes[0].fn(); // aunque el temporizador dispare después de cerrar
  igual(WSfalso.todas.length, 1, 'no reconecta tras cierra');
  igual(estados.length, antes, 'no emite estado tras cierra');
}

// 5b. Cada socket nuevo anuncia conectado una sola vez en su primera trama válida.
{
  WSfalso.todas = [];
  const { espera, pendientes } = colaEspera();
  const estados = [];
  const c = conecta({
    fuente: 'euler', canal: '@canal', clave: CLAVE, WS: WSfalso, espera,
    alEvento: () => {}, alEstado: s => estados.push(s),
  });
  const ws1 = WSfalso.todas[0];
  ws1.abrir();
  ws1.recibe({ type: 'workerInfo', data: {} });
  igual(estados.filter(s => s.estado === 'conectado').length, 1, 'primer socket anuncia conectado');
  ws1.cerrar(4404);
  igual(pendientes.length, 1, 'programa reintento tras 4404');
  pendientes[0].fn();
  const ws2 = WSfalso.todas[1];
  ws2.abrir();
  igual(estados.filter(s => s.estado === 'conectado').length, 1, 'open del segundo socket no anuncia');
  ws2.recibe({ type: 'roomInfo', data: {} });
  igual(estados.filter(s => s.estado === 'conectado').length, 2, 'segundo socket anuncia en su primera trama');
  ws2.recibe({ type: 'roomInfo', data: {} });
  igual(estados.filter(s => s.estado === 'conectado').length, 2, 'segundo socket no repite');
  c.cierra();
}

// 6. Simulador: lanza() genera cada tipo con contrato válido; el temporizador se detiene con cierra().
{
  const eventos = [];
  const sim = crearSimulador({ alEvento: e => eventos.push(e), azar: () => 0.1, cada: 100000 });
  for (const tipo of ['entra', 'comentario', 'tap', 'regalo', 'espectadores']) {
    const ev = sim.lanza(tipo);
    ok(ev && ev.tipo === tipo, `simulador lanza ${tipo}`);
    igual(eventos[eventos.length - 1], ev, `simulador entrega ${tipo}`);
    if (tipo === 'espectadores') {
      ok(Number.isFinite(ev.total) && ev.total >= 0, 'total de espectadores válido');
    } else {
      ok(typeof ev.id === 'string' && ev.id.length > 0 && !ev.id.startsWith('@'), `id válido en ${tipo}`);
      ok(typeof ev.nombre === 'string' && ev.nombre.length >= 1 && ev.nombre.length <= 40, `nombre válido en ${tipo}`);
      ok(typeof ev.foto === 'string' && (ev.foto === '' || ev.foto.startsWith('https://')), `foto válida en ${tipo}`);
    }
    if (tipo === 'comentario') ok(typeof ev.texto === 'string', 'texto del comentario');
    if (tipo === 'tap') ok(Number.isInteger(ev.cantidad) && ev.cantidad >= 1, 'cantidad de tap');
    if (tipo === 'regalo') {
      ok(typeof ev.regalo === 'string' && ev.regalo.length > 0, 'nombre del regalo');
      ok(Number.isFinite(ev.diamantes) && ev.diamantes > 0, 'diamantes del regalo');
      ok(Number.isInteger(ev.cantidad) && ev.cantidad >= 1, 'cantidad del regalo');
    }
  }
  ok(sim.lanza('no-existe') === null, 'tipo desconocido no emite');
  sim.cierra();
  const n = eventos.length;
  ok(sim.lanza('tap') === null, 'lanza tras cierra no emite');
  igual(eventos.length, n, 'silencio tras cierra');
}

// 7. Simulador periódico y fuente simulador en conecta().
{
  const eventos = [];
  let sim;
  const primero = await new Promise((resolve, reject) => {
    const tope = setTimeout(() => reject(new Error('el simulador no emitió a tiempo')), 1500);
    sim = crearSimulador({
      cada: 5, azar: () => 0.3,
      alEvento: e => { eventos.push(e); clearTimeout(tope); resolve(e); },
    });
  });
  ok(primero && typeof primero.tipo === 'string', 'simulador periódico emite');
  sim.cierra();
  const antes = eventos.length;
  await esperaMs(30);
  igual(eventos.length, antes, 'cierra detiene el temporizador del simulador');

  const estados = [];
  const evs = [];
  WSfalso.todas = [];
  const c = conecta({
    fuente: 'simulador', WS: WSfalso, espera: () => 0,
    alEvento: e => evs.push(e), alEstado: s => estados.push(s),
  });
  ok(estados.some(s => s.estado === 'conectado'), 'fuente simulador queda conectada');
  c.cierra();
  ok(WSfalso.todas.length === 0, 'simulador no abre WebSocket');
}

console.log(`conexion.mjs: ${pasos} comprobaciones OK`);
