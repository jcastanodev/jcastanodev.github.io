// Carrera del modo stream: puntos, formación, cupo, cola y rotación.
// Módulo puro: sin three ni DOM. La vía entra por velocidad(s) y curva(s).
const CARRILES = [-2.7, 0, 2.7];
const MAX_HISTORIAL = 500;
const MAX_PERSONAS = 2000;
const MIN_EN_PISTA = 20000;
const INACTIVIDAD = 180000;
// Ajuste al número de espectadores (la misma idea de Sala del Live)
const CADA_SALIDA = 2500;   // entre una salida y la siguiente
const GRACIA_ENTRADA = 10000; // el conteo tarda en incluir a quien acaba de entrar
const ESPERA_NOMBRE = 4000;   // si sube el número y nadie se anuncia, se supone que volvió quien salió
const SENAL_RECIENTE = 15000; // quien acaba de dar señales no sale
const EMPATE_QUIETO = 20000;  // con los mismos puntos, solo cede quien lleva esto sin reaccionar
// Quien sale se orilla, frena y se queda atrás hasta perderse de vista
const ORILLA = 4.1, FRENADA = 6, DEJA_ATRAS = 110, MAX_SALIENDO = 20;
const MAX_LATERAL = 5.5;
const MAX_ACEL = 14;
const MIN_SEP = 2.6;
const EXTRA_CARRIL = 2;
const VEHICULOS_STREAM = ['kitsune', 'kaze', 'e36', 'xpulse'];
const SIMB = Symbol('persona');

const limita = (v, a, b) => Math.min(b, Math.max(a, v));
const numero = (x, def = 0) => { const n = Number(x); return Number.isFinite(n) ? n : def; };

export function crearCarrera({
  limite = 20, largo, inicio = 0, velocidad, curva,
  azar = Math.random, historial = null,
  retencion = Infinity, ahora: arranque = 0, fecha = null, // ms que se guarda a quien no está en pista; fecha = Date.now()
} = {}) {
  let tope = limita(Math.round(numero(limite, 20)), 1, 100);
  const pista = [];
  const visible = [];
  const retos = new Set(); // quienes reaccionaron desde la cola y quieren el puesto del último
  const saliendo = []; // ya no compiten, pero todavía se ven
  const cola = [];
  const personas = new Map();
  const historialBase = new Map();
  let ancla = numero(inicio, 0);
  let reloj = numero(arranque, 0);
  let guarda = retencion > 0 ? Number(retencion) : Infinity;
  let proximaLimpieza = 0;
  let aforo = null, ajustar = true, gracia = 0, proximaSalida = 0;
  let contado = false;
  let sinNombre = 0, nombraEn = 0; // subidas del conteo que nadie ha explicado
  let anunciados = []; // entradas que el conteo todavía no refleja
  let siguienteLlegada = 1;
  let siguienteOrdenPuntos = 1;
  let ultimaRotacion = -1e9;

  const vacio = () => ({ corredor: null, nuevo: false, enCola: false, puntos: 0, llega: '' });
  const velDe = s => Math.max(0, numero(velocidad ? velocidad(s) : 0, 0));
  const curvaDe = s => numero(curva ? curva(s) : 0, 0);
  const alAzarVehiculo = () => VEHICULOS_STREAM[limita(Math.floor(numero(azar(), 0) * VEHICULOS_STREAM.length), 0, VEHICULOS_STREAM.length - 1)];
  const alAzarColor = () => {
    const r = numero(azar(), 0);
    const h = ((((r % 1) + 1) % 1) * 360) % 360;
    const s = 0.72, l = 0.52;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;
    if (h < 60) { r1 = c; g1 = x; }
    else if (h < 120) { r1 = x; g1 = c; }
    else if (h < 180) { g1 = c; b1 = x; }
    else if (h < 240) { g1 = x; b1 = c; }
    else if (h < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }
    const R = Math.round((r1 + m) * 255);
    const G = Math.round((g1 + m) * 255);
    const B = Math.round((b1 + m) * 255);
    return (limita(R, 0, 255) << 16) | (limita(G, 0, 255) << 8) | limita(B, 0, 255);
  };

  function leeHistorial(h) {
    if (h == null) return;
    let datos = h;
    if (typeof datos === 'string') {
      try { datos = JSON.parse(datos); } catch { return; }
    }
    if (!datos || typeof datos !== 'object') return;
    let lista = null;
    if (Array.isArray(datos)) lista = datos;
    else if (Array.isArray(datos.personas)) lista = datos.personas;
    else {
      const vals = Object.values(datos);
      if (vals.length && vals.every(v => v && typeof v === 'object' && !Array.isArray(v))) lista = vals;
      else return;
    }
    for (const e of lista) {
      if (historialBase.size >= MAX_PERSONAS) break;
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      if (typeof e.id !== 'string' || !e.id.trim()) continue;
      if (!Number.isFinite(e.puntos) || e.puntos < 0) continue;
      const edad = Number.isFinite(e.visto) && Number.isFinite(fecha) ? Math.max(0, fecha - e.visto) : 0;
      if (edad > guarda) continue;
      const id = e.id;
      const nombre = typeof e.nombre === 'string' && e.nombre ? e.nombre : id;
      const foto = typeof e.foto === 'string' ? e.foto : '';
      const vehiculo = VEHICULOS_STREAM.includes(e.vehiculo) ? e.vehiculo : alAzarVehiculo();
      const color = Number.isInteger(e.color) && e.color >= 0 && e.color <= 0xffffff ? e.color : alAzarColor();
      historialBase.set(id, { id, nombre, foto, puntos: e.puntos, vehiculo, color, visto: reloj - edad,
        real: Number.isFinite(e.senal) && Number.isFinite(fecha) ? reloj - Math.max(0, fecha - e.senal) : -Infinity });
    }
  }
  leeHistorial(historial);

  function olvidaPersona(p) {
    if (p.colaItem) {
      const i = cola.indexOf(p.colaItem);
      if (i >= 0) cola.splice(i, 1);
      p.colaItem = null;
    }
    p.enPista = false;
    p.corredor = null;
    personas.delete(p.id);
  }

  /** Borra a quien lleva más de `guarda` ms fuera de la pista sin dar señales, para que la memoria no crezca. */
  function olvidaVencidos(t) {
    if (!Number.isFinite(guarda) || t < proximaLimpieza) return;
    proximaLimpieza = t + 1000;
    for (const p of [...personas.values()]) if (!p.enPista && t - p.visto > guarda) olvidaPersona(p);
    for (const [id, h] of historialBase) if (t - h.visto > guarda) historialBase.delete(id);
  }

  function podaMemoria() {
    while (personas.size + historialBase.size > MAX_PERSONAS) {
      let peor = null;
      for (const p of personas.values()) {
        if (p.enPista) continue;
        if (!peor
          || p.puntos < peor.puntos
          || (p.puntos === peor.puntos && p.ultimaActividad < peor.ultimaActividad)
          || (p.puntos === peor.puntos && p.ultimaActividad === peor.ultimaActividad && p.llegada < peor.llegada)) {
          peor = p;
        }
      }
      if (peor) { olvidaPersona(peor); continue; }
      let peorId = null, peorH = null;
      for (const [id, h] of historialBase) {
        if (!peorH || h.puntos < peorH.puntos || (h.puntos === peorH.puntos && id > peorId)) {
          peorId = id;
          peorH = h;
        }
      }
      if (peorId == null) break;
      historialBase.delete(peorId);
    }
  }

  function creaPersona(id, ev, ahora) {
    const h = historialBase.get(id);
    if (h) historialBase.delete(id);
    const p = {
      id,
      nombre: h ? h.nombre : id,
      foto: h ? h.foto : '',
      puntos: h ? h.puntos : 0,
      vehiculo: h ? h.vehiculo : alAzarVehiculo(),
      color: h ? h.color : alAzarColor(),
      llegada: siguienteLlegada++,
      reachedAt: ahora,
      reachedSeq: siguienteOrdenPuntos++,
      enPista: false,
      corredor: null,
      colaItem: null,
      entradaEn: 0,
      ultimaActividad: ahora,
      visto: ahora,
      senal: ahora,
      real: h ? h.real : ahora, // como `senal`, pero sin contar los regresos que solo se suponen
      reaccion: -1,
      fuera: false, // 'mano' si lo sacaron, 'auto' si salió por el número de espectadores
      cedidoEn: -1,
      carril: 0,
      cambioCarrilEn: ahora,
      offset: 0,
      ultimoD: null,
      cruce: null,
      cruceFrente: false,
      vDes: 0,
      vObj: 0,
    };
    if (typeof ev.nombre === 'string' && ev.nombre) p.nombre = ev.nombre;
    if (typeof ev.foto === 'string') p.foto = ev.foto;
    personas.set(id, p);
    return { p, nuevo: !h };
  }

  function reordenaPista() {
    for (const c of pista) {
      const p = c[SIMB];
      if (!p) continue;
      c.nombre = p.nombre;
      c.foto = p.foto;
      c.puntos = p.puntos;
      c.vehiculo = p.vehiculo;
      c.color = p.color;
    }
    pista.sort((a, b) => {
      if (a.puntos !== b.puntos) return b.puntos - a.puntos;
      const pa = a[SIMB], pb = b[SIMB];
      if (pa.reachedAt !== pb.reachedAt) return pa.reachedAt - pb.reachedAt;
      if (pa.reachedSeq !== pb.reachedSeq) return pa.reachedSeq - pb.reachedSeq;
      if (pa.llegada !== pb.llegada) return pa.llegada - pb.llegada;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    for (let i = 0; i < pista.length; i++) pista[i].puesto = i + 1;

    for (const it of cola) {
      const p = personas.get(it.id);
      if (!p) continue;
      it.nombre = p.nombre;
      it.foto = p.foto;
      it.puntos = p.puntos;
    }
    cola.sort((a, b) => {
      if (a.puntos !== b.puntos) return b.puntos - a.puntos;
      const pa = personas.get(a.id), pb = personas.get(b.id);
      if (pa && pb && pa.reaccion !== pb.reaccion) return pb.reaccion - pa.reaccion;
      if (pa && pb && pa.llegada !== pb.llegada) return pa.llegada - pb.llegada;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  }

  function eligeCarril(cands, referencia) {
    const orden = [...cands].sort((a, b) => Math.abs(a - referencia) - Math.abs(b - referencia) || a - b);
    return orden[0];
  }

  function reparaCarriles() {
    for (let i = 1; i < visible.length; i++) {
      const prev = visible[i - 1][SIMB];
      const cur = visible[i][SIMB];
      if (!prev || !cur || cur.carril !== prev.carril) continue;
      const sig = i + 1 < visible.length ? visible[i + 1][SIMB] : null;
      let cands = CARRILES.filter(L => L !== prev.carril);
      if (sig) {
        const ambos = cands.filter(L => L !== sig.carril);
        if (ambos.length) cands = ambos;
      }
      if (!cands.length) continue;
      const L = eligeCarril(cands, cur.carril);
      cur.carril = L;
      cur.cambioCarrilEn = reloj;
      cur.cambioReparo = true;
    }
  }

  function actualizaObjetivos() {
    const n = visible.length;
    if (!n) return;
    const extras = [];
    let extraTotal = 0;
    const pendiente = (c, p) => (p && Math.abs(c.d - p.carril) > 0.05 ? EXTRA_CARRIL : 0);
    for (let i = 0; i < n - 1; i++) {
      const a = visible[i], b = visible[i + 1];
      const dif = Math.max(0, a.puntos - b.puntos);
      const extraPend = (pendiente(a, a[SIMB]) + pendiente(b, b[SIMB])) / 2;
      const e = Math.min(6, 1.5 * Math.log2(1 + dif)) + extraPend;
      extras[i] = e;
      extraTotal += e;
    }
    const base = MIN_SEP * Math.max(0, n - 1);
    const topeDistancia = Math.max(70, base);
    let factor = 1;
    if (base + extraTotal > topeDistancia) {
      factor = extraTotal > 0 ? Math.max(0, (topeDistancia - base) / extraTotal) : 0;
    }
    let off = 0;
    for (let i = 0; i < n; i++) {
      const c = visible[i];
      const p = c[SIMB];
      if (p) p.offset = off;
      if (i < n - 1) off += MIN_SEP + extras[i] * factor;
    }
  }

  function limpiaCruces() {
    for (const c of visible) {
      const p = c[SIMB];
      if (!p || !p.cruce) continue;
      const o = p.cruce;
      if (!o.enPista || !o.cruce) { p.cruce = null; continue; }
      if (p.cruceFrente && o.corredor && c.s >= o.corredor.s) {
        p.cruce = null; o.cruce = null;
      } else if (!p.cruceFrente && o.corredor && o.corredor.s >= c.s) {
        p.cruce = null; o.cruce = null;
      }
    }
  }

  function intentaIntercambios(t) {
    const n = visible.length;
    if (n < 2) return;
    for (let i = 0; i < n - 1;) {
      const A = visible[i], B = visible[i + 1];
      const pa = A[SIMB], pb = B[SIMB];
      if (!pa || !pb || pa.cruce || pb.cruce || !(pb.puntos > A.puntos)) { i++; continue; }
      if (pa.carril === pb.carril) { i++; continue; }
      const prev = i > 0 ? visible[i - 1][SIMB] : null;
      const next = i + 2 < visible.length ? visible[i + 2][SIMB] : null;
      const actualA = pa.carril, actualB = pb.carril;
      let mejor = null, menorCoste = Infinity;
      for (const LB of CARRILES) {
        if (prev && LB === prev.carril) continue;
        for (const LA of CARRILES) {
          if (LA === LB) continue;
          if (next && LA === next.carril) continue;
          let coste = 0;
          if (LA !== actualA) coste += 1000 + Math.abs(LA - actualA);
          if (LB !== actualB) coste += 1000 + Math.abs(LB - actualB);
          if (coste < menorCoste) { menorCoste = coste; mejor = [LA, LB]; }
        }
      }
      if (!mejor) { i++; continue; }
      const [LA, LB] = mejor;
      if (LA !== actualA) { pa.carril = LA; pa.cambioCarrilEn = t; }
      if (LB !== actualB) { pb.carril = LB; pb.cambioCarrilEn = t; }
      if (pa.carril === pb.carril) { i++; continue; }
      visible[i] = B;
      visible[i + 1] = A;
      pa.cruce = pb; pa.cruceFrente = false;
      pb.cruce = pa; pb.cruceFrente = true;
      i += 2;
    }
  }

  function despide(c) {
    const cerca = lado => visible.filter(q => q.s < c.s + 3 && q.s > c.s - 25 && q.d * lado > 1).length;
    c.lado = Math.abs(c.d) > 0.5 ? Math.sign(c.d) : cerca(1) <= cerca(-1) ? 1 : -1;
    c.puesto = 0; c.turbo = 0; c.frena = false;
    saliendo.push(c);
    if (saliendo.length > MAX_SALIENDO) saliendo.shift();
  }

  function pasoSaliendo(seg, vBase) {
    const cola = visible.length ? visible[visible.length - 1].s : ancla;
    for (let i = saliendo.length - 1; i >= 0; i--) {
      const c = saliendo[i], dVieja = c.d;
      c.d += limita(c.lado * ORILLA - c.d, -3 * seg, 3 * seg);
      c.frena = Math.abs(c.d) > 3.4; // primero se quita del carril y luego frena
      if (c.frena) c.v = Math.max(Math.min(c.v, vBase * 0.25), c.v - FRENADA * seg);
      c.s += c.v * seg;
      const alpha = 1 - Math.exp(-8 * seg), k = curvaDe(c.s);
      c.a += (limita(Math.atan2((c.d - dVieja) / seg, Math.max(c.v, 5)), -0.35, 0.35) - c.a) * alpha;
      c.giro = limita(k * 12, -1, 1);
      c.inc += (limita(Math.atan((c.v * c.v * k) / 9.81), -0.7, 0.7) - c.inc) * alpha;
      if (cola - c.s > DEJA_ATRAS) saliendo.splice(i, 1);
    }
  }

  /** Metros que un corredor se corre hacia el centro para pasar a quien está orillado. */
  function esquiva(c, carril) {
    for (const q of saliendo) if (carril * q.lado > 1 && q.s > c.s - 5 && q.s < c.s + 18) return -q.lado * 0.7;
    return 0;
  }

  function sacaDePista(p) {
    if (!p.enPista) return;
    if (p.cruce) {
      const o = p.cruce;
      p.cruce = null;
      if (o.cruce === p) o.cruce = null;
    }
    if (p.corredor) {
      const i = pista.indexOf(p.corredor);
      if (i >= 0) pista.splice(i, 1);
      const j = visible.indexOf(p.corredor);
      if (j >= 0) visible.splice(j, 1);
      p.ultimoD = p.corredor.d;
      despide(p.corredor);
    }
    p.enPista = false;
    p.corredor = null;
    p.entradaEn = 0;
    p.visto = Math.max(p.visto, reloj);
    reparaCarriles();
    reordenaPista();
  }

  function ponEnCola(p) {
    if (p.enPista) sacaDePista(p);
    if (!p.colaItem) {
      p.colaItem = { id: p.id, nombre: p.nombre, foto: p.foto, puntos: p.puntos };
    } else {
      p.colaItem.nombre = p.nombre;
      p.colaItem.foto = p.foto;
      p.colaItem.puntos = p.puntos;
    }
    if (!cola.includes(p.colaItem)) cola.push(p.colaItem);
  }

  function meteEnPista(p, ahora) {
    if (p.colaItem) {
      const i = cola.indexOf(p.colaItem);
      if (i >= 0) cola.splice(i, 1);
      p.colaItem = null;
    }
    if (p.enPista) sacaDePista(p);
    const c = {
      id: p.id, nombre: p.nombre, foto: p.foto, puntos: p.puntos,
      vehiculo: p.vehiculo, color: p.color, puesto: 0,
      s: 0, d: 0, a: 0, v: 0, inc: 0, giro: 0, turbo: 0,
    };
    c[SIMB] = p;
    p.corredor = c;
    p.enPista = true;
    p.entradaEn = ahora;
    p.ultimaActividad = ahora;
    p.cedidoEn = -1;
    p.cruce = null;
    const ultimo = visible.length ? visible[visible.length - 1][SIMB] : null;
    const previo2 = visible.length > 1 ? visible[visible.length - 2][SIMB] : null;
    pista.push(c);
    visible.push(c);
    reordenaPista();
    actualizaObjetivos();
    const s0 = ancla - (Number.isFinite(p.offset) ? p.offset : 0) - 12;
    let cands = ultimo ? CARRILES.filter(L => L !== ultimo.carril) : [0];
    const coste = L => {
      let n = 0;
      for (const q of visible) {
        if (q === c) continue;
        const qp = q[SIMB];
        if (!qp) continue;
        const ds = Math.abs(q.s - s0);
        if (ds >= 6) continue;
        if (Math.abs(q.d - L) < 1.75 || qp.carril === L) n += 1 + (6 - ds);
      }
      return n;
    };
    cands = [...cands].sort((a, b) =>
      coste(a) - coste(b)
      || ((previo2 && a === previo2.carril) ? 1 : 0) - ((previo2 && b === previo2.carril) ? 1 : 0)
      || CARRILES.indexOf(a) - CARRILES.indexOf(b));
    p.carril = cands[0];
    p.cambioCarrilEn = ahora;
    c.s = s0;
    c.d = p.ultimoD != null ? p.ultimoD : p.carril;
    p.recien = true;
    c.v = Math.max(0, velDe(ancla));
    const ido = saliendo.findIndex(q => q.id === p.id);
    if (ido >= 0) { const q = saliendo.splice(ido, 1)[0]; if (q.s > s0 - 45) { c.s = q.s; c.d = q.d; c.v = q.v; } } // volvió antes de alejarse: sigue desde donde iba
    c.a = 0; c.inc = 0; c.giro = 0; c.turbo = 0;
  }

  function rotarPorPuntos(ahora) {
    if (cola.length === 0 || pista.length === 0) return;
    if (ahora - ultimaRotacion < 1200) return;
    let it = cola[0], idx = 0;
    while (it) {
      const pc = personas.get(it.id);
      if (pc && !(pc.cedidoEn >= 0 && ahora - pc.cedidoEn < INACTIVIDAD)) break;
      idx++;
      it = cola[idx];
    }
    if (!it) return;
    const pMejor = personas.get(it.id);
    const cUlt = pista[pista.length - 1];
    const pUlt = cUlt[SIMB];
    if (!pMejor || !pUlt) return;
    if (!(pMejor.puntos > cUlt.puntos)) return;
    if (ahora - pUlt.entradaEn < MIN_EN_PISTA) return;
    ultimaRotacion = ahora;
    sacaDePista(pUlt);
    ponEnCola(pUlt);
    meteEnPista(pMejor, ahora);
  }

  /** Quien está en la cola y reacciona le quita el puesto al último si lo supera; con iguales puntos, solo si el último está quieto. */
  function retaAlUltimo(p, ahora) {
    let ult = null;
    for (const c of pista) {
      const q = c[SIMB];
      if (!ult || q.puntos < ult.puntos || (q.puntos === ult.puntos && q.ultimaActividad <= ult.ultimaActividad)) ult = q;
    }
    if (!ult || p.puntos < ult.puntos || (p.puntos === ult.puntos && ahora - ult.ultimaActividad < EMPATE_QUIETO)) return;
    ultimaRotacion = ahora;
    sacaDePista(ult);
    ponEnCola(ult);
    meteEnPista(p, ahora);
  }

  function rotarInactivos(ahora) {
    if (cola.length === 0 || pista.length === 0) return;
    const evitados = new Set();
    let guard = 0;
    while (guard++ < 200) {
      let idx = -1;
      for (let i = pista.length - 1; i >= 0; i--) {
        const p = pista[i][SIMB];
        if (!p) continue;
        if (ahora - p.entradaEn >= MIN_EN_PISTA && ahora - p.ultimaActividad >= INACTIVIDAD) {
          idx = i;
          break;
        }
      }
      if (idx < 0) break;
      const it = cola.find(x => !evitados.has(x.id));
      if (!it) break;
      const pInact = pista[idx][SIMB];
      const pEntra = personas.get(it.id);
      if (!pInact || !pEntra) break;
      sacaDePista(pInact);
      pInact.cedidoEn = ahora;
      evitados.add(pInact.id);
      ponEnCola(pInact);
      meteEnPista(pEntra, ahora);
    }
  }

  /** Atiende un reto cada 1,2 s, del mejor puntaje al menor, para que no entren todos encimados. */
  function atiendeRetos(ahora) {
    if (!retos.size || ahora - ultimaRotacion < 1200) return;
    for (const it of [...cola]) {
      if (!retos.delete(it.id)) continue;
      retaAlUltimo(personas.get(it.id), ahora);
      if (ultimaRotacion === ahora) return;
    }
    retos.clear(); // el resto ya entró, salió o no le alcanza
  }

  function rotaciones(ahora) {
    let guard = 0;
    while (pista.length < tope && cola.length > 0 && guard++ < MAX_PERSONAS) {
      const it = cola[0];
      const p = personas.get(it.id);
      if (!p) { cola.shift(); continue; }
      meteEnPista(p, ahora);
    }
    atiendeRetos(ahora);
    rotarPorPuntos(ahora);
    rotarInactivos(ahora);
  }

  function puntosDe(tipo, ev) {
    if (tipo === 'entra' || tipo === 'sale') return 0;
    if (tipo === 'comentario') return 1;
    if (tipo === 'tap') {
      const n = ev.cantidad === undefined ? 1 : Number(ev.cantidad);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    if (tipo === 'regalo') {
      const d = Number(ev.diamantes);
      return Number.isFinite(d) && d > 0 ? 10 * d : 0;
    }
    return null;
  }

  function evento(ev, ahora) {
    if (!ev || typeof ev !== 'object') return vacio();
    const tipo = ev.tipo;
    if (tipo === 'espectadores') return vacio();
    const delta = puntosDe(tipo, ev);
    if (delta === null) return vacio();
    let id = typeof ev.id === 'string' ? ev.id : '';
    if (id.startsWith('@')) id = id.slice(1);
    if (!id) return vacio();

    const t = Number.isFinite(ahora) ? ahora : reloj;
    if (Number.isFinite(ahora)) reloj = ahora;

    if (tipo === 'sale') {
      const q = personas.get(id);
      if (q && !q.fuera) { echa(q, 'auto', t); rotaciones(t); }
      return vacio();
    }

    let p, nuevo, llega = '';
    if (personas.has(id)) {
      p = personas.get(id);
      if (p.fuera) llega = 'vuelve';
      nuevo = false;
      if (typeof ev.nombre === 'string' && ev.nombre) p.nombre = ev.nombre;
      if (typeof ev.foto === 'string') p.foto = ev.foto;
    } else {
      const creada = creaPersona(id, ev, t);
      p = creada.p;
      nuevo = creada.nuevo;
      llega = nuevo ? 'nuevo' : 'vuelve';
    }
    p.cedidoEn = -1;
    p.ultimaActividad = t;
    p.visto = p.senal = p.real = t;
    p.fuera = false;
    // Quien aparece al interactuar ya estaba en el live y ya está contado; quien entra quizá todavía no.
    if (llega) gracia = Math.max(gracia, t + (tipo === 'entra' ? GRACIA_ENTRADA : CADA_SALIDA));
    if (llega || tipo === 'entra') { if (sinNombre > 0) sinNombre--; else anunciados.push(t); }
    if (tipo !== 'entra') p.reaccion = t;
    if (delta > 0) {
      p.puntos += delta;
      p.reachedAt = t;
      p.reachedSeq = siguienteOrdenPuntos++;
    }
    if (p.enPista && p.corredor) {
      p.corredor.nombre = p.nombre;
      p.corredor.foto = p.foto;
      p.corredor.puntos = p.puntos;
    } else {
      ponEnCola(p);
    }
    reordenaPista();
    podaMemoria();
    if (!personas.has(id)) return { corredor: null, nuevo, enCola: false, puntos: delta, llega };
    rotaciones(t);
    const interaccion = tipo === 'comentario' || tipo === 'tap' || tipo === 'regalo';
    if (interaccion && !p.enPista) { retos.add(p.id); atiendeRetos(t); reordenaPista(); }
    if (interaccion && p.enPista && p.corredor) p.corredor.turbo = 1;
    return {
      corredor: p.enPista ? p.corredor : null,
      nuevo,
      enCola: !p.enPista,
      puntos: delta,
      llega,
    };
  }

  function paso(dt, ahora) {
    const seg = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const t = Number.isFinite(ahora) ? ahora : reloj + seg * 1000;
    reloj = Number.isFinite(ahora) ? ahora : reloj + seg * 1000;
    if (seg > 0) {
      const vBase = velDe(ancla);
      ancla += vBase * seg;
      limpiaCruces();
      intentaIntercambios(t);
      actualizaObjetivos();
      pasoSaliendo(seg, vBase);
      const n = visible.length;
      for (let i = 0; i < n; i++) {
        const c = visible[i];
        const p = c[SIMB];
        if (!p) continue;
        c.turbo = limita(c.turbo - seg / 3, 0, 1);
        const maxRel = 8 + 6 * c.turbo;
        const error = (ancla - p.offset) - c.s;
        const vDes = Math.max(0, vBase + limita(error * 4, -maxRel, maxRel));
        const vNueva = limita(vDes, Math.max(0, c.v - MAX_ACEL * seg), c.v + MAX_ACEL * seg);
        const dVieja = c.d;
        if (p.recien) {
          p.recien = false;
        } else {
          c.d = limita(c.d + limita(p.carril + (saliendo.length ? esquiva(c, p.carril) : 0) - c.d, -MAX_LATERAL * seg, MAX_LATERAL * seg), -Math.max(2.7, Math.abs(dVieja)), Math.max(2.7, Math.abs(dVieja)));
        }
        const dd = c.d - dVieja;
        const vLat = dd / seg;
        const aObj = limita(Math.atan2(vLat, Math.max(vNueva, 5)), -0.35, 0.35);
        const alpha = 1 - Math.exp(-8 * seg);
        c.a = limita(c.a + (aObj - c.a) * alpha, -0.35, 0.35);
        c.v = vNueva;
        c.s += vNueva * seg;
        const k = curvaDe(c.s);
        c.giro = limita(k * 12 + (p.carril - c.d) * 0.5, -1, 1);
        c.inc = limita(Math.atan((vNueva * vNueva * k) / 9.81), -0.7, 0.7);
        if (!Number.isFinite(c.a)) c.a = 0;
        if (!Number.isFinite(c.giro)) c.giro = 0;
        if (!Number.isFinite(c.inc)) c.inc = 0;
      }
    }
    olvidaVencidos(t);
    ajustaAlAforo(t);
    rotaciones(t);
  }

  /**
   * TikTok no dice quién sale, pero sí cuántos quedan. Si hay más personas que espectadores, sale de una
   * en una la que lleva más tiempo sin dar señales. Siempre queda al menos una.
   */
  function ajustaAlAforo(t) {
    if (!ajustar || aforo === null) return;
    if (sinNombre > 0 && t >= nombraEn) regresa(t);
    if (t < gracia || t < proximaSalida) return;
    proximaSalida = t + 500;
    let n = 0, sale = null;
    for (const p of personas.values()) {
      if (p.fuera) continue;
      n++;
      if (!sale || p.senal < sale.senal || (p.senal === sale.senal && (p.puntos < sale.puntos || (p.puntos === sale.puntos && p.llegada > sale.llegada)))) sale = p;
    }
    if (n <= Math.max(1, aforo) || t - sale.senal < SENAL_RECIENTE) return;
    echa(sale, 'auto', t);
    proximaSalida = t + CADA_SALIDA;
  }

  /** TikTok no siempre anuncia a quien vuelve. Si el número subió sin que nadie se anunciara, vuelve el último que dio señales. */
  function regresa(t) {
    let p = null;
    for (const q of personas.values()) if (q.fuera === 'auto' && (!p || q.real > p.real)) p = q;
    for (const h of historialBase.values()) if (Number.isFinite(h.real) && (!p || h.real > p.real)) p = h; // de antes de recargar
    if (!p) { sinNombre = 0; return; }
    if (historialBase.has(p.id)) p = creaPersona(p.id, {}, t).p;
    sinNombre--;
    p.fuera = false;
    p.visto = p.senal = p.ultimaActividad = t;
    p.cedidoEn = -1;
    ponEnCola(p);
    reordenaPista();
  }

  /** Espectadores que hay ahora en el live; null si no se sabe. */
  function ponEspectadores(n, ahora) {
    const x = n == null ? NaN : Number(n);
    if (Number.isFinite(ahora)) reloj = ahora;
    const antes = aforo;
    aforo = Number.isFinite(x) && x >= 0 ? Math.round(x) : null;
    anunciados = anunciados.filter(q => reloj - q < 15000);
    if (antes === null || aforo === null) {
      sinNombre = 0;
      if (aforo !== null && !contado) { // primer conteo: tras recargar, vuelven los últimos que dieron señales
        contado = true;
        let n = 0; for (const p of personas.values()) if (!p.fuera) n++;
        sinNombre = Math.max(0, Math.min(aforo - n, [...historialBase.values()].filter(h => Number.isFinite(h.real)).length)); nombraEn = reloj + ESPERA_NOMBRE;
      }
    }
    else if (aforo < antes) sinNombre = Math.max(0, sinNombre - (antes - aforo));
    else if (aforo > antes) {
      let n = 0; for (const p of personas.values()) if (!p.fuera) n++;
      const suben = aforo - antes, conocidos = anunciados.splice(0, suben).length;
      // con espectadores callados que no corren no se puede saber quién subió el número
      if (n - conocidos >= antes && suben > conocidos) { sinNombre += suben - conocidos; nombraEn = reloj + ESPERA_NOMBRE; }
    }
    gracia = Math.min(gracia, reloj);
  }
  function ponAjuste(si) { ajustar = !!si; }

  function echa(p, motivo, t) {
    sacaDePista(p);
    if (p.colaItem) { const i = cola.indexOf(p.colaItem); if (i >= 0) cola.splice(i, 1); p.colaItem = null; }
    p.fuera = motivo;
    p.visto = t;
  }

  /** Saca a alguien de la pista o de la cola. Conserva sus puntos durante `guarda` ms por si vuelve. */
  function sacar(id, ahora) {
    const p = personas.get(id);
    if (!p || p.fuera) return false;
    if (Number.isFinite(ahora)) reloj = ahora;
    echa(p, 'mano', reloj);
    rotaciones(reloj);
    return true;
  }

  /** Deshace `sacar`: vuelve a la pista si hay puesto; si no, a la cola. */
  function devolver(id, ahora) {
    const p = personas.get(id);
    if (!p || !p.fuera) return false;
    if (Number.isFinite(ahora)) reloj = ahora;
    p.fuera = false;
    p.visto = p.senal = p.ultimaActividad = reloj;
    p.cedidoEn = -1;
    ponEnCola(p);
    reordenaPista();
    rotaciones(reloj);
    return true;
  }

  function ponRetencion(ms) { guarda = ms > 0 ? Number(ms) : Infinity; proximaLimpieza = 0; }

  /** Todas las personas vivas. `quieto`: ms sin dar señales; `vence`: ms que faltan para olvidar a quien sacaron. */
  function gente(ahora = reloj) {
    return [...personas.values()].map(p => ({
      id: p.id, nombre: p.nombre, puntos: p.puntos, color: p.color,
      lugar: p.enPista ? 'pista' : p.fuera ? 'fuera' : 'cola', auto: p.fuera === 'auto',
      quieto: Math.max(0, ahora - p.senal), vence: Math.max(0, guarda - (ahora - p.visto)),
    }));
  }

  function ponLimite(n, ahora) {
    const x = Number(n);
    if (!Number.isFinite(x)) return;
    const t = Number.isFinite(ahora) ? ahora : reloj;
    if (Number.isFinite(ahora)) reloj = ahora;
    tope = limita(Math.round(x), 1, 100);
    reordenaPista();
    if (pista.length > tope) {
      const salen = pista.slice(tope);
      for (const c of salen) {
        const p = c[SIMB];
        if (!p) continue;
        sacaDePista(p);
        ponEnCola(p);
      }
      reordenaPista();
    }
    rotaciones(t);
  }

  function nuevaCarrera() {
    for (const h of historialBase.values()) h.puntos = 0;
    for (const p of personas.values()) {
      p.puntos = 0;
      p.reachedAt = 0;
      p.reachedSeq = p.llegada;
      p.cedidoEn = -1;
      p.cruce = null;
      if (p.colaItem) p.colaItem.puntos = 0;
      if (p.corredor) p.corredor.puntos = 0;
    }
    ancla = numero(inicio, 0);
    reordenaPista();
    visible.length = 0; saliendo.length = 0;
    for (const c of pista) visible.push(c);
    reparaCarriles();
    actualizaObjetivos();
    for (const c of visible) {
      const p = c[SIMB];
      c.puntos = 0;
      c.s = ancla - (p ? p.offset : 0);
      c.d = p ? p.carril : 0;
      c.v = 0; c.a = 0; c.turbo = 0; c.inc = 0; c.giro = 0;
      if (p) { p.entradaEn = reloj; p.ultimaActividad = reloj; p.cambioCarrilEn = reloj; }
    }
  }

  /** Con `ahora` (Date.now()) guarda cuándo se vio a cada persona, para que el plazo siga corriendo al recargar. */
  function exporta(ahora) {
    const visto = x => (Number.isFinite(ahora) ? { visto: Math.round(x.enPista ? ahora : ahora - (reloj - x.visto)), ...(Number.isFinite(x.real) ? { senal: Math.round(ahora - (reloj - x.real)) } : {}) } : {});
    const todos = new Map();
    for (const [id, h] of historialBase) {
      todos.set(id, { id, nombre: h.nombre, foto: h.foto, puntos: h.puntos, vehiculo: h.vehiculo, color: h.color, ...visto(h) });
    }
    for (const [id, p] of personas) {
      todos.set(id, { id, nombre: p.nombre, foto: p.foto, puntos: p.puntos, vehiculo: p.vehiculo, color: p.color, ...visto(p) });
    }
    const lista = [...todos.values()];
    lista.sort((a, b) => {
      if (a.puntos !== b.puntos) return b.puntos - a.puntos;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    return {
      version: 1,
      personas: lista.slice(0, MAX_HISTORIAL).map(x => ({ ...x })),
    };
  }

  return { evento, paso, pista, cola, saliendo, ponLimite, nuevaCarrera, exporta, sacar, devolver, gente, ponRetencion, ponEspectadores, ponAjuste };
}
