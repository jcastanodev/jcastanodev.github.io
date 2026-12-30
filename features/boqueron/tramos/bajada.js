// Bajada: del punto 4900 al 6700. Ver el formato en ../README.md
export default {
  id: 'bajada', nombre: 'Bajada', inicio: 4960, desde: 4900, hasta: 6700,
  estado: 'replicado',
  // Bordes: defensa metálica a la izquierda (lado del valle) y sardinel a la derecha; jersey ocre en 6190-6330
  bordes: [
    { desde: 4900, hasta: 6190, lado: 1, tipo: 'defensa' },
    { desde: 6190, hasta: 6330, lado: 1, tipo: 'jersey' },
    { desde: 6330, hasta: 6700, lado: 1, tipo: 'defensa' },
    { desde: 4900, hasta: 6700, lado: -1, tipo: 'bordillo' }
  ],
  // Chevrones en fila, cada 12 m, a d 5.8 (dentro del rango 5.7-6.3 de la foto)
  chevrones: [
    { desde: 5112, hasta: 5190, cada: 13, lado: -1, d: 6, dir: 1 },
    { desde: 5212, hasta: 5236, cada: 12, lado: 1, d: 6, dir: -1 }, { desde: 5312, hasta: 5380, cada: 13, lado: 1, d: 6, dir: -1 },
    { desde: 5422, hasta: 5474, cada: 13, lado: -1, d: 6, dir: 1 }, { desde: 5618, hasta: 5660, cada: 14, lado: -1, d: 6, dir: 1 },
    { desde: 5816, hasta: 5872, cada: 14, lado: -1, d: 6, dir: 1 }, { desde: 6026, hasta: 6054, cada: 14, lado: -1, d: 6, dir: 1 },
    { desde: 6324, hasta: 6366, cada: 14, lado: -1, d: 6, dir: 1 }, { desde: 6420, hasta: 6476, cada: 14, lado: 1, d: 6, dir: -1 }
  ],
  // Muros: terrazas con musgo a la derecha (5000) y muro de piedra bajo pegado a la cuneta (5500-5600)
  muros: [
    { desde: 5006, hasta: 5042, lado: -1, d: 6.4, alto: 2.6, inclina: 1.6, tipo: 'terrazas' },
    { desde: 5506, hasta: 5562, lado: -1, d: 5.6, alto: 1.2, inclina: .2, tipo: 'piedra' }
  ],
  vallas: [
    { s: 5168, lado: -1, d: 21, ancho: 6, alto: 2.6, altura: 6.5, lineas: ['SU AVISO AQUÍ'], fondo: '#eceae2', tinta: '#4d5557' },
    { s: 6640, lado: -1, d: 15, ancho: 13, alto: 2.4, altura: 4.6, lineas: ['SU AVISO AQUÍ'], fondo: '#a3a7a4', tinta: '#a8643c' }
  ],
  // Señales: ledVelocidad a la izquierda (5430), sinuosa a la derecha (5925), curvas a la derecha (6100 y 6195)
  senales: [
    { s: 5204, lado: -1, d: 6.6, tipo: 'curvaCerradaDer', ancho: 1.1, alto: 1.1 }, { s: 5432, lado: 1, d: 6.8, tipo: 'ledVelocidad', ancho: 1, alto: 1.2 },
    { s: 5922, lado: -1, d: 6.6, tipo: 'sinuosa', ancho: 1.1, alto: 1.1 }, { s: 6122, lado: -1, d: 6.6, tipo: 'curvaDer', ancho: 1.1, alto: 1.1 }, { s: 6226, lado: -1, d: 6.6, tipo: 'curvaCerradaDer', ancho: 1.1, alto: 1.1 },
    { s: 6352, lado: -1, d: 7, tipo: 'verde', texto: ['Dosquebradas'], ancho: 2.2, alto: .8, altura: 2 }
  ],
  // Postes de la caja de un acceso a la derecha (6600)
  postes: [
    { s: 6480, lado: -1, d: 8, tipo: 'concreto' }, { s: 6530, lado: -1, d: 8, tipo: 'concreto' }, { s: 6580, lado: -1, d: 8, tipo: 'concreto' }, { s: 6622, lado: -1, d: 8, tipo: 'concreto' }, { s: 6672, lado: -1, d: 8, tipo: 'concreto' }
  ],
  cables: [{ postes: [[6480, -1, 8], [6530, -1, 8], [6580, -1, 8], [6622, -1, 8], [6672, -1, 8]] }],
  // Casas: de techo plano al otro lado del valle (6060) y de ladrillo a la derecha (6530-6570)
  edificios: [
    { s: 5150, lado: -1, d: 34, ancho: 12, fondo: 7, alto: 3.4, tipo: 'casa', colorTecho: 0x8f9594, pared: 0xf0ede4 },
    // La Herencia, café a la izquierda (OSM)
    { s: 5293, lado: 1, d: 12, ancho: 8, fondo: 6, alto: 3, tipo: 'local', colorTecho: 0x9c4a2b, pared: 0xe8dcc0, letrero: 'CAFÉ' },
    { s: 6072, lado: 1, d: 22, ancho: 10, fondo: 7, alto: 3.2, tipo: 'casa', techo: 'plano', colorTecho: 0x9a9a92, pared: 0xd8cfb8 },
    // San Isidro: casas de ladrillo sobre la ladera
    { s: 6532, lado: -1, d: 15, ancho: 14, fondo: 7, alto: 3.2, tipo: 'ladrillo', techo: 'unAgua', colorTecho: 0xa9a8a0, base: 'suelo' },
    { s: 6552, lado: -1, d: 22, ancho: 12, fondo: 8, alto: 6, tipo: 'casa', techo: 'plano', colorTecho: 0xa34b3a, pared: 0xb5483c },
    { s: 6574, lado: -1, d: 17, ancho: 11, fondo: 7, alto: 5.8, tipo: 'ladrillo', techo: 'unAgua', colorTecho: 0x8f9594 }
  ],
  // Talud de ladera empinada a la derecha, continuo de 4900 a 6700 (sin cortes que dejen huecos)
  taludes: [
    { desde: 4900, hasta: 5006, lado: -1, d: 5.6, alto: 1.7, inclina: 3.4, color: 'pasto' },
    { desde: 5044, hasta: 5200, lado: -1, d: 5.8, alto: 3.6, inclina: 6, color: 'pasto' },
    { desde: 5200, hasta: 5300, lado: -1, d: 5.8, alto: 2.4, inclina: 3.6, color: 'mixto' },
    { desde: 5300, hasta: 5420, lado: -1, d: 6, alto: 3, inclina: 6, color: 'pasto' },
    { desde: 5420, hasta: 5510, lado: -1, d: 6, alto: 1.6, inclina: 3, color: 'pasto' },
    { desde: 5560, hasta: 5790, lado: -1, d: 5.8, alto: 2.2, inclina: 2.6, color: 'mixto' },
    { desde: 5790, hasta: 6010, lado: -1, d: 6.2, alto: 1.7, inclina: 3.2, color: 'mixto' },
    { desde: 6010, hasta: 6400, lado: -1, d: 5.8, alto: 2.2, inclina: 2.8, color: 'mixto' },
    { desde: 6400, hasta: 6500, lado: -1, d: 5.8, alto: 2.4, inclina: 4, color: 'pasto' },
    { desde: 6500, hasta: 6612, lado: -1, d: 6.4, alto: 1, inclina: 3, color: 'pasto' },
    { desde: 6628, hasta: 6700, lado: -1, d: 7, alto: 2.6, inclina: 6, color: 'mixto' }
  ],
  objetos: [
    { desde: 5570, hasta: 5690, lado: -1, d: 8.6, tipo: 'cerca' }, { desde: 6404, hasta: 6480, lado: -1, d: 10, tipo: 'malla' }, { desde: 6500, hasta: 6606, lado: -1, d: 9.6, tipo: 'cerca' },
    { s: 6606, lado: 1, d: 6.2, tipo: 'mojon' }, { s: 6590, lado: -1, d: 12, tipo: 'mesas' }, { s: 6598, lado: -1, d: 13, tipo: 'parasol' }
  ],
  // Vegetación: guadual, palmas, yarumos y eucaliptos a la izquierda; bosque tupido sobre la ladera derecha (d 11-13, arriba del talud)
  arboles: [
    // pared de selva de la derecha: enredadera cerrada sobre el talud y bosque asomado detrás
    { s: 4900, lado: -1, d: 10.5, especie: 'enredadera', escala: 1.25, n: 58, largo: 105 }, { s: 4900, lado: -1, d: 14, especie: 'enredadera', escala: 1.4, n: 30, largo: 140 }, { s: 4900, lado: -1, d: 16, especie: 'bosque', n: 20, largo: 145 },
    { s: 5090, lado: -1, d: 13, especie: 'arbusto', n: 16, largo: 90 }, { s: 5070, lado: -1, d: 17, especie: 'platano', escala: 1.4, n: 5, largo: 60 },
    { s: 5196, lado: -1, d: 10.5, especie: 'enredadera', escala: 1.25, n: 50, largo: 95 }, { s: 5196, lado: -1, d: 15, especie: 'bosque', n: 14, largo: 95 }, { s: 5204, lado: -1, d: 14, especie: 'eucalipto', n: 2, largo: 20 },
    { s: 5300, lado: -1, d: 10, especie: 'platano', escala: 1.5, n: 22, largo: 70 }, { s: 5300, lado: -1, d: 8.6, especie: 'helecho', escala: 1.4, n: 34, largo: 60 }, { s: 5310, lado: -1, d: 14, especie: 'cafe', n: 30, largo: 70 }, { s: 5335, lado: -1, d: 15, especie: 'yarumo', n: 3, largo: 50 },
    { s: 5400, lado: -1, d: 10.5, especie: 'enredadera', escala: 1.25, n: 90, largo: 190 }, { s: 5400, lado: -1, d: 15, especie: 'bosque', n: 28, largo: 190 },
    { s: 5590, lado: -1, d: 10, especie: 'enredadera', escala: 1.35, n: 105, largo: 200 }, { s: 5590, lado: -1, d: 14, especie: 'enredadera', escala: 1.5, n: 40, largo: 200 }, { s: 5590, lado: -1, d: 16, especie: 'bosque', n: 28, largo: 200 },
    { s: 5790, lado: -1, d: 11, especie: 'enredadera', escala: 1.35, n: 110, largo: 220 }, { s: 5790, lado: -1, d: 16, especie: 'bosque', n: 28, largo: 220 }, { s: 5830, lado: -1, d: 15, especie: 'yarumo', n: 5, largo: 120 },
    { s: 6010, lado: -1, d: 10, especie: 'enredadera', escala: 1.35, n: 190, largo: 390 }, { s: 6010, lado: -1, d: 15, especie: 'bosque', n: 46, largo: 390 }, { s: 6290, lado: -1, d: 12, especie: 'guadual', n: 9, largo: 70 }, { s: 6236, lado: -1, d: 11, especie: 'palma', escala: .6, n: 3, largo: 30 },
    { s: 6400, lado: -1, d: 10.5, especie: 'pastoAlto', escala: 1.2, n: 46, largo: 90 }, { s: 6400, lado: -1, d: 16, especie: 'bosque', n: 7, largo: 90 }, { s: 6500, lado: -1, d: 10.5, especie: 'arbusto', escala: .9, n: 36, largo: 105 }, { s: 6630, lado: -1, d: 11, especie: 'arbusto', n: 26, largo: 60 }, { s: 6672, lado: -1, d: 11, especie: 'enredadera', n: 14, largo: 28 },
    // lado del valle: matorral tupido contra la defensa, con árboles señalados en las fotos
    { s: 4900, lado: 1, d: 9.5, especie: 'enredadera', n: 50, largo: 180 }, { s: 4900, lado: 1, d: 13, especie: 'bosque', n: 12, largo: 110 }, { s: 4925, lado: 1, d: 14, especie: 'guadual', n: 6, largo: 50 }, { s: 5004, lado: 1, d: 9.5, especie: 'palma', escala: .55, n: 7, largo: 26 }, { s: 5016, lado: 1, d: 13, especie: 'yarumo', n: 2, largo: 12 }, { s: 5052, lado: 1, d: 13, especie: 'eucalipto', n: 2, largo: 12 },
    { s: 5080, lado: 1, d: 9.5, especie: 'arbusto', escala: 1.5, n: 60, largo: 110 }, { s: 5110, lado: 1, d: 14, especie: 'bosque', n: 8, largo: 70 }, { s: 5196, lado: 1, d: 13, especie: 'guadual', n: 7, largo: 34 }, { s: 5236, lado: 1, d: 10, especie: 'arbusto', escala: 1.2, n: 34, largo: 50 },
    { s: 5304, lado: 1, d: 9, especie: 'arbusto', n: 60, largo: 90 }, { s: 5328, lado: 1, d: 14, especie: 'eucalipto', escala: 1.1, n: 7, largo: 40 }, { s: 5312, lado: 1, d: 20, especie: 'saman', n: 3, largo: 40 }, { s: 5400, lado: 1, d: 11, especie: 'enredadera', n: 26, largo: 80 },
    { s: 5490, lado: 1, d: 9, especie: 'pastoAlto', escala: 1.2, n: 44, largo: 110 }, { s: 5490, lado: 1, d: 11, especie: 'arbusto', escala: 1.4, n: 40, largo: 110 }, { s: 5528, lado: 1, d: 13, especie: 'saman', escala: 1.25, n: 3, largo: 30 }, { s: 5622, lado: 1, d: 10.5, especie: 'secoRamas', n: 1 }, { s: 5600, lado: 1, d: 9, especie: 'pastoAlto', n: 50, largo: 100 },
    { s: 5690, lado: 1, d: 10, especie: 'arbusto', escala: 1.4, n: 50, largo: 100 }, { s: 5724, lado: 1, d: 12, especie: 'saman', n: 1 }, { s: 5700, lado: 1, d: 9, especie: 'helecho', escala: 1.4, n: 20, largo: 60 }, { s: 5790, lado: 1, d: 9, especie: 'pastoAlto', escala: .8, n: 40, largo: 100 },
    { s: 5905, lado: 1, d: 15, especie: 'yarumo', n: 5, largo: 80 }, { s: 5890, lado: 1, d: 11, especie: 'arbusto', n: 40, largo: 110 }, { s: 6030, lado: 1, d: 12, especie: 'yarumo', escala: .8, n: 2, largo: 14 }, { s: 6122, lado: 1, d: 11.5, especie: 'saman', escala: 1.3, n: 1 }, { s: 6108, lado: 1, d: 9.5, especie: 'pino', escala: .6, n: 1 }, { s: 6080, lado: 1, d: 12, especie: 'arbusto', escala: 1.3, n: 34, largo: 100 },
    { s: 6185, lado: 1, d: 9.2, especie: 'enredadera', escala: 1.3, n: 40, largo: 60 }, { s: 6222, lado: 1, d: 10.5, especie: 'guadual', escala: 1.1, n: 8, largo: 40 }, { s: 6290, lado: 1, d: 9, especie: 'arbusto', escala: 1.1, n: 44, largo: 90 }, { s: 6330, lado: 1, d: 16, especie: 'yarumo', n: 3, largo: 40 },
    { s: 6380, lado: 1, d: 10, especie: 'enredadera', n: 30, largo: 100 }, { s: 6400, lado: 1, d: 14, especie: 'eucalipto', n: 5, largo: 60 }, { s: 6400, lado: 1, d: 13, especie: 'bosque', n: 14, largo: 180 }, { s: 6506, lado: 1, d: 11, especie: 'saman', escala: 1.2, n: 2, largo: 18 }, { s: 6480, lado: 1, d: 9.5, especie: 'arbusto', escala: 1.4, n: 44, largo: 110 },
    { s: 6604, lado: 1, d: 8.6, especie: 'heliconia', n: 16, largo: 20 }, { s: 6604, lado: 1, d: 10, especie: 'platano', escala: 1.4, n: 7, largo: 24 }, { s: 6608, lado: 1, d: 9.5, especie: 'enredadera', n: 14, largo: 36 }, { s: 6636, lado: 1, d: 10.5, especie: 'secoRamas', escala: 1.1, n: 1 }, { s: 6644, lado: 1, d: 10, especie: 'arbusto', escala: 1.3, n: 20, largo: 50 }
  ],
  // el valle se ve entre 5790 y 6180 y sobre la curva de San Isidro
  limpiar: [{ desde: 5290, hasta: 5400, lado: 1, d: 22 }, { desde: 5790, hasta: 6180, lado: 1, d: 60 }, { desde: 6270, hasta: 6380, lado: 1, d: 40 }, { desde: 6500, hasta: 6670, lado: -1, d: 32 }, { desde: 5080, hasta: 5196, lado: -1, d: 30 }],
  lamparas: [],
  casas: []
};
