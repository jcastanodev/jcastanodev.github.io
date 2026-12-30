// Contabilidad pura de vueltas: cada tramo arranca 12 m antes de su propia meta.
// No usa three ni DOM para poder probarla con node.
// La pista real se mide en mundo.js a partir de los datos; aquí solo la usamos para records.js.
import { PISTA } from '../datos/pista.js';
export const LARGO = PISTA.x.length * PISTA.paso;
export const DESFASE = 12;

export const mod = (s, largo) => { const r = s % largo; return r < 0 ? r + largo : r; };

/** Punto de la vía donde cae la meta de un tramo que arranca en `inicio`. */
export function metaDe(inicio, largo) {
  return mod(inicio + DESFASE, largo);
}

/** Avance en metros desde la meta, dando la vuelta por el 0. */
export function avance(s, meta, largo) {
  return mod(s - meta, largo);
}

/**
 * Crea la máquina de vueltas de un tramo. Todo el estado se actualiza con `paso(s, dt)`:
 * `s` es la posición acumulada (sin envolver) y `dt` segundos desde el paso anterior.
 * Los tiempos se guardan en milisegundos.
 */
export function crearVueltas(inicio, largo) {
  const meta = metaDe(inicio, largo);
  const v = {
    inicio, meta, largo, s: inicio,
    reloj: 0,        // ms desde el reinicio
    t: 0,            // ms de la vuelta en curso (0 si aún no cruza la meta)
    vu: 0,           // cruces hacia adelante de la meta ya contados
    valida: false,
    parcial: 0,      // ms hasta la mitad de la vuelta en curso
    sRel: 0,         // metros desde la meta que abrió la vuelta en curso
    _ini: 0,         // reloj del último cruce de meta contado
    _origen: meta,   // posición acumulada de ese cruce
    _mitadHecha: false,
  };
  /** Avanza hasta `sNueva`. Devuelve los cruces ocurridos en este paso. */
  v.paso = (sNueva, dt) => {
    const dtMs = dt * 1000, sPrev = v.s, rPrev = v.reloj, rNuevo = rPrev + dtMs;
    const ev = { inicio: false, vuelta: null, mitad: null };
    if (sNueva > sPrev) {
      const nivelPrev = Math.floor((sPrev - meta) / largo);
      const nivelNuevo = Math.floor((sNueva - meta) / largo);
      for (let L = nivelPrev + 1; L <= nivelNuevo; L++) {
        const borde = meta + L * largo, frac = (borde - sPrev) / (sNueva - sPrev);
        const tCruce = rPrev + frac * dtMs, cand = L + 1;
        if (cand <= v.vu) continue;            // ya contado: un empujón atrás no lo repite
        v.vu = cand;
        if (cand === 1) {
          v.valida = true; v._ini = tCruce; v._origen = borde;
          v.parcial = 0; v._mitadHecha = false; ev.inicio = true;
        } else {
          const mitad = v._mitadHecha ? v.parcial : null;
          ev.vuelta = { t: tCruce - v._ini, mitad };
          v._ini = tCruce; v._origen = borde; v.parcial = 0; v._mitadHecha = false;
        }
      }
      const medio = meta + largo / 2;
      const hPrev = Math.floor((sPrev - medio) / largo);
      const hNuevo = Math.floor((sNueva - medio) / largo);
      for (let L = hPrev + 1; L <= hNuevo; L++) {
        if (!v.valida || v._mitadHecha || L !== v.vu - 1) continue;
        const borde = medio + L * largo, frac = (borde - sPrev) / (sNueva - sPrev);
        const tCruce = rPrev + frac * dtMs, ms = tCruce - v._ini;
        v.parcial = ms; v._mitadHecha = true; ev.mitad = ms;
      }
    }
    v.s = sNueva; v.reloj = rNuevo;
    v.t = v.valida ? Math.max(0, rNuevo - v._ini) : 0;
    v.sRel = v.valida ? sNueva - v._origen : 0;
    return ev;
  };
  return v;
}
