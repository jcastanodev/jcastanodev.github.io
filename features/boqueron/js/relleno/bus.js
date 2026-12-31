// Bus intermunicipal y buseta urbana: carrocería por secciones con jaula de suave.js y detalles en piezas.
import { armar, TONO } from './base.js';
import { jaula } from '../suave.js';

const perfilBus = [[0,.34],[1.08,.34],[1.2,.42],[1.24,.9],[1.25,1.45],[1.25,1.62],[1.22,2.55],[1.2,2.72],[1.12,3.02],[.9,3.2],[.45,3.28],[0,3.3]];
const perfilBuseta = [[0,.38],[.94,.38],[1.05,.46],[1.08,.85],[1.1,1.3],[1.1,1.42],[1.08,2.35],[1.05,2.5],[.98,2.68],[.78,2.78],[.4,2.83],[0,2.85]];
const zBus = [-5.1,-4.6,-3.95,-3.6,-2.5,-1.55,-.45,.75,1.55,2.2,3.3,4.25,4.85,5.1];
const zBuseta = [-3.05,-2.8,-1.7,-.675,-.075,-.02,.58,.635,1.235,1.29,1.5,1.89,1.945,2.545,2.6,3.2,3.44];
const ventanas = [[-.675,-.075],[-.02,.58],[.635,1.235],[1.29,1.89],[1.945,2.545],[2.6,3.2]];
const VIDRIO = 0x16242e;

// Sección transversal: estira el ancho, levanta el piso en los pasos de rueda y corre hacia atrás el frente.
const seccion = (perfil, z, { ancho = 1, arco = false, inclina = 0, yArco = 1.02, alto = 3.3 } = {}) => ({
  z, p: perfil.map(([x, y], j) => {
    const yy = arco && j <= 3 ? Math.max(y, yArco) : y, dz = inclina ? Math.max(0, Math.min(1, (y - 1.2) / (alto - 1.2))) * inclina : 0;
    return [x * ancho, yy, dz];
  })
});

function carroceriaBus(T, color) {
  const secciones = zBus.map((z, i) => {
    const arco = i === 3 || i === 4 || i === 9 || i === 10, frente = i <= 1;
    return seccion(perfilBus, z, { ancho: frente ? .9 : 1, arco, inclina: frente ? .45 : 0, yArco: 1.02, alto: 3.3 });
  });
  const etiqueta = (i, j) => {
    if (j === 5) return 'vidrio';
    if (j <= 3) return 'color';
    if (j === 4) return (zBus[i] + zBus[i + 1]) / 2 > -.5 ? 'color' : 'pintura';
    return 'pintura';
  };
  T.suave(
    jaula(secciones, { etiqueta, filos: [['largo', 5, 2], ['largo', 6, 2], ['aro', 0, 2]], tapas: { delante: 'pintura', atras: 'pintura' } }),
    { pintura: TONO.blanco, color, vidrio: VIDRIO }, { niveles: 2 }
  );
}

function detallesBus(T, color) {
  const vidrio = VIDRIO, negro = TONO.negro, cromo = TONO.cromo, acero = TONO.acero;
  // parachoques con canto, farolas, exploradoras, placa y salidas de escape
  for (const z of [-5.0, 5.0]) T.bloque(2.25, .32, .2, .1, TONO.plastico, 0, .55, z, 0, 0, 0, { seg: 1, mate: true });
  T.bloque(1.84, .4, .05, .02, color, 0, .9, -5.085, 0, 0, 0, { seg: 1 });
  T.caja(.44, .16, .03, TONO.placa, 0, .93, 5.088);
  for (const s of [-1, 1]) {
    T.caja(.64, .2, .06, negro, s * .77, 1.12, -5.08, 0, 0, 0, { mate: true });
    T.caja(.42, .14, .05, TONO.faro, s * .72, 1.12, -5.088);
    T.caja(.13, .14, .055, TONO.ambar, s * .98, 1.12, -5.088);
    T.cil(.09, .08, TONO.faro, s * .72, .64, -5.08, { rx: Math.PI / 2, seg: 10 });
    // espejos tipo antena: brazo al frente y caja colgando
    T.tubo([s * 1.0, 2.72, -4.78], [s * 1.36, 2.9, -5.22], .022, negro, { seg: 6 });
    T.caja(.13, .34, .07, negro, s * 1.36, 2.57, -5.23, 0, 0, 0, { mate: true });
    T.caja(.085, .25, .015, cromo, s * 1.36, 2.57, -5.27);
    // stops verticales de tres piezas
    for (const [k, c] of [[1.42, TONO.roja], [1.22, TONO.ambar], [1.02, TONO.roja]]) T.caja(.14, .17, .05, c, s * 1.04, k, 5.075);
    // tubo de escape bajo el parachoques
    T.cil(.055, .4, acero, s * .52, .31, 4.9, { rx: Math.PI / 2, seg: 10 });
  }
  // parabrisas panorámico, letrero de ruta y limpiabrisas
  T.bloque(1.9, 1.3, .05, .03, vidrio, 0, 2.02, -4.97, .2, 0, 0, { seg: 1 });
  T.caja(1.74, .28, .06, negro, 0, 2.96, -4.715, 0, 0, 0, { mate: true });
  for (const s of [-1, 1]) T.caja(.56, .025, .03, negro, s * .42, 1.45, -5.1, .2, 0, s * .36, { mate: true });
  // luneta y persianas del motor
  T.bloque(1.86, .78, .05, .03, vidrio, 0, 2.18, 5.07, 0, 0, 0, { seg: 1 });
  T.caja(1.22, .72, .03, TONO.plastico, 0, 1.1, 5.06, 0, 0, 0, { mate: true });
  for (let k = 0; k < 12; k++) T.caja(1.16, .026, .05, negro, 0, .78 + k * .058, 5.075, 0, 0, 0, { mate: true });
  // puerta delantera derecha con marco y vidrio
  T.caja(.06, 1.74, .72, vidrio, 1.235, 1.65, -1.95);
  for (const y of [.75, 2.56]) T.caja(.07, .05, .82, negro, 1.235, y, -1.95, 0, 0, 0, { mate: true });
  for (const z of [-2.36, -1.54]) T.caja(.07, 1.86, .05, negro, 1.235, 1.655, z, 0, 0, 0, { mate: true });
  T.caja(.07, .05, .82, negro, 1.235, 1.655, -1.95, 0, 0, 0, { mate: true });
  T.caja(.05, .05, .2, cromo, 1.27, 1.15, -1.7);
  // parteluces sobre la banda de vidrio
  for (const z of [-3.35, -1.15, .25, 1.65, 3.05]) for (const s of [-1, 1]) T.caja(.09, .96, .09, negro, s * 1.215, 2.085, z, 0, 0, 0, { mate: true });
  // bodegas inferiores: ranuras, divisiones y manijas
  for (const s of [-1, 1]) {
    for (const y of [.62, 1.32]) T.caja(.05, .025, 3.95, negro, s * 1.215, y, 0, 0, 0, 0, { mate: true });
    for (const z of [-2.05, -.68, .68, 2.05]) T.caja(.05, .76, .025, negro, s * 1.215, .97, z, 0, 0, 0, { mate: true });
    for (const z of [-1.36, 0, 1.36]) T.caja(.055, .045, .22, cromo, s * 1.245, .97, z);
  }
  // dos aires acondicionados en el techo y claraboyas
  for (const z of [-1.75, 1.7]) {
    T.bloque(1.36, .2, 1.75, .07, TONO.blanco, 0, 3.35, z, 0, 0, 0, { seg: 1 });
    for (const s of [-1, 1]) T.caja(.015, .08, .95, negro, s * .68, 3.35, z, 0, 0, 0, { mate: true });
  }
  for (const z of [-3.55, 0, 3.62]) T.caja(.8, .045, .95, vidrio, 0, 3.3, z);
}

function lejosBus(T, color) {
  T.caja(2.46, 1.3, 10.1, color, 0, .99, 0, 0, 0, 0, { mate: false });
  T.caja(2.42, 1.7, 9.96, TONO.blanco, 0, 2.49, 0);
  T.caja(2.47, .86, 8.65, VIDRIO, 0, 2.08, .1);
  T.caja(1.96, 1.1, .08, VIDRIO, 0, 1.98, -4.7, .28, 0, 0);
  T.caja(1.86, .74, .08, VIDRIO, 0, 2.18, 4.96);
  T.caja(2.2, .28, .2, TONO.plastico, 0, .55, 5.0, 0, 0, 0, { mate: true });
  T.caja(2.2, .28, .2, TONO.plastico, 0, .55, -5.0, 0, 0, 0, { mate: true });
  for (const s of [-1, 1]) {
    T.caja(.15, .6, .06, TONO.roja, s * 1.04, 1.18, 5.09);
    T.caja(.45, .14, .06, TONO.faro, s * .75, 1.1, -5.07);
    for (const z of [-3.05, 2.75]) T.cil(.5, .32, TONO.goma, s * 1.08, .5, z, { acostado: true, seg: 8, mate: true });
  }
}

export function crearBus(color) {
  return armar({
    clave: `bus-${color}`, l: 10.2, w: 2.5,
    cerca: T => { carroceriaBus(T, color); detallesBus(T, color); for (const s of [-1, 1]) { T.rueda(s * 1.08, -3.05, .5, .28, s, { huecos: 10 }); T.rueda(s * 1.08, 2.75, .5, .28, s, { huecos: 10, doble: true }); } },
    lejos: T => lejosBus(T, color)
  });
}

function carroceriaBuseta(T, color) {
  const secciones = zBuseta.map((z, i) => seccion(perfilBuseta, z, {
    arco: i === 1 || i === 2 || i === 10 || i === 15, inclina: i === 0 ? .1 : 0, yArco: .84, alto: 2.85
  }));
  const esVentana = i => {
    const a = zBuseta[i], b = zBuseta[i + 1];
    if (a >= -2.8001 && b <= -1.5499) return true;
    return ventanas.some(([c, d]) => a >= c - .001 && b <= d + .001);
  };
  const etiqueta = (i, j) => {
    if (j === 5) return esVentana(i) ? 'vidrio' : 'color';
    if (j >= 6) return 'pintura';
    return 'color';
  };
  T.suave(
    jaula(secciones, { etiqueta, filos: [['largo', 5, 2], ['largo', 6, 2]], tapas: { delante: 'color', atras: 'color' } }),
    { pintura: TONO.blanco, color, vidrio: VIDRIO }, { niveles: 2 }
  );
}

function detallesBuseta(T, color) {
  const vidrio = VIDRIO, negro = TONO.negro, cromo = TONO.cromo, acero = TONO.acero;
  // trompa corta, parrilla y farolas
  T.bloque(1.86, .72, .6, .12, color, 0, 1.0, -3.19, 0, 0, 0, { seg: 1 });
  T.caja(1.16, .34, .05, negro, 0, 1.0, -3.485, 0, 0, 0, { mate: true });
  for (const y of [.91, 1.0, 1.09]) T.caja(.98, .025, .03, cromo, 0, y, -3.515);
  for (const s of [-1, 1]) {
    T.caja(.3, .16, .05, TONO.faro, s * .72, 1.07, -3.495);
    T.caja(.1, .16, .055, TONO.ambar, s * .91, 1.07, -3.495);
    T.caja(.16, .18, .05, TONO.roja, s * .88, .95, 3.465);
    T.caja(.16, .12, .055, TONO.ambar, s * .88, .78, 3.465);
  }
  T.bloque(2.02, .3, .22, .1, TONO.plastico, 0, .55, -3.39, 0, 0, 0, { seg: 1, mate: true });
  T.bloque(2.02, .3, .22, .1, TONO.plastico, 0, .55, 3.39, 0, 0, 0, { seg: 1, mate: true });
  T.caja(.42, .15, .03, TONO.placa, 0, .95, 3.475);
  // parabrisas, limpiabrisas y luneta
  T.bloque(1.8, 1.1, .05, .03, vidrio, 0, 1.94, -3.03, .066, 0, 0, { seg: 1 });
  for (const s of [-1, 1]) {
    T.caja(.52, .025, .03, negro, s * .38, 1.44, -3.09, .05, 0, s * .32, { mate: true });
  }
  T.bloque(1.56, .64, .05, .03, vidrio, 0, 2.02, 3.45, 0, 0, 0, { seg: 1 });
  // dos franjas blancas a los lados
  for (const s of [-1, 1]) for (const y of [.66, 1.1]) T.caja(.045, .11, 5.95, TONO.blanco, s * 1.09, y, .15);
  // puerta doble derecha con marco y vidrio, detrás del paso de rueda
  T.caja(.06, 1.64, .84, vidrio, 1.09, 1.56, -1.2);
  T.caja(.06, .32, .84, color, 1.09, .62, -1.2);
  for (const y of [.46, 2.42]) T.caja(.075, .05, .9, negro, 1.09, y, -1.2, 0, 0, 0, { mate: true });
  for (const z of [-1.62, -1.2, -.78]) T.caja(.075, 2.0, .05, negro, 1.09, 1.44, z, 0, 0, 0, { mate: true });
  // parrilla de techo con patas, maletas y bulto con lona
  for (const s of [-1, 1]) {
    T.caja(.05, .05, 5.6, acero, s * .78, 2.9, .1);
    for (const z of [-2.5, -1.0, .6, 2.6]) T.caja(.06, .16, .06, acero, s * .72, 2.82, z);
  }
  for (const z of [-2.5, -1.3, 0, 1.3, 2.65]) T.caja(1.6, .05, .05, acero, 0, 2.9, z);
  T.caja(.56, .3, .82, 0x7a4a32, -.36, 3.07, -1.45);
  T.caja(.62, .26, .72, 0x2f5b7a, .32, 3.05, -.35);
  T.caja(.48, .24, .58, TONO.plastico, -.3, 3.04, .55);
  T.bloque(1.14, .38, .84, .17, 0x556b5d, 0, 3.1, 1.58, 0, 0, 0, { seg: 1 });
  for (const z of [1.4, 1.76]) T.caja(1.18, .05, .06, negro, 0, 3.2, z, 0, 0, 0, { mate: true });
}

function lejosBuseta(T, color) {
  T.caja(2.15, 1.85, 6.85, color, 0, 1.3, 0);
  T.caja(2.1, .62, 6.75, TONO.blanco, 0, 2.54, 0);
  T.caja(2.19, .85, 4.1, VIDRIO, 0, 1.9, 1.25);
  T.caja(1.8, .94, .07, VIDRIO, 0, 1.94, -3.04, .06, 0, 0);
  T.caja(1.56, .58, .07, VIDRIO, 0, 2.02, 3.45);
  T.caja(1.85, .68, .56, color, 0, .98, -3.21);
  T.caja(2.05, .26, .2, TONO.plastico, 0, .55, 3.39, 0, 0, 0, { mate: true });
  T.caja(2.05, .26, .2, TONO.plastico, 0, .55, -3.39, 0, 0, 0, { mate: true });
  for (const s of [-1, 1]) {
    T.caja(.16, .2, .06, TONO.roja, s * .88, .95, 3.45);
    T.caja(.3, .15, .06, TONO.faro, s * .72, 1.07, -3.495);
    for (const y of [.66, 1.1]) T.caja(.04, .11, 5.95, TONO.blanco, s * 1.1, y, .15);
    for (const z of [-2.25, 2.05]) T.cil(.4, .28, TONO.goma, s * 1.0, .4, z, { acostado: true, seg: 8, mate: true });
  }
}

export function crearBuseta(color) {
  return armar({
    clave: `buseta-${color}`, l: 7, w: 2.2,
    cerca: T => { carroceriaBuseta(T, color); detallesBuseta(T, color); for (const s of [-1, 1]) { T.rueda(s * 1.0, -2.25, .4, .26, s, { huecos: 8, seg: 24 }); T.rueda(s * 1.0, 2.05, .4, .26, s, { huecos: 8, seg: 24, doble: true }); } },
    lejos: T => lejosBuseta(T, color)
  });
}
