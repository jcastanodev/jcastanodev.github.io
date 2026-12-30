// Subida: del punto 500 al 2560. Ver el formato en ../README.md
export default {
  id: 'subida', nombre: 'Subida', inicio: 900, desde: 500, hasta: 2560,
  estado: 'replicado',
  // Bordes: sardinel gris al inicio, jersey ocre en los puentes, defensa metálica entre puentes
  bordes: [
    // 500 a 600: sardinel a la izquierda, jersey a la derecha desde ~530
    { desde: 500, hasta: 530, lado: 1, tipo: 'bordillo' },
    { desde: 500, hasta: 530, lado: -1, tipo: 'bordillo' },
    { desde: 530, hasta: 588, lado: 1, tipo: 'bordillo' },
    { desde: 530, hasta: 588, lado: -1, tipo: 'jersey' },
    // 588 a 658: puente, jersey a ambos lados
    { desde: 588, hasta: 658, lado: 1, tipo: 'jersey' },
    { desde: 588, hasta: 658, lado: -1, tipo: 'jersey' },
    // 658 a 730: sardinel suave
    { desde: 658, hasta: 730, lado: 1, tipo: 'bordillo' },
    { desde: 658, hasta: 730, lado: -1, tipo: 'bordillo' },
    // 730 a 822: puente, jersey a ambos lados
    { desde: 730, hasta: 822, lado: 1, tipo: 'jersey' },
    { desde: 730, hasta: 822, lado: -1, tipo: 'jersey' },
    // 822 a 895: sardinel a la derecha, defensa
    { desde: 822, hasta: 895, lado: 1, tipo: 'bordillo' },
    { desde: 822, hasta: 895, lado: -1, tipo: 'bordillo' },
    // 895 a 960: jersey amarillo a la derecha
    { desde: 895, hasta: 960, lado: 1, tipo: 'bordillo' },
    { desde: 895, hasta: 960, lado: -1, tipo: 'jersey' },
    // 960 a 1195: defensa metálica a ambos lados (curva a la derecha)
    { desde: 960, hasta: 1195, lado: 1, tipo: 'defensa' },
    { desde: 960, hasta: 1195, lado: -1, tipo: 'defensa' },
    // 1195 a 1235: muro de concreto a la izquierda (lo pone 'muros'), defensa a la derecha
    { desde: 1195, hasta: 1235, lado: 1, tipo: 'nada' },
    { desde: 1195, hasta: 1235, lado: -1, tipo: 'bordillo' },
    // 1235 a 1380: puente, jersey a ambos lados
    { desde: 1235, hasta: 1380, lado: 1, tipo: 'jersey' },
    { desde: 1235, hasta: 1380, lado: -1, tipo: 'jersey' },
    // 1380 a 1444: muro a la izquierda, jersey con defensa encima a la derecha
    { desde: 1380, hasta: 1444, lado: 1, tipo: 'nada' },
    { desde: 1380, hasta: 1444, lado: -1, tipo: 'defensaAlta' },
    // 1444 a 1558: puente, jersey a ambos lados
    { desde: 1444, hasta: 1558, lado: 1, tipo: 'jersey' },
    { desde: 1444, hasta: 1558, lado: -1, tipo: 'jersey' },
    // 1558 a 1790: defensa a la derecha, sardinel a la izquierda
    { desde: 1558, hasta: 1790, lado: 1, tipo: 'bordillo' },
    { desde: 1558, hasta: 1790, lado: -1, tipo: 'defensa' },
    // 1790 a 1840: muro de concreto a la izquierda, talud bajo a la derecha
    { desde: 1790, hasta: 1840, lado: 1, tipo: 'nada' },
    { desde: 1790, hasta: 1915, lado: -1, tipo: 'bordillo' },
    // 1840 a 1915: talud a la izquierda, sardinel a la derecha
    { desde: 1840, hasta: 1984, lado: 1, tipo: 'bordillo' },
    // 1915 a 1984: jersey a la derecha desde ~1915, izquierda sardinel
    { desde: 1915, hasta: 2056, lado: -1, tipo: 'jersey' },
    // 1984 a 2056: puente, jersey a ambos lados
    { desde: 1984, hasta: 2056, lado: 1, tipo: 'jersey' },
    // 2056 a 2215: corte, sardinel a ambos lados
    { desde: 2056, hasta: 2200, lado: 1, tipo: 'bordillo' },
    { desde: 2056, hasta: 2215, lado: -1, tipo: 'bordillo' },
    // 2200 a 2215: defensa a la izquierda antes del jersey
    { desde: 2200, hasta: 2215, lado: 1, tipo: 'defensa' },
    // 2215 a 2400: jersey ocre a la izquierda, sardinel a la derecha (jersey corto desde ~2300)
    { desde: 2215, hasta: 2400, lado: 1, tipo: 'jersey' },
    { desde: 2215, hasta: 2300, lado: -1, tipo: 'bordillo' },
    { desde: 2300, hasta: 2330, lado: -1, tipo: 'bordillo' },
    { desde: 2330, hasta: 2345, lado: -1, tipo: 'jersey' },
    { desde: 2345, hasta: 2380, lado: -1, tipo: 'bordillo' },
    // 2380 a 2440: jersey a ambos lados
    { desde: 2380, hasta: 2440, lado: 1, tipo: 'jersey' },
    { desde: 2380, hasta: 2440, lado: -1, tipo: 'jersey' },
    // 2440 a 2560: sardinel a la izquierda, sardinel amarillo a la derecha
    { desde: 2440, hasta: 2480, lado: 1, tipo: 'bordillo' },
    { desde: 2440, hasta: 2480, lado: -1, tipo: 'bordillo' },
    { desde: 2480, hasta: 2560, lado: 1, tipo: 'bordillo' },
    { desde: 2480, hasta: 2560, lado: -1, tipo: 'bordilloAmarillo' }
  ],
  // Chevrones: solo donde se ven en las fotos (declarar la lista apaga los automáticos del tramo)
  chevrones: [
    { desde: 522, hasta: 522, lado: -1, d: 6, dir: 1 },
    { desde: 1012, hasta: 1180, cada: 13, lado: 1, d: 5.9, dir: -1 },
    { desde: 1612, hasta: 1870, cada: 13, lado: -1, d: 6, dir: 1 },
    { desde: 2118, hasta: 2154, cada: 18, lado: 1, d: 6, dir: -1 },
    { desde: 2330, hasta: 2470, cada: 14, lado: 1, d: 5.9, dir: -1 }
  ],
  senales: [
    { s: 714, lado: -1, d: 6.6, tipo: 'angosta', ancho: 1.1, alto: 1.1 },
    { s: 884, lado: -1, d: 7, tipo: 'portico', texto: [['Manizales'], ['Santa Rosa', 'de Cabal']] },
    { s: 852, lado: -1, d: 6.4, tipo: 'vel30' },
    { s: 922, lado: -1, d: 6.4, tipo: 'curvaCerradaDer', ancho: 1.1, alto: 1.1 },
    { s: 1216, lado: -1, d: 11, tipo: 'blanca', texto: ['SE', 'VENDE'], ancho: .9, alto: 2.2, altura: 3.4 },
    { s: 1236, lado: -1, d: 6.2, tipo: 'vel30' },
    { s: 1530, lado: 1, d: 6.2, tipo: 'vel30' },
    { s: 1911, lado: -1, d: 6.8, tipo: 'angosta', ancho: 1.2, alto: 1.2 },
    { s: 2166, lado: -1, d: 7, tipo: 'bandera', texto: ['Santa Rosa', 'Manizales'] },
    { s: 2226, lado: -1, d: 6.4, tipo: 'bicicleta', ancho: 1.1, alto: 1.1 },
    { s: 2268, lado: -1, d: 7, tipo: 'bandera', texto: ['Manizales'] },
    { s: 2510, lado: -1, d: 6.6, tipo: 'altura490', ancho: 1.5, alto: 1.5 }
  ],
  postes: [
    // 800: poste de luz a la derecha
    { s: 830, lado: -1, d: 8, tipo: 'luz' }
  ],
  // Taludes: pasto pegado a la vía donde la foto muestra corte
  taludes: [
    { desde: 500, hasta: 590, lado: 1, d: 5.6, alto: 6, inclina: 5, color: 'mixto' },
    { desde: 500, hasta: 530, lado: -1, d: 6.8, alto: 1.4, inclina: 4, color: 'pasto' },
    { desde: 590, hasta: 645, lado: 1, d: 5.8, alto: 3.6, inclina: 5, color: 'mixto' },
    { desde: 656, hasta: 734, lado: 1, d: 5.6, alto: 5.6, inclina: 5.5, color: 'mixto' },
    { desde: 700, hasta: 734, lado: -1, d: 6.4, alto: 2.8, inclina: 5, color: 'pasto' },
    { desde: 834, hasta: 1000, lado: 1, d: 5.8, alto: 4.6, inclina: 7, color: 'pasto' },
    { desde: 1190, hasta: 1240, lado: -1, d: 5.6, alto: 4.4, inclina: 7, color: 'pasto' },
    { desde: 1560, hasta: 1786, lado: 1, d: 5.6, alto: 4.4, inclina: 6, color: 'pasto' },
    { desde: 1792, hasta: 1908, lado: -1, d: 5.8, alto: 2.2, inclina: 3, color: 'pasto' },
    { desde: 1844, hasta: 1984, lado: 1, d: 5.6, alto: 4.2, inclina: 4.6, color: 'mixto' },
    { desde: 2056, hasta: 2196, lado: 1, d: 5.8, alto: 4.6, inclina: 6, color: 'mixto' },
    { desde: 2056, hasta: 2186, lado: -1, d: 5.8, alto: 4.4, inclina: 4.6, color: 'pasto' },
    { desde: 2222, hasta: 2292, lado: -1, d: 5.6, alto: 2.4, inclina: 2.6, color: 'mixto' },
    { desde: 2292, hasta: 2396, lado: -1, d: 5.8, alto: 4, inclina: 5, color: 'pasto' },
    { desde: 2440, hasta: 2560, lado: -1, d: 5.8, alto: 4.4, inclina: 5.4, color: 'mixto' },
    { desde: 2440, hasta: 2560, lado: 1, d: 5.6, alto: 2.6, inclina: 5, color: 'pasto' }
  ],
  // Muros de concreto a la izquierda donde la foto muestra el corte
  muros: [
    { desde: 1188, hasta: 1238, lado: 1, d: 5.5, alto: 5.4, inclina: 3.8, tipo: 'concreto' },
    { desde: 1384, hasta: 1440, lado: 1, d: 5.5, alto: 5.6, inclina: 3, tipo: 'concreto' },
    { desde: 1788, hasta: 1844, lado: 1, d: 6.6, alto: 3.8, inclina: .8, tipo: 'piedra' }
  ],
  edificios: [
    { s: 648, lado: 1, d: 30, ancho: 30, fondo: 10, alto: 8, tipo: 'bodega', pared: 0x7d807c, techo: 'plano' },
    { s: 700, lado: -1, d: 30, ancho: 34, fondo: 10, alto: 6, tipo: 'local', pared: 0xe2dccb, techo: 'unAgua', colorTecho: 0x8b5a42 },
    { s: 846, lado: -1, d: 13, ancho: 4, fondo: 3, alto: 2.8, tipo: 'kiosco', techo: 'dosAguas', pared: 0x9a6a3c, colorTecho: 0x7a5638 },
    { s: 1360, lado: -1, d: 46, ancho: 34, fondo: 9, alto: 5.6, tipo: 'casa', pared: 0xf2efe6, colorTecho: 0xa8432f }
  ],
  vallas: [
    // 800: valla rústica a la derecha con texto genérico
    { s: 832, lado: -1, d: 11, ancho: 3, alto: 1.6, altura: 1.6, lineas: ['SU AVISO AQUÍ'] }
  ],
  // Vegetación densa como en las fotos, sin invadir la calzada
  arboles: [
    // 500-730: cortes con matorral arriba, valle con samanes y selva a la derecha
    { s: 500, lado: 1, d: 11.5, especie: 'enredadera', n: 30, largo: 90 }, { s: 500, lado: 1, d: 16, especie: 'yarumo', n: 3, largo: 80 }, { s: 505, lado: -1, d: 15, especie: 'saman', n: 4, largo: 50 }, { s: 540, lado: -1, d: 12, especie: 'arbusto', n: 50, largo: 150 },
    { s: 590, lado: 1, d: 11, especie: 'enredadera', n: 22, largo: 60 }, { s: 625, lado: 1, d: 13, especie: 'bosque', n: 6, largo: 32 }, { s: 660, lado: 1, d: 11.5, especie: 'arbusto', n: 16, largo: 70 }, { s: 690, lado: 1, d: 16, especie: 'bosque', n: 4, largo: 40 },
    // 740-1000: guadual inclinado, ladera con arbustos y arbolada espesa
    { s: 744, lado: 1, d: 11, especie: 'guadual', n: 14, largo: 80 }, { s: 744, lado: 1, d: 9, especie: 'arbusto', n: 24, largo: 85 }, { s: 834, lado: 1, d: 14, especie: 'saman', escala: .8, n: 2, largo: 14 }, { s: 850, lado: -1, d: 16, especie: 'palma', n: 2, largo: 10 }, { s: 860, lado: 1, d: 12, especie: 'enredadera', escala: .8, n: 34, largo: 130 }, { s: 925, lado: 1, d: 15, especie: 'yarumo', n: 2, largo: 30 },
    { s: 892, lado: -1, d: 13, especie: 'bosque', n: 14, largo: 80 }, { s: 892, lado: -1, d: 10, especie: 'arbusto', escala: 1.4, n: 26, largo: 80 },
    // 1000-1190: guadual y potrero por fuera de la curva, matorral por dentro
    { s: 990, lado: 1, d: 14, especie: 'enredadera', n: 16, largo: 60 }, { s: 1096, lado: 1, d: 12, especie: 'guadual', n: 13, largo: 60 }, { s: 1000, lado: -1, d: 12, especie: 'arbusto', escala: 1.4, n: 60, largo: 180 }, { s: 1060, lado: -1, d: 17, especie: 'bosque', n: 14, largo: 120 },
    // 1190-1440: guadual sobre el muro y selva
    { s: 1188, lado: 1, d: 13, especie: 'guadual', n: 9, largo: 50 }, { s: 1190, lado: 1, d: 11.5, especie: 'enredadera', escala: .7, n: 14, largo: 48 }, { s: 1200, lado: -1, d: 13, especie: 'arbusto', n: 14, largo: 36 },
    { s: 1244, lado: 1, d: 10, especie: 'enredadera', n: 40, largo: 136 }, { s: 1244, lado: 1, d: 15, especie: 'bosque', n: 18, largo: 136 }, { s: 1250, lado: 1, d: 12, especie: 'palma', n: 2, largo: 30 }, { s: 1250, lado: -1, d: 11, especie: 'arbusto', n: 40, largo: 130 },
    { s: 1384, lado: 1, d: 12, especie: 'bosque', n: 12, largo: 60 }, { s: 1384, lado: 1, d: 10.5, especie: 'enredadera', escala: .7, n: 14, largo: 56 }, { s: 1384, lado: -1, d: 12, especie: 'bosque', n: 14, largo: 62 }, { s: 1384, lado: -1, d: 9, especie: 'arbusto', n: 16, largo: 62 },
    // 1440-1600: selva a la izquierda; árbol seco y árboles ralos ante el valle
    { s: 1444, lado: 1, d: 9.5, especie: 'enredadera', n: 36, largo: 110 }, { s: 1444, lado: 1, d: 14, especie: 'bosque', n: 14, largo: 110 }, { s: 1514, lado: -1, d: 10.5, especie: 'secoRamas', n: 1 }, { s: 1450, lado: -1, d: 14, especie: 'yarumo', n: 5, largo: 100 }, { s: 1450, lado: -1, d: 10, especie: 'arbusto', n: 34, largo: 110 },
    // 1560-1900: taludes podados con setos arriba; árboles sueltos y vista a Dosquebradas
    { s: 1562, lado: 1, d: 12, especie: 'enredadera', escala: .8, n: 24, largo: 80 }, { s: 1590, lado: 1, d: 16, especie: 'bosque', n: 5, largo: 50 }, { s: 1716, lado: 1, d: 14, especie: 'eucalipto', n: 8, largo: 50 }, { s: 1610, lado: -1, d: 14, especie: 'eucalipto', n: 3, largo: 30 }, { s: 1650, lado: -1, d: 16, especie: 'yarumo', n: 3, largo: 60 }, { s: 1700, lado: -1, d: 18, especie: 'pastoAlto', n: 26, largo: 70 },
    { s: 1786, lado: 1, d: 9.4, especie: 'enredadera', escala: .8, n: 26, largo: 60 }, { s: 1786, lado: 1, d: 8.4, especie: 'helecho', escala: 1.3, n: 30, largo: 58 }, { s: 1830, lado: -1, d: 22, especie: 'eucalipto', n: 6, largo: 60 },
    { s: 1846, lado: 1, d: 11, especie: 'enredadera', escala: .8, n: 34, largo: 130 }, { s: 1890, lado: 1, d: 16, especie: 'bosque', n: 7, largo: 70 }, { s: 1912, lado: -1, d: 9, especie: 'pastoAlto', escala: 1.3, n: 34, largo: 60 },
    // 1984-2200: selva a ambos lados del puente y corte con setos
    { s: 1984, lado: 1, d: 9.5, especie: 'enredadera', n: 26, largo: 72 }, { s: 1984, lado: 1, d: 14, especie: 'bosque', n: 11, largo: 72 }, { s: 1984, lado: -1, d: 15, especie: 'yarumo', n: 7, largo: 70 }, { s: 1984, lado: -1, d: 11, especie: 'arbusto', escala: 1.4, n: 30, largo: 70 },
    { s: 2060, lado: 1, d: 11, especie: 'pastoAlto', escala: .7, n: 40, largo: 130 }, { s: 2130, lado: 1, d: 14, especie: 'saman', escala: .6, n: 1 }, { s: 2060, lado: -1, d: 11, especie: 'enredadera', n: 36, largo: 120 },
    // 2220-2440: caña y selva a la derecha, valle abierto a la izquierda
    { s: 2224, lado: -1, d: 11.5, especie: 'pastoAlto', escala: 1.3, n: 44, largo: 66 }, { s: 2262, lado: -1, d: 17, especie: 'saman', n: 1 }, { s: 2292, lado: -1, d: 11.5, especie: 'enredadera', n: 38, largo: 100 }, { s: 2300, lado: -1, d: 16, especie: 'bosque', n: 12, largo: 90 }, { s: 2310, lado: -1, d: 14, especie: 'yarumo', n: 3, largo: 40 }, { s: 2210, lado: 1, d: 11, especie: 'arbusto', escala: 1.3, n: 30, largo: 110 },
    { s: 2396, lado: -1, d: 13, especie: 'arbusto', escala: 1.4, n: 26, largo: 50 }, { s: 2400, lado: -1, d: 19, especie: 'bosque', n: 7, largo: 50 },
    // 2440-2560: ladera con matas y árbol rojizo bajo el viaducto
    { s: 2440, lado: -1, d: 12, especie: 'arbusto', n: 40, largo: 120 }, { s: 2440, lado: -1, d: 14, especie: 'enredadera', escala: .8, n: 24, largo: 120 }, { s: 2468, lado: 1, d: 18, especie: 'saman', n: 3, largo: 40 }, { s: 2560, lado: 1, d: 12, especie: 'secoRamas', escala: .7, n: 1 }
  ],
  // A la derecha entre 640 y 800 la foto muestra pasto abierto, no selva
  limpiar: [
    { desde: 500, hasta: 890, lado: -1, d: 30 }, { desde: 1190, hasta: 1240, lado: -1, d: 20 }, { desde: 1240, hasta: 1384, lado: -1, d: 70 }, { desde: 1444, hasta: 1984, lado: -1, d: 60 }, { desde: 1560, hasta: 1786, lado: 1, d: 14 },
    { desde: 2056, hasta: 2196, lado: 1, d: 16 }, { desde: 2196, hasta: 2440, lado: 1, d: 60 }, { desde: 2440, hasta: 2560, lado: 1, d: 16 }
  ],
  lamparas: [],
  casas: []
};
