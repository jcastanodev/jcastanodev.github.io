// Túnel y helicoidal: del punto 2560 al 3300. Ver el formato en ../README.md
export default {
  id: 'helicoidal', nombre: 'Túnel y helicoidal', inicio: 2560, desde: 2560, hasta: 3300,
  estado: 'replicado',
  // Bordes: antes del túnel, sardinel gris; túnel, sardinel amarillo; viaducto, baranda amarilla de dos tubos
  bordes: [
    { desde: 2560, hasta: 2674, lado: 1, tipo: 'bordillo' },
    { desde: 2560, hasta: 2674, lado: -1, tipo: 'bordillo' },
    { desde: 2674, hasta: 2818, lado: 1, tipo: 'nada' },   // el túnel trae sus propios bordillos
    { desde: 2674, hasta: 2818, lado: -1, tipo: 'nada' },
    { desde: 2818, hasta: 2844, lado: 1, tipo: 'bordillo' },
    { desde: 2818, hasta: 2844, lado: -1, tipo: 'bordillo' },
    { desde: 2844, hasta: 3290, lado: 1, tipo: 'baranda' },
    { desde: 2844, hasta: 3290, lado: -1, tipo: 'baranda' },
    { desde: 3290, hasta: 3300, lado: 1, tipo: 'bordillo' },
    { desde: 3290, hasta: 3300, lado: -1, tipo: 'jersey' }
  ],
  // Chevrones solo en el viaducto, a la izquierda (lado exterior de la curva a la derecha)
  chevrones: [{ desde: 2826, hasta: 3290, cada: 12, lado: 1, d: 5.7, dir: -1 }],
  senales: [
    { s: 2612, lado: 1, d: 6.6, tipo: 'tunel', ancho: 1.6, alto: 1.6 },
    { s: 2612, lado: -1, d: 6.8, tipo: 'altura490r', ancho: 1.5, alto: 1.5 }
  ],
  postes: [
    { s: 2624, lado: -1, d: 7.5, tipo: 'luz' },
    { s: 2880, lado: -1, d: 8, tipo: 'luz' },
    { s: 2960, lado: -1, d: 8, tipo: 'luz' },
    { s: 3040, lado: -1, d: 8, tipo: 'luz' },
    { s: 3120, lado: -1, d: 8, tipo: 'luz' },
    { s: 3200, lado: -1, d: 8, tipo: 'luz' }
  ],
  // Taludes de pasto: corte a la derecha antes del túnel, cuneta de pasto a la izquierda
  taludes: [
    { desde: 2560, hasta: 2670, lado: -1, d: 6.5, alto: 3.2, inclina: 4, color: 'pasto' },
    { desde: 2560, hasta: 2670, lado: 1, d: 6, alto: 1.5, inclina: 3, color: 'pasto' }
  ],
  // Vegetación antes del túnel: árbol abierto a la izquierda, bosque tupido a la derecha
  arboles: [
    { s: 2570, lado: 1, d: 12, especie: 'saman', n: 2, largo: 70 },
    { s: 2570, lado: 1, d: 22, especie: 'bosque', n: 6, largo: 100 },
    { s: 2570, lado: 1, d: 10, especie: 'arbusto', n: 6, largo: 100 },
    { s: 2570, lado: -1, d: 17, especie: 'bosque', n: 10, largo: 100 },
    { s: 2570, lado: -1, d: 12, especie: 'arbusto', n: 24, largo: 100 },
    { s: 2565, lado: -1, d: 11, especie: 'arbusto', n: 18, largo: 105 },
    { s: 2565, lado: -1, d: 12, especie: 'enredadera', n: 20, largo: 105 },
    // Salida del túnel y viaducto: guadual tupido dentro del lazo (derecha), pasto abierto afuera (izquierda)
    { s: 2820, lado: -1, d: 11, especie: 'guadual', n: 22, largo: 130 },
    { s: 2850, lado: -1, d: 14, especie: 'bosque', n: 6, largo: 100 },
    { s: 2850, lado: -1, d: 9, especie: 'arbusto', n: 14, largo: 120 },
    { s: 2950, lado: -1, d: 16, especie: 'cafe', n: 6, largo: 140 },
    { s: 2960, lado: -1, d: 11, especie: 'arbusto', n: 12, largo: 120 },
    { s: 2850, lado: 1, d: 9, especie: 'pastoAlto', n: 12, largo: 440 },
    { s: 3180, lado: 1, d: 11, especie: 'platano', escala: 1.4, n: 6, largo: 60 },
    { s: 3200, lado: -1, d: 14, especie: 'palma', n: 4, largo: 60 },
    { s: 3200, lado: -1, d: 17, especie: 'eucalipto', n: 3, largo: 80 }
  ],
  // Valle abierto a la izquierda del viaducto: sin vegetación automática cerca
  limpiar: [{ desde: 2844, hasta: 3290, lado: 1, d: 20 }],
  lamparas: [],
  casas: []
};
