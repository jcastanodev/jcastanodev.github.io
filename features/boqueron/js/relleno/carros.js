// Carros de tráfico: cascarón liso de una jaula y piezas del taller de relleno.
// Mira a -Z, X+ es la derecha del conductor, origen a ras de piso, metros.
import * as THREE from 'three';
import { armar, taller, TONO } from './base.js';
import { jaula } from '../suave.js';

export const CARROS = ['sedan', 'hatch', 'camioneta', 'platon', 'taxi'];
const mezcla = (a, b, t) => a + (b - a) * t;
const MATE = { mate: true };
const NEGRO = TONO.negro;

/** Curva suave por claves [z, valor]. */
function curva(k) {
  return z => {
    const n = k.length; if (z <= k[0][0]) return k[0][1]; if (z >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (z > k[i + 1][0]) i++;
    const m = j => j <= 0 ? (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]) : j >= n - 1 ? (k[n - 1][1] - k[n - 2][1]) / (k[n - 1][0] - k[n - 2][0]) : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]);
    const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m(i + 1);
  };
}

function pasoSobre(z, P) {
  for (const c of [P.ejeD, P.ejeT]) { const d = Math.abs(z - c); if (d < P.rPaso) return P.r + Math.sqrt(P.rPaso ** 2 - d * d); }
  return 0;
}

function seccion(z, P) {
  const w = P.ancho(z), h = P.hombro(z), b = P.piso, a = pasoSobre(z, P), en = a > 0, labio = en ? Math.max(a, .3) : b + .1;
  const p = [[0, b], [.55, en ? labio + .02 : b], [en ? .6 : w - .1, en ? labio + .015 : b], [en ? w - .012 : w - .03, labio], [mezcla(w - .02, w - .045, en ? 0 : 1), mezcla(labio, h, .5)], [w, h - .055], [w - .035, h + .012]];
  if (z <= P.cofre + 1e-4) { const c = P.tapa(z), x = w - .15; p.push([x, mezcla(h, c, .5) + .012], [x * .86, mezcla(h, c, .62) + .012], [x * .8, mezcla(h, c, .7) + .008], [x * .42, c + .012], [0, c]); }
  else if (z <= P.lun + 1e-4) { const c = P.techo(z), r = P.riel(z), y = c - .055; p.push([w - .105, h + .045], [mezcla(w - .11, r + .03, .93), Math.max(h + .06, y - .035)], [r, y], [r * .5, c - .012], [0, c]); }
  else { const c = P.baul(z), x = w - .13; p.push([x, mezcla(h, c, .55)], [x * .9, mezcla(h, c, .8)], [x * .82, mezcla(h, c, .92)], [x * .42, c], [0, c]); }
  return { z, p };
}

/** Lista de secciones: llaves del perfil, arcos de rueda y relleno hasta 18 cortes para que lejos quede bajo 1.500 triángulos. */
function listaZ(P) {
  const z = [];
  for (const k of [P.zF, P.cofre, P.t0, P.t1, P.lun, P.zT]) if (!z.some(x => Math.abs(x - k) < 1e-4)) z.push(k);
  for (const a of [P.ejeD, P.ejeT]) for (const q of [a - P.rPaso - .03, a - P.rPaso + .03, a, a + P.rPaso - .03, a + P.rPaso + .03]) {
    if (q <= P.zF + .03 || q >= P.zT - .03) continue;
    if (!z.some(x => Math.abs(x - q) < .045)) z.push(q);
  }
  z.sort((a, b) => a - b);
  const extras = [mezcla(P.zF, P.cofre, .5), mezcla(P.cofre, P.t0, .5), mezcla(P.t0, P.t1, .5), mezcla(P.t1, P.lun, .5), mezcla(P.lun, P.zT, .5)];
  for (const x of extras) { if (z.length >= 18) break; if (x > P.zF + .08 && x < P.zT - .08 && !z.some(q => Math.abs(q - x) < .11)) { z.push(x); z.sort((a, b) => a - b); } }
  while (z.length < 18) {
    let mejor = -1, iq = -1;
    for (let i = 0; i < z.length - 1; i++) { const d = z[i + 1] - z[i]; if (d > mejor) { mejor = d; iq = i; } }
    if (mejor < .12) break;
    z.push(mezcla(z[iq], z[iq + 1], .5)); z.sort((a, b) => a - b);
  }
  return z;
}

/** Cascarón: copia de la jaula del deportivo con las curvas del perfil. */
function cascaron(P) {
  const Z = listaZ(P), S = Z.map(z => seccion(z, P));
  const idx = z => { const i = Z.findIndex(q => q >= z - 1e-6); return i < 0 ? Z.length - 1 : i; };
  const cofre = idx(P.cofre), t0 = idx(P.t0), t1 = idx(P.t1), lun = idx(P.lun), cuarto = idx(P.cuarto), n = Z.length - 1;
  const etiqueta = (k, j) => {
    if (j < 2) return 'negro';
    if (k >= cofre && k < lun) {
      if (k < t0 && j >= 9) return 'vidrio';
      if (k >= t1 && j >= 9) return 'vidrio';
      if (j === 7 && k < cuarto) return 'vidrio';
      if (j === 8 && k < t0) return 'negro';
    }
    return 'pintura';
  };
  const tapas = { delante: j => j < 2 ? 'negro' : 'pintura', atras: j => j < 2 ? 'negro' : 'pintura' };
  const filos = [['largo', 3, 2.4], ['largo', 5, 1.1], ['largo', 7, 1.6, cofre, cuarto + 1], ['largo', 8, 1.6, cofre, cuarto + 1], ['largo', 9, 1.4, cofre, lun], ['aro', cofre, 1.2, 7, 11], ['aro', t0, .7, 9, 11], ['aro', t1, .7, 9, 11], ['aro', 0, .8], ['aro', n, 1.8]];
  return jaula(S, { etiqueta, tapas, filos });
}

// --- Perfiles ---
function pSedan() {
  const r = .31, zF = -2.15, zT = 2.15;
  return {
    variante: 'sedan', l: 4.3, w: 1.72, h: 1.48, zF, zT, zCola: zT, ejeD: -1.28, ejeT: 1.27, r, rPaso: r + .06, anchoR: .21, piso: .14,
    cofre: -.85, t0: -.2, t1: .8, lun: 1.35, cuarto: 1.12,
    ancho: curva([[-2.15, .68], [-1.98, .8], [-1.28, .855], [-.4, .86], [.5, .86], [1.27, .855], [1.95, .81], [2.15, .7]]),
    hombro: curva([[-2.15, .66], [-1.95, .72], [-1.28, .76], [-.85, .79], [-.2, .82], [.4, .83], [.85, .835], [1.35, .845], [1.8, .82], [2.15, .78]]),
    tapa: curva([[-2.15, .77], [-1.95, .84], [-1.4, .89], [-.85, .92]]),
    techo: curva([[-.85, .92], [-.2, 1.44], [-.08, 1.475], [.35, 1.48], [.8, 1.445], [1.35, .98]]),
    riel: curva([[-.85, .72], [-.2, .62], [.3, .62], [.8, .63], [1.35, .72]]),
    baul: curva([[1.35, .98], [1.7, 1.01], [2, 1], [2.15, .95]])
  };
}

function pHatch() {
  const r = .29, zF = -1.8, zT = 1.8;
  return {
    variante: 'hatch', l: 3.6, w: 1.62, h: 1.52, zF, zT, zCola: zT, ejeD: -1.12, ejeT: 1.13, r, rPaso: r + .06, anchoR: .2, piso: .14,
    cofre: -.85, t0: -.35, t1: 1.35, lun: 1.58, cuarto: 1.26,
    ancho: curva([[-1.8, .64], [-1.65, .75], [-1.12, .8], [-.4, .81], [.5, .81], [1.13, .805], [1.6, .76], [1.8, .66]]),
    hombro: curva([[-1.8, .66], [-1.6, .72], [-1.12, .76], [-.85, .79], [-.35, .82], [.4, .84], [.9, .85], [1.35, .855], [1.58, .84], [1.8, .82]]),
    tapa: curva([[-1.8, .75], [-1.6, .84], [-.85, .92]]),
    techo: curva([[-.85, .92], [-.35, 1.49], [-.18, 1.52], [.45, 1.52], [1.35, 1.46], [1.58, .99]]),
    riel: curva([[-.85, .7], [-.35, .59], [0, .58], [.6, .59], [1.35, .66], [1.58, .7]]),
    baul: curva([[1.58, .99], [1.72, .985], [1.8, .95]])
  };
}

function pCamioneta() {
  const r = .36, zF = -2.2, zT = 2.2;
  return {
    variante: 'camioneta', l: 4.4, w: 1.84, h: 1.7, zF, zT, zCola: zT, ejeD: -1.32, ejeT: 1.3, r, rPaso: r + .06, anchoR: .26, piso: .22,
    cofre: -.95, t0: -.35, t1: 1.75, lun: 2.05, cuarto: 1.62,
    ancho: curva([[-2.2, .74], [-2.02, .86], [-1.32, .91], [-.4, .92], [.5, .92], [1.3, .91], [1.98, .87], [2.2, .76]]),
    hombro: curva([[-2.2, .84], [-2, .9], [-1.32, .95], [-.95, .97], [-.35, 1], [.4, 1.02], [1.2, 1.03], [1.75, 1], [2.05, .94], [2.2, .9]]),
    tapa: curva([[-2.2, .96], [-2, 1.02], [-1.5, 1.05], [-.95, 1.08]]),
    techo: curva([[-.95, 1.08], [-.35, 1.66], [-.18, 1.7], [.5, 1.7], [1.4, 1.69], [1.75, 1.66], [2.05, 1.1]]),
    riel: curva([[-.95, .78], [-.35, .66], [.3, .66], [1, .68], [1.5, .72], [1.75, .76], [2.05, .8]]),
    baul: curva([[2.05, 1.1], [2.14, 1.1], [2.2, 1.05]])
  };
}

function pPlaton() {
  const r = .38, zF = -2.6, zT = .78;
  return {
    variante: 'platon', l: 5.2, w: 1.82, h: 1.76, zF, zT, zCola: 2.6, ejeD: -1.65, ejeT: 1.5, r, rPaso: r + .06, anchoR: .26, piso: .2,
    cofre: -1.25, t0: -.68, t1: .42, lun: .75, cuarto: .62,
    ancho: curva([[-2.6, .7], [-2.4, .84], [-1.65, .9], [-.6, .91], [0, .91], [.75, .9]]),
    hombro: curva([[-2.6, .92], [-2.4, .99], [-1.65, 1.02], [-1.25, 1.03], [-.68, 1.06], [0, 1.05], [.75, 1.02]]),
    tapa: curva([[-2.6, .98], [-2.4, 1.07], [-1.8, 1.12], [-1.25, 1.15]]),
    techo: curva([[-1.25, 1.15], [-.68, 1.7], [-.5, 1.74], [0, 1.76], [.42, 1.74], [.75, 1.2]]),
    riel: curva([[-1.25, .76], [-.68, .64], [-.1, .64], [.42, .67], [.75, .76]]),
    baul: curva([[.75, 1.2]])
  };
}

const PERFILES = { sedan: pSedan, hatch: pHatch, camioneta: pCamioneta, platon: pPlaton, taxi: pHatch };

// --- Piezas ---
const colores = color => ({ pintura: color, vidrio: TONO.vidrio, negro: NEGRO });

function ruedas(T, P, lejos) {
  const o = lejos ? { seg: 8, huecos: 0 } : { seg: 26, huecos: 8 };
  for (const z of [P.ejeD, P.ejeT]) for (const lado of [1, -1]) {
    const x = lado * (P.ancho(z) - P.anchoR / 2 + .008);
    T.rueda(x, z, P.r, P.anchoR, lado, o);
  }
}

function ficha(P, v) {
  if (v === 'sedan') return { faro: [.26, .095, .018, .47, .63], grilla: [.5, .11, .56], stop: [.32, .1, .02, .45, .71], placaY: .52, bumpH: .16, manijas: [-.22, .48], juntas: [-.55, .12, .78], antenaZ: .55, manija: TONO.cromo, bumpColor: null };
  if (v === 'camioneta') return { faro: [.26, .15, .02, .5, .8], grilla: [.48, .16, .68], stop: [.14, .24, .02, .58, .93], placaY: null, bumpH: .18, manijas: [-.28, .42], juntas: [-.62, .08, .74], antenaZ: 1.32, manija: NEGRO, bumpColor: TONO.plastico };
  if (v === 'platon') return { faro: [.24, .15, .02, .49, .86], grilla: [.46, .16, .74], stop: [.13, .24, .02, .77, 1.08], placaY: 1.03, bumpH: .18, manijas: [-.58, .1], juntas: [-.95, -.22, .52], antenaZ: .18, manija: NEGRO, bumpColor: TONO.plastico };
  return { faro: [.24, .1, .02, .4, .6], grilla: [.4, .1, .53], stop: [.22, .13, .022, .42, .72], placaY: .57, bumpH: .15, manijas: [-.24, .42], juntas: [-.55, .1, .66], antenaZ: 1.05, manija: TONO.cromo, bumpColor: null };
}

function lejosAuto(T, P, v, color) {
  T.suave(cascaron(P), colores(color), { niveles: 0, mates: ['negro'] });
  ruedas(T, P, true);
  const F = ficha(P, v), zS = v === 'platon' ? P.zCola : P.zT;
  for (const s of [1, -1]) {
    T.caja(F.faro[0], F.faro[1], .03, TONO.faro, s * F.faro[3], F.faro[4], P.zF - .01);
    T.caja(F.stop[0], F.stop[1], .03, TONO.roja, s * F.stop[3], F.stop[4], zS + .01);
  }
  if (v === 'platon') {
    T.caja(1.8, .38, .07, color, 0, 1.12, 2.565);
    T.caja(1.8, .08, 1.85, NEGRO, 0, .9, 1.675);
    for (const s of [1, -1]) T.caja(.07, .38, 1.78, color, s * .875, 1.12, 1.64);
  }
}

function molduraLateral(T, P, z0, z1, color) {
  const n = 4, d = (z1 - z0) / n;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const z = z0 + (i + .5) * d, h = P.hombro(z);
    T.caja(.026, .035, d * .92, color, s * (P.ancho(z) - .03), h - .19, z, 0, 0, 0, MATE);
  }
}

function detalles(T, P, v, color) {
  const F = ficha(P, v), lados = [1, -1], yB = P.piso + F.bumpH / 2 + .015, zS = v === 'platon' ? P.zCola : P.zT;
  const bC = F.bumpColor ?? color;
  // parachoques
  const wFB = P.ancho(P.zF + .18) * 2 - .04;
  T.bloque(wFB, F.bumpH, .16, .05, bC, 0, yB, P.zF + .03, 0, 0, 0, F.bumpColor ? MATE : { seg: 1 });
  const wRB = v === 'platon' ? 1.78 : P.ancho(P.zCola - .12) * 2 - .04;
  T.bloque(wRB, F.bumpH, .16, .05, bC, 0, yB, P.zCola - .03, 0, 0, 0, F.bumpColor ? MATE : { seg: 1 });
  // persiana
  T.bloque(F.grilla[0], F.grilla[1], .035, .016, TONO.plastico, 0, F.grilla[2], P.zF - .012, 0, 0, 0, { mate: true, seg: 1 });
  T.caja(F.grilla[0] * .86, .014, .014, TONO.cromo, 0, F.grilla[2] + F.grilla[1] * .3, P.zF - .034);
  // farolas y stops
  for (const s of lados) {
    T.bloque(F.faro[0], F.faro[1], .05, F.faro[2], TONO.faro, s * F.faro[3], F.faro[4], P.zF - .012, 0, 0, 0, { seg: 1 });
    T.caja(F.faro[0] * .32, F.faro[1] * .5, .014, TONO.ambar, s * (F.faro[3] + F.faro[0] * .3), F.faro[4], P.zF - .04, 0, 0, 0, MATE);
    T.bloque(F.stop[0], F.stop[1], .05, F.stop[2], TONO.roja, s * F.stop[3], F.stop[4], zS + .012, 0, 0, 0, { seg: 1 });
    T.caja(F.stop[0] * .34, F.stop[1] * .26, .014, TONO.blanco, s * (F.stop[3] - F.stop[0] * .24), F.stop[4] - F.stop[1] * .25, zS + .04);
  }
  // placas
  const zPF = P.zF - .05, zPR = P.placaY == null ? P.zCola + .05 : P.zCola + .012;
  const yPR = P.placaY == null ? yB : F.placaY;
  for (const [x, y, z] of [[0, yB, zPF], [0, yPR, zPR]]) {
    T.caja(.35, .12, .012, NEGRO, x, y, z + (z > 0 ? -.004 : .004), 0, 0, 0, MATE);
    T.caja(.32, .09, .02, TONO.placa, x, y, z, 0, 0, 0, {});
  }
  // espejos, manijas, juntas, limpiaparabrisas, antena y exosto
  for (const s of lados) {
    const zE = P.cofre + .12, yE = P.hombro(zE) + .07, xE = s * (P.ancho(zE) + .055);
    T.bloque(.12, .075, .11, .024, F.bumpColor ?? color, xE, yE, zE, 0, 0, 0, { seg: 1 });
    T.caja(.05, .03, .04, NEGRO, s * (P.ancho(zE) + .012), yE - .025, zE, 0, 0, 0, MATE);
    for (const z of F.manijas) T.caja(.026, .026, .115, F.manija, s * (P.ancho(z) + .01), P.hombro(z) - .095, z, 0, 0, 0, F.manija === NEGRO ? MATE : {});
    for (const z of F.juntas) {
      const h = P.hombro(z), y0 = h - .42, y1 = h - .03;
      T.caja(.05, y1 - y0, .012, NEGRO, s * (P.ancho(z) - .023), (y0 + y1) / 2, z, 0, 0, 0, MATE);
    }
    const wz = P.cofre + .1, wy = P.techo(wz) + .015;
    T.caja(.3, .016, .022, NEGRO, s * .22, wy, wz, 0, s * .32, 0, MATE);
  }
  const zA = F.antenaZ, yA = P.techo(zA);
  T.cil(.006, .24, NEGRO, .28, yA + .12, zA, { seg: 4, mate: true });
  T.caja(.03, .025, .03, NEGRO, .28, yA + .012, zA, 0, 0, 0, MATE);
  T.cil(.028, .13, TONO.acero, .45, P.piso + .075, P.zCola + .015, { rx: Math.PI / 2, seg: 8, mate: true });
  // molduras laterales
  if (v !== 'taxi') {
    const z0 = P.ejeD + P.rPaso + .06, z1 = Math.min(P.ejeT - P.rPaso - .06, P.zT - .08);
    molduraLateral(T, P, z0, z1, NEGRO);
  }
  if (v === 'camioneta') {
    // molduras negras en los pasos
    for (const ax of [P.ejeD, P.ejeT]) for (const s of lados) {
      let prev = null;
      for (let i = 0; i <= 6; i++) {
        const a = .07 + (Math.PI - .14) * i / 6, z = ax + Math.cos(a) * P.rPaso, y = P.r + Math.sin(a) * P.rPaso + .012, x = s * (P.ancho(z) - .012);
        if (prev) T.tubo(prev, [x, y, z], .026, NEGRO, { seg: 5, mate: true });
        prev = [x, y, z];
      }
    }
    // barras de techo
    for (const s of lados) {
      let prev = null;
      for (let i = 0; i <= 3; i++) {
        const z = -.12 + 1.55 * i / 3, q = [s * P.riel(z) * .78, P.techo(z) + .055, z];
        if (prev) T.tubo(prev, q, .022, NEGRO, { seg: 5, mate: true });
        prev = q;
      }
      for (const z of [-.05, 1.38]) T.caja(.045, .07, .1, NEGRO, s * P.riel(z) * .78, P.techo(z) + .025, z, 0, 0, 0, MATE);
    }
    // llanta de repuesto atrás
    T.pon(new THREE.TorusGeometry(.2, .105, 10, 18), TONO.goma, 0, .96, P.zT + .12, 0, 0, 0, MATE);
    T.cil(.115, .17, TONO.rin, 0, .96, P.zT + .135, { rx: Math.PI / 2, seg: 14 });
    T.cil(.045, .19, TONO.negro, 0, .96, P.zT + .14, { rx: Math.PI / 2, seg: 8, mate: true });
  }
  if (v === 'platon') {
    // platón abierto: piso negro, paredes y portón
    const z0 = .75, z1 = 2.6;
    T.caja(1.8, .08, z1 - z0, NEGRO, 0, .9, (z0 + z1) / 2, 0, 0, 0, MATE);
    T.caja(1.8, .38, .07, color, 0, 1.12, .785, 0, 0, 0);
    T.caja(1.56, .31, .014, NEGRO, 0, 1.1, .827, 0, 0, 0, MATE);
    for (const s of lados) {
      T.caja(.07, .38, 1.78, color, s * .875, 1.12, 1.64, 0, 0, 0);
      T.caja(.016, .31, 1.68, NEGRO, s * .832, 1.1, 1.68, 0, 0, 0, MATE);
      T.caja(.09, .045, 1.78, NEGRO, s * .875, 1.33, 1.64, 0, 0, 0, MATE);
      T.caja(.07, .31, .35, color, s * .875, .775, .925, 0, 0, 0);
      T.caja(.07, .31, .66, color, s * .875, .775, 2.23, 0, 0, 0);
      T.caja(.07, .1, .8, color, s * .875, .88, 1.5, 0, 0, 0);
    }
    T.caja(1.8, .38, .07, color, 0, 1.12, 2.565, 0, 0, 0);
    T.caja(1.56, .31, .014, NEGRO, 0, 1.1, 2.524, 0, 0, 0, MATE);
    // soportes del parachoques trasero
    for (const s of lados) T.caja(.08, .52, .12, TONO.plastico, s * .55, .63, 2.5, 0, 0, 0, MATE);
    // moldura negra del paso trasero
    for (const s of lados) {
      let prev = null;
      for (let i = 0; i <= 6; i++) {
        const a = .07 + (Math.PI - .14) * i / 6, z = P.ejeT + Math.cos(a) * P.rPaso, y = P.r + Math.sin(a) * P.rPaso + .012;
        const q = [s * .9, y, z];
        if (prev) T.tubo(prev, q, .028, NEGRO, { seg: 5, mate: true });
        prev = q;
      }
    }
    // antivuelco de tubo
    const acero = TONO.acero, rb = .03, oT = { seg: 6 };
    for (const s of lados) {
      T.tubo([s * .72, .94, .88], [s * .72, 1.62, .88], rb, acero, oT);
      T.tubo([s * .72, 1.62, .88], [s * .72, 1.08, 1.36], rb, acero, oT);
    }
    T.tubo([-.72, 1.62, .88], [.72, 1.62, .88], rb, acero, oT);
    // carga: canastillas y bulto
    const cajas = [[-.43, 1.08, 1.25, .42, .28, .34, .025, 0xd23b2a], [.4, 1.08, 1.3, .42, .28, .34, -.03, 0x2e6fbb], [.41, 1.08, 1.72, .42, .28, .34, .04, 0xe0a51b], [-.43, 1.36, 1.25, .42, .28, .34, .02, 0x3f9a4a]];
    for (const [x, y, z, w, h, l, giro, c] of cajas) T.bloque(w, h, l, .035, c, x, y, z, 0, giro, 0, { seg: 1 });
    T.bloque(.55, .36, .48, .15, 0x5a5145, -.15, 1.1, 2.15, 0, .08, 0, { seg: 1, mate: true });
  }
  if (v === 'taxi') {
    // cocuyo en el techo
    const y0 = P.techo(.25);
    T.caja(.46, .04, .18, NEGRO, 0, y0 + .02, .25, 0, 0, 0, MATE);
    T.bloque(.36, .1, .15, .028, TONO.blanco, 0, y0 + .09, .25, 0, 0, 0, { seg: 1 });
    T.caja(.3, .018, .012, NEGRO, 0, y0 + .09, .25 - .078, 0, 0, 0, MATE);
    // franja a cuadros negros
    for (const s of lados) for (let fila = 0; fila < 2; fila++) {
      for (let i = 0; i < 8; i++) {
        const z = -.45 + i * .15 + fila * .075;
        if (z > .7) continue;
        const h = P.hombro(z), y = h - .1 - fila * .085, x = s * (P.ancho(z) - (fila ? .026 : .016));
        T.caja(.03, .078, .088, NEGRO, x, y, z, 0, 0, 0, MATE);
      }
    }
  }
}

export function crearCarro(variante, color) {
  const P = (PERFILES[variante] || pSedan)();
  const col = variante === 'taxi' ? 0xf4c10f : (color >>> 0);
  const clave = `carro:${variante}:${col}`;
  return armar({
    clave, l: P.l, w: P.w,
    cerca: T => {
      T.suave(cascaron(P), colores(col), { niveles: 1, mates: ['negro'] });
      ruedas(T, P, false);
      detalles(T, P, variante, col);
    },
    lejos: T => lejosAuto(T, P, variante, col)
  });
}
