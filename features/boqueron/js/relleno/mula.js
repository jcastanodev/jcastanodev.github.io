// Tractomula colombiana de trompa larga con semirremolque de tres ejes.
import * as THREE from 'three';
import { armar, taller, TONO } from './base.js';
import { jaula } from '../suave.js';

const LONA = 0x183a64, LONA2 = 0x102a4a, MADERA = 0x8a6a44, MADERA2 = 0x6b5032, INOX = 0xd2d7da, HUESO = 0xeeebe2, NERVIO = 0xe3dfd2;

// Cabezote: trompa larga, cabina, camarote y chasis.
function cabezote(T, color) {
  // Trompa: secciones de adelante hacia atrás, borde superior redondeado.
  const sec = [[-8.05, .62, 1.95], [-7.9, .74, 2.0], [-7.2, .90, 2.14], [-6.3, .98, 2.20]];
  const jaulaTrompa = jaula(sec.map(([z, w, t]) => ({ z, p: [[0, 1.05], [w * .78, 1.05], [w, 1.18], [w, t - .22], [w * .92, t - .05], [w * .58, t], [0, t]] })), { tapas: 'pintura', filos: [['largo', 3, 1.2], ['largo', 4, 1.4]] });
  T.suave(jaulaTrompa, { pintura: color }, { niveles: 2, angulo: 42 });
  // Persiana cromada vertical.
  T.bloque(1.06, .80, .10, .03, TONO.cromo, 0, 1.52, -8.08, 0, 0, 0, { seg: 1 });
  T.caja(.94, .68, .05, TONO.negro, 0, 1.52, -8.10);
  for (let i = 0; i < 12; i++) T.caja(.035, .64, .05, TONO.cromo, -.40 + i * .073, 1.52, -8.14);
  // Parachoques grueso y exploradoras.
  T.bloque(2.5, .24, .26, .06, TONO.cromo, 0, .62, -8.07, 0, 0, 0, { seg: 2 });
  for (const s of [-1, 1]) {
    T.cil(.10, .10, TONO.cromo, s * .78, .64, -8.12, { rx: Math.PI / 2, seg: 10 });
    T.cil(.072, .03, TONO.faro, s * .78, .64, -8.185, { rx: Math.PI / 2, seg: 10 });
  }
  // Guardabarros delanteros redondeados, farola doble y direccional ámbar.
  for (const s of [-1, 1]) {
    T.pon(new THREE.TorusGeometry(.6, .09, 6, 14, Math.PI), color, s * 1.08, .52, -7.0, 0, Math.PI / 2, 0);
    T.bloque(.36, .44, .80, .08, color, s * .80, 1.30, -7.72, 0, 0, 0, { seg: 1 });
    T.caja(.31, .24, .06, TONO.negro, s * .80, 1.28, -8.09);
    for (const d of [-.07, .07]) T.caja(.115, .17, .04, TONO.faro, s * .80 + d, 1.28, -8.125);
    T.caja(.22, .07, .06, TONO.ambar, s * .80, 1.46, -8.09);
  }
  // Cabina.
  T.bloque(2.3, 2.0, 1.7, .12, color, 0, 2.0, -5.45, 0, 0, 0, { seg: 2 });
  for (const s of [-1, 1]) {
    T.caja(.88, .72, .04, TONO.vidrio, s * .55, 2.42, -6.24, .16, 0, 0);
    T.caja(.03, .76, 1.28, TONO.negro, s * 1.154, 2.42, -5.42);
    T.caja(.024, .62, 1.14, TONO.vidrio, s * 1.168, 2.45, -5.42);
    T.caja(.035, .045, .22, TONO.cromo, s * 1.172, 2.0, -5.15);
    // Escalones y tanque cromado bajo la puerta.
    T.caja(.28, .06, .42, TONO.acero, s * 1.15, .54, -5.95);
    T.caja(.28, .06, .42, TONO.acero, s * 1.15, .82, -5.95);
    T.caja(.08, .34, .08, TONO.negro, s * 1.03, .68, -5.95);
    T.cil(.33, 1.3, TONO.cromo, s * .95, .78, -4.95, { rx: Math.PI / 2, seg: 18 });
    for (const z of [-5.28, -4.62]) T.cil(.348, .07, TONO.acero, s * .95, .78, z, { rx: Math.PI / 2, seg: 14 });
    // Espejos grandes en brazo doble.
    T.bloque(.07, .46, .24, .03, TONO.negro, s * 1.255, 2.25, -6.12, 0, 0, 0, { seg: 1 });
    T.caja(.055, .38, .02, TONO.vidrio, s * 1.255, 2.25, -5.995);
    T.tubo([s * 1.11, 2.68, -6.17], [s * 1.25, 2.48, -6.12], .022, TONO.negro, { seg: 5, mate: true });
    T.tubo([s * 1.11, 1.98, -6.17], [s * 1.25, 2.03, -6.12], .022, TONO.negro, { seg: 5, mate: true });
    // Guardabarros traseros sobre los ejes de tracción.
    T.caja(.50, .07, 2.45, TONO.negro, s * 1.02, 1.09, -2.98);
    T.caja(.05, .18, 2.42, TONO.negro, s * 1.255, 1.01, -2.98);
  }
  // Parteluz, visera de acero.
  T.caja(.10, .76, .06, color, 0, 2.42, -6.24, .16, 0, 0);
  T.caja(2.06, .07, .5, TONO.acero, 0, 2.89, -6.42, .10, 0, 0);
  // Camarote y deflector inclinado.
  T.bloque(2.3, 2.35, 1.1, .12, color, 0, 2.175, -4.05, 0, 0, 0, { seg: 2 });
  for (const s of [-1, 1]) T.caja(.022, .34, .46, TONO.vidrio, s * 1.157, 2.55, -4.05);
  T.bloque(2.10, .12, 1.2, .05, color, 0, 3.68, -4.08, -.38, 0, 0, { seg: 1 });
  for (let i = 0; i < 5; i++) T.caja(.12, .07, .06, TONO.ambar, -.68 + i * .34, 3.39, -4.42);
  // Escapes verticales cromados con protector, codo, cornetas.
  for (const s of [-1, 1]) {
    T.cil(.072, 2.75, TONO.cromo, s * 1.19, 2.42, -4.62, { seg: 10 });
    T.cil(.102, 1.15, TONO.acero, s * 1.19, 2.15, -4.62, { seg: 12 });
    for (const y of [1.82, 2.15, 2.48]) for (const a of [-.7, 0, .7]) T.caja(.01, .028, .028, TONO.negro, s * (1.19 + Math.cos(a) * .103), y, -4.62 + Math.sin(a) * .103, 0, 0, 0, { mate: true });
    T.tubo([s * 1.19, 3.79, -4.62], [s * 1.19, 3.94, -4.46], .072, TONO.cromo, { seg: 8 });
    T.cil(.032, .56, TONO.cromo, s * .40, 3.12, -5.65, { rx: Math.PI / 2, r2: .075, seg: 8 });
    T.caja(.06, .10, .08, TONO.negro, s * .40, 3.04, -5.72);
  }
  // Chasis, quinta rueda y mangueras en espiral.
  for (const s of [-1, 1]) T.caja(.14, .26, 6.1, TONO.negro, s * .46, .95, -5.05);
  for (const z of [-7.2, -5.4, -3.4]) T.caja(.92, .12, .14, TONO.negro, 0, .95, z);
  T.cil(.55, .14, TONO.acero, 0, 1.12, -2.55, { seg: 18 });
  T.caja(.70, .16, .72, TONO.negro, 0, 1.02, -2.55);
  for (const s of [-1, 1]) {
    let ant = null;
    for (let k = 0; k <= 7; k++) {
      const t = k / 7, a = t * Math.PI * 8;
      const p = [s * .22 + s * .05 * Math.cos(a), 1.35 - .46 * Math.sin(Math.PI * t) + .06 * Math.sin(a), -4.55 + 1.35 * t];
      if (ant) T.tubo(ant, p, .022, s < 0 ? TONO.roja : TONO.negro, { seg: 5, mate: true });
      ant = p;
    }
  }
}

// Semirremolque común: plataforma, patas, vigas, barra, faldones, cinta, placa y letrero.
function baseRemolque(T, variante) {
  T.caja(2.5, .12, 11.35, TONO.acero, 0, 1.19, 2.475);
  for (const s of [-1, 1]) T.caja(.14, .22, 11.1, TONO.negro, s * .55, 1.0, 2.45);
  // Patas de apoyo.
  for (const s of [-1, 1]) {
    T.caja(.12, 1.06, .12, TONO.acero, s * .80, .64, -.85);
    T.caja(.30, .10, .30, TONO.acero, s * .80, .06, -.85);
  }
  T.caja(1.55, .06, .07, TONO.negro, 0, .52, -.85);
  // Viga lateral.
  for (const s of [-1, 1]) {
    T.caja(.07, .16, 9.7, TONO.acero, s * 1.21, .78, 2.35);
    for (const z of [-2.1, -.2, 1.7, 3.6, 5.5, 7.2]) T.caja(.06, .42, .08, TONO.negro, s * 1.19, .98, z);
  }
  // Barra antiempotramiento y soportes.
  T.caja(2.25, .16, .12, TONO.acero, 0, .55, 8.09);
  for (const s of [-1, 1]) T.caja(.10, .56, .08, TONO.negro, s * .78, .84, 8.07);
  // Faldones de caucho.
  for (const s of [-1, 1]) {
    T.caja(.66, .56, .04, TONO.goma, s * .94, .64, -1.72, 0, 0, 0, { mate: true });
    T.caja(.66, .86, .04, TONO.goma, s * .94, .69, 7.76, 0, 0, 0, { mate: true });
  }
  // Cinta reflectiva lateral: tramos de .3 m alternando roja y blanca.
  for (const s of [-1, 1]) {
    T.caja(.012, .09, 10.9, TONO.negro, s * 1.285, 1.34, 2.6);
    for (let i = 0; i < 36; i++) T.caja(.014, .085, .29, i % 2 ? HUESO : TONO.roja, s * 1.293, 1.34, -2.65 + i * .3, 0, 0, 0, { mate: true });
  }
  // Cinta trasera, placa y barra de luces.
  T.caja(2.46, .16, .05, TONO.acero, 0, 1.34, 8.115);
  for (let i = 0; i < 8; i++) T.caja(.29, .10, .02, i % 2 ? HUESO : TONO.roja, -1.05 + i * .3, 1.34, 8.15, 0, 0, 0, { mate: true });
  T.caja(2.45, .26, .16, TONO.negro, 0, 1.02, 8.09);
  for (const s of [-1, 1]) for (const x of [.50, .77, 1.04]) T.cil(.075, .04, TONO.roja, s * x, 1.04, 8.175, { rx: Math.PI / 2, seg: 10 });
  for (const s of [-1, 1]) T.cil(.052, .03, TONO.ambar, s * 1.17, 1.04, 8.18, { rx: Math.PI / 2, seg: 8 });
  T.caja(.56, .20, .025, TONO.negro, 0, 1.02, 8.155);
  T.caja(.50, .15, .02, TONO.placa, 0, 1.02, 8.18);
  // Letrero amarillo con borde negro, sin texto.
  if (variante !== 0) for (const x of variante === 1 ? [.12, .96] : [.12, .98]) T.caja(.06, .76, .06, TONO.negro, x, 3.30, 8.08);
  T.caja(1.06, .40, .025, TONO.negro, .55, 3.60, 8.14);
  T.caja(.94, .28, .03, TONO.placa, .55, 3.60, 8.16);
  return T;
}

// Furgón blanco hueso con corrugado vertical real.
function furgon(T) {
  T.caja(2.56, 2.75, 11.32, HUESO, 0, 2.625, 2.46);
  for (const s of [-1, 1]) for (let i = 0; i < 37; i++) T.caja(.028, 2.46, .045, NERVIO, s * 1.286, 2.71, -2.95 + i * .3);
  for (const s of [-1, 1]) T.caja(1.22, 2.54, .02, HUESO, s * .63, 2.635, 8.13);
  T.caja(.035, 2.58, .014, TONO.negro, 0, 2.63, 8.147);
  for (const x of [-.95, -.34, .34, .95]) {
    T.cil(.018, 2.36, TONO.cromo, x, 2.56, 8.15, { seg: 6 });
    T.caja(.09, .055, .02, TONO.cromo, x + .03, 1.98, 8.16);
  }
  for (const s of [-1, 1]) for (const y of [1.55, 2.63, 3.70]) T.caja(.06, .16, .025, TONO.cromo, s * 1.25, y, 8.14);
  T.caja(2.5, .05, .02, TONO.acero, 0, 3.87, 8.14);
}

// Carpado: lona azul oscuro con ondas entre 9 arcos, cuerdas, estacas y compuerta de madera.
function carpado(T) {
  T.caja(2.5, .05, 11.3, MADERA, 0, 1.27, 2.475);
  const perfil = t => [[1.20, 1.30], [1.255, 1.80], [1.22, 2.45], [1.02, t - .55], [.62, t - .10], [0, t]];
  const secs = [];
  for (let k = 0; k <= 18; k++) secs.push({ z: -3.15 + k * .625, p: perfil(k % 2 ? 3.42 : 3.02) });
  T.suave(jaula(secs, { etiqueta: () => 'lona', tapas: 'lona' }), { lona: LONA }, { niveles: 1, mates: ['lona'], angulo: 62 });
  for (let k = 0; k <= 18; k += 2) {
    // 9 arcos en las crestas (k impar), más el borde delantero.
    const z = -3.15 + (k + 1) * .625; if (z > 8.0) continue;
    const r = perfil(3.42).slice(0, -1);
    const pts = [...r.map(([x, y]) => [-x, y]), [0, 3.43], ...r.slice().reverse().map(([x, y]) => [x, y])];
    for (let j = 0; j < pts.length - 1; j++) T.tubo([pts[j][0], pts[j][1] + .005, z], [pts[j + 1][0], pts[j + 1][1] + .005, z], .035, LONA2, { seg: 4, mate: true });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) T.caja(.06, 1.92, .06, MADERA, s * 1.27, 2.22, -2.525 + i * 1.25);
    T.caja(.045, .42, 11.2, MADERA2, s * 1.23, 1.46, 2.47);
    T.caja(.045, .25, 11.1, MADERA2, s * 1.235, 2.02, 2.47);
    for (const y of [1.90, 2.55]) T.tubo([s * 1.274, y, -3.05], [s * 1.274, y, 8.02], .021, 0xc9b689, { seg: 4, mate: true });
  }
  // Compuerta trasera de estacas de madera.
  for (let i = 0; i < 7; i++) T.caja(.27, 1.55, .09, MADERA, -1.02 + i * .34, 2.08, 8.11);
  for (const y of [1.58, 2.55]) T.caja(2.32, .11, .06, MADERA2, 0, y, 8.165);
}

// Tanque elíptico inoxidable con anillos, pasarela, escalera y rombo de peligro.
function tanque(T) {
  T.cil(1, 11.2, INOX, 0, 2.45, 2.475, { rx: Math.PI / 2, seg: 28, escala: [1.22, 1, .95] });
  for (const z of [-2.90, -.85, 1.30, 3.65, 5.90, 7.95]) T.pon(new THREE.TorusGeometry(1, .032, 5, 22), TONO.acero, 0, 2.45, z, 0, 0, 0, { escala: [1.22, .95, 1] });
  for (const z of [-1.6, 2.45, 6.5]) T.caja(2.18, .24, .36, TONO.negro, 0, 1.37, z);
  // Pasarela superior con baranda.
  T.caja(.52, .06, 9.6, TONO.acero, 0, 3.42, 2.45);
  for (let i = 0; i < 12; i++) T.caja(.44, .025, .06, TONO.negro, 0, 3.462, -1.7 + i * .75);
  for (const s of [-1, 1]) {
    T.tubo([s * .25, 3.80, -1.6], [s * .25, 3.80, 6.8], .022, TONO.acero, { seg: 4 });
    for (const z of [-1.6, 1.2, 4.0, 6.8]) T.tubo([s * .25, 3.43, z], [s * .25, 3.80, z], .022, TONO.acero, { seg: 4 });
  }
  // Escalera trasera.
  for (const s of [-1, 1]) T.tubo([s * .28, 1.12, 8.13], [s * .28, 3.52, 8.13], .026, TONO.acero, { seg: 5 });
  for (let i = 0; i < 8; i++) T.cil(.022, .56, TONO.acero, 0, 1.36 + i * .28, 8.13, { acostado: true, seg: 6 });
  // Rombo de peligro genérico, sin texto.
  T.caja(.46, .46, .02, TONO.negro, .78, 2.35, 8.09, 0, 0, Math.PI / 4);
  T.caja(.36, .36, .035, TONO.placa, .78, 2.35, 8.105, 0, 0, Math.PI / 4);
}

function cerca(T, color, variante) {
  cabezote(T, color);
  baseRemolque(T, variante);
  if (variante === 0) furgon(T); else if (variante === 1) carpado(T); else tanque(T);
  for (const s of [-1, 1]) {
    T.rueda(s * 1.08, -7.0, .52, .32, s, { huecos: 10 });
    for (const z of [-3.6, -2.35, 4.6, 5.85, 7.1]) T.rueda(s * 1.12, z, .52, .32, s, { huecos: 10, doble: true });
  }
}

function lejos(T, color, variante) {
  // Silueta: trompa, cabina, camarote, remolque, ruedas y stops.
  T.caja(1.85, 1.05, 1.75, color, 0, 1.60, -7.175);
  T.caja(1.10, .70, .10, TONO.cromo, 0, 1.52, -8.10);
  T.caja(2.5, .24, .26, TONO.cromo, 0, .62, -8.07);
  T.caja(2.3, 2.0, 1.7, color, 0, 2.0, -5.45);
  T.caja(2.3, 2.35, 1.1, color, 0, 2.175, -4.05);
  T.caja(.16, .26, 6.1, TONO.negro, 0, .95, -5.05);
  T.caja(2.5, .14, 11.35, TONO.negro, 0, 1.19, 2.475);
  if (variante === 0) T.caja(2.56, 2.75, 11.35, HUESO, 0, 2.625, 2.475);
  else if (variante === 1) { T.caja(2.5, .18, 11.3, MADERA, 0, 1.31, 2.475); T.caja(2.45, 2.05, 11.25, LONA, 0, 2.38, 2.475); }
  else { T.cil(1, 11.2, INOX, 0, 2.45, 2.475, { rx: Math.PI / 2, seg: 8, escala: [1.22, 1, .95] }); T.caja(.5, .06, 9.6, TONO.acero, 0, 3.42, 2.45); }
  T.caja(2.45, .26, .16, TONO.negro, 0, 1.02, 8.09);
  for (const s of [-1, 1]) for (const x of [.50, .77, 1.04]) T.caja(.13, .13, .04, TONO.roja, s * x, 1.04, 8.18);
  T.caja(1.06, .40, .03, TONO.placa, .55, 3.60, 8.14);
  for (const s of [-1, 1]) {
    T.cil(.52, .32, TONO.goma, s * 1.08, .52, -7.0, { acostado: true, seg: 8, mate: true });
    for (const z of [-3.6, -2.35, 4.6, 5.85, 7.1]) T.cil(.52, .68, TONO.goma, s * .94, .52, z, { acostado: true, seg: 8, mate: true });
  }
}

export function crearMula(color, variante = 0) {
  return armar({
    clave: `mula-${variante}-${color}`, l: 16.4, w: 2.6,
    cerca: T => cerca(T, color, variante),
    lejos: T => lejos(T, color, variante),
  });
}
