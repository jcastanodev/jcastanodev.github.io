// La Romelia: del punto 6700 al 500 (cruza la meta). Ver el formato en ../README.md
export default {
  id: 'romelia', nombre: 'La Romelia', inicio: 34, desde: 6700, hasta: 500,
  estado: 'replicado',
  // Bordes. Izquierda (lado 1): defensa en el tramo de árboles grandes, sardinel en la curva y la glorieta, defensa en el corte del 0200-0450.
  bordes: [
    { desde: 6700, hasta: 6850, lado: 1, tipo: 'defensa' },
    { desde: 6850, hasta: 7032, lado: 1, tipo: 'bordillo' },
    { desde: 0, hasta: 90, lado: 1, tipo: 'nada' },            // talud de pasto alto a la izquierda
    { desde: 90, hasta: 230, lado: 1, tipo: 'bordillo' },
    { desde: 230, hasta: 450, lado: 1, tipo: 'defensa' },
    { desde: 450, hasta: 500, lado: 1, tipo: 'nada' },
    // Derecha (lado -1): talud sin barrera hasta la glorieta, sardinel en la glorieta, defensa en el tramo 0220-0460
    { desde: 6700, hasta: 6850, lado: -1, tipo: 'nada' },
    { desde: 6850, hasta: 7032, lado: -1, tipo: 'bordillo' },
    { desde: 0, hasta: 100, lado: -1, tipo: 'nada' },
    { desde: 100, hasta: 220, lado: -1, tipo: 'nada' },
    { desde: 220, hasta: 460, lado: -1, tipo: 'defensa' },
    { desde: 460, hasta: 500, lado: -1, tipo: 'nada' }
  ],
  // Achurados en las narices: 6912 (izquierda) y glorieta (ambos lados)
  marcas: [
    { s: 6912, d: 2.2, lado: 1, tipo: 'achurado', largo: 12, ancho: 3, color: '#eeece1' },
    { s: 6904, d: 2.5, lado: 1, tipo: 'flecha', largo: 5 },
    { s: 9, d: 5.4, lado: 1, tipo: 'achurado', largo: 10, ancho: 2.6, color: '#eeece1' }
  ],
  // Chevrones: fila en la glorieta (izquierda) y fila a la derecha de 0380 a 0500, con chevronIzq
  chevrones: [
    { desde: 16, hasta: 40, cada: 6, lado: 1, d: 6.6, dir: 1 },
    { desde: 372, hasta: 456, cada: 14, lado: -1, d: 6, dir: 1 }
  ],
  senales: [
    // Señal verde 'RETORNO BOQUERONCITO' a la izquierda, unos 6912
    { s: 6914, lado: 1, d: 9, tipo: 'verde', ancho: 3.5, alto: 2.0, altura: 2.6, texto: ['RETORNO', 'BOQUERONCITO'] },
    // Glorieta: velocidad 30 a la izquierda
    { s: 8, lado: 1, d: 7, tipo: 'vel30' },
    // Verde grande 'Manizales 40 / Medellín 189' a la derecha, en la sección 0100
    { s: 114, lado: -1, d: 7, tipo: 'bandera', ancho: 4.4, alto: 1.9, altura: 5.2, texto: ['Manizales 40', 'Medellín 189'] },
    // Dorso gris de una señal del otro sentido a la derecha, en 0300
    { s: 318, lado: -1, d: 7, tipo: 'reverso', texto: 'rombo' }
  ],
  // Valla blanca con texto genérico frente a la glorieta
  vallas: [
    { s: 38, lado: 1, d: 15, ancho: 11, alto: 3.2, altura: 2.4, lineas: ['SU AVISO AQUÍ'], fondo: '#e9e9e4', tinta: '#5a5f60' }
  ],
  // Postes de luz a la izquierda del sector 6900 (los de la foto); concreto donde hay cables
  postes: [
    { s: 6930, lado: 1, d: 8.5, tipo: 'luz' },
    { s: 6965, lado: 1, d: 8.5, tipo: 'luz' },
    { s: 6735, lado: 1, d: 10, tipo: 'concreto' },
    { s: 6770, lado: 1, d: 10, tipo: 'concreto' }
  ],
  cables: [
    { postes: [[6735, 1, 10], [6770, 1, 10]] }
  ],
  // Taludes: ladera pegada a la vía donde la foto muestra corte o pasto
  taludes: [
    { desde: 6700, hasta: 6795, lado: -1, d: 5.8, alto: 3.4, inclina: 4, color: 'pasto' },
    { desde: 6795, hasta: 6960, lado: -1, d: 6.6, alto: 5, inclina: 6, color: 'mixto' },
    { desde: 24, hasta: 200, lado: 1, d: 5.6, alto: 4.6, inclina: 4.6, color: 'pasto' },
    { desde: 196, hasta: 285, lado: 1, d: 5.6, alto: 6, inclina: 4, color: 'mixto' },
    { desde: 150, hasta: 285, lado: -1, d: 5.6, alto: 3.6, inclina: 4, color: 'pasto' },
    { desde: 285, hasta: 372, lado: 1, d: 6.8, alto: 4, inclina: 9, color: 'pasto' },
    { desde: 462, hasta: 500, lado: 1, d: 5.6, alto: 5, inclina: 5, color: 'pasto' }
  ],
  // Vegetación: bosques y guaduales a la derecha del 6700 al 7000; árboles grandes a la izquierda; palmas en la loma
  arboles: [
    // 6700-6800: árboles viejos y matorral a la izquierda; guadual y selva pegada al talud a la derecha
    { s: 6704, lado: 1, d: 12, especie: 'secoRamas', n: 1 }, { s: 6706, lado: 1, d: 14, especie: 'bosque', n: 3, largo: 30 }, { s: 6700, lado: 1, d: 9, especie: 'arbusto', n: 40, largo: 100 }, { s: 6700, lado: 1, d: 9, especie: 'pastoAlto', n: 16, largo: 60 },
    { s: 6702, lado: -1, d: 12, especie: 'guadual', escala: .7, n: 8, largo: 60 }, { s: 6700, lado: -1, d: 9.5, especie: 'enredadera', n: 34, largo: 95 }, { s: 6740, lado: -1, d: 16, especie: 'bosque', n: 7, largo: 60 },
    // 6800-6900: potrero con agave a la izquierda; ladera con plátano y fila de palmas a la derecha
    { s: 6812, lado: 1, d: 9, especie: 'pastoAlto', escala: 1.5, n: 5, largo: 3 }, { s: 6830, lado: 1, d: 22, especie: 'arbusto', n: 14, largo: 60 },
    { s: 6800, lado: -1, d: 12, especie: 'enredadera', n: 36, largo: 60 }, { s: 6803, lado: -1, d: 11, especie: 'platano', escala: 1.6, n: 7, largo: 30 }, { s: 6805, lado: -1, d: 18, especie: 'bosque', n: 8, largo: 50 }, { s: 6845, lado: -1, d: 17, especie: 'palma', n: 9, largo: 55 }, { s: 6850, lado: -1, d: 12, especie: 'arbusto', n: 16, largo: 50 },
    // 6900-7032: jardines y palmas a la izquierda; bosque oscuro y guadual cerrado a la derecha
    { s: 6918, lado: 1, d: 19, especie: 'palma', n: 5, largo: 45 }, { s: 6900, lado: 1, d: 12, especie: 'heliconia', n: 16, largo: 70 }, { s: 6990, lado: 1, d: 10, especie: 'heliconia', escala: .5, n: 60, largo: 38 },
    { s: 6900, lado: -1, d: 12, especie: 'enredadera', n: 34, largo: 70 }, { s: 6900, lado: -1, d: 17, especie: 'bosque', n: 14, largo: 80 }, { s: 6922, lado: -1, d: 15, especie: 'yarumo', n: 2, largo: 12 },
    // glorieta: guadual tupido al sur
    { s: 14, lado: -1, d: 13, especie: 'guadual', n: 9, largo: 60 }, { s: 10, lado: -1, d: 18, especie: 'bosque', n: 9, largo: 80 }, { s: 10, lado: -1, d: 10, especie: 'arbusto', n: 18, largo: 90 }, { s: 34, lado: 1, d: 24, especie: 'saman', n: 5, largo: 60 }, { s: 20, lado: 1, d: 20, especie: 'arbusto', n: 20, largo: 60 },
    // 100-285: corte con pasto, árbol con musgo y arboleda
    { s: 112, lado: 1, d: 13, especie: 'saman', escala: 1.2, n: 2, largo: 14 }, { s: 90, lado: 1, d: 9, especie: 'pastoAlto', escala: .6, n: 40, largo: 90 }, { s: 130, lado: 1, d: 13, especie: 'bosque', n: 8, largo: 90 }, { s: 200, lado: 1, d: 10, especie: 'enredadera', n: 26, largo: 80 }, { s: 200, lado: 1, d: 15, especie: 'bosque', n: 8, largo: 80 },
    { s: 95, lado: -1, d: 13, especie: 'bosque', n: 12, largo: 100 }, { s: 95, lado: -1, d: 11, especie: 'helecho', n: 20, largo: 60 }, { s: 200, lado: -1, d: 11, especie: 'enredadera', n: 22, largo: 80 }, { s: 200, lado: -1, d: 15, especie: 'yarumo', n: 4, largo: 80 },
    // 285-372: cafetal en la ladera
    { s: 290, lado: 1, d: 15, especie: 'cafe', n: 60, largo: 75 }, { s: 318, lado: 1, d: 17, especie: 'eucalipto', n: 6, largo: 40 }, { s: 330, lado: 1, d: 13, especie: 'arbusto', n: 14, largo: 40 },
    { s: 290, lado: -1, d: 12, especie: 'cafe', n: 26, largo: 60 }, { s: 300, lado: -1, d: 15, especie: 'yarumo', n: 3, largo: 40 }, { s: 335, lado: -1, d: 16, especie: 'bosque', n: 5, largo: 30 },
    // 372-500: ladera con matorral, samán grande y valle a la derecha
    { s: 372, lado: 1, d: 10, especie: 'arbusto', escala: 1.4, n: 44, largo: 85 }, { s: 376, lado: 1, d: 18, especie: 'bosque', n: 7, largo: 60 }, { s: 444, lado: 1, d: 11.5, especie: 'saman', escala: 1.25, n: 1 },
    { s: 380, lado: -1, d: 10, especie: 'arbusto', n: 40, largo: 120 }, { s: 380, lado: -1, d: 26, especie: 'saman', n: 5, largo: 100 }
  ],
  // Objetos: conos naranjas de la separación de la glorieta; mojón naranja a la derecha de 6935
  objetos: [
    { s: 5, lado: 1, d: 5, tipo: 'cono' },
    { s: 9, lado: 1, d: 6.8, tipo: 'cono' },
    { s: 12, lado: 1, d: 5, tipo: 'cono' }, { s: 16, lado: 1, d: 5.2, tipo: 'cono' },
    { s: 6935, lado: -1, d: 7.5, tipo: 'mojon' }
  ],
  // vista abierta sobre el potrero, la glorieta y el valle
  limpiar: [{ desde: 6800, hasta: 7032, lado: 1, d: 34 }, { desde: 0, hasta: 30, lado: 1, d: 40 }, { desde: 6690, hasta: 6800, lado: 1, d: 12 }, { desde: 372, hasta: 500, lado: -1, d: 40 }, { desde: 285, hasta: 372, lado: 1, d: 26 }],
  lamparas: [],
  casas: []
};
