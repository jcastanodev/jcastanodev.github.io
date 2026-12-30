// Retorno de El Tambo: del punto 3300 al 4200. Ver el formato en ../README.md
export default {
  id: 'tambo', nombre: 'Retorno de El Tambo', inicio: 3722, desde: 3300, hasta: 4200,
  estado: 'replicado',

  // Bordes: izquierda (lado 1) y derecha (lado -1). Muros y murales van aparte en `muros`.
  bordes: [
    // 3300-3375: jersey ocre a la derecha, sardinel a la izquierda
    { desde: 3300, hasta: 3375, lado: -1, tipo: 'jersey' },
    { desde: 3300, hasta: 3360, lado: 1, tipo: 'bordillo' },
    // 3375-3560: el muro de concreto y el mural van en `muros` a la derecha; a la izquierda, jersey ocre
    { desde: 3375, hasta: 3560, lado: -1, tipo: 'nada' },
    { desde: 3360, hasta: 3560, lado: 1, tipo: 'jersey' },
    // 3560-3700: jersey ocre a ambos lados
    { desde: 3560, hasta: 3700, lado: -1, tipo: 'jersey' },
    { desde: 3560, hasta: 3700, lado: 1, tipo: 'jersey' },
    // 3700-3785: sardinel de concreto a ambos lados
    { desde: 3700, hasta: 3785, lado: -1, tipo: 'bordillo' },
    { desde: 3700, hasta: 3785, lado: 1, tipo: 'bordillo' },
    // 3785-3850: jersey amarillo a la derecha, ocre a la izquierda
    { desde: 3785, hasta: 3850, lado: -1, tipo: 'jerseyAmarillo' },
    { desde: 3785, hasta: 3850, lado: 1, tipo: 'jersey' },
    // 3850-4040: bordillo amarillo a la derecha, jersey gris modular a la izquierda
    { desde: 3850, hasta: 4130, lado: -1, tipo: 'bordilloAmarillo' },
    { desde: 4190, hasta: 4200, lado: -1, tipo: 'bordilloAmarillo' },
    { desde: 3850, hasta: 4040, lado: 1, tipo: 'jerseyGris' },
    // 4040-4110: jersey amarillo con grafiti a la izquierda
    { desde: 4040, hasta: 4110, lado: 1, tipo: 'jerseyAmarillo' },
    // 4110-4200: jersey gris a la izquierda; a la derecha el muro de concreto (en `muros`)
    { desde: 4110, hasta: 4170, lado: 1, tipo: 'jerseyGris' },
    { desde: 4170, hasta: 4200, lado: 1, tipo: 'jerseyAmarillo' },
    { desde: 4130, hasta: 4190, lado: -1, tipo: 'bordilloAmarillo' }
  ],

  // Pintura: doble amarilla al centro desde el mirador (3848 en adelante)
  pintura: [
    { desde: 3300, hasta: 3730, izq: 'blanca', centro: 'discontinua', der: 'blanca' },
    { desde: 3730, hasta: 3800, izq: 'amarilla', centro: 'discontinua', der: 'amarilla' },
    { desde: 3800, hasta: 3848, izq: 'blanca', centro: 'discontinua', der: 'blanca' },
    { desde: 3848, hasta: 4200, izq: 'amarilla', centro: 'dobleAmarilla', der: 'blanca' }
  ],

  marcas: [
    { s: 3776, d: 0, lado: 1, tipo: 'cebra', largo: 4 },
    { s: 3766, d: 0, lado: 1, tipo: 'achurado', largo: 7, ancho: 4 },
    { s: 3805, d: 2.2, lado: 1, tipo: 'achurado', largo: 9, ancho: 2.4 },
    { s: 3800, d: 2.2, lado: -1, tipo: 'flecha', largo: 4 },
    { s: 3812, d: 2.2, lado: 1, tipo: 'flechaVuelta', largo: 4 },
    { s: 3836, d: 2.4, lado: -1, tipo: 'texto', texto: 'PARE', largo: 6 }
  ],

  resaltos: [{ s: 3765, largo: 4 }],

  taches: [
    { desde: 3375, hasta: 3560, lado: -1, d: 4.4, cada: 3, color: 'amarillo' },
    { desde: 3690, hasta: 3720, lado: -1, d: 4.4, cada: 3, color: 'amarillo' },
    { desde: 3785, hasta: 3850, lado: -1, d: 4.4, cada: 3, color: 'amarillo' }
  ],

  // Senales: lo que se ve en las fotos
  senales: [
    { s: 3697, lado: -1, d: 7, tipo: 'bandera', ancho: 4.2, alto: 2.2, altura: 5.2, texto: ['Manizales', 'Retorno'] },
    { s: 3702, lado: -1, d: 6.5, tipo: 'vel30' },
    { s: 3484, lado: 1, d: 6.4, tipo: 'angosta' },
    { s: 3609, lado: -1, d: 6.6, tipo: 'escolar', ancho: 1.1, alto: 1.1, altura: 2 },
    { s: 3792, lado: -1, d: 6.6, tipo: 'escolar', ancho: 1.1, alto: 1.1, altura: 2 },
    { s: 3774, lado: 1, d: 7, tipo: 'resalto', altura: 2.0 },
    { s: 3806, lado: 1, d: 6.8, tipo: 'reverso', texto: 'octagono', ancho: 1.1, alto: 1.1, altura: 2.0 },
    { s: 3800, lado: -1, d: 8.2, tipo: 'verde', ancho: 3.2, alto: 1.1, altura: 1.3, texto: ['RETORNO', 'BOQUERÓN'] },
    { s: 3852, lado: -1, d: 7.6, tipo: 'blanca', ancho: 1.6, alto: 1.2, altura: 1.1, texto: ['PRECAUCIÓN', 'ZONA EN', 'OBSERVACIÓN'] },
    { s: 3885, lado: 1, d: 6, tipo: 'vel30' },
    { s: 3998, lado: -1, d: 6.9, tipo: 'vel30' }
  ],

  // Vallas: solo texto del lugar, sin marcas comerciales ni políticas
  vallas: [
    { s: 3846, lado: -1, d: 11.5, ancho: 6.6, alto: 3, altura: 2, titulo: 'BIENVENIDOS AL', lineas: ['TAMBO EL PRIVILEGIO'], fondo: '#1d6a4f', tinta: '#f5f0df', patas: 2 }
  ],

  // Chevrones: solo donde se ven (declarar el tramo apaga los automáticos)
  chevrones: [
    { desde: 3893, hasta: 3917, cada: 12, lado: -1, d: 6.2, dir: 1 },
    { desde: 4061, hasta: 4061, lado: -1, d: 6.6, dir: 1 }
  ],

  // Muros: concreto y mural en la derecha; concreto en el lado oscuro de 4130
  muros: [
    { desde: 3375, hasta: 3395, lado: -1, d: 5.1, alto: 5, inclina: .6, tipo: 'concreto' },
    { desde: 3395, hasta: 3560, lado: -1, d: 5.1, alto: 5.6, inclina: .6, tipo: 'mural' },
    { desde: 4128, hasta: 4188, lado: -1, d: 5.3, alto: 6, inclina: 4.6, tipo: 'concreto' }
  ],

  // Postes de luz, torre y cables
  postes: [
    { s: 3925, lado: 1, d: 6.6, tipo: 'luz' }, { s: 3962, lado: 1, d: 6.6, tipo: 'concreto' }, { s: 4002, lado: 1, d: 6.6, tipo: 'concreto' }, { s: 4045, lado: 1, d: 7, tipo: 'concreto' }, { s: 4090, lado: 1, d: 7, tipo: 'concreto' }, { s: 4140, lado: 1, d: 7, tipo: 'concreto' }, { s: 4190, lado: 1, d: 7, tipo: 'luz' },
    { s: 3985, lado: -1, d: 22, tipo: 'metal' }, { s: 4022, lado: -1, d: 24, tipo: 'metal' },
    { s: 4122, lado: -1, d: 44, tipo: 'torre' }
  ],
  cables: [
    { postes: [[3925, 1, 6.6], [3962, 1, 6.6], [4002, 1, 6.6], [4045, 1, 7], [4090, 1, 7], [4140, 1, 7], [4190, 1, 7]] },
    { postes: [[3985, -1, 22], [4022, -1, 24]], alto: 9 }
  ],

  // Edificios del mirador y casetas de la izquierda (aérea y foto 3900-3975)
  edificios: [
    // casetas y casas de techo rojo del lado del valle (dron y aérea)
    { s: 3968, lado: 1, d: 17, ancho: 9, fondo: 5, alto: 3, tipo: 'casa', colorTecho: 0xb5463a, pared: 0xe5dbc5 },
    { s: 3981, lado: 1, d: 15, ancho: 8, fondo: 5, alto: 3, tipo: 'local', techo: 'dosAguas', colorTecho: 0xb5463a, pared: 0xd9cdb4 },
    { s: 4012, lado: 1, d: 24, ancho: 8, fondo: 6, alto: 3.2, tipo: 'bodega', techo: 'dosAguas', colorTecho: 0xc4453a, pared: 0xf0ede4 },
    // mirador Tambo El Privilegio: café de dos pisos, tienda y heladería
    { s: 3932, lado: -1, d: 41, ancho: 15, fondo: 10, alto: 6.2, tipo: 'fonda', techo: 'dosAguas', colorTecho: 0x8a3f2b, pared: 0xefe6d2, letrero: 'TAMBO EL PRIVILEGIO' },
    { s: 3914, lado: -1, d: 39, ancho: 9, fondo: 7, alto: 3.2, tipo: 'local', techo: 'unAgua', colorTecho: 0xd9dad4, pared: 0xf0ede4 },
    { s: 3950, lado: -1, d: 40, ancho: 11, fondo: 6, alto: 3.2, tipo: 'kiosco', techo: 'plano', colorTecho: 0xe6e6df, pared: 0xb98a5c },
    { s: 3990, lado: -1, d: 40, ancho: 7, fondo: 5, alto: 3.2, tipo: 'local', techo: 'dosAguas', colorTecho: 0x8a3f2b, pared: 0xf0ede4 }
  ],

  // Mobiliario del mirador: terraza con mesas, sombrillas y baranda al borde
  objetos: [
    { s: 3916, lado: -1, d: 32, tipo: 'mesas' }, { s: 3923, lado: -1, d: 30, tipo: 'mesas' }, { s: 3930, lado: -1, d: 33, tipo: 'mesas' }, { s: 3937, lado: -1, d: 30, tipo: 'mesas' },
    { s: 3944, lado: -1, d: 33, tipo: 'mesas' }, { s: 3952, lado: -1, d: 30, tipo: 'mesas' }, { s: 3960, lado: -1, d: 32, tipo: 'mesas' }, { s: 3970, lado: -1, d: 30, tipo: 'mesas' }, { s: 3980, lado: -1, d: 32, tipo: 'mesas' },
    { s: 3920, lado: -1, d: 31, tipo: 'parasol' }, { s: 3941, lado: -1, d: 31, tipo: 'parasol' }, { s: 3965, lado: -1, d: 31, tipo: 'parasol' },
    { s: 3926, lado: -1, d: 27.5, tipo: 'banca' }, { s: 3948, lado: -1, d: 27.5, tipo: 'banca' }, { s: 3974, lado: -1, d: 27.5, tipo: 'banca' },
    { desde: 3906, hasta: 4000, lado: -1, d: 26, tipo: 'baranda', base: 'suelo' },
    // venta ambulante junto al retorno y motos en la berma
    { s: 3802, lado: -1, d: 9.6, tipo: 'parasol' }, { s: 3806, lado: -1, d: 10.4, tipo: 'parasol' }, { s: 3992, lado: 1, d: 6, tipo: 'motoParqueada' }, { s: 3995, lado: 1, d: 6, tipo: 'motoParqueada' },
    { s: 3878, lado: -1, d: 34, tipo: 'tanque', radio: 2.6, alto: 5 }, { s: 3886, lado: -1, d: 36, tipo: 'tanque', radio: 2.2, alto: 4 }
  ],

  // Taludes: pasto pegado al corte, sobre todo a la derecha y en la loma del mirador
  taludes: [
    { desde: 3560, hasta: 3700, lado: -1, d: 5.8, alto: 3.4, inclina: 5, color: 'mixto' },
    { desde: 3690, hasta: 3760, lado: 1, d: 5.8, alto: 1.7, inclina: 4, color: 'pasto' },
    { desde: 3700, hasta: 3788, lado: -1, d: 5.8, alto: 4.2, inclina: 6, color: 'pasto' },
    { desde: 3850, hasta: 4128, lado: -1, d: 5.6, alto: 5.2, inclina: 9, color: 'mixto' },
    { desde: 4186, hasta: 4200, lado: -1, d: 5.6, alto: 3, inclina: 6, color: 'mixto' }
  ],

  // Vegetación: bosque tupido pegado al talud, guaduales arqueados, yarumos y enredaderas
  arboles: [
    // 3300-3375: guadual que se arquea sobre el jersey; a la izquierda, potrero con matas y árboles al fondo
    { s: 3296, lado: -1, d: 10, especie: 'guadual', n: 9, largo: 60 }, { s: 3300, lado: -1, d: 8, especie: 'arbusto', n: 16, largo: 80 }, { s: 3330, lado: -1, d: 14, especie: 'bosque', n: 8, largo: 60 },
    { s: 3310, lado: 1, d: 24, especie: 'arbusto', escala: 1.3, n: 12, largo: 60 }, { s: 3320, lado: 1, d: 36, especie: 'saman', n: 3, largo: 60 },
    // 3375-3560: selva encima del mural; del lado del valle, matas bajas y yarumos
    { s: 3375, lado: -1, d: 11, especie: 'enredadera', n: 40, largo: 185 }, { s: 3375, lado: -1, d: 15, especie: 'bosque', n: 20, largo: 185 }, { s: 3400, lado: -1, d: 13, especie: 'helecho', n: 20, largo: 160 },
    { s: 3375, lado: 1, d: 9, especie: 'arbusto', n: 40, largo: 185 }, { s: 3440, lado: 1, d: 14, especie: 'yarumo', n: 4, largo: 60 }, { s: 3470, lado: 1, d: 15, especie: 'saman', escala: .8, n: 2, largo: 20 },
    // 3560-3700: talud con selva a la derecha, ladera baja a la izquierda
    { s: 3560, lado: -1, d: 14, especie: 'enredadera', n: 26, largo: 130 }, { s: 3560, lado: -1, d: 18, especie: 'bosque', n: 14, largo: 130 },
    { s: 3560, lado: 1, d: 10, especie: 'pastoAlto', n: 30, largo: 130 }, { s: 3560, lado: 1, d: 12, especie: 'arbusto', n: 24, largo: 130 },
    // 3700-3800: guadual y bosque detrás del talud, junto al letrero de retorno
    { s: 3735, lado: -1, d: 19, especie: 'guadual', n: 5, largo: 40 }, { s: 3725, lado: -1, d: 22, especie: 'bosque', n: 7, largo: 60 },
    { s: 3764, lado: -1, d: 20, especie: 'eucalipto', n: 5, largo: 20 }, { s: 3752, lado: 1, d: 11, especie: 'pastoAlto', n: 18, largo: 34 }, { s: 3778, lado: 1, d: 15, especie: 'yarumo', n: 4, largo: 26 },
    // 3850-4000: loma del mirador casi pelada; pasto elefante del lado del valle
    { s: 3880, lado: -1, d: 17, especie: 'arbusto', escala: .8, n: 14, largo: 90 }, { s: 3976, lado: -1, d: 20, especie: 'arbusto', escala: 1.5, n: 3, largo: 20 }, { s: 3972, lado: -1, d: 22, especie: 'yarumo', n: 1 }, { s: 3903, lado: -1, d: 27, especie: 'palma', n: 2, largo: 10 },
    { s: 3862, lado: 1, d: 8.5, especie: 'pastoAlto', escala: 1.2, n: 46, largo: 62 }, { s: 3865, lado: 1, d: 12, especie: 'pastoAlto', escala: 1.2, n: 24, largo: 60 },
    // 4000-4200: valle abierto con un árbol redondo, loma de pasto con matas
    { s: 4068, lado: 1, d: 13, especie: 'saman', escala: .7, n: 3, largo: 16 }, { s: 4040, lado: 1, d: 11, especie: 'arbusto', n: 24, largo: 80 }, { s: 4010, lado: -1, d: 19, especie: 'arbusto', n: 26, largo: 110 }, { s: 4070, lado: -1, d: 23, especie: 'enredadera', escala: .7, n: 14, largo: 110 }, { s: 4192, lado: -1, d: 18, especie: 'pino', n: 2, largo: 12 }
  ],

  // Sin vegetación sobre la calzada: la terraza y la vía quedan despejadas
  limpiar: [
    { desde: 3300, hasta: 3360, lado: 1, d: 32 }, { desde: 3370, hasta: 3560, lado: 1, d: 16 }, { desde: 3560, hasta: 3700, lado: 1, d: 60 }, { desde: 3560, hasta: 3850, lado: -1, d: 14 },
    // el alto es abierto: vista al valle a la izquierda, loma de pasto a la derecha
    { desde: 3700, hasta: 4200, lado: 1, d: 95 }, { desde: 3790, hasta: 4200, lado: -1, d: 95 }
  ],

  lamparas: [{ desde: 3738, hasta: 3816, cada: 26, lado: -1 }],
  casas: []
};
