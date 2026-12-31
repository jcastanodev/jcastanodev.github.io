// Cámaras del modo stream: frente, persecución, lateral, borde y dron.
// Se calculan en coordenadas de la vía para no cruzar muros, terreno ni la bóveda del túnel.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (v, n) => ((v % n) + n) % n;
// El mundo construye el túnel 6 m antes y después de los puntos de TUNEL.
const MARGEN_TUNEL = 6;
const CARRIL = 3.3;

export function crearTomas({ via, punto, suelo, TUNEL, LARGO, ANCHO = 4.3 }) {
  const T0 = TUNEL[0] - MARGEN_TUNEL, T1 = TUNEL[1] + MARGEN_TUNEL;
  const estado = {
    activo: false, toma: null, id: null,
    s: 0, d: 0, h: 0, ts: 0, td: 0, th: 0, cs: 0, cd: 0,
    bordeListo: false, bordeS: 0, bordeD: 0, bordeLado: 1, bordeDentro: false,
    dronAng: 0,
  };

  const svDe = s => mod(s, LARGO);
  const enTunel = s => { const v = svDe(s); return v > T0 + 1.5 && v < T1 - 1.5; };
  const enZonaTunel = s => { const v = svDe(s); return v > T0 && v < T1; };
  const limitaTunelS = s => clamp(s, T0 + .7, T1 - .7);
  const limitaD = (d, a = CARRIL) => clamp(d, -a, a);

  function resetea() {
    estado.activo = false;
    estado.toma = null;
    estado.id = null;
    estado.bordeListo = false;
  }

  // Aplica los límites de la vía: dentro del túnel no se sale del arco ni se cruza una pared.
  function seguridad(racerDentro, toma, s, d, h) {
    if (racerDentro) s = limitaTunelS(s);
    const zona = racerDentro || enZonaTunel(s);
    if (zona) {
      d = limitaD(d);
      h = clamp(h, .85, 4.4);
    } else if (toma !== 'dron') {
      d = limitaD(d, toma === 'lateral' ? 5.6 : ANCHO - .8);
      h = Math.max(h, .75);
    }
    estado.s = s; estado.d = d; estado.h = h;
    return { s, d, h, zona };
  }

  function poneCamara(cam, pC, racerDentro, toma, ts, td, th) {
    const p = seguridad(racerDentro, toma, estado.s, estado.d, estado.h);
    punto(p.s, p.d, p.h, cam.position);
    if (!p.zona) {
      const ys = suelo(cam.position.x, cam.position.z);
      const minimo = ys + (toma === 'dron' ? 2.5 : .95);
      if (cam.position.y < minimo) cam.position.y = minimo;
    }
    let tgs = ts, tgd = td, tgh = th;
    if (racerDentro) { tgs = limitaTunelS(tgs); tgd = limitaD(tgd); tgh = clamp(tgh, .6, 4.2); }
    estado.ts = tgs; estado.td = tgd; estado.th = tgh;
    punto(tgs, tgd, tgh, pC);
  }

  function cuadro({ toma = 'persecucion', corte = false, dt = 0, corredor = null, cam, pC, inicio = 0 }) {
    if (!cam || !pC) return;
    const t = Math.max(0, Number(dt) || 0);

    if (!corredor) {
      const s0 = Number.isFinite(inicio) ? inicio : 0;
      const dentro = enTunel(s0);
      // A la altura de una cámara de persecución, lejos de paneles y señales altas.
      let ds = s0 - 11, dd = -1.2, dh = 2.6;
      let ts = s0 + 6, td = 0, th = 1.1;
      if (dentro) {
        ds = limitaTunelS(s0 - 10); dd = 0; dh = 3.2;
        ts = limitaTunelS(s0 + 4); td = 0; th = 1.1;
      }
      estado.s = ds; estado.d = dd; estado.h = dh;
      estado.cs = s0; estado.cd = 0;
      estado.activo = true; estado.toma = 'espera'; estado.id = null;
      estado.bordeListo = false;
      poneCamara(cam, pC, dentro, 'espera', ts, td, th);
      return;
    }

    const c = corredor;
    const cs = Number.isFinite(c.s) ? c.s : 0;
    const cd = Number.isFinite(c.d) ? c.d : 0;
    const ca = Number.isFinite(c.a) ? c.a : 0;
    const cv = Math.max(0, Number.isFinite(c.v) ? c.v : 0);
    const id = c.id == null ? null : String(c.id);
    const racerDentro = enTunel(cs);

    let ds, dd, dh, toffS, th;
    if (toma === 'frente') {
      const adelante = 5 + cv * .12;
      ds = cs + adelante;
      dd = clamp(cd * .35, -2.2, 2.2);
      // Con alguien por delante, la cámara mira por encima de él.
      dh = c.puesto > 1 ? 3.1 : 1.7;
      toffS = -1.4;
      th = 1;
    } else if (toma === 'lateral') {
      const lado = cd >= 0 ? 1 : -1;
      ds = cs + 2.2;
      dd = lado * 5.6;
      dh = 3.2;
      toffS = 0;
      th = .9;
    } else if (toma === 'borde') {
      if (!estado.bordeListo || corte || estado.toma !== toma || estado.id !== id ||
        Math.abs(cs - estado.bordeS) > 60 || racerDentro !== estado.bordeDentro) {
        estado.bordeLado = -estado.bordeLado;
        estado.bordeD = estado.bordeLado * 3.75;
        let bs = cs + 20 + Math.min(10, cv * .4);
        if (racerDentro) bs = limitaTunelS(bs);
        estado.bordeS = bs;
        estado.bordeDentro = racerDentro;
        estado.bordeListo = true;
      }
      ds = estado.bordeS;
      dd = estado.bordeD;
      dh = 1.35;
      toffS = 0;
      th = 1.1;
    } else if (toma === 'dron') {
      estado.dronAng += t * .18;
      if (racerDentro) {
        ds = limitaTunelS(cs - 7);
        dd = 2 * Math.sin(estado.dronAng * 1.3);
        dh = 4.35;
      } else {
        ds = cs + Math.cos(estado.dronAng) * 19;
        dd = Math.sin(estado.dronAng) * 11;
        dh = 15 + Math.sin(estado.dronAng * 1.7) * 2.4;
      }
      toffS = 0;
      th = 1.1;
    } else {
      // persecución (también es la toma por defecto)
      const atras = 4.8 + Math.min(4.5, cv * .08);
      ds = cs - atras;
      dd = cd * .75 - Math.sin(ca) * 1.7;
      dh = 2.35 + Math.min(.6, cv * .02);
      toffS = 2.1 + Math.min(2.1, cv * .05);
      th = 1.02;
    }
    const ts = cs + toffS, td = cd;

    const corteReal = !estado.activo || corte;
    if (corteReal) {
      estado.s = ds; estado.d = dd; estado.h = dh;
    } else {
      const kPos = toma === 'persecucion' ? 12 : toma === 'lateral' ? 8 : toma === 'frente' ? 6 : toma === 'dron' ? 2.6 : 7;
      const aP = 1 - Math.exp(-kPos * t);
      // En las tomas que viajan con el corredor se acompaña su avance antes de suavizar
      // el pequeño ajuste de offset; así no se queda atrás a 25 m/s.
      if (estado.id === id && estado.toma !== 'borde' && toma !== 'borde') {
        estado.s += cs - estado.cs;
        estado.d += cd - estado.cd;
        estado.h += 0;
      }
      estado.s += (ds - estado.s) * aP;
      estado.d += (dd - estado.d) * aP;
      estado.h += (dh - estado.h) * aP;
    }
    estado.cs = cs; estado.cd = cd;
    estado.activo = true; estado.toma = toma; estado.id = id;

    poneCamara(cam, pC, racerDentro, toma, ts, td, th);
  }

  return { cuadro, resetea, estado };
}
