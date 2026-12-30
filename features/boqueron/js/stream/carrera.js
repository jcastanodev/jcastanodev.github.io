// Carrera del modo stream: puntos, formación, cupo, cola y rotación.
// Módulo puro: sin three ni DOM. La vía entra por velocidad(s) y curva(s).
const CARRILES = [0, 2.7, -2.7];
const MAX_HISTORIAL = 500;
const MIN_EN_PISTA = 20000;
const INACTIVIDAD = 180000;

const limita = (v, a, b) => Math.min(b, Math.max(a, v));
const numero = (x, def = 0) => { const n = Number(x); return Number.isFinite(n) ? n : def; };

export function crearCarrera({
  limite = 20, largo, inicio = 0, velocidad, curva,
  azar = Math.random, historial = null,
} = {}) {
  let tope = limita(Math.round(numero(limite, 20)), 1, 100);
  const pista = [];
  const cola = [];
  const personas = new Map();
  const historialBase = new Map();
  let ancla = numero(inicio, 0);
  let reloj = 0;
  let siguienteLlegada = 1;
  let siguienteOrdenPuntos = 1;

  const laneDe = puesto => CARRILES[(Math.max(1, puesto | 0) - 1) % CARRILES.length];
  const vacio = () => ({ corredor: null, nuevo: false, enCola: false });
  const velDe = s => Math.max(0, numero(velocidad ? velocidad(s) : 0, 0));
  const curvaDe = s => numero(curva ? curva(s) : 0, 0);
  const alAzarVehiculo = () => (azar() < 0.5 ? 'xpulse' : 'e36');
  const alAzarColor = () => {
    const r = numero(azar(), 0);
    const u = ((r % 1) + 1) % 1;
    return Math.min(0xffffff, Math.floor(u * 0x1000000));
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
      if (vals.length && vals.every(v => v && typeof v === 'object' && !Array.isArray(v))) {
        lista = vals;
      } else return;
    }
    for (const e of lista) {
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      if (typeof e.id !== 'string' || !e.id.trim()) continue;
      if (!Number.isFinite(e.puntos) || e.puntos < 0) continue;
      const id = e.id;
      const nombre = typeof e.nombre === 'string' && e.nombre ? e.nombre : id;
      const foto = typeof e.foto === 'string' ? e.foto : '';
      const vehiculo = e.vehiculo === 'xpulse' || e.vehiculo === 'e36' ? e.vehiculo : alAzarVehiculo();
      const color = Number.isInteger(e.color) && e.color >= 0 && e.color <= 0xffffff ? e.color : alAzarColor();
      historialBase.set(id, { id, nombre, foto, puntos: e.puntos, vehiculo, color });
    }
  }
  leeHistorial(historial);

  function creaPersona(id, ev, ahora) {
    const h = historialBase.get(id);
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
      cedidoEn: -1,
    };
    if (typeof ev.nombre === 'string' && ev.nombre) p.nombre = ev.nombre;
    if (typeof ev.foto === 'string') p.foto = ev.foto;
    personas.set(id, p);
    return { p, nuevo: !h };
  }

  function reordena() {
    for (const c of pista) {
      const p = personas.get(c.id);
      if (!p) continue;
      c.nombre = p.nombre;
      c.foto = p.foto;
      c.puntos = p.puntos;
      c.vehiculo = p.vehiculo;
      c.color = p.color;
    }
    pista.sort((a, b) => {
      if (a.puntos !== b.puntos) return b.puntos - a.puntos;
      const pa = personas.get(a.id), pb = personas.get(b.id);
      if (pa.reachedAt !== pb.reachedAt) return pa.reachedAt - pb.reachedAt;
      if (pa.reachedSeq !== pb.reachedSeq) return pa.reachedSeq - pb.reachedSeq;
      if (pa.llegada !== pb.llegada) return pa.llegada - pb.llegada;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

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
      if (pa && pb && pa.llegada !== pb.llegada) return pa.llegada - pb.llegada;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

    const n = pista.length;
    const extras = [];
    let extraTotal = 0;
    for (let i = 0; i < n - 1; i++) {
      const dif = Math.max(0, pista[i].puntos - pista[i + 1].puntos);
      const e = Math.min(6, 1.5 * Math.log2(1 + dif));
      extras[i] = e;
      extraTotal += e;
    }
    const base = 2.6 * Math.max(0, n - 1);
    const topeDistancia = Math.max(70, base);
    let factor = 1;
    if (base + extraTotal > topeDistancia) {
      factor = extraTotal > 0 ? Math.max(0, (topeDistancia - base) / extraTotal) : 0;
    }
    let off = 0;
    for (let i = 0; i < n; i++) {
      const c = pista[i];
      c.puesto = i + 1;
      const p = personas.get(c.id);
      if (p) p.objetivoS = ancla - off;
      if (i < n - 1) off += 2.6 + extras[i] * factor;
    }
  }

  function sacaDePista(p) {
    if (!p.enPista) return;
    const i = pista.indexOf(p.corredor);
    if (i >= 0) pista.splice(i, 1);
    p.enPista = false;
    p.corredor = null;
    p.entradaEn = 0;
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
    p.corredor = c;
    p.enPista = true;
    p.entradaEn = ahora;
    p.ultimaActividad = ahora;
    p.cedidoEn = -1;
    pista.push(c);
    reordena();
    c.s = (Number.isFinite(p.objetivoS) ? p.objetivoS : ancla) - 12;
    c.d = laneDe(c.puesto);
    c.a = 0; c.v = 0; c.inc = 0; c.giro = 0; c.turbo = 0;
  }

  function rotarPorPuntos(ahora) {
    let guard = 0;
    while (cola.length > 0 && pista.length > 0 && guard++ < 2000) {
      reordena();
      const it = cola.find(x => {
        const p = personas.get(x.id);
        if (!p) return false;
        return !(p.cedidoEn >= 0 && ahora - p.cedidoEn < INACTIVIDAD);
      });
      if (!it) break;
      const pMejor = personas.get(it.id);
      const cUlt = pista[pista.length - 1];
      const pUlt = personas.get(cUlt.id);
      if (!pMejor || !pUlt) break;
      if (!(pMejor.puntos > cUlt.puntos)) break;
      if (ahora - pUlt.entradaEn < MIN_EN_PISTA) break;
      sacaDePista(pUlt);
      ponEnCola(pUlt);
      meteEnPista(pMejor, ahora);
    }
    reordena();
  }

  function rotarInactivos(ahora) {
    const evitados = new Set();
    let guard = 0;
    while (cola.length > 0 && pista.length > 0 && guard++ < 2000) {
      reordena();
      let idx = -1;
      for (let i = pista.length - 1; i >= 0; i--) {
        const p = personas.get(pista[i].id);
        if (!p) continue;
        if (ahora - p.entradaEn >= MIN_EN_PISTA && ahora - p.ultimaActividad >= INACTIVIDAD) {
          idx = i;
          break;
        }
      }
      if (idx < 0) break;
      const it = cola.find(x => !evitados.has(x.id));
      if (!it) break;
      const pInact = personas.get(pista[idx].id);
      const pEntra = personas.get(it.id);
      if (!pInact || !pEntra) break;
      sacaDePista(pInact);
      pInact.cedidoEn = ahora;
      evitados.add(pInact.id);
      ponEnCola(pInact);
      meteEnPista(pEntra, ahora);
    }
  }

  function rotaciones(ahora) {
    let guard = 0;
    while (pista.length < tope && cola.length > 0 && guard++ < 2000) {
      reordena();
      const it = cola[0];
      const p = personas.get(it.id);
      if (!p) { cola.shift(); continue; }
      meteEnPista(p, ahora);
    }
    rotarPorPuntos(ahora);
    rotarInactivos(ahora);
    reordena();
  }

  function puntosDe(tipo, ev) {
    if (tipo === 'entra') return 0;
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

    let p, nuevo;
    if (personas.has(id)) {
      p = personas.get(id);
      nuevo = false;
      if (typeof ev.nombre === 'string' && ev.nombre) p.nombre = ev.nombre;
      if (typeof ev.foto === 'string') p.foto = ev.foto;
    } else {
      const creada = creaPersona(id, ev, t);
      p = creada.p;
      nuevo = creada.nuevo;
    }
    p.cedidoEn = -1;
    p.ultimaActividad = t;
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
    reordena();
    rotaciones(t);
    const interaccion = tipo === 'comentario' || tipo === 'tap' || tipo === 'regalo';
    if (interaccion && p.enPista && p.corredor) p.corredor.turbo = 1;
    return {
      corredor: p.enPista ? p.corredor : null,
      nuevo,
      enCola: !p.enPista,
    };
  }

  function separa() {
    const n = pista.length;
    const SEP = 1.8;
    for (let iter = 0; iter < 12; iter++) {
      let cambio = false;
      for (let i = 0; i < n; i++) {
        const a = pista[i];
        for (let j = i + 1; j < n; j++) {
          const b = pista[j];
          if (Math.abs(a.s - b.s) >= 4.2) continue;
          const dd = a.d - b.d;
          if (Math.abs(dd) >= 1.7) continue;
          let signo = dd === 0 ? 0 : Math.sign(dd);
          if (signo === 0) {
            const la = laneDe(a.puesto), lb = laneDe(b.puesto);
            signo = la !== lb ? Math.sign(la - lb) : 0;
            if (signo === 0) signo = (i + j) % 2 ? 1 : -1;
          }
          const medio = (a.d + b.d) / 2;
          let na = medio + signo * SEP / 2;
          let nb = medio - signo * SEP / 2;
          if (na > 2.7 || na < -2.7) {
            na = limita(na, -2.7, 2.7);
            nb = limita(na - signo * SEP, -2.7, 2.7);
          }
          if (nb > 2.7 || nb < -2.7) {
            nb = limita(nb, -2.7, 2.7);
            na = limita(nb + signo * SEP, -2.7, 2.7);
          }
          if (na !== a.d || nb !== b.d) {
            a.d = na;
            b.d = nb;
            cambio = true;
          }
        }
      }
      if (!cambio) break;
    }
  }

  function paso(dt, ahora) {
    const seg = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const t = Number.isFinite(ahora) ? ahora : reloj + seg * 1000;
    reloj = Number.isFinite(ahora) ? ahora : reloj + seg * 1000;
    if (seg > 0) {
      const vBase = velDe(ancla);
      ancla += vBase * seg;
      reordena();
      for (const c of pista) {
        const p = personas.get(c.id);
        c.turbo = limita(c.turbo - seg / 3, 0, 1);
        const dObj = laneDe(c.puesto);
        const pasoLado = 4.5 * seg;
        c.d += limita(dObj - c.d, -pasoLado, pasoLado);
        const error = (p ? p.objetivoS : ancla) - c.s;
        const maxRel = 8 + 6 * c.turbo;
        const rel = limita(error * 1.2, -maxRel, maxRel);
        const vNueva = Math.max(0, vBase + rel);
        c.a = (vNueva - c.v) / seg;
        c.v = vNueva;
        c.s += vNueva * seg;
        const k = curvaDe(c.s);
        c.giro = limita(k * 12 + (dObj - c.d) * 0.5, -1, 1);
        c.inc = limita(Math.atan((vNueva * vNueva * k) / 9.81), -0.7, 0.7);
        if (!Number.isFinite(c.a)) c.a = 0;
        if (!Number.isFinite(c.giro)) c.giro = 0;
        if (!Number.isFinite(c.inc)) c.inc = 0;
      }
      separa();
    }
    rotaciones(t);
    reordena();
  }

  function ponLimite(n, ahora) {
    const x = Number(n);
    if (!Number.isFinite(x)) return;
    const t = Number.isFinite(ahora) ? ahora : reloj;
    if (Number.isFinite(ahora)) reloj = ahora;
    tope = limita(Math.round(x), 1, 100);
    reordena();
    if (pista.length > tope) {
      const salen = pista.splice(tope);
      for (const c of salen) {
        const p = personas.get(c.id);
        if (!p) continue;
        p.enPista = false;
        p.corredor = null;
        p.entradaEn = 0;
        ponEnCola(p);
      }
      reordena();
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
      if (p.colaItem) p.colaItem.puntos = 0;
      if (p.corredor) p.corredor.puntos = 0;
    }
    ancla = numero(inicio, 0);
    for (const c of pista) {
      const p = personas.get(c.id);
      c.puntos = 0;
      c.v = 0; c.a = 0; c.turbo = 0; c.inc = 0; c.giro = 0;
      if (p) { p.entradaEn = reloj; p.ultimaActividad = reloj; }
    }
    reordena();
    for (const c of pista) {
      const p = personas.get(c.id);
      c.s = p ? p.objetivoS : numero(inicio, 0);
      c.d = laneDe(c.puesto);
    }
    reordena();
  }

  function exporta() {
    const todos = new Map();
    for (const [id, h] of historialBase) {
      todos.set(id, { id, nombre: h.nombre, foto: h.foto, puntos: h.puntos, vehiculo: h.vehiculo, color: h.color });
    }
    for (const [id, p] of personas) {
      todos.set(id, { id, nombre: p.nombre, foto: p.foto, puntos: p.puntos, vehiculo: p.vehiculo, color: p.color });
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

  return { evento, paso, pista, cola, ponLimite, nuevaCarrera, exporta };
}
