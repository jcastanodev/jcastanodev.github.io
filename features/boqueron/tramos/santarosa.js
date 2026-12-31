// Salida de Santa Rosa: del punto 4200 al 4900. Ver el formato en ../README.md
export default {
  id: 'santarosa', nombre: 'Salida de Santa Rosa', inicio: 4230, desde: 4200, hasta: 4900,
  estado: 'replicado',

  // Bordes: 4200-4250 jersey amarillo a la izquierda; 4200-4330 bordillo amarillo a la derecha;
  // mirador abierto 4330-4420; defensa con cafetal 4420-4708; puente viejo 4708-4760 a la izquierda y 4742-4760 a la derecha
  bordes: [
    { desde: 4200, hasta: 4250, lado: 1, tipo: 'jerseyAmarillo' },
    { desde: 4250, hasta: 4330, lado: 1, tipo: 'bordillo' },
    { desde: 4330, hasta: 4420, lado: 1, tipo: 'bordillo' },
    { desde: 4420, hasta: 4708, lado: 1, tipo: 'defensa' },
    { desde: 4708, hasta: 4760, lado: 1, tipo: 'barandaPuente' },
    { desde: 4760, hasta: 4900, lado: 1, tipo: 'defensa' },
    { desde: 4200, hasta: 4330, lado: -1, tipo: 'bordilloAmarillo' },
    { desde: 4330, hasta: 4742, lado: -1, tipo: 'bordillo' },
    { desde: 4742, hasta: 4760, lado: -1, tipo: 'barandaPuente' },
    { desde: 4760, hasta: 4900, lado: -1, tipo: 'bordillo' }
  ],

  // Doble amarilla hasta cerca del PARE (~4320); de ahí, central discontinua
  pintura: [
    { desde: 4200, hasta: 4320, centro: 'dobleAmarilla' },
    { desde: 4320, hasta: 4900, centro: 'discontinua' }
  ],

  marcas: [
    // Rombos escolares amarillos en el piso (4600)
    { s: 4612, d: 1.5, lado: 1, tipo: 'escolar' },
    { s: 4612, d: 3, lado: -1, tipo: 'escolar' },
    // Franjas reductoras del puente y cebra OSM
    { s: 4703, d: 0, lado: 1, tipo: 'lineasReductoras', largo: 16 },
    { s: 4777, d: 0, lado: 1, tipo: 'cebra', largo: 4 }
  ],

  // Señales: 4238 vel30 a la derecha; 4284 curva y 4322 PARE a la derecha; 4392 resalto; 4440 curva a la izquierda;
  // 4628 escolar; 4730 letrero verde del puente; 4813 resalto a la izquierda
  senales: [
    { s: 4238, lado: -1, d: 6.8, tipo: 'vel30', altura: 1.8 },
    { s: 4284, lado: -1, d: 6.5, tipo: 'curvaCerradaDer', altura: 1.8 },
    { s: 4311, lado: -1, d: 6, tipo: 'pare', altura: 1.8 },
    { s: 4392, lado: -1, d: 7, tipo: 'resalto', altura: 2.0 },
    { s: 4440, lado: 1, d: 6.5, tipo: 'curvaCerradaDer' },
    { s: 4628, lado: -1, d: 6.6, tipo: 'escolar', ancho: 1.1, alto: 1.1, altura: 1.8 },
    { s: 4730, lado: -1, d: 7.5, tipo: 'verde', ancho: 2.4, alto: 1, altura: 1.6, texto: ['PUENTE', 'RAMÍREZ'] },
    { s: 4813, lado: 1, d: 7, tipo: 'resalto', altura: 1.0 }
  ],

  // Valla de estructura metálica con texto genérico (sin marcas)
  vallas: [
    { s: 4580, lado: 1, d: 12, ancho: 6, alto: 2.6, altura: 2.6, titulo: 'SU AVISO AQUÍ', fondo: '#f2efe6', tinta: '#333333', patas: 2 }
  ],

  // Chevrones: izquierda con curva a la derecha (4262-4298); derecha con curva a la izquierda (4204-4228, 4448-4468, 4808-4832)
  chevrones: [
    { desde: 4204, hasta: 4228, cada: 12, lado: -1, d: 6.3, dir: 1 },
    { desde: 4262, hasta: 4262, cada: 12, lado: 1, d: 5.8, dir: -1 },
    { desde: 4274, hasta: 4274, cada: 12, lado: 1, d: 5.8, dir: -1 },
    { desde: 4286, hasta: 4286, cada: 12, lado: 1, d: 8, dir: -1 },
    { desde: 4298, hasta: 4298, cada: 12, lado: 1, d: 10.8, dir: -1 },
    { desde: 4448, hasta: 4468, cada: 10, lado: -1, d: 6, dir: 1 },
    { desde: 4808, hasta: 4832, cada: 12, lado: -1, d: 6.2, dir: 1 }
  ],

  // Postes: luz y madera con cables en el caserío de 4200-4300; metal alto y madera en 4511-4520; puente con madera a la izquierda
  postes: [
    { s: 4206, lado: 1, d: 7.5, tipo: 'luz' },
    { s: 4240, lado: 1, d: 8, tipo: 'madera' },
    { s: 4268, lado: 1, d: 8, tipo: 'madera' },
    { s: 4300, lado: 1, d: 12, tipo: 'madera' },
    { s: 4345.56, lado: 1, d: 23.02, tipo: 'metal' },
    { s: 4511, lado: 1, d: 7, tipo: 'metal' },
    { s: 4520, lado: 1, d: 8, tipo: 'madera' },
    { s: 4702, lado: 1, d: 7.5, tipo: 'madera' }
  ],
  cables: [
    { postes: [[4206, 1, 7.5], [4240, 1, 8], [4268, 1, 8], [4300, 1, 12]] },
    { postes: [[4511, 1, 7], [4520, 1, 8]] }
  ],

  // Edificios: caserío de techos rojo y zinc a la izquierda (4206-4236); locales de La Ventana a la derecha (4364-4408);
  // El Mirador de Pedro a la izquierda (4336); casa blanca de dos pisos y casa de ladrillo a la izquierda (4545-4565)
  edificios: [
    { s: 4206, lado: 1, d: 13, ancho: 6, fondo: 5, alto: 3.2, tipo: 'casa', base: 'via', colorTecho: 0xa34b3a, pared: 0xd9cfb8 },
    { s: 4236, lado: 1, d: 14, ancho: 6, fondo: 5, alto: 3.2, tipo: 'casa', base: 'via', techo: 'unAgua', colorTecho: 0x8a9099, pared: 0xcfc6b0 },
    { s: 4323.66, lado: 1, d: 13.81, ancho: 18, fondo: 16, alto: 3.4, tipo: 'local', techo: 'plano', gira: -40.26, colorTecho: 0xa3462f, pared: 0xf0ede4 },
    { s: 4364, lado: -1, d: 10, ancho: 14, fondo: 6, alto: 3.4, tipo: 'local', techo: 'plano', colorTecho: 0xbfb8a6, pared: 0xf0ede4 },
    { s: 4388, lado: -1, d: 10, ancho: 12, fondo: 6, alto: 3.4, tipo: 'local', techo: 'plano', colorTecho: 0xbfb8a6, pared: 0xf0ede4 },
    { s: 4408, lado: -1, d: 9.5, ancho: 14, fondo: 6, alto: 3.4, tipo: 'local', techo: 'plano', colorTecho: 0x2f8f4e, pared: 0xc8382f },
    { s: 4545, lado: 1, d: 12, ancho: 18, fondo: 9, alto: 5.5, tipo: 'casa', colorTecho: 0xa3462f, pared: 0xf0ede4 },
    { s: 4565, lado: 1, d: 11, ancho: 10, fondo: 6, alto: 3, tipo: 'ladrillo', colorTecho: 0x9b4c31 }
  ],

  // Mobiliario: moto parqueada y baranda de mirador a la izquierda (4356-4420); malla de la casa (4500-4565)
  objetos: [
    { s: 4314.78, lado: 1, d: 15.62, tipo: 'motoParqueada' },
    { desde: 4356, hasta: 4420, lado: 1, d: 9.5, tipo: 'baranda' },
    { desde: 4500, hasta: 4565, lado: 1, d: 10, tipo: 'malla' }
  ],

  // Taludes de pasto pegados al corte, a 5.4 m del eje (el lado derecho se corta en 4290)
  taludes: [
    { desde: 4200, hasta: 4290, lado: -1, d: 5.4, alto: 3.5, inclina: 4, color: 'pasto' },
    { desde: 4420, hasta: 4900, lado: -1, d: 5.4, alto: 3, inclina: 5, color: 'pasto' }
  ],

  // Vegetación: selva tupida a la derecha sobre el talud de pasto; a la izquierda, valle abierto con cafetal
  // y matorral bajo; ni árboles ni matas altas delante de las casas de 4200-4260
  arboles: [
    // 4200-4330: bosque y arbustos sobre el talud derecho; matorral bajo a la izquierda hacia 4330
    { s: 4200, lado: -1, d: 12, especie: 'bosque', n: 7, largo: 90 },
    { s: 4200, lado: -1, d: 10, especie: 'arbusto', n: 8, largo: 90 },
    { s: 4200, lado: -1, d: 15, especie: 'yarumo', n: 3, largo: 90 },
    { s: 4200, lado: 1, d: 9, especie: 'arbusto', n: 10, largo: 55 },
    // 4330-4420: yarumo detrás de los locales; matas floridas delante de La Ventana
    { s: 4330, lado: -1, d: 16, especie: 'yarumo', n: 3, largo: 90 },
    { s: 4346, lado: -1, d: 7.5, especie: 'heliconia', n: 10, largo: 40 },
    { s: 4346, lado: -1, d: 7, especie: 'arbusto', n: 12, largo: 40 },
    // 4420-4560: cafetal y matorral bajo a la izquierda; selva con enredadera a la derecha
    { s: 4420, lado: 1, d: 11, especie: 'cafe', n: 60, largo: 140 },
    { s: 4420, lado: 1, d: 9, especie: 'arbusto', n: 14, largo: 140 },
    { s: 4420, lado: -1, d: 13, especie: 'bosque', n: 14, largo: 140 },
    { s: 4420, lado: -1, d: 11, especie: 'enredadera', n: 42, largo: 140 },
    { s: 4420, lado: -1, d: 15, especie: 'yarumo', n: 6, largo: 140 },
    // 4560-4700: matorral bajo a la izquierda; selva tupida a la derecha
    { s: 4560, lado: 1, d: 9, especie: 'arbusto', n: 24, largo: 140 },
    { s: 4560, lado: -1, d: 13, especie: 'bosque', n: 12, largo: 140 },
    { s: 4560, lado: -1, d: 11, especie: 'enredadera', n: 42, largo: 140 },
    { s: 4620, lado: -1, d: 11, especie: 'platano', escala: 1.4, n: 4, largo: 60 },
    // 4700-4900: selva cerrada a la derecha; matorral bajo y pasto alto a la izquierda del puente
    { s: 4700, lado: -1, d: 13, especie: 'bosque', n: 20, largo: 200 },
    { s: 4700, lado: -1, d: 11, especie: 'enredadera', n: 60, largo: 200 },
    { s: 4700, lado: -1, d: 9, especie: 'arbusto', n: 20, largo: 200 },
    { s: 4700, lado: 1, d: 10, especie: 'pastoAlto', n: 12, largo: 60 },
    { s: 4700, lado: 1, d: 10, especie: 'arbusto', n: 16, largo: 60 },
    { s: 4760, lado: 1, d: 16, especie: 'bosque', n: 14, largo: 140 }
  ],

  // Valle abierto a la izquierda de 4330 a 4700 y terreno despejado frente a las casas y a La Ventana
  limpiar: [
    { desde: 4330, hasta: 4700, lado: 1, d: 70 },
    { desde: 4335, hasta: 4420, lado: -1, d: 30 },
    { desde: 4200, hasta: 4260, lado: 1, d: 50 },
    { desde: 4700, hasta: 4760, lado: 1, d: 12 }
  ],

  lamparas: [{ desde: 4640, hasta: 4640, cada: 30, lado: 1 }],
  casas: []
};
