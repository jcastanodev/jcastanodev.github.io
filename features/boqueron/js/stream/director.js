// Director de cámara del modo stream: decide a quién se mira y con qué toma.
// Sin three ni DOM para poder probarlo con node.

const TOMAS = ['frente', 'persecucion', 'lateral', 'borde', 'dron'];
const RECORRIDO = [
  { rol: 'primero', toma: 'frente' },
  { rol: 'intermedio', toma: 'persecucion' },
  { rol: 'primero', toma: 'dron' },
  { rol: 'intermedio', toma: 'lateral' },
  { rol: 'ultimo', toma: 'frente' },
  { rol: 'intermedio', toma: 'borde' },
  { rol: 'primero', toma: 'persecucion' },
];
const TIPOS = new Set(['entra', 'comentario', 'tap', 'regalo']);
const ACCION_MS = 7000;
const REGALO_MS = 10000;
const REGALO_BLOQUEO_MS = 5000;
const ENFOQUE_MIN_MS = 3000;
const TOMA_MS = 8000;
const RECORRIDO_MS = 8000;
const AUSENTE_MS = 7000;

/**
 * Crea el director de cámara. `azar` solo se usa para elegir al corredor
 * intermedio del recorrido; las interacciones mandan sobre ese recorrido.
 */
export function crearDirector({ azar = Math.random } = {}) {
  // id -> { id, ultima, secuencia, hasta, entra, bloqueoHasta, ultimoTipo, ausente }
  const interacciones = new Map();
  let secuencia = 0;
  // { id, toma, indiceToma, desdeFoco, desdeToma, motivo, bloqueoHasta } | null
  let foco = null;
  // { paso, desde, objetivo: { id, rol } } | null
  let recorrido = null;
  // Último { id, toma } devuelto, para saber si hubo corte.
  let ultimo = null;
  // Próxima toma inicial del ciclo para un enfoque nuevo por interacción.
  let proximoToma = 0;
  // Último paso del recorrido que se mostró; null la primera vez o tras pista vacía.
  let ultimoPasoRecorrido = null;

  const idDe = c => (c && c.id != null ? c.id : null);
  const rango = n => {
    const r = Number(azar());
    if (!Number.isFinite(r)) return 0;
    return Math.max(0, Math.min(n - 1, Math.floor(r * n)));
  };

  function interaccion(id, tipo, ahora) {
    if (typeof id !== 'string' || id === '' || !TIPOS.has(tipo)) return;
    const previa = interacciones.get(id);
    const vigente = previa && previa.hasta > ahora;

    if (tipo === 'entra') {
      // Una entrada no pisa una interacción de verdad de la misma persona.
      if (vigente && !previa.entra) return;
      interacciones.set(id, {
        id, ultima: ahora, secuencia: ++secuencia,
        hasta: ahora + ACCION_MS,
        entra: true, bloqueoHasta: 0, ultimoTipo: 'entra',
        ausente: previa ? previa.ausente : true,
      });
      return;
    }

    const esRegalo = tipo === 'regalo';
    const hastaNueva = ahora + (esRegalo ? REGALO_MS : ACCION_MS);
    let bloqueo = ahora + (esRegalo ? REGALO_BLOQUEO_MS : 0);
    if (vigente && previa.bloqueoHasta > ahora) {
      bloqueo = Math.max(bloqueo, previa.bloqueoHasta);
    }
    interacciones.set(id, {
      id, ultima: ahora, secuencia: ++secuencia,
      hasta: vigente ? Math.max(previa.hasta, hastaNueva) : hastaNueva,
      entra: false, bloqueoHasta: bloqueo, ultimoTipo: tipo,
      ausente: previa ? previa.ausente : true,
    });
    if (esRegalo && foco && foco.motivo === 'interaccion' && foco.id === id) {
      foco.bloqueoHasta = Math.max(foco.bloqueoHasta, ahora + REGALO_BLOQUEO_MS);
    }
  }

  function eligeCandidato(ahora, ids) {
    let hayOtra = false;
    for (const e of interacciones.values()) {
      if (!e.entra && e.hasta > ahora) { hayOtra = true; break; }
    }
    let mejor = null;
    for (const e of interacciones.values()) {
      if (!(e.hasta > ahora) || !ids.has(e.id)) continue;
      if (e.entra && hayOtra) continue;
      if (!mejor || e.ultima > mejor.ultima
        || (e.ultima === mejor.ultima && e.secuencia > mejor.secuencia)) {
        mejor = e;
      }
    }
    return mejor;
  }

  function iniciaInteraccion(e, ahora) {
    recorrido = null;
    const vista = ultimo ? ultimo.toma : null;
    let indice = proximoToma;
    while (TOMAS[indice] === vista) indice = (indice + 1) % TOMAS.length;
    proximoToma = (indice + 1) % TOMAS.length;
    foco = {
      id: e.id,
      toma: TOMAS[indice],
      indiceToma: indice,
      desdeFoco: ahora,
      desdeToma: ahora,
      motivo: 'interaccion',
      bloqueoHasta: e.bloqueoHasta > ahora ? e.bloqueoHasta : 0,
    };
  }

  function avanzaToma(ahora) {
    if (!foco || foco.motivo !== 'interaccion') return;
    const transcurrido = ahora - foco.desdeToma;
    if (transcurrido < TOMA_MS) return;
    const saltos = Math.floor(transcurrido / TOMA_MS);
    foco.indiceToma = (foco.indiceToma + saltos) % TOMAS.length;
    foco.toma = TOMAS[foco.indiceToma];
    foco.desdeToma += saltos * TOMA_MS;
  }

  function idDeRol(rol, lista) {
    if (rol === 'primero') return idDe(lista[0]);
    if (rol === 'ultimo') return idDe(lista[lista.length - 1]);
    // Sin intermedios (1 o 2 corredores) se mira al líder.
    if (lista.length <= 2) return idDe(lista[0]);
    const medios = lista.slice(1, -1);
    return idDe(medios[rango(medios.length)]);
  }

  function actualizaObjetivo(lista) {
    const def = RECORRIDO[recorrido.paso];
    const actual = recorrido.objetivo;
    if (actual && actual.rol === def.rol && lista.some(c => idDe(c) === actual.id)) return;
    recorrido.objetivo = { id: idDeRol(def.rol, lista), rol: def.rol };
  }

  function iniciaRecorrido(ahora, lista) {
    const pasoInicial = ultimoPasoRecorrido == null
      ? 0
      : (ultimoPasoRecorrido + 1) % RECORRIDO.length;
    recorrido = { paso: pasoInicial, desde: ahora, objetivo: null };
    ultimoPasoRecorrido = pasoInicial;
    actualizaObjetivo(lista);
    foco = {
      id: recorrido.objetivo.id,
      toma: RECORRIDO[pasoInicial].toma,
      indiceToma: 0,
      desdeFoco: ahora,
      desdeToma: ahora,
      motivo: 'carrera',
      bloqueoHasta: 0,
    };
  }

  function paso(ahora, pista) {
    const lista = Array.isArray(pista) ? pista.filter(c => idDe(c) != null) : [];
    if (lista.length === 0) {
      foco = null;
      recorrido = null;
      ultimo = null;
      ultimoPasoRecorrido = null;
      return null;
    }
    const ids = new Set(lista.map(idDe));

    // Caduca lo vencido y descarta a los 7 s lo de alguien que no está en pista.
    for (const [id, e] of interacciones) {
      const presente = ids.has(id);
      const limite = (e.ausente || !presente)
        ? Math.min(e.hasta, e.ultima + AUSENTE_MS)
        : e.hasta;
      if (ahora >= limite) {
        interacciones.delete(id);
      } else {
        e.ausente = !presente;
      }
    }

    if (foco && !ids.has(foco.id)) foco = null;
    const cand = eligeCandidato(ahora, ids);

    if (foco && foco.motivo === 'interaccion') {
      const actual = interacciones.get(foco.id);
      const actualViva = !!actual && actual.hasta > ahora;
      if (cand && cand.id !== foco.id) {
        const puedeDwell = !actualViva || ahora - foco.desdeFoco >= ENFOQUE_MIN_MS;
        const puedeLock = ahora >= foco.bloqueoHasta || cand.ultimoTipo === 'regalo';
        if (puedeDwell && puedeLock) {
          iniciaInteraccion(cand, ahora);
        } else if (actualViva) {
          avanzaToma(ahora);
        }
      } else if (cand) {
        avanzaToma(ahora);
      } else if (!actualViva) {
        iniciaRecorrido(ahora, lista);
      } else {
        avanzaToma(ahora);
      }
    } else if (foco && foco.motivo === 'carrera') {
      if (cand) {
        iniciaInteraccion(cand, ahora);
      } else {
        if (!recorrido) iniciaRecorrido(ahora, lista);
        while (ahora - recorrido.desde >= RECORRIDO_MS) {
          recorrido.desde += RECORRIDO_MS;
          recorrido.paso = (recorrido.paso + 1) % RECORRIDO.length;
          recorrido.objetivo = null;
          ultimoPasoRecorrido = recorrido.paso;
        }
        actualizaObjetivo(lista);
        foco.id = recorrido.objetivo.id;
        foco.toma = RECORRIDO[recorrido.paso].toma;
      }
    } else if (cand) {
      iniciaInteraccion(cand, ahora);
    } else {
      iniciaRecorrido(ahora, lista);
    }

    const corte = !ultimo || ultimo.id !== foco.id || ultimo.toma !== foco.toma;
    ultimo = { id: foco.id, toma: foco.toma };
    return { id: foco.id, toma: foco.toma, corte, motivo: foco.motivo };
  }

  return { interaccion, paso };
}
